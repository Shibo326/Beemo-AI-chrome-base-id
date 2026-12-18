/**
 * scripts/beemo.ts
 *
 * Single CLI entry point for Beemo Crew (Phase 2C D1).
 *
 * Usage:
 *   npx tsx scripts/beemo.ts scan [path]       Run all scanners on <path> (default: cwd)
 *   npx tsx scripts/beemo.ts report <run_id>   Print a stored report from .crew/reports/<run_id>/
 *   npx tsx scripts/beemo.ts quota             Show estimated quota from .crew/quota.json
 *
 * All errors go to stderr; all normal output goes to stdout.
 * No secrets, API keys, or env var values are ever printed.
 */

import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { run, getAllRuleFiles, readReportMarkdown } from "@beemo/core";
import { Report } from "@beemo/schemas";
import { loadQuota } from "@beemo/router";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// scripts/ sits one level below the repo root
const REPO_ROOT = path.resolve(__dirname, "..");

// ── Usage ────────────────────────────────────────────────────────────────────

const USAGE = `
Beemo Crew CLI

Usage:
  npx tsx scripts/beemo.ts scan [path]       Run all scanners on <path> (default: cwd)
  npx tsx scripts/beemo.ts report <run_id>   Print a stored report from .crew/reports/<run_id>/
  npx tsx scripts/beemo.ts quota             Show estimated quota from .crew/quota.json
`.trimStart();

function printUsage(): void {
  process.stdout.write(USAGE);
}

function die(msg: string): never {
  process.stderr.write(`beemo: ${msg}\n`);
  process.exit(1);
}

// ── Subcommand: scan ─────────────────────────────────────────────────────────

async function cmdScan(args: string[]): Promise<void> {
  const targetArg = args[0];
  const resolvedPath = targetArg
    ? path.resolve(targetArg)
    : process.cwd();

  if (!fs.existsSync(resolvedPath)) {
    die(`path does not exist: ${resolvedPath}`);
  }

  const gitleaksBin =
    process.env["GITLEAKS_BIN"] ??
    path.join(resolvedPath, "tools", "bin", "gitleaks.exe");

  const opengrepBin =
    process.env["OPENGREP_BIN"] ??
    path.join(resolvedPath, "tools", "bin", "opengrep", "opengrep.exe");

  const rulePaths = getAllRuleFiles();

  const report = await run({
    root: resolvedPath,
    gitleaksBin,
    opengrepBin,
    rulePaths,
  });

  const { run_id, findings, not_checked, summary } = report;

  process.stdout.write(`Beemo scan complete\n`);
  process.stdout.write(`Run ID: ${run_id}\n`);
  process.stdout.write(
    `Findings: ${findings.length} ` +
      `(${summary.critical} critical, ${summary.high} high, ` +
      `${summary.medium} medium, ${summary.low} low, ${summary.info} info)\n`,
  );
  process.stdout.write(`Not checked: ${not_checked.length} items\n`);
  process.stdout.write(`Report: .crew/reports/${run_id}/report.json\n`);

  process.exit(findings.length === 0 ? 0 : 1);
}

// ── Subcommand: report ───────────────────────────────────────────────────────

function cmdReport(args: string[]): void {
  const runId = args[0];
  if (!runId) {
    process.stderr.write("beemo: report requires a <run_id> argument\n");
    process.stderr.write(USAGE);
    process.exit(1);
  }

  // Validate the JSON first so we surface schema errors clearly
  const jsonPath = path.join(
    process.cwd(),
    ".crew",
    "reports",
    runId,
    "report.json",
  );

  if (!fs.existsSync(jsonPath)) {
    process.stderr.write(
      `beemo: report not found: ${jsonPath}\n`,
    );
    process.exit(1);
  }

  try {
    const raw = fs.readFileSync(jsonPath, "utf8");
    Report.parse(JSON.parse(raw)); // validate — throws ZodError on bad data
  } catch (err) {
    process.stderr.write(
      `beemo: report.json failed schema validation: ${(err as Error).message}\n`,
    );
    process.exit(1);
  }

  // Prefer the pre-rendered markdown; fall back to reading .md directly
  const md =
    readReportMarkdown(runId, process.cwd()) ??
    (() => {
      const mdPath = path.join(
        process.cwd(),
        ".crew",
        "reports",
        runId,
        "report.md",
      );
      return fs.existsSync(mdPath) ? fs.readFileSync(mdPath, "utf8") : null;
    })();

  if (md === null) {
    process.stderr.write(
      `beemo: report.md not found for run ${runId} — JSON exists but markdown was not generated\n`,
    );
    process.exit(1);
  }

  process.stdout.write(md);
}

// ── Subcommand: quota ────────────────────────────────────────────────────────

function cmdQuota(): void {
  const crewRoot = process.env["CREW_ROOT"] ?? process.cwd();
  const quotaPath = path.join(crewRoot, ".crew", "quota.json");

  if (!fs.existsSync(quotaPath)) {
    process.stdout.write(
      "No quota data yet. Use the crew-router agent to route prompts.\n",
    );
    return;
  }

  const store = loadQuota(quotaPath);

  if (store.entries.length === 0) {
    process.stdout.write(
      "No quota data yet. Use the crew-router agent to route prompts.\n",
    );
    return;
  }

  // ── Free-tier limits (tokens) used to estimate remaining ────────────────
  // These are approximations; exact limits differ by account and change over time.
  const FREE_TIER_TOKENS: Record<string, number> = {
    // Groq free tier is roughly 500k tokens/day across all models;
    // we track per-model lifetime here as a proxy.
    "groq/llama-3.1-70b": 100_000,
    "groq/llama-3.1-8b": 500_000,
    "groq/mixtral-8x7b": 100_000,
    // Mistral free tier
    "mistral/mistral-7b-instruct": 500_000,
    "mistral/mistral-small": 100_000,
  };

  // ── Table layout ─────────────────────────────────────────────────────────
  const COL = { provider: 15, model: 23, used: 13, remaining: 23 };

  function pad(s: string, n: number): string {
    return s.length >= n ? s.slice(0, n) : s + " ".repeat(n - s.length);
  }

  function fmt(n: number): string {
    return n.toLocaleString("en-US");
  }

  const header =
    pad("Provider", COL.provider) +
    pad("Model", COL.model) +
    pad("Tokens used", COL.used) +
    "Est. remaining";

  const divider = "-".repeat(
    COL.provider + COL.model + COL.used + COL.remaining,
  );

  process.stdout.write(`${header}\n${divider}\n`);

  for (const entry of store.entries) {
    const key = `${entry.provider}/${entry.model}`;
    const limit = FREE_TIER_TOKENS[key];
    let remaining: string;
    if (limit === undefined) {
      remaining = "unknown (paid)";
    } else {
      const left = Math.max(0, limit - entry.tokensUsed);
      remaining = `~${fmt(left)} tokens`;
    }

    process.stdout.write(
      pad(entry.provider, COL.provider) +
        pad(entry.model, COL.model) +
        pad(fmt(entry.tokensUsed), COL.used) +
        remaining +
        "\n",
    );
  }

  process.stdout.write(
    "\nQuota is estimated from local token tracking only.\n",
  );
}

// ── Entry point ───────────────────────────────────────────────────────────────

const [subcommand, ...rest] = process.argv.slice(2);

switch (subcommand) {
  case "scan":
    await cmdScan(rest);
    break;

  case "report":
    cmdReport(rest);
    break;

  case "quota":
    cmdQuota();
    break;

  case undefined:
    printUsage();
    process.exit(0);
    break;

  default:
    process.stderr.write(`beemo: unknown subcommand "${subcommand}"\n\n`);
    process.stderr.write(USAGE);
    process.exit(1);
}
