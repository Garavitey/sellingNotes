/**
 * Typed fetch client for apps/api.
 *
 * - Every request goes to `${apiBaseUrl()}/api/...` with `credentials: "include"`, so the
 *   httpOnly auth cookie travels with it (the API and the web app are on different ports).
 * - Error responses in the contract's `{ error: { code, message } }` shape become an
 *   `ApiRequestError` with the same `code` and `message`.
 * - Responses are parsed with the zod schema from `@sellingnotes/shared` when one is given,
 *   so the types come from the contract rather than being cast.
 *
 * Server Components: the browser's cookie is not sent automatically from the server.
 * TODO(Step 5a): when calling an authenticated endpoint from a Server Component, forward the
 * cookie, e.g. `request(path, { headers: { cookie: (await cookies()).toString() } })`.
 */
import { ApiError, HealthResponse } from "@sellingnotes/shared";
import { apiBaseUrl } from "./config";

/** Anything with a zod-style `parse`, so this file doesn't depend on zod directly. */
export interface Schema<T> {
  parse(data: unknown): T;
}

/** Error codes the client creates itself, in addition to the API's own codes. */
export const CLIENT_ERROR_CODES = {
  /** The API could not be reached at all (server down, offline, CORS). */
  network: "NETWORK_ERROR",
  /** The API answered with an error status but not in the contract's error shape. */
  unexpected: "UNEXPECTED_RESPONSE",
} as const;

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
  }

  /** True for 401: the visitor needs to log in. */
  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }
}

export interface RequestOptions<T> extends Omit<RequestInit, "body" | "method"> {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /** Sent as JSON. */
  body?: unknown;
  /** Parses the success body. Without one the body is returned as `unknown`-typed `T`. */
  schema?: Schema<T>;
  /** Overrides the base URL (tests, or a server-side internal URL). */
  baseUrl?: string;
  /** Overrides global fetch (tests). */
  fetch?: typeof fetch;
}

/** Sends a request to `/api${path}` and returns the parsed body. Throws `ApiRequestError`. */
export async function request<T = unknown>(
  path: string,
  options: RequestOptions<T> = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    schema,
    baseUrl = apiBaseUrl(),
    fetch: fetchImpl = fetch,
    headers,
    ...init
  } = options;

  const url = `${baseUrl}/api${path.startsWith("/") ? path : `/${path}`}`;
  const finalHeaders = new Headers(headers);
  finalHeaders.set("accept", "application/json");
  if (body !== undefined) finalHeaders.set("content-type", "application/json");

  let res: Response;
  try {
    res = await fetchImpl(url, {
      ...init,
      method,
      headers: finalHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "include",
    });
  } catch (cause) {
    const error = new ApiRequestError(
      0,
      CLIENT_ERROR_CODES.network,
      `Can't reach the server at ${baseUrl}. Check your connection and try again.`,
    );
    error.cause = cause;
    throw error;
  }

  const data = await readJson(res);

  if (!res.ok) {
    const parsed = ApiError.safeParse(data);
    if (parsed.success) {
      throw new ApiRequestError(res.status, parsed.data.error.code, parsed.data.error.message);
    }
    throw new ApiRequestError(
      res.status,
      CLIENT_ERROR_CODES.unexpected,
      `The server answered ${res.status} ${res.statusText}`.trim(),
    );
  }

  return schema ? schema.parse(data) : (data as T);
}

async function readJson(res: Response): Promise<unknown> {
  if (res.status === 204) return undefined;
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * One function per endpoint in PLAN.md's API contract.
 *
 * Only `health` is typed so far, because `HealthResponse` is the only schema in
 * `@sellingnotes/shared` today. Step 2 is adding the rest of the contract. When a schema
 * lands, add its endpoint here with `schema: TheSchema`, for example:
 *
 *   products: {
 *     list: () => request("/products", { schema: ProductListResponse }),
 *     get: (slug: string) => request(`/products/${encodeURIComponent(slug)}`, { schema: ProductResponse }),
 *   },
 */
export const api = {
  health: (options?: RequestOptions<HealthResponse>) =>
    request("/health", { ...options, schema: HealthResponse }),

  // TODO(Step 2 schemas, wired up in 5a): auth.register, auth.login, auth.logout, auth.me
  // TODO(Step 2 schemas, wired up in 5a): store.get, products.list, products.get(slug)
  // TODO(Step 4b schemas, wired up in 5a): cart.get, cart.add, cart.remove, checkout.cart,
  //   checkout.buyNow, me.purchases, downloads.get(productId)
  // TODO(Step 4a schemas, wired up in 5b): admin.products.*, admin.uploadFile, admin.orders,
  //   admin.stats, admin.updateStore
};
