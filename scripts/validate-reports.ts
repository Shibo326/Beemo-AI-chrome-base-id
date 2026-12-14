/**
 * scripts/validate-reports.ts
 *
 * Validates report JSON files against the Report schema from @beemo/schemas.
 *
 * - 4 valid fixtures must PASS (schema accepts them).
 * - 4 invalid fixtures must FAIL (schema rejects them).
 * - Every report.json under .crew/reports/ must PASS.
 *
 * Exit 0 = all checks passed. Exit 1 = at least one check failed.
 *
 * Run with: npx tsx scripts/validate-reports.ts
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Report } from "@beemo/schemas";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// scripts/ is one level below repo root when run with tsx
const repoRoot = path.resolve(__dirname, "..");

const fixturesDir = path.join(repoRoot, "packages", "schemas", "fixtures");

const VALID_FIXTURES = [
  "report.findings.json",
  "report.no-findings.json",
  "report.tool-failed.json",
  "report.large.json",
];

const INVALID_FIXTURES = [
  "invalid.absolute-path.json",
  "invalid.unknown-field.json",
  "invalid.long-excerpt.json",
  "invalid.summary-mismatch.json",
];

function rel(filePath: string): string {
  return path.relative(repoRoot, filePath).replace(/\\/g, "/");
}

function tryParse(filePath: string): string | null {
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const data = JSON.parse(raw) as unknown;
    Report.parse(data);
    return null; // null = passed
  } catch (err) {
    return String((err as Error).message);
  }
}

let exitCode = 0;

// Valid fixtures — schema must accept each one
for (const name of VALID_FIXTURES) {
  const fp = path.join(fixturesDir, name);
  const err = tryParse(fp);
  if (err === null) {
    process.stdout.write(`PASS  ${rel(fp)}\n`);
  } else {
    process.stdout.write(`FAIL  ${rel(fp)}: ${err}\n`);
    exitCode = 1;
  }
}

// Invalid fixtures — schema must reject each one
for (const name of INVALID_FIXTURES) {
  const fp = path.join(fixturesDir, name);
  const err = tryParse(fp);
  if (err !== null) {
    process.stdout.write(`PASS  ${rel(fp)} (correctly rejected)\n`);
  } else {
    process.stdout.write(`FAIL  ${rel(fp)}: schema accepted an invalid fixture — it should have been rejected\n`);
    exitCode = 1;
  }
}

// Runtime reports — every report.json under .crew/reports/ must pass
const crewReportsDir = path.join(repoRoot, ".crew", "reports");
if (fs.existsSync(crewReportsDir)) {
  for (const entry of fs.readdirSync(crewReportsDir)) {
    const reportPath = path.join(crewReportsDir, entry, "report.json");
    if (!fs.existsSync(reportPath)) continue;
    const err = tryParse(reportPath);
    if (err === null) {
      process.stdout.write(`PASS  ${rel(reportPath)}\n`);
    } else {
      process.stdout.write(`FAIL  ${rel(reportPath)}: ${err}\n`);
      exitCode = 1;
    }
  }
}

process.exit(exitCode);
