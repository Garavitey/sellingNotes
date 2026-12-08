import { defineConfig } from "vitest/config";

// Tests use their own SQLite file, never dev.db. test/global-setup.ts recreates it per run.
const TEST_DATABASE_URL = "file:./prisma/test.db";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts", "src/**/*.test.ts"],
    globalSetup: ["test/global-setup.ts"],
    env: {
      NODE_ENV: "test",
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_SECRET: "test-secret",
    },
    // Test files share one database, so run them one at a time.
    fileParallelism: false,
  },
});
