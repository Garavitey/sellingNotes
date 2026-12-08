import { AUTH_COOKIE_NAME } from "@sellingnotes/shared";
import type { Request, RequestHandler } from "express";
import { verifySession } from "../auth/session";
import type { User as DbUser } from "../generated/prisma/client";
import { db } from "../lib/db";
import { AppError } from "../lib/errors";

declare module "express-serve-static-core" {
  interface Request {
    /** Set by `requireAuth` / `requireAdmin`. */
    user?: DbUser;
  }
}

/** Reads the session cookie and loads the user, or returns null. */
export async function getSessionUser(req: Request): Promise<DbUser | null> {
  const token: unknown = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof token !== "string" || token === "") return null;

  const claims = verifySession(token);
  if (!claims) return null;

  // Load from the DB so a deleted user or a changed role takes effect at once.
  return db.user.findUnique({ where: { id: claims.sub } });
}

/** 401 unless a valid session cookie is present. Sets `req.user`. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const user = await getSessionUser(req);
  if (!user) throw AppError.unauthorized();
  req.user = user;
  next();
};

/** 401 if not logged in, 403 unless the user is an ADMIN. Sets `req.user`. */
export const requireAdmin: RequestHandler = async (req, _res, next) => {
  const user = await getSessionUser(req);
  if (!user) throw AppError.unauthorized();
  if (user.role !== "ADMIN") throw AppError.forbidden("Only the store admin can do this");
  req.user = user;
  next();
};

/** Returns `req.user` inside a route guarded by `requireAuth` or `requireAdmin`. */
export function currentUser(req: Request): DbUser {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
}
