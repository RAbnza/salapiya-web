import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("download", "routes/download.tsx"),
  route("whats-new", "routes/whats-new.tsx"),
  route("privacy", "routes/privacy.tsx"),
  // Anything else: the 404, prerendered as /404 (react-router.config.ts).
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
