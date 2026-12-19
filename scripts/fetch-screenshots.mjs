// Fetches the screenshots Home uses from salapiya-app (docs/screenshots/, as they are at the
// checked release's tag) and converts each to AVIF and WebP for the build (plan §6, §8).
// Run after fetch-release.mjs, which writes the tag this reads.
//
// Writes src/generated/shots/‹name›.avif and .webp, and src/generated/shots.json with each
// image's size. If a screenshot is missing or isn't a PNG, this exits non-zero and the build
// fails, like the release check. sharp is a build-only dependency; nothing here reaches the
// browser except the converted images.
//
// Which screenshots, and their alt text, are in src/content/screenshots.json. Each entry keeps
// the git blob SHA of the light and dark image its alt text was written from; when salapiya-app
// retakes a screenshot, this warns so the alt text gets checked against the new image.

import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { REPOSITORY } from "./fetch-release.mjs";

export const SHOTS_PATH = "docs/screenshots";
/** The largest screenshot this accepts. Today's are 90 to 340 KB. */
export const MAX_SHOT = 5 * 1024 * 1024;
/**
 * Widest image written, per platform. Home shows the Windows window up to about 1300 px wide,
 * so the shots keep their full size (2160 and 824 today): scaling them down blurred the text.
 */
export const MAX_WIDTH = { android: 1080, windows: 2160 };
/** High enough that the app's small text stays crisp. */
export const QUALITY = { webp: 90, avif: 72 };

/** The file names for each screen in screenshots.json, light and dark (plan §15). */
export function shotNames(content) {
  return Object.keys(content).flatMap((key) => {
    const [platform, screen] = key.split(/-(.+)/);
    return ["light", "dark"].map((theme) => ({
      key,
      theme,
      name: `${platform}-${theme}-${screen}`,
      checked: content[key][theme],
    }));
  });
}

/** Git's blob SHA-1 of a file, as GitHub lists it, to tell whether an image changed. */
export function blobSha(bytes) {
  return createHash("sha1").update(`blob ${bytes.byteLength}\0`).update(bytes).digest("hex");
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export class ShotError extends Error {
  name = "ShotError";
}

/** One PNG to AVIF and WebP, scaled down (never up) to the platform's width. */
export async function convert(name, png) {
  if (png.byteLength > MAX_SHOT) throw new ShotError(`${name} is larger than ${MAX_SHOT} bytes.`);
  if (!PNG.equals(png.subarray(0, 8))) throw new ShotError(`${name} isn't a PNG.`);
  const platform = name.startsWith("windows-") ? "windows" : "android";
  const image = sharp(png).resize({ width: MAX_WIDTH[platform], withoutEnlargement: true });
  const { data: webp, info } = await image.clone().webp({ quality: QUALITY.webp }).toBuffer({
    resolveWithObject: true,
  });
  const avif = await image.clone().avif({ quality: QUALITY.avif, effort: 4 }).toBuffer();
  return { avif, webp, width: info.width, height: info.height };
}

/** Fetches one screenshot at `tag`. The token only ever goes to api.github.com. */
export async function fetchShot(name, tag, { fetch = globalThis.fetch, token } = {}) {
  const headers = {
    accept: "application/vnd.github.raw",
    "user-agent": "salapiya-web",
    "x-github-api-version": "2022-11-28",
  };
  if (token) headers.authorization = `Bearer ${token}`;
  const path = `/repos/${REPOSITORY}/contents/${SHOTS_PATH}/${name}.png?ref=${encodeURIComponent(tag)}`;
  const response = await fetch(`https://api.github.com${path}`, { headers });
  if (response.status !== 200)
    throw new ShotError(`GitHub answered ${response.status} for ${name}.png.`);
  const length = Number(response.headers.get("content-length"));
  if (Number.isFinite(length) && length > MAX_SHOT) {
    throw new ShotError(`${name} is larger than ${MAX_SHOT} bytes.`);
  }
  return Buffer.from(await response.arrayBuffer());
}

// ---------- Run as a script ----------

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RELEASE = resolve(root, "src/generated/release.json");
const CONTENT = resolve(root, "src/content/screenshots.json");
const OUT = resolve(root, "src/generated/shots");
const SIZES = resolve(root, "src/generated/shots.json");

async function main() {
  let tag;
  try {
    tag = JSON.parse(await readFile(RELEASE, "utf8")).tag;
  } catch {
    throw new ShotError("No src/generated/release.json. Run `pnpm release` first.");
  }
  const shots = shotNames(JSON.parse(await readFile(CONTENT, "utf8")));
  const token = process.env.GITHUB_TOKEN;
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  // All at once: sharp queues the conversions on its own thread pool.
  const done = await Promise.all(
    shots.map(async ({ name, checked }) => {
      const png = await fetchShot(name, tag, { token });
      if (blobSha(png) !== checked) {
        console.warn(
          `${name}.png changed since its alt text was written: check src/content/screenshots.json.`,
        );
      }
      const shot = await convert(name, png);
      await writeFile(resolve(OUT, `${name}.avif`), shot.avif);
      await writeFile(resolve(OUT, `${name}.webp`), shot.webp);
      return [name, shot];
    }),
  );
  const sizes = {};
  let bytes = 0;
  for (const [name, { width, height, avif }] of done) {
    sizes[name] = { width, height };
    bytes += avif.byteLength;
  }
  await writeFile(SIZES, `${JSON.stringify(sizes, null, 2)}\n`);
  console.log(
    `Screenshots at ${tag}: ${shots.length} converted to AVIF and WebP ` +
      `(${(bytes / 1e6).toFixed(1)} MB of AVIF).`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`Screenshots failed: ${error?.message ?? error}`);
    process.exit(1);
  });
}
