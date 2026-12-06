import type { Report } from "@beemo/schemas";

/**
 * Render a validated Report as a Markdown document.
 *
 * Layout (contract §3 + B7 requirement):
 *   1. Header with run metadata
 *   2. Checked section  — tools that ran successfully
 *   3. Not Checked section — tools that could not run  ← BEFORE findings
 *   4. Findings (or the honest zero-finding message)
 *   5. Summary counts
 *
 * Forbidden wording: secure, safe, protected, no vulnerabilities,
 *   all clear, passed security.  Never used here.
 */
export function renderMarkdown(report: Report): string {
  const lines: string[] = [];

  // ── Header ──────────────────────────────────────────────────────────────
  lines.push(`# Beemo Crew Report`);
  lines.push(``);
  lines.push(`**Run ID:** \`${report.run_id}\``);
  lines.push(`**Started:** ${report.started_at}`);
  lines.push(`**Finished:** ${report.finished_at}`);
  lines.push(`**Schema version:** ${report.schema_version}`);
  lines.push(``);

  // ── Checked ─────────────────────────────────────────────────────────────
  lines.push(`## Checked`);
  lines.push(``);
  if (report.tools_run.length === 0) {
    lines.push(`No tools ran for this scan.`);
  } else {
    for (const t of report.tools_run) {
      const exitStr = t.exit !== null ? `exit ${t.exit}` : `no exit (failed to run)`;
      lines.push(`- **${t.tool}** v${t.version} — ${t.duration_ms} ms — ${exitStr}`);
    }
  }
  lines.push(``);

  // ── Not checked ─────────────────────────────────────────────────────────
  lines.push(`## Not checked`);
  lines.push(``);
  if (report.not_checked.length === 0) {
    lines.push(`All attempted checks produced a result.`);
  } else {
    for (const nc of report.not_checked) {
      lines.push(`- **${nc.what}**: ${nc.reason}`);
    }
  }
  lines.push(``);

  // ── Findings ─────────────────────────────────────────────────────────────
  lines.push(`## Findings`);
  lines.push(``);

  if (report.findings.length === 0) {
    // Honest zero-finding wording per contract §1 and B7
    lines.push(`No findings from the checks run`);
    lines.push(``);
    lines.push(`**Tools run:** ${report.tools_run.map((t) => t.tool).join(", ") || "none"}`);
    lines.push(``);
    if (report.not_checked.length > 0) {
      lines.push(`**Not checked:** ${report.not_checked.map((nc) => nc.what).join(", ")}`);
      lines.push(``);
      lines.push(
        `> **Coverage note:** ${report.not_checked.length} check(s) did not run — ` +
          `see the Not Checked section above. Unknown does not mean clear.`,
      );
    }
  } else {
    // Group by severity for readability
    const order: Array<Report["findings"][number]["severity"]> = [
      "critical",
      "high",
      "medium",
      "low",
      "info",
    ];
    for (const sev of order) {
      const sevFindings = report.findings.filter((f) => f.severity === sev);
      if (sevFindings.length === 0) continue;

      lines.push(`### ${capitalize(sev)} (${sevFindings.length})`);
      lines.push(``);

      for (const f of sevFindings) {
        lines.push(`#### \`${f.id}\``);
        lines.push(``);
        lines.push(`| Field | Value |`);
        lines.push(`|-------|-------|`);
        lines.push(`| File  | \`${f.file}\` |`);
        lines.push(`| Line  | ${f.line ?? "—"} |`);
        lines.push(`| Tool  | ${f.tool} |`);
        lines.push(`| Rule  | \`${f.rule_id}\` |`);
        lines.push(`| Category | ${f.category} |`);
        lines.push(`| Confidence | ${f.confidence} |`);
        lines.push(`| Status | ${f.status} |`);
        lines.push(``);
        lines.push(`**Message:** ${f.message}`);
        lines.push(``);
        if (f.evidence.excerpt) {
          lines.push(`**Evidence excerpt (redacted):**`);
          lines.push(`\`\`\``);
          lines.push(f.evidence.excerpt);
          lines.push(`\`\`\``);
          lines.push(``);
        }
        lines.push(`**Repro command:**`);
        lines.push(`\`\`\``);
        lines.push(f.evidence.repro);
        lines.push(`\`\`\``);
        lines.push(``);
      }
    }
  }

  // ── Summary counts ───────────────────────────────────────────────────────
  const { critical, high, medium, low, info } = report.summary;
  const total = critical + high + medium + low + info;
  lines.push(`## Summary`);
  lines.push(``);
  lines.push(`| Severity | Count |`);
  lines.push(`|----------|-------|`);
  lines.push(`| Critical | ${critical} |`);
  lines.push(`| High     | ${high} |`);
  lines.push(`| Medium   | ${medium} |`);
  lines.push(`| Low      | ${low} |`);
  lines.push(`| Info     | ${info} |`);
  lines.push(`| **Total**| **${total}** |`);
  lines.push(``);

  return lines.join("\n");
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
