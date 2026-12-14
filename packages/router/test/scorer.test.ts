import { describe, it, expect } from 'vitest';
import { scoreModels } from '../src/scorer.js';
import type { Provider, ProviderModel } from '../src/providers/types.js';
import type { QuotaStore } from '../src/quota.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeModel(overrides: Partial<ProviderModel> & { id: string }): ProviderModel {
  return {
    id: overrides.id,
    contextWindow: 32_000,
    costPer1kInputTokens: 0.001,
    costPer1kOutputTokens: 0.002,
    qualityScore: 0.8,
    speedScore: 0.8,
    supportedTaskTypes: [],
    free: false,
    ...overrides,
  };
}

function makeProvider(name: string, models: ProviderModel[]): Provider {
  return {
    name,
    isAvailable: () => true,
    models: () => models,
    call: async () => { throw new Error('not called in tests'); },
  };
}

const emptyQuota: QuotaStore = { entries: [] };

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('scoreModels', () => {
  // Test 1: Free budget — only free models returned
  it('free budget returns only free models', () => {
    const providers = [
      makeProvider('groq', [
        makeModel({ id: 'free-model', free: true }),
        makeModel({ id: 'paid-model', free: false }),
      ]),
    ];

    const results = scoreModels('auto', providers, emptyQuota, 'free');
    expect(results.every((r) => r.model === 'free-model')).toBe(true);
    expect(results.some((r) => r.model === 'paid-model')).toBe(false);
  });

  // Test 2: Pro budget — all models returned, sorted by score
  it('pro budget returns all models sorted by finalScore descending', () => {
    const providers = [
      makeProvider('a', [
        makeModel({ id: 'low-quality', qualityScore: 0.3, speedScore: 0.3, free: false }),
        makeModel({ id: 'high-quality', qualityScore: 0.9, speedScore: 0.9, free: true }),
      ]),
    ];

    const results = scoreModels('auto', providers, emptyQuota, 'pro');
    expect(results.length).toBeGreaterThanOrEqual(2);
    // Scores must be descending
    for (let i = 1; i < results.length; i++) {
      expect(results[i - 1]!.finalScore).toBeGreaterThanOrEqual(results[i]!.finalScore);
    }
    // Both models present
    const ids = results.map((r) => r.model);
    expect(ids).toContain('high-quality');
    expect(ids).toContain('low-quality');
  });

  // Test 3: Auto budget — free models get 0.1 bonus, appear higher
  it('auto budget gives free models a 0.1 bonus so they rank above identical paid models', () => {
    // Both models identical except free flag
    const providers = [
      makeProvider('x', [
        makeModel({ id: 'paid', qualityScore: 0.7, speedScore: 0.7, free: false }),
        makeModel({ id: 'free', qualityScore: 0.7, speedScore: 0.7, free: true }),
      ]),
    ];

    const results = scoreModels('auto', providers, emptyQuota, 'auto');
    expect(results[0]!.model).toBe('free');
    expect(results[0]!.finalScore - results[1]!.finalScore).toBeCloseTo(0.1, 5);
  });

  // Test 4: Higher quality score wins when cost is equal
  it('higher quality score wins when cost and speed are equal', () => {
    const providers = [
      makeProvider('p', [
        makeModel({ id: 'mid', qualityScore: 0.5, speedScore: 0.5, costPer1kInputTokens: 0.001 }),
        makeModel({ id: 'best', qualityScore: 0.9, speedScore: 0.5, costPer1kInputTokens: 0.001 }),
        makeModel({ id: 'low', qualityScore: 0.3, speedScore: 0.5, costPer1kInputTokens: 0.001 }),
      ]),
    ];

    const results = scoreModels('auto', providers, emptyQuota, 'pro');
    expect(results[0]!.model).toBe('best');
  });

  // Test 5: High quota usage penalizes a model's score
  it('high quota usage lowers a model final score', () => {
    const providers = [
      makeProvider('q', [
        makeModel({ id: 'quota-heavy', qualityScore: 0.8, speedScore: 0.8, free: true }),
      ]),
    ];

    const heavyQuota: QuotaStore = {
      entries: [
        { provider: 'q', model: 'quota-heavy', tokensUsed: 100_000, lastUpdated: '2026-12-06T00:00:00Z' },
      ],
    };

    const withQuota = scoreModels('auto', providers, heavyQuota, 'pro');
    const noQuota = scoreModels('auto', providers, emptyQuota, 'pro');

    expect(withQuota[0]!.finalScore).toBeLessThan(noQuota[0]!.finalScore);
    // Penalty is quota_used_pct × 0.1 = 1.0 × 0.1 = 0.1
    expect(noQuota[0]!.finalScore - withQuota[0]!.finalScore).toBeCloseTo(0.1, 5);
  });

  // Test 6: Empty providers list → returns []
  it('returns empty array when providers list is empty', () => {
    const results = scoreModels('auto', [], emptyQuota, 'auto');
    expect(results).toEqual([]);
  });
});
