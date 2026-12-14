# feature/b11-handoff

**Build step:** B11 — Frontend handoff

## What this branch built

Documentation and notes for handing off the frontend build to a dedicated frontend session.

- Handoff notes in `docs/` covering:
  - What the backend exposes (report schema, MCP tools)
  - What `apps/web` needs to build (report viewer, demo replay, agent roster, install page)
  - Integration points between backend runner output and frontend display
- Marks the boundary between Phase 1 backend work and the frontend build

## Done condition

Frontend session has everything it needs to build `apps/web` without touching backend packages.

## Merged into

`main`
