import { z } from "zod";
import { Currency, Id, IsoDateTime, PriceCents } from "./common";
import { PublicProduct } from "./products";

export const OrderStatus = z.enum(["PAID"]);
export type OrderStatus = z.infer<typeof OrderStatus>;

/** One line of an order. `priceCents` is the price at the time of purchase. */
export const OrderItem = z.object({
  id: Id,
  productId: Id,
  title: z.string(),
  priceCents: PriceCents,
});
export type OrderItem = z.infer<typeof OrderItem>;

export const Order = z.object({
  id: Id,
  totalCents: PriceCents,
  currency: Currency,
  status: OrderStatus,
  paymentRef: z.string(),
  createdAt: IsoDateTime,
  items: z.array(OrderItem),
});
export type Order = z.infer<typeof Order>;

// ---------- Cart (buyer) ----------

export const CartItem = z.object({
  productId: Id,
  product: PublicProduct,
  addedAt: IsoDateTime,
});
export type CartItem = z.infer<typeof CartItem>;

/** GET /api/cart, and the response of POST /api/cart/items and DELETE /api/cart/items/:productId. */
export const CartResponse = z.object({
  items: z.array(CartItem),
  totalCents: PriceCents,
  currency: Currency,
});
export type CartResponse = z.infer<typeof CartResponse>;

/** POST /api/cart/items. Adding the same product twice does nothing. */
export const AddCartItemRequest = z.object({ productId: Id });
export type AddCartItemRequest = z.infer<typeof AddCartItemRequest>;

// ---------- Checkout (buyer) ----------

/**
 * POST /api/checkout buys the whole cart (no body) and clears it.
 * Returns 400 if the cart is empty, 409 if the buyer already owns any item.
 */
export const CheckoutResponse = z.object({ order: Order });
export type CheckoutResponse = z.infer<typeof CheckoutResponse>;

/** POST /api/checkout/buy-now: buys one product, skipping the cart. 409 if already owned. */
export const BuyNowRequest = z.object({ productId: Id });
export type BuyNowRequest = z.infer<typeof BuyNowRequest>;

// ---------- Library (buyer) ----------

export const Purchase = z.object({
  product: PublicProduct,
  orderId: Id,
  purchasedAt: IsoDateTime,
});
export type Purchase = z.infer<typeof Purchase>;

/** GET /api/me/purchases: products the buyer owns, newest purchase first. */
export const PurchasesResponse = z.object({ purchases: z.array(Purchase) });
export type PurchasesResponse = z.infer<typeof PurchasesResponse>;

/** GET /api/downloads/:productId: 403 if the buyer doesn't own it. The URL is a mock. */
export const DownloadResponse = z.object({ url: z.url() });
export type DownloadResponse = z.infer<typeof DownloadResponse>;

// ---------- Admin ----------

export const OrderBuyer = z.object({
  id: Id,
  email: z.email(),
  name: z.string(),
});
export type OrderBuyer = z.infer<typeof OrderBuyer>;

export const AdminOrder = Order.extend({ buyer: OrderBuyer });
export type AdminOrder = z.infer<typeof AdminOrder>;

/** GET /api/admin/orders: orders with their items and buyer, newest first. */
export const AdminOrderListResponse = z.object({ orders: z.array(AdminOrder) });
export type AdminOrderListResponse = z.infer<typeof AdminOrderListResponse>;

/** GET /api/admin/stats */
export const AdminStatsResponse = z.object({
  productCount: z.number().int().nonnegative(),
  publishedProductCount: z.number().int().nonnegative(),
  orderCount: z.number().int().nonnegative(),
  revenueCents: z.number().int().nonnegative(),
  currency: Currency,
});
export type AdminStatsResponse = z.infer<typeof AdminStatsResponse>;
