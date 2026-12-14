# feature/b4-rules

**Build step:** B4 — Custom scanner rules

## What this branch built

Custom Semgrep/Opengrep rules specific to Beemo Crew's security checklist — covering gaps not addressed by default rule sets.

- Auth rules: detects routes missing authentication middleware
- Rate limit rules: detects endpoints with no rate-limiting applied
- Credential rules: detects hardcoded secrets and tokens beyond Gitleaks' default patterns

## Done condition

Custom rules load correctly in the scanner layer and produce findings on the known-hole test fixtures.

## Merged into

`main`
