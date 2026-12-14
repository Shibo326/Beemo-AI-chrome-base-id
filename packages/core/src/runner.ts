/**
 * Runner: orchestrates all three scanners and produces a validated Report.
 *
 * All logs go to stderr only. stdout is never written.
 */

import path from "node:path";
import type { Finding, NotChecked, ToolRun } from "@beemo/schemas";
import { Report } from "@beemo/schemas";
import { buildReport, newRunId } from "./normalize.js";
import { Redactor } from "./redactor.js";
import { scanWithGitleaks } from "./scanners/gitleaks.js";
import { scanWithOpengrep } from "./scanners/opengrep.js";
import { runNpmAudit } from "./scanners/npm-audit.js";
import { writeReport } from "./report/writer.js";

export interface RunnerParams {
  root: string;
  runId?: string;
  gitleaksBin: string;
  opengrepBin: string;
  rulePaths: string[];
  baselinePath?: string;
}

export interface RunnerResult {
  report: ReturnType<typeof Report.parse>;
  runId: string;
}

function log(msg: string): void {
  process.stderr.write(`[beemo:runner] ${msg}\n`);
}

/**
 * Apply the redactor to all string fields that may carry user content.
 */
function redactFinding(finding: Finding, redactor: Redactor): Finding {
  return {
    ...finding,
    message: redactor.redact(finding.message),
    evidence: {
      excerpt: redactor.redact(finding.evidence.excerpt),
      repro: finding.evidence.repro, // repro is a command template, not raw data
    },
  };
}

/**
 * Run all three scanners and build a validated Report.
 * Throws if the Report schema validation fails.
 */
export async function run(params: RunnerParams): Promise<ReturnType<typeof Report.parse>> {
  const { root, gitleaksBin, opengrepBin, rulePaths, baselinePath } = params;
  const runId = params.runId ?? newRunId();
  const startedAt = new Date().toISOString();

  const redactor = new Redactor([]);

  const toolsRun: ToolRun[] = [];
  const notChecked: NotChecked[] = [];
  const rawFindings: Finding[] = [];

  const resolvedRoot = path.resolve(root);

  // ── Secrets scanner (gitleaks) ──────────────────────────────────────────
  log("starting gitleaks scan");
  try {
    const gitleaksResult = await scanWithGitleaks({
      targetPath: resolvedRoot,
      runId,
      gitleaksBin,
      root: resolvedRoot,
      baselinePath,
    });
    toolsRun.push(gitleaksResult.toolRun);
    if (gitleaksResult.notChecked) {
      notChecked.push(gitleaksResult.notChecked);
    } else {
      rawFindings.push(...gitleaksResult.findings);
    }
    log(`gitleaks done: ${gitleaksResult.findings.length} finding(s)`);
  } catch (err) {
    log(`gitleaks threw: ${String((err as Error).message)}`);
    notChecked.push({ what: "gitleaks", reason: `scanner threw: ${String((err as Error).message)}` });
  }

  // ── Code rules scanner (opengrep, one run per rule file) ────────────────
  for (const rulesPath of rulePaths) {
    const ruleName = path.basename(rulesPath, path.extname(rulesPath));
    log(`starting opengrep scan with ${ruleName}`);
    try {
      const opengrepResult = await scanWithOpengrep({
        targetPath: resolvedRoot,
        runId,
        opengrepBin,
        rulesPath,
        root: resolvedRoot,
      });
      toolsRun.push(opengrepResult.toolRun);
      if (opengrepResult.notChecked) {
        notChecked.push(opengrepResult.notChecked);
      } else {
        rawFindings.push(...opengrepResult.findings);
      }
      log(`opengrep (${ruleName}) done: ${opengrepResult.findings.length} finding(s)`);
    } catch (err) {
      log(`opengrep (${ruleName}) threw: ${String((err as Error).message)}`);
      notChecked.push({ what: `opengrep:${ruleName}`, reason: `scanner threw: ${String((err as Error).message)}` });
    }
  }

  // ── Dependency scanner (npm audit) ──────────────────────────────────────
  log("starting npm audit scan");
  try {
    const npmResult = await runNpmAudit({
      appDir: resolvedRoot,
      runId,
      root: resolvedRoot,
    });
    toolsRun.push(npmResult.toolRun);
    if (npmResult.notChecked) {
      notChecked.push(npmResult.notChecked);
    } else {
      rawFindings.push(...npmResult.findings);
    }
    log(`npm audit done: ${npmResult.findings.length} finding(s)`);
  } catch (err) {
    log(`npm audit threw: ${String((err as Error).message)}`);
    notChecked.push({ what: "npm-audit", reason: `scanner threw: ${String((err as Error).message)}` });
  }

  // ── Redact all findings ─────────────────────────────────────────────────
  const findings = rawFindings.map((f) => redactFinding(f, redactor));

  const finishedAt = new Date().toISOString();

  const reportObj = buildReport({
    runId,
    startedAt,
    finishedAt,
    toolsRun,
    notChecked,
    findings,
  });

  // Validate against the schema — throws ZodError if invalid
  const parsed = Report.parse(reportObj);
  log(`report built: ${findings.length} finding(s), ${notChecked.length} not-checked`);

  // ── Write report to disk ─────────────────────────────────────────────────
  try {
    const { jsonPath, mdPath } = writeReport(parsed, resolvedRoot);
    log(`report written: ${jsonPath}`);
    log(`markdown written: ${mdPath}`);
  } catch (err) {
    log(`writeReport failed: ${String((err as Error).message)}`);
  }

  return parsed;
}
