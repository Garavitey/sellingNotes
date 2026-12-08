# PLAN.md: sellingNotes design and build plan

## Goal

A modern website where **one seller** sells **digital products**. Version 1 sells only PDFs.

- **Admin:** adds, edits and publishes PDFs (title, description, price, cover image), sees orders and edits store settings.
- **Visitors:** see the store page with every published PDF and its price. They open a product page, then **Add to cart** or **Buy now**.
- **Buyers:** log in, buy (mock payment, always succeeds), then find the PDF in **My library** with a **Download** button (mock).

What's mocked for now:

- Payment
- File upload (metadata only: file name, size and page count)
- File download (returns a fake URL)

Each mock sits behind a named function so it can be replaced later.

## Architecture

```
┌──────────────┐   fetch (cookies)   ┌──────────────┐   Prisma   ┌──────────┐
│ apps/web     │ ──────────────────▶ │ apps/api     │ ─────────▶ │ SQLite   │
│ Next.js :3000│                     │ Express :4000│            │ dev.db   │
└──────┬───────┘                     └──────┬───────┘            └──────────┘
       │        imports types/schemas       │
       └────────────▶ packages/shared ◀─────┘
```

- **apps/web:** Next.js (App Router) + TypeScript + Tailwind + shadcn/ui. It calls the API through a typed client in `apps/web/lib/api.ts`.
- **apps/api:** Express + TypeScript + Prisma + SQLite. We can move to Postgres later by changing the Prisma provider. Auth uses bcrypt, with a JWT in an httpOnly cookie.
- **packages/shared:** zod schemas plus inferred types for every request and response. This is the contract.

## Data model (Prisma)

| Model             | Fields                                                                                                                                                                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **User**          | id, email (unique), passwordHash, name, role (`ADMIN` \| `BUYER`), createdAt                                                                                                                                                                                                    |
| **Product**       | id, slug (unique), title, description, priceCents, currency (default `INR`), type (`PDF`, an enum so more types can be added later), coverImageUrl?, pageCount?, status (`DRAFT` \| `PUBLISHED`), fileKey?, fileName?, fileSizeBytes? (mock file details), createdAt, updatedAt |
| **CartItem**      | id, userId, productId, createdAt. The pair (userId, productId) is unique.                                                                                                                                                                                                       |
| **Order**         | id, userId, totalCents, currency, status (`PAID`, set by the mock), paymentRef (mock), createdAt                                                                                                                                                                                |
| **OrderItem**     | id, orderId, productId, priceCents (price at time of purchase). **Owning an OrderItem is what allows a download.**                                                                                                                                                              |
| **StoreSettings** | id (single row), storeName, tagline, about, avatarUrl?                                                                                                                                                                                                                          |

Rules:

- Buyers see only `PUBLISHED` products.
- A product that has no file can't be published.
- If a buyer already owns a product, the page shows **Download** instead of **Buy now**, and the API rejects a second purchase with `409`.

## API contract (all under `/api`)

Errors use the shape `{ error: { code, message } }`. Every body is validated with the schemas in `packages/shared`.

**Auth**

| Method | Path             | Notes                                                         |
| ------ | ---------------- | ------------------------------------------------------------- |
| POST   | `/auth/register` | `{email, password, name}` creates a BUYER and sets the cookie |
| POST   | `/auth/login`    | `{email, password}` sets the cookie                           |
| POST   | `/auth/logout`   | clears the cookie                                             |
| GET    | `/auth/me`       | the current user, or 401                                      |

The admin user is seeded from the `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables.

**Public**

| Method | Path              | Notes                              |
| ------ | ----------------- | ---------------------------------- |
| GET    | `/health`         | `{ok: true}`                       |
| GET    | `/store`          | store settings                     |
| GET    | `/products`       | published products, newest first   |
| GET    | `/products/:slug` | a single published product, or 404 |

**Admin** (requires `requireAdmin`)

| Method               | Path                       | Notes                                                                                                                           |
| -------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| GET                  | `/admin/products`          | all products, drafts included                                                                                                   |
| POST                 | `/admin/products`          | create a product; the slug is generated from the title                                                                          |
| GET / PATCH / DELETE | `/admin/products/:id`      | read, update or delete; publish by setting `status`                                                                             |
| POST                 | `/admin/products/:id/file` | **mock upload:** body `{fileName, fileSizeBytes, pageCount?}`. Calls `mockFileStorage.save()` and stores the returned `fileKey` |
| GET                  | `/admin/orders`            | orders with their items and buyer email                                                                                         |
| GET                  | `/admin/stats`             | product count, order count, revenue                                                                                             |
| PATCH                | `/admin/store`             | update store settings                                                                                                           |

**Buyer** (requires `requireAuth`)

| Method | Path                     | Notes                                                                                              |
| ------ | ------------------------ | -------------------------------------------------------------------------------------------------- |
| GET    | `/cart`                  | items and total                                                                                    |
| POST   | `/cart/items`            | `{productId}` adds an item; adding the same item twice does nothing                                |
| DELETE | `/cart/items/:productId` | remove an item                                                                                     |
| POST   | `/checkout`              | buys the whole cart: `mockPaymentProvider.charge()` creates an Order and clears the cart           |
| POST   | `/checkout/buy-now`      | `{productId}` buys a single item, skipping the cart                                                |
| GET    | `/me/purchases`          | products the buyer owns, with purchase date                                                        |
| GET    | `/downloads/:productId`  | returns 403 if the buyer doesn't own it, otherwise `{url}` from `mockFileStorage.getDownloadUrl()` |

## Pages (apps/web)

**Storefront**

- `/`: store hero (name, tagline, about) and a grid of published PDFs showing cover, title, price and page count.
- `/products/[slug]`: cover, description, details (pages, file size), price, **Add to cart** and **Buy now**. Shows **Download** if the buyer already owns it.
- `/cart`: line items, total and **Checkout**.
- `/checkout/success`: confirmation with a link to the library.
- `/library`: purchased PDFs, each with a **Download** button. The download is mocked: it shows a toast or opens the mock URL.
- `/login`, `/register`.

If a buyer who isn't logged in clicks **Buy now** or **Add to cart**, they go to `/login?next=…`.

**Admin** (only for the ADMIN role, enforced by a layout guard)

- `/admin`: dashboard stats.
- `/admin/products`: table of products (status, price, edit).
- `/admin/products/new` and `/admin/products/[id]`: product form plus a **mock PDF picker**. The picker reads the selected file's name and size in the browser and sends only that metadata. It also has a **Publish** toggle.
- `/admin/orders`: orders list.
- `/admin/settings`: store name, tagline, about.

## Build steps

Each step is one session on its own `claude/...` branch. Merge a step to `main` before you start any step that depends on it.

**A step is done only when its acceptance criteria pass the verify gate** (see "Session workflow" in CLAUDE.md). Each criterion has an ID (`S2-01`, `S4B-03`…) and names its proof: a `verify` check with the same ID in `scripts/verify/<step>.ts`, a named unit test, or both. `npm run verify:<step>` checks every ID listed here against the real running app, and fails if this list and the script disagree.

**Who may change which verify script.** Each step owns `scripts/verify/<its step>.ts` and its criteria here. A later step may change an earlier step's script or criteria **only when its own criteria require it** (for example, 5a replacing the mock data that S3-01 relies on), must keep the earlier criteria's intent, and must say so in its summary and in "Notes / follow-ups". It must never weaken or delete an earlier check to get its own step to pass. `scripts/verify/lib/*` is shared: keep changes there backwards compatible, so every earlier step still passes. Steps on the same row of the "Parallel" column can run at the same time in separate sessions.

```
        ┌──▶ 2 (API: contract+DB+auth) ──┬──▶ 4a (product/admin API) ──┐
1 ──────┤                                └──▶ 4b (cart/checkout API) ──┼──▶ 6 (integration + E2E)
        └──▶ 3 (web: design system) ─────┬──▶ 5a (storefront UI) ──────┤
                                         └──▶ 5b (admin UI) ───────────┘
```

### [x] Step 1: Scaffold the monorepo

- **Owns:** the root `package.json` (workspaces and scripts), the tsconfig base, ESLint and Prettier config, `.gitignore`, `.env.example`, a skeleton of `apps/web` (Next.js + Tailwind + shadcn init, placeholder home page), a skeleton of `apps/api` (Express, `GET /api/health`, Vitest + supertest), a skeleton of `packages/shared` (exports one `HealthResponse` schema), and the command sections of CLAUDE.md and README.md.
- **Done when:**
  - `npm install && npm run dev` starts both apps.
  - `curl localhost:4000/api/health` returns `{"ok":true}`.
  - `npm run typecheck`, `npm run lint` and `npm test` all pass.

### [x] Step 2: Contract, database and auth (API). Can run in parallel with Step 3.

- **Owns:**
  - In `packages/shared/src/`: every schema in the API contract above.
  - In `apps/api/`: `prisma/schema.prisma`, the migrations, `prisma/seed.ts`, `src/auth/*`, `src/middleware/*`, `src/lib/db.ts`, `src/lib/errors.ts`, and the auth tests.
- **Seed data:** the admin user from env variables, store settings, and 6 sample PDF products (4 published, 2 drafts) with believable titles, prices and cover image URLs.
- **Acceptance criteria.** Proven by `npm run verify:step2`, which builds the API, runs it with `NODE_ENV=production` on a fresh verify database and calls it over HTTP. Where a unit test is named, the verify check runs it too.
  - **S2-01** `GET /api/health` on the built API returns 200 `{ok: true}`. _Proof: verify S2-01._
  - **S2-02** `POST /auth/register` creates a BUYER (201, email stored lower-case) and sets the session cookie; `GET /auth/me` then returns that user. _Proof: verify S2-02; `apps/api/test/auth.test.ts` › "round-trips register -> me -> logout -> me"._
  - **S2-03** `POST /auth/logout` returns `{ok: true}` and expires the cookie; `/auth/me` afterwards **must** return 401 `UNAUTHORIZED`. _Proof: verify S2-03._
  - **S2-04** The `sn_session` cookie is HttpOnly, SameSite=Lax, Path=/ and, in production, Secure. _Proof: verify S2-04._
  - **S2-05** Register **must not** create an admin: a `role` field in the body is ignored. _Proof: verify S2-05; auth.test.ts › "can't be used to create an admin"._
  - **S2-06** Registering an existing email, in any case or with spaces, returns 409 `CONFLICT` and sets no cookie. _Proof: verify S2-06._
  - **S2-07** Login with the right password returns 200 and the cookie, whatever the email's case. _Proof: verify S2-07._
  - **S2-08** A wrong password and an unknown email both return 401 with the **same** message, and set no cookie. _Proof: verify S2-08._
  - **S2-09** Bad register input (short password, invalid email, blank name, missing field, non-object body) returns 400 `VALIDATION_ERROR` with an issue for the field, and creates no account. _Proof: verify S2-09; auth.test.ts › "returns 400 with an email issue for an invalid email"._
  - **S2-10** Malformed JSON returns 400 with exactly `{"error": {"code": "VALIDATION_ERROR", "message": "The request body is not valid JSON"}}`: no stack trace, no parser message (`Unexpected token`, `Unexpected end`, `position N`) and no other fields. _Proof: verify S2-10._
  - **S2-11** Unknown `/api` routes (GET and POST) return a JSON 404 `NOT_FOUND`. _Proof: verify S2-11._
  - **S2-12** A garbage, empty or re-signed session token returns 401, and so do a well-formed token for a real user signed with a different secret and an unsigned `alg: none` token claiming `ADMIN`. _Proof: verify S2-12._
  - **S2-13** The admin seeded from `ADMIN_EMAIL`/`ADMIN_PASSWORD` can log in, and `/auth/me` reports `ADMIN`. _Proof: verify S2-13._
  - **S2-14** `requireAuth` returns 401 when logged out; `requireAdmin` returns 401 when logged out, 403 for a buyer, 200 for an admin, and uses the role in the database rather than the token. _Proof: verify S2-14 (runs `apps/api/test/middleware.test.ts`; the real app has no admin route until 4a, so requireAuth is also checked live through `/auth/me`)._
  - **S2-15** Stored passwords are bcrypt hashes (`$2…`) that verify against the password. _Proof: verify S2-15 (reads the verify DB); auth.test.ts › "creates a BUYER, sets an httpOnly cookie and hides the hash"._
  - **S2-16** The seed creates 1 admin, 6 products (4 `PUBLISHED`, 2 `DRAFT`) with integer INR prices of at least ₹1, file details (`fileKey`, `fileName`, `fileSizeBytes`, `pageCount`) on every published product, and 1 StoreSettings row. _Proof: verify S2-16 (reads the verify DB, and runs `apps/api/test/seed.test.ts` › "seed > creates 1 admin, the store settings and 6 products (4 published, 2 drafts)")._
  - **S2-17** Re-running the seed **must not** undo the admin's work: edited products and store settings keep their edits, a deleted sample product stays deleted, and a store that already has products gets no sample products. The admin can still log in. _Proof: verify S2-17 (edits and deletes in the verify DB, re-runs `npm run db:seed`); seed.test.ts._
  - **S2-18** In production the API **must not** start with an unset, placeholder (`change-me` and similar) or shorter-than-32-character `JWT_SECRET`. _Proof: verify S2-18 (starts the built API with each); `apps/api/test/config.test.ts`._
  - **S2-19** Passwords are capped at bcrypt's 72 **bytes** (UTF-8), not characters: 36×"é" is accepted, 37×"é" returns 400. _Proof: verify S2-19; `packages/shared/src/contract.test.ts` › "caps the password at bcrypt's 72-byte limit, counted in bytes"._
  - **S2-20** Every error response matches the `ApiError` schema, whose `code` is the `ErrorCode` enum. _Proof: verify S2-20; `packages/shared/src/health.test.ts` › "only accepts the known error codes"._
  - **S2-21** No response body in the whole run contains `passwordHash` or a bcrypt hash (register, login, me, errors). _Proof: verify S2-21; auth.test.ts checks register, login and me._

### [x] Step 3: Design system and layout (web). Can run in parallel with Step 2.

- **Owns:** `apps/web/app/layout.tsx`, the theme and tokens (`app/globals.css`, the Tailwind config), `components/ui/*` (shadcn), `components/site/*` (Header, Footer, ProductCard, PriceTag, EmptyState), `lib/api.ts` (typed fetch client), `lib/format.ts`, and `lib/mock-data.ts` (fixtures shaped like the seed data so the UI can be built before the APIs exist).
- **Must** follow `.claude/skills/frontend-design/SKILL.md`. Write the design plan (palette, type, layout) into `apps/web/DESIGN.md` first.
- **Acceptance criteria.** Proven by `npm run verify:step3`, which starts the built API on a fresh verify database, runs `next build` (with `SHOW_STYLEGUIDE=1`, see S6-05) and `next start`, and drives Chromium (Playwright). Screenshots go to `verify-artifacts/step3/`. The checks hold before and after Step 5a: `/` is compared with what the API serves, and until 5a `lib/mock-data.ts` mirrors the seed.
  - **S3-01** `/` returns 200 and shows the store name (h1) and tagline from `GET /api/store`, and one ProductCard per product from `GET /api/products`, in the same order, each linking to `/products/<slug>` with its title and formatted price, laid out in `MarginRow`s. _Proof: verify S3-01._
  - **S3-02** `/styleguide` returns 200 and shows every named component (Header, Footer, MarginRow, PageHeading, ProductCard, PriceTag, NoteCover, EmptyState, StatusBadge in both states, Button, Input, Textarea, Label, Switch, Badge, Table, Skeleton, Separator, ThemeToggle, CartLink, Dialog, DropdownMenu). Each panelled component appears in **both** the light and the dark panel; the dialog and the menu open. _Proof: verify S3-02._
  - **S3-03** No console errors and no uncaught exceptions on `/` and `/styleguide` (desktop light, desktop dark, iPhone 13). The only exception: 404s from `<Link>` prefetches of routes Steps 5a/5b build (`/library`, `/login`, `/register`, `/cart`, `/checkout`, `/admin`, `/products/*`). _Proof: verify S3-03._
  - **S3-04** No horizontal overflow on iPhone 13 for `/` and `/styleguide`, in light and dark. _Proof: verify S3-04._
  - **S3-05** Dark mode follows the system setting; the header switch toggles it, changes the page colours and survives a reload; switching back restores light. _Proof: verify S3-05._
  - **S3-06** Keyboard focus is visible on every header link and control: reaching it with Tab must visibly change its outline or box-shadow ring compared with the same element unfocused (a 1px border colour change alone doesn't count). _Proof: verify S3-06._
  - **S3-07** With `prefers-reduced-motion: reduce`, the cover "settle" animation **must not** run (control: it runs ≥ 0.3 s without the preference). _Proof: verify S3-07._
  - **S3-08** The header's "Log in" link (a `<Link>` styled with `buttonVariants`, no `cn`) keeps a visible outline border in both modes; `buttonVariants` merges conflicting classes itself. _Proof: verify S3-08; `apps/web/components/ui/button.test.ts`._
  - **S3-09** In dark mode the page edges stacked under covers are visible: edge-to-page contrast ≥ 3:1. _Proof: verify S3-09._
  - **S3-10** `NoteCover` uses no raw colours (hex, `rgb()`, `bg-white`/`bg-black`, colour arbitrary values); every cover and stack colour is a token in `globals.css`, set for both modes. _Proof: `apps/web/components/site/note-cover.test.ts` (run by verify S3-10)._
  - **S3-11** `formatFileSize` rounds fractional bytes and moves up a unit when rounding reaches 1024 (`1024*1023.7` → "1 MB"); `formatPrice` rejects negative amounts and formats 99 → "₹0.99" and 100000 → "₹1,000". _Proof: `apps/web/lib/format.test.ts` (run by verify S3-11)._
  - **S3-12** Screenshots of `/` and `/styleguide` on desktop and mobile, in light and dark, are saved for the reviewer. _Proof: verify S3-12._

### [ ] Step 4a: Product and admin APIs. Needs Step 2. Can run in parallel with 4b, 5a and 5b.

- **Owns:** `apps/api/src/routes/products.ts`, `routes/admin/*`, `src/services/mockFileStorage.ts` (the `save` function only), and their tests.
- **Acceptance criteria.** To be proven by `npm run verify:step4a` against the built API on a fresh verify database, and by the named tests.
  - **S4A-01** `GET /api/store` returns the seeded settings (`StoreSettingsResponse`). _Proof: verify S4A-01; `apps/api/test/products.test.ts`._
  - **S4A-02** `GET /api/products` returns only `PUBLISHED` products, newest first, as `PublicProduct`; drafts **must not** appear, and no item has `fileKey`, `fileName` or `status`. _Proof: verify S4A-02; products.test.ts._
  - **S4A-03** `GET /api/products/:slug` returns a published product; a draft's slug and an unknown slug both return 404 `NOT_FOUND`. _Proof: verify S4A-03; products.test.ts._
  - **S4A-04** Every `/api/admin/*` endpoint returns 401 when logged out and 403 `FORBIDDEN` for a buyer, and changes nothing. _Proof: verify S4A-04; `apps/api/test/admin-*.test.ts`._
  - **S4A-05** `GET /api/admin/products` returns all products, drafts included, with their file details. _Proof: verify S4A-05._
  - **S4A-06** `POST /api/admin/products` creates a `DRAFT` with a slug made from the title; a `status` field in the body is ignored (it is still a draft); a second product with the same title gets a different slug. Invalid input (empty title, float, negative or below-₹1 price, unknown currency, non-http cover URL) returns 400 `VALIDATION_ERROR`. _Proof: verify S4A-06; admin-products.test.ts._
  - **S4A-07** `GET /api/admin/products/:id` returns the product; an unknown id returns 404. _Proof: verify S4A-07._
  - **S4A-08** `PATCH /api/admin/products/:id` changes only the fields sent; changing the title **must not** change the slug. It returns 400 for an empty body, a negative, non-integer or below-₹1 price, an unknown status or a blank title, and 404 for an unknown id. _Proof: verify S4A-08; admin-products.test.ts._
  - **S4A-09** Publishing a product that has no file returns 400 `VALIDATION_ERROR` and the product stays `DRAFT` ("can't publish without a file"). _Proof: verify S4A-09; admin-products.test.ts._
  - **S4A-10** `POST /api/admin/products/:id/file` calls `mockFileStorage.save()` and stores `fileKey` (`mock/…pdf`), `fileName`, `fileSizeBytes` and `pageCount`. A non-PDF name, a size of 0 or over 200 MB returns 400. After attaching, publishing succeeds and the product appears on `GET /api/products`. _Proof: verify S4A-10; admin-products.test.ts; `src/services/mockFileStorage.test.ts`._
  - **S4A-11** Unpublishing hides the product again: it leaves `/api/products` and `/api/products/:slug` returns 404. _Proof: verify S4A-11._
  - **S4A-12** `DELETE /api/admin/products/:id` returns 204 and the product is gone; deleting a product someone has bought returns 409 `CONFLICT` (suggesting unpublish) and keeps it. _Proof: verify S4A-12; admin-products.test.ts._
  - **S4A-13** `GET /api/admin/orders` returns orders, newest first, with their items and the buyer's email (`AdminOrderListResponse`). _Proof: verify S4A-13; admin-orders.test.ts._
  - **S4A-14** `GET /api/admin/stats` reports product count, published count, order count and revenue in integer cents, matching the database. _Proof: verify S4A-14; admin-stats.test.ts._
  - **S4A-15** `PATCH /api/admin/store` updates the settings and `GET /api/store` shows the change; an empty body returns 400. _Proof: verify S4A-15; admin-store.test.ts._
  - **S4A-16** No public or buyer response contains `fileKey` or `passwordHash`. _Proof: verify S4A-16 (scans every response)._
  - **S4A-17** Every success body parses with its `packages/shared` schema, and every error body with `ApiError`. _Proof: verify S4A-17._

### [ ] Step 4b: Cart, checkout, purchases and download APIs. Needs Step 2. Can run in parallel with 4a, 5a and 5b.

- **Owns:** `apps/api/src/routes/cart.ts`, `routes/checkout.ts`, `routes/me.ts`, `routes/downloads.ts`, `src/services/mockPaymentProvider.ts`, `src/services/downloads.ts` (calls `mockFileStorage.getDownloadUrl`; if 4a's file isn't merged yet, create the function in its own file), and their tests.
- **Acceptance criteria.** To be proven by `npm run verify:step4b` against the built API on a fresh verify database, and by the named tests.
  - **S4B-01** Every buyer endpoint (`/cart`, `/cart/items`, `/cart/items/:productId`, `/checkout`, `/checkout/buy-now`, `/me/purchases`, `/downloads/:productId`) returns 401 when logged out. _Proof: verify S4B-01; `apps/api/test/cart.test.ts`, `checkout.test.ts`, `downloads.test.ts`._
  - **S4B-02** A new buyer's `GET /api/cart` is empty with `totalCents: 0` and `INR`. _Proof: verify S4B-02._
  - **S4B-03** `POST /api/cart/items` adds a published product; adding it again **must not** duplicate it; the total is the sum of the current prices. _Proof: verify S4B-03; cart.test.ts._
  - **S4B-04** Adding a draft or unknown product returns 404, and a bad body returns 400; the cart is unchanged. _Proof: verify S4B-04; cart.test.ts._
  - **S4B-05** `DELETE /api/cart/items/:productId` removes the item and returns the updated cart; removing an item that isn't there returns the cart unchanged. _Proof: verify S4B-05._
  - **S4B-06** `POST /api/checkout` with an empty cart returns 400 `VALIDATION_ERROR` and creates no order. _Proof: verify S4B-06; checkout.test.ts._
  - **S4B-07** `POST /api/checkout` charges through `mockPaymentProvider.charge()`, creates one `PAID` order with a `paymentRef` and one item per cart product at its current price, and **clears the cart**. `order.totalCents` equals the sum of `items[].priceCents` and the cart's `totalCents` just before checkout, and `currency` is `INR`. A cart holding a product that was unpublished after it was added **must not** be sold: checkout returns 400 `VALIDATION_ERROR`, creates no order and leaves the cart as it was. A deleted product drops out of the cart (cascade), so a cart left empty returns 400. _Proof: verify S4B-07; checkout.test.ts._
  - **S4B-08** `POST /api/checkout/buy-now` buys one product, returns the order with one item, `totalCents` equal to the product's price and `currency` `INR`, and leaves the cart untouched; a draft or unknown product returns 404 and creates no order. _Proof: verify S4B-08; checkout.test.ts._
  - **S4B-09** A repeat purchase returns 409 `CONFLICT` and creates no order: buy-now of an owned product, and checkout of a cart holding an owned product (the cart is left as it was). Adding a product the buyer already owns to the cart also returns 409. _Proof: verify S4B-09; checkout.test.ts, cart.test.ts._
  - **S4B-10** `GET /api/me/purchases` lists only this buyer's products with purchase date and order id, newest first; another buyer's purchases **must not** appear. A product unpublished after purchase stays in the list. _Proof: verify S4B-10._
  - **S4B-11** `GET /api/downloads/:productId` returns `{url}` from `mockFileStorage.getDownloadUrl()` for an owned product, including one that was unpublished after the purchase. _Proof: verify S4B-11; downloads.test.ts._
  - **S4B-12** Downloading a product the buyer doesn't own returns 403 `FORBIDDEN`, including one another buyer owns; an unknown product returns 404. _Proof: verify S4B-12; downloads.test.ts._
  - **S4B-13** Orders keep the price paid: a later price change doesn't change past orders, purchases or revenue. _Proof: verify S4B-13._
  - **S4B-14** Every body parses with its shared schema; products in cart, orders and purchases never include `fileKey`. _Proof: verify S4B-14._

### [ ] Step 5a: Storefront UI. Needs Step 3. Can run in parallel with 4a, 4b and 5b.

- **Owns:** `apps/web/app/(store)/*`: home, `products/[slug]`, cart, `checkout/success`, library, login, register.
- Start with `lib/mock-data.ts`. Once 4a and 4b are merged, switch to `lib/api.ts`.
- **Acceptance criteria.** To be proven by `npm run verify:step5a`, which starts the built API (fresh verify database) and `next start`, and drives Chromium. Screenshots of every page, desktop and mobile, light and dark, go to `verify-artifacts/step5a/`.
  - **S5A-01** `/` shows the store from `GET /api/store` and every published product from `GET /api/products` (title, price, page count); drafts **must not** appear; `app/(store)` imports nothing from `lib/mock-data.ts`. _Proof: verify S5A-01._
  - **S5A-02** `/products/[slug]` shows the cover, description, page count, file size, price, **Add to cart** and **Buy now**; a draft's or unknown slug shows the 404 page. _Proof: verify S5A-02._
  - **S5A-03** A logged-out visitor who clicks **Buy now** or **Add to cart** lands on `/login?next=…` and comes back to the product after logging in. `/cart` and `/library` also send them to `/login?next=…`. _Proof: verify S5A-03._
  - **S5A-04** Register and log in work through the forms; a wrong password shows an error, and invalid fields show their message next to the field. _Proof: verify S5A-04._
  - **S5A-05** **Buy now** completes the purchase and lands on `/checkout/success`, which links to the library. _Proof: verify S5A-05._
  - **S5A-06** `/library` lists the purchased PDF with a **Download** button; clicking it shows a toast or opens the mock URL. _Proof: verify S5A-06._
  - **S5A-07** On a product the buyer owns, the page shows **Download** instead of **Buy now** and **Add to cart**. _Proof: verify S5A-07._
  - **S5A-08** Cart flow: adding updates the header count, `/cart` shows line items and the total, remove works, **Checkout** lands on success and the cart is empty afterwards. _Proof: verify S5A-08._
  - **S5A-09** An empty cart and an empty library show their EmptyState. _Proof: verify S5A-09._
  - **S5A-10** No console errors on any store page (desktop and iPhone 13). _Proof: verify S5A-10._
  - **S5A-11** No horizontal overflow on iPhone 13, visible keyboard focus on every interactive element in the header and main flows, and dark mode works on every store page. _Proof: verify S5A-11._
  - **S5A-12** Pages are built from the Step 3 components (`MarginRow`, `PageHeading`, `ProductGrid`, `PriceTag`, `EmptyState`), not restyled copies. _Proof: verify S5A-12 (data-slot markers) and reviewer._
  - **S5A-13** `/login?next=` only follows same-origin relative paths: `next=/library` works, while `next=https://evil.example`, `next=//evil.example` and `next=/\evil.example` land on `/` after logging in. _Proof: verify S5A-13._
  - **S5A-14** **Log out** from the account menu ends the session: the header shows **Log in** again and `/library` sends the visitor to `/login`. _Proof: verify S5A-14._
  - **S5A-15** Screenshots of every store page (`/`, a product, `/cart`, `/checkout/success`, `/library`, `/login`, `/register`), desktop and mobile, light and dark, are saved for the reviewer. _Proof: verify S5A-15._

### [ ] Step 5b: Admin UI. Needs Step 3. Can run in parallel with 4a, 4b and 5a.

- **Owns:** `apps/web/app/admin/*` and `components/admin/*` (ProductForm, MockPdfPicker, OrdersTable, StatCard).
- **Acceptance criteria.** To be proven by `npm run verify:step5b` (built API on a fresh verify database, `next start`, Chromium). Screenshots go to `verify-artifacts/step5b/`.
  - **S5B-01** Every `/admin` page redirects a logged-out visitor to `/login?next=…` and a buyer away (to `/`), without showing admin data. _Proof: verify S5B-01._
  - **S5B-02** `/admin` shows the stats from `GET /api/admin/stats`. _Proof: verify S5B-02._
  - **S5B-03** `/admin/products` lists every product, drafts included, with its StatusBadge, price and an edit link. _Proof: verify S5B-03._
  - **S5B-04** The admin can create a product at `/admin/products/new`; invalid input (empty title, bad price) shows a message next to the field and creates nothing. _Proof: verify S5B-04._
  - **S5B-05** The mock PDF picker sends only the file's name, size and page count (no file bytes in the request) and then shows the file details. _Proof: verify S5B-05._
  - **S5B-06** The **Publish** toggle: without a file it shows the API's 400 message and the product stays a draft; with a file it publishes, and the product appears on `/`. _Proof: verify S5B-06._
  - **S5B-07** Edits save; delete asks for confirmation; deleting a bought product shows the 409 message and keeps it. _Proof: verify S5B-07._
  - **S5B-08** `/admin/orders` lists orders with buyer email, items and totals; `/admin/settings` saves the store name and the storefront header shows it. _Proof: verify S5B-08._
  - **S5B-09** No console errors, no horizontal overflow on iPhone 13, visible keyboard focus and working dark mode on every admin page. _Proof: verify S5B-09._
  - **S5B-10** Screenshots of every admin page (`/admin`, `/admin/products`, the new and edit forms, `/admin/orders`, `/admin/settings`), desktop and mobile, light and dark, are saved for the reviewer. _Proof: verify S5B-10._

### [ ] Step 6: Integration and end-to-end tests. Needs 4a, 4b, 5a and 5b.

- **Owns:** `e2e/*` and the Playwright config. It may also make small fixes anywhere.
- Remove the remaining uses of mock data from the UI.
- Write two Playwright tests:
  1. **Buyer:** register, browse, buy now, open the library, download.
  2. **Admin:** log in, add a PDF, publish it, check that it appears on `/`.
- **Acceptance criteria.** To be proven by `npm run verify:step6`, which seeds a fresh verify database, builds and starts both apps and runs the Playwright suite.
  - **S6-01** The buyer test passes: register, browse, buy now, open the library, download. _Proof: verify S6-01; `e2e/buyer.spec.ts`._
  - **S6-02** The admin test passes: log in, add a PDF, attach a file, publish it, see it on `/`. _Proof: verify S6-02; `e2e/admin.spec.ts`._
  - **S6-03** Both tests pass again on a second run against a freshly re-seeded database (no leftover state, no order dependence). _Proof: verify S6-03._
  - **S6-04** No app page imports `lib/mock-data.ts`. _Proof: verify S6-04 (searches `apps/web/app`)._
  - **S6-05** A production build made without `SHOW_STYLEGUIDE=1` serves `/styleguide` as a 404. _Proof: verify S6-05 (builds the web app without the flag); `apps/web/lib/config.test.ts` › "styleguideEnabled > is off in production unless SHOW_STYLEGUIDE=1"._
  - **S6-06** `npm run verify` passes for every earlier step on the same commit. _Proof: verify S6-06._

### Later (not scheduled)

- Real payments (Razorpay or Stripe, plus webhooks).
- Real file storage (S3 or R2) with expiring signed download URLs, and watermarking.
- Order emails.
- More product types (video links, templates, bundles).
- Coupons.
- Multiple sellers.
- Deployment (web on Vercel, API on Fly or Render, Postgres).

## Notes / follow-ups

_Sessions add out-of-scope findings here._

- **From Step 1, for Step 2:** `apps/api/src/app.ts` has a temporary inline 404 handler. Replace it with the shared error handling from `src/lib/errors.ts`, and add a JSON error handler for thrown errors. Step 2 also needs to add `cookie-parser`.
- **From Step 1, for Step 3:**
  - Replace the placeholder `apps/web/app/page.tsx` and delete `app/api-status.tsx`, the scaffold's smoke check.
  - Fonts are still the create-next-app defaults (Geist, in `app/layout.tsx`), and the theme is still shadcn's neutral default (`app/globals.css`). Choose both deliberately, following the design skill.
- **From Step 2:**
  - The contract is in `packages/shared/src/` (`auth.ts`, `products.ts`, `orders.ts`, `store.ts`, `common.ts`, `errors.ts`). Response bodies are wrapped in objects: `{ user }`, `{ product }`, `{ products }`, `{ store }`, `{ order }`, `{ orders }`, `{ purchases }`, `{ items, totalCents, currency }`, `{ url }`. `DELETE /api/admin/products/:id` returns 204. Public products never include `fileKey`; admin products do.
  - For 4a: `CreateProductRequest` always creates a `DRAFT`. Changing the title does not change the slug. Publishing a product without a file should return 400 (`VALIDATION_ERROR`). Deleting a product that has been bought hits `onDelete: Restrict` on `OrderItem`; return 409 and suggest unpublishing. Seeded files use `fileKey` `mock/seed/<slug>.pdf`, so keep `mockFileStorage` keys in a similar form.
  - For 4b: `POST /api/checkout` with an empty cart should return 400. Checking out a cart that holds an owned product should return 409.
  - For 3 and 5a/5b: seed cover images and the store avatar come from `picsum.photos`. `next/image` needs it in `images.remotePatterns`. The seeded store is "Margin Notes", so `lib/mock-data.ts` can match it. The session cookie is `sn_session` (`AUTH_COOKIE_NAME`), httpOnly with SameSite=Lax. Server components must forward it to the API themselves.
  - Prisma refuses `npm run db:reset` when an AI agent runs it, so the Step 2 session could not run it end to end. A human should run it once to confirm it works.
- **From Step 3, for Steps 5a and 5b:**
  - The design plan is `apps/web/DESIGN.md`, and `/styleguide` shows every token and component. Build pages from `components/site/*`: lay each page out as stacked `MarginRow`s (the red margin rule), and use `PageHeading`, `EmptyState`, `ProductGrid`/`ProductCard`, `NoteCover` (size `lg` on the product page), `PriceTag` and `StatusBadge` (admin).
  - `app/page.tsx` is a preview of the home page built from `lib/mock-data.ts`. Step 5a should move it into `app/(store)/page.tsx` and put `Header` and `Footer` in the `(store)` layout.
  - `Header` is presentational: it takes `storeName`, `user` and `cartCount`. Step 5a loads them (`GET /store`, `GET /auth/me`, `GET /cart`). `AccountMenu` already calls `POST /api/auth/logout`.
  - `lib/api.ts` only types `health` so far. As Step 2's schemas land in `packages/shared`, add each endpoint to the `api` object with its schema (see the TODOs there). From Server Components, forward the cookie header to authenticated endpoints.
  - `lib/mock-data.ts` has its own `Mock*` types. Replace them with the shared Product and StoreSettings types once Step 2 merges. It also has `mockOrders` and `mockStats` for Step 5b.
  - Dark mode: next-themes sets `dark` or `theme-light` on `<html>`. The `.light` and `.dark` classes also force a mode on any wrapper (used by `/styleguide`).
  - `/styleguide` should probably be hidden or removed in production (Step 6).
- **Owner decisions (defaults chosen by the verify-gate review; the owner may revise):**
  - A product's price is at least ₹1 (`ProductPriceCents`, min 100 paise), so there are no free products for now. Totals (`PriceCents`) still allow 0, for an empty cart. `formatPrice(0)` still says "Free" in case this changes.
  - The seed adds the 6 sample products only when the store has **no** products, and never overwrites store settings, so the admin's edits and deletions always stick.
- **From the verify-gate session:**
  - `npm audit` reports a high-severity ReDoS in `effect`, pulled in by `@prisma/config` (the Prisma CLI only, not the runtime path the API uses). The suggested fix downgrades Prisma's major version, so it is deferred. Recheck when Prisma updates.
  - `formatPrice` throws a RangeError for negative amounts: the contract never allows one, so it would be a bug, and showing "-₹99" is worse than failing loudly. A refund or discount display gets its own formatter.
  - The seed never overwrites store settings and only adds products to an empty store. It still resets the admin's password and role from `.env`.
  - Passwords are limited to 72 UTF-8 bytes (`PASSWORD_MAX_BYTES`); `PASSWORD_MAX_LENGTH` is gone. Login only caps the length at 1024 characters, so an old password still gets a clean 401. Step 5a should show the byte-limit message as is.
  - `ApiError.code` is now the `ErrorCode` enum, so `lib/api.ts` treats an unknown code as an unexpected response.
  - `buttonVariants()` now returns merged classes (it runs `cn` itself), so `<Link className={buttonVariants(...)}>` is safe without `cn`.
  - Site components carry `data-slot` markers (`site-header`, `product-card`, `price-tag`, `note-cover`, …) and `StatusBadge` has `data-status`. The verify scripts select by them, so keep them when refactoring.
  - `lib/mock-data.ts` now mirrors the seed (same store, slugs, titles, prices, page counts and order), so S3-01 can check `/` against the live API both before and after Step 5a. Covers stay null in the fixtures.
  - `/styleguide` is a 404 in production builds unless built with `SHOW_STYLEGUIDE=1` (`styleguideEnabled` in `apps/web/lib/config.ts`). verify:step3 sets it; S6-05 checks a build without it.
  - `npm run verify` runs every ticked step **and** every step whose checks are implemented, so a branch's own step runs in CI before it is ticked. For stub steps it runs only the `PLAN` sync row.
  - Node 22.13+ is required: the verify scripts read SQLite with the built-in `node:sqlite`.
  - Step 1 predates the gate and has no verify script; `npm run verify` skips it. Its "done when" is covered by S2-01 and `npm run check`.
