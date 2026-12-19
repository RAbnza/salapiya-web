// 0.9.0 as the release check writes it, for component tests (no network, no generated file).
import type { Release } from "../release";

const base = "https://github.com/RAbnza/salapiya-app/releases/download/salapiya-v0.9.0/";

export const testRelease: Release = {
  schema: 1,
  app: "dev.salapiya.salapiya",
  version: "0.9.0",
  build: 21,
  tag: "salapiya-v0.9.0",
  published: "2026-12-15T15:53:14Z",
  notes: "",
  releaseUrl: "https://github.com/RAbnza/salapiya-app/releases/tag/salapiya-v0.9.0",
  sumsUrl: `${base}SHA256SUMS.txt`,
  files: [
    {
      name: "Salapiya-0.9.0-android.apk",
      platform: "android",
      abi: "universal",
      size: 102668168,
      sha256: "3e7907c8a1b80dcfbfb7a3c65b93877349975a64f33b12748d49f5bd32da94ee",
      url: `${base}Salapiya-0.9.0-android.apk`,
    },
    {
      name: "Salapiya-0.9.0-android-arm64.apk",
      platform: "android",
      abi: "arm64-v8a",
      size: 37552781,
      sha256: "aca51a38df2202d235ea6ee51133b37a320a61199b6c77f35a24b99a6ecb9e3d",
      url: `${base}Salapiya-0.9.0-android-arm64.apk`,
    },
    {
      name: "Salapiya-0.9.0-windows-x64-setup.exe",
      platform: "windows",
      abi: "x64",
      size: 18129610,
      sha256: "e1e1ab84490d79435a6dad15a41aca2ddf94bcd299073082ace477b49cfcd7ce",
      url: `${base}Salapiya-0.9.0-windows-x64-setup.exe`,
    },
  ],
  pick: {
    windows: "Salapiya-0.9.0-windows-x64-setup.exe",
    android: "Salapiya-0.9.0-android.apk",
    androidSmall: "Salapiya-0.9.0-android-arm64.apk",
  },
  history: [],
};
