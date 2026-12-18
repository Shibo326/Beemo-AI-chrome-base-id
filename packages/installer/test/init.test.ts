import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parse } from "smol-toml";
import { init } from "../src/index.js";

const SERVER = path.resolve("/opt/beemo/node_modules/@beemo-crew/mcp-server/dist/index.js");
let target: string;
let home: string;

const p = (...s: string[]) => path.join(target, ...s);
const readJson = (f: string) => JSON.parse(fs.readFileSync(p(f), "utf8"));
const run = (o: Partial<Parameters<typeof init>[0]> = {}) =>
  init({ target, home, serverPath: SERVER, ...o });

beforeEach(() => {
  target = fs.mkdtempSync(path.join(os.tmpdir(), "beemo-proj-"));
  home = fs.mkdtempSync(path.join(os.tmpdir(), "beemo-home-"));
});
afterEach(() => {
  fs.rmSync(target, { recursive: true, force: true });
  fs.rmSync(home, { recursive: true, force: true });
});

describe("init", () => {
  it("writes nothing and reports no tools when none are detected", () => {
    const r = run();
    expect(r.detected).toEqual([]);
    expect(r.written).toEqual([]);
    expect(fs.readdirSync(target)).toEqual([]);
  });

  it("configures Claude Code with the absolute server path and agents", () => {
    fs.mkdirSync(p(".claude"));
    run();
    const cfg = readJson(".mcp.json").mcpServers["crew-tools"];
    expect(cfg.command).toBe("node");
    expect(cfg.args).toEqual([SERVER]);
    for (const a of ["super-bot", "security", "api"]) {
      expect(fs.existsSync(p(".claude", "agents", `${a}.md`))).toBe(true);
    }
  });

  it("detects Claude Code from the user home", () => {
    fs.mkdirSync(path.join(home, ".claude"));
    const r = run();
    expect(r.detected).toContain("claude");
    expect(readJson(".mcp.json").mcpServers["crew-tools"].args).toEqual([SERVER]);
  });

  it("configures Codex with parseable TOML and an AGENTS.md section", () => {
    fs.writeFileSync(p("AGENTS.md"), "# My rules\n");
    run();
    const toml = parse(fs.readFileSync(p(".codex", "config.toml"), "utf8")) as any;
    expect(toml.mcp_servers["crew-tools"].args).toEqual([SERVER]);
    const md = fs.readFileSync(p("AGENTS.md"), "utf8");
    expect(md).toContain("# My rules");
    expect(md).toContain("Beemo Crew");
  });

  it("configures Gemini CLI and keeps existing settings", () => {
    fs.mkdirSync(p(".gemini"));
    fs.writeFileSync(
      p(".gemini", "settings.json"),
      JSON.stringify({ theme: "dark", mcpServers: { other: { command: "x" } } }),
    );
    run();
    const s = readJson(".gemini/settings.json");
    expect(s.theme).toBe("dark");
    expect(s.mcpServers.other).toEqual({ command: "x" });
    expect(s.mcpServers["crew-tools"].args).toEqual([SERVER]);
    expect(fs.readFileSync(p("GEMINI.md"), "utf8")).toContain("Beemo Crew");
  });

  it("configures Kiro and Cursor MCP files", () => {
    fs.mkdirSync(p(".kiro"));
    fs.mkdirSync(p(".cursor"));
    run();
    expect(readJson(".kiro/settings/mcp.json").mcpServers["crew-tools"].args).toEqual([SERVER]);
    expect(readJson(".cursor/mcp.json").mcpServers["crew-tools"].args).toEqual([SERVER]);
  });

  it("does not clobber existing .mcp.json and codex TOML entries", () => {
    fs.mkdirSync(p(".claude"));
    fs.mkdirSync(p(".codex"));
    fs.writeFileSync(p(".mcp.json"), JSON.stringify({ mcpServers: { mine: { command: "m" } } }));
    fs.writeFileSync(p(".codex", "config.toml"), '# keep me\nmodel = "o3"\n[mcp_servers.mine]\ncommand = "m"\n');
    run();
    expect(readJson(".mcp.json").mcpServers.mine).toEqual({ command: "m" });
    const raw = fs.readFileSync(p(".codex", "config.toml"), "utf8");
    expect(raw).toContain("# keep me");
    const toml = parse(raw) as any;
    expect(toml.model).toBe("o3");
    expect(toml.mcp_servers.mine.command).toBe("m");
    expect(toml.mcp_servers["crew-tools"].args).toEqual([SERVER]);
  });

  it("is idempotent", () => {
    for (const d of [".claude", ".codex", ".gemini", ".kiro", ".cursor"]) fs.mkdirSync(p(d));
    run();
    const snap = (dir: string): Record<string, string> =>
      Object.fromEntries(
        fs.readdirSync(dir, { recursive: true, withFileTypes: true })
          .filter((e) => e.isFile())
          .map((e) => {
            const f = path.join(e.parentPath, e.name);
            return [f, fs.readFileSync(f, "utf8")];
          }),
      );
    const before = snap(target);
    const r = run();
    expect(snap(target)).toEqual(before);
    expect(r.written).toEqual([]);
    expect(r.unchanged.length).toBeGreaterThan(0);
  });

  it("leaves an unparseable file untouched and reports not_written", () => {
    fs.mkdirSync(p(".claude"));
    fs.writeFileSync(p(".mcp.json"), "{ not json // comment");
    const r = run();
    expect(fs.readFileSync(p(".mcp.json"), "utf8")).toBe("{ not json // comment");
    expect(r.not_written.some((n) => n.path === p(".mcp.json") && n.reason.length > 0)).toBe(true);
    expect(fs.existsSync(p(".claude", "agents", "api.md"))).toBe(true);
  });

  it("leaves unparseable TOML untouched", () => {
    fs.mkdirSync(p(".codex"));
    fs.writeFileSync(p(".codex", "config.toml"), "[broken\n");
    const r = run();
    expect(fs.readFileSync(p(".codex", "config.toml"), "utf8")).toBe("[broken\n");
    expect(r.not_written.some((n) => n.path === p(".codex", "config.toml"))).toBe(true);
  });

  it("keeps a differing existing crew-tools entry and reports it", () => {
    fs.mkdirSync(p(".cursor"));
    fs.writeFileSync(p(".cursor", "mcp.json"), JSON.stringify({ mcpServers: { "crew-tools": { command: "custom" } } }));
    const r = run();
    expect(readJson(".cursor/mcp.json").mcpServers["crew-tools"]).toEqual({ command: "custom" });
    expect(r.not_written.length).toBe(1);
  });

  it("--dry-run writes nothing", () => {
    fs.mkdirSync(p(".claude"));
    const r = run({ dryRun: true });
    expect(r.written.length).toBeGreaterThan(0);
    expect(fs.existsSync(p(".mcp.json"))).toBe(false);
    expect(fs.existsSync(p(".claude", "agents"))).toBe(false);
  });

  it("--tool forces a tool without detection and rejects unknown names", () => {
    run({ tools: ["cursor"] });
    expect(fs.existsSync(p(".cursor", "mcp.json"))).toBe(true);
    expect(fs.existsSync(p(".mcp.json"))).toBe(false);
    expect(() => run({ tools: ["vim"] })).toThrow(/unknown tool/i);
  });
});
