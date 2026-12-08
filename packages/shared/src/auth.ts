import { z } from "zod";
import { Id, IsoDateTime } from "./common";

export const Role = z.enum(["ADMIN", "BUYER"]);
export type Role = z.infer<typeof Role>;

/** bcrypt only looks at the first 72 bytes, so cap passwords there. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

export const Email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const Password = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters`);

/** A user as the API returns it. Never includes the password hash. */
export const User = z.object({
  id: Id,
  email: z.email(),
  name: z.string(),
  role: Role,
  createdAt: IsoDateTime,
});
export type User = z.infer<typeof User>;

/** POST /api/auth/register: creates a BUYER and sets the session cookie. */
export const RegisterRequest = z.object({
  email: Email,
  password: Password,
  name: z.string().trim().min(1, "Enter your name").max(80),
});
export type RegisterRequest = z.infer<typeof RegisterRequest>;

/** POST /api/auth/login: sets the session cookie. */
export const LoginRequest = z.object({
  email: Email,
  // Don't enforce the length rules here, so old or odd passwords still get a clean 401.
  password: z.string().min(1, "Enter your password").max(PASSWORD_MAX_LENGTH),
});
export type LoginRequest = z.infer<typeof LoginRequest>;

/** Response of register, login and GET /api/auth/me. */
export const AuthResponse = z.object({ user: User });
export type AuthResponse = z.infer<typeof AuthResponse>;

/** GET /api/auth/me: the current user, or 401. */
export const MeResponse = AuthResponse;
export type MeResponse = AuthResponse;

/** Name of the httpOnly cookie that holds the session JWT. */
export const AUTH_COOKIE_NAME = "sn_session";
