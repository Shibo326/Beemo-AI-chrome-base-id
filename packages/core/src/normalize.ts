import { randomUUID } from "node:crypto";
import type { Finding, NotChecked, ToolRun } from "@beemo/schemas";
import { SCHEMA_VERSION } from "@beemo/schemas";

export { SCHEMA_VERSION };

/**
 * Build a summary object by counting findings by severity.
 * Summary counts are always computed from the findings array — never accepted
 * from a scanner or caller.
 */
export function buildSummary(findings: Finding[]): {
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
} {
  const counts: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const f of findings) {
    counts[f.severity]++;
  }
  return counts as { critical: number; high: number; medium: number; low: number; info: number };
}

/**
 * Generate a stable finding id from run_id + tool + rule + file + line.
 * Uses a simple deterministic string rather than random so the same finding
 * in two runs gets the same id when deduplicating.
 */
export function findingId(runId: string, tool: string, ruleId: string, file: string, line: number | null): string {
  const base = `${runId}:${tool}:${ruleId}:${file}:${line ?? "null"}`;
  // Use a hash-like truncated form for readability
  let h = 5381;
  for (let i = 0; i < base.length; i++) {
    h = ((h << 5) + h) ^ base.charCodeAt(i);
    h = h >>> 0; // keep unsigned 32-bit
  }
  return `${tool.slice(0, 8)}-${h.toString(16).padStart(8, "0")}`;
}

/**
 * Generate a new run id (UUID v4).
 */
export function newRunId(): string {
  return randomUUID();
}

/**
 * Build a minimal Report-compatible object (without schema_version validation).
 * The caller should validate with the Report schema before writing to disk.
 */
export function buildReport(params: {
  runId: string;
  startedAt: string;
  finishedAt: string;
  toolsRun: ToolRun[];
  notChecked: NotChecked[];
  findings: Finding[];
}) {
  return {
    schema_version: SCHEMA_VERSION,
    run_id: params.runId,
    started_at: params.startedAt,
    finished_at: params.finishedAt,
    root: "." as const,
    tools_run: params.toolsRun,
    not_checked: params.notChecked,
    findings: params.findings,
    summary: buildSummary(params.findings),
  };
}
