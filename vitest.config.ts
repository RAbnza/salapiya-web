import { defineConfig } from "vitest/config";

// Separate from vite.config.ts so React Router's plugin doesn't run under tests.
export default defineConfig({
  test: {
    include: ["scripts/**/*.test.mjs", "src/**/*.test.{ts,tsx}"],
    environment: "node",
  },
});
