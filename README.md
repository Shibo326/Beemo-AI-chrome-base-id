# Beemo Crew

Beemo Crew is a Kiro plugin backend for a read-only crew of AI sub-agents that checks
AI-built projects for blind spots: exposed secrets, routes with no auth, missing rate
limits, and risky dependencies.

Deterministic scanners run first; the agents only explain and prioritize their output.
Every finding carries evidence: file, line, tool, rule, and a repro command. Reports are
written only to the user's disk under `.crew/reports/`. If a check could not run, the
report says "not checked" — unknown never means safe.

This repository contains the backend (packages/, rules/, testset/, scripts/) and the
local report viewer (apps/web). The binding contract for Phase 1 is
[docs/contract-phase1.md](docs/contract-phase1.md), the step order is
[docs/build-playbook.md](docs/build-playbook.md), and the roadmap summary is
[docs/master-plan.md](docs/master-plan.md). The dependency licenses are listed in
[docs/license-table.md](docs/license-table.md).
