import { describe, it, expect, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  loadQuota,
  saveQuota,
  recordUsage,
  getQuotaUsedPct,
  modelTier,
  summarizeTokenUsage,
  readQuotaChecked,
  defaultQuotaPath,
} from '../src/quota.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

let tmpDir: string | null = null;

function useTmpDir(): string {
  tmpDir = join(tmpdir(), `beemo-quota-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(tmpDir, { recursive: true });
  return tmpDir;
}

afterEach(() => {
  if (tmpDir && existsSync(tmpDir)) {
    rmSync(tmpDir, { recursive: true, force: true });
    tmpDir = null;
  }
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('quota', () => {
  // Test 1: loadQuota returns empty store when file not found
  it('loadQuota returns empty store when file is absent', () => {
    const dir = useTmpDir();
    const store = loadQuota(join(dir, 'quota.json'));
    expect(store).toEqual({ entries: [] });
  });

  // Test 2: recordUsage adds a new entry
  it('recordUsage adds a new entry when provider+model not seen before', () => {
    const store = recordUsage({ entries: [] }, 'groq', 'llama-3.1-70b', 500);
    expect(store.entries).toHaveLength(1);
    expect(store.entries[0]!.provider).toBe('groq');
    expect(store.entries[0]!.model).toBe('llama-3.1-70b');
    expect(store.entries[0]!.tokensUsed).toBe(500);
  });

  // Test 3: recordUsage accumulates tokens for same provider+model
  it('recordUsage accumulates tokens for the same provider+model', () => {
    let store = recordUsage({ entries: [] }, 'groq', 'llama-3.1-70b', 500);
    store = recordUsage(store, 'groq', 'llama-3.1-70b', 300);
    expect(store.entries).toHaveLength(1);
    expect(store.entries[0]!.tokensUsed).toBe(800);
  });

  // Test 4: getQuotaUsedPct returns 0 / 0.5 / 1.0 at the right thresholds
  it('getQuotaUsedPct returns 0 for missing entry, 0.5 at half limit, 1.0 at or over limit', () => {
    const empty = { entries: [] };
    expect(getQuotaUsedPct(empty, 'groq', 'llama-3.1-70b', 100_000)).toBe(0);

    const half = recordUsage({ entries: [] }, 'groq', 'llama-3.1-70b', 50_000);
    expect(getQuotaUsedPct(half, 'groq', 'llama-3.1-70b', 100_000)).toBeCloseTo(0.5);

    const full = recordUsage({ entries: [] }, 'groq', 'llama-3.1-70b', 100_000);
    expect(getQuotaUsedPct(full, 'groq', 'llama-3.1-70b', 100_000)).toBe(1.0);

    const over = recordUsage({ entries: [] }, 'groq', 'llama-3.1-70b', 150_000);
    expect(getQuotaUsedPct(over, 'groq', 'llama-3.1-70b', 100_000)).toBe(1.0);
  });

  // Test 5: saveQuota writes valid JSON; loadQuota reads it back correctly
  it('saveQuota writes valid JSON that loadQuota can read back', () => {
    const dir = useTmpDir();
    const path = join(dir, 'quota.json');

    let store = recordUsage({ entries: [] }, 'openai', 'gpt-4o-mini', 1200);
    store = recordUsage(store, 'anthropic', 'claude-haiku-3-5', 800);

    saveQuota(path, store);
    const loaded = loadQuota(path);

    expect(loaded.entries).toHaveLength(2);
    const openai = loaded.entries.find((e) => e.provider === 'openai');
    expect(openai?.tokensUsed).toBe(1200);
    const anthropic = loaded.entries.find((e) => e.provider === 'anthropic');
    expect(anthropic?.tokensUsed).toBe(800);
  });

  // Test 6: quota.json never contains 'key', 'secret', 'token' as a JSON key
  it('saved quota.json does not contain forbidden top-level JSON keys', () => {
    const dir = useTmpDir();
    const path = join(dir, 'quota.json');

    const store = recordUsage({ entries: [] }, 'groq', 'llama-3.1-70b', 100);
    saveQuota(path, store);

    const raw: string = readFileSync(path, 'utf8');
    const parsed: unknown = JSON.parse(raw);

    // Collect every key that appears at any depth in the JSON object
    function collectKeys(value: unknown): string[] {
      if (typeof value !== 'object' || value === null) return [];
      const keys = Object.keys(value as Record<string, unknown>);
      return [
        ...keys,
        ...keys.flatMap((k) => collectKeys((value as Record<string, unknown>)[k])),
      ];
    }

    const allKeys = collectKeys(parsed);
    const forbidden = ['key', 'secret', 'token'];
    for (const f of forbidden) {
      expect(allKeys, `quota.json must not contain the key "${f}"`).not.toContain(f);
    }
  });
});

describe('token metrics', () => {
  it('modelTier labels free and low-cost models cheap, others pro', () => {
    const base = { id: 'm', contextWindow: 1, costPer1kOutputTokens: 0, qualityScore: 1, speedScore: 1, supportedTaskTypes: [] };
    expect(modelTier({ ...base, costPer1kInputTokens: 0.015, free: false })).toBe('pro');
    expect(modelTier({ ...base, costPer1kInputTokens: 0.0008, free: false })).toBe('cheap');
    expect(modelTier({ ...base, costPer1kInputTokens: 0.5, free: true })).toBe('cheap');
  });

  it('summarizeTokenUsage totals measured tokens by tier and reports unclassified separately', () => {
    let s = recordUsage({ entries: [] }, 'groq', 'llama', 700, 'cheap');
    s = recordUsage(s, 'anthropic', 'haiku', 300, 'cheap');
    s = recordUsage(s, 'anthropic', 'sonnet', 400, 'pro');
    s = recordUsage(s, 'openai', 'old', 50);
    const m = summarizeTokenUsage(s);
    expect(m.cheap_tokens).toBe(1000);
    expect(m.pro_tokens).toBe(400);
    expect(m.unclassified_tokens).toBe(50);
    expect(m.estimated_tokens_saved).toBe(1000);
    expect(m.estimate_basis).toMatch(/provider-reported/);
  });

  it('summarizeTokenUsage reports zero for an empty store', () => {
    expect(summarizeTokenUsage({ entries: [] }).estimated_tokens_saved).toBe(0);
  });
});

describe('readQuotaChecked', () => {
  it('returns an empty store when the file is absent', () => {
    const dir = useTmpDir();
    expect(readQuotaChecked(join(dir, 'quota.json'))).toEqual({ ok: true, store: { entries: [] } });
  });

  it('reports an error for corrupt JSON instead of throwing', () => {
    const dir = useTmpDir();
    const p = join(dir, 'quota.json');
    writeFileSync(p, '{nope');
    expect(readQuotaChecked(p).ok).toBe(false);
  });

  it('reports an error for a schema-invalid file', () => {
    const dir = useTmpDir();
    const p = join(dir, 'quota.json');
    writeFileSync(p, JSON.stringify({ entries: [{ provider: 1 }] }));
    expect(readQuotaChecked(p).ok).toBe(false);
  });
});

describe('defaultQuotaPath', () => {
  afterEach(() => {
    delete process.env['CREW_QUOTA_PATH'];
  });

  it('honors CREW_QUOTA_PATH and falls back to .crew/quota.json', () => {
    expect(defaultQuotaPath()).toBe('.crew/quota.json');
    process.env['CREW_QUOTA_PATH'] = '/tmp/q.json';
    expect(defaultQuotaPath()).toBe('/tmp/q.json');
  });
});
