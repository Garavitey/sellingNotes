import bcrypt from "bcryptjs";

const ROUNDS = 10;

export function hashPassword(password: string) {
  return bcrypt.hash(password, ROUNDS);
}

export function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

/**
 * A real hash of a random string. Login compares against it when the email is unknown,
 * so "no such user" and "wrong password" take the same time.
 */
export const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", ROUNDS);
