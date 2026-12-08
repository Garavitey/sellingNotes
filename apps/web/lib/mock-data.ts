/**
 * Fixtures shaped like PLAN.md's data model, so Steps 5a and 5b can build pages before the
 * APIs exist. Dates are ISO strings because that's how the API sends them as JSON.
 *
 * The store and products mirror `apps/api/prisma/seed.ts` (same names, slugs, prices, page
 * counts and order), so a page built on these fixtures shows what the seeded API would.
 * verify:step3 (S3-01) checks `/` against the live API, so keep the two in step.
 * Covers stay null here, so the generated NoteCover is what you see.
 *
 * TODO(Step 2): `@sellingnotes/shared` will export the real Product and StoreSettings types.
 * When it does, delete the Mock* types below and type these fixtures with the shared ones.
 * TODO(Step 6): remove every remaining import of this file from app code.
 */

export type ProductStatus = "DRAFT" | "PUBLISHED";
export type ProductType = "PDF";

export interface MockProduct {
  id: string;
  slug: string;
  title: string;
  description: string;
  priceCents: number;
  currency: string;
  type: ProductType;
  coverImageUrl: string | null;
  pageCount: number | null;
  status: ProductStatus;
  fileKey: string | null;
  fileName: string | null;
  fileSizeBytes: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface MockStoreSettings {
  id: string;
  storeName: string;
  tagline: string;
  about: string;
  avatarUrl: string | null;
}

export interface MockOrder {
  id: string;
  buyerEmail: string;
  totalCents: number;
  currency: string;
  status: "PAID";
  paymentRef: string;
  createdAt: string;
  items: { productId: string; title: string; priceCents: number }[];
}

export const mockStoreSettings: MockStoreSettings = {
  id: "default",
  storeName: "Margin Notes",
  tagline: "Handwritten-clear study guides for coding interviews.",
  about:
    "I write the notes I wish I'd had while preparing for interviews: short, visual and focused on the patterns that come up again and again. Every PDF is yours to keep and download any time.",
  avatarUrl: null,
};

export const mockProducts: MockProduct[] = [
  {
    id: "prod_dsa_handbook",
    slug: "dsa-patterns-handbook",
    title: "DSA Patterns Handbook",
    description:
      "The 18 patterns behind most coding-interview problems: two pointers, sliding window, monotonic stack, union-find and more. Each pattern has a template, a worked example and a list of practice problems sorted by difficulty.",
    priceCents: 49900,
    currency: "INR",
    type: "PDF",
    coverImageUrl: null,
    pageCount: 142,
    status: "PUBLISHED",
    fileKey: "mock/seed/dsa-patterns-handbook.pdf",
    fileName: "dsa-patterns-handbook.pdf",
    fileSizeBytes: 6_815_744,
    createdAt: "2026-12-07T09:30:00.000Z",
    updatedAt: "2026-12-07T09:30:00.000Z",
  },
  {
    id: "prod_system_design",
    slug: "system-design-one-pagers",
    title: "System Design One-Pagers",
    description:
      "Twenty classic system design questions, each on a single page: requirements, back-of-the-envelope numbers, a diagram and the trade-offs interviewers ask about. Built for the last week before an interview.",
    priceCents: 79900,
    currency: "INR",
    type: "PDF",
    coverImageUrl: null,
    pageCount: 48,
    status: "PUBLISHED",
    fileKey: "mock/seed/system-design-one-pagers.pdf",
    fileName: "system-design-one-pagers.pdf",
    fileSizeBytes: 12_582_912,
    createdAt: "2026-12-06T09:30:00.000Z",
    updatedAt: "2026-12-06T09:30:00.000Z",
  },
  {
    id: "prod_dp_scratch",
    slug: "dynamic-programming-from-scratch",
    title: "Dynamic Programming from Scratch",
    description:
      "Learn to spot a DP problem, define the state and write the recurrence. Starts with Fibonacci and ends with interval and bitmask DP, with hand-drawn tables for every example.",
    priceCents: 39900,
    currency: "INR",
    type: "PDF",
    coverImageUrl: null,
    pageCount: 96,
    status: "PUBLISHED",
    fileKey: "mock/seed/dynamic-programming-from-scratch.pdf",
    fileName: "dynamic-programming-from-scratch.pdf",
    fileSizeBytes: 4_194_304,
    createdAt: "2026-12-05T09:30:00.000Z",
    updatedAt: "2026-12-05T09:30:00.000Z",
  },
  {
    id: "prod_graph_cheats",
    slug: "graph-algorithms-cheat-sheet",
    title: "Graph Algorithms Cheat Sheet",
    description:
      "BFS, DFS, Dijkstra, Bellman-Ford, topological sort, MST and strongly connected components on a few dense, printable pages, with complexity tables and common pitfalls.",
    priceCents: 14900,
    currency: "INR",
    type: "PDF",
    coverImageUrl: null,
    pageCount: 12,
    status: "PUBLISHED",
    fileKey: "mock/seed/graph-algorithms-cheat-sheet.pdf",
    fileName: "graph-algorithms-cheat-sheet.pdf",
    fileSizeBytes: 1_572_864,
    createdAt: "2026-12-04T09:30:00.000Z",
    updatedAt: "2026-12-04T09:30:00.000Z",
  },
  {
    id: "prod_story_bank",
    slug: "behavioral-interview-story-bank",
    title: "Behavioral Interview Story Bank",
    description:
      "A workbook for turning your own projects into STAR stories, with prompts for leadership, conflict and failure questions and 30 annotated sample answers.",
    priceCents: 29900,
    currency: "INR",
    type: "PDF",
    coverImageUrl: null,
    pageCount: 64,
    status: "DRAFT",
    fileKey: "mock/seed/behavioral-interview-story-bank.pdf",
    fileName: "behavioral-interview-story-bank.pdf",
    fileSizeBytes: 3_145_728,
    createdAt: "2026-12-03T09:30:00.000Z",
    updatedAt: "2026-12-03T09:30:00.000Z",
  },
  {
    id: "prod_contest_math",
    slug: "contest-math-for-programmers",
    title: "Contest Math for Programmers",
    description:
      "Modular arithmetic, combinatorics, number theory and probability for competitive programming, with C++ snippets you can paste into a contest.",
    priceCents: 59900,
    currency: "INR",
    type: "PDF",
    coverImageUrl: null,
    pageCount: null,
    status: "DRAFT",
    fileKey: null,
    fileName: null,
    fileSizeBytes: null,
    createdAt: "2026-12-02T09:30:00.000Z",
    updatedAt: "2026-12-02T09:30:00.000Z",
  },
];

/** What buyers see: published products, newest first (same rule as `GET /api/products`). */
export const mockPublishedProducts: MockProduct[] = mockProducts
  .filter((p) => p.status === "PUBLISHED")
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export function findMockProduct(slug: string): MockProduct | undefined {
  return mockPublishedProducts.find((p) => p.slug === slug);
}

export const mockOrders: MockOrder[] = [
  {
    id: "order_1003",
    buyerEmail: "rohan.k@example.com",
    totalCents: 64800,
    currency: "INR",
    status: "PAID",
    paymentRef: "mock_pay_7Hc2Qx",
    createdAt: "2026-12-07T15:42:00.000Z",
    items: [
      { productId: "prod_dsa_handbook", title: "DSA Patterns Handbook", priceCents: 49900 },
      { productId: "prod_graph_cheats", title: "Graph Algorithms Cheat Sheet", priceCents: 14900 },
    ],
  },
  {
    id: "order_1002",
    buyerEmail: "priya.s@example.com",
    totalCents: 79900,
    currency: "INR",
    status: "PAID",
    paymentRef: "mock_pay_3Lm9Ta",
    createdAt: "2026-12-05T04:18:00.000Z",
    items: [
      { productId: "prod_system_design", title: "System Design One-Pagers", priceCents: 79900 },
    ],
  },
  {
    id: "order_1001",
    buyerEmail: "aditya.m@example.com",
    totalCents: 39900,
    currency: "INR",
    status: "PAID",
    paymentRef: "mock_pay_9Vb1Rd",
    createdAt: "2026-12-01T19:05:00.000Z",
    items: [
      {
        productId: "prod_dp_scratch",
        title: "Dynamic Programming from Scratch",
        priceCents: 39900,
      },
    ],
  },
];

/** Shaped like `GET /api/admin/stats`. */
export const mockStats = {
  productCount: mockProducts.length,
  orderCount: mockOrders.length,
  revenueCents: mockOrders.reduce((sum, o) => sum + o.totalCents, 0),
  currency: "INR",
};
