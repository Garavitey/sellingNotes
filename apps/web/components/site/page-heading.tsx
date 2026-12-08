import { cn } from "@/lib/utils";

interface PageHeadingProps {
  title: string;
  description?: React.ReactNode;
  /** Buttons for the page's main actions, e.g. "Add PDF". Shown to the right on wide screens. */
  actions?: React.ReactNode;
  className?: string;
}

/** The title block at the top of a page (cart, library, admin pages). */
export function PageHeading({ title, description, actions, className }: PageHeadingProps) {
  return (
    <div
      data-slot="page-heading"
      className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-4", className)}
    >
      <div className="min-w-0 max-w-2xl">
        <h1 className="font-display text-2xl text-balance md:text-3xl">{title}</h1>
        {description && <p className="mt-2 text-muted-foreground text-pretty">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
