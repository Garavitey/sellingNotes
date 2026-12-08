import { describe, expect, it } from "vitest";
import { MIN_JWT_SECRET_LENGTH, resolveJwtSecret } from "../src/config";

const strong = "a".repeat(MIN_JWT_SECRET_LENGTH);

describe("resolveJwtSecret in production", () => {
  const prod = { production: true };

  it("requires a secret", () => {
    expect(() => resolveJwtSecret(undefined, prod)).toThrow(/must be set/);
    expect(() => resolveJwtSecret("", prod)).toThrow(/must be set/);
  });

  it("rejects placeholders such as change-me, whatever their length", () => {
    for (const placeholder of [
      "change-me",
      "CHANGE-ME",
      "changeme",
      "secret",
      "dev-only-insecure-secret",
      "change-me-to-a-long-random-string-please-ok",
      "placeholder-placeholder-placeholder-123",
    ]) {
      expect(() => resolveJwtSecret(placeholder, prod), placeholder).toThrow(/placeholder/);
    }
  });

  it("rejects a secret shorter than 32 characters", () => {
    expect(() => resolveJwtSecret("x".repeat(MIN_JWT_SECRET_LENGTH - 1), prod)).toThrow(
      /at least 32/,
    );
  });

  it("accepts a long random secret", () => {
    expect(resolveJwtSecret(strong, prod)).toBe(strong);
  });
});

describe("resolveJwtSecret outside production", () => {
  it("falls back to a dev secret and accepts short ones", () => {
    expect(resolveJwtSecret(undefined, { production: false })).toBe("dev-only-insecure-secret");
    expect(resolveJwtSecret("change-me", { production: false })).toBe("change-me");
  });
});
