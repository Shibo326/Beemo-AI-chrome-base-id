# feature/b3-scanners

**Build step:** B3 — Scanner layer

## What this branch built

The core scanner layer that wraps deterministic tools (Gitleaks, Semgrep/Opengrep) and feeds findings into the report pipeline.

- Scanner runner in `packages/core/src/`
- Path jail: scanners can only read inside the project root (no escaping to system paths)
- Redaction layer: strips secret values from findings before they reach any output
- Normalizer: maps raw tool output to Beemo's shared `Finding` schema
- Partial work checkpointed (scanner stubs, path-jail, normalizer)

## Done condition

Scanner layer runs against a target directory, respects path jail, redacts secret values, and emits normalized findings.

## Merged into

`main`
