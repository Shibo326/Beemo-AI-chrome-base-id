import { execFile as execFileCb } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import type { Finding, NotChecked, ToolRun } from "@beemo/schemas";
import { validateCommand } from "../allowlist.js";
import { findingId } from "../normalize.js";

const execFile = promisify(execFileCb);

const TOOL = "npm-audit";
const NPM_TOOL_RUN_NAME = "npm-audit";
const TIMEOUT_MS = 120_000;

/**
 * Map an npm advisory severity to our Severity enum.
 */
function mapSeverity(raw: string | undefined): Finding["severity"] {
  switch ((raw ?? "").toLowerCase()) {
    case "critical": return "critical";
    case "high":     return "high";
    case "moderate":
    case "medium":   return "medium";
    case "low":      return "low";
    case "info":     return "info";
    default:         return "medium";
  }
}

/**
 * npm audit --json output shapes (npm v7+ "auditReportVersion: 2" format).
 */
interface NpmAuditV2Output {
  auditReportVersion?: number;
  vulnerabilities?: Record<string, NpmVulnV2>;
  metadata?: {
    vulnerabilities?: {
      critical?: number;
      high?: number;
      moderate?: number;
      low?: number;
      info?: number;
      total?: number;
    };
  };
}

interface NpmVulnV2 {
  name?: string;
  severity?: string;
  via?: (string | NpmViaEntry)[];
  range?: string;
  fixAvailable?: boolean | { name: string; version: string; isSemVerMajor: boolean };
}

interface NpmViaEntry {
  source?: number;
  name?: string;
  dependency?: string;
  title?: string;
  url?: string;
  severity?: string;
  cwe?: string[];
  cvss?: unknown;
  range?: string;
  ghAdvisoryId?: string;
}

export interface NpmAuditScanResult {
  toolRun: ToolRun;
  findings: Finding[];
  notChecked: NotChecked | null;
}

/**
 * Detect the npm version string by running `npm --version`.
 */
async function detectNpmVersion(npmBin: string): Promise<string> {
  try {
    const { stdout } = await execFile(npmBin, ["--version"], { timeout: 10_000 });
    return stdout.trim() || "unknown";
  } catch {
    return "unknown";
  }
}

/**
 * Run npm audit --json in the target app directory.
 * @param appDir  Absolute path to the target app directory (must contain package.json).
 * @param runId   Current run id.
 * @param npmBin  Path to the npm binary (defaults to "npm").
 * @param root    Repo root (for relativizing file paths in findings).
 */
export async function runNpmAudit(params: {
  appDir: string;
  runId: string;
  npmBin?: string;
  root: string;
}): Promise<NpmAuditScanResult> {
  const { appDir, runId, root } = params;
  const npmBin = params.npmBin ?? "npm";

  const args = ["audit", "--json"];
  validateCommand({ binary: "npm", args });

  const npmVersion = await detectNpmVersion(npmBin);

  const start = Date.now();
  let exitCode: number | null = null;
  let stdout = "";

  try {
    const result = await execFile(npmBin, args, {
      cwd: appDir,
      timeout: TIMEOUT_MS,
      maxBuffer: 16 * 1024 * 1024,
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
        toolRun: { tool: NPM_TOOL_RUN_NAME, version: npmVersion, duration_ms: duration, exit: null },
        findings: [],
        notChecked: { what: NPM_TOOL_RUN_NAME, reason: "npm audit timed out after 120 s" },
      };
    }
    const rawCode = (e as { code?: unknown }).code;
    if (typeof rawCode === "number") {
      exitCode = rawCode;
      stdout = e.stdout ?? "";
    } else {
      const duration = Date.now() - start;
      process.stderr.write(`[beemo:npm-audit] execFile error: ${String(e.message)}\n`);
      return {
        toolRun: { tool: NPM_TOOL_RUN_NAME, version: npmVersion, duration_ms: duration, exit: null },
        findings: [],
        notChecked: { what: NPM_TOOL_RUN_NAME, reason: `npm audit failed to run: ${String(e.message)}` },
      };
    }
  }

  const duration = Date.now() - start;

  // npm audit exits 1 when vulnerabilities are found — treat as success
  if (exitCode !== 0 && exitCode !== 1) {
    process.stderr.write(`[beemo:npm-audit] unexpected exit code: ${exitCode}\n`);
    return {
      toolRun: { tool: NPM_TOOL_RUN_NAME, version: npmVersion, duration_ms: duration, exit: exitCode },
      findings: [],
      notChecked: { what: NPM_TOOL_RUN_NAME, reason: `npm audit exited with unexpected code ${exitCode}` },
    };
  }

  let parsed: NpmAuditV2Output = {};
  try {
    if (stdout.trim()) {
      parsed = JSON.parse(stdout) as NpmAuditV2Output;
    }
  } catch {
    process.stderr.write(`[beemo:npm-audit] failed to parse JSON output\n`);
    return {
      toolRun: { tool: NPM_TOOL_RUN_NAME, version: npmVersion, duration_ms: duration, exit: exitCode },
      findings: [],
      notChecked: { what: NPM_TOOL_RUN_NAME, reason: "npm audit output was not valid JSON" },
    };
  }

  const normalRoot = path.resolve(root);
  const relPackageJson = path.relative(normalRoot, path.join(appDir, "package.json")).replace(/\\/g, "/");

  const findings: Finding[] = [];

  // Parse the v2 audit report format
  const vulns = parsed.vulnerabilities ?? {};
  for (const [pkgName, vuln] of Object.entries(vulns)) {
    const viaEntries = (vuln.via ?? []).filter(
      (v): v is NpmViaEntry => typeof v === "object" && v !== null,
    );

    // Deduplicate by advisory URL to avoid emitting one finding per transitive chain
    const seenAdvisories = new Set<string>();

    for (const via of viaEntries) {
      const advisoryId = via.ghAdvisoryId ?? via.url ?? via.title ?? pkgName;
      if (seenAdvisories.has(advisoryId)) continue;
      seenAdvisories.add(advisoryId);

      const severity = mapSeverity(via.severity ?? vuln.severity);
      const ruleId = via.ghAdvisoryId ?? "dependency-advisory";
      const title = via.title ?? ruleId;
      const url = via.url ?? "";
      const affectedPkg = via.dependency ?? via.name ?? pkgName;
      const range = via.range ?? vuln.range ?? "unknown range";

      const message = `${title} in ${affectedPkg}@${range}${url ? ` (${url})` : ""}`.slice(0, 300);
      const repro = `npm audit --json (run in ${path.relative(normalRoot, appDir).replace(/\\/g, "/") || "."})`.slice(0, 300);

      findings.push({
        id: findingId(runId, TOOL, ruleId, relPackageJson, null),
        run_id: runId,
        tool: NPM_TOOL_RUN_NAME,
        rule_id: ruleId,
        category: "dependency",
        severity,
        confidence: "high",
        file: relPackageJson,
        line: null,
        message,
        evidence: {
          excerpt: `"${affectedPkg}": "${range}"`.slice(0, 200),
          repro: repro.slice(0, 300),
        },
        status: "open",
      });
    }

    // If the vuln has no via entries with advisories, emit one finding from the
    // top-level vuln itself
    if (viaEntries.length === 0) {
      const ruleId = "dependency-advisory";
      const severity = mapSeverity(vuln.severity);
      const range = vuln.range ?? "unknown";
      const message = `Vulnerable dependency: ${pkgName}@${range}`.slice(0, 300);
      const repro = `npm audit --json (run in ${path.relative(normalRoot, appDir).replace(/\\/g, "/") || "."})`.slice(0, 300);

      findings.push({
        id: findingId(runId, TOOL, ruleId, relPackageJson, null),
        run_id: runId,
        tool: NPM_TOOL_RUN_NAME,
        rule_id: ruleId,
        category: "dependency",
        severity,
        confidence: "medium",
        file: relPackageJson,
        line: null,
        message,
        evidence: {
          excerpt: `"${pkgName}": "${range}"`.slice(0, 200),
          repro: repro.slice(0, 300),
        },
        status: "open",
      });
    }
  }

  return {
    toolRun: { tool: NPM_TOOL_RUN_NAME, version: npmVersion, duration_ms: duration, exit: exitCode },
    findings,
    notChecked: null,
  };
}
