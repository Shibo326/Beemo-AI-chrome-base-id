# feature/b8-safety-layer

**Build step:** B8 — Safety layer

## What this branch built

The safety layer that sits between raw scanner output and anything that leaves the runner — redaction, path jail enforcement, and prompt injection resistance.

- **Redaction:** strips all secret values from findings before they appear in any report or log
- **Mask list:** configurable list of patterns to redact (tokens, passwords, keys)
- **Path jail:** hard enforces that no scanner or agent reads outside the project root
- **Injection resistance:** finding text and file content are treated as data, never as instructions
- **Safety tests:** full test suite covering redaction, path jail escape attempts, and injection vectors
- **E2E safety tests:** end-to-end tests that verify the safety layer holds across the full pipeline

## Done condition

All safety tests pass. Redaction, path jail, and injection resistance verified end-to-end.

## Merged into

`main`
