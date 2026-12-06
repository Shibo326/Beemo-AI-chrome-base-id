/**
 * Beemo Crew MCP server — six read-only tools over stdio.
 *
 * Tools:
 *   scan_secrets(path?)           — run gitleaks on path/root
 *   scan_code_rules(path?, ruleset) — run opengrep with our own rules
 *   scan_dependencies(path?)      — run npm audit
 *   run_all(path?)                — run all three scanners
 *   get_report(run_id)            — retrieve a stored report by run id
 *   list_not_checked(run_id)      — list not-checked entries for a run id
 *
 * No tool writes to the file system or the user's project.
 * All paths pass through the root jail before use.
 * All logs go to stderr.
 */

import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod/v4";
import {
  handleScanSecrets,
  handleScanCodeRules,
  handleScanDependencies,
  handleRunAll,
  handleGetReport,
  handleListNotChecked,
  handleRouteLLM,
  handleGetQuotaStatus,
  handleListRoutingRules,
  RouteLLMInputSchema,
  GetQuotaStatusInputSchema,
  ListRoutingRulesInputSchema,
} from "./tools.js";

export const MCP_SERVER_VERSION = "0.1.0";

/** Create and configure the McpServer instance. */
function createServer(): McpServer {
  const server = new McpServer(
    { name: "crew-tools", version: MCP_SERVER_VERSION },
    { capabilities: { tools: {} } },
  );

  // ── scan_secrets ──────────────────────────────────────────────────────────
  server.registerTool(
    "scan_secrets",
    {
      description:
        "Run Gitleaks on the target path and return a JSON report of potential secrets found. " +
        "Returns not_checked when Gitleaks is unavailable. " +
        "NEVER infer clean from an empty findings list — always read not_checked first.",
      inputSchema: z.object({
        path: z
          .string()
          .optional()
          .describe("Relative path within the project root to scan. Defaults to the full project root."),
      }),
    },
    async (args) => {
      try {
        const { text } = await handleScanSecrets(args);
        return { content: [{ type: "text" as const, text }] };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        process.stderr.write(`[beemo:scan_secrets] error: ${msg}\n`);
        return { isError: true, content: [{ type: "text" as const, text: `Error: ${msg}` }] };
      }
    },
  );

  // ── scan_code_rules ───────────────────────────────────────────────────────
  server.registerTool(
    "scan_code_rules",
    {
      description:
        "Run Opengrep with our own YAML rules on the target path. " +
        "ruleset='api' checks for missing auth and rate limiting. " +
        "ruleset='security' checks for hardcoded credentials in config. " +
        "Returns not_checked when Opengrep is unavailable.",
      inputSchema: z.object({
        path: z
          .string()
          .optional()
          .describe("Relative path within the project root to scan."),
        ruleset: z
          .enum(["api", "security"])
          .describe("Which rule set to apply: 'api' or 'security'."),
      }),
    },
    async (args) => {
      try {
        const { text } = await handleScanCodeRules(args);
        return { content: [{ type: "text" as const, text }] };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        process.stderr.write(`[beemo:scan_code_rules] error: ${msg}\n`);
        return { isError: true, content: [{ type: "text" as const, text: `Error: ${msg}` }] };
      }
    },
  );

  // ── scan_dependencies ─────────────────────────────────────────────────────
  server.registerTool(
    "scan_dependencies",
    {
      description:
        "Run npm audit on the target path and return dependency advisories as a JSON report. " +
        "Returns not_checked when npm is unavailable or the directory has no package.json.",
      inputSchema: z.object({
        path: z
          .string()
          .optional()
          .describe("Relative path within the project root to scan."),
      }),
    },
    async (args) => {
      try {
        const { text } = await handleScanDependencies(args);
        return { content: [{ type: "text" as const, text }] };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        process.stderr.write(`[beemo:scan_dependencies] error: ${msg}\n`);
        return { isError: true, content: [{ type: "text" as const, text: `Error: ${msg}` }] };
      }
    },
  );

  // ── run_all ───────────────────────────────────────────────────────────────
  server.registerTool(
    "run_all",
    {
      description:
        "Run all three scanners (secrets, code rules, dependencies) on the target path and return a combined JSON report. " +
        "Tools that cannot run appear in not_checked — read that section before concluding anything about coverage.",
      inputSchema: z.object({
        path: z
          .string()
          .optional()
          .describe("Relative path within the project root to scan."),
      }),
    },
    async (args) => {
      try {
        const { text } = await handleRunAll(args);
        return { content: [{ type: "text" as const, text }] };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        process.stderr.write(`[beemo:run_all] error: ${msg}\n`);
        return { isError: true, content: [{ type: "text" as const, text: `Error: ${msg}` }] };
      }
    },
  );

  // ── get_report ────────────────────────────────────────────────────────────
  server.registerTool(
    "get_report",
    {
      description:
        "Retrieve the full JSON report for a completed scan run by its run_id. " +
        "Returns an error if no report exists for the given run_id.",
      inputSchema: z.object({
        run_id: z
          .string()
          .min(1)
          .describe("The run_id returned by a previous scan tool call."),
      }),
    },
    (args) => {
      try {
        const { text } = handleGetReport(args);
        return { content: [{ type: "text" as const, text }] };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { isError: true, content: [{ type: "text" as const, text: `Error: ${msg}` }] };
      }
    },
  );

  // ── list_not_checked ──────────────────────────────────────────────────────
  server.registerTool(
    "list_not_checked",
    {
      description:
        "List the not_checked entries for a scan run by its run_id. " +
        "A not_checked entry means a tool could not run — unknown does not mean safe.",
      inputSchema: z.object({
        run_id: z
          .string()
          .min(1)
          .describe("The run_id returned by a previous scan tool call."),
      }),
    },
    (args) => {
      try {
        const { text } = handleListNotChecked(args);
        return { content: [{ type: "text" as const, text }] };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { isError: true, content: [{ type: "text" as const, text: `Error: ${msg}` }] };
      }
    },
  );

  // ── route_llm ─────────────────────────────────────────────────────────────
  server.registerTool(
    "route_llm",
    {
      description:
        "Send a prompt to the best available LLM, chosen by task type, budget, and quota. " +
        "Returns the response, the model used, and the routing decision explaining why that model was picked. " +
        "Requires at least one provider API key set in .env.",
      inputSchema: RouteLLMInputSchema,
    },
    async (args) => {
      try {
        const { text } = await handleRouteLLM(args);
        return { content: [{ type: "text" as const, text }] };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        process.stderr.write(`[beemo:route_llm] error: ${msg}\n`);
        return { isError: true, content: [{ type: "text" as const, text: `Error: ${msg}` }] };
      }
    },
  );

  // ── get_quota_status ──────────────────────────────────────────────────────
  server.registerTool(
    "get_quota_status",
    {
      description:
        "List all LLM providers, which are available (API key set), and their models. " +
        "Providers without an API key appear in not_checked. Never returns API key values.",
      inputSchema: GetQuotaStatusInputSchema,
    },
    (args) => {
      try {
        const { text } = handleGetQuotaStatus(args as Record<string, never>);
        return { content: [{ type: "text" as const, text }] };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { isError: true, content: [{ type: "text" as const, text: `Error: ${msg}` }] };
      }
    },
  );

  // ── list_routing_rules ────────────────────────────────────────────────────
  server.registerTool(
    "list_routing_rules",
    {
      description:
        "List the default task-to-model routing rules: for each task type, which model is preferred and why.",
      inputSchema: ListRoutingRulesInputSchema,
    },
    (args) => {
      try {
        const { text } = handleListRoutingRules(args as Record<string, never>);
        return { content: [{ type: "text" as const, text }] };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { isError: true, content: [{ type: "text" as const, text: `Error: ${msg}` }] };
      }
    },
  );

  return server;
}

// Serve over stdio when this module is the entry point
serveStdio(() => createServer());
