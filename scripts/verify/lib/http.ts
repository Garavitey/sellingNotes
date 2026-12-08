// A tiny HTTP client with a cookie jar, for checking the real API over the network.
// Every response is recorded, so a check can scan all of them (e.g. for leaked hashes).

export interface HttpResponse {
  method: string;
  path: string;
  status: number;
  headers: Headers;
  text: string;
  /** Parsed JSON body, or undefined if the body isn't JSON. */
  json: unknown;
  setCookies: string[];
}

export interface SetCookie {
  name: string;
  value: string;
  attributes: Map<string, string | true>;
  raw: string;
}

export function parseSetCookie(raw: string): SetCookie {
  const [pair = "", ...attrs] = raw.split(";").map((s) => s.trim());
  const eq = pair.indexOf("=");
  const attributes = new Map<string, string | true>();
  for (const attr of attrs) {
    const i = attr.indexOf("=");
    if (i === -1) attributes.set(attr.toLowerCase(), true);
    else attributes.set(attr.slice(0, i).toLowerCase(), attr.slice(i + 1));
  }
  return { name: pair.slice(0, eq), value: pair.slice(eq + 1), attributes, raw };
}

function isExpired(cookie: SetCookie) {
  const maxAge = cookie.attributes.get("max-age");
  if (typeof maxAge === "string" && Number(maxAge) <= 0) return true;
  const expires = cookie.attributes.get("expires");
  return typeof expires === "string" && new Date(expires).getTime() <= Date.now();
}

/** All responses from every client, in order. */
export const responseLog: HttpResponse[] = [];

export class HttpClient {
  readonly jar = new Map<string, string>();

  constructor(readonly baseUrl: string) {}

  cookieHeader() {
    return [...this.jar].map(([k, v]) => `${k}=${v}`).join("; ");
  }

  async request(
    method: string,
    path: string,
    options: { json?: unknown; body?: string; headers?: Record<string, string> } = {},
  ): Promise<HttpResponse> {
    const headers = new Headers(options.headers);
    headers.set("accept", "application/json");
    let body = options.body;
    if (options.json !== undefined) {
      headers.set("content-type", "application/json");
      body = JSON.stringify(options.json);
    }
    if (this.jar.size > 0) headers.set("cookie", this.cookieHeader());

    const res = await fetch(this.baseUrl + path, { method, headers, body, redirect: "manual" });
    const text = await res.text();
    let json: unknown;
    try {
      json = text ? JSON.parse(text) : undefined;
    } catch {
      json = undefined;
    }
    const setCookies = res.headers.getSetCookie();
    for (const raw of setCookies) {
      const cookie = parseSetCookie(raw);
      if (isExpired(cookie) || cookie.value === "") this.jar.delete(cookie.name);
      else this.jar.set(cookie.name, cookie.value);
    }
    const response = {
      method,
      path,
      status: res.status,
      headers: res.headers,
      text,
      json,
      setCookies,
    };
    responseLog.push(response);
    return response;
  }

  get(path: string) {
    return this.request("GET", path);
  }

  post(path: string, json?: unknown) {
    return this.request("POST", path, json === undefined ? {} : { json });
  }
}

/** `POST /api/auth/register` → 201 [...]: a short description of a response, for evidence. */
export function describe(res: HttpResponse) {
  return `${res.method} ${res.path} → ${res.status}`;
}
