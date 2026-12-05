import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  Category,
  Confidence,
  Finding,
  NotChecked,
  RelPath,
  Report,
  SCHEMA_VERSION,
  Severity,
  ToolRun,
} from "../src/index.js";

const fixturesDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "fixtures",
);

const loadFixture = (name: string): unknown =>
  JSON.parse(readFileSync(path.join(fixturesDir, name), "utf8"));

const parseReport = (name: string) => Report.safeParse(loadFixture(name));

type ParseFail = {
  success: false;
  error: { issues: { path: PropertyKey[]; message: string }[] };
};

const issueText = (result: ParseFail): string =>
  result.error.issues
    .map((i) => `${i.path.join(".")}: ${i.message}`)
    .join(" | ");

describe("SCHEMA_VERSION", () => {
  it("is 1.0.0", () => {
    expect(SCHEMA_VERSION).toBe("1.0.0");
  });
});

describe("scalar schemas", () => {
  it("accepts the documented enum values", () => {
    expect(Severity.options).toEqual(["critical", "high", "medium", "low", "info"]);
    expect(Category.options).toEqual([
      "secrets",
      "auth",
      "rate_limit",
      "dependency",
      "config",
    ]);
    expect(Confidence.options).toEqual(["high", "medium", "low"]);
  });

  it("RelPath rejects absolute paths, drive letters, and .. segments", () => {
    expect(RelPath.safeParse("src/a.js").success).toBe(true);
    expect(RelPath.safeParse("src/b/c.js").success).toBe(true);
    for (const bad of [
      "/etc/passwd",
      "\\server\\share",
      "C:\\Users\\x",
      "c:/tmp",
      "src/../config.js",
    ]) {
      expect(RelPath.safeParse(bad).success).toBe(false);
    }
  });
});

describe("valid fixtures parse", () => {
  it("report.findings.json: >=8 findings, all severities, >=4 categories", () => {
    const r = parseReport("report.findings.json");
    expect(r.success).toBe(true);
    if (!r.success) return;
    const severities = new Set(r.data.findings.map((f) => f.severity));
    const categories = new Set(r.data.findings.map((f) => f.category));
    expect(r.data.findings.length).toBeGreaterThanOrEqual(8);
    expect(severities).toEqual(
      new Set(["critical", "high", "medium", "low", "info"]),
    );
    expect(categories.size).toBeGreaterThanOrEqual(4);
  });

  it("report.no-findings.json: zero findings with non-empty not_checked", () => {
    const r = parseReport("report.no-findings.json");
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.findings).toHaveLength(0);
    expect(r.data.not_checked.length).toBeGreaterThan(0);
    expect(r.data.tools_run.length).toBeGreaterThan(0);
    expect(r.data.summary).toEqual({
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      info: 0,
    });
  });

  it("report.tool-failed.json: timed-out tool appears in not_checked", () => {
    const r = parseReport("report.tool-failed.json");
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.not_checked.some((n) => /timed out/i.test(n.reason))).toBe(true);
    expect(r.data.tools_run.every((t) => t.tool !== "opengrep")).toBe(true);
  });

  it("report.large.json: 600 findings with a matching summary", () => {
    const r = parseReport("report.large.json");
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.findings).toHaveLength(600);
    for (const sev of ["critical", "high", "medium", "low", "info"] as const) {
      const actual = r.data.findings.filter((f) => f.severity === sev).length;
      expect(r.data.summary[sev]).toBe(actual);
    }
  });
});

describe("invalid fixtures are rejected for the right reason", () => {
  it("invalid.absolute-path.json: file must be relative", () => {
    const r = parseReport("invalid.absolute-path.json");
    expect(r.success).toBe(false);
    if (r.success) return;
    const text = issueText(r as ParseFail);
    expect(text).toContain("findings.0.file");
    expect(text).toMatch(/absolute path|relative path/i);
  });

  it("invalid.unknown-field.json: strict mode rejects the extra field", () => {
    const r = parseReport("invalid.unknown-field.json");
    expect(r.success).toBe(false);
    if (r.success) return;
    const text = issueText(r as ParseFail);
    expect(text).toContain("findings.0");
    expect(text).toMatch(/verified_by/);
    expect(text).toMatch(/unrecognized|unknown/i);
  });

  it("invalid.long-excerpt.json: excerpt exceeds 200 characters", () => {
    const r = parseReport("invalid.long-excerpt.json");
    expect(r.success).toBe(false);
    if (r.success) return;
    const text = issueText(r as ParseFail);
    expect(text).toContain("findings.0.evidence.excerpt");
    expect(text).toMatch(/200/);
  });

  it("invalid.summary-mismatch.json: summary counts differ from findings", () => {
    const r = parseReport("invalid.summary-mismatch.json");
    expect(r.success).toBe(false);
    if (r.success) return;
    const text = issueText(r as ParseFail);
    expect(text).toContain("summary.critical");
    expect(text).toMatch(/summary mismatch/i);
  });
});

describe("schema-level invariants", () => {
  const baseFinding = {
    id: "f-001",
    run_id: "run-x",
    tool: "gitleaks",
    rule_id: "r",
    category: "secrets",
    severity: "critical",
    confidence: "high",
    file: "a.js",
    line: 1,
    message: "m",
    evidence: { excerpt: "e", repro: "r" },
    status: "open",
  };

  const baseReport = (overrides: Record<string, unknown>) => ({
    schema_version: "1.0.0",
    run_id: "run-x",
    started_at: "t0",
    finished_at: "t1",
    root: ".",
    tools_run: [
      { tool: "gitleaks", version: "8.30.1", duration_ms: 1, exit: 1 },
    ],
    not_checked: [],
    findings: [baseFinding],
    summary: { critical: 1, high: 0, medium: 0, low: 0, info: 0 },
    ...overrides,
  });

  it("rejects a summary that does not match the findings counts", () => {
    const r = Report.safeParse(
      baseReport({
        summary: { critical: 2, high: 0, medium: 0, low: 0, info: 0 },
      }),
    );
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(issueText(r as ParseFail)).toMatch(/summary mismatch/i);
    }
  });

  it("rejects an empty tools_run even with zero findings", () => {
    const r = Report.safeParse(
      baseReport({
        tools_run: [],
        findings: [],
        summary: { critical: 0, high: 0, medium: 0, low: 0, info: 0 },
      }),
    );
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(issueText(r as ParseFail)).toContain("tools_run");
    }
  });

  it("accepts zero findings when tools_run and not_checked are present", () => {
    const r = Report.safeParse(
      baseReport({
        findings: [],
        not_checked: [{ what: "x", reason: "y" }],
        summary: { critical: 0, high: 0, medium: 0, low: 0, info: 0 },
      }),
    );
    expect(r.success).toBe(true);
  });

  it("rejects an unknown top-level field (strict)", () => {
    const r = Report.safeParse(baseReport({ extra: 1 }));
    expect(r.success).toBe(false);
  });
});

describe("sub-schema strictness", () => {
  it("Finding, ToolRun, NotChecked reject unknown fields", () => {
    expect(
      Finding.safeParse({
        ...{
          id: "f",
          run_id: "r",
          tool: "t",
          rule_id: "r",
          category: "auth",
          severity: "low",
          confidence: "low",
          file: "a.js",
          line: null,
          message: "m",
          evidence: { excerpt: "e", repro: "r" },
          status: "open",
        },
        nope: 1,
      }).success,
    ).toBe(false);
    expect(
      ToolRun.safeParse({
        tool: "t",
        version: "1",
        duration_ms: 0,
        exit: 0,
        x: 1,
      }).success,
    ).toBe(false);
    expect(NotChecked.safeParse({ what: "w", reason: "r", x: 1 }).success).toBe(
      false,
    );
  });
});
