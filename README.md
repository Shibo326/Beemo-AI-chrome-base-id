<<<<<<< HEAD
# Beemo Crew

A Kiro plugin — a crew of read-only security and quality sub-agents for AI-orchestrated development.

## What it does

Beemo Crew watches your project while you build it. It runs deterministic scanners (Gitleaks, Semgrep/Opengrep, dependency audit), explains findings through AI sub-agents, and reports back — without ever editing your files.

**Core principles:**
- Read-only. The crew reports, never edits user files.
- Fail closed: unchecked never means safe.
- Evidence on every finding (file, line, tool, rule).
- Honest wording: never "secure/safe/passed" — only "No findings from the checks run" plus what was and was not checked.
- Local first in Phase 1. Nothing leaves the machine.

## Agents (Phase 1)

| Agent | Role |
|---|---|
| `super-bot` | Master router — classifies every prompt, routes to the right sub-agent |
| `security` | Runs secret and credential scans, reports findings with evidence |
| `api` | Checks for missing authentication and rate limiting on API routes |

## Project structure

```
packages/
  core/          # Shared schemas, runner, report types, scanner wiring
  router/        # Phase 2 LLM router — classifies prompts, dispatches to providers
apps/
  web/           # Static report viewer and scripted demo (frontend)
docs/
  contract-phase1.md   # Binding Phase 1 contract
  build-playbook.md    # Step order 0–18 with done conditions
  master-plan.md       # Vision, crew roster, roadmap
  decisions.md         # Build decision log
.kiro/
  agents/        # Agent definitions
  steering/      # Steering rules
```

## Build status

| Step | Branch | Status |
|---|---|---|
| B1 — Repo skeleton | `feature/b1-skeleton` | ✅ Done |
| B2 — Known-hole test set | `feature/b2-testset` | ✅ Done |
| B3 — Scanner layer | `feature/b3-scanners` | ✅ Done |
| B4 — Custom rules | `feature/b4-rules` | ✅ Done |
| B5/B6 — MCP server + agents | `feature/b5-b6-agents` | ✅ Done |
| B7 — Super-bot | `feature/b7-superbot` | ✅ Done |
| B8 — Safety layer | `feature/b8-safety-layer` | ✅ Done |
| B9 — Metrics + scripts | `feature/b9-metrics` | ✅ Done |
| B11 — Frontend handoff | `feature/b11-handoff` | ✅ Done |
| C0 — Shared schemas | `feature/c0-schemas` | ✅ Done |
| R1 — LLM classifier | `feature/r1-classifier` | ✅ Done |
| R2 — Provider wrappers | `feature/r2-providers` | ✅ Done |

## Phase 2

LLM router (`packages/router`) with provider wrappers for OpenAI, Anthropic, Google, Groq, and Mistral. Classifier routes prompts to the best provider per task type.

## Setup

```bash
npm install
npm run build
npm test
```

## Authoritative docs

1. `docs/contract-phase1.md` — binding Phase 1 contract
2. `docs/build-playbook.md` — step order with done conditions
3. `docs/master-plan.md` — vision and full roadmap
=======
# Beemo-AI-chrome-base-id
>>>>>>> origin/main
