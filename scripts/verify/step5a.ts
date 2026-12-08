import { stubStep } from "./stubs";

// TODO(Step 5a): replace this stub with real checks for every criterion below (see step2.ts
// for an API step and step3.ts for a UI step). Until then `npm run verify` only checks that
// this list matches PLAN.md (the PLAN row), and `npm run verify:step5a` fails.
export default stubStep("step5a", "Storefront UI", [
  {
    id: "S5A-01",
    title:
      "`/` shows the store from `GET /api/store` and every published product from `GET /api/pr…",
  },
  {
    id: "S5A-02",
    title:
      "`/products/[slug]` shows the cover, description, page count, file size, price, Add to c…",
  },
  {
    id: "S5A-03",
    title:
      "A logged-out visitor who clicks Buy now or Add to cart lands on `/login?next=…` and com…",
  },
  { id: "S5A-04", title: "Register and log in work through the forms" },
  {
    id: "S5A-05",
    title:
      "Buy now completes the purchase and lands on `/checkout/success`, which links to the lib…",
  },
  { id: "S5A-06", title: "`/library` lists the purchased PDF with a Download button" },
  {
    id: "S5A-07",
    title:
      "On a product the buyer owns, the page shows Download instead of Buy now and Add to cart",
  },
  { id: "S5A-08", title: "Cart flow" },
  { id: "S5A-09", title: "An empty cart and an empty library show their EmptyState" },
  { id: "S5A-10", title: "No console errors on any store page (desktop and iPhone 13)" },
  {
    id: "S5A-11",
    title:
      "No horizontal overflow on iPhone 13, visible keyboard focus on every interactive elemen…",
  },
  {
    id: "S5A-12",
    title:
      "Pages are built from the Step 3 components (`MarginRow`, `PageHeading`, `ProductGrid`,…",
  },
  { id: "S5A-13", title: "`/login?next=` only follows same-origin relative paths" },
  { id: "S5A-14", title: "Log out from the account menu ends the session" },
  {
    id: "S5A-15",
    title:
      "Screenshots of every store page (`/`, a product, `/cart`, `/checkout/success`, `/librar…",
  },
]);
