import Link from "next/link";
import { formatPageCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoteCover } from "./note-cover";
import { PriceTag } from "./price-tag";

/** The fields ProductCard needs. Both the mock Product and the API's Product satisfy it. */
export interface ProductCardData {
  slug: string;
  title: string;
  priceCents: number;
  currency: string;
  pageCount: number | null;
  coverImageUrl: string | null;
}

interface ProductCardProps {
  product: ProductCardData;
  /** Play the cover's page-settle animation, staggered by `index`. Home page only. */
  settle?: boolean;
  index?: number;
  /** Heading level for the title, to fit the page outline. */
  headingLevel?: "h2" | "h3";
  className?: string;
}

/**
 * A product in the grid: its cover with the page stack, title, page count and price.
 * The whole thing is one link to the product page. There's no card frame: the cover is the card.
 */
export function ProductCard({
  product,
  settle = false,
  index = 0,
  headingLevel: Heading = "h3",
  className,
}: ProductCardProps) {
  return (
    <Link
      data-slot="product-card"
      href={`/products/${product.slug}`}
      className={cn("group block rounded-sm outline-offset-8", className)}
    >
      <NoteCover
        title={product.title}
        slug={product.slug}
        pageCount={product.pageCount}
        coverImageUrl={product.coverImageUrl}
        size="sm"
        settle={settle}
        settleDelayMs={index * 90}
      />
      <Heading className="mt-4 text-base leading-snug font-semibold text-pretty underline-offset-4 group-hover:underline">
        {product.title}
      </Heading>
      <p className="mt-0.5 text-sm text-muted-foreground tabular">
        {product.pageCount ? formatPageCount(product.pageCount) : "PDF"}
      </p>
      <PriceTag
        priceCents={product.priceCents}
        currency={product.currency}
        size="sm"
        className="mt-2"
      />
    </Link>
  );
}
