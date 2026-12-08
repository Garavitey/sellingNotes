// Seeds the admin user, the store settings and 6 sample PDFs (4 published, 2 drafts).
// Safe to run more than once. Sample products are only added to a store with no products,
// and existing store settings are never overwritten, so the admin's edits and deletions
// survive a re-seed. Only the admin's password and role are reset from ADMIN_EMAIL /
// ADMIN_PASSWORD.
// Run with `npm run db:seed` (or `npm run db:reset` for a clean database).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hashPassword } from "../src/auth/password";
import { db } from "../src/lib/db";
import type { Prisma } from "../src/lib/db";
import type { PrismaClient } from "../src/generated/prisma/client";

type SeedProduct = Omit<Prisma.ProductCreateInput, "currency" | "type">;

const cover = (slug: string) => `https://picsum.photos/seed/${slug}/600/800`;

// Mock file details. Real storage would set `fileKey` from an upload.
const file = (slug: string, pageCount: number, fileSizeBytes: number) => ({
  fileKey: `mock/seed/${slug}.pdf`,
  fileName: `${slug}.pdf`,
  fileSizeBytes,
  pageCount,
});

export const seedProducts: SeedProduct[] = [
  {
    slug: "dsa-patterns-handbook",
    title: "DSA Patterns Handbook",
    description:
      "The 18 patterns behind most coding-interview problems: two pointers, sliding window, monotonic stack, union-find and more. Each pattern has a template, a worked example and a list of practice problems sorted by difficulty.",
    priceCents: 49900,
    coverImageUrl: cover("dsa-patterns-handbook"),
    status: "PUBLISHED",
    ...file("dsa-patterns-handbook", 142, 6_815_744),
  },
  {
    slug: "system-design-one-pagers",
    title: "System Design One-Pagers",
    description:
      "Twenty classic system design questions, each on a single page: requirements, back-of-the-envelope numbers, a diagram and the trade-offs interviewers ask about. Built for the last week before an interview.",
    priceCents: 79900,
    coverImageUrl: cover("system-design-one-pagers"),
    status: "PUBLISHED",
    ...file("system-design-one-pagers", 48, 12_582_912),
  },
  {
    slug: "dynamic-programming-from-scratch",
    title: "Dynamic Programming from Scratch",
    description:
      "Learn to spot a DP problem, define the state and write the recurrence. Starts with Fibonacci and ends with interval and bitmask DP, with hand-drawn tables for every example.",
    priceCents: 39900,
    coverImageUrl: cover("dynamic-programming-from-scratch"),
    status: "PUBLISHED",
    ...file("dynamic-programming-from-scratch", 96, 4_194_304),
  },
  {
    slug: "graph-algorithms-cheat-sheet",
    title: "Graph Algorithms Cheat Sheet",
    description:
      "BFS, DFS, Dijkstra, Bellman-Ford, topological sort, MST and strongly connected components on a few dense, printable pages, with complexity tables and common pitfalls.",
    priceCents: 14900,
    coverImageUrl: cover("graph-algorithms-cheat-sheet"),
    status: "PUBLISHED",
    ...file("graph-algorithms-cheat-sheet", 12, 1_572_864),
  },
  {
    // Draft with a file: ready to publish.
    slug: "behavioral-interview-story-bank",
    title: "Behavioral Interview Story Bank",
    description:
      "A workbook for turning your own projects into STAR stories, with prompts for leadership, conflict and failure questions and 30 annotated sample answers.",
    priceCents: 29900,
    coverImageUrl: cover("behavioral-interview-story-bank"),
    status: "DRAFT",
    ...file("behavioral-interview-story-bank", 64, 3_145_728),
  },
  {
    // Draft with no file yet: can't be published until one is added.
    slug: "contest-math-for-programmers",
    title: "Contest Math for Programmers",
    description:
      "Modular arithmetic, combinatorics, number theory and probability for competitive programming, with C++ snippets you can paste into a contest.",
    priceCents: 59900,
    coverImageUrl: cover("contest-math-for-programmers"),
    status: "DRAFT",
  },
];

export interface SeedOptions {
  adminEmail?: string;
  adminPassword?: string;
}

/** Seeds `client`. Exported for tests; `npm run db:seed` runs it against the configured DB. */
export async function seed(
  client: PrismaClient = db,
  {
    adminEmail = process.env.ADMIN_EMAIL,
    adminPassword = process.env.ADMIN_PASSWORD,
  }: SeedOptions = {},
) {
  const email = adminEmail?.trim().toLowerCase();
  const password = adminPassword;
  if (!email || !password) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in the repo-root .env before seeding.");
  }

  const passwordHash = await hashPassword(password);
  await client.user.upsert({
    where: { email },
    update: { passwordHash, role: "ADMIN" },
    create: { email, passwordHash, name: "Store Admin", role: "ADMIN" },
  });

  const store = {
    storeName: "Margin Notes",
    tagline: "Handwritten-clear study guides for coding interviews.",
    about:
      "I write the notes I wish I'd had while preparing for interviews: short, visual and focused on the patterns that come up again and again. Every PDF is yours to keep and download any time.",
    avatarUrl: "https://picsum.photos/seed/margin-notes-avatar/200/200",
  };
  // `update: {}`: never overwrite settings the admin has edited.
  await client.storeSettings.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default", ...store },
  });

  // Sample products go into an empty store only. Once the store has any product, the seed
  // leaves products alone, so the admin's edits and deletions always stick.
  // (Owner decision, may be revised: see PLAN.md "Notes / follow-ups".)
  const createdProducts = (await client.product.count()) === 0;
  if (createdProducts) {
    // Spread creation times so "newest first" has a stable, meaningful order.
    const now = Date.now();
    for (const [index, product] of seedProducts.entries()) {
      const createdAt = new Date(now - index * 24 * 60 * 60 * 1000);
      await client.product.create({ data: { ...product, createdAt } });
    }
  }

  const published = seedProducts.filter((p) => p.status === "PUBLISHED").length;
  return {
    email,
    createdProducts,
    productCount: createdProducts ? seedProducts.length : 0,
    publishedCount: createdProducts ? published : 0,
  };
}

async function main() {
  const { email, createdProducts, productCount, publishedCount } = await seed();
  console.log(
    createdProducts
      ? `Seeded admin ${email}, store settings and ${productCount} products (${publishedCount} published).`
      : `Seeded admin ${email}. The store already has products, so none were added.`,
  );
}

// Run only when executed directly (`tsx prisma/seed.ts`), not when a test imports `seed`.
const isEntryPoint =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntryPoint) {
  main()
    .catch((err: unknown) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => db.$disconnect());
}
