import { describe, expect, it } from "vitest";
import { COVER_COLORS, MAX_STACK_DEPTH, coverColorFor, stackDepth } from "./cover";
import { mockProducts } from "./mock-data";

describe("coverColorFor", () => {
  it("is stable for the same slug", () => {
    expect(coverColorFor("gate-cs-formula-sheet")).toBe(coverColorFor("gate-cs-formula-sheet"));
  });

  it("always returns one of the cover colours", () => {
    for (const slug of ["", "a", "dsa-patterns-30-days", "x".repeat(500)]) {
      expect(COVER_COLORS).toContain(coverColorFor(slug));
    }
  });

  it("gives the mock products more than one colour", () => {
    const colors = new Set(mockProducts.map((p) => coverColorFor(p.slug).name));
    expect(colors.size).toBeGreaterThan(2);
  });
});

describe("stackDepth", () => {
  it("grows with the page count", () => {
    expect(stackDepth(1)).toBe(1);
    expect(stackDepth(24)).toBe(1);
    expect(stackDepth(31)).toBe(2);
    expect(stackDepth(96)).toBe(4);
    expect(stackDepth(148)).toBe(5);
  });

  it("is capped", () => {
    expect(stackDepth(180)).toBe(MAX_STACK_DEPTH);
    expect(stackDepth(5000)).toBe(MAX_STACK_DEPTH);
  });

  it("shows one edge when the count is unknown", () => {
    expect(stackDepth(null)).toBe(1);
    expect(stackDepth(undefined)).toBe(1);
    expect(stackDepth(0)).toBe(1);
  });
});
