---
inclusion: fileMatch
fileMatchPattern: [".kiro/agents/**/*.json", ".kiro/agents/**/*.md", ".kiro/steering/**/*.md", ".kiro/settings/**/*.json"]
---

# Agent & Steering Context

You are editing Kiro agent definitions or steering files. Keep these rules:

- Agent JSON valid fields (Kiro IDE): `name`, `description`, `tools`, `excludedTools`, `permissions`, `resources`, `prompt`, `mcpServers`, `includeMcpJson`, `includePowers`, `model`, `welcomeMessage`, `autoActivationSettings`.
- `tools` takes named selectors: `"read_file"`, `"write_file"`, `"execute_command"`, `"list_directory"`, `"search_files"`, `"*"` (all), `"@builtin"`, `"@crew-tools"` (MCP server name).
- To disable ALL built-in tools: `"tools": ["@crew-tools"], "excludedTools": ["@builtin"]`.
- `hooks` field is CLI V3 only — never add it for IDE-first agents.
- `includeMcpJson: false` prevents workspace MCP servers leaking into the agent.
- Steering `inclusion` modes: `always` | `fileMatch` (needs `fileMatchPattern`) | `manual` | `auto` (needs `name` + `description`).
- The three product agents (super-bot, security, api) in .kiro/agents/ are Phase 1 crew agents. The dev agents (backend-builder, frontend-builder, etc.) are build-time helpers. Keep them separate.
