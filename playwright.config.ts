import { defineConfig } from "@playwright/test";

// Page checks on the built site (plan §13), served the way Vercel serves it.
// Build first (`pnpm build`), then `pnpm test:pages`.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://localhost:4173",
    browserName: "chromium",
  },
  webServer: {
    command: "node scripts/serve-build.mjs build/client 4173",
    url: "http://localhost:4173",
    reuseExistingServer: true,
  },
});
