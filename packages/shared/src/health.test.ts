import { describe, expect, it } from "vitest";
import { ApiError, HealthResponse } from "./index";

describe("contract", () => {
  it("accepts a valid health response", () => {
    expect(HealthResponse.parse({ ok: true })).toEqual({ ok: true });
  });

  it("rejects an invalid health response", () => {
    expect(HealthResponse.safeParse({ ok: false }).success).toBe(false);
  });

  it("describes the error shape", () => {
    const body = { error: { code: "NOT_FOUND", message: "Route not found" } };
    expect(ApiError.parse(body)).toEqual(body);
  });

  it("only accepts the known error codes", () => {
    const body = { error: { code: "TEAPOT", message: "I'm a teapot" } };
    expect(ApiError.safeParse(body).success).toBe(false);
  });
});
