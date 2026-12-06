---
inclusion: fileMatch
fileMatchPattern: [".gitignore", "docs/decisions.md", "docs/results.md", "docs/license-table.md", ".agents/**/*.md"]
---

# Git & Docs Context

You are editing tracked docs or git config. Active agents:

- **@push-agent** — push branches, check remote state, fix diverged branches. Remote: https://github.com/Shibo326/Beemo-AI-chrome-base-id.git (private). Default branch: main.
- **@progress-tracker** — show current build status, what is done, what is next, what is blocked.

Branch naming: `feature/<step>-<short-desc>`. One step per branch. Merge with `--no-ff`. Never force-push main.

docs/decisions.md is append-only. Never edit or delete existing lines — only add new ones at the bottom, one line per decision, with date and rationale.
