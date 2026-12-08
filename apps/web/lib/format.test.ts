import { describe, expect, it } from "vitest";
import { formatDate, formatFileSize, formatPageCount, formatPrice } from "./format";

describe("formatPrice", () => {
  it("formats whole rupees without decimals", () => {
    expect(formatPrice(24900)).toBe("₹249");
    expect(formatPrice(9900, "INR")).toBe("₹99");
  });

  it("keeps paise when there are any", () => {
    expect(formatPrice(24950)).toBe("₹249.50");
    expect(formatPrice(1)).toBe("₹0.01");
  });

  it("uses Indian digit grouping", () => {
    expect(formatPrice(10000000)).toBe("₹1,00,000");
    expect(formatPrice(123456700)).toBe("₹12,34,567");
  });

  it("shows zero as Free", () => {
    expect(formatPrice(0)).toBe("Free");
  });

  it("formats amounts just under and over a rupee boundary", () => {
    expect(formatPrice(99)).toBe("₹0.99");
    expect(formatPrice(100)).toBe("₹1");
    expect(formatPrice(100000)).toBe("₹1,000");
  });

  it("rejects negative amounts", () => {
    expect(() => formatPrice(-1)).toThrow(RangeError);
    expect(() => formatPrice(-9900)).toThrow(RangeError);
  });

  it("formats other currencies", () => {
    expect(formatPrice(1999, "USD")).toBe("$19.99");
  });

  it("rejects non-integer amounts", () => {
    expect(() => formatPrice(19.99)).toThrow(TypeError);
  });
});

describe("formatFileSize", () => {
  it("shows bytes below 1 KB", () => {
    expect(formatFileSize(0)).toBe("0 bytes");
    expect(formatFileSize(1)).toBe("1 byte");
    expect(formatFileSize(512)).toBe("512 bytes");
  });

  it("uses one decimal below 10 and none above", () => {
    expect(formatFileSize(1024)).toBe("1 KB");
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(formatFileSize(820 * 1024)).toBe("820 KB");
    expect(formatFileSize(4_404_019)).toBe("4.2 MB");
    expect(formatFileSize(25 * 1024 * 1024)).toBe("25 MB");
    expect(formatFileSize(3 * 1024 ** 3)).toBe("3 GB");
  });

  it("rounds fractional bytes", () => {
    expect(formatFileSize(1.4)).toBe("1 byte");
    expect(formatFileSize(511.6)).toBe("512 bytes");
    expect(formatFileSize(1023.6)).toBe("1 KB");
  });

  it("moves to the next unit when rounding reaches 1024", () => {
    expect(formatFileSize(1024 * 1023.7)).toBe("1 MB");
    expect(formatFileSize(1024 * 1023.4)).toBe("1023 KB");
    expect(formatFileSize(1024 ** 2 * 1023.9)).toBe("1 GB");
    expect(formatFileSize(1024 ** 4)).toBe("1024 GB");
  });

  it("rejects negative sizes", () => {
    expect(() => formatFileSize(-1)).toThrow(RangeError);
  });
});

describe("formatPageCount", () => {
  it("pluralises", () => {
    expect(formatPageCount(1)).toBe("1 page");
    expect(formatPageCount(96)).toBe("96 pages");
  });
});

describe("formatDate", () => {
  it("formats in India Standard Time", () => {
    // 20:00 UTC on 2 Dec is 01:30 on 3 Dec in India.
    expect(formatDate("2026-12-02T20:00:00.000Z")).toBe("3 Dec 2026");
    expect(formatDate(new Date("2026-01-15T06:00:00.000Z"))).toBe("15 Jan 2026");
  });
});
