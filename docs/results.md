# Beemo Crew — Testset Results

Run date: 2026-12-06

## Results

| App | TP | FP | FN | Duration (ms) |
|-----|----|----|----|--------------|
| app-01-secrets | 1 | 1 | 2 | 14298 |
| app-02-no-auth | 1 | 2 | 0 | 2827 |
| app-03-no-rate-limit | 1 | 1 | 0 | 4086 |
| app-04-vuln-dependency | 0 | 0 | 1 | 3245 |
| app-05-clean | 0 | 0 | 0 | 3271 |

## What was checked

- gitleaks v8.30.1
- opengrep v2.0.0
- npm-audit vunknown

## What was not checked

- **npm-audit**: npm audit failed to run: spawn npm ENOENT

---
*TP = true positive, FP = false positive, FN = false negative.*
*Counts are for the full-crew configuration (all three scanners combined).*

---

## Phase 2A — LLM Router Metrics

Run date: 2026-12-06

### R1 — Task Classifier

| Test case | Expected | Result |
|-----------|----------|--------|
| "Review this Express route for auth issues" | code_review / high | ✅ |
| "Write a function that validates email" | code_edit / high | ✅ |
| "Summarize the findings from this report" | summarize / high | ✅ |
| "Should I use JWT or sessions?" | reasoning / high | ✅ |
| "Is this string a valid API key?" | fast_scan / high | ✅ |
| "Generate embeddings for these documents" | embeddings / high | ✅ |
| "" (empty) | auto / low | ✅ |
| Mixed-signal prompt | auto or mixed / low-medium | ✅ |

Classifier: 8/8 test cases pass. No AI, no I/O — keyword + heuristic scoring only.

### R2 — Provider Wrappers

| Provider | Models | Auth env var | Mock test |
|----------|--------|-------------|-----------|
| Anthropic | claude-sonnet-4-5, claude-haiku-3-5 | ANTHROPIC_API_KEY | ✅ |
| OpenAI | gpt-4o, gpt-4o-mini, o1-mini | OPENAI_API_KEY | ✅ |
| Google | gemini-1.5-pro, gemini-1.5-flash | GEMINI_API_KEY | ✅ |
| Groq | llama-3.1-70b, llama-3.1-8b | GROQ_API_KEY | ✅ |
| Mistral | mistral-large, mistral-7b | MISTRAL_API_KEY | ✅ |

All 5 providers: mock-first, Node fetch, keys env-only. Provider tests use fetch mocks — no real API calls in CI.

### R3 — Scorer + Quota

| Behaviour | Test | Result |
|-----------|------|--------|
| Free budget filters paid models | scorer.test.ts | ✅ |
| Auto budget gives free +0.1 bonus | scorer.test.ts | ✅ |
| High quota usage lowers score | scorer.test.ts | ✅ |
| Formula: quality×0.4 + speed×0.3 - cost×0.2 - quota×0.1 | scorer.test.ts | ✅ |
| loadQuota returns empty on missing file | quota.test.ts | ✅ |
| recordUsage accumulates tokens | quota.test.ts | ✅ |
| saveQuota/loadQuota round-trip | quota.test.ts | ✅ |
| quota.json has no forbidden keys (key/secret/token) | quota.test.ts | ✅ |

Quota path: `.crew/quota.json` relative to `CREW_ROOT`. Atomic write (tmp → rename).

### R4 — MCP Router Tools

| Tool | Behaviour verified | Result |
|------|--------------------|--------|
| `route_llm` | No-providers returns not_checked error | ✅ |
| `route_llm` | Invalid budget rejected by Zod | ✅ |
| `route_llm` | max_tokens > 32000 rejected | ✅ |
| `route_llm` | Fake key value does not leak in response | ✅ |
| `get_quota_status` | Returns 5 providers, non-empty not_checked | ✅ |
| `get_quota_status` | No "all clear" or "unlimited" in output | ✅ |
| `list_routing_rules` | Returns 7 rules, all task types present | ✅ |
| MCP server tools/list | Returns exactly 9 tools | ✅ |

### What was not checked

- Live API calls: not tested (no real API keys in CI). Real routing requires keys set in `.env`.
- Quota accuracy: estimated from local token tracking only, not live provider API.
- Provider rate-limit and error handling under load: not tested in unit suite.
- Embedding task type: no embedding-capable model is currently free-tier; routes to auto fallback when budget=free.
