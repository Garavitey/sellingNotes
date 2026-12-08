import { stubStep } from "./stubs";

// TODO(Step 4a): replace this stub with real checks for every criterion below (see step2.ts
// for an API step and step3.ts for a UI step). Until then `npm run verify` only checks that
// this list matches PLAN.md (the PLAN row), and `npm run verify:step4a` fails.
export default stubStep("step4a", "Product and admin APIs", [
  { id: "S4A-01", title: "`GET /api/store` returns the seeded settings (`StoreSettingsResponse`)" },
  {
    id: "S4A-02",
    title:
      "`GET /api/products` returns only `PUBLISHED` products, newest first, as `PublicProduct`",
  },
  { id: "S4A-03", title: "`GET /api/products/:slug` returns a published product" },
  {
    id: "S4A-04",
    title:
      "Every `/api/admin/*` endpoint returns 401 when logged out and 403 `FORBIDDEN` for a buy…",
  },
  {
    id: "S4A-05",
    title:
      "`GET /api/admin/products` returns all products, drafts included, with their file details",
  },
  {
    id: "S4A-06",
    title: "`POST /api/admin/products` creates a `DRAFT` with a slug made from the title",
  },
  { id: "S4A-07", title: "`GET /api/admin/products/:id` returns the product" },
  { id: "S4A-08", title: "`PATCH /api/admin/products/:id` changes only the fields sent" },
  {
    id: "S4A-09",
    title:
      "Publishing a product that has no file returns 400 `VALIDATION_ERROR` and the product st…",
  },
  {
    id: "S4A-10",
    title:
      "`POST /api/admin/products/:id/file` calls `mockFileStorage.save()` and stores `fileKey`…",
  },
  { id: "S4A-11", title: "Unpublishing hides the product again" },
  { id: "S4A-12", title: "`DELETE /api/admin/products/:id` returns 204 and the product is gone" },
  {
    id: "S4A-13",
    title:
      "`GET /api/admin/orders` returns orders, newest first, with their items and the buyer's…",
  },
  {
    id: "S4A-14",
    title:
      "`GET /api/admin/stats` reports product count, published count, order count and revenue…",
  },
  {
    id: "S4A-15",
    title: "`PATCH /api/admin/store` updates the settings and `GET /api/store` shows the change",
  },
  { id: "S4A-16", title: "No public or buyer response contains `fileKey` or `passwordHash`" },
  {
    id: "S4A-17",
    title:
      "Every success body parses with its `packages/shared` schema, and every error body with…",
  },
]);
