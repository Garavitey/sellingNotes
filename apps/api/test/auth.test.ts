import { ApiError, AUTH_COOKIE_NAME, AuthResponse, OkResponse } from "@sellingnotes/shared";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { db } from "../src/lib/db";
import { createUser, getSessionCookie, resetDb, sessionCookieFor } from "./helpers";

const app = createApp();

const newBuyer = { email: "Asha@Example.com", password: "correct horse", name: "Asha" };

beforeEach(resetDb);

describe("POST /api/auth/register", () => {
  it("creates a BUYER, sets an httpOnly cookie and hides the hash", async () => {
    const res = await request(app).post("/api/auth/register").send(newBuyer);

    expect(res.status).toBe(201);
    const { user } = AuthResponse.parse(res.body);
    expect(user).toMatchObject({ email: "asha@example.com", name: "Asha", role: "BUYER" });
    expect(res.body.user).not.toHaveProperty("passwordHash");

    const cookie = getSessionCookie(res);
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);

    const stored = await db.user.findUniqueOrThrow({ where: { email: "asha@example.com" } });
    expect(stored.passwordHash).not.toBe(newBuyer.password);
  });

  it("can't be used to create an admin", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...newBuyer, role: "ADMIN" });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("BUYER");
  });

  it("returns 409 for a duplicate email, whatever its case", async () => {
    await request(app).post("/api/auth/register").send(newBuyer).expect(201);
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...newBuyer, email: "ASHA@example.com" });

    expect(res.status).toBe(409);
    expect(ApiError.parse(res.body).error.code).toBe("CONFLICT");
    expect(getSessionCookie(res)).toBeUndefined();
  });

  it("returns 400 with field issues for a short password", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...newBuyer, password: "short" });

    expect(res.status).toBe(400);
    const { error } = ApiError.parse(res.body);
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.issues?.map((i) => i.path)).toContain("password");
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .set("Content-Type", "application/json")
      .send("{not json");
    expect(res.status).toBe(400);
    expect(ApiError.parse(res.body).error.code).toBe("VALIDATION_ERROR");
  });
});

describe("POST /api/auth/login", () => {
  it("logs in with the right password and sets the cookie", async () => {
    const { user, password } = await createUser({ email: "buyer@example.com" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "BUYER@example.com", password });

    expect(res.status).toBe(200);
    expect(AuthResponse.parse(res.body).user.id).toBe(user.id);
    expect(getSessionCookie(res)).toBeDefined();
  });

  it("returns 401 for a wrong password", async () => {
    await createUser({ email: "buyer@example.com" });
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "buyer@example.com", password: "wrong-password" });

    expect(res.status).toBe(401);
    expect(ApiError.parse(res.body).error).toMatchObject({
      code: "UNAUTHORIZED",
      message: "Wrong email or password",
    });
    expect(getSessionCookie(res)).toBeUndefined();
  });

  it("returns the same 401 for an unknown email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "whatever1" });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe("Wrong email or password");
  });
});

describe("GET /api/auth/me and POST /api/auth/logout", () => {
  it("returns 401 without a cookie", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
    expect(ApiError.parse(res.body).error.code).toBe("UNAUTHORIZED");
  });

  it("returns 401 for a tampered token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Cookie", `${AUTH_COOKIE_NAME}=not.a.jwt`);
    expect(res.status).toBe(401);
  });

  it("round-trips register -> me -> logout -> me", async () => {
    const agent = request.agent(app);

    await agent.post("/api/auth/register").send(newBuyer).expect(201);

    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(AuthResponse.parse(me.body).user.email).toBe("asha@example.com");

    const logout = await agent.post("/api/auth/logout");
    expect(logout.status).toBe(200);
    expect(OkResponse.parse(logout.body)).toEqual({ ok: true });
    // The cookie is cleared by expiring it.
    expect(getSessionCookie(logout)).toMatch(/Expires=Thu, 01 Jan 1970/);

    await agent.get("/api/auth/me").expect(401);
  });

  it("returns 401 once the user no longer exists", async () => {
    const { user } = await createUser();
    const cookie = sessionCookieFor(user);
    await db.user.delete({ where: { id: user.id } });

    await request(app).get("/api/auth/me").set("Cookie", cookie).expect(401);
  });
});
