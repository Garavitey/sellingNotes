import { FileTextIcon } from "lucide-react";
import { EmptyState } from "@/components/site/empty-state";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { MarginRow } from "@/components/site/margin-row";
import { ProductGrid } from "@/components/site/product-grid";
import { formatDate } from "@/lib/format";
import { mockPublishedProducts, mockStoreSettings } from "@/lib/mock-data";

/**
 * Home page preview, built from mock data.
 * TODO(Step 5a): move to app/(store)/page.tsx and load the store and products from the API.
 */
export default function Home() {
  const store = mockStoreSettings;
  const products = mockPublishedProducts;
  const lastUpdated = products.reduce<string | null>(
    (latest, p) => (latest && latest > p.updatedAt ? latest : p.updatedAt),
    null,
  );

  return (
    <>
      <Header storeName={store.storeName} />
      <main id="main" className="flex-1">
        <MarginRow
          as="header"
          margin={lastUpdated && <>Updated {formatDate(lastUpdated)}</>}
          contentClassName="pt-12 pb-14 md:pt-20 md:pb-20"
        >
          <h1 className="max-w-[12ch] font-display text-display text-balance">{store.storeName}</h1>
          <p className="mt-8 max-w-[38ch] text-lg text-pretty md:text-xl md:leading-8">
            {store.tagline}
          </p>
          <p className="ruled mt-4 max-w-[62ch] pb-0.5 text-muted-foreground text-pretty">
            {store.about}
          </p>
        </MarginRow>

        <MarginRow
          aria-labelledby="all-notes"
          margin={
            <>
              <h2 id="all-notes" className="font-wide text-base text-foreground">
                All notes
              </h2>
              <p className="tabular">{products.length} PDFs</p>
            </>
          }
          contentClassName="pt-6 pb-24 md:pt-10"
        >
          {products.length > 0 ? (
            <ProductGrid products={products} settle />
          ) : (
            <EmptyState
              icon={FileTextIcon}
              title="No notes yet"
              description="New PDFs will show up here as soon as they're published."
            />
          )}
        </MarginRow>
      </main>
      <Footer storeName={store.storeName} />
    </>
  );
}
