import { stubStep } from "./stubs";

// TODO(Step 4b): replace this stub with real checks for every criterion below (see step2.ts
// for an API step and step3.ts for a UI step). Until then `npm run verify` only checks that
// this list matches PLAN.md (the PLAN row), and `npm run verify:step4b` fails.
export default stubStep("step4b", "Cart, checkout, purchases and download APIs", [
  {
    id: "S4B-01",
    title:
      "Every buyer endpoint (`/cart`, `/cart/items`, `/cart/items/:productId`, `/checkout`, `/…",
  },
  { id: "S4B-02", title: "A new buyer's `GET /api/cart` is empty with `totalCents" },
  { id: "S4B-03", title: "`POST /api/cart/items` adds a published product" },
  {
    id: "S4B-04",
    title: "Adding a draft or unknown product returns 404, and a bad body returns 400",
  },
  {
    id: "S4B-05",
    title: "`DELETE /api/cart/items/:productId` removes the item and returns the updated cart",
  },
  {
    id: "S4B-06",
    title:
      "`POST /api/checkout` with an empty cart returns 400 `VALIDATION_ERROR` and creates no o…",
  },
  {
    id: "S4B-07",
    title:
      "`POST /api/checkout` charges through `mockPaymentProvider.charge()`, creates one `PAID`…",
  },
  {
    id: "S4B-08",
    title:
      "`POST /api/checkout/buy-now` buys one product, returns the order with one item, `totalC…",
  },
  { id: "S4B-09", title: "A repeat purchase returns 409 `CONFLICT` and creates no order" },
  {
    id: "S4B-10",
    title:
      "`GET /api/me/purchases` lists only this buyer's products with purchase date and order i…",
  },
  {
    id: "S4B-11",
    title:
      "`GET /api/downloads/:productId` returns `{url}` from `mockFileStorage.getDownloadUrl()`…",
  },
  {
    id: "S4B-12",
    title:
      "Downloading a product the buyer doesn't own returns 403 `FORBIDDEN`, including one anot…",
  },
  { id: "S4B-13", title: "Orders keep the price paid" },
  { id: "S4B-14", title: "Every body parses with its shared schema" },
]);
