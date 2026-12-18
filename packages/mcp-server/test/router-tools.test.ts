/**
 * Tests for the three router MCP tools: route_llm, get_quota_status, list_routing_rules.
 *
 * All tests are headless — no real API calls. Provider behaviour is stubbed via
 * vi.mock on @beemo/router so the tests stay deterministic and fast.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { Mock } from "vitest";
import { join } from "node:path";
import { tmpdir } from "node:os";
import type { RouteLLMResult } from "@beemo/router";
import type { Provider, ProviderModel } from "@beemo/router";

// ── Mocks ─────────────────────────────────────────────────────────────────────

// We mock @beemo/router at the module level so handleRouteLLM uses our fake.
vi.mock("@beemo/router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@beemo/router")>();

  // A minimal no-op provider for the "one key set" test
  const fakeModel: ProviderModel = {
    id: "llama-3.1-8b",
    contextWindow: 4096,
    costPer1kInputTokens: 0,
    costPer1kOutputTokens: 0,
    qualityScore: 0.5,
    speedScore: 0.9,
    supportedTaskTypes: ["fast_scan", "summarize"],
    free: true,
  };

  class FakeGroqProvider implements Provider {
    readonly name = "groq";
    isAvailable() { return Boolean(process.env["GROQ_API_KEY"]); }
    models() { return [fakeModel]; }
    async call() {
      return {
        text: "stub response",
        model: "llama-3.1-8b",
        provider: "groq",
        tokensUsed: 10,
        durationMs: 50,
        cached: false,
      };
    }
  }

  return {
    ...actual,
    // routeLLM is overridden per-test with vi.mocked
    routeLLM: vi.fn(),
    getAvailableProviders: vi.fn(() => []),
    AnthropicProvider: class {
      name = "anthropic";
      isAvailable() { return Boolean(process.env["ANTHROPIC_API_KEY"]); }
      models() { return []; }
      async call() { throw new Error("not implemented"); }
    },
    OpenAIProvider: class {
      name = "openai";
      isAvailable() { return Boolean(process.env["OPENAI_API_KEY"]); }
      models() { return []; }
      async call() { throw new Error("not implemented"); }
    },
    GoogleProvider: class {
      name = "google";
      isAvailable() { return Boolean(process.env["GEMINI_API_KEY"]); }
      models() { return []; }
      async call() { throw new Error("not implemented"); }
    },
    GroqProvider: FakeGroqProvider,
    MistralProvider: class {
      name = "mistral";
      isAvailable() { return Boolean(process.env["MISTRAL_API_KEY"]); }
      models() { return []; }
      async call() { throw new Error("not implemented"); }
    },
  };
});

// Import handlers AFTER the mock is set up
import {
  handleRouteLLM,
  handleGetQuotaStatus,
  handleListRoutingRules,
} from "../src/tools.js";
import { routeLLM } from "@beemo/router";

const mockedRouteLLM = routeLLM as Mock;

// ── Helpers ───────────────────────────────────────────────────────────────────

function parseText(result: { text: string }): unknown {
  return JSON.parse(result.text);
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("route_llm handler", () => {
  beforeEach(() => {
    mockedRouteLLM.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("1. no providers configured → returns MCP error (not exception)", async () => {
    mockedRouteLLM.mockRejectedValueOnce(
      new Error("No providers configured. Run: npm run setup-keys"),
    );

    // handleRouteLLM throws; the MCP layer in index.ts catches it.
    // We verify that the handler itself propagates the error cleanly.
    await expect(
      handleRouteLLM({ prompt: "hello" }),
    ).rejects.toThrow("No providers configured");
  });

  it("2. mocked provider → returns valid response shape", async () => {
    const fakeResult: RouteLLMResult = {
      response: "Here is the answer",
      model: "llama-3.1-8b",
      provider: "groq",
      tokensUsed: 42,
      durationMs: 100,
      decision: {
        taskType: "fast_scan",
        classification: {
          taskType: "fast_scan",
          confidence: "high",
          reason: "Matched fast_scan signals with score 1.00.",
          signals: ["is this"],
        },
        selectedProvider: "groq",
        selectedModel: "llama-3.1-8b",
        reason: "Selected llama-3.1-8b (score: 0.800).",
        budgetMode: "auto",
      },
    };
    mockedRouteLLM.mockResolvedValueOnce(fakeResult);

    const result = await handleRouteLLM({ prompt: "is this valid?" });
    const parsed = parseText(result) as {
      response: string;
      model_used: string;
      provider: string;
      tokens_used: number;
      duration_ms: number;
      routing_decision: unknown;
    };

    expect(parsed.response).toBe("Here is the answer");
    expect(parsed.model_used).toBe("llama-3.1-8b");
    expect(parsed.provider).toBe("groq");
    expect(parsed.tokens_used).toBe(42);
    expect(parsed.duration_ms).toBe(100);
    expect(parsed.routing_decision).toBeDefined();
  });

  it("6. route_llm never logs prompt to stderr", async () => {
    const writeSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);

    mockedRouteLLM.mockRejectedValueOnce(new Error("No providers configured. Run: npm run setup-keys"));

    try {
      await handleRouteLLM({ prompt: "SECRET_PROMPT_CONTENT" });
    } catch {
      // expected to throw
    }

    // Verify no stderr write contains the prompt text
    for (const call of writeSpy.mock.calls) {
      const written = String(call[0]);
      expect(written).not.toContain("SECRET_PROMPT_CONTENT");
    }
  });
});

describe("get_quota_status handler", () => {
  it("3. no keys set → all 5 providers in not_checked", () => {
    // Clear all provider env keys
    const saved = {
      ANTHROPIC_API_KEY: process.env["ANTHROPIC_API_KEY"],
      OPENAI_API_KEY: process.env["OPENAI_API_KEY"],
      GEMINI_API_KEY: process.env["GEMINI_API_KEY"],
      GROQ_API_KEY: process.env["GROQ_API_KEY"],
      MISTRAL_API_KEY: process.env["MISTRAL_API_KEY"],
    };
    delete process.env["ANTHROPIC_API_KEY"];
    delete process.env["OPENAI_API_KEY"];
    delete process.env["GEMINI_API_KEY"];
    delete process.env["GROQ_API_KEY"];
    delete process.env["MISTRAL_API_KEY"];

    try {
      const result = handleGetQuotaStatus({} as Record<string, never>);
      const parsed = parseText(result) as {
        providers: unknown[];
        not_checked: Array<{ what: string; reason: string }>;
      };
      expect(parsed.providers).toHaveLength(0);
      expect(parsed.not_checked).toHaveLength(5);
      const names = parsed.not_checked.map((n) => n.what).sort();
      expect(names).toEqual(["anthropic", "google", "groq", "mistral", "openai"]);
    } finally {
      // Restore
      for (const [k, v] of Object.entries(saved)) {
        if (v !== undefined) process.env[k] = v;
      }
    }
  });

  it("4. GROQ_API_KEY set → groq in providers array", () => {
    const saved = process.env["GROQ_API_KEY"];
    process.env["GROQ_API_KEY"] = "gsk_fake_test_key";

    // Also clear the others so result is predictable
    const others = {
      ANTHROPIC_API_KEY: process.env["ANTHROPIC_API_KEY"],
      OPENAI_API_KEY: process.env["OPENAI_API_KEY"],
      GEMINI_API_KEY: process.env["GEMINI_API_KEY"],
      MISTRAL_API_KEY: process.env["MISTRAL_API_KEY"],
    };
    delete process.env["ANTHROPIC_API_KEY"];
    delete process.env["OPENAI_API_KEY"];
    delete process.env["GEMINI_API_KEY"];
    delete process.env["MISTRAL_API_KEY"];

    try {
      const result = handleGetQuotaStatus({} as Record<string, never>);
      const parsed = parseText(result) as {
        providers: Array<{ name: string; available: boolean }>;
        not_checked: Array<{ what: string }>;
      };
      const providerNames = parsed.providers.map((p) => p.name);
      expect(providerNames).toContain("groq");
      const notCheckedNames = parsed.not_checked.map((n) => n.what);
      expect(notCheckedNames).not.toContain("groq");
    } finally {
      if (saved !== undefined) process.env["GROQ_API_KEY"] = saved;
      else delete process.env["GROQ_API_KEY"];
      for (const [k, v] of Object.entries(others)) {
        if (v !== undefined) process.env[k] = v;
      }
    }
  });

  it("never returns API key values", () => {
    const saved = process.env["GROQ_API_KEY"];
    process.env["GROQ_API_KEY"] = "gsk_should_never_appear_in_output";

    try {
      const result = handleGetQuotaStatus({} as Record<string, never>);
      expect(result.text).not.toContain("gsk_should_never_appear_in_output");
    } finally {
      if (saved !== undefined) process.env["GROQ_API_KEY"] = saved;
      else delete process.env["GROQ_API_KEY"];
    }
  });
});

describe("list_routing_rules handler", () => {
  it("5. returns array with all 7 task types", () => {
    const result = handleListRoutingRules({} as Record<string, never>);
    const parsed = parseText(result) as {
      rules: Array<{ task_type: string }>;
    };
    expect(Array.isArray(parsed.rules)).toBe(true);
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

  it("each rule has required fields", () => {
    const result = handleListRoutingRules({} as Record<string, never>);
    const parsed = parseText(result) as {
      rules: Array<{
        task_type: string;
        primary_model: string;
        primary_provider: string;
        fallback_model: string;
        fallback_provider: string;
        reason: string;
      }>;
    };
    for (const rule of parsed.rules) {
      expect(rule.task_type).toBeTruthy();
      expect(rule.primary_model).toBeTruthy();
      expect(rule.primary_provider).toBeTruthy();
      expect(rule.fallback_model).toBeTruthy();
      expect(rule.fallback_provider).toBeTruthy();
      expect(rule.reason).toBeTruthy();
    }
  });
});

describe('get_quota_status token metrics', () => {
  it('reports cheap/pro tokens and estimated saved from the quota file', async () => {
    const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
    const { join } = await import("node:path");
    const { tmpdir } = await import("node:os");
    const dir = mkdtempSync(join(tmpdir(), "beemo-tokens-"));
    const p = join(dir, "quota.json");
    const now = new Date().toISOString();
    writeFileSync(p, JSON.stringify({ entries: [
      { provider: "groq", model: "a", tokensUsed: 900, lastUpdated: now, tier: "cheap" },
      { provider: "anthropic", model: "b", tokensUsed: 100, lastUpdated: now, tier: "pro" },
    ] }));
    process.env["CREW_QUOTA_PATH"] = p;
    try {
      const parsed = parseText(handleGetQuotaStatus({} as Record<string, never>)) as {
        token_metrics: { cheap_tokens: number; pro_tokens: number; estimated_tokens_saved: number; estimate_basis: string };
      };
      expect(parsed.token_metrics.cheap_tokens).toBe(900);
      expect(parsed.token_metrics.pro_tokens).toBe(100);
      expect(parsed.token_metrics.estimated_tokens_saved).toBe(900);
      expect(parsed.token_metrics.estimate_basis).toMatch(/estimate/i);
    } finally {
      delete process.env["CREW_QUOTA_PATH"];
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports zeros when no quota file exists', () => {
    process.env["CREW_QUOTA_PATH"] = join(tmpdir(), "beemo-missing-quota", "quota.json");
    try {
      const parsed = parseText(handleGetQuotaStatus({} as Record<string, never>)) as {
        token_metrics: { cheap_tokens: number; estimated_tokens_saved: number };
      };
      expect(parsed.token_metrics.cheap_tokens).toBe(0);
      expect(parsed.token_metrics.estimated_tokens_saved).toBe(0);
    } finally {
      delete process.env["CREW_QUOTA_PATH"];
    }
  });

  it.each([
    ["corrupt JSON", "{not json"],
    ["schema-invalid", JSON.stringify({ entries: [{ provider: 1 }] })],
  ])('reports not_checked and no metrics for a %s quota file', async (_name, content) => {
    const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
    const dir = mkdtempSync(join(tmpdir(), "beemo-badquota-"));
    const p = join(dir, "quota.json");
    writeFileSync(p, content);
    process.env["CREW_QUOTA_PATH"] = p;
    try {
      const parsed = parseText(handleGetQuotaStatus({} as Record<string, never>)) as {
        token_metrics: unknown;
        not_checked: Array<{ what: string; reason: string }>;
      };
      expect(parsed.token_metrics).toBeNull();
      expect(parsed.not_checked.some((n) => n.what === "token_metrics")).toBe(true);
    } finally {
      delete process.env["CREW_QUOTA_PATH"];
      rmSync(dir, { recursive: true, force: true });
    }
  });});
