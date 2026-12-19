import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [reactRouter()],
  build: {
    // Keep the font a real file, so it can be preloaded and cached.
    assetsInlineLimit: 0,
  },
});
