import { describe, expect, it } from "vitest";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { readFileSync } from "node:fs";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const testsetRoot = path.join(repoRoot, "testset");

const APPS = [
  "app-01-secrets",
  "app-02-no-auth",
  "app-03-no-rate-limit",
  "app-04-vuln-dependency",
  "app-05-clean",
];

const CATEGORIES = new Set([
  "secrets",
  "auth",
  "rate_limit",
  "dependency",
  "config",
]);

function closeServer(server: { close(cb: (err?: Error) => void): void }): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((err?: Error) => (err ? reject(err) : resolve()));
  });
}

describe("testset apps boot", () => {
  for (const app of APPS) {
    it(`${app} starts on an ephemeral port and closes cleanly`, async () => {
      const { createApp } = (await import(
        pathToFileURL(path.join(testsetRoot, app, "app.js")).href
      )) as { createApp: () => { listen(port: number, cb?: () => void): { address(): { port: number } | null; close(cb: (err?: Error) => void): void } } };
      const expressApp = createApp();
      const server = expressApp.listen(0);
      await new Promise<void>((resolve) => {
        server.once("listening", () => resolve());
        setImmediate(() => {
          if (server.address()) resolve();
        });
      });
      const addr = server.address();
      expect(addr).not.toBeNull();
      const port = (addr as { port: number }).port;
      expect(port).toBeGreaterThan(0);
      await closeServer(server);
    }, 15_000);
  }
});

describe("answer key", () => {
  it("parses and covers every planted hole with category, file, line range", () => {
    const raw = readFileSync(path.join(testsetRoot, "answer-key.json"), "utf8");
    const key = JSON.parse(raw) as {
      answer_key_version: string;
      holes: Array<{
        app: string;
        category: string;
        file: string;
        line_start: number;
        line_end: number;
        expected_tool: string;
        expected_rule: string;
      }>;
    };
    expect(key.answer_key_version).toBe("1.0.0");
    expect(key.holes.length).toBe(6);

    const appsWithHoles = new Set<string>();
    for (const hole of key.holes) {
      expect(APPS).toContain(hole.app);
      expect(CATEGORIES).toContain(hole.category);
      expect(hole.file.length).toBeGreaterThan(0);
      expect(hole.line_start).toBeGreaterThanOrEqual(1);
      expect(hole.line_end).toBeGreaterThanOrEqual(hole.line_start);
      expect(hole.expected_tool.length).toBeGreaterThan(0);
      expect(hole.expected_rule.length).toBeGreaterThan(0);
      // the referenced file exists in the app directory
      const filePath = path.join(testsetRoot, hole.app, hole.file);
      expect(() => readFileSync(filePath, "utf8")).not.toThrow();
      appsWithHoles.add(hole.app);
    }

    // app-05-clean is the control: no holes
    expect(appsWithHoles.has("app-05-clean")).toBe(false);
    // the four hole apps each have at least one hole
    expect(appsWithHoles.has("app-01-secrets")).toBe(true);
    expect(appsWithHoles.has("app-02-no-auth")).toBe(true);
    expect(appsWithHoles.has("app-03-no-rate-limit")).toBe(true);
    expect(appsWithHoles.has("app-04-vuln-dependency")).toBe(true);
  });
});
