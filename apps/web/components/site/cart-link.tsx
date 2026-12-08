import { ShoppingBagIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Cart icon with the number of items in it. */
export function CartLink({ count = 0, className }: { count?: number; className?: string }) {
  const label = count === 0 ? "Cart, empty" : `Cart, ${count} ${count === 1 ? "item" : "items"}`;
  return (
    <Link
      href="/cart"
      aria-label={label}
      title="Cart"
      className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "relative", className)}
    >
      <ShoppingBagIcon aria-hidden />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute top-0.5 right-0.5 grid min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[0.6875rem] leading-4.5 font-bold text-primary-foreground tabular"
        >
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
