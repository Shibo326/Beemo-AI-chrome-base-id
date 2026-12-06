# feature/r1-classifier

**Build step:** R1 — LLM router classifier (Phase 2)

## What this branch built

The classifier component of the Phase 2 LLM router. Routes incoming prompts to the best LLM provider based on task type.

- `packages/router/src/classifier.ts` — classifies prompts into task categories (security scan, code review, explanation, etc.)
- `packages/router/src/types.ts` — shared types for the router (TaskType, ProviderName, RouterRequest/Response)
- Classifier test suite in `packages/router/test/classifier.test.ts`
- Phase 2 LLM router spec added to `docs/`
- `.env.example` with provider API key placeholders (never real values)
- Phase 2 kickoff decisions recorded: budget=auto, publish=yes, mock-first approach

## Done condition

Classifier correctly categorizes test prompts. Types are shared across the router package.

## Merged into

`main`
