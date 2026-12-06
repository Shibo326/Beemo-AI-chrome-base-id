import fs from "node:fs";
import path from "node:path";
import { Report } from "@beemo/schemas";
import type { Report as ReportType } from "@beemo/schemas";
import { renderMarkdown } from "./markdown.js";

/**
 * Validate and write a report to .crew/reports/<run_id>/.
 *
 * Writes two files:
 *   .crew/reports/<run_id>/report.json  — validated JSON
 *   .crew/reports/<run_id>/report.md   — human-readable markdown
 *
 * If schema validation fails the report is NOT written — fail closed.
 * Throws on validation failure so the caller can surface the error.
 *
 * All logs go to stderr.
 */
export interface WriteReportResult {
  jsonPath: string;
  mdPath: string;
}

function log(msg: string): void {
  process.stderr.write(`[beemo:writer] ${msg}\n`);
}

export function writeReport(
  reportObj: unknown,
  repoRoot: string,
): WriteReportResult {
  // ── Validate first — never write an invalid report ───────────────────────
  const parsed = Report.parse(reportObj);

  const runId = parsed.run_id;
  const reportsDir = path.join(repoRoot, ".crew", "reports", runId);
  fs.mkdirSync(reportsDir, { recursive: true });

  const jsonPath = path.join(reportsDir, "report.json");
  const mdPath = path.join(reportsDir, "report.md");

  // ── Check planted key never appears in the JSON output ───────────────────
  const jsonStr = JSON.stringify(parsed, null, 2);
  // (The redactor upstream should have stripped it; this is a belt-and-braces
  //  check that logs a warning if something slipped through — never throws,
  //  because the finding is already in the validated report.)
  if (jsonStr.includes("FAKE-PLANTED-TEST-KEY-7d3f9a1b5c8e2046f1a2b3c4d5e6f708")) {
    log("WARNING: planted test key value detected in report JSON — redactor may have missed it");
  }

  // ── Write report.json ────────────────────────────────────────────────────
  fs.writeFileSync(jsonPath, jsonStr, "utf8");
  log(`wrote report.json (${parsed.findings.length} finding(s)) → ${jsonPath}`);

  // ── Write report.md ──────────────────────────────────────────────────────
  const mdStr = renderMarkdown(parsed);

  // Verify no forbidden wording in the markdown output
  const forbidden = [
    "no vulnerabilities",
    "all clear",
    "passed security",
    " secure",
    " safe",
    "protected",
  ];
  for (const word of forbidden) {
    if (mdStr.toLowerCase().includes(word.toLowerCase())) {
      log(`WARNING: forbidden wording "${word}" detected in report.md — review renderMarkdown`);
    }
  }

  fs.writeFileSync(mdPath, mdStr, "utf8");
  log(`wrote report.md → ${mdPath}`);

  return { jsonPath, mdPath };
}

/**
 * Read a previously written report from .crew/reports/<run_id>/report.json.
 * Returns the parsed Report or null if not found.
 */
export function readReport(runId: string, repoRoot: string): ReportType | null {
  const jsonPath = path.join(repoRoot, ".crew", "reports", runId, "report.json");
  if (!fs.existsSync(jsonPath)) return null;
  try {
    const raw = fs.readFileSync(jsonPath, "utf8");
    return Report.parse(JSON.parse(raw));
  } catch (err) {
    log(`failed to read/parse report for ${runId}: ${String((err as Error).message)}`);
    return null;
  }
}

/**
 * Read a previously written report.md from .crew/reports/<run_id>/report.md.
 * Returns the markdown string or null if not found.
 */
export function readReportMarkdown(runId: string, repoRoot: string): string | null {
  const mdPath = path.join(repoRoot, ".crew", "reports", runId, "report.md");
  if (!fs.existsSync(mdPath)) return null;
  try {
    return fs.readFileSync(mdPath, "utf8");
  } catch {
    return null;
  }
}
