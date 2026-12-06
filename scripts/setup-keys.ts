#!/usr/bin/env tsx
/**
 * scripts/setup-keys.ts
 *
 * Interactive helper to add API keys to your .env file.
 * Run: npx tsx scripts/setup-keys.ts
 *
 * - Never prints key values to the terminal
 * - Never commits .env (it is git-ignored)
 * - Skips any provider you leave blank
 */

import { createInterface } from "node:readline";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const repoRoot = new URL("../", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const envPath = resolve(repoRoot, ".env");
const examplePath = resolve(repoRoot, ".env.example");

const PROVIDERS = [
  {
    name: "Groq",
    envKey: "GROQ_API_KEY",
    url: "https://console.groq.com/keys",
    free: true,
    models: "Llama 3.1 70B, 8B, Mixtral (all free)",
  },
  {
    name: "Google Gemini",
    envKey: "GEMINI_API_KEY",
    url: "https://aistudio.google.com/app/apikey",
    free: true,
    models: "Gemini 1.5 Flash (free), Gemini 1.5 Pro",
  },
  {
    name: "Anthropic",
    envKey: "ANTHROPIC_API_KEY",
    url: "https://console.anthropic.com/settings/keys",
    free: false,
    models: "Claude Sonnet 4.5, Claude Haiku 3.5",
  },
  {
    name: "OpenAI",
    envKey: "OPENAI_API_KEY",
    url: "https://platform.openai.com/api-keys",
    free: false,
    models: "GPT-4o, GPT-4o mini (free tier), o1-mini",
  },
  {
    name: "Mistral",
    envKey: "MISTRAL_API_KEY",
    url: "https://console.mistral.ai/api-keys",
    free: false,
    models: "Mistral Large, Mistral 7B",
  },
] as const;

function loadEnv(path: string): Map<string, string> {
  const map = new Map<string, string>();
  if (!existsSync(path)) return map;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    map.set(trimmed.slice(0, eq).trim(), trimmed.slice(eq + 1).trim());
  }
  return map;
}

function writeEnv(path: string, vars: Map<string, string>): void {
  // Start from .env.example structure, substitute values
  let base = existsSync(examplePath) ? readFileSync(examplePath, "utf8") : "";
  for (const [key, val] of vars) {
    const regex = new RegExp(`^(${key}=).*$`, "m");
    if (regex.test(base)) {
      base = base.replace(regex, `$1${val}`);
    } else {
      base += `\n${key}=${val}`;
    }
  }
  writeFileSync(path, base, "utf8");
}

async function prompt(rl: ReturnType<typeof createInterface>, question: string): Promise<string> {
  return new Promise((resolve) => rl.question(question, resolve));
}

async function main() {
  console.log("\n╔══════════════════════════════════════════╗");
  console.log("║   Beemo Crew — API Key Setup             ║");
  console.log("╚══════════════════════════════════════════╝\n");
  console.log("This wizard adds your API keys to .env (never committed to git).\n");

  const existing = loadEnv(envPath);
  const updated = new Map(existing);

  const rl = createInterface({ input: process.stdin, output: process.stdout });

  // Mask helper — show only last 4 chars
  const mask = (v: string) => v ? `${"*".repeat(Math.max(0, v.length - 4))}${v.slice(-4)}` : "(not set)";

  for (const provider of PROVIDERS) {
    const current = existing.get(provider.envKey) ?? "";
    const freeTag = provider.free ? " [FREE TIER AVAILABLE]" : "";
    console.log(`\n── ${provider.name}${freeTag}`);
    console.log(`   Models : ${provider.models}`);
    console.log(`   Get key: ${provider.url}`);
    if (current) {
      console.log(`   Current: ${mask(current)}`);
    }

    const answer = await prompt(rl, `   Paste key (Enter to skip): `);
    const trimmed = answer.trim();
    if (trimmed) {
      updated.set(provider.envKey, trimmed);
      console.log(`   ✓ ${provider.name} key saved (${mask(trimmed)})`);
    } else if (current) {
      console.log(`   → Keeping existing key`);
    } else {
      console.log(`   → Skipped — ${provider.name} will not be used`);
    }
  }

  rl.close();

  writeEnv(envPath, updated);

  console.log("\n╔══════════════════════════════════════════╗");
  console.log("║   Setup complete!                        ║");
  console.log("╚══════════════════════════════════════════╝");
  console.log("\nKeys saved to .env (git-ignored, never committed).");

  const configured = PROVIDERS.filter((p) => updated.get(p.envKey));
  const skipped = PROVIDERS.filter((p) => !updated.get(p.envKey));

  if (configured.length > 0) {
    console.log(`\nConfigured providers (${configured.length}):`);
    for (const p of configured) console.log(`  ✓ ${p.name}`);
  }
  if (skipped.length > 0) {
    console.log(`\nSkipped providers (${skipped.length}) — add later by re-running this script:`);
    for (const p of skipped) console.log(`  ○ ${p.name}  →  ${p.url}`);
  }

  console.log("\nNext step: chat with @super-bot in Kiro and say 'scan this project'\n");
}

main().catch((err) => {
  console.error("Setup failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
