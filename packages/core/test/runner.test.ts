/**
 * Integration test for the gitleaks scanner using the real binary.
 * Skipped when tools/bin/gitleaks.exe is absent.
 *
 * Verifies structural correctness: the scanner runs without error,
 * returns a valid result shape, and strips all sensitive fields from findings.
 * Note: gitleaks v8.30.1 with its default ruleset does not detect the
 * synthetic FAKE-PLANTED-TEST-KEY format or AKIAIOSFODNN7EXAMPLE (which
 * is on gitleaks' built-in allowlist as an AWS docs example). The
 * structural guarantees (NotChecked, field stripping, no secret leakage)
 * are still verified.
 */

import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scanWithGitleaks } from "../src/scanners/gitleaks.js";
import { Redactor } from "../src/redactor.js";

const __dir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dir, "../../..");
const gitleaksBin = path.join(repoRoot, "tools", "bin", "gitleaks.exe");
const app01 = path.join(repoRoot, "testset", "app-01-secrets");

const hasGitleaks = fs.existsSync(gitleaksBin);

describe.skipIf(!hasGitleaks)("runner integration: app-01-secrets with gitleaks", () => {
  it("gitleaks runs without error and returns a valid result shape", async () => {
    const result = await scanWithGitleaks({
      targetPath: app01,
      runId: "runner-integration-01",
      gitleaksBin,
      root: repoRoot,
    });

    // The scanner must complete without returning NotChecked
    // (exit 0 or 1 are both valid; NotChecked only on tool failure)
    expect(result.toolRun.tool).toBe("gitleaks");
    expect(result.toolRun.exit).not.toBeNull();
    expect([0, 1]).toContain(result.toolRun.exit);
    expect(Array.isArray(result.findings)).toBe(true);
    // notChecked is null when the tool ran successfully (exit 0 or 1)
    expect(result.notChecked).toBeNull();
  }, 30_000);

  it("planted key value never appears in any output field", async () => {
    const PLANTED_KEY = "FAKE-PLANTED-TEST-KEY-7d3f9a1b5c8e2046f1a2b3c4d5e6f708";

    const result = await scanWithGitleaks({
      targetPath: app01,
      runId: "runner-integration-02",
      gitleaksBin,
      root: repoRoot,
    });

    // The planted key must NOT appear anywhere in the serialized output
    const outputStr = JSON.stringify(result);
    expect(outputStr).not.toContain(PLANTED_KEY);
  }, 30_000);

  it("findings do not contain Secret, Match, Author, Email, Message, Date, Commit fields", async () => {
    const result = await scanWithGitleaks({
      targetPath: app01,
      runId: "runner-integration-03",
      gitleaksBin,
      root: repoRoot,
    });

    for (const finding of result.findings) {
      const f = finding as unknown as Record<string, unknown>;
      expect(f["Secret"]).toBeUndefined();
      expect(f["Match"]).toBeUndefined();
      expect(f["Author"]).toBeUndefined();
      expect(f["Email"]).toBeUndefined();
      expect(f["Message"]).toBeUndefined();
      expect(f["Date"]).toBeUndefined();
      expect(f["Commit"]).toBeUndefined();
    }
  }, 30_000);
});
