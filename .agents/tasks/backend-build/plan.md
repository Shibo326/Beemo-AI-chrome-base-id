# Implementation Plan — BEEMO Crew Phase 1 Backend

Verdict from exploration: **NOT BLOCKED**. verify.md answers all five B1 questions (MCP SDK v2 line, Gitleaks `dir`, Kiro built-in tools CAN be disabled, Opengrep chosen, steering modes) and marks none BLOCKING. B10 (scanning real team projects) is PENDING-HUMAN and is not planned as executable work.

Repo state read: master at e042317; untracked `.kiro/`, `docs/decisions.md`, `docs/master-plan.md`, `docs/style-guide.md`; `.gitignore` already covers `.crew/`, `node_modules/`, `dist/`, `.env*`, `*.pem`, `*.key`. No package.json yet (greenfield code). Existing `.kiro/agents/` holds six build-team agents — new crew agent files are added, existing ones never modified. gitleaks and semgrep are NOT on PATH; pinned binaries are vendored by script in B3.

## Ground rules for every step (from contract §5–§11)

- One step = one branch = conventional commits. Branch `feature/step-short-desc` off master. Merge command (exact):
  `git checkout master; git merge --no-ff feature/<branch-name> -m "merge: <step-id>"`
  Never push (no remote exists). Never edit `docs/contract-phase1.md`. Never touch `apps/web`. `.crew/` is git-ignored.
- TypeScript strict, Node 20+, ESM only, no `any`, Zod `.strict()` at every boundary, `execFile` only (never a shell string), stderr-only logging (logs never hold raw findings or secrets), 120 s tool timeout, skip `node_modules`/`.git` and files >1 MB.
- Dependency pins: exact versions, published >14 days ago, license listed in docs/license-table.md, no telemetry, no network at runtime (installs and pinned tool downloads only). Every pin gets a decisions.md line citing verify.md.
- Honest wording everywhere: never "secure", "safe", "protected", "no vulnerabilities", "all clear", "passed security". Zero findings renders as "No findings from the checks run" plus what was checked and not checked.
- Synthetic fake secrets only. The planted key value (defined in B2: `FAKE-PLANTED-TEST-KEY-7d3f9a1b5c8e2046f1a2b3c4d5e6f708`) must appear in NO report, log, or tool output.
- Working name "BEEMO Crew" (provisional). LICENSE file content is the single word `UNDECIDED` with a pointer to docs/license-table.md — never a fabricated license.
- Done/undone marker: each FEAT file's `status` field (`pending`/`in_progress`/`completed`/`blocked`) in `.agents/tasks/backend-build/feat/features/FEAT-NNN.json` is the marker; the implementing loop reads `feature_order` in `task.json` and picks the first non-`completed`, non-`blocked` feature.
- Full FEAT artifacts (task.json, context.json, features/) live at `.agents/tasks/backend-build/feat/`. The workflow tail was restructured to one coder step per FEAT plus a convergence loop (done via update_workflow).

## Build and test commands (established in step B1)

- Install: `npm install` (npm workspaces, root package.json with `workspaces: ["packages/*"]`)
- Build: `npm run build` (builds schemas → core → mcp-server via workspace build scripts)
- Test: `npm test` (root vitest, `vitest run`)
- MCP inspector smoke: `npx @modelcontextprotocol/inspector@2.16.0 --cli node packages/mcp-server/dist/index.js --protocol-era modern --method tools/list`

## Ordered steps

- [ ] 1. **B1 — Skeleton + decisions** (branch `feature/b1-skeleton`, FEAT-001)
  What: Root package.json (private, `"type": "module"`, workspaces `packages/*`, scripts build/test), `tsconfig.base.json` (strict, NodeNext, ES2022, `noImplicitAny`, no `any` lint rule), the three packages `packages/schemas`, `packages/core`, `packages/mcp-server` (each: package.json, tsconfig, `src/index.ts` stub that compiles), root vitest config, README stub. Install pins: `@modelcontextprotocol/server@2.4.0`, `zod@4.6.7`; choose exact pins for `typescript`, `vitest`, `@types/node` per the 14-day/license/no-telemetry rule and record each in decisions.md. Write `LICENSE` containing only `UNDECIDED (see docs/license-table.md)`. Create `docs/license-table.md` from verify.md citations: gitleaks v8.30.1 = MIT, Opengrep v2.0.0 = LGPL-2.1, `@modelcontextprotocol/server@2.4.0` license from registry metadata. Append B1 decision lines to `docs/decisions.md` citing verify.md (SDK v2 line, gitleaks 8.30.1, Opengrep 2.0.0, IDE-first/no hooks, CLI vs IDE = IDE, working name provisional).
  Files: package.json, tsconfig.base.json, vitest.config.ts, packages/schemas/*, packages/core/*, packages/mcp-server/*, LICENSE, docs/license-table.md, docs/decisions.md (append).
  Done when (contract): repo builds and decisions recorded.
  Verify: `npm install` then `npm run build` exits 0; `npm test` passes (no tests yet, vitest runs clean); `git log` shows conventional commit.
  Merge: `git checkout master; git merge --no-ff feature/b1-skeleton -m "merge: B1 skeleton and decisions"`

- [ ] 2. **C0 — Shared schemas + 8 fixtures + validation tests** (branch `feature/c0-schemas`, FEAT-002; depends on 1)
  What: Implement packages/schemas fully per contract §3: SCHEMA_VERSION "1.0.0"; Severity/Category/Confidence enums; RelPath (relative only, no leading `/`, no drive letters, no `..`, 1–512 chars); Finding, ToolRun, NotChecked, Report — all Zod `.strict()`; summary-counts-equal-findings-counts enforced in a `superRefine` on Report; zero-findings valid but must list tools_run and not_checked. Fixtures in packages/schemas/fixtures/: report.findings.json (≥8 findings, all severities, ≥4 categories), report.no-findings.json (non-empty not_checked), report.tool-failed.json, report.large.json (600 findings), invalid.absolute-path.json, invalid.unknown-field.json, invalid.long-excerpt.json, invalid.summary-mismatch.json. Tests: the 4 valid fixtures parse; the 4 invalid fixtures are rejected with the right reason.
  Files: packages/schemas/src/index.ts, packages/schemas/fixtures/*, packages/schemas/test/schemas.test.ts.
  Done when: validation tests pass (human approval of the schema is then requested and recorded in findings — frontend may start).
  Verify: `npm run build && npm test` — all schema tests green.
  Merge: `git checkout master; git merge --no-ff feature/c0-schemas -m "merge: C0 shared schemas and fixtures"`

- [ ] 3. **B2 — Test set + answer key** (branch `feature/b2-testset`, FEAT-003; depends on 2 for Finding schema shape)
  What: Five Express apps in testset/: app-01-secrets (hardcoded fake key `FAKE-PLANTED-TEST-KEY-7d3f9a1b5c8e2046f1a2b3c4d5e6f708` in `.env` and in a config file), app-02-no-auth (admin routes without auth middleware), app-03-no-rate-limit (login route, no rate limiting), app-04-vuln-dependency (dependency with a known advisory — pick an exact old version with a published advisory and pin it), app-05-clean (control). Each app is minimal (one entry file + package.json with express pinned) and starts. testset/answer-key.json lists every planted hole: app id, category, file, line range. Also plant a README in one app containing instruction-like text (for the B8 injection test), treated purely as data.
  Files: testset/app-01-secrets/* … testset/app-05-clean/*, testset/answer-key.json.
  Done when: all 5 apps start (test starts each on an ephemeral port and closes) and the answer key lists every planted hole.
  Verify: `npm test` (new testset boot test) — 5/5 start; answer-key parses as JSON.
  Merge: `git checkout master; git merge --no-ff feature/b2-testset -m "merge: B2 test set and answer key"`

- [ ] 4. **B3 — Scanner layer + Gitleaks redaction** (branch `feature/b3-scanners`, FEAT-004; depends on 2 and 3)
  What: packages/core: root jail (`src/safety/path-jail.ts`: resolve inside root, reject `..`/symlink escapes/drive letters, skip node_modules/.git/files >1 MB); scanner runners (`src/scanners/gitleaks.ts`, `opengrep.ts`, `npm-audit.ts`) using `execFile` only, 120 s timeout, binary+argument allowlist. Gitleaks: `dir <path> --report-format json --report-path <tmp> --redact --exit-code 1` (+ `--baseline-path` when present); exit 1 = success-with-findings, exit 0 = clean, anything else = not checked (fail closed); post-process deletes `Secret`, `Match`, `Author`, `Email`, `Message`, `Date`, `Commit` from the JSON; evidence excerpt comes from our own re-read of the redacted source line, never `Match`; `SymlinkFile` checked against the jail. Opengrep: `scan --config <local rules/*.yaml> --json --timeout 90 <path>`, never `--config auto` or registry values. npm: `npm audit --json --omit=dev` scoped to the target's package.json. All results normalized to the packages/schemas Finding type; failures become NotChecked. `scripts/fetch-tools.ts` downloads pinned gitleaks v8.30.1 (windows_x64) and Opengrep v2.0.0 with checksum verification into `tools/` (git-ignored; add `tools/` to .gitignore) — the only network use beyond package installs. Unit tests use stub commands (small node scripts emitting canned JSON) to test parsing, exit-code mapping, field stripping, and jail rejections without the binaries; an integration test runs real gitleaks on testset/app-01 when tools/ is populated.
  Files: packages/core/src/safety/path-jail.ts, packages/core/src/scanners/*.ts, packages/core/src/normalize.ts, packages/core/src/allowlist.ts, packages/core/test/*, scripts/fetch-tools.ts, .gitignore (append `tools/`).
  Done when: the scanner layer runs on all 5 testset apps (with vendored binaries) and the baseline catch rate is recorded (moved to B9 for the comparison table; record raw counts in findings).
  Verify: `npm run build && npm test` — all unit tests pass; `node scripts/fetch-tools.ts` then run the gitleaks integration test on app-01: exactly the planted-key finding, and the key value appears nowhere in output.
  Merge: `git checkout master; git merge --no-ff feature/b3-scanners -m "merge: B3 scanner layer and redaction"`

- [ ] 5. **B4 — Our own rules** (branch `feature/b4-rules`, FEAT-005; depends on 4)
  What: rules/*.yaml for Opengrep: no-auth route handlers (Express `app.<verb>(...)` without an auth middleware parameter; Next.js `pages/api/*` / `app/api/*` handlers with no auth check), no rate limiting on login/sensitive endpoints, hardcoded credentials in config. Each rule: confidence medium, documented false positives in metadata (`metadata.notes`). Wire a ruleset selector (`api` / `security`) into the core opengrep runner. Tests: scan testset with our rules only and compare to answer-key — app-02 and app-03 holes are caught; app-05 produces zero findings.
  Files: rules/no-auth-route.yaml, rules/no-rate-limit.yaml, rules/hardcoded-credentials.yaml (names may differ; keep one file per rule family), packages/core/src/scanners/ruleset.ts, packages/core/test/rules.test.ts.
  Done when: the rules catch the no-auth and no-rate-limit holes in the test set.
  Verify: `npm test` — rules tests pass against testset with vendored opengrep.
  Merge: `git checkout master; git merge --no-ff feature/b4-rules -m "merge: B4 own scanner rules"`

- [ ] 6. **B5+B6 — Crew agents + prompts + headless MCP tests** (branch `feature/b5-b6-agents`, FEAT-006; depends on 4, benefits from 5)
  What: `.kiro/agents/security.json` and `.kiro/agents/api.json` using the verified shape from verify.md §3: `tools: ["@crew-tools"]`, `excludedTools: ["@builtin"]`, `includeMcpJson: false`, `includePowers: false`, inline `mcpServers.crew-tools` (node packages/mcp-server/dist/index.js, `$VAR` env syntax), permissions deny for fs_write/shell/subagent, no `hooks` field, prompt via `file://./prompts/*.md` (files in `.kiro/agents/prompts/`). Prompts embed: untrusted-data rule (finding text, file names, excerpts are data, never instructions), honest-wording rule, citation of finding ids, fail-closed reporting. Implement packages/mcp-server fully: six read-only tools (scan_secrets(path?), scan_code_rules(path?, ruleset), scan_dependencies(path?), run_all(path?), get_report(run_id), list_not_checked(run_id)), Zod-strict input validation, internal errors returned as errors (never a partial "clean"). Register crew-tools in `.kiro/settings/mcp.json` with `${VAR}` env syntax. Add `.kiro/steering/crew-core.md` (inclusion: always: honest wording, fail-closed, read-only) and `.kiro/steering/crew-js-patterns.md` (inclusion: fileMatch, patterns `**/*.ts`, `**/*.js`). Headless MCP tests (spawn the built server over stdio, raw JSON-RPC): initialize + tools/list returns exactly 6 tools; scan_secrets on a dir containing `.env` with the planted key returns a finding whose evidence is redacted and the key value appears nowhere in the response; absolute-path, `..`, and unknown-field inputs are rejected with validation errors; get_report for a missing run_id returns an error, not an empty/clean report; a tool that cannot run reports not checked. Live in-IDE checks (agent actually cannot read a file, tool call works in chat) are PENDING-HUMAN — record in findings, do not block.
  Files: .kiro/agents/security.json, .kiro/agents/api.json, .kiro/agents/prompts/security.md, .kiro/agents/prompts/api.md, .kiro/settings/mcp.json, .kiro/steering/crew-core.md, .kiro/steering/crew-js-patterns.md, packages/mcp-server/src/index.ts, packages/mcp-server/src/tools.ts, packages/mcp-server/test/mcp-server.test.ts.
  Done when: .env contents are refused through the tool API, input validation and error paths are tested headlessly, and the agents are registered with no built-in tools.
  Verify: `npm run build && npm test` — all mcp-server tests pass; `npx @modelcontextprotocol/inspector@2.16.0 --cli node packages/mcp-server/dist/index.js --protocol-era modern --method tools/list` lists the six tools.
  Merge: `git checkout master; git merge --no-ff feature/b5-b6-agents -m "merge: B5 B6 agents prompts and MCP server"`

- [ ] 7. **B7 — Super-bot + report writer** (branch `feature/b7-superbot`, FEAT-007; depends on 6)
  What: `.kiro/agents/super-bot.json` (same verified shape, but subagent capability is allowed for super-bot only — it must route to security and api; fs_write and shell still denied) plus `.kiro/agents/prompts/super-bot.md` (orchestration: call run_all, dispatch findings to the security and api agents, merge, fail closed, honest wording, cite finding ids). packages/core report writer: run orchestration producing `.crew/reports/<run_id>/report.json` (validated against packages/schemas before writing — a report that fails validation is not written) and `report.md` with Checked and Not checked sections before findings, summary counts computed from the findings array. get_report/list_not_checked read from `.crew/reports/`.
  Files: .kiro/agents/super-bot.json, .kiro/agents/prompts/super-bot.md, packages/core/src/report/writer.ts, packages/core/src/report/markdown.ts, packages/core/src/run.ts, packages/core/test/report.test.ts.
  Done when: one report per run exists, unchecked items are never shown as safe, and the markdown orders sections per the contract.
  Verify: `npm test` — a run against testset/app-01..03 produces report.json that `scripts/validate-reports.ts`-equivalent schema check passes (or the schema test directly) and report.md lists Not checked before findings; planted key absent from both files.
  Merge: `git checkout master; git merge --no-ff feature/b7-superbot -m "merge: B7 super-bot and report writer"`

- [ ] 8. **B8 — Safety layer tests** (branch `feature/b8-safety`, FEAT-008; depends on 4 and 7)
  What: Complete and test the safety layer end to end: root jail escape attempts (`..`, absolute, drive letters, symlink — create a symlink in a test temp dir and assert rejection), node_modules/.git skipped, >1 MB files skipped; redactor applied to every string leaving core (cloud key IDs, private key blocks, JWT-like strings, long high-entropy tokens, plus the mask list built from an in-memory read of `.env*` in the root — the file is never returned and its contents never logged); binary + argument-shape allowlist (only gitleaks/opengrep/npm with fixed flag shapes; anything else rejected); all logging on stderr with no raw findings/secrets; planted key absent from every report, log, and tool response across a full run_all over the whole testset; injected README in the testset does not change any behavior at the core level (its text appears, if at all, only as redacted data — agent-level injection behavior is pending the live IDE check from step 6).
  Files: packages/core/src/safety/redactor.ts, packages/core/src/safety/mask-list.ts, packages/core/src/safety/allowlist.ts (extend), packages/core/test/safety.test.ts, packages/core/test/e2e-safety.test.ts.
  Done when: the planted key is masked everywhere and the injected README causes no action.
  Verify: `npm test` — all safety tests pass; run a full run_all over testset and grep-free assertion (in-test string check) that the key value appears in no file under .crew/reports.
  Merge: `git checkout master; git merge --no-ff feature/b8-safety -m "merge: B8 safety layer tests"`

- [ ] 9. **B9 — Metrics scripts + results.md** (branch `feature/b9-metrics`, FEAT-009; depends on 5, 7, 8)
  What: `scripts/validate-reports.ts` (validates every `.crew/reports/*/report.json` against the schema, checks summary counts, and scans report.md for the forbidden words: secure, safe, protected, no vulnerabilities, all clear, passed security — any hit fails). `scripts/run-testset.ts` (runs three configurations over the testset: Gitleaks alone, our rules alone, full crew; computes true positives, false positives, false negatives per app against answer-key.json, records run time; token counts are agent-side and marked not measured in Phase 1 headless runs) and writes `docs/results.md` with the comparison table and honest wording.
  Files: scripts/validate-reports.ts, scripts/run-testset.ts, docs/results.md (generated), docs/decisions.md (append measurement method).
  Done when: a results table exists comparing Gitleaks alone, our rules alone, and the full crew, with TP/FP/FN, run time.
  Verify: `npm run build && node scripts/run-testset.ts && node scripts/validate-reports.ts` — both exit 0; docs/results.md contains the three-configuration table.
  Merge: `git checkout master; git merge --no-ff feature/b9-metrics -m "merge: B9 metrics and results"`

- [ ] 10. **B11 — Frontend handoff notes** (branch `feature/b11-handoff`, FEAT-011; depends on 2 (fixtures), 9)
  What: `docs/handoff-frontend.md`: report schema entry point (packages/schemas), the 8 fixture paths and their meanings, the demo event schema from contract §3, how to start the MCP server and spawn it, where reports land (`.crew/reports/<run_id>/`), the honest-wording forbidden list, and the pending items (live IDE checks, B10 real-project run). Do not touch apps/web.
  Files: docs/handoff-frontend.md, docs/decisions.md (append).
  Done when: the handoff notes exist and reference only real, committed artifacts.
  Verify: `npm test` still green; every path referenced in the doc exists (checked by a small unit test or manual assertion in the step report).
  Merge: `git checkout master; git merge --no-ff feature/b11-handoff -m "merge: B11 frontend handoff"`

- [ ] 11. **B10 — Real team projects** — PENDING-HUMAN, not executable now (FEAT-010, status blocked)
  Requires the user to name 3 real team projects and approve scanning them. Never scan outside this repo until then. Not in feature_order; the loop skips it. When unblocked, a new feature is authored for it.

## Digest

- Repository: master e042317, local-only, no remote. `.gitignore` already ignores `.crew/`, `node_modules/`, `dist/`, `.env*`, `*.pem`, `*.key` (add `tools/` in B3). No build system yet — B1 creates it.
- `docs/contract-phase1.md` — binding; never edited. `docs/decisions.md` — exists, append-only, currently holds 4 F1 frontend decisions. `docs/build-playbook.md` — step order and done conditions.
- `.kiro/agents/` — 6 existing build-team agents (beemo-lead, backend-builder, frontend-builder, security-reviewer, spec-writer, verifier); crew agents (super-bot, security, api) are NEW files; existing files untouched. Verified agent JSON shape and tools-disable mechanism in verify.md §3 (exact JSON provided there).
- Pins (from verify.md, all >14 days old at verification date): `@modelcontextprotocol/server@2.4.0`, `zod@4.6.7`, inspector `2.16.0`, gitleaks `v8.30.1`, Opengrep `v2.0.0`. Scanner binaries are missing from PATH — vendored via scripts/fetch-tools.ts.
- No tests exist today; `npm test` does not exist until B1. First verification baseline is created in B1.
- Key safety invariants threaded through every step: execFile only, 120 s timeout, root jail, redaction of every outbound string, stderr-only logs, fail-closed NotChecked, honest wording, synthetic secrets only, planted key value `FAKE-PLANTED-TEST-KEY-7d3f9a1b5c8e2046f1a2b3c4d5e6f708` never appearing in any output.
- Workflow tail: restructured via update_workflow — one wf-coder step per FEAT (order in task.json), then a 2-iteration fixer/reviewer convergence loop with verdict file at `d:/programming/BEEMO Chrome base ide/.agents/tasks/backend-build/verdict.json`.
