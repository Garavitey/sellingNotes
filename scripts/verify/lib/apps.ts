// Builds and starts the real apps for a verify run, against a scratch verify database.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import type { Verifier } from "./harness";
import { API_DIR, REPO_ROOT, WEB_DIR } from "./paths";
import { freePort, run, runOrThrow, type Server, startServer } from "./proc";

const BIN = path.join(REPO_ROOT, "node_modules/.bin");

/** Credentials the verify seed uses. Random per run, so nothing depends on a local .env. */
export const VERIFY_ADMIN = {
  email: "admin@verify.test",
  password: `verify-${randomBytes(9).toString("base64url")}`,
};

/** A production-strength secret for the API under test (it runs with NODE_ENV=production). */
export const VERIFY_JWT_SECRET = randomBytes(32).toString("hex");

/** Env for anything that touches the verify DB. Overrides whatever the repo-root .env says. */
export function verifyDbEnv(dbFile: string): NodeJS.ProcessEnv {
  return {
    ...process.env,
    DATABASE_URL: `file:${dbFile}`,
    ADMIN_EMAIL: VERIFY_ADMIN.email,
    ADMIN_PASSWORD: VERIFY_ADMIN.password,
  };
}

/**
 * Creates a fresh scratch database for this step: deletes the file (and its journal),
 * applies the migrations with `prisma migrate deploy` and runs the real seed command.
 * `migrate reset` is deliberately not used: Prisma blocks it when an AI agent runs it.
 */
export async function prepareVerifyDb(v: Verifier): Promise<string> {
  const dbFile = path.join(API_DIR, "prisma", `verify-${v.step.id}.db`);
  removeDb(dbFile);
  const env = verifyDbEnv(dbFile);
  const logFile = v.artifact("db.log");
  await runOrThrow(path.join(BIN, "prisma"), ["migrate", "deploy"], { cwd: API_DIR, env, logFile });
  await seedVerifyDb(v, dbFile);
  return dbFile;
}

/** Runs `npm run db:seed` (the real seed script) against the verify DB. */
export async function seedVerifyDb(v: Verifier, dbFile: string) {
  await runOrThrow("npm", ["run", "db:seed", "-w", "@sellingnotes/api"], {
    cwd: REPO_ROOT,
    env: verifyDbEnv(dbFile),
    logFile: v.artifact("db.log"),
  });
}

function removeDb(dbFile: string) {
  for (const suffix of ["", "-journal", "-wal", "-shm"]) rmSync(dbFile + suffix, { force: true });
}

const builds = new Map<string, Promise<void>>();
const lastKeyInSlot = new Map<string, string>();

/**
 * Builds a workspace once per verify process, even if several steps need it.
 * `slot` names the output folder: a build with a different key in the same slot replaces it
 * (apps/web/.next holds one build at a time), so it is rebuilt when the key changes.
 */
function buildOnce(key: string, v: Verifier, build: () => Promise<unknown>, slot = key) {
  let pending = builds.get(key);
  if (lastKeyInSlot.get(slot) !== key) pending = undefined;
  lastKeyInSlot.set(slot, key);
  if (!pending) {
    console.log(`  building ${key} ...`);
    pending = build().then(() => undefined);
    builds.set(key, pending);
  }
  return pending.catch((err: unknown) => {
    throw new Error(
      `Building ${key} failed (log: ${path.relative(REPO_ROOT, v.artifact("build.log"))})\n${String(err)}`,
    );
  });
}

/** `npm run build -w @sellingnotes/api` → apps/api/dist (tsup). */
export function buildApi(v: Verifier) {
  return buildOnce("api", v, () =>
    runOrThrow("npm", ["run", "build", "-w", "@sellingnotes/api"], {
      cwd: REPO_ROOT,
      logFile: v.artifact("build.log"),
    }),
  );
}

/**
 * `next build` for apps/web. `NEXT_PUBLIC_API_URL` is inlined at build time, so pass the
 * verify API's URL when the pages call the API.
 */
export function buildWeb(
  v: Verifier,
  { apiUrl, showStyleguide = false }: { apiUrl: string; showStyleguide?: boolean },
) {
  // Each build overwrites apps/web/.next, so key it by everything that changes the output.
  return buildOnce(
    `web (${apiUrl}${showStyleguide ? ", styleguide" : ""})`,
    v,
    () =>
      runOrThrow("npm", ["run", "build", "-w", "@sellingnotes/web"], {
        cwd: REPO_ROOT,
        env: {
          ...process.env,
          NEXT_PUBLIC_API_URL: apiUrl,
          NEXT_TELEMETRY_DISABLED: "1",
          // /styleguide is a 404 in production builds unless this is set (apps/web/lib/config.ts).
          SHOW_STYLEGUIDE: showStyleguide ? "1" : "",
        },
        logFile: v.artifact("build.log"),
        timeoutMs: 15 * 60_000,
      }),
    "web",
  );
}

export interface ApiOptions {
  dbFile: string;
  port?: number;
  webOrigin?: string;
  env?: NodeJS.ProcessEnv;
}

/** Starts the built API (`node dist/index.js`) in production mode on a spare port. */
export async function startApi(v: Verifier, options: ApiOptions): Promise<Server> {
  const port = options.port ?? (await freePort());
  const server = await startServer("node", ["dist/index.js"], {
    name: "API",
    cwd: API_DIR,
    port,
    readyPath: "/api/health",
    logFile: v.artifact("api.log"),
    env: {
      ...verifyDbEnv(options.dbFile),
      NODE_ENV: "production",
      API_PORT: String(port),
      JWT_SECRET: VERIFY_JWT_SECRET,
      WEB_ORIGIN: options.webOrigin ?? "http://127.0.0.1:3999",
      ...options.env,
    },
  });
  v.onCleanup(server.stop);
  return server;
}

/** Starts the built web app (`next start`) on a spare port. */
export async function startWeb(
  v: Verifier,
  options: { port?: number; apiUrl?: string; showStyleguide?: boolean } = {},
) {
  const port = options.port ?? (await freePort());
  const server = await startServer(path.join(BIN, "next"), ["start", "-p", String(port)], {
    name: "Web",
    cwd: WEB_DIR,
    port,
    readyPath: "/",
    logFile: v.artifact("web.log"),
    timeoutMs: 90_000,
    env: {
      ...process.env,
      NODE_ENV: "production",
      NEXT_TELEMETRY_DISABLED: "1",
      SHOW_STYLEGUIDE: options.showStyleguide ? "1" : "",
      ...(options.apiUrl ? { NEXT_PUBLIC_API_URL: options.apiUrl } : {}),
    },
  });
  v.onCleanup(server.stop);
  return server;
}

// ---------- Reading the verify DB directly ----------

type Row = Record<string, unknown>;
interface Sqlite {
  all(sql: string, ...params: (string | number | null)[]): Row[];
  run(sql: string, ...params: (string | number | null)[]): void;
  close(): void;
}

/** Opens a SQLite file with Node's built-in driver (no extra dependency). */
export async function openSqlite(file: string): Promise<Sqlite> {
  if (!existsSync(file)) throw new Error(`No database at ${file}`);
  // node:sqlite prints an ExperimentalWarning on Node 22; it's noise here.
  const emit = process.emitWarning;
  process.emitWarning = ((warning: string | Error, ...rest: unknown[]) => {
    if (String(warning).includes("SQLite")) return;
    (emit as (...args: unknown[]) => void).call(process, warning, ...rest);
  }) as typeof process.emitWarning;
  const { DatabaseSync } = await import("node:sqlite");
  process.emitWarning = emit;
  const db = new DatabaseSync(file);
  return {
    all: (sql, ...params) => db.prepare(sql).all(...params) as Row[],
    run: (sql, ...params) => void db.prepare(sql).run(...params),
    close: () => db.close(),
  };
}

// ---------- Running named unit tests ----------

interface VitestAssertion {
  ancestorTitles: string[];
  title: string;
  status: string;
  failureMessages?: string[];
}
interface VitestReport {
  testResults: { name: string; assertionResults: VitestAssertion[] }[];
}

const vitestRuns = new Map<string, Promise<VitestReport>>();

/**
 * Runs one workspace's Vitest suite once (JSON reporter) and returns the report.
 * Criteria proven by a unit test look their test up by file and name.
 */
function vitestReport(v: Verifier, workspaceDir: string): Promise<VitestReport> {
  let pending = vitestRuns.get(workspaceDir);
  if (!pending) {
    const name = path.basename(workspaceDir);
    const outputFile = v.artifact(`vitest-${name}.json`);
    pending = (async () => {
      // A failing test exits non-zero; the report still says which ones passed.
      await run(
        path.join(BIN, "vitest"),
        ["run", "--reporter=json", `--outputFile=${outputFile}`],
        {
          cwd: workspaceDir,
          logFile: v.artifact(`vitest-${name}.log`),
        },
      );
      if (!existsSync(outputFile)) throw new Error(`Vitest wrote no report for ${name}`);
      return JSON.parse(readFileSync(outputFile, "utf8")) as VitestReport;
    })();
    vitestRuns.set(workspaceDir, pending);
  }
  return pending;
}

/**
 * Passes if each of `names` is the exact full name of a test in `file` (relative to the
 * workspace) and every one of them passed. Full names join describe blocks and the test title
 * with " > ". Names must match exactly: renaming or deleting a test breaks its criterion.
 */
export async function expectTestsPass(
  v: Verifier,
  workspaceDir: string,
  file: string,
  names: string[],
): Promise<string> {
  const report = await vitestReport(v, workspaceDir);
  const absolute = path.join(workspaceDir, file);
  const relative = path.relative(REPO_ROOT, absolute);
  const suite = report.testResults.find((t) => t.name === absolute);
  if (!suite) throw new Error(`No test file ${relative}`);
  const fullName = (a: VitestAssertion) => [...a.ancestorTitles, a.title].join(" > ");
  for (const name of names) {
    const matches = suite.assertionResults.filter((a) => fullName(a) === name);
    if (matches.length !== 1) {
      throw new Error(
        `Expected exactly one test named "${name}" in ${relative}, found ${matches.length}`,
      );
    }
    const [test] = matches;
    if (test!.status !== "passed") {
      throw new Error(
        `Test ${test!.status}: ${name}\n${(test!.failureMessages?.[0] ?? "").split("\n").slice(0, 4).join("\n")}`,
      );
    }
  }
  return `${relative}: ${names.length} named test${names.length === 1 ? "" : "s"} passed`;
}
