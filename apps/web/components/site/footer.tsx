import Link from "next/link";
import { cn } from "@/lib/utils";

interface FooterProps {
  storeName: string;
  className?: string;
}

/** Site footer: store name, where to find your PDFs, and the main links. */
export function Footer({ storeName, className }: FooterProps) {
  return (
    <footer data-slot="site-footer" className={cn("border-t border-rule bg-background", className)}>
      <div className="mx-auto grid w-full max-w-300 gap-6 px-4 py-10 text-sm text-muted-foreground md:grid-cols-[1fr_auto] md:px-6">
        <div className="max-w-md space-y-2">
          <p className="font-wide text-base text-foreground">{storeName}</p>
          <p>Your PDFs are yours to keep. Download them again any time from My library.</p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 md:justify-end">
            <li>
              <Link href="/" className="hover:text-foreground">
                Browse
              </Link>
            </li>
            <li>
              <Link href="/library" className="hover:text-foreground">
                My library
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-foreground">
                Cart
              </Link>
            </li>
          </ul>
          <p className="mt-4 md:text-right">© {storeName}</p>
        </nav>
      </div>
    </footer>
  );
}
