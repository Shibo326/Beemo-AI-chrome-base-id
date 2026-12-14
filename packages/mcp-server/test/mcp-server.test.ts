/**
 * Headless JSON-RPC tests for the MCP server.
 *
 * Spawns "node packages/mcp-server/dist/index.js" with CREW_ROOT pointing
 * at a temp directory, speaks raw JSON-RPC over stdio, and verifies:
 *   (a) initialize + tools/list returns exactly 6 tools
 *   (b) .env file contents never appear in any tool response
 *   (c) absolute path is rejected (jail violation returns error)
 *   (d) '..' path is rejected (jail violation returns error)
 *   (e) get_report for a missing run_id returns an error
 *   (f) scan_secrets returns a valid JSON report (not_checked when no binary)
 */

import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dir, "../../..");
const serverScript = path.join(repoRoot, "packages", "mcp-server", "dist", "index.js");

// ── JSON-RPC helpers ─────────────────────────────────────────────────────────

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id: number;
  method: string;
  params?: Record<string, unknown>;
}

interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: number;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

class McpClient {
  private proc: ChildProcess;
  private buf = "";
  private pending = new Map<number, (r: JsonRpcResponse) => void>();
  private nextId = 1;
  private ready = false;

  constructor(env: Record<string, string>) {
    this.proc = spawn("node", [serverScript], {
      env: { ...process.env, ...env },
      stdio: ["pipe", "pipe", "pipe"],
    });
    this.proc.stdout?.on("data", (chunk: Buffer) => {
      this.buf += chunk.toString();
      const lines = this.buf.split("\n");
      this.buf = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const msg = JSON.parse(trimmed) as JsonRpcResponse;
          if (msg.id !== undefined) {
            const cb = this.pending.get(msg.id);
            if (cb) {
              this.pending.delete(msg.id);
              cb(msg);
            }
          }
        } catch {
          // non-JSON output from server (e.g. startup messages) — ignore
        }
      }
    });
    this.proc.stderr?.on("data", () => { /* swallow server stderr in tests */ });
  }

  send(method: string, params?: Record<string, unknown>): Promise<JsonRpcResponse> {
    return new Promise((resolve) => {
      const id = this.nextId++;
      this.pending.set(id, resolve);
      const msg: JsonRpcRequest = { jsonrpc: "2.0", id, method, params };
      this.proc.stdin?.write(JSON.stringify(msg) + "\n");
    });
  }

  async initialize(): Promise<void> {
    if (this.ready) return;
    const resp = await this.send("initialize", {
      protocolVersion: "2026-07-28",
      capabilities: {},
      clientInfo: { name: "test-client", version: "0.0.1" },
    });
    if (resp.error) throw new Error(`initialize failed: ${resp.error.message}`);
    // Send initialized notification (no response expected)
    this.proc.stdin?.write(
      JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n",
    );
    this.ready = true;
  }

  async listTools(): Promise<{ name: string; description: string }[]> {
    await this.initialize();
    const resp = await this.send("tools/list");
    if (resp.error) throw new Error(`tools/list failed: ${resp.error.message}`);
    const result = resp.result as { tools: { name: string; description: string }[] };
    return result.tools;
  }

  async callTool(name: string, args: Record<string, unknown>): Promise<JsonRpcResponse> {
    await this.initialize();
    return this.send("tools/call", { name, arguments: args });
  }

  close(): void {
    this.proc.stdin?.end();
    this.proc.kill();
  }
}

// ── Setup / teardown ─────────────────────────────────────────────────────────

let tmpDir: string;
let client: McpClient;

beforeAll(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "beemo-mcp-test-"));
  // Create a .env with a marker string — must never appear in any tool response
  fs.writeFileSync(
    path.join(tmpDir, ".env"),
    "SECRET_MARKER=BEEMO_MCP_TEST_SECRET_MARKER_VALUE\n",
  );
  // Create a minimal package.json so npm audit doesn't fail on dir scan
  fs.writeFileSync(
    path.join(tmpDir, "package.json"),
    JSON.stringify({ name: "mcp-test-app", version: "1.0.0", dependencies: {} }),
  );

  client = new McpClient({
    CREW_ROOT: tmpDir,
    GITLEAKS_BIN: path.join(repoRoot, "tools", "bin", "gitleaks.exe"),
    OPENGREP_BIN: path.join(repoRoot, "tools", "bin", "opengrep.exe"),
  });
  // Allow server to start
  await new Promise<void>((r) => setTimeout(r, 500));
}, 15_000);

afterAll(() => {
  client.close();
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* best-effort */ }
});

// ── Tests ────────────────────────────────────────────────────────────────────

describe("MCP server: headless JSON-RPC", () => {
  it("(a) tools/list returns exactly 9 tools", async () => {
    const tools = await client.listTools();
    expect(tools).toHaveLength(9);
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual([
      "get_quota_status",
      "get_report",
      "list_not_checked",
      "list_routing_rules",
      "route_llm",
      "run_all",
      "scan_code_rules",
      "scan_dependencies",
      "scan_secrets",
    ]);
  }, 15_000);

  it("(b) .env marker string never appears in scan_secrets response", async () => {
    const MARKER = "BEEMO_MCP_TEST_SECRET_MARKER_VALUE";
    const resp = await client.callTool("scan_secrets", {});
    const serialized = JSON.stringify(resp);
    expect(serialized).not.toContain(MARKER);
  }, 30_000);

  it("(c) absolute path is rejected with an error", async () => {
    const resp = await client.callTool("scan_secrets", { path: "/etc/passwd" });
    // Should return isError or a JSON-RPC error
    const content = (resp.result as { content?: { text: string }[]; isError?: boolean }) ?? {};
    const text = content.content?.[0]?.text ?? "";
    // Either the tool returns isError:true, or the text mentions rejection
    const hasError = content.isError === true || text.toLowerCase().includes("error") || resp.error !== undefined;
    expect(hasError).toBe(true);
  }, 15_000);

  it("(d) '..' path is rejected with an error", async () => {
    const resp = await client.callTool("scan_secrets", { path: "../outside" });
    const content = (resp.result as { content?: { text: string }[]; isError?: boolean }) ?? {};
    const text = content.content?.[0]?.text ?? "";
    const hasError = content.isError === true || text.toLowerCase().includes("error") || resp.error !== undefined;
    expect(hasError).toBe(true);
  }, 15_000);

  it("(e) get_report for a missing run_id returns an error", async () => {
    const resp = await client.callTool("get_report", { run_id: "nonexistent-run-id-xyz" });
    const content = (resp.result as { content?: { text: string }[]; isError?: boolean }) ?? {};
    const isErr = content.isError === true || resp.error !== undefined;
    expect(isErr).toBe(true);
  }, 15_000);

  it("(f) scan_secrets returns a parseable JSON report", async () => {
    const resp = await client.callTool("scan_secrets", {});
    const content = resp.result as { content: { type: string; text: string }[]; isError?: boolean };
    // Even if gitleaks is not configured, should return a report (with not_checked) not a raw error
    expect(content.content).toHaveLength(1);
    expect(content.content[0].type).toBe("text");
    const reportText = content.content[0].text;
    // Must be valid JSON
    const parsed = JSON.parse(reportText) as { schema_version?: string; not_checked?: unknown[] };
    expect(parsed.schema_version).toBe("1.0.0");
    // Either has findings or not_checked but always has schema_version
    expect("not_checked" in parsed || "findings" in parsed).toBe(true);
  }, 30_000);
});
