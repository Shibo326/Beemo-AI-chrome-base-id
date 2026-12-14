import { execFile as execFileCb } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import type { Finding, NotChecked, ToolRun } from "@beemo/schemas";
import { validateCommand } from "../allowlist.js";
import { resolvePath } from "../safety/path-jail.js";
import { findingId } from "../normalize.js";
import { Redactor } from "../redactor.js";

const execFile = promisify(execFileCb);

const TOOL = "opengrep";
const VERSION = "2.0.0";
const TIMEOUT_MS = 120_000;

/**
 * Map an opengrep severity string to our Severity enum.
 */
function mapSeverity(raw: string | undefined): Finding["severity"] {
  switch ((raw ?? "").toUpperCase()) {
    case "CRITICAL": return "critical";
    case "HIGH":     return "high";
    case "MEDIUM":   return "medium";
    case "WARNING":  return "medium";
    case "LOW":      return "low";
    case "INFO":     return "info";
    default:         return "medium";
  }
}

/**
 * Map an opengrep category metadata string to our Category enum.
 */
function mapCategory(raw: string | undefined): Finding["category"] {
  switch ((raw ?? "").toLowerCase()) {
    case "secrets":      return "secrets";
    case "auth":         return "auth";
    case "rate_limit":   return "rate_limit";
    case "dependency":   return "dependency";
    case "config":       return "config";
    default:             return "config";
  }
}

/**
 * Opengrep JSON output shape (subset we use).
 */
interface OpengrepOutput {
  results?: OpengrepResult[];
  errors?: OpengrepError[];
  version?: string;
}

interface OpengrepResult {
  check_id?: string;
  path?: string;
  start?: { line?: number };
  end?: { line?: number };
  extra?: {
    message?: string;
    severity?: string;
    metadata?: {
      category?: string;
      confidence?: string;
    };
    lines?: string;
  };
}

interface OpengrepError {
  code?: number;
  long_msg?: string;
  short_msg?: string;
  type?: string;
}

export interface OpengrepScanResult {
  toolRun: ToolRun;
  findings: Finding[];
  notChecked: NotChecked | null;
}

/**
 * Run opengrep on the given path using a local rules YAML file.
 * @param scanPath    Absolute path to scan (already jail-validated).
 * @param runId       Current run id.
 * @param opengrepBin Absolute path to the opengrep binary.
 * @param rulesPath   Absolute path to the local rules YAML file.
 * @param root        Repo root (for relativizing file paths).
 */
export async function runOpengrep(params: {
  scanPath: string;
  runId: string;
  opengrepBin: string;
  rulesPath: string;
  root: string;
}): Promise<OpengrepScanResult> {
  const { scanPath, runId, opengrepBin, rulesPath, root } = params;

  if (!opengrepBin || opengrepBin.trim() === "") {
    return {
      toolRun: { tool: TOOL, version: VERSION, duration_ms: 0, exit: null },
      findings: [],
      notChecked: { what: TOOL, reason: "opengrep binary path not configured" },
    };
  }

  const args = [
    "scan",
    "--config",
    rulesPath,
    "--json",
    "--timeout",
    "90",
    scanPath,
  ];

  validateCommand({ binary: "opengrep", args });

  const start = Date.now();
  let exitCode: number | null = null;
  let stdout = "";

  try {
    const result = await execFile(opengrepBin, args, {
      timeout: TIMEOUT_MS,
      maxBuffer: 32 * 1024 * 1024,
    });
    stdout = result.stdout;
    exitCode = 0;
  } catch (err: unknown) {
    const e = err as NodeJS.ErrnoException & {
      code?: number | string;
      killed?: boolean;
      stdout?: string;
    };
    if (e.killed || e.code === "ETIMEDOUT") {
      const duration = Date.now() - start;
      return {
        toolRun: { tool: TOOL, version: VERSION, duration_ms: duration, exit: null },
        findings: [],
        notChecked: { what: TOOL, reason: "opengrep timed out after 120 s" },
      };
    }
    const rawCode = (e as { code?: unknown }).code;
    if (typeof rawCode === "number") {
      exitCode = rawCode;
      // opengrep exits 1 when there are findings — that's a success
      stdout = e.stdout ?? "";
    } else {
      const duration = Date.now() - start;
      process.stderr.write(`[beemo:opengrep] execFile error: ${String(e.message)}\n`);
      return {
        toolRun: { tool: TOOL, version: VERSION, duration_ms: duration, exit: null },
        findings: [],
        notChecked: { what: TOOL, reason: `opengrep failed to run: ${String(e.message)}` },
      };
    }
  }

  const duration = Date.now() - start;

  // exit 0 = no findings; exit 1 = findings; anything else = unexpected
  if (exitCode !== 0 && exitCode !== 1) {
    process.stderr.write(`[beemo:opengrep] unexpected exit code: ${exitCode}\n`);
    return {
      toolRun: { tool: TOOL, version: VERSION, duration_ms: duration, exit: exitCode },
      findings: [],
      notChecked: { what: TOOL, reason: `opengrep exited with unexpected code ${exitCode}` },
    };
  }

  let parsed: OpengrepOutput = {};
  try {
    if (stdout.trim()) {
      parsed = JSON.parse(stdout) as OpengrepOutput;
    }
  } catch {
    process.stderr.write(`[beemo:opengrep] failed to parse JSON output\n`);
    return {
      toolRun: { tool: TOOL, version: VERSION, duration_ms: duration, exit: exitCode },
      findings: [],
      notChecked: { what: TOOL, reason: "opengrep output was not valid JSON" },
    };
  }

  const normalRoot = path.resolve(root);
  const findings: Finding[] = [];

  for (const result of parsed.results ?? []) {
    const checkId = result.check_id ?? "unknown-rule";
    const rawPath = result.path ?? "";
    const startLine = result.start?.line ?? null;

    // Build relative path
    let relFile: string;
    if (path.isAbsolute(rawPath)) {
      relFile = path.relative(normalRoot, rawPath).replace(/\\/g, "/");
    } else {
      relFile = rawPath.replace(/\\/g, "/");
    }

    if (relFile.startsWith("..") || path.isAbsolute(relFile) || /^[a-zA-Z]:/.test(relFile)) {
      process.stderr.write(`[beemo:opengrep] file outside root, skipping: ${relFile}\n`);
      continue;
    }

    const extra = result.extra ?? {};
    const message = (extra.message ?? checkId).slice(0, 300);
    // Redact the excerpt from extra.lines before it leaves the scanner
    const redactor = new Redactor([]);
    const rawExcerpt = (extra.lines ?? "").replace(/\n/g, " ").slice(0, 200);
    const excerpt = redactor.redact(rawExcerpt).slice(0, 200);
    const repro = `opengrep scan --config ${path.relative(normalRoot, rulesPath).replace(/\\/g, "/")} --json --timeout 90 ${path.relative(normalRoot, scanPath).replace(/\\/g, "/") || "."}`.slice(0, 300);

    // Rule id is typically "path/to/rulefile.ruleId" — use the last segment as rule_id
    const ruleId = checkId.includes(".")
      ? checkId.split(".").pop() ?? checkId
      : checkId.includes("/")
      ? checkId.split("/").pop() ?? checkId
      : checkId;

    const confidence: Finding["confidence"] =
      extra.metadata?.confidence?.toLowerCase() === "high"
        ? "high"
        : extra.metadata?.confidence?.toLowerCase() === "low"
        ? "low"
        : "medium";

    findings.push({
      id: findingId(runId, TOOL, ruleId, relFile, startLine),
      run_id: runId,
      tool: TOOL,
      rule_id: ruleId,
      category: mapCategory(extra.metadata?.category),
      severity: mapSeverity(extra.severity),
      confidence,
      file: relFile,
      line: startLine,
      message,
      evidence: {
        excerpt: excerpt.slice(0, 200),
        repro: repro.slice(0, 300),
      },
      status: "open",
    });
  }

  return {
    toolRun: { tool: TOOL, version: VERSION, duration_ms: duration, exit: exitCode },
    findings,
    notChecked: null,
  };
}

/**
 * Validate scan path with the jail, then run opengrep.
 */
export async function scanWithOpengrep(params: {
  targetPath: string;
  runId: string;
  opengrepBin: string;
  rulesPath: string;
  root: string;
}): Promise<OpengrepScanResult> {
  const { targetPath, runId, opengrepBin, rulesPath, root } = params;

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

  return runOpengrep({ scanPath: resolvedPath, runId, opengrepBin, rulesPath, root });
}
