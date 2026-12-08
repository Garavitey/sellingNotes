import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const LABELS = {
  PUBLISHED: "Published",
  DRAFT: "Draft",
} as const;

/**
 * A product's status in the admin. Published is written in ink; Draft is pencilled in with a
 * dashed outline, because it isn't final yet.
 */
export function StatusBadge({
  status,
  className,
}: {
  status: keyof typeof LABELS;
  className?: string;
}) {
  return (
    <Badge
      data-status={status}
      variant="outline"
      className={cn(
        "h-6 gap-1.5 px-2.5",
        status === "PUBLISHED"
          ? "border-primary/30 bg-primary/10 text-primary"
          : "border-dashed border-input text-muted-foreground",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          status === "PUBLISHED" ? "bg-primary" : "border border-current",
        )}
      />
      {LABELS[status]}
    </Badge>
  );
}
