# Beemo Crew — Phase 2 Full Plan

**Status:** Planning complete. Phase 1 gate passed. Ready to build.  
**Date:** 2026-12-06

---

## Overview

Phase 2 transforms Beemo Crew from a local scanner into a smart AI-powered development assistant. Three workstreams run sequentially: the LLM Router (maximize model usage across providers), the Report UI (rich interactive viewer), and the Developer Experience layer (one-command setup, IDE extensions, CI integration).

---

## Phase 2A — LLM Router (6 steps, ~2–3 weeks)

**Goal:** Auto-route any AI task to the best available model across Claude, GPT, Gemini, Groq, Mistral. Maximize free tiers, fall back gracefully, never hardcode a model.

| Step | Branch | What it builds | Est. duration |
|------|--------|----------------|---------------|
| R1 | feature/r1-classifier | `packages/router/src/classifier.ts` — classifies prompt → TaskType (code_review, code_edit, summarize, reasoning, fast_scan, embeddings, auto) using keyword + heuristic scoring, no AI needed | 1–2 days |
| R2 | feature/r2-providers | `packages/router/src/providers/` — one file per provider (anthropic, openai, google, groq, mistral); reads API keys from env; unified interface; mock-only in tests | 2–3 days |
| R3 | feature/r3-scorer | `packages/router/src/scorer.ts` + `quota.ts` — scoring formula (quality×0.4 + speed×0.3 - cost×0.2 - quota×0.1); quota estimated in `.crew/quota.json` | 2 days |
| R4 | feature/r4-mcp-tool | 3 new MCP tools: `route_llm`, `get_quota_status`, `list_routing_rules`; wired into `packages/mcp-server` | 2–3 days |
| R5 | feature/r5-agent | `.kiro/agents/crew-router.json` + `prompts/crew-router.md`; tools: ["@crew-tools"] only; routing decision explained in plain language | 1 day |
| R6 | feature/r6-integration | `.env.example` updated, `docs/results.md` updated with router metrics, integration test proving no API key leaks | 1–2 days |

**Phase 2A total: ~9–13 days**  
**Gate:** `route_llm` routes a real prompt end-to-end; no API key in any log/report; `npm test` green.

---

## Phase 2B — Report UI Upgrade (4 steps, ~1–2 weeks)

**Goal:** Make the report viewer genuinely useful — filterable, shareable, with trend tracking across runs.

| Step | Branch | What it builds | Est. duration |
|------|--------|----------------|---------------|
| U1 | feature/u1-filter-sort | Filter findings by severity/category/file; sort by severity or confidence; persist filters in URL params | 2 days |
| U2 | feature/u2-diff-view | Compare two reports side-by-side; highlight new findings (regressions) and fixed findings (improvements) | 2–3 days |
| U3 | feature/u3-router-dashboard | Phase 2A quota status panel; model routing history; cost estimate per scan run | 2 days |
| U4 | feature/u4-export | Export report as PDF or shareable HTML snapshot (fully self-contained, no server needed) | 1–2 days |

**Phase 2B total: ~7–9 days**  
**Gate:** e2e test asserts filter/sort works; diff view shows regressions; no forbidden words in any rendered output.

---

## Phase 2C — Developer Experience (4 steps, ~1–2 weeks)

**Goal:** From "interesting tool" to "part of every dev's workflow." Zero-friction setup, CI integration, and IDE-native usage.

| Step | Branch | What it builds | Est. duration |
|------|--------|----------------|---------------|
| D1 | feature/d1-cli | `scripts/beemo.ts` — single entry point: `npx beemo scan <path>`, `npx beemo report <run_id>`, `npx beemo quota`; no config file needed for basic use | 2 days |
| D2 | feature/d2-ci | GitHub Actions workflow template + `.beemo/ci.yml` generator; runs the crew on PR, posts findings as PR comments via GitHub API | 2–3 days |
| D3 | feature/d3-baseline | `npx beemo baseline <run_id>` — marks current findings as accepted; future runs only report new findings; stored in `.beemo/baseline.json` | 1–2 days |
| D4 | feature/d4-npm-publish | Package as `beemo-crew` on npm; `npx beemo-crew init` scaffolds the config; semver, changelog, publish workflow | 1–2 days |

**Phase 2C total: ~6–9 days**  
**Gate:** `npx beemo scan testset/app-01-secrets` exits with findings; CI workflow runs on a test repo; baseline suppresses known findings.

---

## Phase 3 Preview — Browser Agent (not specced yet, ~4–6 weeks)

| Component | What it does |
|-----------|-------------|
| Visual scanner | Playwright-based agent that screenshots pages and flags UI security issues (missing HTTPS badge, exposed tokens in UI, etc.) |
| IDE bridge | VSCode/Kiro/Cursor extension that shows findings inline, next to the code that caused them |
| Fix suggester | Uses the LLM router to generate fix suggestions (code patches) — human reviews and applies, never auto-applied |
| Team mode | Shared baseline across a team; quota pooling; finding assignments |

---

## Full timeline estimate

| Phase | Scope | Optimistic | Realistic | With delays |
|-------|-------|-----------|-----------|-------------|
| Phase 1 | Backend + local scanner | ✅ Done | ✅ Done | ✅ Done |
| Phase 2A | LLM Router | 1.5 weeks | 2–3 weeks | 4 weeks |
| Phase 2B | Report UI upgrade | 1 week | 1.5–2 weeks | 3 weeks |
| Phase 2C | Dev experience + CLI + CI | 1 week | 1.5–2 weeks | 3 weeks |
| **Phase 2 total** | | **3.5 weeks** | **5–7 weeks** | **10 weeks** |
| Phase 3 | Browser agent + IDE bridge | 3 weeks | 4–6 weeks | 8 weeks |

**Key variables that affect duration:**
- API provider onboarding (Groq and Mistral accounts are instant; OpenAI may need billing setup)
- B10 real-project scan results (may surface bugs that need fixing before Phase 2A ships)
- Whether you build solo or add collaborators after Phase 2A

---

## Immediate next actions (this session)

1. Push all Phase 1 branches + main to GitHub (`git push origin main --follow-tags`)
2. Start Phase 2A R1 — task classifier (1–2 days, well-scoped, no external deps)
3. While R1 builds: complete B10 (provide 3 project paths) and the live @security agent test

---

## Decision needed from you before Phase 2A starts

1. **Budget mode default** — `auto` (free first, escalate to pro) or `pro` (best model always)?
2. **Which providers do you have keys for?** This determines which provider wrappers to build first in R2.
3. **npm publish in Phase 2C?** Or keep it private/local for now?
