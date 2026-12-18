// scripts/baseline.ts
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { Report } from '@beemo/schemas';

const runId = process.argv[2];
if (!runId) {
  process.stderr.write('Usage: npx tsx scripts/baseline.ts <run_id>\n');
  process.exit(1);
}

const root = process.cwd();
const reportPath = path.join(root, '.crew', 'reports', runId, 'report.json');

let raw: string;
try {
  raw = readFileSync(reportPath, 'utf8');
} catch {
  process.stderr.write(`Error: report not found at ${reportPath}\n`);
  process.exit(1);
}

const report = Report.parse(JSON.parse(raw));

const baseline = {
  created_at: new Date().toISOString(),
  source_run_id: runId,
  accepted_findings: report.findings.map((f) => ({
    rule_id: f.rule_id,
    file: f.file,
    line: f.line,
    category: f.category,
    severity: f.severity,
  })),
};

const beemoDir = path.join(root, '.beemo');
mkdirSync(beemoDir, { recursive: true });
const baselinePath = path.join(beemoDir, 'baseline.json');
writeFileSync(baselinePath, JSON.stringify(baseline, null, 2), 'utf8');

process.stdout.write(`Baseline saved: ${baseline.accepted_findings.length} accepted finding(s)\n`);
process.stdout.write(`File: ${baselinePath}\n`);
process.stdout.write('Future scans will only report findings not in this baseline.\n');
