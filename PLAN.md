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

Each step is one session on its own `claude/...` branch. Merge a step to `main` before you start any step that depends on it. Steps on the same row of the "Parallel" column can run at the same time in separate sessions.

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
- **Done when:**
  - Register, login, logout and me work and are tested.
  - `requireAuth` and `requireAdmin` are tested.
  - `npm run db:reset` re-creates the database and seeds it.

### [x] Step 3: Design system and layout (web). Can run in parallel with Step 2.

- **Owns:** `apps/web/app/layout.tsx`, the theme and tokens (`app/globals.css`, the Tailwind config), `components/ui/*` (shadcn), `components/site/*` (Header, Footer, ProductCard, PriceTag, EmptyState), `lib/api.ts` (typed fetch client), `lib/format.ts`, and `lib/mock-data.ts` (fixtures shaped like the seed data so the UI can be built before the APIs exist).
- **Must** follow `.claude/skills/frontend-design/SKILL.md`. Write the design plan (palette, type, layout) into `apps/web/DESIGN.md` first.
- **Done when:**
  - A `/styleguide` page shows every component in light and dark mode.
  - Typecheck and lint pass.

### [ ] Step 4a: Product and admin APIs. Needs Step 2. Can run in parallel with 4b, 5a and 5b.

- **Owns:** `apps/api/src/routes/products.ts`, `routes/admin/*`, `src/services/mockFileStorage.ts` (the `save` function only), and their tests.
- **Done when:**
  - Every Public and Admin endpoint in the contract works and has tests, including the rules "a product can't be published without a file" and "drafts are hidden from the public".

### [ ] Step 4b: Cart, checkout, purchases and download APIs. Needs Step 2. Can run in parallel with 4a, 5a and 5b.

- **Owns:** `apps/api/src/routes/cart.ts`, `routes/checkout.ts`, `routes/me.ts`, `routes/downloads.ts`, `src/services/mockPaymentProvider.ts`, `src/services/downloads.ts` (calls `mockFileStorage.getDownloadUrl`; if 4a's file isn't merged yet, create the function in its own file), and their tests.
- **Done when:**
  - Buy-now, cart checkout, the purchases list and downloads work and are tested.
  - A repeat purchase returns 409.
  - Downloading a product the buyer doesn't own returns 403.

### [ ] Step 5a: Storefront UI. Needs Step 3. Can run in parallel with 4a, 4b and 5b.

- **Owns:** `apps/web/app/(store)/*`: home, `products/[slug]`, cart, `checkout/success`, library, login, register.
- Start with `lib/mock-data.ts`. Once 4a and 4b are merged, switch to `lib/api.ts`.
- **Done when:** a buyer can complete the whole flow through the UI: browse, buy now, open the library and download (mock).

### [ ] Step 5b: Admin UI. Needs Step 3. Can run in parallel with 4a, 4b and 5a.

- **Owns:** `apps/web/app/admin/*` and `components/admin/*` (ProductForm, MockPdfPicker, OrdersTable, StatCard).
- **Done when:**
  - The admin can create a product, attach a mock PDF, publish it and see it in the products table.
  - Non-admin users are redirected away from the admin pages.

### [ ] Step 6: Integration and end-to-end tests. Needs 4a, 4b, 5a and 5b.

- **Owns:** `e2e/*` and the Playwright config. It may also make small fixes anywhere.
- Remove the remaining uses of mock data from the UI.
- Write two Playwright tests:
  1. **Buyer:** register, browse, buy now, open the library, download.
  2. **Admin:** log in, add a PDF, publish it, check that it appears on `/`.
- **Done when:** both end-to-end tests pass on a freshly seeded database.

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
