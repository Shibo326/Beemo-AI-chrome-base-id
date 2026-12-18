# Graph Report - agent-agnostic-pivot  (2026-12-18)

## Corpus Check
- 237 files · ~123,280 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .toml 2, .example 1)

## Summary
- 1274 nodes · 2071 edges · 91 communities (82 shown, 9 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 58 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d9be7960`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- API Crew Agent
- DemoReplay.tsx
- Provider
- ref_node_path
- tools.ts
- scorer.ts
- Phase 1 Backend Build Report
- App.tsx
- ref_express
- web/package.json
- schemas/src/index.ts
- ReportViewer.tsx
- package.json
- opengrep.ts
- run-testset.ts
- compilerOptions
- gitleaks.ts
- router/package.json
- mcp-server/package.json
- report.test.ts
- rules
- rules
- steps
- core/package.json
- contract-phase1.md — Phase 1 Shared Contract
- ref_vitest
- schemas/package.json
- fetch-tools.ts
- INSTALL.md — Beemo Crew Install Guide
- decisions.md — Append-Only Decision Log
- app-04-vuln-dependency/package.json
- build-playbook.md — Build Playbook
- setup-keys.ts
- compilerOptions
- app-01-secrets/package.json
- app-02-no-auth/package.json
- app-03-no-rate-limit/package.json
- app-05-clean/package.json
- compilerOptions
- generate-large-fixture.mjs
- compilerOptions
- validate-reports.ts
- Beemo Brand Mark SVG
- phase2-llm-router.md — Phase 2 LLM Router Spec
- compilerOptions
- phase2-full-plan.md — Phase 2 Full Plan
- installer/src/index.ts
- McpClient
- compilerOptions
- style-guide.md — Beemo Frontend Style Guide
- compilerOptions
- tsconfig.base.json
- R1 Phase 2 LLM Router Classifier
- Kiro IDE Agent JSON Schema
- BEEMO Crew Phase 1 Implementation Plan
- Beemo Crew JS/TS Pattern Notes
- Backend Build Environment Report
- quota.ts
- MotionStage3D.tsx
- beemo.ts
- npm-audit.ts
- crew-types.ts
- Context Keeper Agent Prompt
- compilerOptions
- scorer.test.ts
- .claude/agents/api.md
- .claude/agents/security.md
- claude/.claude/agents/api.md
- claude/.claude/agents/security.md
- crew-tools
- crew-tools
- Beemo Crew
- Beemo Crew
- Authorization Agent Prompt
- Config Guard Agent Prompt
- Crew Router Agent Prompt (Phase 2A — R5)
- Database Guard Agent Prompt
- Deploy Readiness Agent Prompt
- Dependency & Supply-Chain Agent Prompt
- Frontend & Accessibility Agent Prompt
- Loop Head Agent Prompt
- Prompt Refiner Agent Prompt
- Remediation Advisor Agent Prompt
- Scale & Resilience Agent Prompt
- Test Auditor Agent Prompt
- Finding Triage Agent Prompt
- Beemo Crew
- Beemo Crew

## God Nodes (most connected - your core abstractions)
1. `Provider` - 20 edges
2. `compilerOptions` - 19 edges
3. `runOpengrep()` - 16 edges
4. `handleRunAll()` - 16 edges
5. `Finding` - 16 edges
6. `buildReport()` - 15 edges
7. `ProviderModel` - 15 edges
8. `Report` - 15 edges
9. `decisions.md — Append-Only Decision Log` - 15 edges
10. `newRunId()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)` --references--> `Redactor`  [INFERRED]
  .kiro/agents/prompts/config-guard.md → packages/core/src/redactor.ts
- `Ground-truth Beemo QA benchmarks` --references--> `Redactor`  [INFERRED]
  .kiro/agents/prompts/test-auditor.md → packages/core/src/redactor.ts
- `Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)` --references--> `classifyPrompt()`  [INFERRED]
  .kiro/agents/prompts/crew-router.md → packages/router/src/classifier.ts
- `Ground-truth Beemo Frontend Rules (`docs/style-guide.md`, `docs/decisions.md`, `docs/handoff-frontend.md`)` --references--> `Report`  [INFERRED]
  .kiro/agents/prompts/frontend-a11y.md → packages/schemas/src/index.ts
- `Rules` --references--> `buildMaskList()`  [INFERRED]
  .kiro/agents/prompts/config-guard.md → packages/core/src/safety/mask-list.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Phase 1 Deterministic Scanners** — readme_gitleaks_scanner, readme_opengrep_scanner, readme_npm_audit_scanner [EXTRACTED 1.00]
- **Phase 1 Three-Agent Crew** — _kiro_agents_prompts_super_bot_super_bot_agent, _kiro_agents_prompts_security_security_agent, _kiro_agents_prompts_api_api_agent [EXTRACTED 1.00]
- **Beemo Frontend Design System** — docs_style_guide_color_contrast, docs_style_guide_typography_spacing, docs_style_guide_crew_visuals, docs_style_guide_a11y_antislop [EXTRACTED 1.00]
- **Phase 1 Crew Execution & Safety Architecture** — docs_contract_phase1_phase1_flow, docs_contract_phase1_crew_agents, docs_contract_phase1_mcp_server, docs_contract_phase1_safety_layer, docs_contract_phase1_report_schema [EXTRACTED 1.00]
- **Phase 2 LLM Router Pipeline** — docs_specs_phase2_llm_router_packages_router, docs_specs_phase2_llm_router_task_classifier, docs_specs_phase2_llm_router_model_scoring, docs_specs_phase2_llm_router_quota_estimation, docs_specs_phase2_llm_router_providers, docs_specs_phase2_llm_router_router_mcp_tools, docs_specs_phase2_llm_router_crew_router_agent [EXTRACTED 1.00]
- **Phase 1 Backend Build Pipeline** — _branch_readmes_b1_skeleton_b1_skeleton, _branch_readmes_c0_schemas_c0_shared_schemas, _branch_readmes_b2_testset_b2_testset, _branch_readmes_b3_scanners_b3_scanner_layer, _branch_readmes_b4_rules_b4_custom_rules, _branch_readmes_b5_b6_agents_b5_b6_mcp_and_agents, _branch_readmes_b7_superbot_b7_superbot_and_report_writer, _branch_readmes_b8_safety_layer_b8_safety_layer, _branch_readmes_b9_metrics_b9_metrics_and_validation, _branch_readmes_b11_handoff_b11_frontend_handoff [EXTRACTED 1.00]
- **Phase 2 LLM Router Architecture** — _agents_backend_build_report_phase_2_llm_router_spec, _branch_readmes_r1_classifier_r1_llm_router_classifier, _branch_readmes_r2_providers_r2_llm_provider_wrappers [EXTRACTED 1.00]
- **Three colored network nodes converging on the Beemo code console** — apps_web_public_beemo_mark_teal_node, apps_web_public_beemo_mark_blue_node, apps_web_public_beemo_mark_violet_node, apps_web_public_beemo_mark_console_screen, apps_web_public_beemo_mark_code_brackets [INFERRED 0.85]
- **Beemo Crew Core Safety Principles** — _kiro_steering_crew_core_core_rules, _kiro_steering_crew_core_read_only_principle, _kiro_steering_crew_core_synthetic_secrets_rule, _kiro_agents_prompts_api_honest_wording_rule, _kiro_agents_prompts_api_fail_closed_rule, _kiro_agents_prompts_api_untrusted_data_rule [INFERRED 0.95]
- **Beemo Crew Defense-in-Depth Safety Architecture** — _branch_readmes_b8_safety_layer_redaction_and_mask_list, _branch_readmes_b8_safety_layer_path_jail_enforcement, _branch_readmes_b8_safety_layer_prompt_injection_resistance, _agents_tasks_backend_build_plan_execfile_only_constraint, _agents_tasks_backend_build_plan_fail_closed_not_checked, _agents_tasks_backend_build_plan_honest_wording_invariant, _agents_tasks_backend_build_verify_kiro_agent_tool_restriction [INFERRED 0.95]
- **Phase 1 Honest & Fail-Closed Reporting Contract** — docs_contract_phase1_core_principles, docs_handoff_frontend_report_files_layout, docs_handoff_frontend_forbidden_wording, docs_handoff_frontend_b11_integration [INFERRED 0.95]

## Communities (91 total, 9 thin omitted)

### Community 0 - "API Crew Agent"
Cohesion: 0.05
Nodes (32): API Crew Agent, crew-tools MCP Server, Finding Citation Format, scan_code_rules (api ruleset), scan_code_rules (security ruleset), scan_secrets (Gitleaks), Security Crew Agent, Four-Part Merged Report (+24 more)

### Community 1 - "DemoReplay.tsx"
Cohesion: 0.07
Nodes (34): AgentAvatar(), ActivityEntry, ActivityFilter, ActivityKind, ActivityMenu(), agentRows, CrewCanvas(), DemoEvent (+26 more)

### Community 2 - "Provider"
Cohesion: 0.10
Nodes (19): AnthropicProvider, MODELS, GoogleProvider, MODELS, GroqProvider, MODELS, ALL_PROVIDERS, MistralProvider (+11 more)

### Community 3 - "ref_node_path"
Cohesion: 0.06
Nodes (30): buildMaskList(), __dir, repoRoot, __dir, repoRoot, __dir, repoRoot, APPS (+22 more)

### Community 4 - "tools.ts"
Cohesion: 0.13
Nodes (34): buildReport(), newRunId(), __dirname, getAllRuleFiles(), getRuleFiles(), RULES_DIR, RulesetName, RULESETS (+26 more)

### Community 5 - "scorer.ts"
Cohesion: 0.19
Nodes (11): classifyPrompt(), scoreType(), SignalEntry, SIGNALS, RouteLLMOptions, Budget, BudgetSchema, ClassificationResult (+3 more)

### Community 6 - "Phase 1 Backend Build Report"
Cohesion: 0.07
Nodes (21): Phase 1 Backend Build Report, Phase 1 Testset Metrics Results, Missing Scanner Binaries on PATH, B11 Frontend Handoff, B1 Monorepo Skeleton, Testset Answer Key, B2 Known-Hole Test Set, B3 Core Scanner Layer (+13 more)

### Community 7 - "App.tsx"
Cohesion: 0.10
Nodes (34): App(), BrandMark(), CrewPage(), CrewRail(), demoCoreIds, DemoPage(), DemoReplay, DocumentGlyph() (+26 more)

### Community 8 - "ref_express"
Cohesion: 0.08
Nodes (19): createApp(), API_KEY, BASE_URL, port, server, createApp(), router, port (+11 more)

### Community 9 - "web/package.json"
Cohesion: 0.06
Nodes (38): dependencies, react@19.3.1, react-dom@19.3.1, devDependencies, @types/react@19.3.0, @types/react-dom@19.3.0, typescript@7.0.2, vite@8.3.8 (+30 more)

### Community 10 - "schemas/src/index.ts"
Cohesion: 0.15
Nodes (20): Hard Frontend & Security Constraints (`docs/style-guide.md`, `docs/decisions.md`), Motion Animator & 3D Frontend Agent Prompt, What you do, Your exact workspace & tool scope, buildSummary(), GitleaksScanResult, NpmAuditScanResult, OpengrepScanResult (+12 more)

### Community 11 - "ReportViewer.tsx"
Cohesion: 0.08
Nodes (37): CATEGORY_LABELS, CategoryFilter, CheckedSection(), DiffFindingRow(), DiffSlot(), containsFiles(), onDragEnter(), onDragLeave() (+29 more)

### Community 12 - "package.json"
Cohesion: 0.07
Nodes (32): allowScripts, esbuild@0.28.2, devDependencies, express@5.1.0, lodash@4.17.15, tsx@4.23.15, @types/node@26.6.6, typescript@7.0.2 (+24 more)

### Community 13 - "opengrep.ts"
Cohesion: 0.19
Nodes (15): Redactor, log(), redactFinding(), run(), RunnerParams, RunnerResult, scanWithGitleaks(), execFile (+7 more)

### Community 14 - "run-testset.ts"
Cohesion: 0.09
Nodes (20): allNotChecked, allToolsRun, AnswerHole, AnswerKey, answerKey, answerKeyPath, app01Result, AppResult (+12 more)

### Community 15 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowImportingTsExtensions, incremental, isolatedModules, jsx, lib, module, moduleDetection (+12 more)

### Community 16 - "gitleaks.ts"
Cohesion: 0.09
Nodes (27): AllowedBinary, AllowedCommand, assertAllowedBinary(), assertGitleaksArgs(), assertNpmArgs(), assertOpengrepArgs(), validateCommand(), findingId() (+19 more)

### Community 17 - "router/package.json"
Cohesion: 0.13
Nodes (18): dependencies, zod@4.6.7, devDependencies, @types/node@26.6.6, typescript@7.0.2, vitest@5.1.1, @types/node, typescript (+10 more)

### Community 18 - "mcp-server/package.json"
Cohesion: 0.13
Nodes (19): dependencies, @beemo/core@*, @beemo/router@*, @beemo/schemas@*, @modelcontextprotocol/server@2.4.0, zod@4.6.7, @beemo/schemas, zod (+11 more)

### Community 19 - "report.test.ts"
Cohesion: 0.23
Nodes (12): capitalize(), renderMarkdown(), log(), readReport(), writeReport(), WriteReportResult, __dir, repoRoot (+4 more)

### Community 20 - "rules"
Cohesion: 0.12
Nodes (15): category, confidence, false_positives, metavariable, regex, pattern, metavariable-regex, pattern-either (+7 more)

### Community 21 - "rules"
Cohesion: 0.12
Nodes (15): category, confidence, false_positives, metavariable, regex, pattern, metavariable-regex, pattern-either (+7 more)

### Community 22 - "steps"
Cohesion: 0.12
Nodes (16): runs-on, steps, jobs, build-and-test, name, on, pull_request, push (+8 more)

### Community 23 - "core/package.json"
Cohesion: 0.15
Nodes (14): dependencies, @beemo/schemas@*, zod@4.6.7, exports, @beemo/schemas, zod, main, name (+6 more)

### Community 24 - "contract-phase1.md — Phase 1 Shared Contract"
Cohesion: 0.21
Nodes (14): Phase 1 Crew Agents (super-bot, security, api), contract-phase1.md — Phase 1 Shared Contract, Phase 1 Contract Fixtures (8 JSON Fixtures), crew-tools Read-Only MCP Server (6 Tools), Phase 1 End-to-End Execution Pipeline, Report Schema v1.0.0 (packages/schemas), Synthetic Vulnerability Testset (testset/), B11 Frontend Integration Verification Checklist (+6 more)

### Community 25 - "ref_vitest"
Cohesion: 0.15
Nodes (11): CORE_VERSION, defaultRedactor, isHighEntropyToken(), redactHighEntropyTokens(), shannonEntropy(), app01, __dir, gitleaksBin (+3 more)

### Community 26 - "schemas/package.json"
Cohesion: 0.17
Nodes (12): dependencies, zod@4.6.7, exports, zod, main, name, private, scripts (+4 more)

### Community 27 - "fetch-tools.ts"
Cohesion: 0.18
Nodes (8): __dirname, download(), request(), execFile, extractExe(), repoRoot, TOOLS, toolsBin

### Community 28 - "INSTALL.md — Beemo Crew Install Guide"
Cohesion: 0.17
Nodes (8): INSTALL.md — Beemo Crew Install Guide, Scanner Binaries Download (npm run fetch-tools), Kiro IDE & Node.js 20+ Prerequisite, Router Budget Modes (auto, free, pro), KEYS.md — Adding Your API Keys, Multi-Account Key Rotation & .crew/quota.json, API Key Setup Wizard (npm run setup-keys), Five LLM Providers (Anthropic, OpenAI, Google, Groq, Mistral)

### Community 29 - "decisions.md — Append-Only Decision Log"
Cohesion: 0.20
Nodes (9): Testset Reproducibility Pins (express@5.1.0, lodash@4.17.15), Custom Opengrep Ruleset (rules/), Beemo Crew Product Name Confirmation, decisions.md — Append-Only Decision Log, Project MIT License Adoption, Backend Monorepo Dependencies (zod, @modelcontextprotocol/server, vitest), license-table.md — Dependency License Table, Frontend Dependencies & 14-Day Pin Overrides (+1 more)

### Community 30 - "app-04-vuln-dependency/package.json"
Cohesion: 0.20
Nodes (11): dependencies, express@5.1.0, lodash@4.17.15, express, lodash, name, private, scripts (+3 more)

### Community 31 - "build-playbook.md — Build Playbook"
Cohesion: 0.18
Nodes (8): build-playbook.md — Build Playbook, Kiro Building Blocks & Hook Target Constraint, Phase 1 Core Steps (Steps 1-10), Phase 2 Release and Learn (Steps 11-14), Phase 3 Website & Outbound Event Bridge (Steps 15-18), Competitor Landscape (Kiro Crew, Attune AI, NXTG-Forge, Semgrep Guardian), master-plan.md — BEEMO Master Product Plan, Phase 2-3 Crew Roster Expansion (Prompt Refiner, Context Keeper, Loop Head)

### Community 32 - "setup-keys.ts"
Cohesion: 0.24
Nodes (8): envPath, examplePath, loadEnv(), main(), prompt(), PROVIDERS, repoRoot, writeEnv()

### Community 33 - "compilerOptions"
Cohesion: 0.18
Nodes (11): compilerOptions, declaration, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noImplicitAny, outDir (+3 more)

### Community 34 - "app-01-secrets/package.json"
Cohesion: 0.22
Nodes (9): dependencies, express@5.1.0, express, name, private, scripts, start, type (+1 more)

### Community 35 - "app-02-no-auth/package.json"
Cohesion: 0.22
Nodes (9): dependencies, express@5.1.0, express, name, private, scripts, start, type (+1 more)

### Community 36 - "app-03-no-rate-limit/package.json"
Cohesion: 0.22
Nodes (9): dependencies, express@5.1.0, express, name, private, scripts, start, type (+1 more)

### Community 37 - "app-05-clean/package.json"
Cohesion: 0.22
Nodes (9): dependencies, express@5.1.0, express, name, private, scripts, start, type (+1 more)

### Community 38 - "compilerOptions"
Cohesion: 0.20
Nodes (9): compilerOptions, composite, outDir, rootDir, tsBuildInfoFile, types, extends, include (+1 more)

### Community 39 - "generate-large-fixture.mjs"
Cohesion: 0.22
Nodes (8): CATEGORIES, CONFIDENCES, counts, findings, out, report, SEVERITIES, TOOLS

### Community 40 - "compilerOptions"
Cohesion: 0.20
Nodes (9): compilerOptions, incremental, outDir, rootDir, skipLibCheck, types, exclude, extends (+1 more)

### Community 41 - "validate-reports.ts"
Cohesion: 0.22
Nodes (6): crewReportsDir, __dirname, fixturesDir, INVALID_FIXTURES, repoRoot, VALID_FIXTURES

### Community 42 - "Beemo Brand Mark SVG"
Cohesion: 0.39
Nodes (8): Multi-Node AI Coding Console Motif, Beemo Brand Mark SVG, Left Blue Node and Connector (#2563EB), White Code Angle Brackets (< >), Navy Rounded Console Screen (#0B1F3A), Mint Hexagon Badge Frame (#E2F4EF / #0B1F3A), Top Teal Node and Connector (#0F9D8A), Right Violet Node and Connector (#7C3AED)

### Community 43 - "phase2-llm-router.md — Phase 2 LLM Router Spec"
Cohesion: 0.36
Nodes (7): Phase 2A — LLM Router Workstream (Steps R1-R6), crew-router Kiro Agent, phase2-llm-router.md — Phase 2 LLM Router Spec, Multi-Factor Model Scoring Formula (scorer.ts), packages/router Package Structure, Router MCP Tools (route_llm, get_quota_status, list_routing_rules), Keyword/Heuristic Task Classifier (classifier.ts)

### Community 44 - "compilerOptions"
Cohesion: 0.20
Nodes (9): compilerOptions, incremental, outDir, rootDir, tsBuildInfoFile, types, extends, include (+1 more)

### Community 45 - "phase2-full-plan.md — Phase 2 Full Plan"
Cohesion: 0.29
Nodes (4): phase2-full-plan.md — Phase 2 Full Plan, Phase 2B — Report UI Upgrade Workstream (Steps U1-U4), Phase 2C — Developer Experience Workstream (Steps D1-D4: CLI, CI, Baseline, npm), Phase 3 Preview — Browser Agent & IDE Bridge

### Community 46 - "installer/src/index.ts"
Cohesion: 0.07
Nodes (38): bin, beemo-crew, dependencies, @beemo/mcp-server@*, smol-toml@1.4.2, files, main, name (+30 more)

### Community 48 - "compilerOptions"
Cohesion: 0.25
Nodes (7): compilerOptions, composite, outDir, rootDir, tsBuildInfoFile, extends, include

### Community 49 - "style-guide.md — Beemo Frontend Style Guide"
Cohesion: 0.33
Nodes (3): Live Report Disk Layout & Mandatory Section Ordering, style-guide.md — Beemo Frontend Style Guide, Local-Only Typography & 4px Spacing System

### Community 50 - "compilerOptions"
Cohesion: 0.33
Nodes (6): compilerOptions, composite, outDir, rootDir, tsBuildInfoFile, types

### Community 52 - "R1 Phase 2 LLM Router Classifier"
Cohesion: 0.67
Nodes (3): Phase 2 LLM Router Spec, R1 Phase 2 LLM Router Classifier, R2 Phase 2 LLM Provider Wrappers

### Community 58 - "quota.ts"
Cohesion: 0.15
Nodes (24): getQuotaPath(), handleGetQuotaStatus(), handleRouteLlm(), getAvailableProviders(), defaultQuotaPath(), getQuotaUsedPct(), loadQuota(), ModelTier (+16 more)

### Community 59 - "MotionStage3D.tsx"
Cohesion: 0.12
Nodes (14): CrewAccent, crewAgents, ACCENT_DARK, ACCENT_LIGHT, buildConsoleGeometry(), buildHiveGeometry(), buildLatticeGeometry(), MotionPreset (+6 more)

### Community 60 - "beemo.ts"
Cohesion: 0.18
Nodes (9): readReportMarkdown(), cmdQuota(), cmdReport(), cmdScan(), die(), __dirname, REPO_ROOT, [subcommand, ...rest] (+1 more)

### Community 61 - "npm-audit.ts"
Cohesion: 0.22
Nodes (10): detectNpmVersion(), execFile, mapSeverity(), NpmAuditV2Output, NpmViaEntry, NpmVulnV2, runNpmAudit(), __dir (+2 more)

### Community 62 - "crew-types.ts"
Cohesion: 0.20
Nodes (10): agentProfiles, AgentRole, AgentState, agentStateLabels, AgentStateMap, CrewAgentId, CrewAgentProfile, CrewCategory (+2 more)

### Community 63 - "Context Keeper Agent Prompt"
Cohesion: 0.16
Nodes (9): Context Keeper Agent Prompt, Ground-truth Beemo invariants to guard, Rules, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded), Prompt Injection Defense Agent Prompt, Rules, What you audit, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded) (+1 more)

### Community 64 - "compilerOptions"
Cohesion: 0.22
Nodes (8): compilerOptions, incremental, outDir, rootDir, tsBuildInfoFile, types, extends, include

### Community 65 - "scorer.test.ts"
Cohesion: 0.25
Nodes (3): QuotaStore, emptyQuota, makeProvider()

### Community 66 - ".claude/agents/api.md"
Cohesion: 0.29
Nodes (6): Evidence and synthetic secrets, Fail-closed rule, Honest-wording rule, Untrusted-data rule, What you do, Your tools

### Community 67 - ".claude/agents/security.md"
Cohesion: 0.29
Nodes (6): Evidence and synthetic secrets, Fail-closed rule, Honest-wording rule, Untrusted-data rule, What you do, Your tools

### Community 68 - "claude/.claude/agents/api.md"
Cohesion: 0.29
Nodes (6): Evidence and synthetic secrets, Fail-closed rule, Honest-wording rule, Untrusted-data rule, What you do, Your tools

### Community 69 - "claude/.claude/agents/security.md"
Cohesion: 0.29
Nodes (6): Evidence and synthetic secrets, Fail-closed rule, Honest-wording rule, Untrusted-data rule, What you do, Your tools

### Community 70 - "crew-tools"
Cohesion: 0.33
Nodes (5): CREW_ROOT, GITLEAKS_BIN, OPENGREP_BIN, node, crew-tools

### Community 71 - "crew-tools"
Cohesion: 0.33
Nodes (5): CREW_ROOT, GITLEAKS_BIN, OPENGREP_BIN, node, crew-tools

### Community 72 - "Beemo Crew"
Cohesion: 0.40
Nodes (4): Beemo Crew, Crew-core rules (always apply), graphify, Roles

### Community 73 - "Beemo Crew"
Cohesion: 0.40
Nodes (4): Beemo Crew, Crew-core rules (always apply), graphify, Roles

### Community 74 - "Authorization Agent Prompt"
Cohesion: 0.40
Nodes (4): Authorization Agent Prompt, Rules, Workflow, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 75 - "Config Guard Agent Prompt"
Cohesion: 0.40
Nodes (4): Config Guard Agent Prompt, Rules, Workflow, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 76 - "Crew Router Agent Prompt (Phase 2A — R5)"
Cohesion: 0.40
Nodes (4): Crew Router Agent Prompt (Phase 2A — R5), Rules, Workflow, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 77 - "Database Guard Agent Prompt"
Cohesion: 0.40
Nodes (4): Database Guard Agent Prompt, Rules, What you review, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 78 - "Deploy Readiness Agent Prompt"
Cohesion: 0.40
Nodes (4): Deploy Readiness Agent Prompt, Release readiness checklist, Rules, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 79 - "Dependency & Supply-Chain Agent Prompt"
Cohesion: 0.40
Nodes (4): Dependency & Supply-Chain Agent Prompt, Rules, Workflow, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 80 - "Frontend & Accessibility Agent Prompt"
Cohesion: 0.40
Nodes (4): Frontend & Accessibility Agent Prompt, Ground-truth Beemo Frontend Rules (`docs/style-guide.md`, `docs/decisions.md`, `docs/handoff-frontend.md`), Rules, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 81 - "Loop Head Agent Prompt"
Cohesion: 0.40
Nodes (4): Gate report format, Loop Head Agent Prompt, Rules, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 82 - "Prompt Refiner Agent Prompt"
Cohesion: 0.40
Nodes (4): Prompt Refiner Agent Prompt, Refined brief structure, Rules, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 83 - "Remediation Advisor Agent Prompt"
Cohesion: 0.40
Nodes (4): Remediation Advisor Agent Prompt, Remediation format per finding, Rules, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 84 - "Scale & Resilience Agent Prompt"
Cohesion: 0.40
Nodes (4): Rules, Scale & Resilience Agent Prompt, Workflow, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 85 - "Test Auditor Agent Prompt"
Cohesion: 0.40
Nodes (4): Ground-truth Beemo QA benchmarks, Rules, Test Auditor Agent Prompt, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 86 - "Finding Triage Agent Prompt"
Cohesion: 0.40
Nodes (4): Finding Triage Agent Prompt, Rules, Triage tiers, Your exact MCP tools (`@crew-tools` only; `@builtin` excluded)

### Community 87 - "Beemo Crew"
Cohesion: 0.50
Nodes (3): Beemo Crew, Crew-core rules (always apply), Roles

### Community 88 - "Beemo Crew"
Cohesion: 0.50
Nodes (3): Beemo Crew, Crew-core rules (always apply), Roles

## Knowledge Gaps
- **58 isolated node(s):** `node`, `CREW_ROOT`, `GITLEAKS_BIN`, `OPENGREP_BIN`, `node` (+53 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 637 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Report` connect `report.test.ts` to `DemoReplay.tsx`, `ref_node_path`, `validate-reports.ts`, `schemas/src/index.ts`, `ReportViewer.tsx`, `opengrep.ts`, `run-testset.ts`, `Frontend & Accessibility Agent Prompt`, `beemo.ts`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **What connects `node`, `CREW_ROOT`, `GITLEAKS_BIN` to the rest of the system?**
  _58 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `API Crew Agent` be split into smaller, more focused modules?**
  _Cohesion score 0.045068027210884355 - nodes in this community are weakly interconnected._
- **Why does `Finding` connect `schemas/src/index.ts` to `tools.ts`, `ReportViewer.tsx`, `opengrep.ts`, `run-testset.ts`, `gitleaks.ts`, `ref_vitest`, `npm-audit.ts`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `DemoReplay.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07179487179487179 - nodes in this community are weakly interconnected._
- **Why does `react` connect `web/package.json` to `ReportViewer.tsx`, `DemoReplay.tsx`, `MotionStage3D.tsx`, `App.tsx`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `Provider` be split into smaller, more focused modules?**
  _Cohesion score 0.10175763182238667 - nodes in this community are weakly interconnected._