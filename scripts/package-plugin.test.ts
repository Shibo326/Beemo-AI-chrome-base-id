import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const productAgents = ["api", "security", "super-bot"];

type DenyRule = { capability?: string; effect?: string };

describe("package-plugin", () => {
  it("ships only the three product agents with crew tools and their deny rules", () => {
    execFileSync(process.execPath, ["scripts/package-plugin.mjs"], {
      cwd: root,
    });

    const agentsDir = path.join(root, "plugin", "agents");
    const jsonFiles = fs
      .readdirSync(agentsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
      .map((entry) => entry.name)
      .sort();

    expect(jsonFiles).toEqual(productAgents.map((name) => `${name}.json`));

    for (const file of jsonFiles) {
      const agent = JSON.parse(
        fs.readFileSync(path.join(agentsDir, file), "utf8"),
      ) as {
        name?: string;
        tools?: string[];
        includeMcpJson?: boolean;
        permissions?: { rules?: DenyRule[] };
      };

      expect(productAgents).toContain(agent.name);
      expect(agent.tools).toEqual(["@crew-tools"]);
      expect(agent.includeMcpJson).toBe(false);

      const denied = new Set(
        (agent.permissions?.rules ?? [])
          .filter((rule) => rule.effect === "deny")
          .map((rule) => rule.capability),
      );
      expect(denied.has("fs_write")).toBe(true);
      expect(denied.has("shell")).toBe(true);
      // All three product files deny subagent today, including super-bot.
      expect(denied.has("subagent")).toBe(true);
    }
  });
});
