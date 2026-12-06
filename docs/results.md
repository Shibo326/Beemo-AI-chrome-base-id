# Beemo Crew — Testset Results

Run date: 2026-12-06

## Results

| App | TP | FP | FN | Duration (ms) |
|-----|----|----|----|--------------|
| app-01-secrets | 1 | 1 | 2 | 14298 |
| app-02-no-auth | 1 | 2 | 0 | 2827 |
| app-03-no-rate-limit | 1 | 1 | 0 | 4086 |
| app-04-vuln-dependency | 0 | 0 | 1 | 3245 |
| app-05-clean | 0 | 0 | 0 | 3271 |

## What was checked

- gitleaks v8.30.1
- opengrep v2.0.0
- npm-audit vunknown

## What was not checked

- **npm-audit**: npm audit failed to run: spawn npm ENOENT

---
*TP = true positive, FP = false positive, FN = false negative.*
*Counts are for the full-crew configuration (all three scanners combined).*
