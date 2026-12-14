import { execFile as execFileCb } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { Finding, NotChecked, ToolRun } from "@beemo/schemas";
import { validateCommand } from "../allowlist.js";
import { resolvePath } from "../safety/path-jail.js";
import { findingId } from "../normalize.js";

const execFile = promisify(execFileCb);

const TOOL = "gitleaks";
const VERSION = "8.30.1";
const TIMEOUT_MS = 120_000;

/**
 * Raw shape of a single entry in the gitleaks JSON report.
 * We only keep the fields we need; everything else is deleted before normalization.
 */
interface GitleaksRaw {
  RuleID?: string;
  Description?: string;
  StartLine?: number;
  EndLine?: number;
  File?: string;
  SymlinkFile?: string;
  Entropy?: number;
  Fingerprint?: string;
  // Deliberately OMITTED fields that must be deleted:
  // Secret, Match, Author, Email, Message, Date, Commit
  [key: string]: unknown;
}

/**
 * Delete the sensitive fields from a raw gitleaks finding object in-place.
 * Modifies the object directly and returns it.
 */
function stripSensitiveFields(raw: Record<string, unknown>): GitleaksRaw {
  const FORBIDDEN = ["Secret", "Match", "Author", "Email", "Message", "Date", "Commit"];
  for (const field of FORBIDDEN) {
    delete raw[field];
  }
  return raw as GitleaksRaw;
}

/**
 * Read the redacted source line from the original file at the given 1-based line number.
 * Returns an empty string if the file cannot be read or the line does not exist.
 * Truncated to 200 chars (Finding.evidence.excerpt limit).
 */
function readSourceLine(filePath: string, lineNumber: number): string {
  try {
    const content = fs.readFileSync(filePath, "utf8");
    const lines = content.split("\n");
    const line = lines[lineNumber - 1] ?? "";
    return line.slice(0, 200);
  } catch {
    return "";
  }
}

/**
 * Map a gitleaks severity (Entropy heuristic) to our Severity enum.
 * Gitleaks doesn't emit severity directly; we use a simple entropy heuristic.
 */
function mapSeverity(entropy: number | undefined): Finding["severity"] {
  if (entropy === undefined) return "medium";
  if (entropy >= 4.5) return "high";
  if (entropy >= 3.5) return "medium";
  return "low";
}

export interface GitleaksScanResult {
  toolRun: ToolRun;
  findings: Finding[];
  notChecked: NotChecked | null;
}

/**
 * Run gitleaks on the given absolute path.
 * @param scanPath  Absolute path of the directory/file to scan (already jail-validated).
 * @param runId     The current run id (used in Finding.run_id).
 * @param gitleaksBin  Absolute path to the gitleaks binary.
 * @param root      The repo root used for relativizing file paths.
 * @param baselinePath  Optional path to a gitleaks baseline JSON file.
 */
export async function runGitleaks(params: {
  scanPath: string;
  runId: string;
  gitleaksBin: string;
  root: string;
  baselinePath?: string;
}): Promise<GitleaksScanResult> {
  const { scanPath, runId, gitleaksBin, root, baselinePath } = params;

  // Validate the binary path is not empty
  if (!gitleaksBin || gitleaksBin.trim() === "") {
    return {
      toolRun: { tool: TOOL, version: VERSION, duration_ms: 0, exit: null },
      findings: [],
      notChecked: { what: TOOL, reason: "gitleaks binary path not configured" },
    };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "beemo-gitleaks-"));
  const reportPath = path.join(tmpDir, "report.json");

  const args = [
    "dir",
    scanPath,
    "--report-format",
    "json",
    "--report-path",
    reportPath,
    "--redact",
    "--exit-code",
    "1",
    ...(baselinePath ? ["--baseline-path", baselinePath] : []),
  ];

  // Allowlist validation
  validateCommand({ binary: "gitleaks", args });

  const start = Date.now();
  let exitCode: number | null = null;

  try {
    await execFile(gitleaksBin, args, { timeout: TIMEOUT_MS });
    exitCode = 0;
  } catch (err: unknown) {
    const e = err as NodeJS.ErrnoException & { code?: number | string; killed?: boolean };
    if (e.killed || e.code === "ETIMEDOUT") {
      // Timeout — fail closed
      const duration = Date.now() - start;
      try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* cleanup best-effort */ }
      return {
        toolRun: { tool: TOOL, version: VERSION, duration_ms: duration, exit: null },
        findings: [],
        notChecked: { what: TOOL, reason: "gitleaks timed out after 120 s" },
      };
    }
    // execFile rejects when the process exits non-zero; extract the code
    const rawCode = (e as { code?: unknown }).code;
    if (typeof rawCode === "number") {
      exitCode = rawCode;
    } else {
      // Unexpected error (binary not found, etc.) — fail closed
      const duration = Date.now() - start;
      process.stderr.write(`[beemo:gitleaks] execFile error: ${String(e.message)}\n`);
      try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* cleanup best-effort */ }
      return {
        toolRun: { tool: TOOL, version: VERSION, duration_ms: duration, exit: null },
        findings: [],
        notChecked: { what: TOOL, reason: `gitleaks failed to run: ${String(e.message)}` },
      };
    }
  }

  const duration = Date.now() - start;

  // exit 0 = no findings; exit 1 = findings found — both are successful runs
  if (exitCode !== 0 && exitCode !== 1) {
    process.stderr.write(`[beemo:gitleaks] unexpected exit code: ${exitCode}\n`);
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* cleanup best-effort */ }
    return {
      toolRun: { tool: TOOL, version: VERSION, duration_ms: duration, exit: exitCode },
      findings: [],
      notChecked: { what: TOOL, reason: `gitleaks exited with unexpected code ${exitCode}` },
    };
  }

  // Parse the report
  let rawFindings: Record<string, unknown>[] = [];
  try {
    const reportContent = fs.readFileSync(reportPath, "utf8");
    const parsed: unknown = JSON.parse(reportContent);
    if (Array.isArray(parsed)) {
      rawFindings = parsed as Record<string, unknown>[];
    }
  } catch {
    // Report file missing or malformed — if exit 0 this is fine (empty)
    if (exitCode === 1) {
      process.stderr.write(`[beemo:gitleaks] exit 1 but report unreadable\n`);
      try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* cleanup best-effort */ }
      return {
        toolRun: { tool: TOOL, version: VERSION, duration_ms: duration, exit: exitCode },
        findings: [],
        notChecked: { what: TOOL, reason: "gitleaks report file unreadable" },
      };
    }
  }

  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* cleanup best-effort */ }

  const normalRoot = path.resolve(root);

  const findings: Finding[] = [];
  for (const raw of rawFindings) {
    // Strip sensitive fields FIRST — before any other access
    const stripped = stripSensitiveFields(raw);

    const ruleId = typeof stripped.RuleID === "string" ? stripped.RuleID : "unknown-rule";
    const rawFile = typeof stripped.File === "string" ? stripped.File : "";
    const symlinkFile = typeof stripped.SymlinkFile === "string" ? stripped.SymlinkFile : "";

    // Determine the absolute file path for jail check and line reading
    let absoluteFilePath = rawFile;
    if (!path.isAbsolute(rawFile)) {
      absoluteFilePath = path.join(scanPath, rawFile);
    }

    // SymlinkFile jail check
    if (symlinkFile) {
      let absoluteSymlink = symlinkFile;
      if (!path.isAbsolute(symlinkFile)) {
        absoluteSymlink = path.join(scanPath, symlinkFile);
      }
      const resolvedSymlink = path.resolve(absoluteSymlink);
      if (!resolvedSymlink.startsWith(normalRoot + path.sep) && resolvedSymlink !== normalRoot) {
        process.stderr.write(`[beemo:gitleaks] symlink escapes root, skipping: ${symlinkFile}\n`);
        continue;
      }
    }

    // Build relative file path for the Finding
    let relFile: string;
    try {
      relFile = path.relative(normalRoot, path.resolve(absoluteFilePath));
      // Normalize to forward slashes
      relFile = relFile.replace(/\\/g, "/");
    } catch {
      relFile = rawFile.replace(/\\/g, "/");
    }

    // Reject any relative path that escapes root (starts with "..")
    if (relFile.startsWith("..")) {
      process.stderr.write(`[beemo:gitleaks] file escapes root, skipping: ${relFile}\n`);
      continue;
    }

    // Reject absolute or drive-letter paths in the relative result
    if (path.isAbsolute(relFile) || /^[a-zA-Z]:/.test(relFile)) {
      process.stderr.write(`[beemo:gitleaks] unexpected absolute relFile, skipping: ${relFile}\n`);
      continue;
    }

    const startLine = typeof stripped.StartLine === "number" ? stripped.StartLine : null;

    // Evidence excerpt: re-read from the (redacted) source file, never from Match
    const excerpt = startLine !== null
      ? readSourceLine(absoluteFilePath, startLine).slice(0, 200)
      : "";

    const repro = `gitleaks dir ${path.relative(normalRoot, scanPath).replace(/\\/g, "/") || "."} --report-format json --report-path <tmp> --redact --exit-code 1`;

    const finding: Finding = {
      id: findingId(runId, TOOL, ruleId, relFile, startLine),
      run_id: runId,
      tool: TOOL,
      rule_id: ruleId,
      category: "secrets",
      severity: mapSeverity(typeof stripped.Entropy === "number" ? stripped.Entropy : undefined),
      confidence: "medium",
      file: relFile,
      line: startLine,
      message: (typeof stripped.Description === "string" ? stripped.Description : ruleId).slice(0, 300),
      evidence: {
        excerpt: excerpt.slice(0, 200),
        repro: repro.slice(0, 300),
      },
      status: "open",
    };

    findings.push(finding);
  }

  return {
    toolRun: { tool: TOOL, version: VERSION, duration_ms: duration, exit: exitCode },
    findings,
    notChecked: null,
  };
}

/**
 * Validate a scan path using the jail, then run gitleaks.
 * Returns NotChecked if the path fails jail validation.
 */
export async function scanWithGitleaks(params: {
  targetPath: string;
  runId: string;
  gitleaksBin: string;
  root: string;
  baselinePath?: string;
}): Promise<GitleaksScanResult> {
  const { targetPath, runId, gitleaksBin, root, baselinePath } = params;

  let resolvedPath: string;
  try {
    resolvedPath = resolvePath(root, targetPath === root ? "." : path.relative(root, targetPath));
  } catch (e) {
    return {
      toolRun: { tool: TOOL, version: VERSION, duration_ms: 0, exit: null },
      findings: [],
      notChecked: { what: TOOL, reason: `path jail rejected: ${String((e as Error).message)}` },
    };
  }

  return runGitleaks({ scanPath: resolvedPath, runId, gitleaksBin, root, baselinePath });
}
