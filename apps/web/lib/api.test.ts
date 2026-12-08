import { describe, expect, it, vi } from "vitest";
import { ApiRequestError, CLIENT_ERROR_CODES, api, request } from "./api";

const BASE = "http://api.test";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("request", () => {
  it("calls /api with credentials and JSON headers", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ id: 1 }, 201));

    const data = await request("/cart/items", {
      method: "POST",
      body: { productId: "p1" },
      baseUrl: BASE,
      fetch: fetchMock,
    });

    expect(data).toEqual({ id: 1 });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://api.test/api/cart/items");
    expect(init?.method).toBe("POST");
    expect(init?.credentials).toBe("include");
    expect(init?.body).toBe(JSON.stringify({ productId: "p1" }));
    const headers = new Headers(init?.headers);
    expect(headers.get("content-type")).toBe("application/json");
    expect(headers.get("accept")).toBe("application/json");
  });

  it("does not send a content type without a body", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}));
    await request("products", { baseUrl: BASE, fetch: fetchMock });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://api.test/api/products");
    expect(new Headers(init?.headers).has("content-type")).toBe(false);
  });

  it("returns undefined for 204 No Content", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
    await expect(request("/auth/logout", { baseUrl: BASE, fetch: fetchMock })).resolves.toBe(
      undefined,
    );
  });

  it("turns the contract's error shape into an ApiRequestError", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        jsonResponse({ error: { code: "ALREADY_OWNED", message: "You already own this." } }, 409),
      );

    const error = await request("/checkout/buy-now", { baseUrl: BASE, fetch: fetchMock }).catch(
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error).toMatchObject({
      status: 409,
      code: "ALREADY_OWNED",
      message: "You already own this.",
    });
  });

  it("flags 401 and 404", () => {
    expect(new ApiRequestError(401, "UNAUTHORIZED", "x").isUnauthorized).toBe(true);
    expect(new ApiRequestError(404, "NOT_FOUND", "x").isNotFound).toBe(true);
  });

  it("handles error responses that are not in the contract's shape", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response("<h1>Bad gateway</h1>", { status: 502, statusText: "Bad Gateway" }),
      );

    await expect(request("/products", { baseUrl: BASE, fetch: fetchMock })).rejects.toMatchObject({
      status: 502,
      code: CLIENT_ERROR_CODES.unexpected,
      message: "The server answered 502 Bad Gateway",
    });
  });

  it("reports a network failure", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("fetch failed"));

    await expect(request("/products", { baseUrl: BASE, fetch: fetchMock })).rejects.toMatchObject({
      status: 0,
      code: CLIENT_ERROR_CODES.network,
    });
  });

  it("parses the body with the given schema", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ ok: false }));
    await expect(api.health({ baseUrl: BASE, fetch: fetchMock })).rejects.toThrow();

    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
    await expect(api.health({ baseUrl: BASE, fetch: fetchMock })).resolves.toEqual({ ok: true });
  });
});
