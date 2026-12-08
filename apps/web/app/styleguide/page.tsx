import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LibraryIcon, PlusIcon, ShoppingBagIcon } from "lucide-react";
import { EmptyState } from "@/components/site/empty-state";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { MarginRow } from "@/components/site/margin-row";
import { NoteCover } from "@/components/site/note-cover";
import { PageHeading } from "@/components/site/page-heading";
import { PriceTag } from "@/components/site/price-tag";
import { ProductCard } from "@/components/site/product-card";
import { StatusBadge } from "@/components/site/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { styleguideEnabled } from "@/lib/config";
import { formatFileSize, formatPrice } from "@/lib/format";
import { mockProducts, mockStoreSettings } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { InteractiveDemos } from "./interactive-demos";

export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false },
};

type Mode = "light" | "dark";

/** Renders the same content in a forced-light and a forced-dark panel, side by side. */
function BothModes({
  children,
  className,
}: {
  children: (mode: Mode) => React.ReactNode;
  className?: string;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {(["light", "dark"] as const).map((mode) => (
        <div
          key={mode}
          className={cn(
            mode,
            "min-w-0 rounded-xl border border-rule bg-background p-5 text-foreground sm:p-6",
            className,
          )}
        >
          <p className="mb-5 text-xs text-muted-foreground">
            {mode === "light" ? "Light" : "Dark"}
          </p>
          {children(mode)}
        </div>
      ))}
    </div>
  );
}

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  const id = title.toLowerCase().replace(/\W+/g, "-");
  return (
    <MarginRow
      aria-labelledby={id}
      margin={
        <h2 id={id} className="font-wide text-base text-foreground">
          {title}
        </h2>
      }
      contentClassName="pb-14"
    >
      {note && <p className="mb-5 max-w-[68ch] text-sm text-muted-foreground">{note}</p>}
      {children}
    </MarginRow>
  );
}

const PALETTE = [
  { name: "Page", token: "--page", light: "#F6F8FB", dark: "#0E1430", role: "Background" },
  { name: "Ink", token: "--ink", light: "#141A3A", dark: "#E6EAF5", role: "Text" },
  {
    name: "Ballpoint",
    token: "--ballpoint",
    light: "#2436B8",
    dark: "#93A3FF",
    role: "Actions, links, focus",
  },
  {
    name: "Margin",
    token: "--margin",
    light: "#D63447",
    dark: "#FF6F7E",
    role: "The rule, errors, delete",
  },
  {
    name: "Highlighter",
    token: "--highlighter",
    light: "#FFE83D",
    dark: "#E9D936",
    role: "Prices only",
  },
  { name: "Rule", token: "--rule", light: "#D5DDEE", dark: "#26305A", role: "Borders" },
  { name: "Sheet", token: "--sheet", light: "#FFFFFF", dark: "#151C3D", role: "Raised surfaces" },
  {
    name: "Muted ink",
    token: "--muted-ink",
    light: "#545C80",
    dark: "#A2AACB",
    role: "Secondary text",
  },
] as const;

const COVERS = [
  { name: "Ballpoint", className: "bg-cover-ballpoint", hex: "#2436B8" },
  { name: "Margin", className: "bg-cover-margin", hex: "#C42B3E" },
  { name: "Leaf", className: "bg-cover-leaf", hex: "#1E7B57" },
  { name: "Turmeric", className: "bg-cover-turmeric", hex: "#D9961C" },
  { name: "Jamun", className: "bg-cover-jamun", hex: "#5A3696" },
  { name: "Slate", className: "bg-cover-slate", hex: "#2E3A4F" },
] as const;

const TYPE_SCALE = [
  {
    label: "Display, clamp(40–84px)",
    className: "font-display text-display",
    sample: "Margin Notes",
  },
  { label: "3xl, 39px, expanded", className: "font-display text-3xl", sample: "Operating Systems" },
  { label: "2xl, 31px, expanded", className: "font-display text-2xl", sample: "My library" },
  { label: "xl, 25px, wide", className: "font-wide text-xl", sample: "All notes" },
  { label: "lg, 20px", className: "text-lg", sample: "Exam-ready notes for CS students." },
  {
    label: "base, 16px / 26px",
    className: "text-base",
    sample: "Every PDF is typed, checked against the syllabus and indexed.",
  },
  { label: "sm, 14px", className: "text-sm", sample: "96 pages, 4.2 MB" },
  { label: "xs, 12px", className: "text-xs", sample: "Updated 3 Dec 2026" },
] as const;

const [handbook, systemDesign, dp, graphs, storyBank, contestMath] = mockProducts as [
  (typeof mockProducts)[number],
  (typeof mockProducts)[number],
  (typeof mockProducts)[number],
  (typeof mockProducts)[number],
  (typeof mockProducts)[number],
  (typeof mockProducts)[number],
];

export default function StyleguidePage() {
  // Production builds hide it unless built with SHOW_STYLEGUIDE=1 (see lib/config.ts).
  if (!styleguideEnabled()) notFound();
  const store = mockStoreSettings;

  return (
    <>
      <Header storeName={store.storeName} />
      <main id="main" className="flex-1">
        <MarginRow as="header" contentClassName="pt-12 pb-12 md:pt-16">
          <PageHeading
            title="Styleguide"
            description={
              <>
                Every token and component, in light and dark mode. The reasoning is in{" "}
                <code className="text-foreground">apps/web/DESIGN.md</code>, the tokens are in{" "}
                <code className="text-foreground">app/globals.css</code>.
              </>
            }
          />
        </MarginRow>

        <Section
          title="Colours"
          note="Five named colours plus three derived ones. Hover text shows the CSS variable."
        >
          <BothModes>
            {(mode) => (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PALETTE.map((c) => (
                  <li key={c.name} title={`var(${c.token})`}>
                    <span
                      className="block h-14 rounded-md border border-rule"
                      style={{ background: `var(${c.token})` }}
                    />
                    <span className="mt-2 block text-sm font-semibold">{c.name}</span>
                    <span className="block text-xs text-muted-foreground tabular">
                      {mode === "light" ? c.light : c.dark}
                    </span>
                    <span className="block text-xs text-muted-foreground">{c.role}</span>
                  </li>
                ))}
              </ul>
            )}
          </BothModes>
          <p className="mt-8 mb-3 text-sm text-muted-foreground">
            Cover colours, used only on generated covers. The same in both modes.
          </p>
          <ul className="flex flex-wrap gap-3">
            {COVERS.map((c) => (
              <li key={c.name} className="w-24">
                <span className={cn("block h-14 rounded-paper", c.className)} />
                <span className="mt-2 block text-sm font-semibold">{c.name}</span>
                <span className="block text-xs text-muted-foreground tabular">{c.hex}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          title="Type"
          note="Archivo at two widths. Expanded (wdth 125) for display, normal for text. Figures are tabular."
        >
          <BothModes>
            {() => (
              <dl className="space-y-5">
                {TYPE_SCALE.map((t) => (
                  <div key={t.label}>
                    <dt className="text-xs text-muted-foreground">{t.label}</dt>
                    <dd className={cn("mt-1 break-words", t.className)}>{t.sample}</dd>
                  </div>
                ))}
              </dl>
            )}
          </BothModes>
        </Section>

        <Section title="Buttons">
          <BothModes>
            {() => (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="lg">Buy now</Button>
                  <Button size="lg" variant="outline">
                    Add to cart
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button>
                    <PlusIcon data-icon="inline-start" aria-hidden />
                    Add PDF
                  </Button>
                  <Button variant="secondary">Save changes</Button>
                  <Button variant="outline">Log in</Button>
                  <Button variant="ghost">Cancel</Button>
                  <Button variant="destructive">Delete</Button>
                  <Button variant="link">View store</Button>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="sm">Small</Button>
                  <Button size="sm" variant="outline">
                    Edit
                  </Button>
                  <Button disabled>Checking out…</Button>
                  <Button size="icon" variant="outline" aria-label="Cart">
                    <ShoppingBagIcon aria-hidden />
                  </Button>
                </div>
              </div>
            )}
          </BothModes>
        </Section>

        <Section
          title="Forms"
          note="Inputs are 40px tall for thumbs. Errors use Margin red and say how to fix the problem."
        >
          <BothModes>
            {(mode) => (
              <div className="grid max-w-md gap-5">
                <div className="grid gap-2">
                  <Label htmlFor={`title-${mode}`}>Title</Label>
                  <Input id={`title-${mode}`} defaultValue="GATE CS Formula Sheet" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor={`price-${mode}`}>Price in rupees</Label>
                  <Input
                    id={`price-${mode}`}
                    inputMode="numeric"
                    defaultValue="99.5x"
                    aria-invalid
                    aria-describedby={`price-${mode}-error`}
                  />
                  <p id={`price-${mode}-error`} className="text-sm text-destructive">
                    Enter a price in rupees, like 99 or 149.50.
                  </p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor={`desc-${mode}`}>Description</Label>
                  <Textarea
                    id={`desc-${mode}`}
                    placeholder="What's inside, who it's for, and how it's organised."
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Switch id={`publish-${mode}`} defaultChecked />
                  <Label htmlFor={`publish-${mode}`}>Published</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Switch id={`publish-off-${mode}`} disabled />
                  <Label htmlFor={`publish-off-${mode}`} className="text-muted-foreground">
                    Add a PDF before you publish
                  </Label>
                </div>
              </div>
            )}
          </BothModes>
        </Section>

        <Section title="Badges">
          <BothModes>
            {() => (
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status="PUBLISHED" />
                <StatusBadge status="DRAFT" />
                <Badge>New</Badge>
                <Badge variant="secondary">PDF</Badge>
                <Badge variant="outline">Owned</Badge>
                <Badge variant="destructive">Payment failed</Badge>
              </div>
            )}
          </BothModes>
        </Section>

        <Section title="Prices" note="PriceTag is the only highlighted text on the site.">
          <BothModes>
            {() => (
              <div className="flex flex-wrap items-baseline gap-x-8 gap-y-4">
                <PriceTag priceCents={9900} size="sm" />
                <PriceTag priceCents={24900} />
                <PriceTag priceCents={49900} size="lg" />
                <PriceTag priceCents={24950} />
                <PriceTag priceCents={10000000} />
                <PriceTag priceCents={0} />
              </div>
            )}
          </BothModes>
        </Section>

        <Section
          title="Covers"
          note="Generated from the title and slug. One page edge per 30 pages, up to six: 24, 64, 96 and 148 pages here."
        >
          <BothModes>
            {() => (
              <div className="grid grid-cols-2 items-end gap-6 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
                {[graphs, storyBank, dp, handbook].map((p) => (
                  <div key={p.id}>
                    <NoteCover title={p.title} slug={p.slug} pageCount={p.pageCount} size="sm" />
                    <p className="mt-3 text-xs text-muted-foreground tabular">
                      {p.pageCount} pages
                    </p>
                  </div>
                ))}
              </div>
            )}
          </BothModes>
          <div className="mt-6 max-w-xs">
            <NoteCover
              title={systemDesign.title}
              slug={systemDesign.slug}
              pageCount={systemDesign.pageCount}
              size="lg"
            />
            <p className="mt-3 text-xs text-muted-foreground">Large, for the product page.</p>
          </div>
        </Section>

        <Section title="Product card">
          <BothModes>
            {() => (
              <ul className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
                {[handbook, graphs, dp].map((p) => (
                  <li key={p.id}>
                    <ProductCard product={p} />
                  </li>
                ))}
              </ul>
            )}
          </BothModes>
        </Section>

        <Section title="Empty states">
          <BothModes>
            {(mode) =>
              mode === "light" ? (
                <EmptyState
                  icon={ShoppingBagIcon}
                  title="Your cart is empty"
                  description="Add notes from the store and they'll wait here until you check out."
                  action={<Button variant="outline">Browse notes</Button>}
                />
              ) : (
                <EmptyState
                  icon={LibraryIcon}
                  title="No PDFs in your library yet"
                  description="When you buy notes, they appear here with a Download button."
                  action={<Button variant="outline">Browse notes</Button>}
                />
              )
            }
          </BothModes>
        </Section>

        <Section
          title="Table"
          note="For the admin. Figures are tabular so prices and counts line up."
        >
          <BothModes>
            {() => (
              <div className="overflow-hidden rounded-xl border border-rule bg-sheet">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">File</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[handbook, graphs, storyBank, contestMath].map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="max-w-48 truncate font-medium">{p.title}</TableCell>
                        <TableCell>
                          <StatusBadge status={p.status} />
                        </TableCell>
                        <TableCell className="text-right tabular">
                          {formatPrice(p.priceCents, p.currency)}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground tabular">
                          {p.fileSizeBytes ? formatFileSize(p.fileSizeBytes) : "No file"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </BothModes>
        </Section>

        <Section
          title="Menus and dialogs"
          note="These open on top of the page, so they follow the site theme. Use the switch in the header to see both."
        >
          <InteractiveDemos />
        </Section>

        <Section title="Loading">
          <BothModes>
            {() => (
              <div className="grid grid-cols-3 gap-6">
                {[0, 1, 2].map((i) => (
                  <div key={i}>
                    <Skeleton className="aspect-[210/297] rounded-paper" />
                    <Skeleton className="mt-4 h-4 w-4/5" />
                    <Skeleton className="mt-2 h-3 w-1/3" />
                  </div>
                ))}
              </div>
            )}
          </BothModes>
        </Section>

        <Section title="Page heading">
          <BothModes>
            {() => (
              <PageHeading
                title="Products"
                description="Add PDFs, set prices and publish them to the store."
                actions={
                  <Button>
                    <PlusIcon data-icon="inline-start" aria-hidden />
                    Add PDF
                  </Button>
                }
              />
            )}
          </BothModes>
        </Section>

        <Section title="Header and footer" note="Signed in as a buyer with two items in the cart.">
          <div className="space-y-4">
            {(["light", "dark"] as const).map((mode) => (
              <div
                key={mode}
                className={cn(
                  mode,
                  "overflow-hidden rounded-xl border border-rule bg-background text-foreground",
                )}
              >
                <Header
                  storeName={store.storeName}
                  cartCount={2}
                  user={{ name: "Priya Sharma", email: "priya.s@example.com", role: "BUYER" }}
                  className="static"
                />
                <Separator />
                <Footer storeName={store.storeName} className="border-t-0" />
              </div>
            ))}
          </div>
        </Section>
      </main>
      <Footer storeName={store.storeName} />
    </>
  );
}
