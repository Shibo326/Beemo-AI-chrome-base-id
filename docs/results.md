# Beemo Crew — Testset Results

Run date: 2026-12-06  
Tools: gitleaks v8.30.1, Opengrep v2.0.0  
Token counts: not measured (headless runs — no AI agent involved)  
Vendored tools required: run `node scripts/fetch-tools.ts` first.

## Per-app results

| App | Config | TP | FP | FN | Time (ms) |
|-----|--------|----|----|----|-----------| 
| app-01-secrets | gitleaks-alone | 0 | 0 | 2 | 1299 |
| app-01-secrets | rules-alone | 1 | 1 | 0 | 1541 |
| app-01-secrets | full-crew | 1 | 1 | 2 | 2483 |
| app-02-no-auth | gitleaks-alone | 0 | 0 | 0 | 750 |
| app-02-no-auth | rules-alone | 1 | 2 | 0 | 1490 |
| app-02-no-auth | full-crew | 1 | 2 | 0 | 3559 |
| app-03-no-rate-limit | gitleaks-alone | 0 | 0 | 0 | 923 |
| app-03-no-rate-limit | rules-alone | 1 | 1 | 0 | 1608 |
| app-03-no-rate-limit | full-crew | 1 | 1 | 0 | 2471 |
| app-04-vuln-dependency | gitleaks-alone | 0 | 0 | 0 | 842 |
| app-04-vuln-dependency | rules-alone | 0 | 0 | 0 | 1523 |
| app-04-vuln-dependency | full-crew | 0 | 0 | 1 | 2235 |
| app-05-clean | gitleaks-alone | 0 | 0 | 0 | 1015 |
| app-05-clean | rules-alone | 0 | 0 | 0 | 2491 |
| app-05-clean | full-crew | 0 | 0 | 0 | 2817 |

## Totals

| Config | TP | FP | FN | Total time (ms) |
|--------|----|----|----|-----------------| 
| gitleaks-alone | 0 | 0 | 2 | 4829 |
| rules-alone | 3 | 4 | 0 | 8653 |
| full-crew | 3 | 4 | 3 | 13565 |

## Notes

- **gitleaks-alone**: runs Gitleaks dir scan with default rules. Synthetic FAKE-PLANTED-TEST-KEY format and AKIAIOSFODNN7EXAMPLE (on gitleaks built-in allowlist) are not detected by default rules.
- **rules-alone**: runs our three Opengrep rules (no-auth-route-handler, no-rate-limit-sensitive-endpoint, hardcoded-credentials-in-config). Covers auth, rate_limit, and config categories.
- **full-crew**: all three scanners combined. npm-audit on app-04 detects the lodash GHSA-29mw-wpgm-hmrw advisory.
- app-05-clean is the control: zero planted holes, any finding there is a false positive.
- B10 (scanning 3 real team projects): PENDING-HUMAN — user must supply and approve target projects before any scan outside this repo.

## What was checked

- Secrets: Gitleaks v8.30.1 dir scan
- Code rules: Opengrep v2.0.0 with our YAML rules (no-auth-route, no-rate-limit, hardcoded-credentials)
- Dependencies: npm audit (requires package-lock.json in target dir)

## What was not checked

- Custom gitleaks rules for the synthetic FAKE-PLANTED-TEST-KEY format (not checked — would require a custom .gitleaks.toml)
- Next.js-specific auth/rate-limit patterns (not checked — rules cover Express only in Phase 1)
- AI token usage (not measured in headless mode)
