# Frontend Handoff — Beemo Crew Phase 1

Backend is complete through B9. This document gives the frontend builder
everything needed to consume the schema, fixtures, MCP server, and reports.

---

## 1. Report schema

**Entry point:** `packages/schemas/src/index.ts`  
**Schema version:** `1.0.0` (literal string — `SCHEMA_VERSION` export)  
**Validation:** Zod `.strict()` on every object; unknown fields are rejected.

### Key exported types

| Export | Purpose |
|--------|---------|
| `Report` | Root report schema (Zod object) |
| `Finding` | Individual finding |
| `ToolRun` | One scanner run record |
| `NotChecked` | A tool that could not run |
| `Severity` | `"critical" \| "high" \| "medium" \| "low" \| "info"` |
| `Category` | `"secrets" \| "auth" \| "rate_limit" \| "dependency" \| "config"` |
| `Confidence` | `"high" \| "medium" \| "low"` |
| `SCHEMA_VERSION` | `"1.0.0"` |

### Report shape (abbreviated)

```json
{
  "schema_version": "1.0.0",
  "run_id": "<uuid>",
  "started_at": "<ISO 8601>",
  "finished_at": "<ISO 8601>",
  "root": ".",
  "tools_run": [ { "tool": "gitleaks", "version": "8.30.1", "duration_ms": 150, "exit": 1 } ],
  "not_checked": [ { "what": "npm-audit", "reason": "binary not found" } ],
  "findings": [ { "id": "...", "run_id": "...", "tool": "...", "rule_id": "...", ... } ],
  "summary": { "critical": 0, "high": 1, "medium": 0, "low": 0, "info": 0 }
}
```

**UI rule:** `report.no-findings.json` has zero findings but non-empty `not_checked`.
Never render a zero-finding report as "clean" — always show what was not checked.

---

## 2. Fixtures

All in `packages/schemas/fixtures/`.

| File | What it demonstrates |
|------|---------------------|
| `report.findings.json` | 9 findings, all 5 severities, 5 categories — baseline render |
| `report.no-findings.json` | 0 findings, 2 `not_checked` entries — must never render as safe |
| `report.tool-failed.json` | 1 tool timed out, appears in `not_checked` |
| `report.large.json` | 600 findings — pagination / performance test |
| `invalid.absolute-path.json` | Rejected: absolute path in `findings[0].file` |
| `invalid.unknown-field.json` | Rejected: extra field in findings entry |
| `invalid.long-excerpt.json` | Rejected: `evidence.excerpt` > 200 chars |
| `invalid.summary-mismatch.json` | Rejected: `summary.critical` != actual critical count |

The 4 invalid fixtures must be **rejected** by `Report.parse()` — they are
negative test cases, not displayable reports.

---

## 3. Demo event schema

For the animated demo replay (frontend-only):

```ts
interface DemoEvent {
  t_ms: number;              // milliseconds from start
  agent: string;             // "super-bot" | "security" | "api"
  type:
    | "agent.started"
    | "agent.finished"
    | "agent.not_checked"
    | "finding.added"
    | "run.finished";
  message: string;
  finding_ref: string | null; // Finding.id when type === "finding.added"
}
```

---

## 4. MCP server

**Start command:** `node packages/mcp-server/dist/index.js`

**Required env vars:**

| Variable | Value |
|----------|-------|
| `CREW_ROOT` | Absolute path to the project root to scan |
| `GITLEAKS_BIN` | Absolute path to `tools/bin/gitleaks.exe` |
| `OPENGREP_BIN` | Absolute path to `tools/bin/opengrep.exe` |

**Six tools** (all read-only, schema: JSON-RPC `tools/call`):

| Tool | Input | Description |
|------|-------|-------------|
| `scan_secrets` | `{ path?: string }` | Gitleaks scan, returns report JSON |
| `scan_code_rules` | `{ path?: string, ruleset: "api"\|"security" }` | Opengrep with our rules |
| `scan_dependencies` | `{ path?: string }` | npm audit |
| `run_all` | `{ path?: string }` | All three scanners combined |
| `get_report` | `{ run_id: string }` | Retrieve a stored report by run_id |
| `list_not_checked` | `{ run_id: string }` | List not_checked entries for a run |

All tools return `{ content: [{ type: "text", text: "<report JSON>" }] }`.
Error cases return `{ isError: true, content: [...] }`.

---

## 5. Live report files

After any scan, two files are written:

```
.crew/reports/<run_id>/report.json   ← validated JSON (Report schema)
.crew/reports/<run_id>/report.md     ← human-readable Markdown
```

**Markdown layout order** (contract-mandated):
1. Header (run metadata)
2. Summary (counts table)
3. **Checked** (tools that ran)
4. **Not checked** (tools that could not run) ← always before Findings
5. **Findings** (grouped by severity)

Zero findings renders as: `No findings from the checks run.`
Never render this as safe — always list what was and was not checked.

`.crew/` is git-ignored. Reports are runtime output only.

---

## 6. Forbidden wording

**Never** use any of these in any UI text, tooltip, status badge, or message:

- `secure` / `secured` / `security-compliant`
- `safe`
- `protected`
- `no vulnerabilities`
- `all clear`
- `passed security`

Use instead: `No findings from the checks run` (then list what was checked
and what was not).

---

## 7. Agents

Three crew agents in `.kiro/agents/`:

| File | Role |
|------|------|
| `super-bot.json` | Orchestrator — calls `run_all`, routes to security/api |
| `security.json` | Secrets + credential scans |
| `api.json` | Auth and rate-limit scans |

Prompts are in `.kiro/agents/prompts/` (`.md` files).  
All three agents have `tools: ["@crew-tools"]` and `excludedTools: ["@builtin"]` —
no file-read, file-write, or shell access.

---

## 8. Scanner rules

Our own Opengrep rules in `rules/`:

| File | Rule ID | Category |
|------|---------|----------|
| `no-auth-route.yaml` | `no-auth-route-handler` | auth |
| `no-rate-limit.yaml` | `no-rate-limit-sensitive-endpoint` | rate_limit |
| `hardcoded-credentials.yaml` | `hardcoded-credentials-in-config` | config |

All rules: confidence `medium`, false positives documented in rule metadata.

---

## 9. Testset and results

**Testset:** `testset/` — 5 Express apps with known holes + `answer-key.json`.  
**Results:** `docs/results.md` — TP/FP/FN and timing for the three scan
configurations (gitleaks-alone, rules-alone, full-crew). Generated by
`node scripts/out/run-testset.js`.

---

## 10. Pending items

| Item | Status |
|------|--------|
| Live in-IDE check: security/api agents cannot read files | PENDING-HUMAN — confirm in a Kiro IDE session |
| B10: dogfood on 3 real team projects | PENDING-HUMAN — user must supply and approve target projects |
| LICENSE | UNDECIDED — see `docs/license-table.md` |
| `scripts/fetch-tools.ts` | Run `node scripts/out/fetch-tools.js` to download gitleaks + Opengrep before integration tests |

---

## 11. Integration check (B11)

The frontend must verify:

1. `Report.parse(fixture)` succeeds for all 4 valid fixtures and throws for all 4 invalid ones.
2. Every rendered report shows **Checked** and **Not checked** sections **before** findings.
3. Zero-findings report renders with the honest wording, not a "clean" badge.
4. No forbidden wording appears anywhere in the UI (search the rendered output).
5. Every finding shows: `id`, `file`, `line`, `tool`, `rule_id`, `category`, `severity`, `confidence`, evidence excerpt, repro command.

The backend script `node scripts/out/validate-reports.js` checks points 3 and 4
on the backend side. The frontend e2e test should do the same on the rendered HTML.
