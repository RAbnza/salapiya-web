import type { Config } from "@react-router/dev/config";
import { rename, rm } from "node:fs/promises";
import { join } from "node:path";

// Static files only (plan §6): no server at runtime, every page prerendered to HTML.
export default {
  appDirectory: "src",
  ssr: false,
  // Every page, plus the 404: "/404" matches the "*" route.
  prerender: ({ getStaticPaths }) => [...getStaticPaths(), "/404"],
  // Vercel serves a missing page from 404.html at the top of the output (plan §7), and so does
  // scripts/serve-build.mjs. Prerendering writes it as 404/index.html, so it moves here.
  async buildEnd({ reactRouterConfig }) {
    const client = join(reactRouterConfig.buildDirectory, "client");
    await rename(join(client, "404", "index.html"), join(client, "404.html"));
    await rm(join(client, "404"), { recursive: true });
  },
} satisfies Config;
