import { describe, expect, it } from "vitest";
import { MCP_SERVER_VERSION } from "../src/index.js";

describe("@beemo/mcp-server", () => {
  it("exports a version constant", () => {
    expect(MCP_SERVER_VERSION).toBe("0.1.0");
  });
});
