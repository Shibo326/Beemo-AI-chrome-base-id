import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Ruleset selector: maps the logical ruleset names used by the MCP tools
 * to the local YAML rule file paths in rules/.
 *
 * "security" covers secret detection patterns (hardcoded credentials in config).
 * "api"      covers API-safety patterns (missing auth, missing rate limit).
 *
 * Returns absolute paths. Throws if a named ruleset is not recognised.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// rules/ is at the repo root: packages/core/src/scanners/ -> ../../../../rules/
const RULES_DIR = path.resolve(__dirname, "../../../../rules");

const RULESETS: Record<string, string[]> = {
  security: [path.join(RULES_DIR, "hardcoded-credentials.yaml")],
  api: [
    path.join(RULES_DIR, "no-auth-route.yaml"),
    path.join(RULES_DIR, "no-rate-limit.yaml"),
  ],
};

export type RulesetName = "api" | "security";

/**
 * Returns the array of absolute YAML rule file paths for the given ruleset.
 * Throws for unknown ruleset names.
 */
export function getRuleFiles(ruleset: RulesetName): string[] {
  const files = RULESETS[ruleset];
  if (!files) {
    throw new Error(`Unknown ruleset: "${ruleset}". Valid values: ${Object.keys(RULESETS).join(", ")}`);
  }
  return files;
}

/**
 * Returns all rule files across all rulesets (for run_all).
 */
export function getAllRuleFiles(): string[] {
  return Object.values(RULESETS).flat();
}
