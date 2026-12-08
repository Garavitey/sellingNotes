import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";
import { apiRoot } from "../src/lib/env";

/** Recreates prisma/test.db from the migrations before the test run. */
export default function setup() {
  const dbFile = path.join(apiRoot, "prisma/test.db");
  for (const suffix of ["", "-journal", "-wal", "-shm"]) rmSync(dbFile + suffix, { force: true });

  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    cwd: apiRoot,
    env: { ...process.env, DATABASE_URL: `file:${dbFile}` },
    stdio: "pipe",
  });
}
