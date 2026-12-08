import { cn } from "@/lib/utils";

interface MarginRowProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * Marginalia: short metadata written to the left of the red rule on tablet and desktop
   * (page counts, sizes, section names, admin nav). On phones it moves above the content.
   */
  margin?: React.ReactNode;
  /** The element to render. Defaults to `section`. */
  as?: "section" | "div" | "header" | "article" | "nav";
  contentClassName?: string;
}

/**
 * One horizontal band of the notebook-page layout (see DESIGN.md, "Layout").
 * Stack MarginRows with no gap between them and the red rule runs unbroken down the page.
 * Put vertical padding on `contentClassName`, not on the row, so the rule covers it.
 */
export function MarginRow({
  margin,
  as: Tag = "section",
  className,
  contentClassName,
  children,
  ...props
}: MarginRowProps) {
  return (
    <Tag
      data-slot="margin-row"
      className={cn(
        "mx-auto grid w-full max-w-300 pr-4 pl-3 md:grid-cols-[5.5rem_minmax(0,1fr)] md:px-6 lg:grid-cols-[11rem_minmax(0,1fr)]",
        className,
      )}
      {...props}
    >
      {/* Keeps the margin column's width; the marginalia are positioned into it below. */}
      <div aria-hidden className="hidden md:block" />
      <div
        className={cn(
          "relative min-w-0 border-l-2 border-margin/70 pl-4 md:pl-8 lg:pl-10",
          contentClassName,
        )}
      >
        {/*
          Rendered once. On phones it sits above the content; from md up it is lifted out to
          the left of the rule. With top unset, an absolute box keeps its in-flow vertical
          position, so it lines up with the first line of content.
        */}
        {margin && (
          <div className="mb-3 text-sm text-muted-foreground [overflow-wrap:anywhere] md:absolute md:right-full md:mb-0 md:w-[5.5rem] md:pr-5 lg:w-44 lg:text-right">
            {margin}
          </div>
        )}
        {children}
      </div>
    </Tag>
  );
}
