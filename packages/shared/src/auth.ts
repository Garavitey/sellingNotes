import { z } from "zod";
import { Id, IsoDateTime } from "./common";

export const Role = z.enum(["ADMIN", "BUYER"]);
export type Role = z.infer<typeof Role>;

export const PASSWORD_MIN_LENGTH = 8;
/**
 * bcrypt only looks at the first 72 **bytes** (UTF-8), not characters. "é" is 2 bytes and
 * most emoji are 4, so a 40-character password can already be over the limit.
 */
export const PASSWORD_MAX_BYTES = 72;

/** Length of a string in UTF-8 bytes, which is what bcrypt counts. */
export function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

export const Email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const Password = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
  .refine(
    (value) => utf8ByteLength(value) <= PASSWORD_MAX_BYTES,
    "This password is too long. Use fewer characters (accented letters and emoji count as more than one)",
  );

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
  // A generous character cap only stops absurd bodies; bcrypt ignores bytes after the 72nd.
  password: z.string().min(1, "Enter your password").max(1024),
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
