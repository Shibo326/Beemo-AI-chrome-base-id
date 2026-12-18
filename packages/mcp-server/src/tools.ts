/**
 * Tool handler wiring: maps the nine MCP tool names to core runner / router calls.
 *
 * Rules:
 * - Every path goes through the root jail before use.
 * - Invalid input → error result returned to caller.
 * - Underlying check cannot run → not_checked result, never empty-findings-as-clean.
 * - Internal error → error result, never partial empty findings.
 * - All logs to stderr only.
 * - Never log prompt, response content, or API keys to stderr.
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
import { routeLLM, readQuotaChecked, defaultQuotaPath, summarizeTokenUsage } from "@beemo/router";
import { getAvailableProviders, AnthropicProvider, OpenAIProvider, GoogleProvider, GroqProvider, MistralProvider } from "@beemo/router";
import type { TaskType } from "@beemo/router";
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

// ── Router input schemas (exported for test use) ─────────────────────────────

export const RouteLLMInputSchema = z.object({
  prompt: z.string().min(1).max(100000),
  task_type: z.enum(['code_review', 'code_edit', 'summarize', 'reasoning', 'fast_scan', 'embeddings', 'auto']).optional(),
  budget: z.enum(['free', 'pro', 'auto']).optional(),
  max_tokens: z.number().int().positive().max(32000).optional(),
}).strict();

export const GetQuotaStatusInputSchema = z.object({}).strict();

export const ListRoutingRulesInputSchema = z.object({}).strict();

// ── route_llm ────────────────────────────────────────────────────────────────

export async function handleRouteLLM(input: z.infer<typeof RouteLLMInputSchema>): Promise<{ text: string }> {
  const result = await routeLLM({
    prompt: input.prompt,
    taskType: input.task_type as TaskType | undefined,
    budget: input.budget,
    maxTokens: input.max_tokens,
  });

  const output = {
    response: result.response,
    model_used: result.model,
    provider: result.provider,
    tokens_used: result.tokensUsed,
    duration_ms: result.durationMs,
    routing_decision: result.decision,
  };
  return { text: JSON.stringify(output, null, 2) };
}

// ── get_quota_status ─────────────────────────────────────────────────────────

export function handleGetQuotaStatus(_input: Record<string, never>): { text: string } {
  // All 5 provider classes — instantiate fresh to read current env
  const allProviders = [
    new AnthropicProvider(),
    new OpenAIProvider(),
    new GoogleProvider(),
    new GroqProvider(),
    new MistralProvider(),
  ];

  const available: Array<{
    name: string;
    available: boolean;
    models: Array<{ id: string; quota_used_tokens: number; free: boolean }>;
  }> = [];
  const not_checked: Array<{ what: string; reason: string }> = [];

  for (const provider of allProviders) {
    if (!provider.isAvailable()) {
      not_checked.push({
        what: provider.name,
        reason: 'API key not set — provider skipped.',
      });
      continue;
    }
    available.push({
      name: provider.name,
      available: true,
      models: provider.models().map((m) => ({
        id: m.id,
        // quota_used_tokens would need a quota store; we return 0 here (not loaded) unless quotaPath is provided
        quota_used_tokens: 0,
        free: m.free,
      })),
    });
  }

  const quotaRead = readQuotaChecked(defaultQuotaPath());
  if (!quotaRead.ok) not_checked.push({ what: 'token_metrics', reason: quotaRead.error });
  const token_metrics = quotaRead.ok ? summarizeTokenUsage(quotaRead.store) : null;
  const output = { providers: available, not_checked, token_metrics };
  return { text: JSON.stringify(output, null, 2) };
}

// ── list_routing_rules ───────────────────────────────────────────────────────

export function handleListRoutingRules(_input: Record<string, never>): { text: string } {
  const rules: Array<{
    task_type: string;
    primary_model: string;
    primary_provider: string;
    fallback_model: string;
    fallback_provider: string;
    reason: string;
  }> = [
    {
      task_type: 'code_review',
      primary_model: 'claude-sonnet-4-5',
      primary_provider: 'anthropic',
      fallback_model: 'llama-3.1-70b',
      fallback_provider: 'groq',
      reason: 'Best code reasoning; Llama 70B as free fallback.',
    },
    {
      task_type: 'code_edit',
      primary_model: 'claude-sonnet-4-5',
      primary_provider: 'anthropic',
      fallback_model: 'gemini-1.5-flash',
      fallback_provider: 'google',
      reason: 'Fast edits; Gemini Flash as free fallback.',
    },
    {
      task_type: 'summarize',
      primary_model: 'gemini-1.5-flash',
      primary_provider: 'google',
      fallback_model: 'gemini-1.5-flash',
      fallback_provider: 'google',
      reason: 'Cheap and fast; free tier covers most summarization.',
    },
    {
      task_type: 'reasoning',
      primary_model: 'o1-mini',
      primary_provider: 'openai',
      fallback_model: 'claude-sonnet-4-5',
      fallback_provider: 'anthropic',
      reason: 'Chain-of-thought; Claude Sonnet as fallback.',
    },
    {
      task_type: 'fast_scan',
      primary_model: 'gemini-1.5-flash',
      primary_provider: 'google',
      fallback_model: 'llama-3.1-8b',
      fallback_provider: 'groq',
      reason: 'Speed priority; Llama 8B on Groq as free fallback.',
    },
    {
      task_type: 'embeddings',
      primary_model: 'text-embedding-3-small',
      primary_provider: 'openai',
      fallback_model: 'text-embedding-004',
      fallback_provider: 'google',
      reason: 'Vector search; Gemini text-embedding as fallback.',
    },
    {
      task_type: 'auto',
      primary_model: '(scorer decides)',
      primary_provider: '(scorer decides)',
      fallback_model: '(scorer decides)',
      fallback_provider: '(scorer decides)',
      reason: 'Router scores all available models and picks the highest score.',
    },
  ];
  return { text: JSON.stringify({ rules }, null, 2) };
}
