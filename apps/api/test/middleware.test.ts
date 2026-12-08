import { ApiError } from "@sellingnotes/shared";
import cookieParser from "cookie-parser";
import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { errorHandler, notFoundHandler } from "../src/lib/errors";
import { currentUser, requireAdmin, requireAuth } from "../src/middleware/auth";
import { createUser, resetDb, sessionCookieFor } from "./helpers";

// A tiny app with one route per guard. The real guarded routes arrive in Steps 4a and 4b.
function guardedApp() {
  const app = express();
  app.use(cookieParser());
  app.get("/buyer-only", requireAuth, (req, res) => {
    res.json({ userId: currentUser(req).id });
  });
  app.get("/admin-only", requireAdmin, (req, res) => {
    res.json({ userId: currentUser(req).id });
  });
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

const app = guardedApp();

beforeEach(resetDb);

describe("requireAuth", () => {
  it("returns 401 with the error shape when not logged in", async () => {
    const res = await request(app).get("/buyer-only");
    expect(res.status).toBe(401);
    expect(ApiError.parse(res.body).error.code).toBe("UNAUTHORIZED");
  });

  it("lets a logged-in buyer through and sets req.user", async () => {
    const { user } = await createUser();
    const res = await request(app).get("/buyer-only").set("Cookie", sessionCookieFor(user));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ userId: user.id });
  });
});

describe("requireAdmin", () => {
  it("returns 401 when not logged in", async () => {
    await request(app).get("/admin-only").expect(401);
  });

  it("returns 403 for a buyer", async () => {
    const { user } = await createUser({ role: "BUYER" });
    const res = await request(app).get("/admin-only").set("Cookie", sessionCookieFor(user));
    expect(res.status).toBe(403);
    expect(ApiError.parse(res.body).error.code).toBe("FORBIDDEN");
  });

  it("uses the role in the database, not the one in the token", async () => {
    const { user } = await createUser({ role: "BUYER" });
    const forged = sessionCookieFor({ id: user.id, role: "ADMIN" });
    await request(app).get("/admin-only").set("Cookie", forged).expect(403);
  });

  it("lets an admin through", async () => {
    const { user } = await createUser({ role: "ADMIN" });
    const res = await request(app).get("/admin-only").set("Cookie", sessionCookieFor(user));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ userId: user.id });
  });
});

describe("error handler", () => {
  it("turns unknown routes into a JSON 404", async () => {
    const res = await request(app).get("/nope");
    expect(res.status).toBe(404);
    expect(ApiError.parse(res.body).error.code).toBe("NOT_FOUND");
  });

  it("hides internal errors behind a generic 500", async () => {
    const broken = express();
    broken.get("/boom", () => {
      throw new Error("secret database detail");
    });
    broken.use(errorHandler);

    const original = console.error;
    console.error = () => {};
    try {
      const res = await request(broken).get("/boom");
      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        error: { code: "INTERNAL_ERROR", message: "Something went wrong" },
      });
    } finally {
      console.error = original;
    }
  });
});
