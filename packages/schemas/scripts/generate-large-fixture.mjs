// Generates fixtures/report.large.json (600 findings, performance/paging fixture).
// Synthetic content only; no real secrets. Run: node packages/schemas/scripts/generate-large-fixture.mjs
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const SEVERITIES = ["critical", "high", "medium", "low", "info"];
const CATEGORIES = ["secrets", "auth", "rate_limit", "dependency", "config"];
const CONFIDENCES = ["high", "medium", "low"];
const TOOLS = [
  { tool: "gitleaks", version: "8.30.1", duration_ms: 9400, exit: 1 },
  { tool: "opengrep", version: "2.0.0", duration_ms: 21000, exit: 0 },
  { tool: "npm-audit", version: "10.9.0", duration_ms: 6800, exit: 0 },
];

const TOTAL = 600;
const runId = "run-20261205-180000";
const counts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
const findings = [];

for (let i = 0; i < TOTAL; i++) {
  const severity = SEVERITIES[i % SEVERITIES.length];
  counts[severity] += 1;
  findings.push({
    id: `f-${String(i + 1).padStart(4, "0")}`,
    run_id: runId,
    tool: TOOLS[i % TOOLS.length].tool,
    rule_id: `rule-${i % 37}`,
    category: CATEGORIES[i % CATEGORIES.length],
    severity,
    confidence: CONFIDENCES[i % CONFIDENCES.length],
    file: `testset/app-${String((i % 5) + 1).padStart(2, "0")}/src/file-${i % 40}.js`,
    line: (i % 200) + 1,
    message: `Synthetic finding ${i + 1} for the large fixture (no real issue)`,
    evidence: {
      excerpt: `synthetic-excerpt-${i + 1} [REDACTED:token]`,
      repro: `tool run ${i % 37}`,
    },
    status: i % 17 === 0 ? "baseline" : i % 29 === 0 ? "suppressed" : "open",
  });
}

const report = {
  schema_version: "1.0.0",
  run_id: runId,
  started_at: "2026-12-05T18:00:00Z",
  finished_at: "2026-12-05T18:03:10Z",
  root: ".",
  tools_run: TOOLS,
  not_checked: [
    { what: "node_modules directory", reason: "skipped by root jail policy" },
  ],
  findings,
  summary: counts,
};

const out = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "fixtures",
  "report.large.json",
);
await writeFile(out, JSON.stringify(report, null, 2) + "\n", "utf8");
console.error(`wrote ${out} with ${TOTAL} findings`);
