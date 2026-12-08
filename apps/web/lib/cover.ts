/**
 * Logic behind the generated notebook covers (components/site/note-cover.tsx).
 * Kept separate from the component so it can be unit tested.
 */

/** Notebook cover colours. Tailwind classes, defined in app/globals.css (`--color-cover-*`). */
export const COVER_COLORS = [
  { name: "ballpoint", className: "bg-cover-ballpoint" },
  { name: "margin", className: "bg-cover-margin" },
  { name: "leaf", className: "bg-cover-leaf" },
  { name: "turmeric", className: "bg-cover-turmeric" },
  { name: "jamun", className: "bg-cover-jamun" },
  { name: "slate", className: "bg-cover-slate" },
] as const;

export type CoverColor = (typeof COVER_COLORS)[number];

/** Picks a cover colour from the slug, so a product keeps its colour on every page. */
export function coverColorFor(slug: string): CoverColor {
  // FNV-1a: tiny, stable across runtimes, spreads similar slugs well.
  let hash = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return COVER_COLORS[(hash >>> 0) % COVER_COLORS.length]!;
}

/** The most page edges drawn under a cover. */
export const MAX_STACK_DEPTH = 6;
/** Pages represented by each visible page edge. */
export const PAGES_PER_EDGE = 30;

/**
 * How many page edges to draw under a cover: one per 30 pages, at least 1, at most 6.
 * So a 24-page sheet shows 1 edge and a 180-page set shows 6. Unknown counts show 1.
 */
export function stackDepth(pageCount: number | null | undefined): number {
  if (!pageCount || pageCount < 1) return 1;
  return Math.min(MAX_STACK_DEPTH, Math.max(1, Math.ceil(pageCount / PAGES_PER_EDGE)));
}
