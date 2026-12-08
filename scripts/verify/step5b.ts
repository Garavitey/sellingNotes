import { stubStep } from "./stubs";

// TODO(Step 5b): replace this stub with real checks for every criterion below (see step2.ts
// for an API step and step3.ts for a UI step). Until then `npm run verify` only checks that
// this list matches PLAN.md (the PLAN row), and `npm run verify:step5b` fails.
export default stubStep("step5b", "Admin UI", [
  {
    id: "S5B-01",
    title:
      "Every `/admin` page redirects a logged-out visitor to `/login?next=…` and a buyer away…",
  },
  { id: "S5B-02", title: "`/admin` shows the stats from `GET /api/admin/stats`" },
  {
    id: "S5B-03",
    title:
      "`/admin/products` lists every product, drafts included, with its StatusBadge, price and…",
  },
  { id: "S5B-04", title: "The admin can create a product at `/admin/products/new`" },
  {
    id: "S5B-05",
    title:
      "The mock PDF picker sends only the file's name, size and page count (no file bytes in t…",
  },
  { id: "S5B-06", title: "The Publish toggle" },
  { id: "S5B-07", title: "Edits save" },
  { id: "S5B-08", title: "`/admin/orders` lists orders with buyer email, items and totals" },
  {
    id: "S5B-09",
    title:
      "No console errors, no horizontal overflow on iPhone 13, visible keyboard focus and work…",
  },
  {
    id: "S5B-10",
    title:
      "Screenshots of every admin page (`/admin`, `/admin/products`, the new and edit forms, `…",
  },
]);
