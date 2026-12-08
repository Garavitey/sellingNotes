const DEFAULT_API_URL = "http://localhost:4000";

/** Base URL of apps/api, without a trailing slash. */
export function apiBaseUrl(value: string | undefined = process.env.NEXT_PUBLIC_API_URL): string {
  const url = value?.trim() || DEFAULT_API_URL;
  return url.replace(/\/+$/, "");
}

/**
 * Whether /styleguide is served. It always is in development. A production build serves it
 * only when `SHOW_STYLEGUIDE=1` was set at build time (verify:step3 does this); otherwise it is
 * a 404, so the shop doesn't publish its internal component sheet.
 */
export function styleguideEnabled(
  env: { NODE_ENV?: string; SHOW_STYLEGUIDE?: string } = {
    NODE_ENV: process.env.NODE_ENV,
    SHOW_STYLEGUIDE: process.env.SHOW_STYLEGUIDE,
  },
): boolean {
  return env.NODE_ENV !== "production" || env.SHOW_STYLEGUIDE === "1";
}
