import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { parse, stringify } from "smol-toml";

export const TOOLS = ["claude", "codex", "gemini", "kiro", "cursor"] as const;
export type Tool = (typeof TOOLS)[number];

export interface InitOptions {
  target: string;
  home?: string;
  tools?: string[];
  dryRun?: boolean;
  /** Absolute path to the installed mcp-server dist/index.js. Resolved from node_modules when omitted. */
  serverPath?: string;
}

export interface InitReport {
  detected: Tool[];
  written: { path: string; tool: Tool; action: "created" | "updated" }[];
  unchanged: string[];
  not_written: { path: string; tool: Tool; reason: string }[];
  dryRun: boolean;
}

type Edit = { content: string } | { unchanged: true } | { skip: string };
type Op = { rel: string; tool: Tool; edit: (existing: string | undefined) => Edit };

const SERVER_KEY = "crew-tools";
const START = "<!-- beemo-crew:start -->";
const END = "<!-- beemo-crew:end -->";
const templatesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "templates");
const tpl = (...s: string[]) => fs.readFileSync(path.join(templatesDir, ...s), "utf8");

const PROJECT_MARKERS: Record<Tool, string[]> = {
  claude: [".claude"],
  codex: [".codex", "AGENTS.md"],
  gemini: [".gemini"],
  kiro: [".kiro"],
  cursor: [".cursor"],
};
const HOME_MARKERS: Partial<Record<Tool, string>> = {
  claude: ".claude",
  codex: ".codex",
  gemini: ".gemini",
};

export function resolveServerPath(): string {
  const req = createRequire(import.meta.url);
  const pkg = req.resolve("@beemo/mcp-server/package.json");
  return path.join(path.dirname(pkg), "dist", "index.js");
}

function detect(target: string, home: string): Tool[] {
  return TOOLS.filter(
    (t) =>
      PROJECT_MARKERS[t].some((m) => fs.existsSync(path.join(target, m))) ||
      (HOME_MARKERS[t] !== undefined && fs.existsSync(path.join(home, HOME_MARKERS[t]!))),
  );
}

function jsonMerge(serverArgs: string[], templateFile: string[] | null): Op["edit"] {
  const base = templateFile ? JSON.parse(tpl(...templateFile)).mcpServers[SERVER_KEY] : { command: "node" };
  const entry = { ...base, args: serverArgs };
  return (existing) => {
    let doc: Record<string, any> = {};
    if (existing !== undefined && existing.trim() !== "") {
      try {
        doc = JSON.parse(existing);
      } catch (e) {
        return { skip: `cannot parse JSON: ${(e as Error).message}` };
      }
      if (doc === null || typeof doc !== "object" || Array.isArray(doc)) return { skip: "top level is not a JSON object" };
    }
    const servers = doc.mcpServers ?? {};
    if (typeof servers !== "object" || servers === null || Array.isArray(servers)) {
      return { skip: "mcpServers is not an object" };
    }
    const current = servers[SERVER_KEY];
    if (current !== undefined) {
      return JSON.stringify(current) === JSON.stringify(entry)
        ? { unchanged: true }
        : { skip: `existing ${SERVER_KEY} entry differs; left as is` };
    }
    doc.mcpServers = { ...servers, [SERVER_KEY]: entry };
    return { content: JSON.stringify(doc, null, 2) + "\n" };
  };
}

function tomlMerge(serverPath: string): Op["edit"] {
  const t = parse(tpl("codex", "config.toml")) as any;
  const entry = { ...t.mcp_servers[SERVER_KEY], args: [serverPath] };
  const block = stringify({ mcp_servers: { [SERVER_KEY]: entry } });
  return (existing) => {
    if (existing === undefined || existing.trim() === "") return { content: block };
    let doc: any;
    try {
      doc = parse(existing);
    } catch (e) {
      return { skip: `cannot parse TOML: ${(e as Error).message}` };
    }
    const current = doc.mcp_servers?.[SERVER_KEY];
    if (current !== undefined) {
      return JSON.stringify(current) === JSON.stringify(entry)
        ? { unchanged: true }
        : { skip: `existing ${SERVER_KEY} entry differs; left as is` };
    }
    const next = existing.replace(/\s*$/, "\n\n") + block;
    try {
      parse(next);
    } catch (e) {
      return { skip: `merged TOML would not parse: ${(e as Error).message}` };
    }
    return { content: next };
  };
}

function markdownSection(templateFile: string[]): Op["edit"] {
  const section = `${START}\n${tpl(...templateFile).trim()}\n${END}\n`;
  return (existing) => {
    if (existing === undefined || existing.trim() === "") return { content: section };
    const s = existing.indexOf(START);
    const e = existing.indexOf(END);
    if (s !== -1 && e > s) {
      const next = existing.slice(0, s) + section.trimEnd() + existing.slice(e + END.length);
      return next === existing ? { unchanged: true } : { content: next };
    }
    return { content: existing.replace(/\s*$/, "\n\n") + section };
  };
}

function wholeFile(templateFile: string[]): Op["edit"] {
  const body = tpl(...templateFile);
  return (existing) => {
    if (existing === undefined) return { content: body };
    return existing === body ? { unchanged: true } : { skip: "file exists with different content; left as is" };
  };
}

function plan(tool: Tool, serverPath: string): Op[] {
  const args = [serverPath];
  switch (tool) {
    case "claude":
      return [
        { rel: ".mcp.json", tool, edit: jsonMerge(args, ["claude", ".mcp.json"]) },
        ...["super-bot", "security", "api"].map((a) => ({
          rel: path.join(".claude", "agents", `${a}.md`),
          tool,
          edit: wholeFile(["claude", ".claude", "agents", `${a}.md`]),
        })),
      ];
    case "codex":
      return [
        { rel: path.join(".codex", "config.toml"), tool, edit: tomlMerge(serverPath) },
        { rel: "AGENTS.md", tool, edit: markdownSection(["codex", "AGENTS.beemo.md"]) },
      ];
    case "gemini":
      return [
        { rel: path.join(".gemini", "settings.json"), tool, edit: jsonMerge(args, ["gemini", ".gemini", "settings.json"]) },
        { rel: "GEMINI.md", tool, edit: markdownSection(["gemini", "GEMINI.beemo.md"]) },
      ];
    case "kiro":
      return [{ rel: path.join(".kiro", "settings", "mcp.json"), tool, edit: jsonMerge(args, null) }];
    case "cursor":
      return [{ rel: path.join(".cursor", "mcp.json"), tool, edit: jsonMerge(args, null) }];
  }
}

export function init(opts: InitOptions): InitReport {
  const target = path.resolve(opts.target);
  const home = opts.home ?? os.homedir();
  const dryRun = opts.dryRun ?? false;
  const report: InitReport = { detected: detect(target, home), written: [], unchanged: [], not_written: [], dryRun };

  let tools: Tool[] = report.detected;
  if (opts.tools?.length) {
    const bad = opts.tools.filter((t) => !(TOOLS as readonly string[]).includes(t));
    if (bad.length) throw new Error(`Unknown tool: ${bad.join(", ")}. Valid: ${TOOLS.join(", ")}`);
    tools = opts.tools as Tool[];
  }
  if (tools.length === 0) return report;

  const serverPath = opts.serverPath ?? resolveServerPath();
  for (const tool of tools) {
    for (const op of plan(tool, serverPath)) {
      const file = path.join(target, op.rel);
      let existing: string | undefined;
      try {
        existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined;
      } catch (e) {
        report.not_written.push({ path: file, tool, reason: `cannot read: ${(e as Error).message}` });
        continue;
      }
      const result = op.edit(existing);
      if ("skip" in result) {
        report.not_written.push({ path: file, tool, reason: result.skip });
      } else if ("unchanged" in result) {
        report.unchanged.push(file);
      } else {
        if (!dryRun) {
          try {
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, result.content);
          } catch (e) {
            report.not_written.push({ path: file, tool, reason: `cannot write: ${(e as Error).message}` });
            continue;
          }
        }
        report.written.push({ path: file, tool, action: existing === undefined ? "created" : "updated" });
      }
    }
  }
  return report;
}
