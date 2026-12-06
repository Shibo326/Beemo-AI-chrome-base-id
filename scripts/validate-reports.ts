/**
 * scripts/validate-reports.ts
 *
 * For every .crew/reports/{run_id}/report.json:
 *   1. Validate against the Report schema (packages/schemas).
 *   2. Verify summary counts match findings counts.
 *   3. Scan the sibling report.md for forbidden wording.
 *
 * Also validates the 4 valid fixtures and asserts the 4 invalid fixtures
 * are correctly rejected.
 *
 * Exit 0 = all checks passed.
 * Exit 1 = at least one check failed (message printed to stdout).
 *
 * Run with: npx tsx scripts/validate-reports.ts
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Report } from "@beemo/schemas";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// scripts/out/<script>.js → scripts/out → scripts → repo-root
const repoRoot = path.resolve(__dirname, "../..");

// ── Forbidden wording (case-insensitive) ─────────────────────────────────────

const FORBIDDEN_WORDS = [
  "no vulnerabilities",
  "all clear",
  "passed security",
];
// Single-word checks (must not appear as standalone words)
const FORBIDDEN_SINGLE = ["secure", "safe", "protected"];

function checkForbiddenWording(text: string, label: string): string[] {
  const lower = text.toLowerCase();
  const hits: string[] = [];
  for (const phrase of FORBIDDEN_WORDS) {
    if (lower.includes(phrase)) hits.push(`"${phrase}" in ${label}`);
  }
  for (const word of FORBIDDEN_SINGLE) {
    // whole-word match to avoid false positives ("unsafe" etc.)
    const re = new RegExp(`\\b${word}\\b`, "i");
    if (re.test(text)) hits.push(`"${word}" (whole-word) in ${label}`);
  }
  return hits;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function label(filePath: string): string {
  return path.relative(repoRoot, filePath).replace(/\\/g, "/");
}

function tryParse(filePath: string): { ok: boolean; error?: string; data?: unknown } {
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const data = JSON.parse(raw) as unknown;
    Report.parse(data);
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: String((err as Error).message) };
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

let exitCode = 0;
let checked = 0;

// Valid schema fixtures
const fixturesDir = path.join(repoRoot, "packages", "schemas", "fixtures");
const VALID = ["report.findings.json", "report.no-findings.json", "report.tool-failed.json", "report.large.json"];
const INVALID = ["invalid.absolute-path.json", "invalid.unknown-field.json", "invalid.long-excerpt.json", "invalid.summary-mismatch.json"];

for (const name of VALID) {
  const fp = path.join(fixturesDir, name);
  const r = tryParse(fp);
  if (r.ok) {
    process.stdout.write(`PASS  ${label(fp)}\n`);
  } else {
    process.stdout.write(`FAIL  ${label(fp)}: ${r.error}\n`);
    exitCode = 1;
  }
  checked++;
}

for (const name of INVALID) {
  const fp = path.join(fixturesDir, name);
  const r = tryParse(fp);
  if (!r.ok) {
    process.stdout.write(`PASS  ${label(fp)} (correctly rejected)\n`);
  } else {
    process.stdout.write(`FAIL  ${label(fp)}: schema accepted an invalid fixture\n`);
    exitCode = 1;
  }
  checked++;
}

// Runtime reports in .crew/reports/
const crewDir = path.join(repoRoot, ".crew", "reports");
if (fs.existsSync(crewDir)) {
  for (const entry of fs.readdirSync(crewDir)) {
    const jsonPath = path.join(crewDir, entry, "report.json");
    const mdPath = path.join(crewDir, entry, "report.md");
    if (!fs.existsSync(jsonPath)) continue;

    // 1. Schema validation
    const r = tryParse(jsonPath);
    if (r.ok) {
      process.stdout.write(`PASS  ${label(jsonPath)}\n`);
    } else {
      process.stdout.write(`FAIL  ${label(jsonPath)}: ${r.error}\n`);
      exitCode = 1;
    }
    checked++;

    // 2. Forbidden wording in report.md
    if (fs.existsSync(mdPath)) {
      const mdText = fs.readFileSync(mdPath, "utf8");
      const hits = checkForbiddenWording(mdText, label(mdPath));
      if (hits.length === 0) {
        process.stdout.write(`PASS  ${label(mdPath)} (wording OK)\n`);
      } else {
        for (const h of hits) {
          process.stdout.write(`FAIL  forbidden wording: ${h}\n`);
        }
        exitCode = 1;
      }
      checked++;
    }
  }
}

process.stdout.write(`\nChecked ${checked} file(s). Exit ${exitCode}.\n`);
process.exit(exitCode);
