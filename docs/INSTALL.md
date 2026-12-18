# Beemo Crew — Install Guide

## Prerequisites

- **Node.js 20+** — check with `node --version`
- **Any MCP client** — Claude Code CLI, Codex CLI, Gemini CLI, Kiro, Cursor, or another tool with MCP support. The MCP server is the single integration point; the `.kiro/agents/` definitions are the Kiro-specific wrapper

---

## Steps

### 1. Clone the repo

```bash
git clone https://github.com/Shibo326/Beemo-AI-chrome-base-id.git
cd Beemo-AI-chrome-base-id
```

### 2. Install dependencies

```bash
npm install
```

This installs all workspace packages (`packages/schemas`, `packages/core`, `packages/mcp-server`, `packages/router`) from the root.

### 3. Download scanner binaries

```bash
npm run fetch-tools
```

This downloads and extracts:

- `tools/bin/gitleaks.exe` — Gitleaks v8.30.1 (Windows x64, MIT)
- `tools/bin/opengrep/opengrep.exe` — Opengrep v2.0.0 (Windows x64, LGPL-2.1)

The binaries are listed in `.gitignore` and are never committed to the repo. Run this once after cloning, and again after a fresh checkout.

### 4. Configure the environment

```bash
cp .env.example .env
```

The `.env` file is not committed. In Phase 1 no API keys are needed. Phase 2 will add provider keys here (OpenAI, Anthropic, Google, Groq, Mistral) — the `.env.example` will document each one when that step ships.

### 5. Register the MCP server in your agent tool

Add the `crew-tools` server to your client's MCP config. Kiro example (`.kiro/settings/mcp.json`); other clients use the same command, args, and env in their own config format:

```json
{
  "mcpServers": {
    "crew-tools": {
      "command": "node",
      "args": ["packages/mcp-server/dist/index.js"],
      "env": {
        "CREW_ROOT": "${workspaceFolder}",
        "GITLEAKS_BIN": "${workspaceFolder}/tools/bin/gitleaks.exe",
        "OPENGREP_BIN": "${workspaceFolder}/tools/bin/opengrep/opengrep.exe"
      }
    }
  }
}
```

### 6. Start your agent (Kiro: activate `@super-bot`)

In any other MCP client, skip to step 7 and ask the agent to use the `crew-tools` tools. In Kiro, open the agent panel and select `super-bot` (or any of the three crew agents: `super-bot`, `security`, `api`). The agents are defined in `.kiro/agents/`.

### 7. Run your first scan

In your agent's chat (Kiro: `@super-bot`):

```
scan this project
```

The crew will run Gitleaks, Opengrep, and npm audit against your workspace root, then produce a report at `.crew/reports/<run_id>/report.json` and `report.md`.

---

## Building from source

```bash
npm run build
```

This compiles all TypeScript packages in the correct order (schemas → core → mcp-server → scripts).

## Running tests

```bash
npm test
```

154 tests covering schemas, scanner wrappers, the safety layer, the MCP server, and integration scans against the testset apps.

---

## Troubleshooting

**Scanner binary not found** — Run `npm run fetch-tools` again. Check that `tools/bin/gitleaks.exe` and `tools/bin/opengrep/opengrep.exe` both exist.

**npm audit errors in testset** — Expected. The testset apps (`testset/app-04-vuln-dependency`) intentionally contain a dependency with a known advisory (lodash 4.17.15, CVE-2020-8203). This is a synthetic test fixture, not a real dependency of Beemo Crew.

**MCP server not connecting** — Confirm the `args` path resolves correctly from your workspace folder. Run `npm run build` to ensure `packages/mcp-server/dist/index.js` exists.
