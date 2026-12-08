import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// NoteCover must draw only with theme tokens from app/globals.css, so both modes stay in sync.
const root = path.resolve(import.meta.dirname, "../..");
const source = readFileSync(path.join(root, "components/site/note-cover.tsx"), "utf8");
const theme = readFileSync(path.join(root, "app/globals.css"), "utf8");
// Class names only: drop comments, which may mention colours in words.
const code = source.replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");

describe("NoteCover colours", () => {
  it("uses no raw colours", () => {
    expect(code).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(code).not.toMatch(/\b(rgb|rgba|hsl|oklch)\(/i);
    expect(code).not.toMatch(/\b(bg|text|border|shadow|from|to)-(white|black)\b/);
    // Arbitrary values: none for colours (text-[...] is allowed for font sizes).
    expect(code).not.toMatch(/\b(bg|border|shadow|fill|stroke|outline|ring)-\[/);
    expect(code).not.toMatch(/\btext-\[(#|rgb|hsl|oklch|color|var)/);
  });

  it("only uses cover and stack tokens that globals.css defines", () => {
    const used = [...code.matchAll(/\b(?:bg|text|border|shadow)-((?:cover|stack)-[a-z-]+)/g)].map(
      (m) => m[1]!,
    );
    expect(used.length).toBeGreaterThan(0);
    for (const name of new Set(used)) {
      expect(theme, name).toMatch(new RegExp(`--(color|shadow)-${name}:`));
    }
  });

  it("gives the page stack its own token in both modes", () => {
    const light = theme.slice(theme.indexOf(":root,"), theme.indexOf(".dark {"));
    const dark = theme.slice(theme.indexOf(".dark {"));
    for (const block of [light, dark]) {
      expect(block).toMatch(/--stack-sheet:/);
      expect(block).toMatch(/--stack-edge:/);
    }
  });
});
