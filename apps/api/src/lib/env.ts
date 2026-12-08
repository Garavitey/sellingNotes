import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Absolute path of apps/api: the nearest folder with a package.json. Works from src/ and dist/. */
function findApiRoot() {
  let dir = path.dirname(fileURLToPath(import.meta.url));
  while (!existsSync(path.join(dir, "package.json"))) {
    const parent = path.dirname(dir);
    if (parent === dir) throw new Error("Could not find apps/api/package.json");
    dir = parent;
  }
  return dir;
}

export const apiRoot = findApiRoot();

/** Loads the repo-root .env, if present. Variables already set in the environment win. */
export function loadRootEnv() {
  const rootEnv = path.resolve(apiRoot, "../../.env");
  if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);
}

export const DEFAULT_DATABASE_URL = "file:./prisma/dev.db";

/**
 * Turns `file:./relative.db` into an absolute `file:` URL resolved against apps/api,
 * so the Prisma CLI, the dev server and the tests all use the same file whatever the cwd.
 */
export function resolveDatabaseUrl(url = process.env.DATABASE_URL || DEFAULT_DATABASE_URL) {
  if (!url.startsWith("file:")) return url;
  return `file:${path.resolve(apiRoot, url.slice("file:".length))}`;
}
