import { describe, expect, it } from "vitest";
import { SCHEMAS_VERSION } from "../src/index.js";

describe("@beemo/schemas", () => {
  it("exports a version constant", () => {
    expect(SCHEMAS_VERSION).toBe("0.1.0");
  });
});
