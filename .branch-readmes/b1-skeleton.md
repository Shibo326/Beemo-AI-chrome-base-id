# feature/b1-skeleton

**Build step:** B1 — Monorepo skeleton

## What this branch built

The initial project structure for Beemo Crew as a monorepo.

- Initialized `packages/core` and `apps/web` workspace layout
- Added `package.json` with workspaces config
- Set up TypeScript configs (`tsconfig.json`) across packages
- Added `.gitignore` for node_modules, dist, .env files
- Recorded B1 build decisions in `docs/decisions.md`

## Done condition

Repo has a valid monorepo skeleton that builds clean with `npm install`.

## Merged into

`main`
