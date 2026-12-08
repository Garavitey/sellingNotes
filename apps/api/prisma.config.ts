import { defineConfig } from "prisma/config";
import { loadRootEnv, resolveDatabaseUrl } from "./src/lib/env";

// Prisma 7 no longer reads .env on its own.
loadRootEnv();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: resolveDatabaseUrl(),
  },
});
