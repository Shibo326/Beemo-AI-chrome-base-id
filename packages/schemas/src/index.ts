import { z } from "zod";

/**
 * Shared report schemas (contract-phase1.md section 3).
 * Every object is .strict(): unknown fields are rejected.
 */
export const SCHEMA_VERSION = "1.0.0";

export const Severity = z.enum(["critical", "high", "medium", "low", "info"]);
export type Severity = z.infer<typeof Severity>;

export const Category = z.enum([
  "secrets",
  "auth",
  "rate_limit",
  "dependency",
  "config",
]);
export type Category = z.infer<typeof Category>;

export const Confidence = z.enum(["high", "medium", "low"]);
export type Confidence = z.infer<typeof Confidence>;

/**
 * Relative path only: no leading "/" or "\", no drive letters, no UNC paths,
 * no ".." segments. 1-512 characters.
 */
export const RelPath = z
  .string()
  .min(1)
  .max(512)
  .refine(
    (p) =>
      !p.startsWith("/") &&
      !p.startsWith("\\") &&
      !/^[a-zA-Z]:/.test(p) &&
      !p.split(/[\\/]/).includes(".."),
    "file must be a relative path (absolute path or drive letter not allowed, and '..' segments are not allowed)",
  );
export type RelPath = z.infer<typeof RelPath>;

export const Finding = z
  .object({
    id: z.string().min(1),
    run_id: z.string().min(1),
    tool: z.string().min(1),
    rule_id: z.string().min(1),
    category: Category,
    severity: Severity,
    confidence: Confidence,
    file: RelPath,
    line: z.number().int().positive().nullable(),
    message: z.string().max(300),
    evidence: z
      .object({
        excerpt: z.string().max(200, "excerpt must be at most 200 characters"),
        repro: z.string().max(300),
      })
      .strict(),
    status: z.enum(["open", "baseline", "suppressed"]),
  })
  .strict();
export type Finding = z.infer<typeof Finding>;

export const ToolRun = z
  .object({
    tool: z.string().min(1),
    version: z.string().min(1),
    duration_ms: z.number().int().min(0),
    exit: z.number().int().nullable(),
  })
  .strict();
export type ToolRun = z.infer<typeof ToolRun>;

export const NotChecked = z
  .object({
    what: z.string().min(1),
    reason: z.string().min(1),
  })
  .strict();
export type NotChecked = z.infer<typeof NotChecked>;

const Summary = z
  .object({
    critical: z.number().int().min(0),
    high: z.number().int().min(0),
    medium: z.number().int().min(0),
    low: z.number().int().min(0),
    info: z.number().int().min(0),
  })
  .strict();
export type Summary = z.infer<typeof Summary>;

export const Report = z
  .object({
    schema_version: z.literal(SCHEMA_VERSION),
    run_id: z.string().min(1),
    started_at: z.string().min(1),
    finished_at: z.string().min(1),
    root: z.literal("."),
    tools_run: z
      .array(ToolRun)
      .min(
        1,
        "tools_run must list every tool attempt, even when there are zero findings",
      ),
    not_checked: z.array(NotChecked),
    findings: z.array(Finding),
    summary: Summary,
  })
  .strict()
  .superRefine((report, ctx) => {
    for (const sev of ["critical", "high", "medium", "low", "info"] as const) {
      const actual = report.findings.filter((f) => f.severity === sev).length;
      if (report.summary[sev] !== actual) {
        ctx.addIssue({
          code: "custom",
          path: ["summary", sev],
          message: `summary mismatch: summary.${sev}=${report.summary[sev]} but findings contain ${actual} ${sev} finding(s)`,
        });
      }
    }
  });
export type Report = z.infer<typeof Report>;
