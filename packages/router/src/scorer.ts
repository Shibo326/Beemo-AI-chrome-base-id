import { z } from 'zod';
import type { TaskType } from './types.js';
import type { Provider, ProviderModel } from './providers/types.js';
import type { QuotaStore } from './quota.js';
import { getQuotaUsedPct } from './quota.js';
import type { ModelScore } from './types.js';

// ---------------------------------------------------------------------------
// Input validation
// ---------------------------------------------------------------------------

const BudgetSchema = z.enum(['free', 'pro', 'auto']);
type Budget = z.infer<typeof BudgetSchema>;

// Cost normalization ceiling — $0.02 / 1k input tokens = 1.0
const COST_NORM_CEILING = 0.02;

// Free-tier token limit used for quota percentage calculation (conservative
// cross-provider default; callers can pass a custom QuotaStore).
const DEFAULT_FREE_TIER_TOKENS = 100_000;

// ---------------------------------------------------------------------------
// Core
// ---------------------------------------------------------------------------

/**
 * Score every model from every provider for the given `task` and `budget`,
 * then return the top 3 results sorted by `finalScore` descending.
 *
 * Formula:
 *   finalScore = (quality × 0.4) + (speed × 0.3)
 *              - (cost_normalized × 0.2) - (quota_used_pct × 0.1)
 *   + 0.1 bonus for free models when budget === 'auto'
 */
export function scoreModels(
  task: TaskType,
  providers: Provider[],
  quota: QuotaStore,
  budget: Budget,
): ModelScore[] {
  // Validate budget at the boundary
  BudgetSchema.parse(budget);

  const scores: ModelScore[] = [];

  for (const provider of providers) {
    for (const model of provider.models()) {
      // Budget filter
      if (budget === 'free' && !model.free) continue;

      // Task filter — skip models that explicitly list supported types but
      // don't include this one (models with an empty list are not filtered out).
      if (
        model.supportedTaskTypes.length > 0 &&
        task !== 'auto' &&
        !model.supportedTaskTypes.includes(task)
      ) {
        continue;
      }

      const costNormalized = Math.min(
        model.costPer1kInputTokens / COST_NORM_CEILING,
        1,
      );

      const quotaUsedPct = getQuotaUsedPct(
        quota,
        provider.name,
        model.id,
        DEFAULT_FREE_TIER_TOKENS,
      );

      let finalScore =
        model.qualityScore * 0.4 +
        model.speedScore * 0.3 -
        costNormalized * 0.2 -
        quotaUsedPct * 0.1;

      // Auto budget: free models get a 0.1 bonus to prefer them
      if (budget === 'auto' && model.free) {
        finalScore += 0.1;
      }

      scores.push({
        provider: provider.name,
        model: model.id,
        qualityScore: model.qualityScore,
        speedScore: model.speedScore,
        costPer1kTokens: model.costPer1kInputTokens,
        quotaUsedPct,
        finalScore,
      });
    }
  }

  scores.sort((a, b) => b.finalScore - a.finalScore);
  return scores.slice(0, 3);
}
