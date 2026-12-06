# Phase 2 Spec: Beemo Crew LLM Router

**Status:** Specced, not started. Gate: Phase 1 backend fully complete first.  
**Author:** Beemo Crew Lead  
**Date:** 2026-12-06  

---

## 1. Goal

Add a `crew-router` layer to Beemo Crew that automatically picks the best available LLM for each task — maximizing pro quota, rotating free tiers, and falling back gracefully — so users never have to think about which model to use or worry about hitting limits.

---

## 2. The problem it solves

Right now every Beemo agent uses one hardcoded model. Users who have:
- Claude Pro + Gemini free tier + OpenAI free tier + Groq free tier

...are leaving most of that capacity unused. The router uses all of it intelligently.

---

## 3. How it works

```
User prompt → crew-router
                 │
                 ├── classify task type
                 │     code_review / summarize / reasoning /
                 │     fast_scan / creative / embeddings
                 │
                 ├── check quota (cached, TTL 60s)
                 │     has_pro_credits? → use best model
                 │     pro exhausted?   → fall back to free tier
                 │     all exhausted?   → queue or tell user
                 │
                 ├── pick model (scoring: quality × cost × speed)
                 │
                 └── call provider API → return response
```

### Task → Model mapping (default, user-overridable)

| Task type | First choice | Free fallback | Why |
|-----------|-------------|---------------|-----|
| `code_review` | Claude Sonnet 4.5 | Llama 3.1 70B (Groq) | Best code reasoning |
| `code_edit` | Claude Sonnet 4.5 | Gemini 1.5 Flash | Fast edits |
| `summarize` | Gemini 1.5 Flash | Gemini 1.5 Flash free | Cheap + fast |
| `reasoning` | o1-mini | Claude Sonnet 4.5 | Chain of thought |
| `fast_scan` | Gemini 1.5 Flash | Groq Llama 3.1 8B | Speed priority |
| `embeddings` | text-embedding-3-small | Gemini text-embedding | Vector search |
| `auto` | router decides | router decides | Score all factors |

### Scoring formula (for `auto` mode)

```
score = (quality_weight × quality_score)
      + (speed_weight   × speed_score)
      - (cost_weight    × cost_per_1k_tokens)
      - (quota_penalty  × quota_used_percent)
```

Weights are user-configurable in `.env`. Defaults: quality=0.4, speed=0.3, cost=0.2, quota=0.1.

---

## 4. Supported providers (Phase 2)

| Provider | Models | Auth |
|----------|--------|------|
| Anthropic | claude-sonnet-4-5, claude-haiku-3-5 | `ANTHROPIC_API_KEY` |
| OpenAI | gpt-4o, gpt-4o-mini, o1-mini, text-embedding-3-small | `OPENAI_API_KEY` |
| Google | gemini-1.5-pro, gemini-1.5-flash, text-embedding-004 | `GEMINI_API_KEY` |
| Groq | llama-3.1-70b, llama-3.1-8b, mixtral-8x7b | `GROQ_API_KEY` |
| Mistral | mistral-large, mistral-7b | `MISTRAL_API_KEY` |

All keys live in `.env` only — never in code, never logged, never in reports.  
Router works with whatever keys the user provides. Missing provider = skipped silently.

---

## 5. New package: `packages/router`

```
packages/router/
  src/
    index.ts          exports routeLLM(), getQuota(), listProviders()
    classifier.ts     task type classifier (keyword + heuristic, no AI needed)
    scorer.ts         quality/speed/cost scoring
    quota.ts          per-provider quota tracking (in-memory + .crew/quota.json)
    providers/
      anthropic.ts
      openai.ts
      google.ts
      groq.ts
      mistral.ts
    types.ts          TaskType, Provider, RoutingDecision, ModelScore
  test/
    classifier.test.ts
    scorer.test.ts
    quota.test.ts
    router.test.ts    (uses fake providers, no real API calls in tests)
```

---

## 6. New MCP tools (added to `packages/mcp-server`)

### `route_llm`
```typescript
input: {
  prompt: string          // the actual prompt to send
  task_type?: TaskType    // optional hint; router classifies if omitted
  budget?: "free" | "pro" | "auto"  // default: auto
  max_tokens?: number
}
output: {
  response: string
  model_used: string
  provider: string
  tokens_used: number
  routing_decision: RoutingDecision  // explains why this model was picked
}
```

### `get_quota_status`
```typescript
input: {}
output: {
  providers: Array<{
    name: string
    available: boolean
    models: Array<{ name: string, quota_remaining_estimate: string }>
  }>
  not_checked: Array<{ what: string, reason: string }>
}
// Never says "all clear" or "unlimited" — always shows what was not checked
```

### `list_routing_rules`
```typescript
input: {}
output: { rules: Array<{ task_type, primary_model, fallback_model, reason }> }
```

---

## 7. New Kiro agent: `crew-router`

```json
{
  "name": "crew-router",
  "description": "Routes any AI task to the best available LLM. Maximizes pro quota, rotates free tiers, falls back gracefully. Connect your API keys in .env.",
  "tools": ["@crew-tools"],
  "excludedTools": ["@builtin"],
  "includeMcpJson": false
}
```

Prompt focus: explain routing decisions in plain language, always list which providers were checked and which were not, never claim a model is "best" without citing the scoring.

---

## 8. `.env` structure (user fills this in)

```env
# Beemo Crew — LLM Router keys
# Add whichever you have. Missing keys = that provider is skipped.
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
GEMINI_API_KEY=
GROQ_API_KEY=
MISTRAL_API_KEY=

# Router weights (0.0–1.0, must sum to 1.0)
ROUTER_WEIGHT_QUALITY=0.4
ROUTER_WEIGHT_SPEED=0.3
ROUTER_WEIGHT_COST=0.2
ROUTER_WEIGHT_QUOTA=0.1

# Budget mode: free | pro | auto (default: auto)
ROUTER_BUDGET_MODE=auto
```

`.env` is git-ignored. `.env.example` is committed with empty values.

---

## 9. Quota tracking

- Quota is estimated, not exact (providers don't expose real-time quota via API).
- After each call: log tokens used to `.crew/quota.json` (git-ignored).
- Estimate remaining based on known free tier limits (documented per provider).
- When estimate hits 0: mark provider unavailable, use fallback.
- User can reset with `npx tsx scripts/reset-quota.ts`.
- Never call this "accurate" — always label it "estimated".

---

## 10. Build steps (Phase 2)

| Step | Branch | Done when |
|------|--------|-----------|
| R1 — types + classifier | `feature/r1-classifier` | classifies 10 test prompts correctly, tests green |
| R2 — provider wrappers | `feature/r2-providers` | each wrapper calls real API + handles errors + rate limits; tests use mocks |
| R3 — scorer + quota | `feature/r3-scorer` | scoring logic tested; quota.json written and read correctly |
| R4 — `route_llm` MCP tool | `feature/r4-mcp-tool` | Inspector lists tool; routes a real prompt end to end |
| R5 — `crew-router` agent | `feature/r5-agent` | agent uses only crew-tools; routing decision explained in plain language |
| R6 — integration + docs | `feature/r6-integration` | `docs/results.md` updated with router metrics; `.env.example` committed |

Gate to Phase 3: router used in a real Beemo crew scan run, routing decisions logged, no API key in any report or log.

---

## 11. What this enables for Phase 3+

- **Cost dashboard** — show how much was spent vs saved by using free tiers
- **Team quota pooling** — multiple users share a quota budget
- **Model benchmarking** — A/B test models on the same task, track which catches more findings
- **Browser agent** (your original idea) — the browser agent uses the router to pick the right model for visual reasoning (GPT-4o Vision) vs code editing (Claude) vs speed (Gemini Flash)

---

## 12. What this is NOT (Phase 2 scope boundary)

- Not a hosted service — all local, all user's own keys
- Not a billing layer — we track estimated tokens, not money
- Not a model fine-tuner — we route to existing models only
- Not the browser agent — that's Phase 3
