import { AUTH_COOKIE_NAME } from "@sellingnotes/shared";
import type request from "supertest";
import { hashPassword } from "../src/auth/password";
import { signSession } from "../src/auth/session";
import { db } from "../src/lib/db";

/** Empties every table. Call in `beforeEach`. Children first, for the foreign keys. */
export async function resetDb() {
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.cartItem.deleteMany();
  await db.product.deleteMany();
  await db.user.deleteMany();
  await db.storeSettings.deleteMany();
}

export async function createUser(
  overrides: { email?: string; password?: string; name?: string; role?: "ADMIN" | "BUYER" } = {},
) {
  const password = overrides.password ?? "password123";
  const user = await db.user.create({
    data: {
      email: overrides.email ?? `user-${crypto.randomUUID()}@example.com`,
      name: overrides.name ?? "Test User",
      role: overrides.role ?? "BUYER",
      passwordHash: await hashPassword(password),
    },
  });
  return { user, password };
}

/** A `Cookie` header value that logs in as `user`, without going through /login. */
export function sessionCookieFor(user: { id: string; role: "ADMIN" | "BUYER" }): string {
  return `${AUTH_COOKIE_NAME}=${signSession(user)}`;
}

/** Pulls the session cookie out of a response's Set-Cookie header. */
export function getSessionCookie(res: request.Response): string | undefined {
  const raw = res.headers["set-cookie"] as unknown;
  const cookies = Array.isArray(raw) ? (raw as string[]) : [];
  return cookies.find((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`));
}
