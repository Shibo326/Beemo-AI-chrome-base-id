# feature/b9-metrics

**Build step:** B9 — Report validation + testset metrics

## What this branch built

Scripts to validate report output and measure scanner coverage against the known-hole test set.

- `validate-reports` script: checks that every generated report conforms to the shared schema
- `run-testset` script: runs all known-hole fixtures through the full pipeline and scores results
- Metrics output: counts true positives, false negatives, and `not_checked` entries
- Added to `package.json` scripts for easy CI integration

## Done condition

Both scripts run clean. Test set score and report validation results are printed to stdout.

## Merged into

`main`
