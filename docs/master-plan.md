# BEEMO — Master Product Plan

Consolidated from the full planning conversation, the Phase 1 contract, and the build playbook. `docs/contract-phase1.md` (implementation detail) and `docs/build-playbook.md` (step order) remain the authoritative references; this doc is the vision and roadmap summary.

## 1. Vision

A crew of AI sub-agents that plugs into any AI IDE or terminal agent CLI through one MCP server (Claude Code, Codex, Gemini CLI, Kiro, Cursor, and other MCP clients; Kiro is one supported client, not the basis) and covers the blind spots of vibe-coded, AI-orchestrated development: exposed secrets/env, missing auth on routes, missing rate limits, risky dependencies, and eventually scalability and architecture. The crew is a **live guardian** that watches while the user orchestrates, not an after-the-fact scanner.

Audience: AI engineers, AI devs, and AI/ML developers building enterprise-grade projects. Two core value props: (1) enterprise-grade security and quality checks; (2) lower token usage on pro-model prompts, by delegating scan/classify/summarize work to cheaper sub-agents via the Phase 2 LLM router (`packages/router`; `route_llm`, `get_quota_status`, `list_routing_rules`). Pivot recorded 2026-12-07 in `docs/decisions.md`.

One-line pitch: a live, visible, enterprise-readiness crew that watches your system while you build it — verified, not guaranteed.

Core principles (from the contract):
- Deterministic tools first (Gitleaks, Semgrep/Opengrep, dependency audit); AI only explains and prioritizes.
- Read-only. The crew reports, never edits user files.
- Fail closed: unchecked never means safe.
- Evidence on every finding (file, line, tool, rule, repro).
- Local first in Phase 1; nothing leaves the machine.
- Honest wording: never "secure/safe/passed"; only "No findings from the checks run" plus what was and was not checked.

## 2. Target user

AI-orchestrating developers who do not hand-write code but want enterprise-grade output. The founder is the first user (dogfood on own projects). Secondary later: non-developer vibe coders, who also get a teaching mode (end-to-end product journey: idea, spec, wireframe, build, test, deploy, launch).

## 3. Name status

"BEEMO AI IDE" is rejected: the product is a crew/plugin, not an IDE, and "Beemo/BEEMO AI" is already used by an AI-services firm, a renamed companion app, and an AI productivity suite. Adventure Time "BMO/Beemo" is a possible trademark issue. A bee/hive theme fits (a hive is a crew). Before locking any name, check: GitHub org/repo, domain, npm package name, and an IPOPHL trademark search. Decision pending.

## 4. Competitors (researched, snippets only — verify before claiming)

| Competitor | What it has | Gap we can target |
|---|---|---|
| Kiro Crew (AWS) | Open-source persistent agent workspace, live step viewing, OS sandbox, credential redaction, Apps (custom interfaces) | General-purpose, not security/quality focused. Build ON it, not against it |
| Attune AI | Claude Code plugin, security-audit subagent team, vulns/secrets/auth, fix plans, tests, perf-audit | No visual pipeline, no onboarding scan, no refiner/keeper/loop agents |
| NXTG-Forge | Claude Code plugin, 22 agents, governance hooks, visual dashboard | Security depth vs our checklist coverage |
| OWASP secure-agent-playbook | Security skills for code and agents, credibility | Not a live IDE crew |
| ScanVibe / VibeZero / VibeArmor | Fast URL scans, go/no-go decisions, letter grades, fix prompts | URL-based, after-the-fact, secrets/headers-focused |
| Semgrep Guardian, Snyk MCP | In-IDE/in-agent SAST+SCA MCP servers | Raw scanning only, no explanation layer or crew UX |
| AgentsRoom, Agent Flow | Real-time multi-agent visualization | No security/quality focus |

Differentiators not seen in competitors: Prompt Refiner with approval gate, Context Keeper (stale vs current facts), Loop Head (retry until real checks pass, with caps), onboarding scan with per-agent reasons, Red Team crew, teaching mode, anti-slop design agent, voice mode.

Wedge: nobody combines live guardian + visual sub-agent pipeline + enterprise checklist (rate limiting, scalability, API routing) — most scanners stop at secrets and headers.

## 5. Crew roster and phases

**Phase 1 (build now): 3 agents only**
1. Security agent — secrets, auth, env exposure. Read-only, env reads denied, reads scanner JSON, explains and prioritizes, typed JSON findings.
2. API agent — routes, validation, rate limits. Same pattern.
3. Super Bot (Lead) — routes a prompt to both agents, merges one report with checked and not-checked lists; unchecked items never shown as safe.

**Phase 2 (after the 3 prove useful on real projects)**
- Test bot, Bug-squashing bot — with round/token/time caps; loops stop at the cap and ask the user.
- Prompt Refiner — rewrites vague prompts, small diffs, approval gate before passing to the builder.
- Context Keeper — single source-of-truth "current state" file; facts dated and statused (active/superseded/rejected); agents read only active facts; conflicts are surfaced to the user, never silently resolved.
- Loop Head — build/test/accept loop judged by real checks (tests, scanners, type checks), with max rounds and a stop-and-ask exit rule.
- Claude Code adapter + CI harness running the test set in both tools.

**Phase 3+**
- Scale agent (queries, caching, load), Database bot, Deploy-readiness bot (env vars, health checks, logging, rollback), Dependency-and-license bot, Cost guard (token and cloud spend).
- Crew marketplace: preset crews (Web App, API Backend), custom crews as a simple shareable config, MCP-based sub-agents (Obsidian for notes, GitHub, deploy) — each sub-agent holds its own MCP so the main context stays small; tools loaded on demand; read-only by default, writes need approval.
- Onboarding scan: reads the project stack, recommends a crew with a reason per agent, user approves; never opens env/secret files during the scan.
- Teaching mode, anti-slop design agent, Red Team crew, voice mode.
- Computer control: last, only after a full security review, sandboxed, human approval per risky action.

## 6. Architecture (Phase 1, from the contract)

Agent chat (Claude Code, Codex, Gemini CLI, Kiro, Cursor) → super-bot → security + api agents → crew-tools MCP server (read-only, 6 tools) → core runner → scanners → normalized findings → redactor → `.crew/reports/<run_id>/report.{json,md}` → local Report Viewer (static site in apps/web). Zod `.strict()` schemas v1.0.0 with 8 fixtures. Safety layer: root jail, sensitive-file blocking, redaction of every string leaving core, binary+argument allowlist, execFile only, reader/actor split, stderr-only logging.

Token/context control: one entry point, tools loaded on demand, search-don't-dump for external context (e.g., Obsidian by search, never whole vault). More MCPs is not automatically cheaper; the win comes from each sub-agent owning its own heavy tool descriptions and returning short results.

## 7. Build order

Step 0 pre-flight (name, roles, competitor installs, license table, CLI-vs-IDE decision; no AWS account yet) → Phase 1 steps 1-10 (repo skeleton, test set, scanner layer, own rules, security agent, API agent, super-bot, safety layer, measurement, dogfood) → GitHub release → mocked demo site → real website (S3/CloudFront, API Gateway/Lambda, DynamoDB, Cognito only if needed) → event bridge (outbound-only, short-lived pairing tokens) → onboarding scan + Pro features. Full detail and done conditions: `docs/build-playbook.md`.

## 8. Known risks

- Scanner space is crowded; the wedge is the combination, not raw scanning.
- "Less hallucination" can only be promised as "verified against real checks," never guaranteed.
- Every attached MCP adds tool-description context and its own security risk: least privilege, read-only first.
- Prompt-injection: untrusted content (READMEs, web pages, finding text) is data, never instructions; computer control is deferred for this reason.
- Approval fatigue: only risky changes need explicit approval; keep diffs small.
- Name collision and trademark (see section 3).
