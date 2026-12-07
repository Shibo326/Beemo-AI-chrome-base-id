# Beemo Crew — Read-only security crew for AI-built projects

`.kiro/agents/` in this repository is a developer workspace. Users install the product crew from `plugin/`, which ships only the three read-only product agents.

Beemo Crew is a Kiro plugin that watches your project while you build with AI. It runs deterministic scanners (Gitleaks, Opengrep, npm audit), then routes findings through AI sub-agents that explain and prioritize them in plain language. The crew never edits your files, never sends data off your machine, and reports honestly: if a check could not run it says so, and an empty list never means "clear".

**Core principles**

- Read-only. The crew reports; it never touches your files.
- Fail closed. Unknown does not mean clear — every unchecked area is listed.
- Evidence on every finding: file, line, tool, rule, repro command.
- Honest wording. No findings? The report says "No findings from the checks run" and lists what was and was not checked.

---

## Quick start

```bash
# 1. Clone the repo
git clone https://github.com/Shibo326/Beemo-AI-chrome-base-id.git
cd Beemo-AI-chrome-base-id

# 2. Install dependencies
npm install

# 3. Download scanner binaries (gitleaks + opengrep → tools/bin/)
npm run fetch-tools

# 4. Copy the env template (add API keys in Phase 2)
cp .env.example .env

# 5. Start the MCP server
npx tsx packages/mcp-server/src/index.ts
```

Then open Kiro, activate `@super-bot`, and say **"scan this project"**.

---

## What it checks

| Category | Tool | Finds |
|----------|------|-------|
| Secrets | Gitleaks v8.30.1 | Hardcoded API keys, tokens, private key blocks |
| Auth | Opengrep + our rules | Express routes with no auth middleware |
| Rate limiting | Opengrep + our rules | Login/auth endpoints missing rate limiting |
| Config credentials | Opengrep + our rules | Hardcoded credentials in config files |
| Dependencies | npm audit | Published advisories in your dependency tree |

---

## Agents

| Agent | Role |
|-------|------|
| `@super-bot` | Orchestrator — routes your prompt to the right specialist, assembles the final report |
| `@security` | Runs secret and credential checks, reports findings with evidence excerpts |
| `@api` | Checks for missing authentication and rate limiting on API routes |

---

## Phase 2 coming: LLM router

Phase 2A adds `packages/router` — an auto-router that classifies every AI task (code review, summarize, reasoning, fast scan) and dispatches it to the best available model across Claude, GPT, Gemini, Groq, and Mistral. It maximizes your free tier usage and falls back gracefully when a quota runs out. No hardcoded model names anywhere.

---

## Contributing

Pull requests welcome. Follow the step-by-step build process in `docs/build-playbook.md`. Every change goes through: Spec → Build → Verify → Review → Log (append to `docs/decisions.md`).

Please read `docs/contract-phase1.md` before touching the shared schema.

---

## License

MIT — Copyright (c) 2026 Rhenmart Dela Cruz (Shibo326). See [LICENSE](./LICENSE).
