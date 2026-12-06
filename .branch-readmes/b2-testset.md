# feature/b2-testset

**Build step:** B2 — Known-hole test set

## What this branch built

A synthetic test set of known security holes used to verify that scanners catch real issues.

- Added known-hole fixture files with synthetic fake secrets (never real credentials)
- Added an answer key mapping each fixture to the finding the scanner must produce
- Fixtures cover: exposed API keys, hardcoded passwords, missing auth, missing rate limits

## Done condition

Running the test set against the scanner layer produces matches for every entry in the answer key.

## Merged into

`main`
