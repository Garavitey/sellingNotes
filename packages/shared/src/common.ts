import { z } from "zod";

/** Database ids are opaque strings (cuid). */
export const Id = z.string().min(1);
export type Id = z.infer<typeof Id>;

/** Timestamps are sent over JSON as ISO 8601 strings. */
export const IsoDateTime = z.iso.datetime({ offset: true });
export type IsoDateTime = z.infer<typeof IsoDateTime>;

/**
 * Money is always an integer number of the currency's smallest unit (paise for INR).
 * Never use floats for money.
 */
export const PriceCents = z.number().int().nonnegative().max(100_000_000);
export type PriceCents = z.infer<typeof PriceCents>;

/** The lowest price a product can have: ₹1. Owner decision, may be revised (see PLAN.md). */
export const MIN_PRODUCT_PRICE_CENTS = 100;

/**
 * A product's price. Products aren't free for now, so it is at least ₹1 (100 paise).
 * Totals (cart, orders, revenue) use `PriceCents`, which allows 0 for an empty cart.
 */
export const ProductPriceCents = PriceCents.min(
  MIN_PRODUCT_PRICE_CENTS,
  "The price must be at least ₹1",
);
export type ProductPriceCents = z.infer<typeof ProductPriceCents>;

/** ISO 4217 currency code. Only INR is sold for now; add more here when needed. */
export const Currency = z.enum(["INR"]);
export type Currency = z.infer<typeof Currency>;

export const DEFAULT_CURRENCY: Currency = "INR";

/** URL-safe product slug, e.g. `dsa-patterns-handbook`. */
export const Slug = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens");
export type Slug = z.infer<typeof Slug>;

/** Optional http(s) URL, used for cover images and avatars. */
export const HttpUrl = z.url({ protocol: /^https?$/ });

/** Route params `:id` */
export const IdParams = z.object({ id: Id });
export type IdParams = z.infer<typeof IdParams>;

/** Route params `:productId` */
export const ProductIdParams = z.object({ productId: Id });
export type ProductIdParams = z.infer<typeof ProductIdParams>;

/** Route params `:slug` */
export const SlugParams = z.object({ slug: Slug });
export type SlugParams = z.infer<typeof SlugParams>;

/** A response that carries no data, e.g. `POST /api/auth/logout`. */
export const OkResponse = z.object({ ok: z.literal(true) });
export type OkResponse = z.infer<typeof OkResponse>;
