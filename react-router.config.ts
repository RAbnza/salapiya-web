import type { Config } from "@react-router/dev/config";

// Static files only (plan §6): no server at runtime, every page prerendered to HTML.
export default {
  appDirectory: "src",
  ssr: false,
  prerender: true,
} satisfies Config;
