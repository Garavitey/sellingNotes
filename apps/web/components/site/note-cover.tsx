import { MAX_STACK_DEPTH, coverColorFor, stackDepth } from "@/lib/cover";
import { cn } from "@/lib/utils";
import { CoverImage } from "./cover-image";

const SIZES = {
  sm: {
    title: "text-[max(0.625rem,8.5cqw)] leading-[1.12]",
    label: "p-2.5",
    step: [2, 3],
    sizes: "260px",
  },
  md: {
    title: "text-[max(0.875rem,8cqw)] leading-[1.1]",
    label: "p-3",
    step: [2, 3],
    sizes: "320px",
  },
  lg: {
    title: "text-[max(1rem,7.5cqw)] leading-[1.06]",
    label: "p-4 sm:p-5",
    step: [3, 4],
    sizes: "480px",
  },
} as const;

interface NoteCoverProps {
  title: string;
  slug: string;
  pageCount?: number | null;
  coverImageUrl?: string | null;
  size?: keyof typeof SIZES;
  /** Play the one-time "pages settle under the cover" animation (home page only). */
  settle?: boolean;
  /** Delay for `settle`, to stagger a grid of covers. */
  settleDelayMs?: number;
  className?: string;
}

/**
 * A generated notebook cover with page edges stacked under it. The stack grows with
 * `pageCount` (one edge per 30 pages, up to 6), so thicker notes look thicker.
 * The cover colour comes from the slug. A real `coverImageUrl` is drawn on top when it loads.
 *
 * It's decorative next to the product title, so it is hidden from screen readers.
 * Inside a link with the `group` class, it lifts off its stack on hover and focus.
 */
export function NoteCover({
  title,
  slug,
  pageCount,
  coverImageUrl,
  size = "md",
  settle = false,
  settleDelayMs = 0,
  className,
}: NoteCoverProps) {
  const s = SIZES[size];
  const depth = stackDepth(pageCount);
  const [dx, dy] = s.step;
  const color = coverColorFor(slug);

  return (
    <div
      aria-hidden
      data-slot="note-cover"
      className={cn("relative", className)}
      // Always reserve room for the deepest stack, so every cover in a grid is the same size.
      style={{ paddingRight: MAX_STACK_DEPTH * dx, paddingBottom: MAX_STACK_DEPTH * dy }}
      data-pages={pageCount ?? undefined}
    >
      {/* Page edges, deepest first so each sits behind the one above it. */}
      {Array.from({ length: depth }, (_, i) => depth - i).map((n) => (
        <span
          key={n}
          data-slot="note-cover-sheet"
          className={cn(
            "absolute top-0 left-0 rounded-paper border border-stack-edge bg-stack-sheet",
            settle && "animate-stack-settle",
          )}
          style={{
            right: MAX_STACK_DEPTH * dx,
            bottom: MAX_STACK_DEPTH * dy,
            transform: `translate(${n * dx}px, ${n * dy}px)`,
            animationDelay: settle ? `${settleDelayMs + (depth - n) * 40}ms` : undefined,
          }}
        />
      ))}

      <div
        className={cn(
          "@container relative aspect-[210/297] overflow-hidden rounded-paper transition-transform duration-200 ease-out",
          "group-hover:-translate-y-1 group-focus-visible:-translate-y-1",
          color.className,
        )}
      >
        {/* Binding: the darker strip down the spine of a long notebook. */}
        <span className="absolute inset-y-0 left-0 w-[7%] bg-cover-binding" />
        <span className="absolute inset-y-0 left-[7%] w-px bg-cover-binding-edge" />

        {/* The white name label every Indian notebook has. The title is written on it. */}
        <div
          className={cn(
            "absolute top-[11%] right-[9%] left-[16%] rounded-paper bg-cover-label text-cover-label-ink shadow-cover-label",
            s.label,
          )}
        >
          <p className={cn("line-clamp-6 font-display text-balance", s.title)}>{title}</p>
          <span className="mt-2 block h-px bg-cover-label-rule" />
          <span className="mt-1.5 block h-px bg-cover-label-rule" />
        </div>

        {coverImageUrl && <CoverImage src={coverImageUrl} sizes={s.sizes} />}
      </div>
    </div>
  );
}
