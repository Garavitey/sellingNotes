import { loadRootEnv, resolveDatabaseUrl } from "./lib/env";

// Load the repo-root .env (if present) before reading any variables.
loadRootEnv();

const isProduction = process.env.NODE_ENV === "production";

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (isProduction) throw new Error("JWT_SECRET must be set in production");
  return "dev-only-insecure-secret";
}

export const config = {
  port: Number(process.env.API_PORT ?? 4000),
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
  databaseUrl: resolveDatabaseUrl(),
  jwtSecret: jwtSecret(),
  /** How long a login lasts. */
  sessionDays: 7,
  isProduction,
};
