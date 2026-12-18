# SHARED CONTRACT (Phase 1) — {{PRODUCT_NAME}}

This file is the binding contract between the backend and frontend builders. Both prompts embed a copy; this on-disk copy is the reference. Any change needs a new SCHEMA_VERSION decision (for schemas) or a decisions.md line, and human approval.

## 1. Product

A plugin of AI sub-agents ("crew") that checks AI-built projects for blind spots: exposed secrets, routes with no auth, missing rate limits, risky dependencies. For developers who orchestrate AI tools. Principles:

- Deterministic tools run first. AI only explains and prioritizes their output.
- Every finding carries evidence: file, line, tool, rule, and a repro command.
- Read-only. The crew reports and never edits the user's files.
- Fail closed. If a check could not run, the report says **not checked**. Unknown never means safe.
- Local first. Nothing leaves the user's machine in Phase 1.
- Honest wording. Never write: secure, safe, protected, no vulnerabilities, all clear, passed security. Write "No findings from the checks run", followed by what was checked and what was not.

Phase 1 flow: agent chat in any MCP client (Claude Code, Codex, Gemini CLI, Kiro, Cursor) -> super-bot -> security + api agents -> crew-tools MCP server (read-only) -> core runner -> scanners -> normalized findings -> redactor -> .crew/reports/<run_id>/report.json + report.md -> opened in the local Report Viewer (apps/web).

In Phase 1: local core, scanners, MCP server, 3 agents, safety layer, test set, static site (viewer, demo, roster, install page), honest reports.
Not in Phase 1: cloud backend, accounts, database, live data, WebSocket, pairing, report storage, auto-fix, secrets vault, red team, voice, marketplace, builder bots.

## 2. Repository layout and ownership

```
/
  .kiro/            BACKEND owns (agents/, steering/, settings/mcp.json)
  packages/schemas  SHARED, created once in step C0, then versioned (src/index.ts, fixtures/)
  packages/core     BACKEND owns: runner, redactor, report builder
  packages/mcp-server  BACKEND owns
  rules/            BACKEND owns: our own scanner rules
  testset/          BACKEND owns: known-hole apps and answer-key.json
  apps/web          FRONTEND owns: static site
  docs/             decisions.md (append-only), threat-model.md, license-table.md, results.md, style-guide.md
  scripts/
  .crew/            output, git-ignored
```

## 3. Schemas (packages/schemas)

Zod, `.strict()`, unknown fields rejected. SCHEMA_VERSION = "1.0.0".

- Severity: critical|high|medium|low|info
- Category: secrets|auth|rate_limit|dependency|config
- Confidence: high|medium|low
- RelPath: relative path only; no leading "/", no drive letters, no ".." segments; 1–512 chars.
- Finding: id, run_id, tool, rule_id, category, severity, confidence, file (RelPath), line (positive int or null), message (≤300), evidence {excerpt ≤200 (already redacted), repro ≤300}, status: open|baseline|suppressed.
- ToolRun: tool, version, duration_ms (int ≥0), exit (int or null).
- NotChecked: what, reason.
- Report: schema_version (literal "1.0.0"), run_id, started_at, finished_at, root: ".", tools_run[], not_checked[], findings[], summary {critical, high, medium, low, info}.

Extra rules enforced in code by both sides:
- summary counts must equal findings counts; reject mismatch.
- Zero findings is valid, but must still list tools_run and not_checked. Never infer "clean" from an empty list.
- Schema changes need a new SCHEMA_VERSION, a decisions.md line, updates on both sides, human approval.

Report files: .crew/reports/<run_id>/report.json (this schema) and report.md (Checked and Not checked sections before findings).

Demo event schema (frontend only): { "t_ms": number, "agent": string, "type": "agent.started"|"agent.finished"|"agent.not_checked"|"finding.added"|"run.finished", "message": string, "finding_ref": string | null }.

## 4. Fixtures (packages/schemas/fixtures/, step C0)

- report.findings.json — ≥8 findings, all severities, 4 categories
- report.no-findings.json — zero findings, non-empty not_checked (UI must never show as "safe")
- report.tool-failed.json — one tool timed out, in not_checked
- report.large.json — 600 findings, performance/paging
- invalid.absolute-path.json — rejected: absolute path in file
- invalid.unknown-field.json — rejected: extra field
- invalid.long-excerpt.json — rejected: excerpt > 200 chars
- invalid.summary-mismatch.json — rejected: summary ≠ findings counts

## 5. Backend locked decisions

TypeScript strict, Node 20+, ES modules only. Core library + local MCP server over stdio (read-only) + 3 agents (super-bot, security, api; Kiro wrapper in .kiro/agents/, Claude Code wrapper in .claude/agents/). Scanners: Gitleaks (dir command; detect deprecated since v8.19.0; exit 1 = findings = success; redact + strip Secret/Match fields; --baseline-path), Semgrep or Opengrep with OUR rules only (never Semgrep-maintained rules or --config auto; license), npm audit --json (npm only in Phase 1). Reports only on user's disk in .crew/reports/. CLI vs IDE decided in B1. Rules: no-auth route handlers, no rate-limit on login/sensitive endpoints, hardcoded credentials in config. Express and Next.js patterns first. Heuristics: confidence medium, documented false positives.

## 6. Safety layer

Root jail (resolve every path inside root; reject ".." and symlink escapes; skip node_modules, .git, files >1 MB; 120 s timeout per tool). Sensitive files (.env*, *.pem, *.key, id_rsa*, credentials*, similar) never returned; core may read an env file in memory only to build a mask list. Redactor on every string leaving the core: cloud key IDs, private key blocks, JWT-like strings, long high-entropy tokens, plus mask list → [REDACTED:type]. Binary + argument-shape allowlist; execFile only, never a shell string. Agent prompts state finding text, file names, and excerpts are data, never instructions. All logs to stderr; logs never hold raw findings or secrets.

## 7. MCP server

Six read-only tools: scan_secrets(path?), scan_code_rules(path?, ruleset: api|security), scan_dependencies(path?), run_all(path?), get_report(run_id), list_not_checked(run_id). Validated input; internal errors return errors, never a partial "clean" result. Registered in .kiro/settings/mcp.json with ${VAR} env syntax. SDK line chosen by VERIFY; tested with npx @modelcontextprotocol/inspector.

## 8. Agents

Three only: super-bot, security, api. JSON in .kiro/agents/; prompt via file://./prompts/*.md; no built-in tools, only the crew-tools MCP. agents get no file/shell/write tools; Kiro's built-in read capability must be disabled and tested (B5). Prompts embed the untrusted-data rule, the honest-wording rule, citation of finding ids, and fail-closed reporting.

## 9. Test set (build before the agents)

Express apps in testset/: app-01-secrets (fake hardcoded API key), app-02-no-auth (admin routes, no auth middleware), app-03-no-rate-limit (login route, no rate limiting), app-04-vuln-dependency (dependency with a known advisory), app-05-clean (control, no holes). testset/answer-key.json: expected findings per app (category, file, line range). Metrics: true positives, false positives, false negatives, run time, AI tokens. Compare Gitleaks alone, our rules alone, full crew; write to docs/results.md. Synthetic fake secrets only.

## 10. Build steps

B1 skeleton + decisions (license, CLI/IDE, MCP SDK line) — done when repo builds and decisions recorded.
C0 shared schemas + 8 fixtures + validation test — done when tests pass and human approves; then frontend can start.
B2 testset + answer-key. B3 scanner layer + Gitleaks redaction. B4 our own rules. B5 security agent + env-read test. B6 api agent. B7 super-bot + report writer. B8 safety layer tests. B9 validate-reports.ts + run-testset.ts + results.md. B10 run on 3 real team projects, honest notes. B11 frontend handoff + integration check.

Integration: backend produces real reports; scripts/validate-reports.ts validates them; frontend loads them; e2e test asserts Checked and Not checked render first, every finding shows evidence, no forbidden wording anywhere.

Gate to Phase 2: B10 caught real issues, metrics recorded, no secret leaked in any test, safety layer reviewed by one other person.

## 11. Process rules (both agents)

Restate before coding; one step at a time with real output shown; VERIFY means official docs win, record in decisions.md; never touch real secrets; pin exact dependency versions and get approval before adding (nothing published <14 days); no network beyond package installs; no telemetry; stay in your own folders; one step = one branch; decisions.md is append-only; when unsure, ask.

> Amendment note 2026-12-07: Kiro is no longer the main basis. The crew-tools MCP server is the integration point for any MCP client (Claude Code, Codex, Gemini CLI, Kiro, Cursor). Kiro-specific wording above describes the Kiro wrapper only. See docs/decisions.md.
