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
import { mkdirSync } from "node:fs";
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
import {
  classifyPrompt,
  scoreModels,
  loadQuota,
  saveQuota,
  recordUsage,
  readQuotaChecked,
  summarizeTokenUsage,
  modelTier,
  getAvailableProviders,
  AnthropicProvider,
  OpenAIProvider,
  GoogleProvider,
  GroqProvider,
  MistralProvider,
} from "@beemo/router";
import type { TaskType, RoutingDecision, Provider, ProviderModel } from "@beemo/router";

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

// ── LLM Router tool handlers ─────────────────────────────────────────────────

/** CREW_QUOTA_PATH when set, else .crew/quota.json relative to CREW_ROOT, or process.cwd() if unset. */
function getQuotaPath(): string {
  const explicit = process.env["CREW_QUOTA_PATH"]?.trim();
  if (explicit) return explicit;
  const root = process.env["CREW_ROOT"]?.trim() || process.cwd();
  return path.join(path.resolve(root), ".crew", "quota.json");
}

const RouteLlmInputSchema = z.object({
  prompt: z.string().max(100000),
  task_type: z.enum([
    "code_review", "code_edit", "summarize", "reasoning",
    "fast_scan", "embeddings", "auto",
  ] as const).optional(),
  budget: z.enum(["free", "pro", "auto"]).default("auto"),
  max_tokens: z.number().int().positive().max(32000).default(2048),
}).strict();

export async function handleRouteLlm(
  input: unknown,
): Promise<{ text: string; isError?: boolean }> {
  const parsed = RouteLlmInputSchema.safeParse(input);
  if (!parsed.success) {
    return { isError: true, text: `Invalid input: ${parsed.error.message}` };
  }

  const { prompt, task_type, budget, max_tokens } = parsed.data;

  // Classify
  const classification =
    task_type !== undefined && task_type !== "auto"
      ? { taskType: task_type as TaskType, confidence: "high" as const, reason: "Caller-supplied task type.", signals: [] }
      : classifyPrompt(prompt);

  const task: TaskType = classification.taskType;

  // Load quota
  const quotaPath = getQuotaPath();
  let quota = loadQuota(quotaPath);

  // Score models
  const providers = getAvailableProviders();
  const scores = scoreModels(task, providers, quota, budget);

  if (scores.length === 0 || providers.length === 0) {
    return {
      isError: true,
      text: JSON.stringify({
        error: "No LLM providers available. Set at least one API key in .env.",
        not_checked: [{ what: "route_llm", reason: "No provider API keys configured" }],
      }),
    };
  }

  const winner = scores[0]!;

  // Find the winning provider instance
  const winningProvider = providers.find((p: Provider) => p.name === winner.provider);
  if (!winningProvider) {
    return {
      isError: true,
      text: JSON.stringify({
        error: "No LLM providers available. Set at least one API key in .env.",
        not_checked: [{ what: "route_llm", reason: "No provider API keys configured" }],
      }),
    };
  }

  // Call the provider
  let providerResponse: Awaited<ReturnType<typeof winningProvider.call>>;
  try {
    providerResponse = await winningProvider.call({
      model: winner.model,
      prompt,
      maxTokens: max_tokens,
      temperature: 0.3,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    log(`[beemo:route_llm] provider call failed: ${msg}`);
    return { isError: true, text: `Provider call failed: ${msg}` };
  }

  // Record usage
  const meta = winningProvider.models().find((m: ProviderModel) => m.id === winner.model);
  quota = recordUsage(quota, winner.provider, winner.model, providerResponse.tokensUsed, meta && modelTier(meta));
  try {
    mkdirSync(path.dirname(quotaPath), { recursive: true });
    saveQuota(quotaPath, quota);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    log(`[beemo:route_llm] quota save failed: ${msg}`);
  }

  const decision: RoutingDecision = {
    taskType: classification.taskType,
    classification,
    selectedProvider: winner.provider,
    selectedModel: winner.model,
    reason: `Selected ${winner.model} (${winner.provider}): score ${winner.finalScore.toFixed(3)}, budget=${budget}`,
    fallbackProvider: scores[1]?.provider,
    fallbackModel: scores[1]?.model,
    budgetMode: budget,
  };

  return {
    text: JSON.stringify({
      response: providerResponse.text,
      model_used: providerResponse.model,
      provider: providerResponse.provider,
      tokens_used: providerResponse.tokensUsed,
      routing_decision: decision,
    }),
  };
}

export function handleGetQuotaStatus(): { text: string } {
  const quotaRead = readQuotaChecked(getQuotaPath());
  const quota = quotaRead.ok ? quotaRead.store : { entries: [] };

  const allProviders = [
    new AnthropicProvider(),
    new OpenAIProvider(),
    new GoogleProvider(),
    new GroqProvider(),
    new MistralProvider(),
  ];

  const providerSummaries = allProviders.map((provider) => {
    const models = provider.models().map((model: ProviderModel) => {
      const entry = quota.entries.find(
        (e) => e.provider === provider.name && e.model === model.id,
      );
      const tokensUsed = entry?.tokensUsed ?? 0;
      const estimated_remaining = !quotaRead.ok
        ? "unknown (quota file unreadable)"
        : model.free
        ? `~${Math.max(0, 100000 - tokensUsed).toLocaleString()} tokens`
        : "unknown (paid tier)";
      return { name: model.id, tokens_used: tokensUsed, estimated_remaining };
    });
    return { name: provider.name, available: provider.isAvailable(), models };
  });

  return {
    text: JSON.stringify({
      providers: providerSummaries,
      not_checked: [
        {
          what: "quota",
          reason: "Quota is estimated from local token tracking, not live provider API",
        },
        ...(quotaRead.ok ? [] : [{ what: "token_metrics", reason: quotaRead.error }]),
      ],
      token_metrics: quotaRead.ok ? summarizeTokenUsage(quotaRead.store) : null,
    }),
  };
}

const ROUTING_RULES = [
  {
    task_type: "code_review",
    primary_model: "claude-sonnet-4-5",
    primary_provider: "anthropic",
    fallback_model: "llama-3.1-70b",
    fallback_provider: "groq",
    reason: "Best code reasoning",
  },
  {
    task_type: "code_edit",
    primary_model: "claude-sonnet-4-5",
    primary_provider: "anthropic",
    fallback_model: "gemini-1.5-flash",
    fallback_provider: "google",
    reason: "Fast edits",
  },
  {
    task_type: "summarize",
    primary_model: "gemini-1.5-flash",
    primary_provider: "google",
    fallback_model: "gemini-1.5-flash",
    fallback_provider: "google",
    reason: "Cheap + fast",
  },
  {
    task_type: "reasoning",
    primary_model: "o1-mini",
    primary_provider: "openai",
    fallback_model: "claude-sonnet-4-5",
    fallback_provider: "anthropic",
    reason: "Chain of thought",
  },
  {
    task_type: "fast_scan",
    primary_model: "gemini-1.5-flash",
    primary_provider: "google",
    fallback_model: "llama-3.1-8b",
    fallback_provider: "groq",
    reason: "Speed priority",
  },
  {
    task_type: "embeddings",
    primary_model: "text-embedding-3-small",
    primary_provider: "openai",
    fallback_model: "gemini-1.5-flash",
    fallback_provider: "google",
    reason: "Vector search",
  },
  {
    task_type: "auto",
    primary_model: "(router decides)",
    primary_provider: "(router decides)",
    fallback_model: "(router decides)",
    fallback_provider: "(router decides)",
    reason: "Score all factors",
  },
] as const;

export function handleListRoutingRules(): { text: string } {
  return { text: JSON.stringify({ rules: ROUTING_RULES }) };
}
