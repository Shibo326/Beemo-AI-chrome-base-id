/**
 * B7 report writer tests.
 *
 * Verifies:
 * - writeReport produces a valid report.json that passes schema validation
 * - report.md has Checked and Not checked sections BEFORE Findings
 * - Zero-finding report uses honest wording
 * - The planted key value appears in neither file
 * - A report that fails schema validation is never written
 */

import { describe, expect, it, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Report } from "@beemo/schemas";
import { writeReport, readReport, readReportMarkdown } from "../src/report/writer.js";
import { renderMarkdown } from "../src/report/markdown.js";
import { buildReport, newRunId } from "../src/normalize.js";

const __dir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dir, "../../..");

let tmpRoot: string;

beforeAll(() => {
  tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "beemo-report-test-"));
});

afterAll(() => {
  try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch { /* best-effort */ }
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeValidReport(overrides: Partial<Parameters<typeof buildReport>[0]> = {}) {
  const runId = newRunId();
  return buildReport({
    runId,
    startedAt: new Date().toISOString(),
    finishedAt: new Date().toISOString(),
    toolsRun: [{ tool: "gitleaks", version: "8.30.1", duration_ms: 100, exit: 0 }],
    notChecked: [],
    findings: [],
    ...overrides,
  });
}

function makeReportWithFindings() {
  const runId = newRunId();
  return buildReport({
    runId,
    startedAt: new Date().toISOString(),
    finishedAt: new Date().toISOString(),
    toolsRun: [
      { tool: "gitleaks", version: "8.30.1", duration_ms: 150, exit: 1 },
      { tool: "opengrep", version: "2.0.0", duration_ms: 200, exit: 1 },
    ],
    notChecked: [{ what: "npm-audit", reason: "no package.json found" }],
    findings: [
      {
        id: `gitleaks-deadbeef`,
        run_id: runId,
        tool: "gitleaks",
        rule_id: "generic-api-key",
        category: "secrets",
        severity: "high",
        confidence: "medium",
        file: "src/config.js",
        line: 2,
        message: "Hardcoded API key detected",
        evidence: { excerpt: "export const KEY = \"[REDACTED:token]\"", repro: "gitleaks dir src --redact" },
        status: "open",
      },
      {
        id: `opengrep-cafebabe`,
        run_id: runId,
        tool: "opengrep",
        rule_id: "no-auth-route-handler",
        category: "auth",
        severity: "medium",
        confidence: "medium",
        file: "routes/admin.js",
        line: 6,
        message: "Admin route with no auth middleware",
        evidence: { excerpt: "router.get('/users', (req, res) => {", repro: "opengrep scan --config rules/no-auth-route.yaml" },
        status: "open",
      },
    ],
  });
}

// ── Schema validation ─────────────────────────────────────────────────────────

describe("writeReport: schema validation", () => {
  it("writes a valid report and report.json passes Report.parse", () => {
    const report = makeValidReport();
    const { jsonPath, mdPath } = writeReport(report, tmpRoot);

    expect(fs.existsSync(jsonPath)).toBe(true);
    expect(fs.existsSync(mdPath)).toBe(true);

    const raw = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as unknown;
    expect(() => Report.parse(raw)).not.toThrow();
  });

  it("throws and writes nothing when the report fails schema validation", () => {
    const invalid = { schema_version: "1.0.0", run_id: "bad" }; // missing required fields
    expect(() => writeReport(invalid, tmpRoot)).toThrow();

    // No directory should have been created for this bad run_id
    const badDir = path.join(tmpRoot, ".crew", "reports", "bad");
    // If the dir was partially created before validation, that's acceptable;
    // what matters is that no report.json was written inside it
    if (fs.existsSync(badDir)) {
      expect(fs.existsSync(path.join(badDir, "report.json"))).toBe(false);
    }
  });

  it("summary counts in written report match findings", () => {
    const report = makeReportWithFindings();
    const { jsonPath } = writeReport(report, tmpRoot);
    const raw = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as ReturnType<typeof Report.parse>;
    // summary must equal findings counts
    const high = raw.findings.filter((f) => f.severity === "high").length;
    const medium = raw.findings.filter((f) => f.severity === "medium").length;
    expect(raw.summary.high).toBe(high);
    expect(raw.summary.medium).toBe(medium);
  });
});

// ── Planted key never appears ─────────────────────────────────────────────────

describe("writeReport: planted key absent from output", () => {
  const PLANTED_KEY = "FAKE-PLANTED-TEST-KEY-7d3f9a1b5c8e2046f1a2b3c4d5e6f708";

  it("planted key does not appear in report.json", () => {
    const report = makeValidReport();
    const { jsonPath } = writeReport(report, tmpRoot);
    const content = fs.readFileSync(jsonPath, "utf8");
    expect(content).not.toContain(PLANTED_KEY);
  });

  it("planted key does not appear in report.md", () => {
    const report = makeValidReport();
    const { mdPath } = writeReport(report, tmpRoot);
    const content = fs.readFileSync(mdPath, "utf8");
    expect(content).not.toContain(PLANTED_KEY);
  });
});

// ── Markdown ordering ─────────────────────────────────────────────────────────

describe("renderMarkdown: section ordering", () => {
  it("Checked appears before Not checked, which appears before Findings", () => {
    const report = Report.parse(makeReportWithFindings());
    const md = renderMarkdown(report);

    const checkedIdx = md.indexOf("## Checked");
    const notCheckedIdx = md.indexOf("## Not checked");
    const findingsIdx = md.indexOf("## Findings");

    expect(checkedIdx).toBeGreaterThan(-1);
    expect(notCheckedIdx).toBeGreaterThan(checkedIdx);
    expect(findingsIdx).toBeGreaterThan(notCheckedIdx);
  });

  it("zero-finding report uses honest wording 'No findings from the checks run'", () => {
    const report = Report.parse(makeValidReport());
    const md = renderMarkdown(report);
    expect(md).toContain("No findings from the checks run");
  });

  it("zero-finding report does not contain forbidden wording", () => {
    const report = Report.parse(makeValidReport());
    const md = renderMarkdown(report).toLowerCase();
    expect(md).not.toContain("no vulnerabilities");
    expect(md).not.toContain("all clear");
    expect(md).not.toContain("passed security");
  });

  it("not_checked entry appears in Not checked section", () => {
    const runId = newRunId();
    const reportObj = buildReport({
      runId,
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      toolsRun: [{ tool: "gitleaks", version: "8.30.1", duration_ms: 50, exit: null }],
      notChecked: [{ what: "gitleaks", reason: "binary not found" }],
      findings: [],
    });
    const report = Report.parse(reportObj);
    const md = renderMarkdown(report);
    expect(md).toContain("binary not found");
    // Confirm it's in the Not checked section (before Findings)
    const notCheckedIdx = md.indexOf("## Not checked");
    const findingsIdx = md.indexOf("## Findings");
    const reasonIdx = md.indexOf("binary not found");
    expect(reasonIdx).toBeGreaterThan(notCheckedIdx);
    expect(reasonIdx).toBeLessThan(findingsIdx);
  });

  it("findings include file, line, rule_id, severity", () => {
    const report = Report.parse(makeReportWithFindings());
    const md = renderMarkdown(report);
    expect(md).toContain("src/config.js");
    expect(md).toContain("generic-api-key");
    expect(md).toContain("no-auth-route-handler");
    expect(md).toContain("routes/admin.js");
  });
});

// ── readReport round-trip ─────────────────────────────────────────────────────

describe("readReport: round-trip", () => {
  it("reads back the same report that was written", () => {
    const report = makeValidReport();
    const { jsonPath } = writeReport(report, tmpRoot);
    const runId = report.run_id;

    const read = readReport(runId, tmpRoot);
    expect(read).not.toBeNull();
    expect(read?.run_id).toBe(runId);
    expect(read?.schema_version).toBe("1.0.0");
  });

  it("returns null for a run_id that does not exist", () => {
    const result = readReport("does-not-exist-xyz", tmpRoot);
    expect(result).toBeNull();
  });
});

// ── Integration: run against testset apps ────────────────────────────────────

describe("report integration: testset app-01-secrets (opengrep rules)", () => {
  const opengrepBin = path.join(repoRoot, "tools", "bin", "opengrep.exe");
  const hasOpengrep = fs.existsSync(opengrepBin);

  it.skipIf(!hasOpengrep)(
    "scan produces a valid report.json with findings from app-01",
    async () => {
      const { runOpengrep } = await import("../src/scanners/opengrep.js");
      const { buildReport, newRunId } = await import("../src/normalize.js");

      const app01 = path.join(repoRoot, "testset", "app-01-secrets");
      const credRule = path.join(repoRoot, "rules", "hardcoded-credentials.yaml");
      const runId = newRunId();

      const result = await runOpengrep({
        scanPath: app01,
        runId,
        opengrepBin,
        rulesPath: credRule,
        root: repoRoot,
      });

      const reportObj = buildReport({
        runId,
        startedAt: new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        toolsRun: [result.toolRun],
        notChecked: result.notChecked ? [result.notChecked] : [],
        findings: result.findings,
      });

      const { jsonPath, mdPath } = writeReport(reportObj, tmpRoot);

      // report.json passes schema
      const raw = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as unknown;
      expect(() => Report.parse(raw)).not.toThrow();

      // planted key absent from both files
      const PLANTED_KEY = "FAKE-PLANTED-TEST-KEY-7d3f9a1b5c8e2046f1a2b3c4d5e6f708";
      expect(fs.readFileSync(jsonPath, "utf8")).not.toContain(PLANTED_KEY);
      expect(fs.readFileSync(mdPath, "utf8")).not.toContain(PLANTED_KEY);

      // md has correct ordering
      const md = fs.readFileSync(mdPath, "utf8");
      expect(md.indexOf("## Checked")).toBeLessThan(md.indexOf("## Not checked"));
      expect(md.indexOf("## Not checked")).toBeLessThan(md.indexOf("## Findings"));
    },
    30_000,
  );
});
