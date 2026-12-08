import { ApiError, HealthResponse } from "@sellingnotes/shared";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";

describe("GET /api/health", () => {
  it("returns ok", async () => {
    const res = await request(createApp()).get("/api/health");
    expect(res.status).toBe(200);
    expect(HealthResponse.parse(res.body)).toEqual({ ok: true });
  });

  it("returns the error shape for unknown routes", async () => {
    const res = await request(createApp()).get("/api/nope");
    expect(res.status).toBe(404);
    expect(ApiError.parse(res.body).error.code).toBe("NOT_FOUND");
  });
});
