# VERIFY Report — Backend Build (B1 decisions)

Date: 2026-12-05. Method: pages fetched over HTTPS from the official sources (no `web_fetch` tool was installed in this session; curl/Invoke-RestMethod against the same official URLs). Nothing below is from memory; every claim has a URL and a quote. The repo was not modified except this file.

---

## 1. MCP TypeScript SDK line and pin

**Sources**

- https://modelcontextprotocol.io/docs/2026-07-28/sdk.md — "TypeScript | modelcontextprotocol/typescript-sdk | Tier 1"
- https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server.md — TypeScript quickstart:
  > `npm install @modelcontextprotocol/server zod`
  > `import { McpServer } from "@modelcontextprotocol/server"; import { serveStdio } from "@modelcontextprotocol/server/stdio"; import { z } from "zod";`
- https://ts.sdk.modelcontextprotocol.io/v2/ — v2 landing page:
  > "This is the documentation for v2 of the SDK, the stable release line implementing the 2026-07-28 spec. Report issues — and if you need v1, its documentation is at ts.sdk.modelcontextprotocol.io."
  > "A complete server is one file: `ts import { McpServer } from '@modelcontextprotocol/server'; import { serveStdio } from '@modelcontextprotocol/server/stdio'; import * as z from 'zod/v4';`"
  > "registerTool(name, config, handler) with a z.object(...) inputSchema defines a tool; serveStdio serves it over stdio."
- The v1 docs site title itself reads "MCP TypeScript SDK (v1)" with a "V2 Docs" link (ts.sdk.modelcontextprotocol.io/), i.e. the v1 line is the legacy documentation.
- npm registry (registry.npmjs.org/@modelcontextprotocol/server): `latest = 2.4.0`, published 2026-10-23; `2.0.0` stable published 2026-07-27. First appeared as 2.0.0-alpha.1 on 2026-04-01 (older than 14 days).
- registry.npmjs.org/@modelcontextprotocol/sdk: `latest = 1.32.2` (v1 line, legacy).

**Recommendation**

- Use the **v2 line, package `@modelcontextprotocol/server`**. Official docs call v2 "the stable release line" and the current build-server tutorial installs only `@modelcontextprotocol/server` + `zod`. The v1 `@modelcontextprotocol/sdk` is documented as the legacy line.
- Pin: **`@modelcontextprotocol/server@2.4.0`** (published 2026-10-23, 43 days ago — meets the >14-day rule).
- Pin **`zod@4.6.7`** (published 2026-10-12; v2 docs import `zod/v4`).
- Dev/test tool: `npx @modelcontextprotocol/inspector@2.16.0` (2.18.0 was published today, 2026-12-05 — under 14 days; 2.16.0 published 2026-11-18 qualifies). The official tutorial's own test invocation is:
  > `npx @modelcontextprotocol/inspector --cli node build/index.js --protocol-era modern --method tools/list` (build-server.md)
- Server shape: one file, `new McpServer({name, version})`, `registerTool` with a `z.object(...)` `inputSchema` for each of the six tools (scan_secrets, scan_code_rules, scan_dependencies, run_all, get_report, list_not_checked), `serveStdio(() => server)` from `@modelcontextprotocol/server/stdio`. Read-only: the handlers only read and return; no tool performs writes.
- Telemetry: OpenTelemetry appears in the v2 docs only as an optional extension/middleware (advanced section "OpenTelemetry"), not enabled by default. No telemetry is sent by a plain stdio server. Non-BLOCKING.

**BLOCKING?** No. Decision is unambiguous from the official docs.

---

## 2. Gitleaks

**Sources**

- https://github.com/gitleaks/gitleaks (README, master):
  > "Gitleaks is a tool for detecting secrets like passwords, API keys, and tokens in git repos, files, and whatever else you wanna throw at it via stdin."
  > Commands: `dir scan directories or files for secrets`, `git scan git repositories for secrets`, `stdin detect secrets from stdin`.
  > "⚠ v8.19.0 introduced a change that deprecated `detect` and `protect`. Those commands are still available but ..." (README, deprecation note).
  > "The `dir` (aliases include `files`, `directory`) command lets you scan directories and files. Example: `gitleaks dir -v path_to_directory_or_file`."
  > Redact flag (README flags table): "--redact uint[=100]  redact secrets from logs and stdout. To redact only parts of the secret just apply a percent value from 0..100. For example --redact=20 (default 100%)" — **flag name is `--redact`**.
  > "--exit-code int  exit code when leaks have been encountered (default 1)" — exit 1 means findings; the scan itself ran successfully. Exit 0 = no leaks. The runner must treat exit 1 as a successful scan with findings, not a tool failure.
  > Baseline: "-b, --baseline-path string  path to baseline with issues that can be ignored"; "gitleaks will ignore any old findings that are present in the baseline. A baseline can be any gitleaks report."
  > Report: "-f, --report-format string  output format (json, csv, junit, sarif, template)"; "-r, --report-path string  report file".
- https://github.com/gitleaks/gitleaks/blob/master/report/finding.go (JSON output struct, default capitalized keys):
  `RuleID, Description, StartLine, EndLine, StartColumn, EndColumn, Match, Secret, File, SymlinkFile, Commit, Link, Entropy, Author, Email, Date, Message, Tags, Fingerprint, Fragment`. `Line` is tagged `json:"-"` (excluded).
  The struct's own `Redact(percent uint)` shows `--redact` replaces `Secret` with "REDACTED" at 100% and masks it in `Match`/`Line` — but the redactor must still **drop `Secret` and `Match` fields** before anything leaves the core, since `--redact=100` still leaves the masked Match text and any <100 value leaves secret fragments.
- https://api.github.com/repos/gitleaks/gitleaks/license → `spdx_id: MIT` (Gitleaks license is MIT).

**Recommendation**

- Pin binary: **gitleaks v8.30.1** (release published 2026-03-21; Windows asset `gitleaks_8.30.1_windows_x64.zip` — matches env.md's missing-binary gap; download and vendor the checksummed binary).
- Command: `gitleaks dir <path> --report-format json --report-path <tmp> --redact --exit-code 1` (plus `--baseline-path` when a baseline exists). Treat exit 1 as success-with-findings; exit 0 as success-clean; any other exit or stderr-only failure as not-checked (fail closed).
- Post-process JSON in the core: keep `File, StartLine, EndLine, RuleID, Description, Entropy, Fingerprint, SymlinkFile` (SymlinkFile must be checked against the root jail); **delete `Secret`, `Match`, `Author`, `Email`, `Message`, `Date`, `Commit`** before normalization. The schema's evidence excerpt must come from our own re-read of the (redacted) source line, never from `Match`.

**BLOCKING?** No.

---

## 3. Kiro custom agents

**Sources**

- https://kiro.dev/docs/custom-agents/creating.md
  > "Custom agents are defined using JSON or Markdown configuration files." Local agents live in `.kiro/agents/`; "the filename becomes the agent name".
- https://kiro.dev/docs/custom-agents/configuration-reference.md — current fields (IDE 1.0 / CLI V3):
  > `name` (optional, derived from filename), `description`, `prompt` (inline or `file://./prompts/*.md`, relative to the config file's directory), `mcpServers` (each: `command`, `args`, `env` with `$`-syntax expansion, `timeout`, `requestTimeout`), `tools`, `excludedTools`, `permissions` (rules: `capability`/`match`/`effect`), `resources` (`file://`, `skill://`, knowledgeBase), `hooks` (CLI V3 inline), `includeMcpJson`, `includePowers`, `model`, `welcomeMessage`. Legacy (2.x) fields: `allowedTools`, `toolAliases`, `toolsSettings`, `keyboardShortcut` — do not use.
  > `prompt` file URI: "file://./prompts/aws-expert.md" example — matches the contract's `file://./prompts/*.md` plan.
- **Can built-in tools be disabled so an agent has only the crew-tools MCP? YES.**
  - https://kiro.dev/docs/tools.md: "The default agent has access to all built-in tools — custom agents can restrict this." And: "Use the `tools` field of a custom agent to control which category tags and direct tool selectors are available."
  - The `tools` field takes selectors; `@server_name` "include all tools from a specific MCP server". Special values: `@builtin` (all built-ins), `@mcp` (all MCP), `*` (everything).
  - Therefore: `"tools": ["@crew-tools"]` (server-registered name) gives the agent exactly the six MCP tools and no built-in `read`/`write`/`shell`/`web`/subagent tools. Belt-and-braces: also `"excludedTools": ["@builtin"]` and permissions deny rules (`{ "capability": "shell", "effect": "deny" }`, `{ "capability": "fs_write", "effect": "deny" }`, `{ "capability": "subagent", "effect": "deny" }`) — deny wins over any allow in any scope.
  - Caveat documented in configuration-reference.md: "Kiro also checks each of its tool calls against the parent session's policy, and the stricter result wins" — the agent's allow rules cannot grant more than the parent session allows, which is what we want.
  - Also set `"includeMcpJson": false` so no workspace/global mcp.json servers leak into the agent, and define the crew-tools stdio server directly in the agent's `mcpServers` with `env` using `$VAR` syntax ("Values support $ syntax and expand at runtime, keeping secrets out of the config file"). The contract's plan of registering in `.kiro/settings/mcp.json` only works if `includeMcpJson` is true; defining `mcpServers` in the agent file is the tighter, per-agent option. **Recommendation: keep both (agent-inline definition is authoritative; `${VAR}` env syntax works in either place).**
  - Note for B5 (env-read test): with `tools: ["@crew-tools"]` the agent has no `read_file` tool; Kiro's editor-native read capability is a built-in tool and is off the list. Test this by asking the agent to read a file and asserting it cannot.
- **Hooks in agent files are CLI-only — confirmed.**
  - configuration-reference.md: "The `hooks` field adds profile-scoped inline Hooks in CLI V3. ... For automation that should work independently of a particular agent profile or across IDE and CLI, use a standalone `.kiro/hooks/*.json` file instead."
  - https://kiro.dev/docs/hooks.md capability table shows standalone hooks run on IDE, CLI, and Web.
  - We are IDE-first: **ship the three agents with no `hooks` field at all.** If a hook is ever needed, it goes in standalone `.kiro/hooks/*.json`, never in the agent JSON.

**Exact JSON for `.kiro/agents/super-bot.json` (same shape for security/api):**

```json
{
  "name": "super-bot",
  "description": "Orchestrates the read-only security crew and writes the honest report",
  "prompt": "file://./prompts/super-bot.md",
  "tools": ["@crew-tools"],
  "excludedTools": ["@builtin"],
  "includeMcpJson": false,
  "includePowers": false,
  "mcpServers": {
    "crew-tools": {
      "command": "node",
      "args": ["packages/mcp-server/dist/index.js"],
      "env": { "CREW_ROOT": "$CREW_ROOT" },
      "timeout": 60000,
      "requestTimeout": 130000
    }
  },
  "permissions": {
    "rules": [
      { "capability": "fs_write", "effect": "deny" },
      { "capability": "shell", "effect": "deny" },
      { "capability": "subagent", "effect": "deny" }
    ]
  },
  "model": "claude-sonnet-4.6"
}
```

**BLOCKING?** No. Built-in tools CAN be disabled; nothing blocks B5.

---

## 4. Opengrep vs Semgrep

**Sources**

- https://github.com/opengrep/opengrep (README):
  > "Compatible with Semgrep rules"
  > "Opengrep is a fork of Semgrep v1.100.0, created by Semgrep Inc. Opengrep is not affiliated with or endorsed by Semgrep Inc."
  > "Self-contained, Cosign-signed binaries for Linux, macOS, and Windows"; "Output formats: SARIF, JSON, and more"
  > License link: "License (LGPL-2.1)" → https://github.com/opengrep/opengrep/blob/main/LICENSE
- https://github.com/opengrep/skills .../SKILL.md:
  > "It uses the same rule syntax and CLI interface, making existing Semgrep rules and knowledge transferable." CLI: `opengrep scan --config <rule file>`, `opengrep scan -e '<pattern>' -l <lang> .`
- https://github.com/opengrep/opengrep/blob/main/CHANGELOG.md (fork cleanup):
  > "Remove semgrep-specific functionality including the `--metrics` parameter by @dimitris-m in #329 and #336"
  > "Remove opentelemetry and curl dependencies by @dimitris-m in #317"
  > "Remove metrics and settings related code on the Python CLI by @dimitris-m in #342"
- https://docs.semgrep.dev (llms.txt index):
  > "Scan with registry rules, no account needed: `semgrep scan --config auto` (or `--config p/<ruleset>`). This fetches rules from the registry and sends your project URL and anonymous metrics. For a fully offline scan, use `semgrep scan --config path/to/rule.yaml --metrics off`."

**Recommendation**

- **Pick Opengrep.** Rationale: our rules only, local, no telemetry, Windows binary required. Opengrep is a fork of Semgrep v1.100.0 with the same rule syntax and CLI; it has removed the metrics parameter, the metrics/settings code, and the opentelemetry/curl network dependencies outright — stronger than Semgrep's `--metrics off` opt-out, and it cannot fetch a registry at all. Windows x86 binary ships signed. LGPL-2.1 (fine for a distributed, unmodified-binary invocation via `execFile`; we do not link it into our code).
- **Never use `--config auto` or any `p/<ruleset>` registry value** (that is the mode that sends project URL and metrics, and it is also against the contract: OUR rules only). Invocation is always: `opengrep scan --config <local .yaml in rules/> --json --timeout <s> <path>`.
- Pin: **Opengrep v2.0.0** (published 2026-11-13, 22 days ago — newest release older than 14 days; v2.1.0 was published 2026-11-25, only 10 days ago, so it fails the 14-day rule). Revisit at the next build step.
- Command is `opengrep scan` (the fork kept the Semgrep CLI verb), JSON output for normalization.

**BLOCKING?** No.

---

## 5. Steering inclusion-mode syntax in .kiro/steering

**Source:** https://kiro.dev/docs/steering.md

- Workspace steering files live in `.kiro/steering/` (project root) as markdown files; front matter is YAML "at the very beginning of the file, enclosed by triple dashes (`---`)... no blank lines or content before it."
- Four inclusion modes, all via `inclusion:` key:
  - `inclusion: always` (default) — loaded into every interaction. Best for "workspace-wide standards, technology preferences, security policies".
  - `inclusion: fileMatch` with `fileMatchPattern: "components/**/*.tsx"` (string or array, e.g. `["**/*.ts", "**/*.tsx", "**/tsconfig.*.json"]`).
  - `inclusion: manual` — pulled in on demand via `#steering-file-name` in chat; also appears as a slash command.
  - `inclusion: auto` — requires `name` and `description` fields; "Kiro uses the description to decide when the steering file is relevant."
- Compatibility note (same page): "Kiro CLI V3 supports all four inclusion modes: `always`, `fileMatch`, `manual`, and `auto`. In V1/V2, files marked `always` load automatically. Files marked `fileMatch` or `manual` are excluded from automatic loading" — IDE supports all four (table row "Inclusion modes | ✓ | V3: full; V1/V2: partial | ✓ | ✓").

**Recommendation for the crew's steering files:**

```markdown
---
inclusion: always
---
```

for core rules (honest wording, untrusted-data rule, fail-closed), and `inclusion: fileMatch` with `fileMatchPattern: ["**/*.ts", "**/*.js"]` for any Express/Next-specific rule guidance. Note also `resources: ["file://.kiro/steering/**/*.md"]` (agent `resources` field) is the way an agent gets steering loaded explicitly — but see item 3: our agents get the untrusted-data and honest-wording rules embedded in their prompt files per the contract, so steering is a secondary channel.

**BLOCKING?** No.

---

## Summary table

| Item | Verdict | Pin / answer |
|---|---|---|
| MCP TS SDK | v2 stable line | `@modelcontextprotocol/server@2.4.0` + `zod@4.6.7` |
| Gitleaks | MIT, `dir`, `--redact`, strip Secret/Match/Author/Email | binary v8.30.1 |
| Kiro agents | built-in tools CAN be disabled (`tools: ["@crew-tools"]`); agent-file hooks are CLI V3 only | not BLOCKING |
| Opengrep vs Semgrep | Opengrep (LGPL-2.1, metrics/telemetry code removed, Windows binaries) | Opengrep v2.0.0 |
| Steering inclusion | `inclusion: always\|fileMatch\|manual\|auto` YAML front matter | not BLOCKING |

Nothing in this verification blocks B1. All five recommendations satisfy the >14-day publication rule and the no-telemetry constraint.
