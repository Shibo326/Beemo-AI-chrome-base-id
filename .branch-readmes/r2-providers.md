# feature/r2-providers

**Build step:** R2 — LLM provider wrappers (Phase 2)

## What this branch built

Provider wrapper modules for each supported LLM in the Phase 2 router. Each wrapper normalizes the provider's SDK into Beemo's shared `RouterRequest`/`RouterResponse` interface.

| Provider | File |
|---|---|
| OpenAI | `packages/router/src/providers/openai.ts` |
| Anthropic | `packages/router/src/providers/anthropic.ts` |
| Google (Gemini) | `packages/router/src/providers/google.ts` |
| Groq | `packages/router/src/providers/groq.ts` |
| Mistral | `packages/router/src/providers/mistral.ts` |

- `packages/router/src/providers/index.ts` — exports all providers
- `packages/router/src/providers/types.ts` — shared provider interface
- Provider tests in `packages/router/test/providers.test.ts`
- `packages/router/src/index.ts` — main router entry point wiring classifier + providers

## Done condition

All five provider wrappers implement the shared interface. Provider tests pass. Router entry point dispatches correctly from classifier output.

## Merged into

`main`
