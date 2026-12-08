import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AccountMenu, type SessionUser } from "./account-menu";
import { CartLink } from "./cart-link";
import { SiteNav, type NavItem } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";

const NAV: NavItem[] = [
  { href: "/", label: "Browse" },
  { href: "/library", label: "My library" },
];

interface HeaderProps {
  storeName: string;
  /** The signed-in user, or null for visitors. */
  user?: SessionUser | null;
  cartCount?: number;
  className?: string;
}

/**
 * Site header: store name, main nav, theme switch, cart and account.
 * Presentational: Step 5a passes in the store, the user and the cart count.
 */
export function Header({ storeName, user = null, cartCount = 0, className }: HeaderProps) {
  return (
    <header
      data-slot="site-header"
      className={cn(
        "sticky top-0 z-40 border-b border-rule bg-background/90 text-foreground backdrop-blur supports-[backdrop-filter]:bg-background/75",
        className,
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-300 items-center gap-2 pr-2 pl-4 md:px-6">
        <Link
          href="/"
          className="mr-auto truncate font-display text-lg leading-none sm:text-xl md:mr-6"
        >
          {storeName}
        </Link>
        <SiteNav items={NAV} className="mr-auto hidden md:block" />
        <ThemeToggle />
        <CartLink count={cartCount} />
        {user ? (
          <AccountMenu user={user} />
        ) : (
          <Link href="/login" className={buttonVariants({ variant: "outline" })}>
            Log in
          </Link>
        )}
      </div>
      {/* On phones the nav gets its own row under the store name. */}
      <SiteNav items={NAV} className="border-t border-rule px-2 md:hidden" />
    </header>
  );
}
