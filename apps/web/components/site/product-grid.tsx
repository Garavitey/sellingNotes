import { cn } from "@/lib/utils";
import { ProductCard, type ProductCardData } from "./product-card";

/** The responsive grid of product covers used on the home page (and later, search). */
export function ProductGrid({
  products,
  settle = false,
  className,
}: {
  products: ProductCardData[];
  settle?: boolean;
  className?: string;
}) {
  return (
    <ul
      data-slot="product-grid"
      className={cn(
        "grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 sm:gap-x-8 xl:grid-cols-4",
        className,
      )}
    >
      {products.map((product, index) => (
        <li key={product.slug}>
          <ProductCard product={product} settle={settle} index={index} />
        </li>
      ))}
    </ul>
  );
}
