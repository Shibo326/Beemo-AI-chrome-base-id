import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Schemas — Zod strict at every boundary
// ---------------------------------------------------------------------------

export const QuotaEntrySchema = z.object({
  provider: z.string(),
  model: z.string(),
  tokensUsed: z.number().int().nonnegative(),
  lastUpdated: z.string(),
}).strict();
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
): QuotaStore {
  const now = new Date().toISOString();
  const idx = store.entries.findIndex(
    (e) => e.provider === provider && e.model === model,
  );

  const entries = [...store.entries];
  if (idx === -1) {
    entries.push({ provider, model, tokensUsed: tokens, lastUpdated: now });
  } else {
    entries[idx] = {
      ...entries[idx]!,
      tokensUsed: entries[idx]!.tokensUsed + tokens,
      lastUpdated: now,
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
