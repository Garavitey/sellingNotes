import { loadRootEnv, resolveDatabaseUrl } from "./lib/env";

// Load the repo-root .env (if present) before reading any variables.
loadRootEnv();

const isProduction = process.env.NODE_ENV === "production";

/** A production JWT secret must be at least this long (32 bytes of hex or base64 is plenty). */
export const MIN_JWT_SECRET_LENGTH = 32;

/** Values copied from examples and docs. Never accepted in production, whatever their length. */
const PLACEHOLDER_SECRETS = new Set([
  "change-me",
  "changeme",
  "change_me",
  "change-me-please",
  "secret",
  "jwt-secret",
  "your-secret",
  "test-secret",
  "dev-only-insecure-secret",
]);

function looksLikePlaceholder(secret: string) {
  const normalized = secret.trim().toLowerCase();
  return PLACEHOLDER_SECRETS.has(normalized) || /change[-_ ]?me|placeholder/.test(normalized);
}

/**
 * Picks the secret that signs session JWTs.
 * In production it must be set, must not be a placeholder such as `change-me`, and must be
 * at least 32 characters long. Outside production a fixed dev secret is used when it is unset.
 */
export function resolveJwtSecret(
  secret: string | undefined,
  { production }: { production: boolean },
): string {
  if (!production) return secret || "dev-only-insecure-secret";

  if (!secret) throw new Error("JWT_SECRET must be set in production");
  if (looksLikePlaceholder(secret)) {
    throw new Error("JWT_SECRET is a placeholder value. Generate a random secret for production");
  }
  if (secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long in production`,
    );
  }
  return secret;
}

export const config = {
  port: Number(process.env.API_PORT ?? 4000),
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
  databaseUrl: resolveDatabaseUrl(),
  jwtSecret: resolveJwtSecret(process.env.JWT_SECRET, { production: isProduction }),
  /** How long a login lasts. */
  sessionDays: 7,
  isProduction,
};
