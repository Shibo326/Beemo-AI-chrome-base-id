/**
 * Tool handler wiring: maps the six MCP tool names to core runner calls.
 *
 * Rules:
 * - Every path goes through the root jail before use.
 * - Invalid input → error result returned to caller.
 * - Underlying check cannot run → not_checked result, never empty-findings-as-clean.
 * - Internal error → error result, never partial empty findings.
 * - All logs to stderr only.
 */

import path from "node:path";
import { z } from "zod/v4";
import {
  resolvePath,
  runGitleaks,
  runOpengrep,
  runNpmAudit,
  getRuleFiles,
  getAllRuleFiles,
  buildReport,
  newRunId,
} from "@beemo/core";
import type { Finding, NotChecked, ToolRun } from "@beemo/schemas";
import type { RulesetName } from "@beemo/core";

function log(msg: string): void {
  process.stderr.write(`[beemo:mcp-tools] ${msg}\n`);
}

/** CREW_ROOT: the directory to scan when no explicit path is supplied. */
function getRoot(): string {
  const root = process.env["CREW_ROOT"];
  if (!root || !root.trim()) {
    throw new Error("CREW_ROOT environment variable is not set");
  }
  return path.resolve(root);
}

function getGitleaksBin(): string {
  return process.env["GITLEAKS_BIN"] ?? "";
}
function getOpengrepBin(): string {
  return process.env["OPENGREP_BIN"] ?? "";
}

/**
 * Resolve an optional user-supplied path argument against the root jail.
 * Returns the root itself when path is absent or ".".
 */
function jailPath(root: string, userPath: string | undefined): string {
  if (!userPath || userPath === "." || userPath === "") {
    return root;
  }
  return resolvePath(root, userPath);
}

function reportToText(report: ReturnType<typeof buildReport>): string {
  return JSON.stringify(report, null, 2);
}

// ── Tool handlers ────────────────────────────────────────────────────────────

export async function handleScanSecrets(input: { path?: string }): Promise<{ text: string }> {
  const root = getRoot();
  const scanPath = jailPath(root, input.path);
  const runId = newRunId();
  const startedAt = new Date().toISOString();
  log(`scan_secrets: scanning ${path.relative(root, scanPath) || "."}`);

  const result = await runGitleaks({ scanPath, runId, gitleaksBin: getGitleaksBin(), root });

  const report = buildReport({
    runId, startedAt,
    finishedAt: new Date().toISOString(),
    toolsRun: [result.toolRun],
    notChecked: result.notChecked ? [result.notChecked] : [],
    findings: result.findings,
  });
  const text = reportToText(report);
  storeReport(runId, text);
  return { text };
}

export async function handleScanCodeRules(input: {
  path?: string;
  ruleset: RulesetName;
}): Promise<{ text: string }> {
  const root = getRoot();
  const scanPath = jailPath(root, input.path);
  const runId = newRunId();
  const startedAt = new Date().toISOString();
  log(`scan_code_rules: ruleset=${input.ruleset} scanning ${path.relative(root, scanPath) || "."}`);

  const ruleFiles = getRuleFiles(input.ruleset);
  const allFindings: Finding[] = [];
  const allToolRuns: ToolRun[] = [];
  const allNotChecked: NotChecked[] = [];

  for (const rulesPath of ruleFiles) {
    const result = await runOpengrep({ scanPath, runId, opengrepBin: getOpengrepBin(), rulesPath, root });
    allToolRuns.push(result.toolRun);
    if (result.notChecked) { allNotChecked.push(result.notChecked); }
    else { allFindings.push(...result.findings); }
  }

  const report = buildReport({
    runId, startedAt,
    finishedAt: new Date().toISOString(),
    toolsRun: allToolRuns,
    notChecked: allNotChecked,
    findings: allFindings,
  });
  const text = reportToText(report);
  storeReport(runId, text);
  return { text };
}

export async function handleScanDependencies(input: { path?: string }): Promise<{ text: string }> {
  const root = getRoot();
  const scanPath = jailPath(root, input.path);
  const runId = newRunId();
  const startedAt = new Date().toISOString();
  log(`scan_dependencies: scanning ${path.relative(root, scanPath) || "."}`);

  const result = await runNpmAudit({ appDir: scanPath, runId, root });

  const report = buildReport({
    runId, startedAt,
    finishedAt: new Date().toISOString(),
    toolsRun: [result.toolRun],
    notChecked: result.notChecked ? [result.notChecked] : [],
    findings: result.findings,
  });
  const text = reportToText(report);
  storeReport(runId, text);
  return { text };
}

export async function handleRunAll(input: { path?: string }): Promise<{ text: string }> {
  const root = getRoot();
  const scanPath = jailPath(root, input.path);
  const runId = newRunId();
  const startedAt = new Date().toISOString();
  log(`run_all: scanning ${path.relative(root, scanPath) || "."}`);

  const allFindings: Finding[] = [];
  const allToolRuns: ToolRun[] = [];
  const allNotChecked: NotChecked[] = [];

  // Secrets
  const gl = await runGitleaks({ scanPath, runId, gitleaksBin: getGitleaksBin(), root });
  allToolRuns.push(gl.toolRun);
  if (gl.notChecked) { allNotChecked.push(gl.notChecked); } else { allFindings.push(...gl.findings); }

  // Code rules (all rulesets)
  for (const rulesPath of getAllRuleFiles()) {
    const og = await runOpengrep({ scanPath, runId, opengrepBin: getOpengrepBin(), rulesPath, root });
    allToolRuns.push(og.toolRun);
    if (og.notChecked) { allNotChecked.push(og.notChecked); } else { allFindings.push(...og.findings); }
  }

  // Dependencies
  const npm = await runNpmAudit({ appDir: scanPath, runId, root });
  allToolRuns.push(npm.toolRun);
  if (npm.notChecked) { allNotChecked.push(npm.notChecked); } else { allFindings.push(...npm.findings); }

  const report = buildReport({
    runId, startedAt,
    finishedAt: new Date().toISOString(),
    toolsRun: allToolRuns,
    notChecked: allNotChecked,
    findings: allFindings,
  });
  const text = reportToText(report);
  storeReport(runId, text);
  return { text };
}

/** In-memory report store keyed by run_id. */
const reportStore = new Map<string, string>();

export function storeReport(runId: string, reportJson: string): void {
  reportStore.set(runId, reportJson);
}

export function handleGetReport(input: { run_id: string }): { text: string } {
  const stored = reportStore.get(input.run_id);
  if (!stored) {
    throw new Error(`No report found for run_id: ${input.run_id}`);
  }
  return { text: stored };
}

export function handleListNotChecked(input: { run_id: string }): { text: string } {
  const stored = reportStore.get(input.run_id);
  if (!stored) {
    throw new Error(`No report found for run_id: ${input.run_id}`);
  }
  const report = JSON.parse(stored) as { not_checked: NotChecked[] };
  return { text: JSON.stringify(report.not_checked ?? [], null, 2) };
}
