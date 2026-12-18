import { classifyPrompt } from './classifier.js';
import { getAvailableProviders } from './providers/index.js';
import type { Provider } from './providers/types.js';
import { scoreModels } from './scorer.js';
import { defaultQuotaPath, loadQuota, modelTier, recordUsage, saveQuota } from './quota.js';
import type { TaskType, RoutingDecision } from './types.js';

export interface RouteLLMOptions {
  prompt: string;
  taskType?: TaskType;
  budget?: 'free' | 'pro' | 'auto';
  maxTokens?: number;
  quotaPath?: string;
}

export interface RouteLLMResult {
  response: string;
  model: string;
  provider: string;
  tokensUsed: number;
  durationMs: number;
  decision: RoutingDecision;
}

function resolveBudget(opt: 'free' | 'pro' | 'auto' | undefined): 'free' | 'pro' | 'auto' {
  if (opt) return opt;
  const env = process.env['ROUTER_BUDGET_MODE'];
  if (env === 'free' || env === 'pro' || env === 'auto') return env;
  return 'auto';
}

export async function routeLLM(options: RouteLLMOptions): Promise<RouteLLMResult> {
  const quotaPath = options.quotaPath ?? defaultQuotaPath();
  const budget = resolveBudget(options.budget);

  // Step 1: classify if no taskType given
  const classification = classifyPrompt(options.prompt);
  const taskType: TaskType = options.taskType ?? classification.taskType;

  // Step 2: get available providers
  const available: Provider[] = getAvailableProviders();
  if (available.length === 0) {
    throw new Error('No providers configured. Run: npm run setup-keys');
  }

  // Step 3: score
  const quota = loadQuota(quotaPath);
  const scores = scoreModels(taskType, available, quota, budget);

  if (scores.length === 0) {
    throw new Error('No models available for the requested task and budget combination.');
  }

  // Step 4: build routing decision
  const top = scores[0]!;
  const fallback = scores[1];

  const decision: RoutingDecision = {
    taskType,
    classification,
    selectedProvider: top.provider,
    selectedModel: top.model,
    reason: `Selected ${top.model} (score: ${top.finalScore.toFixed(3)}, quality: ${top.qualityScore.toFixed(2)}, speed: ${top.speedScore.toFixed(2)}, cost/1k: $${top.costPer1kTokens.toFixed(5)}, quota used: ${(top.quotaUsedPct * 100).toFixed(1)}%).`,
    fallbackProvider: fallback?.provider,
    fallbackModel: fallback?.model,
    budgetMode: budget,
  };

  // Step 5: try top model, then fallback
  const providerMap = new Map(available.map((p) => [p.name, p]));
  const candidates = scores.slice(0, 2);

  for (const candidate of candidates) {
    const provider = providerMap.get(candidate.provider);
    if (!provider) continue;

    try {
      const response = await provider.call({
        model: candidate.model,
        prompt: options.prompt,
        maxTokens: options.maxTokens ?? 2048,
        temperature: 0.3,
      });

      // Step 6: record usage
      const meta = provider.models().find((m) => m.id === candidate.model);
      const updatedQuota = recordUsage(quota, candidate.provider, candidate.model, response.tokensUsed, meta && modelTier(meta));
      saveQuota(quotaPath, updatedQuota);

      return {
        response: response.text,
        model: response.model,
        provider: response.provider,
        tokensUsed: response.tokensUsed,
        durationMs: response.durationMs,
        decision: {
          ...decision,
          selectedProvider: candidate.provider,
          selectedModel: candidate.model,
        },
      };
    } catch {
      // try next candidate
    }
  }

  throw new Error('All providers failed. Check API keys and network connectivity.');
}
