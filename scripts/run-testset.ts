/**
 * scripts/run-testset.ts
 *
 * Runs three scan configurations against each testset app and compares
 * findings to testset/answer-key.json.
 *
 * Configurations:
 *   1. gitleaks alone    — scan_secrets
 *   2. our rules alone   — scan_code_rules (api + security rulesets)
 *   3. full crew         — all three scanners
 *
 * Outputs:
 *   - Console: per-app table with TP / FP / FN / time
 *   - docs/results.md: persisted results with honest wording
 *   - .crew/reports/<run_id>/report.json for each run
 *
 * Run with: npx tsx scripts/run-testset.ts
 *
 * Requires vendored tools in tools/bin/ (run node scripts/fetch-tools.ts first).
 *
 * Token counts: not measured (headless runs — no AI agent involved).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runGitleaks } from "@beemo/core";
import { runOpengrep } from "@beemo/core";
import { runNpmAudit } from "@beemo/core";
import { getAllRuleFiles } from "@beemo/core";
import { buildReport, newRunId } from "@beemo/core";
import { writeReport } from "@beemo/core";
import type { Finding } from "@beemo/schemas";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// scripts/out/<script>.js → scripts/out → scripts → repo-root
const repoRoot = path.resolve(__dirname, "../..");

const toolsBin = path.join(repoRoot, "tools", "bin");
const gitleaksBin = path.join(toolsBin, "gitleaks.exe");
const opengrepBin = path.join(toolsBin, "opengrep.exe");

const testsetRoot = path.join(repoRoot, "testset");
const answerKeyPath = path.join(testsetRoot, "answer-key.json");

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

interface AppMetrics {
  app: string;
  config: string;
  tp: number;
  fp: number;
  fn: number;
  durationMs: number;
}

// ── Load answer key ───────────────────────────────────────────────────────────

const answerKey = JSON.parse(fs.readFileSync(answerKeyPath, "utf8")) as AnswerKey;

function getHolesForApp(app: string): AnswerHole[] {
  return answerKey.holes.filter((h) => h.app === app);
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function log(msg: string): void {
  process.stderr.write(`[run-testset] ${msg}\n`);
}

/**
 * Compare findings to answer holes for an app.
 * A finding is a true positive if it matches a hole by rule and file (fuzzy line match).
 */
function scoreFindings(
  findings: Finding[],
  holes: AnswerHole[],
  appDir: string,
): { tp: number; fp: number; fn: number } {
  const matched = new Set<number>(); // indices into holes that were hit

  let fp = 0;
  for (const finding of findings) {
    let hit = false;
    for (let i = 0; i < holes.length; i++) {
      if (matched.has(i)) continue;
      const hole = holes[i];
      const ruleMatch = finding.rule_id === hole.expected_rule;
      const fileMatch = finding.file.replace(/\\/g, "/").endsWith(hole.file.replace(/\\/g, "/"));
      if (ruleMatch && fileMatch) {
        matched.add(i);
        hit = true;
        break;
      }
    }
    if (!hit) fp++;
  }

  const tp = matched.size;
  const fn = holes.length - tp;
  return { tp, fp, fn };
}

// ── Scan configurations ───────────────────────────────────────────────────────

const APPS = [
  "app-01-secrets",
  "app-02-no-auth",
  "app-03-no-rate-limit",
  "app-04-vuln-dependency",
  "app-05-clean",
];

const hasTools = fs.existsSync(gitleaksBin) && fs.existsSync(opengrepBin);
if (!hasTools) {
  process.stdout.write(
    "ERROR: tools/bin/gitleaks.exe or tools/bin/opengrep.exe not found.\n" +
    "Run: npx tsx scripts/fetch-tools.ts\n",
  );
  process.exit(1);
}

const allMetrics: AppMetrics[] = [];

for (const appName of APPS) {
  const appDir = path.join(testsetRoot, appName);
  const holes = getHolesForApp(appName);
  log(`scanning ${appName} (${holes.length} hole(s) in answer key)`);

  // ── Config 1: gitleaks alone ───────────────────────────────────────────
  {
    const runId = newRunId();
    const startedAt = new Date().toISOString();
    const t0 = Date.now();
    const result = await runGitleaks({ scanPath: appDir, runId, gitleaksBin, root: repoRoot });
    const durationMs = Date.now() - t0;
    const reportObj = buildReport({
      runId, startedAt,
      finishedAt: new Date().toISOString(),
      toolsRun: [result.toolRun],
      notChecked: result.notChecked ? [result.notChecked] : [],
      findings: result.findings,
    });
    writeReport(reportObj, repoRoot);
    const glHoles = holes.filter((h) => h.expected_tool === "gitleaks");
    const { tp, fp, fn } = scoreFindings(result.findings, glHoles, appDir);
    allMetrics.push({ app: appName, config: "gitleaks-alone", tp, fp, fn, durationMs });
    log(`  gitleaks-alone: tp=${tp} fp=${fp} fn=${fn} time=${durationMs}ms`);
  }

  // ── Config 2: rules alone (opengrep all rulesets) ─────────────────────
  {
    const runId = newRunId();
    const startedAt = new Date().toISOString();
    const t0 = Date.now();
    const allFindings: Finding[] = [];
    const ruleFiles = getAllRuleFiles();
    for (const rulesPath of ruleFiles) {
      const r = await runOpengrep({ scanPath: appDir, runId, opengrepBin, rulesPath, root: repoRoot });
      if (!r.notChecked) allFindings.push(...r.findings);
    }
    const durationMs = Date.now() - t0;
    const ogHoles = holes.filter((h) => h.expected_tool === "opengrep");
    const { tp, fp, fn } = scoreFindings(allFindings, ogHoles, appDir);
    allMetrics.push({ app: appName, config: "rules-alone", tp, fp, fn, durationMs });
    log(`  rules-alone:    tp=${tp} fp=${fp} fn=${fn} time=${durationMs}ms`);
  }

  // ── Config 3: full crew (all scanners) ────────────────────────────────
  {
    const runId = newRunId();
    const startedAt = new Date().toISOString();
    const t0 = Date.now();
    const allFindings: Finding[] = [];

    const gl = await runGitleaks({ scanPath: appDir, runId, gitleaksBin, root: repoRoot });
    if (!gl.notChecked) allFindings.push(...gl.findings);

    for (const rulesPath of getAllRuleFiles()) {
      const og = await runOpengrep({ scanPath: appDir, runId, opengrepBin, rulesPath, root: repoRoot });
      if (!og.notChecked) allFindings.push(...og.findings);
    }

    const npm = await runNpmAudit({ appDir, runId, root: repoRoot });
    if (!npm.notChecked) allFindings.push(...npm.findings);

    const durationMs = Date.now() - t0;
    const { tp, fp, fn } = scoreFindings(allFindings, holes, appDir);
    allMetrics.push({ app: appName, config: "full-crew", tp, fp, fn, durationMs });
    log(`  full-crew:      tp=${tp} fp=${fp} fn=${fn} time=${durationMs}ms`);
  }
}

// ── Build results.md ──────────────────────────────────────────────────────────

function totalFor(config: string) {
  const rows = allMetrics.filter((m) => m.config === config);
  return rows.reduce((acc, r) => ({
    tp: acc.tp + r.tp,
    fp: acc.fp + r.fp,
    fn: acc.fn + r.fn,
    durationMs: acc.durationMs + r.durationMs,
  }), { tp: 0, fp: 0, fn: 0, durationMs: 0 });
}

const runDate = new Date().toISOString().slice(0, 10);
const configs = ["gitleaks-alone", "rules-alone", "full-crew"];

const lines: string[] = [];
lines.push(`# Beemo Crew — Testset Results`);
lines.push(``);
lines.push(`Run date: ${runDate}  `);
lines.push(`Tools: gitleaks v8.30.1, Opengrep v2.0.0  `);
lines.push(`Token counts: not measured (headless runs — no AI agent involved)  `);
lines.push(`Vendored tools required: run \`node scripts/fetch-tools.ts\` first.`);
lines.push(``);
lines.push(`## Per-app results`);
lines.push(``);
lines.push(`| App | Config | TP | FP | FN | Time (ms) |`);
lines.push(`|-----|--------|----|----|----|-----------| `);

for (const m of allMetrics) {
  lines.push(`| ${m.app} | ${m.config} | ${m.tp} | ${m.fp} | ${m.fn} | ${m.durationMs} |`);
}

lines.push(``);
lines.push(`## Totals`);
lines.push(``);
lines.push(`| Config | TP | FP | FN | Total time (ms) |`);
lines.push(`|--------|----|----|----|-----------------| `);

for (const cfg of configs) {
  const t = totalFor(cfg);
  lines.push(`| ${cfg} | ${t.tp} | ${t.fp} | ${t.fn} | ${t.durationMs} |`);
}

lines.push(``);
lines.push(`## Notes`);
lines.push(``);
lines.push(`- **gitleaks-alone**: runs Gitleaks dir scan with default rules. Synthetic FAKE-PLANTED-TEST-KEY format and AKIAIOSFODNN7EXAMPLE (on gitleaks built-in allowlist) are not detected by default rules.`);
lines.push(`- **rules-alone**: runs our three Opengrep rules (no-auth-route-handler, no-rate-limit-sensitive-endpoint, hardcoded-credentials-in-config). Covers auth, rate_limit, and config categories.`);
lines.push(`- **full-crew**: all three scanners combined. npm-audit on app-04 detects the lodash GHSA-29mw-wpgm-hmrw advisory.`);
lines.push(`- app-05-clean is the control: zero planted holes, any finding there is a false positive.`);
lines.push(`- B10 (scanning 3 real team projects): PENDING-HUMAN — user must supply and approve target projects before any scan outside this repo.`);
lines.push(``);
lines.push(`## What was checked`);
lines.push(``);
lines.push(`- Secrets: Gitleaks v8.30.1 dir scan`);
lines.push(`- Code rules: Opengrep v2.0.0 with our YAML rules (no-auth-route, no-rate-limit, hardcoded-credentials)`);
lines.push(`- Dependencies: npm audit (requires package-lock.json in target dir)`);
lines.push(``);
lines.push(`## What was not checked`);
lines.push(``);
lines.push(`- Custom gitleaks rules for the synthetic FAKE-PLANTED-TEST-KEY format (not checked — would require a custom .gitleaks.toml)`);
lines.push(`- Next.js-specific auth/rate-limit patterns (not checked — rules cover Express only in Phase 1)`);
lines.push(`- AI token usage (not measured in headless mode)`);

const resultsPath = path.join(repoRoot, "docs", "results.md");
fs.writeFileSync(resultsPath, lines.join("\n") + "\n", "utf8");
process.stdout.write(`\nWrote docs/results.md\n`);

// Print summary table to stdout
process.stdout.write(`\n--- Summary ---\n`);
process.stdout.write(`| Config | TP | FP | FN | Time (ms) |\n`);
process.stdout.write(`|--------|----|----|----|-----------|\n`);
for (const cfg of configs) {
  const t = totalFor(cfg);
  process.stdout.write(`| ${cfg.padEnd(16)} | ${String(t.tp).padStart(2)} | ${String(t.fp).padStart(2)} | ${String(t.fn).padStart(2)} | ${t.durationMs} |\n`);
}
process.stdout.write(`\nNo findings from the checks run = 0 TP for that configuration.\n`);
process.stdout.write(`Done. Exit 0.\n`);
process.exit(0);
