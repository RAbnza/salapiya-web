// The checked release, written by scripts/fetch-release.mjs before each build.
// Run `pnpm release` once before `pnpm dev` or `pnpm typecheck`.
import data from "./generated/release.json";

export type Platform = "android" | "windows";

export interface ReleaseFile {
  name: string;
  platform: Platform;
  abi: string;
  size: number;
  sha256: string;
  url: string;
}

export interface ReleaseNotes {
  version: string;
  tag: string;
  published: string | null;
  url: string | null;
  notes: string;
}

export interface Release {
  schema: 1;
  app: string;
  version: string;
  build: number;
  tag: string;
  published: string | null;
  notes: string;
  releaseUrl: string;
  sumsUrl: string | null;
  files: ReleaseFile[];
  pick: { windows: string | null; android: string | null; androidSmall: string | null };
  history: ReleaseNotes[];
}

export const release = data as Release;
