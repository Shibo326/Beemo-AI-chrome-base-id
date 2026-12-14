/**
 * B7 report-writer tests (fixture-based).
 *
 * Verifies:
 * 1. report.findings.json fixture → writeReport → report.json re-parses through Report schema
 * 2. report.md contains ## Checked before ## Findings
 * 3. report.md contains ## Not Checked before ## Findings
 * 4. None of the forbidden words appear in report.md
 * 5. report.no-findings.json fixture → report.md contains 'No findings from the checks run'
 *
 * Output always goes to os.tmpdir() — never to .crew/.
 */

import { describe, expect, it, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Report } from "@beemo/schemas";
import { writeReport } from "../src/report/writer.js";

const __dir = path.dirname(fileURLToPath(import.meta.url));
const fixturesDir = path.resolve(__dir, "../../schemas/fixtures");

let tmpDir: string;

beforeAll(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "beemo-rw-test-"));
});

afterAll(() => {
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* best-effort */ }
});

const FORBIDDEN = ["secure", "safe", "protected", "no vulnerabilities", "all clear", "passed security"];

// ── 1 & 2 & 3 & 4: report.findings.json fixture ──────────────────────────────

describe("report-writer: report.findings.json fixture", () => {
  let jsonPath: string;
  let mdPath: string;

  beforeAll(() => {
    const raw = JSON.parse(fs.readFileSync(path.join(fixturesDir, "report.findings.json"), "utf8")) as unknown;
    const result = writeReport(raw, tmpDir);
    jsonPath = result.jsonPath;
    mdPath = result.mdPath;
  });

  it("report.json re-parses through Report schema", () => {
    const raw = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as unknown;
    expect(() => Report.parse(raw)).not.toThrow();
  });

  it("report.md contains ## Checked before ## Findings", () => {
    const md = fs.readFileSync(mdPath, "utf8");
    const checkedIdx = md.indexOf("## Checked");
    const findingsIdx = md.indexOf("## Findings");
    expect(checkedIdx).toBeGreaterThan(-1);
    expect(findingsIdx).toBeGreaterThan(-1);
    expect(checkedIdx).toBeLessThan(findingsIdx);
  });

  it("report.md contains ## Not Checked before ## Findings", () => {
    const md = fs.readFileSync(mdPath, "utf8");
    const notCheckedIdx = md.indexOf("## Not Checked");
    const findingsIdx = md.indexOf("## Findings");
    expect(notCheckedIdx).toBeGreaterThan(-1);
    expect(findingsIdx).toBeGreaterThan(-1);
    expect(notCheckedIdx).toBeLessThan(findingsIdx);
  });

  it("report.md contains none of the forbidden words", () => {
    const md = fs.readFileSync(mdPath, "utf8").toLowerCase();
    for (const word of FORBIDDEN) {
      expect(md, `forbidden word "${word}" found in report.md`).not.toContain(word.toLowerCase());
    }
  });
});

// ── 5: report.no-findings.json fixture ───────────────────────────────────────

describe("report-writer: report.no-findings.json fixture", () => {
  it("report.md contains 'No findings from the checks run'", () => {
    const raw = JSON.parse(fs.readFileSync(path.join(fixturesDir, "report.no-findings.json"), "utf8")) as unknown;
    const { mdPath } = writeReport(raw, tmpDir);
    const md = fs.readFileSync(mdPath, "utf8");
    expect(md).toContain("No findings from the checks run");
  });
});
