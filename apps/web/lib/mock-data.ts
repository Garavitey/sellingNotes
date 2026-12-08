/**
 * Fixtures shaped like PLAN.md's data model, so Steps 5a and 5b can build pages before the
 * APIs exist. Dates are ISO strings because that's how the API sends them as JSON.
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
  id: "store",
  storeName: "Margin Notes",
  tagline: "Exam-ready notes for CS students: DSA, GATE and semester papers.",
  about:
    "I'm Ananya, a final-year CSE student. I wrote these while preparing for GATE and placement interviews. Every PDF is typed, checked against the syllabus and indexed, so you can find a topic the night before the exam.",
  avatarUrl: null,
};

export const mockProducts: MockProduct[] = [
  {
    id: "prod_dsa_patterns",
    slug: "dsa-patterns-30-days",
    title: "DSA Patterns: 30 Days to Interview Ready",
    description:
      "Thirty days of the patterns that come up again and again in coding rounds: two pointers, sliding window, monotonic stacks, binary search on the answer, graphs and DP. Each day has the idea in plain words, a template in C++ and Java, and five solved problems from real placement tests.",
    priceCents: 34900,
    currency: "INR",
    type: "PDF",
    coverImageUrl: null,
    pageCount: 148,
    status: "PUBLISHED",
    fileKey: "mock/dsa-patterns-30-days.pdf",
    fileName: "dsa-patterns-30-days.pdf",
    fileSizeBytes: 6_920_601,
    createdAt: "2026-11-28T09:30:00.000Z",
    updatedAt: "2026-12-03T14:05:00.000Z",
  },
  {
    id: "prod_gate_formula",
    slug: "gate-cs-formula-sheet",
    title: "GATE CS Formula Sheet",
    description:
      "Every formula and result you need for GATE CS on 24 pages: discrete maths, probability, digital logic, COA, OS, DBMS and networks. Built for the last week of revision, with page numbers in the index so you can find anything in seconds.",
    priceCents: 9900,
    currency: "INR",
    type: "PDF",
    coverImageUrl: null,
    pageCount: 24,
    status: "PUBLISHED",
    fileKey: "mock/gate-cs-formula-sheet.pdf",
    fileName: "gate-cs-formula-sheet.pdf",
    fileSizeBytes: 1_258_291,
    createdAt: "2026-11-20T06:00:00.000Z",
    updatedAt: "2026-11-20T06:00:00.000Z",
  },
  {
    id: "prod_os_notes",
    slug: "operating-systems-exam-notes",
    title: "Operating Systems: Exam Notes",
    description:
      "Processes, scheduling, synchronisation, deadlocks, memory and file systems, written to match university exam questions. Includes 40 numericals on scheduling and page replacement, solved step by step.",
    priceCents: 19900,
    currency: "INR",
    type: "PDF",
    coverImageUrl: null,
    pageCount: 96,
    status: "PUBLISHED",
    fileKey: "mock/operating-systems-exam-notes.pdf",
    fileName: "operating-systems-exam-notes.pdf",
    fileSizeBytes: 4_404_019,
    createdAt: "2026-11-12T11:15:00.000Z",
    updatedAt: "2026-11-30T08:40:00.000Z",
  },
  {
    id: "prod_dbms_sql",
    slug: "dbms-sql-solved-questions",
    title: "DBMS and SQL: 200 Solved Questions",
    description:
      "Normalisation, ER diagrams, transactions, indexing and 120 SQL queries, from simple joins to window functions. Every answer explains why, not just what, so you can handle the variations in an interview.",
    priceCents: 24900,
    currency: "INR",
    type: "PDF",
    coverImageUrl: null,
    pageCount: 112,
    status: "PUBLISHED",
    fileKey: "mock/dbms-sql-solved-questions.pdf",
    fileName: "dbms-sql-solved-questions.pdf",
    fileSizeBytes: 5_033_164,
    createdAt: "2026-11-05T13:45:00.000Z",
    updatedAt: "2026-11-05T13:45:00.000Z",
  },
  {
    id: "prod_cn_one_night",
    slug: "computer-networks-one-night",
    title: "Computer Networks in One Night",
    description:
      "The OSI and TCP/IP layers, subnetting, routing, TCP congestion control and the questions examiners love, packed into one evening of reading.",
    priceCents: 14900,
    currency: "INR",
    type: "PDF",
    coverImageUrl: null,
    pageCount: 64,
    status: "DRAFT",
    fileKey: "mock/computer-networks-one-night.pdf",
    fileName: "computer-networks-one-night.pdf",
    fileSizeBytes: 2_831_155,
    createdAt: "2026-12-04T17:20:00.000Z",
    updatedAt: "2026-12-06T10:00:00.000Z",
  },
  {
    id: "prod_system_design",
    slug: "system-design-for-freshers",
    title: "System Design for Freshers",
    description:
      "How to approach a system design round as a fresher: load balancers, caching, databases, queues and ten worked designs, from a URL shortener to a ride-booking app.",
    priceCents: 49900,
    currency: "INR",
    type: "PDF",
    coverImageUrl: null,
    pageCount: null,
    status: "DRAFT",
    fileKey: null,
    fileName: null,
    fileSizeBytes: null,
    createdAt: "2026-12-07T08:10:00.000Z",
    updatedAt: "2026-12-07T08:10:00.000Z",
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
    totalCents: 44800,
    currency: "INR",
    status: "PAID",
    paymentRef: "mock_pay_7Hc2Qx",
    createdAt: "2026-12-07T15:42:00.000Z",
    items: [
      {
        productId: "prod_dsa_patterns",
        title: "DSA Patterns: 30 Days to Interview Ready",
        priceCents: 34900,
      },
      { productId: "prod_gate_formula", title: "GATE CS Formula Sheet", priceCents: 9900 },
    ],
  },
  {
    id: "order_1002",
    buyerEmail: "priya.s@example.com",
    totalCents: 24900,
    currency: "INR",
    status: "PAID",
    paymentRef: "mock_pay_3Lm9Ta",
    createdAt: "2026-12-05T04:18:00.000Z",
    items: [
      {
        productId: "prod_dbms_sql",
        title: "DBMS and SQL: 200 Solved Questions",
        priceCents: 24900,
      },
    ],
  },
  {
    id: "order_1001",
    buyerEmail: "aditya.m@example.com",
    totalCents: 19900,
    currency: "INR",
    status: "PAID",
    paymentRef: "mock_pay_9Vb1Rd",
    createdAt: "2026-12-01T19:05:00.000Z",
    items: [
      { productId: "prod_os_notes", title: "Operating Systems: Exam Notes", priceCents: 19900 },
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
