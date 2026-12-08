import { defineConfig } from "vitest/config";

// Logic tests only for now. Step 3 can add jsdom + React Testing Library for components.
export default defineConfig({
  test: {
    environment: "node",
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: ["node_modules/**", ".next/**"],
  },
});
