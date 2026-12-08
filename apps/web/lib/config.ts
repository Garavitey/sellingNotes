const DEFAULT_API_URL = "http://localhost:4000";

/** Base URL of apps/api, without a trailing slash. */
export function apiBaseUrl(value: string | undefined = process.env.NEXT_PUBLIC_API_URL): string {
  const url = value?.trim() || DEFAULT_API_URL;
  return url.replace(/\/+$/, "");
}
