import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { config } from "../config";
import { PrismaClient } from "../generated/prisma/client";

export type { Prisma } from "../generated/prisma/client";

export function createPrismaClient(databaseUrl = config.databaseUrl) {
  const adapter = new PrismaBetterSqlite3({ url: databaseUrl });
  return new PrismaClient({ adapter });
}

// Reuse one client across tsx watch reloads in dev.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** The shared Prisma client. Prisma 7 talks to SQLite through the better-sqlite3 driver adapter. */
export const db = globalForPrisma.prisma ?? createPrismaClient();

if (!config.isProduction) globalForPrisma.prisma = db;
