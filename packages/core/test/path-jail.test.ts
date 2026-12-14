import { describe, expect, it } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolvePath } from "../src/safety/path-jail.js";

const __dir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dir, "../../..");

describe("path-jail: resolvePath", () => {
  it("rejects ../secret (single parent traversal)", () => {
    expect(() => resolvePath(repoRoot, "../secret")).toThrow(/"\.\." segment/);
  });

  it("rejects ../../etc/passwd (double parent traversal)", () => {
    expect(() => resolvePath(repoRoot, "../../etc/passwd")).toThrow(/"\.\." segment/);
  });

  it("accepts a valid relative path inside root", () => {
    const result = resolvePath(repoRoot, "testset/app-01-secrets");
    expect(result).toMatch(/app-01-secrets/);
    expect(path.isAbsolute(result)).toBe(true);
    expect(result.startsWith(path.resolve(repoRoot))).toBe(true);
  });

  it("rejects an absolute path", () => {
    expect(() => resolvePath(repoRoot, "/etc/passwd")).toThrow(/absolute path/);
  });

  it("rejects a Windows drive letter path", () => {
    expect(() => resolvePath(repoRoot, "C:\\Windows\\System32")).toThrow(/drive letter/);
  });

  it("resolves '.' to the root itself", () => {
    const result = resolvePath(repoRoot, ".");
    expect(result).toBe(path.resolve(repoRoot));
  });
});
