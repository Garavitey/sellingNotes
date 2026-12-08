/**
 * Display formatting for money, file sizes, page counts and dates.
 * Money is always an integer number of minor units (`priceCents`) plus an ISO currency code.
 */

const DEFAULT_CURRENCY = "INR";

/**
 * Formats an integer amount of minor units as a price, for example `24900` → `₹249`.
 * Whole amounts drop the decimals. Rupees use Indian digit grouping (`₹1,00,000`).
 * `0` is shown as "Free".
 */
export function formatPrice(priceCents: number, currency: string = DEFAULT_CURRENCY): string {
  if (!Number.isInteger(priceCents)) {
    throw new TypeError(`priceCents must be an integer, got ${priceCents}`);
  }
  if (priceCents === 0) return "Free";

  const whole = priceCents % 100 === 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(priceCents / 100);
}

const SIZE_UNITS = ["KB", "MB", "GB"] as const;

/**
 * Formats a byte count the way file managers do, using 1024 steps:
 * `512` → `512 bytes`, `4_404_019` → `4.2 MB`. One decimal below 10, none above.
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    throw new RangeError(`bytes must be a non-negative number, got ${bytes}`);
  }
  if (bytes < 1024) return bytes === 1 ? "1 byte" : `${Math.round(bytes)} bytes`;

  let value = bytes / 1024;
  let unit: (typeof SIZE_UNITS)[number] = SIZE_UNITS[0];
  for (const next of SIZE_UNITS.slice(1)) {
    if (value < 1024) break;
    value /= 1024;
    unit = next;
  }
  const rounded = value < 10 ? Math.round(value * 10) / 10 : Math.round(value);
  return `${rounded} ${unit}`;
}

/** `1` → `1 page`, `96` → `96 pages`. */
export function formatPageCount(pageCount: number): string {
  return `${pageCount} ${pageCount === 1 ? "page" : "pages"}`;
}

/**
 * Formats a date as `3 Dec 2026`, in India Standard Time so the server and the browser agree.
 * Accepts a Date or an ISO string (as the API sends dates).
 */
export function formatDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}
