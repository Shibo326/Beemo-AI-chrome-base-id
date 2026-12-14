# feature/c0-schemas

**Build step:** C0 — Shared report schemas

## What this branch built

Shared TypeScript schemas and Zod validators for every data type that flows through Beemo Crew.

- `Finding` schema: file, line, tool, rule, severity, excerpt, reproduction steps
- `Report` schema: summary, findings array, checked list, not-checked list, timestamp
- JSON fixture files for each schema used in validation tests
- Validation tests confirming fixtures pass the schemas

## Done condition

All schema fixtures validate clean. Report and Finding types are exported from `packages/core` and used consistently across the codebase.

## Merged into

`main`
