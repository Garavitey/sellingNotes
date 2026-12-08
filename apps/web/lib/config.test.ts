import { describe, expect, it } from "vitest";
import { apiBaseUrl, styleguideEnabled } from "./config";

describe("apiBaseUrl", () => {
  it("falls back to the local API", () => {
    expect(apiBaseUrl(undefined)).toBe("http://localhost:4000");
    expect(apiBaseUrl("  ")).toBe("http://localhost:4000");
  });

  it("strips trailing slashes", () => {
    expect(apiBaseUrl("https://api.example.com//")).toBe("https://api.example.com");
  });
});

describe("styleguideEnabled", () => {
  it("is on in development and test", () => {
    expect(styleguideEnabled({ NODE_ENV: "development" })).toBe(true);
    expect(styleguideEnabled({ NODE_ENV: "test" })).toBe(true);
  });

  it("is off in production unless SHOW_STYLEGUIDE=1", () => {
    expect(styleguideEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(styleguideEnabled({ NODE_ENV: "production", SHOW_STYLEGUIDE: "true" })).toBe(false);
    expect(styleguideEnabled({ NODE_ENV: "production", SHOW_STYLEGUIDE: "1" })).toBe(true);
  });
});
