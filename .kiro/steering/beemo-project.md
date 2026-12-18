---
inclusion: always
---

# Beemo Crew Project Steering

Beemo Crew is an AI-agent-agnostic crew of read-only security and quality sub-agents for AI-orchestrated development. Kiro is NOT the main basis (owner decision 2026-12-07). The MCP server (`crew-tools`) is the single integration point; supported clients are Claude Code CLI, Codex CLI, Gemini CLI, Kiro, Cursor, and any other MCP client. Audience: AI engineers, AI devs, AI/ML developers building enterprise-grade projects. Two value props: (1) enterprise-grade security and quality checks; (2) lower token usage on pro-model prompts by delegating scan/classify/summarize work to cheaper sub-agents via the Phase 2 LLM router (`packages/router`; tools `route_llm`, `get_quota_status`, `list_routing_rules`). AI/ML-specific agents are deferred until B10 dogfood. Name confirmed 2026-12-05 (GitHub repo/user/npm clear; domain and IPOPHL trademark check pending).

Authoritative docs, in order of authority:
1. `docs/contract-phase1.md` — the binding Phase 1 contract (schemas, layout, safety layer, MCP server, agents, test set, build steps B1-B11).
2. `docs/build-playbook.md` — step order 0-18 with done conditions and phase gates.
3. `docs/master-plan.md` — vision, competitors, full crew roster and roadmap.

Current status: Step 0 pre-flight and Phase 1 Step 1 (repo skeleton) are in progress. No code yet. Do not open the AWS account (Phase 3, Step 16). Do not add more product agents: Phase 1 ships exactly three (super-bot, security, api).

Every build step follows: Spec, Build, Verify, Review, Log (append to `docs/decisions.md`). Builder agents work only from specs in `docs/specs/`.

Always: read-only first, fail closed (unchecked never means safe), evidence on every finding, budget on every loop, one owner per area. Never touch real secrets — the test set uses synthetic fakes only. Nothing leaves the machine in Phase 1.
