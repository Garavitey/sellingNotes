import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  /** What to do next, in one or two sentences. */
  description?: React.ReactNode;
  /** Usually one Button or link that does the next step. */
  action?: React.ReactNode;
  className?: string;
}

/**
 * For an empty cart, library, product list or search. An empty page is an invitation to act,
 * so give it a plain title, say what to do, and offer the action.
 */
export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        "flex flex-col items-center rounded-xl border border-dashed border-input px-6 py-12 text-center",
        className,
      )}
    >
      {/* A blank ruled page with the icon written on it. */}
      <div className="ruled relative grid size-16 place-items-center rounded-paper border border-rule bg-sheet text-primary">
        <span aria-hidden className="absolute inset-y-0 left-3 w-px bg-margin/60" />
        <Icon aria-hidden className="relative size-6" />
      </div>
      <h2 className="mt-5 font-wide text-lg">{title}</h2>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-pretty text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
