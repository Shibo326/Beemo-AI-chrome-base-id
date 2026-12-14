---
inclusion: fileMatch
fileMatchPattern: ["packages/**/*.ts", "packages/**/*.js", "rules/**/*.yaml", "testset/**/*.js", "scripts/**/*.ts"]
---

# Backend Context

You are working in Beemo Crew backend territory. The active agents for this context are:

- **@backend-builder** — implement features, write tests, wire scanners. Works only from specs in docs/specs/.
- **@spec-writer** — write a step spec before building anything non-trivial.
- **@verifier** — run the full check suite (npm test, tsc, known-hole test set, redaction test, injection test).
- **@security-reviewer** — review safety layer, redaction, root jail, injection resistance.

Ownership reminder: packages/schemas, packages/core, packages/mcp-server, rules/, testset/, scripts/ are backend territory. Never touch apps/web from here.

Key constraints active here: TypeScript strict, ESM only, no `any`, Zod `.strict()` at every boundary, `execFile` only (never shell string), logs to stderr only, 120s timeout per tool, skip node_modules/.git, files >1 MB.
