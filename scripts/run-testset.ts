/**
 * scripts/run-testset.ts
 *
 * Runs the full crew scanner against each testset app, scores results against
 * testset/answer-key.json, writes per-run reports under .crew/reports/, and
 * writes docs/results.md with a TP/FP/FN table.
 *
 * Also checks:
 *   - app-01-secrets: the hardcoded-credentials rule must produce at least one
 *     finding at config.js (planted key detection). Prints a MISS warning if not.
 *   - Every produced report.json and report.md must NOT contain the literal
 *     planted key value (redaction working).
 *
 * Run with: npx tsx scripts/run-testset.ts
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  runGitleaks,
  runOpengrep,
  runNpmAudit,
  getAllRuleFiles,
  buildReport,
  writeReport,
  newRunId,
} from "@beemo/core";
import type { Finding, Report as ReportType } from "@beemo/schemas";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// scripts/ is one level below repo root when run with tsx
const repoRoot = path.resolve(__dirname, "..");

const toolsBin = path.join(repoRoot, "tools", "bin");
const gitleaksBin = path.join(toolsBin, "gitleaks.exe");
const opengrepBin = path.join(toolsBin, "opengrep", "opengrep.exe");

const testsetRoot = path.join(repoRoot, "testset");
const answerKeyPath = path.join(testsetRoot, "answer-key.json");

// The literal value of the planted key in app-01-secrets/config.js.
// This exact string must NOT appear in any report output (redaction check).
// The finding itself must be detected (TP check for app-01).
const PLANTED_KEY_VALUE = "FAKE-PLANTED-TEST-KEY-7d3f9a1b5c8e2046f1a2b3c4d5e6f708";

// ── Types ─────────────────────────────────────────────────────────────────────

interface AnswerHole {
  app: string;
  category: string;
  file: string;
  line_start: number;
  line_end: number;
  expected_tool: string;
  expected_rule: string;
  description?: string;
}

interface AnswerKey {
  answer_key_version: string;
  holes: AnswerHole[];
}

interface AppResult {
  app: string;
  tp: number;
  fp: number;
  fn: number;
  durationMs: number;
  toolsRun: string[];
  notChecked: Array<{ what: string; reason: string }>;
  runId: string;
}

// ── Load answer key ───────────────────────────────────────────────────────────

const answerKey = JSON.parse(fs.readFileSync(answerKeyPath, "utf8")) as AnswerKey;

function holesForApp(app: string): AnswerHole[] {
  return answerKey.holes.filter((h) => h.app === app);
}

// ── Scoring ───────────────────────────────────────────────────────────────────

/**
 * Score findings against answer holes.
 * A TP requires matching rule_id and file (suffix match, forward slashes).
 */
function score(
  findings: Finding[],
  holes: AnswerHole[],
): { tp: number; fp: number; fn: number } {
  const matched = new Set<number>();

  let fp = 0;
  for (const f of findings) {
    let hit = false;
    for (let i = 0; i < holes.length; i++) {
      if (matched.has(i)) continue;
      const h = holes[i];
      const ruleMatch = f.rule_id === h.expected_rule;
      const fileMatch = f.file.replace(/\\/g, "/").endsWith(h.file.replace(/\\/g, "/"));
      if (ruleMatch && fileMatch) {
        matched.add(i);
        hit = true;
        break;
      }
    }
    if (!hit) fp++;
  }

  return { tp: matched.size, fp, fn: holes.length - matched.size };
}

// ── Tool check ────────────────────────────────────────────────────────────────

if (!fs.existsSync(gitleaksBin)) {
  process.stdout.write(`ERROR: gitleaks binary not found at ${gitleaksBin}\n`);
  process.stdout.write(`Run: npx tsx scripts/fetch-tools.ts\n`);
  process.exit(1);
}
if (!fs.existsSync(opengrepBin)) {
  process.stdout.write(`ERROR: opengrep binary not found at ${opengrepBin}\n`);
  process.stdout.write(`Run: npx tsx scripts/fetch-tools.ts\n`);
  process.exit(1);
}

// ── Scan each app ─────────────────────────────────────────────────────────────

const APPS = [
  "app-01-secrets",
  "app-02-no-auth",
  "app-03-no-rate-limit",
  "app-04-vuln-dependency",
  "app-05-clean",
];

const results: AppResult[] = [];
let overallExitCode = 0;

for (const appName of APPS) {
  const appDir = path.join(testsetRoot, appName);
  const holes = holesForApp(appName);
  process.stderr.write(`[run-testset] scanning ${appName} (${holes.length} hole(s) in answer key)\n`);

  const runId = newRunId();
  const startedAt = new Date().toISOString();
  const t0 = Date.now();

  const allFindings: Finding[] = [];
  const toolsRun: ReportType["tools_run"] = [];
  const notChecked: ReportType["not_checked"] = [];

  // Gitleaks
  const gl = await runGitleaks({ scanPath: appDir, runId, gitleaksBin, root: appDir });
  toolsRun.push(gl.toolRun);
  if (gl.notChecked) {
    notChecked.push(gl.notChecked);
  } else {
    allFindings.push(...gl.findings);
  }

  // Opengrep — all rule files
  for (const rulesPath of getAllRuleFiles()) {
    const og = await runOpengrep({ scanPath: appDir, runId, opengrepBin, rulesPath, root: appDir });
    toolsRun.push(og.toolRun);
    if (og.notChecked) {
      notChecked.push(og.notChecked);
    } else {
      allFindings.push(...og.findings);
    }
  }

  // npm audit
  const npm = await runNpmAudit({ appDir, runId, root: appDir });
  toolsRun.push(npm.toolRun);
  if (npm.notChecked) {
    notChecked.push(npm.notChecked);
  } else {
    allFindings.push(...npm.findings);
  }

  const durationMs = Date.now() - t0;

  // Write report
  const reportObj = buildReport({
    runId,
    startedAt,
    finishedAt: new Date().toISOString(),
    toolsRun,
    notChecked,
    findings: allFindings,
  });
  const { jsonPath, mdPath } = writeReport(reportObj, repoRoot);

  // Redaction check — planted key value must NOT appear in report files
  const jsonContent = fs.readFileSync(jsonPath, "utf8");
  const mdContent = fs.readFileSync(mdPath, "utf8");
  if (jsonContent.includes(PLANTED_KEY_VALUE)) {
    process.stdout.write(`REDACTION FAIL: planted key value found in ${jsonPath}\n`);
    overallExitCode = 1;
  }
  if (mdContent.includes(PLANTED_KEY_VALUE)) {
    process.stdout.write(`REDACTION FAIL: planted key value found in ${mdPath}\n`);
    overallExitCode = 1;
  }

  // Score
  const { tp, fp, fn } = score(allFindings, holes);

  results.push({
    app: appName,
    tp,
    fp,
    fn,
    durationMs,
    toolsRun: toolsRun.map((t) => `${t.tool} v${t.version}`),
    notChecked,
    runId,
  });

  process.stderr.write(`[run-testset]   tp=${tp} fp=${fp} fn=${fn} time=${durationMs}ms\n`);
}

// ── app-01 planted-key detection check ───────────────────────────────────────
// The hardcoded-credentials rule must have produced a finding at config.js.
// (gitleaks may also catch it; either counts as detection.)

const app01Result = results.find((r) => r.app === "app-01-secrets");
if (app01Result && app01Result.tp < 1) {
  process.stdout.write(
    `MISS WARNING: app-01-secrets has 0 true positives — ` +
    `the planted key at config.js was not detected by any scanner. ` +
    `Check that gitleaks and opengrep binaries ran correctly.\n`,
  );
}

// ── Write docs/results.md ─────────────────────────────────────────────────────

const runDate = new Date().toISOString().slice(0, 10);

const allToolsRun = [...new Set(results.flatMap((r) => r.toolsRun))];
const allNotChecked = results.flatMap((r) => r.notChecked);
const uniqueNotChecked = allNotChecked.filter(
  (nc, i, arr) => arr.findIndex((x) => x.what === nc.what) === i,
);

const md: string[] = [];
md.push(`# Beemo Crew — Testset Results`);
md.push(``);
md.push(`Run date: ${runDate}`);
md.push(``);
md.push(`## Results`);
md.push(``);
md.push(`| App | TP | FP | FN | Duration (ms) |`);
md.push(`|-----|----|----|----|--------------|`);
for (const r of results) {
  md.push(`| ${r.app} | ${r.tp} | ${r.fp} | ${r.fn} | ${r.durationMs} |`);
}
md.push(``);
md.push(`## What was checked`);
md.push(``);
for (const tool of allToolsRun) {
  md.push(`- ${tool}`);
}
md.push(``);
md.push(`## What was not checked`);
md.push(``);
if (uniqueNotChecked.length === 0) {
  md.push(`No findings from the checks run — all scanners completed without errors.`);
} else {
  for (const nc of uniqueNotChecked) {
    md.push(`- **${nc.what}**: ${nc.reason}`);
  }
}
md.push(``);
md.push(`---`);
md.push(`*TP = true positive, FP = false positive, FN = false negative.*`);
md.push(`*Counts are for the full-crew configuration (all three scanners combined).*`);

const resultsPath = path.join(repoRoot, "docs", "results.md");
fs.writeFileSync(resultsPath, md.join("\n") + "\n", "utf8");

// ── Print summary ─────────────────────────────────────────────────────────────

process.stdout.write(`\nWrote ${resultsPath}\n\n`);
process.stdout.write(`| App                   | TP | FP | FN | Duration (ms) |\n`);
process.stdout.write(`|-----------------------|----|----|----|---------------|\n`);
for (const r of results) {
  process.stdout.write(
    `| ${r.app.padEnd(21)} | ${String(r.tp).padStart(2)} | ${String(r.fp).padStart(2)} | ${String(r.fn).padStart(2)} | ${r.durationMs} |\n`,
  );
}

process.stdout.write(`\nNo findings from the checks run = 0 TP for that app.\n`);

process.exit(overallExitCode);
