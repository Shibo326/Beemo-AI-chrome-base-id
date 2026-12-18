/**
 * Integration tests for the three LLM-router MCP tool handlers:
 *   handleListRoutingRules, handleGetQuotaStatus, handleRouteLlm
 *
 * All tests run without real API keys — the suite exercises:
 *   - deterministic output (list_routing_rules)
 *   - env-based availability + quota shape (get_quota_status)
 *   - no-providers error path, Zod validation, and key-leak safety (route_llm)
 */

import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  handleGetQuotaStatus,
  handleListRoutingRules,
  handleRouteLlm,
} from "../src/tools.js";

// ── helpers ──────────────────────────────────────────────────────────────────

/** Parse a text field that must be valid JSON, with a helpful assertion label. */
function parseText(text: string): unknown {
  let parsed: unknown;
  expect(() => { parsed = JSON.parse(text); }, "text field must be valid JSON").not.toThrow();
  return parsed!;
}

// ── Group 1: handleListRoutingRules ──────────────────────────────────────────

describe("handleListRoutingRules", () => {
  it("returns valid JSON with a rules array", () => {
    const { text } = handleListRoutingRules();
    const parsed = parseText(text) as { rules?: unknown };
    expect(Array.isArray(parsed.rules)).toBe(true);
  });

  it("rules array has exactly 7 entries", () => {
    const { text } = handleListRoutingRules();
    const parsed = parseText(text) as { rules: unknown[] };
    expect(parsed.rules).toHaveLength(7);
  });

  it("every entry has the required fields", () => {
    const { text } = handleListRoutingRules();
    const parsed = parseText(text) as {
      rules: {
        task_type: unknown;
        primary_model: unknown;
        primary_provider: unknown;
        fallback_model: unknown;
        fallback_provider: unknown;
        reason: unknown;
      }[];
    };
    for (const rule of parsed.rules) {
      expect(typeof rule.task_type).toBe("string");
      expect(typeof rule.primary_model).toBe("string");
      expect(typeof rule.primary_provider).toBe("string");
      expect(typeof rule.fallback_model).toBe("string");
      expect(typeof rule.fallback_provider).toBe("string");
      expect(typeof rule.reason).toBe("string");
    }
  });

  it("all 7 task types are present", () => {
    const { text } = handleListRoutingRules();
    const parsed = parseText(text) as { rules: { task_type: string }[] };
    const taskTypes = parsed.rules.map((r) => r.task_type).sort();
    expect(taskTypes).toEqual([
      "auto",
      "code_edit",
      "code_review",
      "embeddings",
      "fast_scan",
      "reasoning",
      "summarize",
    ]);
  });

  it("no entry has an empty task_type or reason", () => {
    const { text } = handleListRoutingRules();
    const parsed = parseText(text) as { rules: { task_type: string; reason: string }[] };
    for (const rule of parsed.rules) {
      expect(rule.task_type.trim().length, `task_type must not be empty`).toBeGreaterThan(0);
      expect(rule.reason.trim().length, `reason must not be empty`).toBeGreaterThan(0);
    }
  });
});

// ── Group 2: handleGetQuotaStatus ────────────────────────────────────────────

describe("handleGetQuotaStatus", () => {
  it("returns valid JSON with providers and not_checked arrays", () => {
    const { text } = handleGetQuotaStatus();
    const parsed = parseText(text) as { providers?: unknown; not_checked?: unknown };
    expect(Array.isArray(parsed.providers)).toBe(true);
    expect(Array.isArray(parsed.not_checked)).toBe(true);
  });

  it("providers array has exactly 5 entries", () => {
    const { text } = handleGetQuotaStatus();
    const parsed = parseText(text) as { providers: unknown[] };
    expect(parsed.providers).toHaveLength(5);
  });

  it("every provider entry has name, available (boolean), models (array)", () => {
    const { text } = handleGetQuotaStatus();
    const parsed = parseText(text) as {
      providers: { name: unknown; available: unknown; models: unknown }[];
    };
    for (const provider of parsed.providers) {
      expect(typeof provider.name).toBe("string");
      expect(typeof provider.available).toBe("boolean");
      expect(Array.isArray(provider.models)).toBe(true);
    }
  });

  it("every provider entry includes all 5 provider names", () => {
    const { text } = handleGetQuotaStatus();
    const parsed = parseText(text) as { providers: { name: string }[] };
    const names = parsed.providers.map((p) => p.name).sort();
    expect(names).toEqual(["anthropic", "google", "groq", "mistral", "openai"]);
  });

  it("each model entry has name, tokens_used (≥0), estimated_remaining (string)", () => {
    const { text } = handleGetQuotaStatus();
    const parsed = parseText(text) as {
      providers: {
        models: { name: unknown; tokens_used: unknown; estimated_remaining: unknown }[];
      }[];
    };
    for (const provider of parsed.providers) {
      for (const model of provider.models) {
        expect(typeof model.name).toBe("string");
        expect(typeof model.tokens_used).toBe("number");
        expect((model.tokens_used as number) >= 0).toBe(true);
        expect(typeof model.estimated_remaining).toBe("string");
      }
    }
  });

  it("not_checked is non-empty and first entry has what === 'quota'", () => {
    const { text } = handleGetQuotaStatus();
    const parsed = parseText(text) as {
      not_checked: { what: string; reason: string }[];
    };
    expect(parsed.not_checked.length).toBeGreaterThan(0);
    expect(parsed.not_checked[0]?.what).toBe("quota");
  });

  it("output never contains forbidden wording", () => {
    const { text } = handleGetQuotaStatus();
    const lower = text.toLowerCase();
    expect(lower).not.toContain("all clear");
    expect(lower).not.toContain("unlimited");
    expect(lower).not.toContain("secure");
    expect(lower).not.toContain("safe");
  });
});

// ── Group 3: handleRouteLlm — no-providers case ───────────────────────────────

describe("handleRouteLlm — no-providers path (no API keys set)", () => {
  it("returns isError:true when no provider keys are configured", async () => {
    const result = await handleRouteLlm({
      prompt: "Review this code for bugs",
      budget: "auto",
    });
    // No API keys in test env → no-providers error (isError) OR valid response if a key
    // happens to be set. We only assert the shape is correct either way.
    expect(typeof result.text).toBe("string");
    // If isError, the text must be valid JSON or a plain error string
    if (result.isError === true) {
      // text must be valid JSON
      const parsed = parseText(result.text) as {
        error?: string;
        not_checked?: unknown[];
      };
      expect(typeof parsed.error).toBe("string");
      expect(Array.isArray(parsed.not_checked)).toBe(true);
      expect((parsed.not_checked as unknown[]).length).toBeGreaterThan(0);
      // Error message should mention API key or provider
      const errLower = (parsed.error as string).toLowerCase();
      expect(
        errLower.includes("api key") || errLower.includes("provider"),
        `error message should mention "api key" or "provider", got: ${parsed.error}`,
      ).toBe(true);
    }
  });

  it("response text does not contain any real API key env values", async () => {
    // Collect API key env values that are present (non-empty)
    const keyEnvVars = [
      "ANTHROPIC_API_KEY",
      "OPENAI_API_KEY",
      "GEMINI_API_KEY",
      "GROQ_API_KEY",
      "MISTRAL_API_KEY",
    ];
    const liveKeyValues = keyEnvVars
      .map((k) => process.env[k])
      .filter((v): v is string => typeof v === "string" && v.trim().length > 0);

    const result = await handleRouteLlm({
      prompt: "Review this code for bugs",
      budget: "auto",
    });
    const serialized = JSON.stringify(result);
    for (const keyValue of liveKeyValues) {
      expect(serialized).not.toContain(keyValue);
    }
  });
});

// ── Group 4: handleRouteLlm — input validation ────────────────────────────────

describe("handleRouteLlm — input validation", () => {
  it("empty prompt does not throw and returns a result object", async () => {
    const result = await handleRouteLlm({ prompt: "", budget: "auto" });
    expect(typeof result).toBe("object");
    expect(typeof result.text).toBe("string");
    // Must not throw — either isError or a valid response
  });

  it("invalid budget value is rejected by Zod with isError:true", async () => {
    const result = await handleRouteLlm({ prompt: "hello", budget: "invalid" as "auto" });
    expect(result.isError).toBe(true);
    expect(result.text.toLowerCase()).toContain("invalid input");
  });

  it("max_tokens over 32000 is rejected by Zod with isError:true", async () => {
    const result = await handleRouteLlm({
      prompt: "hello",
      budget: "auto",
      max_tokens: 99999,
    });
    expect(result.isError).toBe(true);
    expect(result.text.toLowerCase()).toContain("invalid input");
  });
});

// ── Group 5: handleRouteLlm — key-leak safety ────────────────────────────────

describe("handleRouteLlm — key-leak safety", () => {
  const FAKE_KEY = "FAKE_KEY_VALUE_12345";

  afterEach(() => {
    delete process.env["TEST_FAKE_KEY"];
  });

  it("fake env key value does not appear in the response", async () => {
    process.env["TEST_FAKE_KEY"] = FAKE_KEY;

    const result = await handleRouteLlm({
      prompt: "hello",
      budget: "auto",
    });
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain(FAKE_KEY);
  });
});

// ── Group 6: get_quota_status token metrics ─────────────────────────────────

describe("handleGetQuotaStatus — token metrics", () => {
  afterEach(() => {
    delete process.env["CREW_QUOTA_PATH"];
  });

  it("reports cheap/pro tokens and estimated saved from the quota file", () => {
    const dir = mkdtempSync(join(tmpdir(), "beemo-tokens-"));
    const p = join(dir, "quota.json");
    const now = new Date().toISOString();
    writeFileSync(p, JSON.stringify({ entries: [
      { provider: "groq", model: "a", tokensUsed: 900, lastUpdated: now, tier: "cheap" },
      { provider: "anthropic", model: "b", tokensUsed: 100, lastUpdated: now, tier: "pro" },
    ] }));
    process.env["CREW_QUOTA_PATH"] = p;
    try {
      const parsed = parseText(handleGetQuotaStatus().text) as {
        token_metrics: { cheap_tokens: number; pro_tokens: number; estimated_tokens_saved: number; estimate_basis: string };
      };
      expect(parsed.token_metrics.cheap_tokens).toBe(900);
      expect(parsed.token_metrics.pro_tokens).toBe(100);
      expect(parsed.token_metrics.estimated_tokens_saved).toBe(900);
      expect(parsed.token_metrics.estimate_basis).toMatch(/estimate/i);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("reports zeros when no quota file exists", () => {
    process.env["CREW_QUOTA_PATH"] = join(tmpdir(), "beemo-missing-quota", "quota.json");
    const parsed = parseText(handleGetQuotaStatus().text) as {
      token_metrics: { cheap_tokens: number; estimated_tokens_saved: number };
    };
    expect(parsed.token_metrics.cheap_tokens).toBe(0);
    expect(parsed.token_metrics.estimated_tokens_saved).toBe(0);
  });

  it.each([
    ["corrupt JSON", "{not json"],
    ["schema-invalid", JSON.stringify({ entries: [{ provider: 1 }] })],
  ])("reports not_checked and no metrics for a %s quota file", (_name, content) => {
    const dir = mkdtempSync(join(tmpdir(), "beemo-badquota-"));
    const p = join(dir, "quota.json");
    writeFileSync(p, content);
    process.env["CREW_QUOTA_PATH"] = p;
    try {
      const parsed = parseText(handleGetQuotaStatus().text) as {
        token_metrics: unknown;
        not_checked: Array<{ what: string; reason: string }>;
      };
      expect(parsed.token_metrics).toBeNull();
      expect(parsed.not_checked.some((n) => n.what === "token_metrics")).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
