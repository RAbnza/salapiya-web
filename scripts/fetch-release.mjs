// Fetches Salapiya's latest release and checks it the way the app's updater does
// (salapiya-app: apps/salapiya/lib/app/updates.dart), then writes
// src/generated/release.json for the build. Plan §4, layer 1.
//
// Node's own fetch and crypto only. If any check fails, this exits non-zero and the
// build fails, so Vercel keeps the last good site live.

import { createHash, createPublicKey, verify } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const REPOSITORY = "RAbnza/salapiya-app";
export const APP = "dev.salapiya.salapiya";
export const MANIFEST_NAME = "salapiya-release.json";
export const SIGNATURE_NAME = "salapiya-release.json.sig";
export const SUMS_NAME = "SHA256SUMS.txt";
export const NOTES_PATH = "apps/salapiya/assets/release_notes";
/** The public half of my update key: apps/salapiya/lib/app/update_key.dart. */
export const PUBLIC_KEY = "Jb49hHSc7AU7+kchQMhGKWMwuofwTNV+h4dXSzgaffI=";
/** The largest manifest, signature and release answer the updater reads. */
export const MAX_SMALL_BODY = 512 * 1024;

const API = "https://api.github.com";
const DOWNLOAD_PREFIX = `https://github.com/${REPOSITORY}/releases/download/`;
const VERSION = /^\d+\.\d+\.\d+$/;
const HEX = /^[0-9a-f]{64}$/;

export class ReleaseError extends Error {
  name = "ReleaseError";
}

const fail = (message) => {
  throw new ReleaseError(message);
};

// ---------- The updater's rules ----------

/** Whether `signature` (base64, one line) is my key's Ed25519 signature of exactly `bytes`. */
export function verifyManifest(bytes, signature, publicKey = PUBLIC_KEY) {
  try {
    const sig = Buffer.from(String(signature).trim(), "base64");
    const raw = Buffer.from(publicKey, "base64");
    if (sig.length !== 64 || raw.length !== 32) return false;
    const key = createPublicKey({
      key: { kty: "OKP", crv: "Ed25519", x: raw.toString("base64url") },
      format: "jwk",
    });
    return verify(null, bytes, key, sig);
  } catch {
    return false;
  }
}

/** Reads a manifest, or throws for anything that isn't exactly the shape sign-release.mjs writes. */
export function parseManifest(bytes) {
  let json;
  try {
    json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    fail("The manifest isn't JSON.");
  }
  const isMap = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  if (!isMap(json)) fail("The manifest isn't JSON.");
  const field = (m, key, type) => {
    const v = m[key];
    const ok =
      type === "int" ? Number.isInteger(v) : type === "list" ? Array.isArray(v) : typeof v === type;
    if (!ok) fail(`The manifest's ${key} is wrong.`);
    return v;
  };
  if (field(json, "schema", "int") !== 1) fail("The manifest's schema is unknown.");
  if (field(json, "app", "string") !== APP) fail("The manifest is for another app.");
  const version = field(json, "version", "string");
  const build = field(json, "build", "int");
  const tag = field(json, "tag", "string");
  if (!VERSION.test(version) || build <= 0) fail("The manifest's version is wrong.");
  if (tag !== `salapiya-v${version}`) fail("The manifest's tag is wrong.");
  const assets = field(json, "assets", "list").map((a) => {
    if (!isMap(a)) fail("An asset is wrong.");
    const name = field(a, "name", "string");
    const size = field(a, "size", "int");
    const sha256 = field(a, "sha256", "string");
    const platform = field(a, "platform", "string");
    if (platform !== "android" && platform !== "windows") fail("An asset's platform is unknown.");
    if (
      name === "" ||
      name.includes("/") ||
      name.includes("\\") ||
      name.includes("..") ||
      size <= 0 ||
      !HEX.test(sha256)
    ) {
      fail("An asset is wrong.");
    }
    return { name, platform, abi: field(a, "abi", "string"), size, sha256 };
  });
  return {
    tag,
    version,
    build,
    published: typeof json.published === "string" ? json.published : null,
    notes: typeof json.notes === "string" ? json.notes.trim() : "",
    assets,
  };
}

/** The release's own files, by name: size and download link. */
export function releaseAssets(release) {
  const out = new Map();
  for (const a of Array.isArray(release?.assets) ? release.assets : []) {
    if (
      a &&
      typeof a.name === "string" &&
      Number.isInteger(a.size) &&
      typeof a.browser_download_url === "string"
    ) {
      out.set(a.name, { size: a.size, url: a.browser_download_url });
    }
  }
  return out;
}

/** The file each platform's button offers, as the updater picks it. */
export function pickFiles(assets) {
  const find = (platform, abi) =>
    assets.find((a) => a.platform === platform && a.abi === abi)?.name ?? null;
  return {
    windows: find("windows", "x64"),
    android: find("android", "universal"),
    androidSmall: find("android", "arm64-v8a"),
  };
}

/**
 * Every rule in one place. Stricter than the updater in two ways, because the site lists
 * every file and not just this device's: every file in the manifest must be in the release,
 * and every link must be the release's own https download link on github.com.
 */
export function checkRelease({ release, manifestBytes, signature, publicKey = PUBLIC_KEY }) {
  if (!release || typeof release !== "object") fail("GitHub's answer isn't a release.");
  if (release.draft || release.prerelease) fail("The latest release is a draft or a pre-release.");
  const tag = release.tag_name;
  if (typeof tag !== "string") fail("The release has no tag.");
  if (!verifyManifest(manifestBytes, signature, publicKey)) {
    fail(`The manifest for ${tag} doesn't verify against the update key.`);
  }
  const manifest = parseManifest(manifestBytes);
  if (manifest.tag !== tag) fail(`The manifest is for ${manifest.tag}, but the release is ${tag}.`);
  if (manifest.assets.length === 0) fail("The manifest lists no files.");

  const listed = releaseAssets(release);
  const prefix = `${DOWNLOAD_PREFIX}${encodeURIComponent(tag)}/`;
  const files = manifest.assets.map((a) => {
    const held = listed.get(a.name);
    if (!held) fail(`${a.name} is in the manifest but not in the release.`);
    if (held.size !== a.size) {
      fail(`${a.name} is ${held.size} bytes in the release, but the manifest says ${a.size}.`);
    }
    let url;
    try {
      url = new URL(held.url);
    } catch {
      fail(`${a.name} has no usable link.`);
    }
    if (url.protocol !== "https:" || !url.href.startsWith(prefix)) {
      fail(`${a.name}'s link isn't the release's own https download link.`);
    }
    return { ...a, url: url.href };
  });

  const sums = listed.get(SUMS_NAME);
  return {
    app: APP,
    version: manifest.version,
    build: manifest.build,
    tag,
    published: typeof release.published_at === "string" ? release.published_at : manifest.published,
    notes: manifest.notes,
    releaseUrl:
      typeof release.html_url === "string"
        ? release.html_url
        : `https://github.com/${REPOSITORY}/releases/tag/${tag}`,
    sumsUrl: sums && sums.url.startsWith(prefix) ? sums.url : null,
    files,
    pick: pickFiles(files),
  };
}

const compareVersions = (a, b) => {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
};

/**
 * What's new: every version that has both a notes file and a published release,
 * newest first. A notes file for a version not out yet is left out.
 */
export function whatsNew(releases, notes) {
  const published = new Map();
  for (const r of Array.isArray(releases) ? releases : []) {
    if (r && !r.draft && !r.prerelease && typeof r.tag_name === "string") {
      published.set(r.tag_name, r);
    }
  }
  const out = [];
  for (const [version, text] of notes) {
    if (!VERSION.test(version)) continue;
    const tag = `salapiya-v${version}`;
    const r = published.get(tag);
    if (!r) continue;
    out.push({
      version,
      tag,
      published: typeof r.published_at === "string" ? r.published_at : null,
      url: typeof r.html_url === "string" ? r.html_url : null,
      notes: text.replace(/\r\n/g, "\n").trim(),
    });
  }
  return out.sort((a, b) => compareVersions(b.version, a.version));
}

// ---------- Talking to GitHub ----------

/** Reads a body, refusing anything over `limit` bytes. */
async function readLimited(response, limit, what) {
  const length = Number(response.headers.get("content-length"));
  if (Number.isFinite(length) && length > limit) fail(`${what} is larger than ${limit} bytes.`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength > limit) fail(`${what} is larger than ${limit} bytes.`);
  return bytes;
}

/**
 * Fetches and checks the latest release. `fetch` and `token` can be swapped for tests.
 * The token only ever goes to api.github.com, never to a download host.
 */
export async function fetchRelease({
  fetch = globalThis.fetch,
  token = process.env.GITHUB_TOKEN,
} = {}) {
  const api = async (path, accept = "application/vnd.github+json") => {
    const headers = {
      accept,
      "user-agent": "salapiya-web",
      "x-github-api-version": "2022-11-28",
    };
    if (token) headers.authorization = `Bearer ${token}`;
    const response = await fetch(`${API}${path}`, { headers });
    if (response.status !== 200) fail(`GitHub answered ${response.status} for ${path}.`);
    return response;
  };
  const download = async (url, what) => {
    const response = await fetch(url, { headers: { "user-agent": "salapiya-web" } });
    if (response.status !== 200) fail(`GitHub answered ${response.status} for ${what}.`);
    return readLimited(response, MAX_SMALL_BODY, what);
  };

  const latest = await api(`/repos/${REPOSITORY}/releases/latest`);
  const release = JSON.parse(
    new TextDecoder().decode(await readLimited(latest, MAX_SMALL_BODY, "The release answer")),
  );
  const listed = releaseAssets(release);
  const manifestAsset = listed.get(MANIFEST_NAME);
  const signatureAsset = listed.get(SIGNATURE_NAME);
  if (!manifestAsset || !signatureAsset) {
    fail(
      `${release.tag_name ?? "The latest release"} has no signed manifest, so it offers nothing.`,
    );
  }
  if (manifestAsset.size > MAX_SMALL_BODY || signatureAsset.size > MAX_SMALL_BODY) {
    fail("The manifest or its signature is larger than 512 KB.");
  }
  const manifestBytes = await download(manifestAsset.url, MANIFEST_NAME);
  const signature = new TextDecoder().decode(await download(signatureAsset.url, SIGNATURE_NAME));
  const data = checkRelease({ release, manifestBytes, signature });

  // What's new, from the notes files as they are at the latest release's tag.
  const releases = await (await api(`/repos/${REPOSITORY}/releases?per_page=100`)).json();
  const dir = await (
    await api(`/repos/${REPOSITORY}/contents/${NOTES_PATH}?ref=${encodeURIComponent(data.tag)}`)
  ).json();
  const notes = new Map();
  for (const entry of Array.isArray(dir) ? dir : []) {
    const m = /^(\d+\.\d+\.\d+)\.txt$/.exec(entry?.name ?? "");
    if (!m || entry.type !== "file") continue;
    const path = `/repos/${REPOSITORY}/contents/${NOTES_PATH}/${m[1]}.txt?ref=${encodeURIComponent(data.tag)}`;
    const text = new TextDecoder().decode(
      await readLimited(await api(path, "application/vnd.github.raw"), MAX_SMALL_BODY, entry.name),
    );
    notes.set(m[1], text);
  }
  const history = whatsNew(releases, notes);
  if (!history.some((h) => h.version === data.version)) {
    fail(`There are no notes for ${data.version} in ${NOTES_PATH}.`);
  }
  return { schema: 1, ...data, history };
}

// ---------- Run as a script ----------

const here = dirname(fileURLToPath(import.meta.url));
export const OUTPUT = resolve(here, "../src/generated/release.json");

async function main() {
  if (!process.env.GITHUB_TOKEN) {
    console.warn("GITHUB_TOKEN isn't set: asking GitHub without it (60 requests an hour).");
  }
  const data = await fetchRelease();
  const text = `${JSON.stringify(data, null, 2)}\n`;
  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, text);
  const digest = createHash("sha256").update(text).digest("hex").slice(0, 12);
  console.log(
    `Salapiya ${data.version} (build ${data.build}): signature checked, ${data.files.length} files, ` +
      `${data.history.length} versions of notes. Wrote src/generated/release.json (${digest}).`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(
      error instanceof ReleaseError
        ? `Release check failed: ${error.message}`
        : `Release check failed: ${error?.message ?? error}`,
    );
    process.exit(1);
  });
}
