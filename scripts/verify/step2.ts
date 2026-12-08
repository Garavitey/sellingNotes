// verify:step2: contract, database and auth, checked against the real built API.
// The API runs with NODE_ENV=production (`node dist/index.js`) on a scratch database.
import {
  ApiError,
  AUTH_COOKIE_NAME,
  AuthResponse,
  HealthResponse,
  OkResponse,
} from "@sellingnotes/shared";
import { createHmac, randomBytes } from "node:crypto";
import path from "node:path";
import {
  buildApi,
  expectTestsPass,
  openSqlite,
  prepareVerifyDb,
  seedVerifyDb,
  startApi,
  VERIFY_ADMIN,
  verifyDbEnv,
} from "./lib/apps";
import { assert, assertEqual, defineStep, fail } from "./lib/harness";
import { describe, HttpClient, type HttpResponse, parseSetCookie, responseLog } from "./lib/http";
import { API_DIR, SHARED_DIR } from "./lib/paths";
import { freePort, startServer } from "./lib/proc";

const criteria = [
  { id: "S2-01", title: "GET /api/health returns 200 {ok:true} from the built API" },
  { id: "S2-02", title: "Register creates a BUYER (201) and sets the cookie; /me returns them" },
  { id: "S2-03", title: "Logout clears the cookie, then /me returns 401 UNAUTHORIZED" },
  { id: "S2-04", title: "Session cookie is HttpOnly, SameSite=Lax, Path=/, Secure in production" },
  { id: "S2-05", title: "Register ignores a role field: it can't create an ADMIN" },
  { id: "S2-06", title: "Duplicate email (any case) returns 409 CONFLICT and sets no cookie" },
  { id: "S2-07", title: "Login with the right password (any email case) returns 200 + cookie" },
  { id: "S2-08", title: "Wrong password and unknown email both return the same 401, no cookie" },
  { id: "S2-09", title: "Bad register input returns 400 VALIDATION_ERROR with field issues" },
  { id: "S2-10", title: "Malformed JSON returns exactly the fixed 400 body, no parser details" },
  { id: "S2-11", title: "Unknown /api routes return a JSON 404 NOT_FOUND" },
  { id: "S2-12", title: "Garbage, re-signed, other-secret and alg:none tokens return 401" },
  { id: "S2-13", title: "The seeded admin can log in and /me reports role ADMIN" },
  { id: "S2-14", title: "requireAuth/requireAdmin: 401 logged out, 403 buyer, DB role wins" },
  { id: "S2-15", title: "Stored passwords are bcrypt hashes ($2…) that verify" },
  { id: "S2-16", title: "Seed: 1 admin, 6 products (4 published/2 draft), INR prices ≥ ₹1, files" },
  {
    id: "S2-17",
    title: "Re-seeding keeps the admin's edits and deletions; no samples into a stocked store",
  },
  { id: "S2-18", title: "Production API refuses a placeholder or short JWT_SECRET" },
  { id: "S2-19", title: "Passwords are capped at 72 bytes (UTF-8), not 72 characters" },
  { id: "S2-20", title: "Every error body matches ApiError, with code from the ErrorCode enum" },
  { id: "S2-21", title: "No response in the run contains passwordHash or a bcrypt hash" },
];

/** The fixed message for a body that isn't valid JSON (apps/api/src/lib/errors.ts). */
const MALFORMED_JSON_MESSAGE = "The request body is not valid JSON";

const BCRYPT = /\$2[aby]?\$\d\d\$[./A-Za-z0-9]{53}/;

const b64url = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

/** A JWT for forged-token checks. With no key it is an unsigned `alg: none` token. */
function signJwt(header: object, claims: object, key?: Buffer) {
  const body = `${b64url(header)}.${b64url(claims)}`;
  if (!key) return `${body}.`;
  return `${body}.${createHmac("sha256", key).update(body).digest("base64url")}`;
}

function sessionCookie(res: HttpResponse) {
  const raw = res.setCookies.find((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`));
  return raw ? parseSetCookie(raw) : undefined;
}

function expectError(res: HttpResponse, status: number, code: string) {
  assertEqual(res.status, status, `${describe(res)} status`);
  const parsed = ApiError.safeParse(res.json);
  if (!parsed.success)
    fail(`${describe(res)}: body is not the ApiError shape: ${res.text.slice(0, 200)}`);
  assertEqual(parsed.data.error.code, code, `${describe(res)} error.code`);
  return parsed.data.error;
}

function uniqueEmail(tag: string) {
  return `${tag}-${randomBytes(4).toString("hex")}@Verify.Test`;
}

export default defineStep({
  id: "step2",
  title: "Contract, database and auth (API)",
  implemented: true,
  criteria,
  async run(v) {
    await buildApi(v);
    const dbFile = await prepareVerifyDb(v);
    const api = await startApi(v, { dbFile });
    v.note(`API: \`node apps/api/dist/index.js\` with NODE_ENV=production on ${api.url}.`);
    v.note(
      `Database: ${path.relative(API_DIR, dbFile)} (deleted, migrated and seeded for this run).`,
    );
    const http = () => new HttpClient(api.url);
    const buyer = { email: uniqueEmail("asha"), password: "correct horse battery", name: "Asha" };

    await v.check("S2-01", async () => {
      const res = await http().get("/api/health");
      assertEqual(res.status, 200, "status");
      const body = HealthResponse.safeParse(res.json);
      assert(body.success, `body is ${res.text}`);
      return `${describe(res)} ${res.text}`;
    });

    const session = http();
    await v.check("S2-02", async () => {
      const res = await session.post("/api/auth/register", buyer);
      assertEqual(res.status, 201, describe(res));
      const { user } = AuthResponse.parse(res.json);
      assertEqual(user.email, buyer.email.toLowerCase(), "email is stored lower-case");
      assertEqual(user.role, "BUYER", "role");
      assert(sessionCookie(res), "no session cookie was set");
      const me = await session.get("/api/auth/me");
      assertEqual(me.status, 200, describe(me));
      assertEqual(AuthResponse.parse(me.json).user.id, user.id, "/me user id");
      return `${describe(res)}, then ${describe(me)} as ${user.email}`;
    });

    let loginResponse: HttpResponse | undefined;
    await v.check("S2-04", async () => {
      loginResponse = await http().post("/api/auth/login", {
        email: buyer.email,
        password: buyer.password,
      });
      const cookie = sessionCookie(loginResponse);
      assert(cookie, "login set no session cookie");
      const attrs = cookie.attributes;
      assert(attrs.get("httponly") === true, `not HttpOnly: ${cookie.raw}`);
      assert(
        String(attrs.get("samesite")).toLowerCase() === "lax",
        `not SameSite=Lax: ${cookie.raw}`,
      );
      assertEqual(attrs.get("path"), "/", "Path");
      assert(attrs.get("secure") === true, `not Secure under NODE_ENV=production: ${cookie.raw}`);
      return cookie.raw.replace(/=[^;]+/, "=<jwt>");
    });

    await v.check("S2-03", async () => {
      const res = await session.post("/api/auth/logout");
      assertEqual(res.status, 200, describe(res));
      assert(OkResponse.safeParse(res.json).success, `body: ${res.text}`);
      const cleared = sessionCookie(res);
      assert(cleared, "logout did not send a Set-Cookie to clear the session");
      assert(!session.jar.has(AUTH_COOKIE_NAME), `cookie still set after logout: ${cleared.raw}`);
      const me = await session.get("/api/auth/me");
      expectError(me, 401, "UNAUTHORIZED");
      return `${describe(res)} cleared ${AUTH_COOKIE_NAME}; ${describe(me)}`;
    });

    await v.check("S2-05", async () => {
      const res = await http().post("/api/auth/register", {
        email: uniqueEmail("sneaky"),
        password: "password123",
        name: "Sneaky",
        role: "ADMIN",
      });
      assertEqual(res.status, 201, describe(res));
      assertEqual(AuthResponse.parse(res.json).user.role, "BUYER", "role");
      return `${describe(res)} with role:"ADMIN" in the body → role BUYER`;
    });

    await v.check("S2-06", async () => {
      const results: string[] = [];
      for (const email of [
        buyer.email,
        buyer.email.toUpperCase(),
        ` ${buyer.email.toLowerCase()} `,
      ]) {
        const res = await http().post("/api/auth/register", { ...buyer, email });
        expectError(res, 409, "CONFLICT");
        assert(!sessionCookie(res), `409 for ${email} still set a cookie`);
        results.push(`"${email}" → 409`);
      }
      return results.join(", ");
    });

    await v.check("S2-07", async () => {
      const client = http();
      const res = await client.post("/api/auth/login", {
        email: buyer.email.toUpperCase(),
        password: buyer.password,
      });
      assertEqual(res.status, 200, describe(res));
      assertEqual(AuthResponse.parse(res.json).user.email, buyer.email.toLowerCase(), "email");
      assert(sessionCookie(res), "no cookie");
      const me = await client.get("/api/auth/me");
      assertEqual(me.status, 200, describe(me));
      return `${describe(res)} with an upper-case email; ${describe(me)}`;
    });

    await v.check("S2-08", async () => {
      const wrong = await http().post("/api/auth/login", {
        email: buyer.email,
        password: "wrong-password",
      });
      const unknown = await http().post("/api/auth/login", {
        email: uniqueEmail("nobody"),
        password: buyer.password,
      });
      const a = expectError(wrong, 401, "UNAUTHORIZED");
      const b = expectError(unknown, 401, "UNAUTHORIZED");
      assertEqual(a.message, b.message, "the two messages must not reveal which emails exist");
      assert(!sessionCookie(wrong) && !sessionCookie(unknown), "a failed login set a cookie");
      return `wrong password and unknown email → 401 "${a.message}"`;
    });

    await v.check("S2-09", async () => {
      const valid = { email: uniqueEmail("valid"), password: "password123", name: "Valid" };
      const cases: [string, unknown, string][] = [
        ["short password", { ...valid, password: "short" }, "password"],
        ["invalid email", { ...valid, email: "not-an-email" }, "email"],
        ["blank name", { ...valid, name: "   " }, "name"],
        ["missing password", { email: valid.email, name: valid.name }, "password"],
        ["string body", "just a string", ""],
      ];
      const out: string[] = [];
      for (const [label, body, field] of cases) {
        const res = await http().post("/api/auth/register", body);
        const error = expectError(res, 400, "VALIDATION_ERROR");
        if (field) {
          const paths = error.issues?.map((i) => i.path) ?? [];
          assert(
            paths.includes(field),
            `${label}: issues ${JSON.stringify(paths)} lack "${field}"`,
          );
        }
        assert(!sessionCookie(res), `${label}: a 400 set a cookie`);
        out.push(`${label} → 400${field ? ` (${field})` : ""}`);
      }
      // None of the invalid registrations created an account.
      const login = await http().post("/api/auth/login", { email: valid.email, password: "short" });
      expectError(login, 401, "UNAUTHORIZED");
      return out.join(", ");
    });

    await v.check("S2-10", async () => {
      const res = await http().request("POST", "/api/auth/register", {
        body: '{"email": "a@b.co", "password": ',
        headers: { "content-type": "application/json" },
      });
      expectError(res, 400, "VALIDATION_ERROR");
      // The whole body is fixed: nothing from the parser may reach the client.
      const expected = {
        error: { code: "VALIDATION_ERROR", message: MALFORMED_JSON_MESSAGE },
      };
      assertEqual(JSON.stringify(res.json), JSON.stringify(expected), "malformed-JSON body");
      const rest = res.text.replace(MALFORMED_JSON_MESSAGE, "");
      for (const leak of [
        /JSON/,
        /position \d+/,
        /Unexpected (token|end)/i,
        /\n\s+at /,
        /SyntaxError/,
        /node_modules/,
        /stack/i,
      ]) {
        assert(!leak.test(rest), `body leaks parser details (${leak}): ${res.text.slice(0, 200)}`);
      }
      return `${describe(res)} ${res.text}`;
    });

    await v.check("S2-11", async () => {
      const get = await http().get("/api/does-not-exist");
      const post = await http().post("/api/auth/nope", {});
      expectError(get, 404, "NOT_FOUND");
      expectError(post, 404, "NOT_FOUND");
      assert(get.headers.get("content-type")?.includes("application/json"), "404 is not JSON");
      return `${describe(get)}, ${describe(post)}: JSON NOT_FOUND`;
    });

    await v.check("S2-12", async () => {
      const out: string[] = [];
      const good = sessionCookie(loginResponse!)!.value;
      const [header, payload] = good.split(".");
      const tampered = `${header}.${payload}.${randomBytes(32).toString("base64url")}`;
      const userId = String(JSON.parse(Buffer.from(payload!, "base64url").toString()).sub);
      const claims = { sub: userId, role: "ADMIN", exp: Math.floor(Date.now() / 1000) + 3600 };
      const otherSecret = signJwt({ alg: "HS256", typ: "JWT" }, claims, randomBytes(32));
      const unsigned = signJwt({ alg: "none", typ: "JWT" }, claims);
      for (const [label, token] of [
        ["garbage", "not.a.jwt"],
        ["bad signature", tampered],
        ["empty", ""],
        ["signed with another secret", otherSecret],
        ["alg none, claiming ADMIN", unsigned],
      ] as const) {
        const res = await http().request("GET", "/api/auth/me", {
          headers: { cookie: `${AUTH_COOKIE_NAME}=${token}` },
        });
        expectError(res, 401, "UNAUTHORIZED");
        out.push(`${label} → 401`);
      }
      return out.join(", ");
    });

    await v.check("S2-13", async () => {
      const client = http();
      const res = await client.post("/api/auth/login", {
        email: VERIFY_ADMIN.email,
        password: VERIFY_ADMIN.password,
      });
      assertEqual(res.status, 200, describe(res));
      const me = await client.get("/api/auth/me");
      assertEqual(AuthResponse.parse(me.json).user.role, "ADMIN", "role");
      return `admin from ADMIN_EMAIL/ADMIN_PASSWORD logged in; /me role ADMIN`;
    });

    await v.check("S2-14", async () => {
      // The real app has no admin route until Step 4a, so requireAdmin is proven by the
      // middleware tests; requireAuth is also proven live through /api/auth/me above (S2-03).
      const evidence = await expectTestsPass(v, API_DIR, "test/middleware.test.ts", [
        "requireAuth > returns 401 with the error shape when not logged in",
        "requireAuth > lets a logged-in buyer through and sets req.user",
        "requireAdmin > returns 401 when not logged in",
        "requireAdmin > returns 403 for a buyer",
        "requireAdmin > uses the role in the database, not the one in the token",
        "requireAdmin > lets an admin through",
      ]);
      return `${evidence}; live: /api/auth/me without a cookie → 401 (S2-03)`;
    });

    const sqlite = await openSqlite(dbFile);
    v.onCleanup(() => sqlite.close());

    await v.check("S2-15", async () => {
      const [row] = sqlite.all(
        "SELECT passwordHash FROM User WHERE email = ?",
        buyer.email.toLowerCase(),
      );
      const hash = String(row?.passwordHash ?? "");
      assert(BCRYPT.test(hash), `stored value is not a bcrypt hash: ${hash.slice(0, 7)}…`);
      assert(!hash.includes(buyer.password), "the hash contains the password");
      const tests = await expectTestsPass(v, API_DIR, "test/auth.test.ts", [
        "POST /api/auth/register > creates a BUYER, sets an httpOnly cookie and hides the hash",
      ]);
      return `verify DB hash starts ${hash.slice(0, 7)} (60 chars); ${tests}`;
    });

    await v.check("S2-16", async () => {
      const users = sqlite.all("SELECT email, role FROM User WHERE role = 'ADMIN'");
      assertEqual(users.length, 1, "admin count");
      assertEqual(users[0]!.email, VERIFY_ADMIN.email, "admin email");
      const products = sqlite.all(
        "SELECT slug, status, priceCents, currency, fileKey, fileName, fileSizeBytes, pageCount FROM Product",
      );
      assertEqual(products.length, 6, "product count");
      const published = products.filter((p) => p.status === "PUBLISHED");
      assertEqual(published.length, 4, "published count");
      assertEqual(products.filter((p) => p.status === "DRAFT").length, 2, "draft count");
      for (const p of products) {
        const price = p.priceCents;
        assert(
          typeof price === "number" && Number.isInteger(price) && price >= 100,
          `${String(p.slug)}: priceCents ${String(price)} is not an integer of at least 100`,
        );
        assertEqual(p.currency, "INR", `${String(p.slug)} currency`);
      }
      for (const p of published) {
        for (const field of ["fileKey", "fileName", "fileSizeBytes", "pageCount"]) {
          assert(
            p[field] !== null && p[field] !== "",
            `${String(p.slug)} is published without ${field}`,
          );
        }
      }
      const settings = sqlite.all("SELECT storeName FROM StoreSettings");
      assertEqual(settings.length, 1, "StoreSettings rows");
      const tests = await expectTestsPass(v, API_DIR, "test/seed.test.ts", [
        "seed > creates 1 admin, the store settings and 6 products (4 published, 2 drafts)",
      ]);
      return `1 admin, 6 products (4 PUBLISHED with files, 2 DRAFT), INR integer prices ≥ 100, store "${String(settings[0]!.storeName)}"; ${tests}`;
    });

    await v.check("S2-17", async () => {
      const slug = "dsa-patterns-handbook";
      sqlite.run(
        "UPDATE Product SET title = 'Edited by admin', priceCents = 12300, status = 'DRAFT' WHERE slug = ?",
        slug,
      );
      sqlite.run("UPDATE StoreSettings SET storeName = 'Renamed Store'");
      sqlite.run("DELETE FROM Product WHERE slug = 'graph-algorithms-cheat-sheet'");
      await seedVerifyDb(v, dbFile);
      const [p] = sqlite.all("SELECT title, priceCents, status FROM Product WHERE slug = ?", slug);
      assertEqual(p?.title, "Edited by admin", "edited title after re-seed");
      assertEqual(p?.priceCents, 12300, "edited price after re-seed");
      assertEqual(p?.status, "DRAFT", "edited status after re-seed");
      const [s] = sqlite.all("SELECT storeName FROM StoreSettings");
      assertEqual(s?.storeName, "Renamed Store", "edited store name after re-seed");
      assertEqual(sqlite.all("SELECT id FROM Product").length, 5, "products after re-seed");
      assertEqual(
        sqlite.all("SELECT id FROM Product WHERE slug = 'graph-algorithms-cheat-sheet'").length,
        0,
        "the deleted sample product must stay deleted",
      );
      // The admin can still log in with the seeded password afterwards.
      const login = await http().post("/api/auth/login", {
        email: VERIFY_ADMIN.email,
        password: VERIFY_ADMIN.password,
      });
      assertEqual(login.status, 200, "admin login after re-seed");
      const tests = await expectTestsPass(v, API_DIR, "test/seed.test.ts", [
        "seed > does not overwrite the admin's edits to seeded products or store settings when re-run",
        "seed > does not bring back a seeded product the admin deleted",
        "seed > adds no sample products to a store that already has its own",
      ]);
      return `\`npm run db:seed\` re-run: edited product and store name kept, deleted product stays deleted; ${tests}`;
    });

    await v.check("S2-18", async () => {
      const out: string[] = [];
      for (const [label, secret] of [
        ["placeholder change-me", "change-me"],
        ["31 characters", "k".repeat(31)],
        ["unset", ""],
      ] as const) {
        const port = await freePort();
        try {
          const server = await startServer("node", ["dist/index.js"], {
            name: `API with ${label} secret`,
            cwd: API_DIR,
            port,
            readyPath: "/api/health",
            timeoutMs: 15_000,
            env: {
              ...verifyDbEnv(dbFile),
              NODE_ENV: "production",
              API_PORT: String(port),
              JWT_SECRET: secret,
            },
          });
          await server.stop();
          fail(`the API started with a ${label} JWT_SECRET`);
        } catch (err) {
          const message = String(err);
          if (!message.includes("exited before it was ready")) throw err;
          assert(/JWT_SECRET/.test(message), `exited, but not because of JWT_SECRET: ${message}`);
          out.push(`${label} → refused`);
        }
      }
      const tests = await expectTestsPass(v, API_DIR, "test/config.test.ts", [
        "resolveJwtSecret in production > requires a secret",
        "resolveJwtSecret in production > rejects placeholders such as change-me, whatever their length",
        "resolveJwtSecret in production > rejects a secret shorter than 32 characters",
        "resolveJwtSecret in production > accepts a long random secret",
      ]);
      return `${out.join(", ")}; ${tests}`;
    });

    await v.check("S2-19", async () => {
      const ok72 = await http().post("/api/auth/register", {
        email: uniqueEmail("bytes"),
        password: "é".repeat(36),
        name: "Bytes",
      });
      assertEqual(ok72.status, 201, "36 × é (72 bytes)");
      const over = await http().post("/api/auth/register", {
        email: uniqueEmail("bytes"),
        password: "é".repeat(37),
        name: "Bytes",
      });
      const error = expectError(over, 400, "VALIDATION_ERROR");
      assert(
        error.issues?.some((i) => i.path === "password"),
        "no password issue",
      );
      const tests = await expectTestsPass(v, SHARED_DIR, "src/contract.test.ts", [
        "RegisterRequest > caps the password at bcrypt's 72-byte limit, counted in bytes",
      ]);
      return `36×"é" (72 bytes) → 201, 37×"é" (74 bytes, 37 chars) → 400; ${tests}`;
    });

    await v.check("S2-20", async () => {
      const errors = responseLog.filter((r) => r.status >= 400);
      assert(errors.length >= 10, `only ${errors.length} error responses were seen`);
      for (const r of errors) {
        const parsed = ApiError.safeParse(r.json);
        if (!parsed.success)
          fail(`${describe(r)}: not an ApiError with a known code: ${r.text.slice(0, 200)}`);
      }
      const tests = await expectTestsPass(v, SHARED_DIR, "src/health.test.ts", [
        "contract > only accepts the known error codes",
      ]);
      return `${errors.length} error responses all parse with the strict ApiError schema; ${tests}`;
    });

    await v.check("S2-21", async () => {
      assert(responseLog.length >= 30, `only ${responseLog.length} responses were recorded`);
      for (const r of responseLog) {
        if (/passwordHash/i.test(r.text)) fail(`${describe(r)} contains "passwordHash"`);
        if (BCRYPT.test(r.text)) fail(`${describe(r)} contains a bcrypt hash`);
      }
      return `scanned ${responseLog.length} response bodies`;
    });
  },
});
