import { describe, expect, it } from "vitest";
import { apiBaseUrl } from "./config";

describe("apiBaseUrl", () => {
  it("falls back to the local API", () => {
    expect(apiBaseUrl(undefined)).toBe("http://localhost:4000");
    expect(apiBaseUrl("  ")).toBe("http://localhost:4000");
  });

  it("strips trailing slashes", () => {
    expect(apiBaseUrl("https://api.example.com//")).toBe("https://api.example.com");
  });
});
