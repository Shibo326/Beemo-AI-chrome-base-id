import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "plugin");

const productAgents = ["super-bot", "security", "api"];

// Product prompts do not name steering files. crew-core.md is inclusion:always
// for the crew, and crew-js-patterns.md is the only other product steering file.
// Developer steering (auto-*, beemo-project) stays out of the plugin.
const productSteering = ["crew-core.md", "crew-js-patterns.md"];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, "agents", "prompts"), { recursive: true });
fs.mkdirSync(path.join(outDir, "steering"), { recursive: true });

for (const name of productAgents) {
  fs.copyFileSync(
    path.join(root, ".kiro", "agents", `${name}.json`),
    path.join(outDir, "agents", `${name}.json`),
  );
  fs.copyFileSync(
    path.join(root, ".kiro", "agents", "prompts", `${name}.md`),
    path.join(outDir, "agents", "prompts", `${name}.md`),
  );
}

for (const file of productSteering) {
  fs.copyFileSync(
    path.join(root, ".kiro", "steering", file),
    path.join(outDir, "steering", file),
  );
}
