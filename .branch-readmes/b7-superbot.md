# feature/b7-superbot

**Build step:** B7 — Super-bot + report writer

## What this branch built

The master router agent and the report writer that assembles final crew output.

### Super-bot
- Classifies every incoming prompt by task type
- Routes to the correct sub-agent (security, api, or future agents)
- Orchestrates parallel sub-agent runs and aggregates their results

### Report writer
- Takes findings from all sub-agents and writes a structured Markdown report
- Report includes: summary, per-agent findings, what was checked, what was not checked
- Honest wording enforced: never writes "secure", "safe", or "passed"

### Also in this branch
- Added `autoActivationSettings` to all agents
- Added context-aware steering files so each agent knows its scope

## Done condition

Super-bot correctly routes a prompt, sub-agents run, and report writer produces a valid structured report.

## Merged into

`main`
