import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { z } from 'zod';
import type { ProviderModel } from './providers/types.js';

// ---------------------------------------------------------------------------
// Schemas — Zod strict at every boundary
// ---------------------------------------------------------------------------

export const QuotaEntrySchema = z.object({
  provider: z.string(),
  model: z.string(),
  tokensUsed: z.number().int().nonnegative(),
  lastUpdated: z.string(),
  tier: z.enum(['cheap', 'pro']).optional(),
}).strict();
export type ModelTier = 'cheap' | 'pro';
export type QuotaEntry = z.infer<typeof QuotaEntrySchema>;

export const QuotaStoreSchema = z.object({
  entries: z.array(QuotaEntrySchema),
}).strict();
export type QuotaStore = z.infer<typeof QuotaStoreSchema>;

// ---------------------------------------------------------------------------
// I/O
// ---------------------------------------------------------------------------

/** Read `.crew/quota.json`. Returns an empty store when the file is absent. */
export function loadQuota(quotaPath: string): QuotaStore {
  let raw: string;
  try {
    raw = readFileSync(quotaPath, 'utf8');
  } catch {
    return { entries: [] };
  }
  const parsed = QuotaStoreSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) return { entries: [] };
  return parsed.data;
}

/** Quota file path: CREW_QUOTA_PATH when set, else `.crew/quota.json`. Used by both the router (writer) and get_quota_status (reader). */
export function defaultQuotaPath(): string {
  return process.env['CREW_QUOTA_PATH'] ?? '.crew/quota.json';
}

export type QuotaReadResult = { ok: true; store: QuotaStore } | { ok: false; error: string };

/** Like loadQuota, but never throws and reports unreadable or invalid files instead of returning an empty store. An absent file is an empty store. */
export function readQuotaChecked(quotaPath: string): QuotaReadResult {
  let raw: string;
  try {
    raw = readFileSync(quotaPath, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return { ok: true, store: { entries: [] } };
    return { ok: false, error: 'quota file could not be read' };
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'quota file is not valid JSON' };
  }
  const parsed = QuotaStoreSchema.safeParse(json);
  if (!parsed.success) return { ok: false, error: 'quota file does not match the expected schema' };
  return { ok: true, store: parsed.data };
}
/** Atomically write `store` to `quotaPath` (write tmp → rename). */
export function saveQuota(quotaPath: string, store: QuotaStore): void {
  const tmpPath = quotaPath.replace(/\.json$/, '.tmp.json');
  const json = JSON.stringify(store, null, 2);
  writeFileSync(tmpPath, json, 'utf8');
  renameSync(tmpPath, quotaPath);
}

// ---------------------------------------------------------------------------
// Mutations (immutable — always return a new store)
// ---------------------------------------------------------------------------

/** Add `tokens` to the running total for `provider`+`model`. */
export function recordUsage(
  store: QuotaStore,
  provider: string,
  model: string,
  tokens: number,
  tier?: ModelTier,
): QuotaStore {
  const now = new Date().toISOString();
  const idx = store.entries.findIndex(
    (e) => e.provider === provider && e.model === model,
  );

  const entries = [...store.entries];
  if (idx === -1) {
    entries.push({ provider, model, tokensUsed: tokens, lastUpdated: now, ...(tier && { tier }) });
  } else {
    entries[idx] = {
      ...entries[idx]!,
      tokensUsed: entries[idx]!.tokensUsed + tokens,
      lastUpdated: now,
      ...(tier && { tier }),
    };
  }
  return { entries };
}

/**
 * Return a 0–1 fraction of the free-tier limit consumed.
 * Returns 0 when no entry exists; caps at 1.0.
 */
export function getQuotaUsedPct(
  store: QuotaStore,
  provider: string,
  model: string,
  freeTierLimit: number,
): number {
  const entry = store.entries.find(
    (e) => e.provider === provider && e.model === model,
  );
  if (!entry) return 0;
  return Math.min(entry.tokensUsed / freeTierLimit, 1);
}

// ---------------------------------------------------------------------------
// Token metrics
// ---------------------------------------------------------------------------

/** Models that are free or cost at most this much per 1k input tokens count as cheap. */
const CHEAP_INPUT_COST_PER_1K = 0.001;

export function modelTier(model: ProviderModel): ModelTier {
  return model.free || model.costPer1kInputTokens <= CHEAP_INPUT_COST_PER_1K ? 'cheap' : 'pro';
}

export interface TokenMetrics {
  cheap_tokens: number;
  pro_tokens: number;
  unclassified_tokens: number;
  estimated_tokens_saved: number;
  estimate_basis: string;
}

/**
 * Sum provider-reported token counts by tier. The saved figure is an estimate:
 * it assumes every token handled by a cheap model would otherwise have been
 * spent on a pro model. Entries recorded without a tier are not counted as saved.
 */
export function summarizeTokenUsage(store: QuotaStore): TokenMetrics {
  const sum = (tier: ModelTier | undefined): number =>
    store.entries.filter((e) => e.tier === tier).reduce((n, e) => n + e.tokensUsed, 0);
  const cheap = sum('cheap');
  return {
    cheap_tokens: cheap,
    pro_tokens: sum('pro'),
    unclassified_tokens: sum(undefined),
    estimated_tokens_saved: cheap,
    estimate_basis:
      'Estimate: provider-reported tokens served by cheap models, assuming a pro model would have handled the same work. Not a measured counterfactual.',
  };
}