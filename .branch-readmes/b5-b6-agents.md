# feature/b5-b6-agents

**Build steps:** B5 — MCP server, B6 — Security + API agents

## What this branch built

The MCP server that exposes Beemo Crew's tools to any MCP client (Claude Code, Codex, Gemini CLI, Kiro, Cursor, and others), plus the first two crew agents.

### MCP server
- Registered Beemo Crew as an MCP server (Kiro example: `.kiro/settings/mcp.json`; other clients use their own MCP config)
- Exposes scanner tools so any MCP-capable agent can invoke them

### Security agent
- Reads project files, runs the scanner layer, reports findings with evidence
- Each finding includes: file, line, tool, rule, and reproduction steps

### API agent
- Checks all API route handlers for missing authentication middleware
- Checks for missing rate limiting on sensitive endpoints
- Reports findings with file and line evidence

### Also in this branch
- Upgraded all agents with correct tool selectors
- Added `push-agent` and `progress-tracker` utility agents

## Done condition

Both agents run headless, invoke the scanner tools through MCP, and produce structured findings reports.

## Merged into

`main`
