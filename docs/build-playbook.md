# Build Playbook: Step by Step

The full order of work, from the first day to the website. Each step has a done condition. Do not start the next step until the current one is done.

## Are We Ready?

**Ready to start Phase 1 after Step 0.** Step 0 is about one or two days of work. We are **not** ready for the website, the AWS account, the marketplace, or voice. Those come later, on purpose.

## How We Orchestrate Every Step

Every step runs the same loop: **Spec, Build, Verify, Review, Log.**

1. **Spec:** write a short spec for the step with the goal, the files it may touch, and the done condition.
2. **Build:** give the builder agent only that spec.
3. **Verify:** run real checks, such as tests, scanners, and the known-hole test set.
4. **Review:** a person reads anything security-critical before it is accepted.
5. **Log:** add the decision to the append-only decision log in git.

**Prompt template for each builder task:** context (the spec), task, constraints (read-only unless the spec says otherwise, owned files only), output format (typed JSON for findings), and the checks to run before reporting back.

**Roles:** you orchestrate and approve. The AI drafts specs, code, tests, and docs. An AI coding agent (Claude Code, Codex, Gemini CLI, Kiro or Cursor) builds inside the repo. The group reviews, helps build the test set, and gives feedback.

**Kiro building blocks** (one supported client among five; check current docs before relying on them, they change): custom agents live in `.kiro/agents/` as Markdown or JSON, steering in `.kiro/steering/`, hooks in `.kiro/hooks/`, skills in `.kiro/skills/`, and MCP servers in `.kiro/settings/mcp.json`. Hooks defined inside an agent file work in the CLI only, and the IDE ignores agents that contain them, so decide early whether the Kiro wrapper targets the CLI, the IDE, or both. This does not gate the MCP server, which every client shares.

## Step 0: Pre-Flight (Before Building)

- Choose the new product name and check it on GitHub and as a domain.
- Assign roles in the group: plugin owner, security and threat model owner, test set owner, demo and marketing owner. Decide who covers costs.
- Install Attune AI and Kiro Crew, run both on a sample app, and write the feature matrix of what they cover and miss.
- Check the licenses for Gitleaks, Opengrep, and the dependency audit tool, and fill the license table in the Fixes tab.
- Decide which Kiro wrapper to ship first (CLI, IDE, or both). Beemo Crew itself is agent-agnostic: one MCP server serves Claude Code, Codex, Gemini CLI, Kiro and Cursor (see decisions.md).
- Do **not** open the AWS account yet. The free plan clock starts when the account opens.

**Done when:** the name is chosen, roles are written down, the license table has no tool we plan to bundle marked as unchecked, and the feature matrix exists.

## Phase 1: The Core (Weekend-Sized Steps)

Sizes are rough guesses: S is hours, M is about a day, L is a few days.

| Step | What we build | Done when | Size |
|------|---------------|-----------|------|
| 1 | Repo skeleton: license, README stub, folders for agents, steering, hooks, tests, and docs | Repo exists with a chosen license and a placeholder CI check | S |
| 2 | Test set: 5 small apps with known holes (exposed env, no auth, no rate limit, injection, slow queries) plus an answer key | All 5 apps run and the answer key lists every planted hole | M |
| 3 | Scanner layer with no AI: Gitleaks, the Semgrep engine or Opengrep, and a dependency audit, all writing JSON findings with file, line, and tool output | It runs on all 5 apps and we record the baseline catch rate | M |
| 4 | Our own rules for rate limiting and route auth coverage | They catch those holes in the test set | M |
| 5 | Security agent: read-only, env reads denied, reads scanner JSON, explains and prioritizes, outputs typed JSON | It never edits files and every finding carries evidence | M |
| 6 | API agent with the same pattern, for routes, validation, and rate limits | Same checks as Step 5 pass | M |
| 7 | Super Bot: routes a prompt to the two agents and merges one report with a checked and not-checked list | One report per run, and unchecked items are never shown as safe | M |
| 8 | Safety basics: block env reads, redact secrets in output, reader and actor split for untrusted content, command allowlist | A planted key is masked, and an injected README does not cause any action | L |
| 9 | Measure: run the test set and record catch rate, false alarms, time, and tokens against Semgrep alone and Attune AI | A results table exists | S |
| 10 | Dogfood: run it on 3 of our own projects and write what it caught and missed | At least 3 real findings or an honest note that it found none | M |

**Gate to Phase 2:** Step 10 catches real issues, the metrics are recorded, no secret leaked in any test, and one other person reviewed the safety layer.

## Phase 2: Release and Learn

| Step | What we do | Done when |
|------|------------|-----------|
| 11 | Public GitHub release: README, one-line pitch, hero demo video, install steps, comparison, threat model page | A stranger can install it from the README alone |
| 12 | Add the Test bot and Bug-squashing bot with round, token, and time caps, then the Prompt Refiner and Context Keeper | Loops stop at the cap and ask the user |
| 13 | Post in 2 or 3 communities, collect issues, and interview 5 to 10 users to find the one paid feature | We have written feedback and one paid-feature hypothesis |
| 14 | Portable adapter for Claude Code and a CI harness that runs the test set in both | The test set passes in both tools on every change |

**Gate to Phase 3:** strangers installed it and gave feedback, and the paid-feature idea has been tested with real users.

## Phase 3: Website

| Step | What we do | Done when |
|------|------------|-----------|
| 15 | Mocked demo site with fake events, for pitching | People understand the product from the demo alone |
| 16 | **Now** open the AWS account, set a budget alert, and build on S3 with CloudFront, API Gateway with Lambda, DynamoDB, and Cognito only if login is needed | The site runs inside the free limits and the budget alert works |
| 17 | Event bridge: an outbound-only local agent, read-only, with short-lived pairing tokens | Events appear on the site within seconds and no inbound ports are open |
| 18 | Onboarding scan and the Pro features we validated | Users get a recommended crew with a reason for each agent |

## Later (Only After Earlier Gates)

Marketplace and custom crews, Loop Head, Red Team, voice mode. Computer control only after a full security review.

## Rules That Apply to Every Step

- Read-only first, and fail closed: unchecked never means safe.
- Evidence on every finding.
- A budget on every loop: rounds, tokens, and time.
- One owner per area, and one log of decisions.
- If a step grows beyond its size, split it. Do not stretch the schedule.
