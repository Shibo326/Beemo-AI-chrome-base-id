#!/usr/bin/env node
import { parseArgs } from "node:util";
import { init, TOOLS } from "./index.js";

const USAGE = `Usage: beemo-crew init [--target <dir>] [--tool <name>]... [--dry-run]
Tools: ${TOOLS.join(", ")}`;

function main(): number {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      target: { type: "string", default: process.cwd() },
      tool: { type: "string", multiple: true },
      "dry-run": { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help || positionals[0] !== "init") {
    console.log(USAGE);
    return values.help ? 0 : 2;
  }
  try {
    const r = init({ target: values.target!, tools: values.tool, dryRun: values["dry-run"] });
    console.log(`Detected: ${r.detected.join(", ") || "none"}${r.dryRun ? " (dry run, nothing written)" : ""}`);
    if (r.detected.length === 0 && !values.tool) console.log("No supported tools found. Use --tool <name> to force one.");
    for (const w of r.written) console.log(`${r.dryRun ? "would write" : w.action}: ${w.path} [${w.tool}]`);
    for (const u of r.unchanged) console.log(`unchanged: ${u}`);
    for (const n of r.not_written) console.log(`not_written: ${n.path} [${n.tool}] ${n.reason}`);
    return r.not_written.length > 0 ? 1 : 0;
  } catch (e) {
    console.error((e as Error).message);
    return 2;
  }
}

process.exitCode = main();
