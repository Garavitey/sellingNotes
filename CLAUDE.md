# CLAUDE.md

Read this first in every session.

## What this is

**sellingNotes** is a modern storefront where a single seller (the admin) sells digital products. For now the only product type is **PDFs**. Buyers browse products, buy them and download them from their library.

For now the following are **mocked**:

- **Payments:** they always succeed.
- **File upload:** we store only the file's name, size and page count. No bytes are stored.
- **Download:** returns a fake URL.

**[PLAN.md](./PLAN.md) is the source of truth.** It holds the design, data model, API contract, pages and build steps.

## Repo layout

This is an npm workspaces monorepo:

```
apps/web         Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
apps/api         Express + TypeScript + Prisma + SQLite
packages/shared  zod schemas + inferred types = the API contract
```

## Commands

Run from the repo root. Node 22.12+ is required.

```bash
npm install          # install all workspaces
cp .env.example .env # first time only
npm run dev          # api (http://localhost:4000) + web (http://localhost:3000) together
npm run typecheck    # tsc in every workspace (web runs `next typegen` first)
npm run lint         # eslint in every workspace
npm test             # vitest in every workspace
npm run check        # typecheck + lint + test: run before every push
npm run build        # api -> apps/api/dist (tsup), web -> apps/web/.next
npm run format       # prettier --write
```

Run a command in one workspace with `-w`, for example `npm test -w @sellingnotes/api` or `npm run dev -w @sellingnotes/web`.

### Workspace notes

- `packages/shared` ships TypeScript source (`exports: ./src/index.ts`). There is no build step. Next.js (Turbopack) compiles it automatically, and tsup bundles it into the API build.
- The API loads env variables from the repo-root `.env` (`apps/api/src/config.ts`). Next.js reads only `apps/web/.env.local`.
- `apps/api/src/app.ts` exports `createApp()` without starting a server. Tests call it with supertest.
- Linting: the root `eslint.config.mjs` covers api and shared. `apps/web/eslint.config.mjs` has the Next.js rules.
- **Next.js is v16.5, with Cache Components on.** It is newer than most training data. Before writing web code, read `apps/web/AGENTS.md` and the docs in `node_modules/next/dist/docs/`. Uncached data fetching in a page must sit inside `<Suspense>`.
- shadcn/ui uses the `base-nova` style, built on Base UI rather than Radix. Add components with `npx shadcn@latest add <name>`, run from `apps/web`.

## Conventions

- **TypeScript strict** everywhere. Avoid `any`.
- **Contract first.** Every request and response shape is a zod schema in `packages/shared`. To change the API, change the schema there first. The API validates with it, and the web app imports its types.
- **Money** is an integer `priceCents` plus a `currency`. Never use floats for money.
- **Mocks sit behind named functions**, so the real version can be swapped in later:
  - `mockPaymentProvider`
  - `mockFileStorage` (handles both upload and download URLs)
- **Auth:** email + password with bcrypt. A JWT is stored in an httpOnly cookie. There are two roles, `ADMIN` and `BUYER`. Admin routes use the `requireAdmin` middleware.
- **API routes** all live under `/api`. Errors use the shape `{ error: { code, message } }`.
- **Tests:**
  - API: Vitest + supertest, run against a test SQLite database.
  - Web: Vitest for logic.
  - End-to-end: Playwright, added in Step 6.

## Frontend rules

- **Before any UI work**, read and follow the design skill in `.claude/skills/frontend-design/SKILL.md`. The site must look distinctive and modern, not like a generic template.
- Use Tailwind + shadcn/ui. Keep design tokens (colours, fonts, radius) in one theme file, set up in Step 3. Reuse the components from Step 3 rather than restyling things one by one.
- The design plan is `apps/web/DESIGN.md`. Tokens are in `apps/web/app/globals.css`, and `/styleguide` shows every component in light and dark mode. Use the named colours (`bg-page`, `text-ink`, `border-rule`, `border-margin`…) or the shadcn semantic ones, never raw hex. Use `font-display` for page titles and `tabular` for figures. Only `PriceTag` gets the highlighter.
- Lay pages out with `MarginRow` (`components/site/margin-row.tsx`), which draws the red margin rule.
- The site must be responsive down to mobile, show visible keyboard focus, respect reduced motion, and support dark mode.
- Write copy in plain words from the user's point of view. For example: "Buy now", "Download", "Add PDF".

## Session workflow (parallel sessions)

1. Read this file and PLAN.md.
2. Pick **one** unchecked step in PLAN.md whose dependencies are checked (merged to `main`).
3. Work on your own `claude/...` branch. Edit only the files that step owns. If you must touch a shared file, keep the change minimal and say so in the PR.
4. Before finishing:
   - Run `npm run typecheck && npm run lint && npm test`.
   - Tick the step in PLAN.md.
   - Update this file if you added commands or conventions.
   - Commit and push.
5. Don't build ahead into other steps. If you notice something out of scope, write it down in PLAN.md under "Notes / follow-ups".
