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
This is an npm workspaces monorepo, created in Step 1:

```
apps/web         Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
apps/api         Express + TypeScript + Prisma + SQLite
packages/shared  zod schemas + inferred types = the API contract
```

## Commands
Step 1 adds the real commands here. They are expected to be:

```bash
npm install          # install all workspaces
npm run dev          # run web (http://localhost:3000) + api (http://localhost:4000)
npm run typecheck
npm run lint
npm test
```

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
