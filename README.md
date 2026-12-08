# sellingNotes

A modern storefront for selling digital products, starting with PDF notes. One seller manages products from an admin panel. Buyers browse, buy and download from their library.

> Status: scaffold done (Step 1 of PLAN.md). Payments, file upload and download are mocked for now.

## Stack

- **Web:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **API:** Express, TypeScript, Prisma, SQLite
- **Shared:** zod schemas, which form the API contract between web and API

## Quick start

Requires Node 22.12 or later.

```bash
npm install
cp .env.example .env
npm run dev
```

- Web: http://localhost:3000
- API: http://localhost:4000/api/health

Run `npm run check` to typecheck, lint and test everything, and `npm run verify` to check every finished step's acceptance criteria against the real running app. More commands are listed in [CLAUDE.md](./CLAUDE.md#commands).

## Docs

- [PLAN.md](./PLAN.md): design, data model, API, pages and build steps
- [CLAUDE.md](./CLAUDE.md): conventions and workflow for coding sessions
- [.claude/skills/frontend-design](./.claude/skills/frontend-design/SKILL.md): UI design guidance. This is Anthropic's `frontend-design` skill, Apache-2.0.
