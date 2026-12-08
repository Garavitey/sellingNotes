import { describe, expect, it } from "vitest";
import { buttonVariants } from "./button";

const classes = (value: string) => value.split(/\s+/);

describe("buttonVariants", () => {
  it("merges conflicting classes itself, so a bare <Link> keeps the outline border", () => {
    const outline = classes(buttonVariants({ variant: "outline" }));
    expect(outline).toContain("border-input");
    expect(outline).not.toContain("border-transparent");
  });

  it("keeps the transparent border for variants that don't set one", () => {
    expect(classes(buttonVariants())).toContain("border-transparent");
  });

  it("lets className override the size classes", () => {
    const tall = classes(buttonVariants({ size: "default", className: "h-12 px-8" }));
    expect(tall).toContain("h-12");
    expect(tall).not.toContain("h-10");
    expect(tall).toContain("px-8");
    expect(tall).not.toContain("px-4");
  });
});
