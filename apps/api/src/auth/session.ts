import { AUTH_COOKIE_NAME, Role, type User } from "@sellingnotes/shared";
import type { CookieOptions, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { config } from "../config";
import type { User as DbUser } from "../generated/prisma/client";

const SESSION_MS = config.sessionDays * 24 * 60 * 60 * 1000;

const SessionClaims = z.object({ sub: z.string().min(1), role: Role });
export type SessionClaims = z.infer<typeof SessionClaims>;

export function signSession(user: Pick<DbUser, "id" | "role">) {
  return jwt.sign({ role: user.role }, config.jwtSecret, {
    subject: user.id,
    expiresIn: `${config.sessionDays}d`,
    algorithm: "HS256",
  });
}

/** Returns the claims of a valid token, or null for a missing, expired or tampered one. */
export function verifySession(token: string): SessionClaims | null {
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
    const parsed = SessionClaims.safeParse(payload);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    // The web app (localhost:3000) and API (localhost:4000) are the same site, so Lax is enough.
    sameSite: "lax",
    secure: config.isProduction,
    path: "/",
  };
}

export function setSessionCookie(res: Response, user: Pick<DbUser, "id" | "role">) {
  res.cookie(AUTH_COOKIE_NAME, signSession(user), { ...cookieOptions(), maxAge: SESSION_MS });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(AUTH_COOKIE_NAME, cookieOptions());
}

/** The API shape of a user. Never includes the password hash. */
export function toUser(user: DbUser): User {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}
