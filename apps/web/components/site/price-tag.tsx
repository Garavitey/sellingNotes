import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "text-base",
  md: "text-lg",
  lg: "text-2xl",
} as const;

interface PriceTagProps {
  priceCents: number;
  currency?: string;
  size?: keyof typeof SIZES;
  className?: string;
}

/**
 * A price with a highlighter swipe behind it. Prices are the only text on the site that gets
 * highlighted (DESIGN.md), so the eye goes from the cover straight to the price.
 */
export function PriceTag({ priceCents, currency = "INR", size = "md", className }: PriceTagProps) {
  return (
    <data
      data-slot="price-tag"
      value={(priceCents / 100).toFixed(2)}
      className={cn("highlight inline-block font-wide tabular", SIZES[size], className)}
    >
      {formatPrice(priceCents, currency)}
    </data>
  );
}
