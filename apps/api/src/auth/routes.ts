import {
  type AuthResponse,
  LoginRequest,
  type OkResponse,
  RegisterRequest,
} from "@sellingnotes/shared";
import { Router } from "express";
import { db } from "../lib/db";
import { AppError } from "../lib/errors";
import { currentUser, requireAuth } from "../middleware/auth";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import { clearSessionCookie, setSessionCookie, toUser } from "./session";

export const authRouter = Router();

const EMAIL_TAKEN = "An account with this email already exists";

authRouter.post("/register", async (req, res) => {
  const { email, password, name } = RegisterRequest.parse(req.body);

  if (await db.user.findUnique({ where: { email } })) throw AppError.conflict(EMAIL_TAKEN);

  let user;
  try {
    user = await db.user.create({
      data: { email, name, passwordHash: await hashPassword(password), role: "BUYER" },
    });
  } catch (err) {
    // Two registrations with the same email at once: the unique index catches the second.
    if (isUniqueViolation(err)) throw AppError.conflict(EMAIL_TAKEN);
    throw err;
  }

  setSessionCookie(res, user);
  const body: AuthResponse = { user: toUser(user) };
  res.status(201).json(body);
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = LoginRequest.parse(req.body);

  const user = await db.user.findUnique({ where: { email } });
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw AppError.unauthorized("Wrong email or password");

  setSessionCookie(res, user);
  const body: AuthResponse = { user: toUser(user) };
  res.json(body);
});

authRouter.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  const body: OkResponse = { ok: true };
  res.json(body);
});

authRouter.get("/me", requireAuth, (req, res) => {
  const body: AuthResponse = { user: toUser(currentUser(req)) };
  res.json(body);
});

function isUniqueViolation(err: unknown) {
  return typeof err === "object" && err !== null && "code" in err && err.code === "P2002";
}
