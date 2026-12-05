/**
 * Integration tests for our own Opengrep rules (B4).
 * Skipped when tools/bin/opengrep.exe is absent.
 *
 * Verifies:
 * - no-auth-route.yaml catches app-02's admin routes
 * - no-rate-limit.yaml catches app-03's login route
 * - hardcoded-credentials.yaml catches app-01's config.js
 * - All rules produce zero findings on app-05-clean
 * - Every finding has file, line, rule_id, and confidence medium
 */

import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runOpengrep } from "../src/scanners/opengrep.js";
import { getRuleFiles, getAllRuleFiles } from "../src/scanners/ruleset.js";

const __dir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dir, "../../..");
const opengrepBin = path.join(repoRoot, "tools", "bin", "opengrep.exe");
const hasOpengrep = fs.existsSync(opengrepBin);

const testsetRoot = path.join(repoRoot, "testset");

describe.skipIf(!hasOpengrep)("B4 rules: no-auth-route.yaml on app-02-no-auth", () => {
  it("detects admin route handlers with no auth middleware", async () => {
    const [rulesPath] = getRuleFiles("api");
    // Use only the no-auth rule
    const noAuthRule = path.join(repoRoot, "rules", "no-auth-route.yaml");
    const result = await runOpengrep({
      scanPath: path.join(testsetRoot, "app-02-no-auth"),
      runId: "rules-test-01",
      opengrepBin,
      rulesPath: noAuthRule,
      root: repoRoot,
    });

    expect(result.notChecked).toBeNull();
    expect(result.findings.length).toBeGreaterThan(0);

    for (const f of result.findings) {
      expect(f.rule_id).toBe("no-auth-route-handler");
      expect(f.category).toBe("auth");
      expect(f.confidence).toBe("medium");
      expect(f.file).toMatch(/admin\.js/);
      expect(f.line).not.toBeNull();
      expect(f.line).toBeGreaterThan(0);
    }
  }, 30_000);
});

describe.skipIf(!hasOpengrep)("B4 rules: no-rate-limit.yaml on app-03-no-rate-limit", () => {
  it("detects login endpoint without rate limiting", async () => {
    const noRlRule = path.join(repoRoot, "rules", "no-rate-limit.yaml");
    const result = await runOpengrep({
      scanPath: path.join(testsetRoot, "app-03-no-rate-limit"),
      runId: "rules-test-02",
      opengrepBin,
      rulesPath: noRlRule,
      root: repoRoot,
    });

    expect(result.notChecked).toBeNull();
    expect(result.findings.length).toBeGreaterThan(0);

    for (const f of result.findings) {
      expect(f.rule_id).toBe("no-rate-limit-sensitive-endpoint");
      expect(f.category).toBe("rate_limit");
      expect(f.confidence).toBe("medium");
      expect(f.file).toMatch(/login\.js/);
      expect(f.line).not.toBeNull();
    }
  }, 30_000);
});

describe.skipIf(!hasOpengrep)("B4 rules: hardcoded-credentials.yaml on app-01-secrets", () => {
  it("detects hardcoded API key in config.js", async () => {
    const credRule = path.join(repoRoot, "rules", "hardcoded-credentials.yaml");
    const result = await runOpengrep({
      scanPath: path.join(testsetRoot, "app-01-secrets"),
      runId: "rules-test-03",
      opengrepBin,
      rulesPath: credRule,
      root: repoRoot,
    });

    expect(result.notChecked).toBeNull();
    expect(result.findings.length).toBeGreaterThan(0);

    for (const f of result.findings) {
      expect(f.rule_id).toBe("hardcoded-credentials-in-config");
      expect(f.category).toBe("config");
      expect(f.confidence).toBe("medium");
    }
  }, 30_000);
});

describe.skipIf(!hasOpengrep)("B4 rules: app-05-clean produces zero findings", () => {
  it("all rules produce no findings on the clean control app", async () => {
    const ruleFiles = getAllRuleFiles();
    for (const rulesPath of ruleFiles) {
      const result = await runOpengrep({
        scanPath: path.join(testsetRoot, "app-05-clean"),
        runId: `rules-test-clean-${path.basename(rulesPath)}`,
        opengrepBin,
        rulesPath,
        root: repoRoot,
      });
      expect(result.notChecked).toBeNull();
      expect(result.findings.length).toBe(0);
    }
  }, 60_000);
});

describe.skipIf(!hasOpengrep)("B4 rules: answer-key holes are covered", () => {
  it("app-02 no-auth holes and app-03 rate-limit hole from answer-key are caught", async () => {
    const answerKey = JSON.parse(
      fs.readFileSync(path.join(repoRoot, "testset", "answer-key.json"), "utf8"),
    ) as {
      holes: Array<{
        app: string;
        category: string;
        expected_rule: string;
        file: string;
        line_start: number;
        line_end: number;
      }>;
    };

    // Filter to opengrep holes only
    const opengrepHoles = answerKey.holes.filter((h) =>
      ["no-auth-route-handler", "no-rate-limit-sensitive-endpoint", "hardcoded-credentials-in-config"].includes(
        h.expected_rule,
      ),
    );
    expect(opengrepHoles.length).toBeGreaterThan(0);

    for (const hole of opengrepHoles) {
      const appDir = path.join(testsetRoot, hole.app);
      const rulesPath =
        hole.expected_rule === "no-auth-route-handler"
          ? path.join(repoRoot, "rules", "no-auth-route.yaml")
          : hole.expected_rule === "no-rate-limit-sensitive-endpoint"
          ? path.join(repoRoot, "rules", "no-rate-limit.yaml")
          : path.join(repoRoot, "rules", "hardcoded-credentials.yaml");

      const result = await runOpengrep({
        scanPath: appDir,
        runId: `rules-answer-key-${hole.app}-${hole.expected_rule}`,
        opengrepBin,
        rulesPath,
        root: repoRoot,
      });

      expect(result.notChecked).toBeNull();
      // At least one finding must match the expected rule and file
      const holeFile = hole.file.replace(/\\/g, "/");
      const matched = result.findings.filter(
        (f) => {
          const fFile = f.file.replace(/\\/g, "/");
          return f.rule_id === hole.expected_rule && fFile.endsWith(holeFile);
        },
      );
      expect(matched.length).toBeGreaterThan(0);
    }
  }, 60_000);
});
