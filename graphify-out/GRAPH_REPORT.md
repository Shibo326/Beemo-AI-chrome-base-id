# Graph Report - Beemo-AI-chrome-base-id-main  (2026-12-14)

## Corpus Check
- 177 files · ~99,669 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 957 nodes · 1583 edges · 58 communities (51 shown, 7 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Kiro Agent Prompts and Steering
- Frontend Agent Profiles and Replay
- LLM Provider Wrappers
- Safety Layer and E2E Tests
- Report Normalization and Rulesets
- LLM Router Classifier and Quota
- Phase 1 Build Verification
- Web App Shell and Navigation
- Testset Vulnerable Express Apps
- Web App Package Manifest
- NPM Audit and Finding Normalizer
- Report Viewer UI Components
- Root Monorepo Package Config
- Core Runner and Secret Redactor
- Testset Evaluation Runner Script
- Web App TypeScript Config
- Command Allowlist and Scanner Tests
- Router Package Manifest
- MCP Server Package Manifest
- Markdown Report Writer and Tests
- No-Auth Route Opengrep Rule
- No-Rate-Limit Opengrep Rule
- GitHub Actions CI Workflow
- Core Package Manifest
- Phase 1 Contract and Handoff
- Gitleaks Scanner Runner and Tests
- Schemas Package Manifest
- Scanner Binary Fetcher Script
- Install, Keys, and Quota Docs
- Architecture Decisions and Licenses
- Testset Vulnerable Dependency App
- Build Playbook and Master Plan
- Interactive API Key Setup Script
- Base TypeScript Compiler Config
- Testset Secrets App Manifest
- Testset No-Auth App Manifest
- Testset No-Rate-Limit App Manifest
- Testset Clean App Manifest
- Core Package TypeScript Config
- Large Fixture Generator Script
- Scripts TypeScript Compiler Config
- Report Schema Validation Script
- Beemo Brand Mark SVG
- Phase 2 LLM Router Architecture
- MCP Server TypeScript Config
- Phase 2 Roadmap and Principles
- MCP Server Test Harness
- MCP Test JSON-RPC Client
- Schemas Package TypeScript Config
- Frontend Style Guide and Layout
- Router TS Compiler Options
- Router TypeScript Config
- Router Classifier and Provider Specs
- Kiro Agent Steering Rules
- Phase 1 Plan and Verify
- JS/TS Security Pattern Rules
- Backend Build Environment Report

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 18 edges
2. `Provider` - 18 edges
3. `runOpengrep()` - 16 edges
4. `handleRunAll()` - 16 edges
5. `buildReport()` - 15 edges
6. `Finding` - 15 edges
7. `decisions.md — Append-Only Decision Log` - 15 edges
8. `newRunId()` - 14 edges
9. `runGitleaks()` - 14 edges
10. `runNpmAudit()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Phase 1 Backend Build Report` --references--> `B1 Monorepo Skeleton`  [EXTRACTED]
  .agents/backend-build-report.md → .branch-readmes/b1-skeleton.md
- `Phase 1 Backend Build Report` --references--> `B5 and B6 MCP Server and Crew Agents`  [EXTRACTED]
  .agents/backend-build-report.md → .branch-readmes/b5-b6-agents.md
- `Phase 1 Backend Build Report` --references--> `B7 Super-Bot and Report Writer`  [EXTRACTED]
  .agents/backend-build-report.md → .branch-readmes/b7-superbot.md
- `Phase 1 Backend Build Report` --references--> `B8 Safety Layer`  [EXTRACTED]
  .agents/backend-build-report.md → .branch-readmes/b8-safety-layer.md
- `Phase 1 Backend Build Report` --references--> `C0 Shared Report Schemas`  [EXTRACTED]
  .agents/backend-build-report.md → .branch-readmes/c0-schemas.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Phase 1 Backend Build Pipeline** — _branch_readmes_b1_skeleton_b1_skeleton, _branch_readmes_c0_schemas_c0_shared_schemas, _branch_readmes_b2_testset_b2_testset, _branch_readmes_b3_scanners_b3_scanner_layer, _branch_readmes_b4_rules_b4_custom_rules, _branch_readmes_b5_b6_agents_b5_b6_mcp_and_agents, _branch_readmes_b7_superbot_b7_superbot_and_report_writer, _branch_readmes_b8_safety_layer_b8_safety_layer, _branch_readmes_b9_metrics_b9_metrics_and_validation, _branch_readmes_b11_handoff_b11_frontend_handoff [EXTRACTED 1.00]
- **Beemo Crew Defense-in-Depth Safety Architecture** — _branch_readmes_b8_safety_layer_redaction_and_mask_list, _branch_readmes_b8_safety_layer_path_jail_enforcement, _branch_readmes_b8_safety_layer_prompt_injection_resistance, _agents_tasks_backend_build_plan_execfile_only_constraint, _agents_tasks_backend_build_plan_fail_closed_not_checked, _agents_tasks_backend_build_plan_honest_wording_invariant, _agents_tasks_backend_build_verify_kiro_agent_tool_restriction [INFERRED 0.95]
- **Phase 2 LLM Router Architecture** — _agents_backend_build_report_phase_2_llm_router_spec, _branch_readmes_r1_classifier_r1_llm_router_classifier, _branch_readmes_r2_providers_r2_llm_provider_wrappers [EXTRACTED 1.00]
- **Phase 1 Three-Agent Crew** — _kiro_agents_prompts_super_bot_super_bot_agent, _kiro_agents_prompts_security_security_agent, _kiro_agents_prompts_api_api_agent [EXTRACTED 1.00]
- **Beemo Crew Core Safety Principles** — _kiro_steering_crew_core_core_rules, _kiro_steering_crew_core_read_only_principle, _kiro_steering_crew_core_synthetic_secrets_rule, _kiro_agents_prompts_api_honest_wording_rule, _kiro_agents_prompts_api_fail_closed_rule, _kiro_agents_prompts_api_untrusted_data_rule [INFERRED 0.95]
- **Phase 1 Deterministic Scanners** — readme_gitleaks_scanner, readme_opengrep_scanner, readme_npm_audit_scanner [EXTRACTED 1.00]
- **Phase 1 Crew Execution & Safety Architecture** — docs_contract_phase1_phase1_flow, docs_contract_phase1_crew_agents, docs_contract_phase1_mcp_server, docs_contract_phase1_safety_layer, docs_contract_phase1_report_schema [EXTRACTED 1.00]
- **Phase 2 LLM Router Pipeline** — docs_specs_phase2_llm_router_packages_router, docs_specs_phase2_llm_router_task_classifier, docs_specs_phase2_llm_router_model_scoring, docs_specs_phase2_llm_router_quota_estimation, docs_specs_phase2_llm_router_providers, docs_specs_phase2_llm_router_router_mcp_tools, docs_specs_phase2_llm_router_crew_router_agent [EXTRACTED 1.00]
- **Beemo Frontend Design System** — docs_style_guide_color_contrast, docs_style_guide_typography_spacing, docs_style_guide_crew_visuals, docs_style_guide_a11y_antislop [EXTRACTED 1.00]
- **Phase 1 Honest & Fail-Closed Reporting Contract** — docs_contract_phase1_core_principles, docs_handoff_frontend_report_files_layout, docs_handoff_frontend_forbidden_wording, docs_handoff_frontend_b11_integration [INFERRED 0.95]
- **Three colored network nodes converging on the Beemo code console** — apps_web_public_beemo_mark_teal_node, apps_web_public_beemo_mark_blue_node, apps_web_public_beemo_mark_violet_node, apps_web_public_beemo_mark_console_screen, apps_web_public_beemo_mark_code_brackets [INFERRED 0.85]

## Communities (58 total, 7 thin omitted)

### Community 0 - "Kiro Agent Prompts and Steering"
Cohesion: 0.05
Nodes (32): API Crew Agent, crew-tools MCP Server, Finding Citation Format, scan_code_rules (api ruleset), scan_code_rules (security ruleset), scan_secrets (Gitleaks), Security Crew Agent, Four-Part Merged Report (+24 more)

### Community 1 - "Frontend Agent Profiles and Replay"
Cohesion: 0.06
Nodes (40): AgentAvatar(), agentProfiles, AgentRole, AgentState, agentStateLabels, AgentStateMap, idleAgentStates, ActivityEntry (+32 more)

### Community 2 - "LLM Provider Wrappers"
Cohesion: 0.10
Nodes (20): AnthropicProvider, MODELS, GoogleProvider, MODELS, GroqProvider, MODELS, ALL_PROVIDERS, getAvailableProviders() (+12 more)

### Community 3 - "Safety Layer and E2E Tests"
Cohesion: 0.09
Nodes (21): buildMaskList(), resolvePath(), __dir, gitleaksBin, opengrepBin, repoRoot, testsetRoot, __dir (+13 more)

### Community 4 - "Report Normalization and Rulesets"
Cohesion: 0.14
Nodes (31): buildReport(), newRunId(), __dirname, getAllRuleFiles(), getRuleFiles(), RULES_DIR, RulesetName, RULESETS (+23 more)

### Community 5 - "LLM Router Classifier and Quota"
Cohesion: 0.09
Nodes (23): classifyPrompt(), scoreType(), SignalEntry, SIGNALS, getQuotaUsedPct(), loadQuota(), QuotaEntry, QuotaEntrySchema (+15 more)

### Community 6 - "Phase 1 Build Verification"
Cohesion: 0.07
Nodes (21): Phase 1 Backend Build Report, Phase 1 Testset Metrics Results, Missing Scanner Binaries on PATH, B11 Frontend Handoff, B1 Monorepo Skeleton, Testset Answer Key, B2 Known-Hole Test Set, B3 Core Scanner Layer (+13 more)

### Community 7 - "Web App Shell and Navigation"
Cohesion: 0.11
Nodes (29): AgentRole, agents, App(), BrandMark(), CrewPage(), CrewRail(), DemoPage(), DemoReplay (+21 more)

### Community 8 - "Testset Vulnerable Express Apps"
Cohesion: 0.08
Nodes (19): createApp(), API_KEY, BASE_URL, port, server, createApp(), router, port (+11 more)

### Community 9 - "Web App Package Manifest"
Cohesion: 0.09
Nodes (28): dependencies, react@19.3.1, react-dom@19.3.1, devDependencies, @types/react@19.3.0, @types/react-dom@19.3.0, typescript@7.0.2, vite@8.3.8 (+20 more)

### Community 10 - "NPM Audit and Finding Normalizer"
Cohesion: 0.14
Nodes (25): buildSummary(), findingId(), GitleaksScanResult, detectNpmVersion(), execFile, mapSeverity(), NpmAuditScanResult, NpmAuditV2Output (+17 more)

### Community 11 - "Report Viewer UI Components"
Cohesion: 0.12
Nodes (24): CATEGORY_LABELS, CategoryFilter, CheckedSection(), FindingCard(), FindingsSection(), formatDuration(), labelSeverity(), LoadedReport (+16 more)

### Community 12 - "Root Monorepo Package Config"
Cohesion: 0.09
Nodes (26): devDependencies, express@5.1.0, lodash@4.17.15, tsx@4.23.15, @types/node@26.6.6, typescript@7.0.2, vitest@5.1.1, engines (+18 more)

### Community 13 - "Core Runner and Secret Redactor"
Cohesion: 0.14
Nodes (19): CORE_VERSION, defaultRedactor, isHighEntropyToken(), redactHighEntropyTokens(), Redactor, shannonEntropy(), log(), redactFinding() (+11 more)

### Community 14 - "Testset Evaluation Runner Script"
Cohesion: 0.09
Nodes (20): allNotChecked, allToolsRun, AnswerHole, AnswerKey, answerKey, answerKeyPath, app01Result, AppResult (+12 more)

### Community 15 - "Web App TypeScript Config"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+11 more)

### Community 16 - "Command Allowlist and Scanner Tests"
Cohesion: 0.13
Nodes (14): AllowedBinary, AllowedCommand, assertAllowedBinary(), assertGitleaksArgs(), assertNpmArgs(), assertOpengrepArgs(), validateCommand(), isSkipped() (+6 more)

### Community 17 - "Router Package Manifest"
Cohesion: 0.13
Nodes (18): dependencies, zod@4.6.7, devDependencies, @types/node@26.6.6, typescript@7.0.2, vitest@5.1.1, @types/node, typescript (+10 more)

### Community 18 - "MCP Server Package Manifest"
Cohesion: 0.14
Nodes (17): dependencies, @beemo/core@*, @beemo/schemas@*, @modelcontextprotocol/server@2.4.0, zod@4.6.7, @beemo/schemas, zod, main (+9 more)

### Community 19 - "Markdown Report Writer and Tests"
Cohesion: 0.22
Nodes (13): capitalize(), renderMarkdown(), log(), readReport(), readReportMarkdown(), writeReport(), WriteReportResult, __dir (+5 more)

### Community 20 - "No-Auth Route Opengrep Rule"
Cohesion: 0.12
Nodes (15): category, confidence, false_positives, metavariable, regex, pattern, metavariable-regex, pattern-either (+7 more)

### Community 21 - "No-Rate-Limit Opengrep Rule"
Cohesion: 0.12
Nodes (15): category, confidence, false_positives, metavariable, regex, pattern, metavariable-regex, pattern-either (+7 more)

### Community 22 - "GitHub Actions CI Workflow"
Cohesion: 0.13
Nodes (14): runs-on, steps, jobs, build-and-test, name, on, pull_request, push (+6 more)

### Community 23 - "Core Package Manifest"
Cohesion: 0.15
Nodes (14): dependencies, @beemo/schemas@*, zod@4.6.7, exports, @beemo/schemas, zod, main, name (+6 more)

### Community 24 - "Phase 1 Contract and Handoff"
Cohesion: 0.21
Nodes (14): Phase 1 Crew Agents (super-bot, security, api), contract-phase1.md — Phase 1 Shared Contract, Phase 1 Contract Fixtures (8 JSON Fixtures), crew-tools Read-Only MCP Server (6 Tools), Phase 1 End-to-End Execution Pipeline, Report Schema v1.0.0 (packages/schemas), Synthetic Vulnerability Testset (testset/), B11 Frontend Integration Verification Checklist (+6 more)

### Community 25 - "Gitleaks Scanner Runner and Tests"
Cohesion: 0.21
Nodes (12): execFile, GitleaksRaw, mapSeverity(), readSourceLine(), runGitleaks(), scanWithGitleaks(), stripSensitiveFields(), app01 (+4 more)

### Community 26 - "Schemas Package Manifest"
Cohesion: 0.17
Nodes (12): dependencies, zod@4.6.7, exports, zod, main, name, private, scripts (+4 more)

### Community 27 - "Scanner Binary Fetcher Script"
Cohesion: 0.17
Nodes (8): __dirname, download(), request(), execFile, extractExe(), repoRoot, TOOLS, toolsBin

### Community 28 - "Install, Keys, and Quota Docs"
Cohesion: 0.17
Nodes (8): INSTALL.md — Beemo Crew Install Guide, Scanner Binaries Download (npm run fetch-tools), Kiro IDE & Node.js 20+ Prerequisite, Router Budget Modes (auto, free, pro), KEYS.md — Adding Your API Keys, Multi-Account Key Rotation & .crew/quota.json, API Key Setup Wizard (npm run setup-keys), Five LLM Providers (Anthropic, OpenAI, Google, Groq, Mistral)

### Community 29 - "Architecture Decisions and Licenses"
Cohesion: 0.20
Nodes (9): Testset Reproducibility Pins (express@5.1.0, lodash@4.17.15), Custom Opengrep Ruleset (rules/), Beemo Crew Product Name Confirmation, decisions.md — Append-Only Decision Log, Project MIT License Adoption, Backend Monorepo Dependencies (zod, @modelcontextprotocol/server, vitest), license-table.md — Dependency License Table, Frontend Dependencies & 14-Day Pin Overrides (+1 more)

### Community 30 - "Testset Vulnerable Dependency App"
Cohesion: 0.20
Nodes (11): dependencies, express@5.1.0, lodash@4.17.15, express, lodash, name, private, scripts (+3 more)

### Community 31 - "Build Playbook and Master Plan"
Cohesion: 0.18
Nodes (8): build-playbook.md — Build Playbook, Kiro Building Blocks & Hook Target Constraint, Phase 1 Core Steps (Steps 1-10), Phase 2 Release and Learn (Steps 11-14), Phase 3 Website & Outbound Event Bridge (Steps 15-18), Competitor Landscape (Kiro Crew, Attune AI, NXTG-Forge, Semgrep Guardian), master-plan.md — BEEMO Master Product Plan, Phase 2-3 Crew Roster Expansion (Prompt Refiner, Context Keeper, Loop Head)

### Community 32 - "Interactive API Key Setup Script"
Cohesion: 0.24
Nodes (8): envPath, examplePath, loadEnv(), main(), prompt(), PROVIDERS, repoRoot, writeEnv()

### Community 33 - "Base TypeScript Compiler Config"
Cohesion: 0.18
Nodes (11): compilerOptions, declaration, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noImplicitAny, outDir (+3 more)

### Community 34 - "Testset Secrets App Manifest"
Cohesion: 0.22
Nodes (9): dependencies, express@5.1.0, express, name, private, scripts, start, type (+1 more)

### Community 35 - "Testset No-Auth App Manifest"
Cohesion: 0.22
Nodes (9): dependencies, express@5.1.0, express, name, private, scripts, start, type (+1 more)

### Community 36 - "Testset No-Rate-Limit App Manifest"
Cohesion: 0.22
Nodes (9): dependencies, express@5.1.0, express, name, private, scripts, start, type (+1 more)

### Community 37 - "Testset Clean App Manifest"
Cohesion: 0.22
Nodes (9): dependencies, express@5.1.0, express, name, private, scripts, start, type (+1 more)

### Community 38 - "Core Package TypeScript Config"
Cohesion: 0.22
Nodes (8): compilerOptions, composite, outDir, rootDir, types, extends, include, references

### Community 39 - "Large Fixture Generator Script"
Cohesion: 0.22
Nodes (8): CATEGORIES, CONFIDENCES, counts, findings, out, report, SEVERITIES, TOOLS

### Community 40 - "Scripts TypeScript Compiler Config"
Cohesion: 0.22
Nodes (8): compilerOptions, outDir, rootDir, skipLibCheck, types, exclude, extends, include

### Community 41 - "Report Schema Validation Script"
Cohesion: 0.22
Nodes (6): crewReportsDir, __dirname, fixturesDir, INVALID_FIXTURES, repoRoot, VALID_FIXTURES

### Community 42 - "Beemo Brand Mark SVG"
Cohesion: 0.39
Nodes (8): Multi-Node AI Coding Console Motif, Beemo Brand Mark SVG, Left Blue Node and Connector (#2563EB), White Code Angle Brackets (< >), Navy Rounded Console Screen (#0B1F3A), Mint Hexagon Badge Frame (#E2F4EF / #0B1F3A), Top Teal Node and Connector (#0F9D8A), Right Violet Node and Connector (#7C3AED)

### Community 43 - "Phase 2 LLM Router Architecture"
Cohesion: 0.36
Nodes (7): Phase 2A — LLM Router Workstream (Steps R1-R6), crew-router Kiro Agent, phase2-llm-router.md — Phase 2 LLM Router Spec, Multi-Factor Model Scoring Formula (scorer.ts), packages/router Package Structure, Router MCP Tools (route_llm, get_quota_status, list_routing_rules), Keyword/Heuristic Task Classifier (classifier.ts)

### Community 44 - "MCP Server TypeScript Config"
Cohesion: 0.25
Nodes (7): compilerOptions, outDir, rootDir, types, extends, include, references

### Community 45 - "Phase 2 Roadmap and Principles"
Cohesion: 0.29
Nodes (4): phase2-full-plan.md — Phase 2 Full Plan, Phase 2B — Report UI Upgrade Workstream (Steps U1-U4), Phase 2C — Developer Experience Workstream (Steps D1-D4: CLI, CI, Baseline, npm), Phase 3 Preview — Browser Agent & IDE Bridge

### Community 46 - "MCP Server Test Harness"
Cohesion: 0.29
Nodes (5): __dir, JsonRpcRequest, JsonRpcResponse, repoRoot, serverScript

### Community 48 - "Schemas Package TypeScript Config"
Cohesion: 0.29
Nodes (6): compilerOptions, composite, outDir, rootDir, extends, include

### Community 49 - "Frontend Style Guide and Layout"
Cohesion: 0.33
Nodes (3): Live Report Disk Layout & Mandatory Section Ordering, style-guide.md — Beemo Frontend Style Guide, Local-Only Typography & 4px Spacing System

### Community 50 - "Router TS Compiler Options"
Cohesion: 0.40
Nodes (5): compilerOptions, composite, outDir, rootDir, types

### Community 52 - "Router Classifier and Provider Specs"
Cohesion: 0.67
Nodes (3): Phase 2 LLM Router Spec, R1 Phase 2 LLM Router Classifier, R2 Phase 2 LLM Provider Wrappers

## Knowledge Gaps
- **50 isolated node(s):** `Phase 1 Testset Metrics Results`, `Phase 2 LLM Router Spec`, `Backend Build Environment Report`, `Missing Scanner Binaries on PATH`, `BEEMO Crew Phase 1 Implementation Plan` (+45 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 450 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Web App Package Manifest` to `Frontend Agent Profiles and Replay`, `Report Viewer UI Components`, `Web App Shell and Navigation`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **What connects `Phase 1 Testset Metrics Results`, `Phase 2 LLM Router Spec`, `Backend Build Environment Report` to the rest of the system?**
  _50 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Kiro Agent Prompts and Steering` be split into smaller, more focused modules?**
  _Cohesion score 0.045068027210884355 - nodes in this community are weakly interconnected._
- **Why does `Report` connect `Markdown Report Writer and Tests` to `Frontend Agent Profiles and Replay`, `Report Schema Validation Script`, `NPM Audit and Finding Normalizer`, `Report Viewer UI Components`, `Core Runner and Secret Redactor`, `Testset Evaluation Runner Script`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Should `Frontend Agent Profiles and Replay` be split into smaller, more focused modules?**
  _Cohesion score 0.06382978723404255 - nodes in this community are weakly interconnected._
- **Why does `Finding` connect `NPM Audit and Finding Normalizer` to `Safety Layer and E2E Tests`, `Report Normalization and Rulesets`, `Report Viewer UI Components`, `Core Runner and Secret Redactor`, `Testset Evaluation Runner Script`, `Gitleaks Scanner Runner and Tests`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `LLM Provider Wrappers` be split into smaller, more focused modules?**
  _Cohesion score 0.1026827012025902 - nodes in this community are weakly interconnected._