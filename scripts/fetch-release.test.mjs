// Tests for fetch-release.mjs against saved copies of the 0.9.0 release (plan §13).

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  MANIFEST_NAME,
  ReleaseError,
  SIGNATURE_NAME,
  checkRelease,
  fetchRelease,
  parseManifest,
  verifyManifest,
} from "./fetch-release.mjs";

const dir = resolve(import.meta.dirname, "fixtures/0.9.0");
const read = (name) => readFileSync(resolve(dir, name));
const json = (name) => JSON.parse(read(name).toString("utf8"));

const LATEST = json("latest.json");
const RELEASES = json("releases.json");
const NOTES_DIR = json("notes-dir.json");
const MANIFEST = read(MANIFEST_NAME);
const SIGNATURE = read(SIGNATURE_NAME).toString("utf8");

// SHA256SUMS.txt of 0.9.0.
const SUMS = {
  "Salapiya-0.9.0-android.apk": "3e7907c8a1b80dcfbfb7a3c65b93877349975a64f33b12748d49f5bd32da94ee",
  "Salapiya-0.9.0-android-arm64.apk":
    "aca51a38df2202d235ea6ee51133b37a320a61199b6c77f35a24b99a6ecb9e3d",
  "Salapiya-0.9.0-windows-x64-setup.exe":
    "e1e1ab84490d79435a6dad15a41aca2ddf94bcd299073082ace477b49cfcd7ce",
};

const clone = (v) => structuredClone(v);
const urlOf = (release, name) => release.assets.find((a) => a.name === name).browser_download_url;

/** A stand-in for GitHub, serving the saved copies. Records every request. */
function fakeGitHub({ release = LATEST, manifest = MANIFEST, signature = SIGNATURE } = {}) {
  const calls = [];
  const routes = new Map([
    ["https://api.github.com/repos/RAbnza/salapiya-app/releases/latest", JSON.stringify(release)],
    [
      "https://api.github.com/repos/RAbnza/salapiya-app/releases?per_page=100",
      JSON.stringify(RELEASES),
    ],
    [
      "https://api.github.com/repos/RAbnza/salapiya-app/contents/apps/salapiya/assets/release_notes?ref=salapiya-v0.9.0",
      JSON.stringify(NOTES_DIR),
    ],
  ]);
  for (const v of ["0.8.0", "0.9.0"]) {
    routes.set(
      `https://api.github.com/repos/RAbnza/salapiya-app/contents/apps/salapiya/assets/release_notes/${v}.txt?ref=salapiya-v0.9.0`,
      read(`notes/${v}.txt`),
    );
  }
  const m = release.assets.find((a) => a.name === MANIFEST_NAME);
  const s = release.assets.find((a) => a.name === SIGNATURE_NAME);
  if (m) routes.set(m.browser_download_url, manifest);
  if (s) routes.set(s.browser_download_url, signature);

  const fetch = async (url, init = {}) => {
    calls.push({ url, headers: init.headers ?? {} });
    const body = routes.get(url);
    if (body === undefined) return new Response("Not Found", { status: 404 });
    return new Response(body, { status: 200 });
  };
  return { fetch, calls };
}

const rejects = (promise, pattern) =>
  expect(promise).rejects.toSatisfy((e) => e instanceof ReleaseError && pattern.test(e.message));

describe("the updater's rules", () => {
  it("verifies 0.9.0's real signature, and nothing else", () => {
    expect(verifyManifest(MANIFEST, SIGNATURE)).toBe(true);
    const tampered = Buffer.from(MANIFEST);
    tampered[tampered.length - 5] ^= 1;
    expect(verifyManifest(tampered, SIGNATURE)).toBe(false);
    expect(verifyManifest(MANIFEST, "not base64 at all")).toBe(false);
    expect(verifyManifest(MANIFEST, SIGNATURE, Buffer.alloc(32).toString("base64"))).toBe(false);
  });

  it("reads the manifest's shape like ReleaseManifest.parse", () => {
    const m = parseManifest(MANIFEST);
    expect(m).toMatchObject({ tag: "salapiya-v0.9.0", version: "0.9.0", build: 21 });
    expect(m.assets).toHaveLength(3);
    const bad = (patch) => {
      const j = { ...JSON.parse(MANIFEST.toString("utf8")), ...patch };
      return () => parseManifest(Buffer.from(JSON.stringify(j)));
    };
    expect(bad({ schema: 2 })).toThrow(/schema/);
    expect(bad({ app: "dev.other" })).toThrow(/another app/);
    expect(bad({ tag: "salapiya-v0.9.1" })).toThrow(/tag/);
    expect(bad({ version: "0.9" })).toThrow(/version/);
    expect(
      bad({
        assets: [
          { name: "../x", platform: "android", abi: "universal", size: 1, sha256: "0".repeat(64) },
        ],
      }),
    ).toThrow(/asset/);
    expect(
      bad({ assets: [{ name: "x", platform: "ios", abi: "a", size: 1, sha256: "0".repeat(64) }] }),
    ).toThrow(/platform/);
  });
});

describe("fetchRelease", () => {
  it("writes the right links, sizes and hashes", async () => {
    const data = await fetchRelease(fakeGitHub());
    expect(data).toMatchObject({
      schema: 1,
      version: "0.9.0",
      build: 21,
      tag: "salapiya-v0.9.0",
      published: "2026-12-15T15:53:14Z",
      releaseUrl: "https://github.com/RAbnza/salapiya-app/releases/tag/salapiya-v0.9.0",
      sumsUrl:
        "https://github.com/RAbnza/salapiya-app/releases/download/salapiya-v0.9.0/SHA256SUMS.txt",
    });
    expect(data.files).toEqual([
      {
        name: "Salapiya-0.9.0-android.apk",
        platform: "android",
        abi: "universal",
        size: 102668168,
        sha256: SUMS["Salapiya-0.9.0-android.apk"],
        url: "https://github.com/RAbnza/salapiya-app/releases/download/salapiya-v0.9.0/Salapiya-0.9.0-android.apk",
      },
      {
        name: "Salapiya-0.9.0-android-arm64.apk",
        platform: "android",
        abi: "arm64-v8a",
        size: 37552781,
        sha256: SUMS["Salapiya-0.9.0-android-arm64.apk"],
        url: "https://github.com/RAbnza/salapiya-app/releases/download/salapiya-v0.9.0/Salapiya-0.9.0-android-arm64.apk",
      },
      {
        name: "Salapiya-0.9.0-windows-x64-setup.exe",
        platform: "windows",
        abi: "x64",
        size: 18129610,
        sha256: SUMS["Salapiya-0.9.0-windows-x64-setup.exe"],
        url: "https://github.com/RAbnza/salapiya-app/releases/download/salapiya-v0.9.0/Salapiya-0.9.0-windows-x64-setup.exe",
      },
    ]);
    expect(data.pick).toEqual({
      windows: "Salapiya-0.9.0-windows-x64-setup.exe",
      android: "Salapiya-0.9.0-android.apk",
      androidSmall: "Salapiya-0.9.0-android-arm64.apk",
    });
  });

  it("builds What's new from the notes files, newest first, released versions only", async () => {
    const { history } = await fetchRelease(fakeGitHub());
    expect(history.map((h) => [h.version, h.published])).toEqual([
      ["0.9.0", "2026-12-15T15:53:14Z"],
      ["0.8.0", "2026-12-01T21:49:07Z"],
    ]);
    expect(history[0].notes).toBe(read("notes/0.9.0.txt").toString("utf8").trim());
    expect(history[0].notes.startsWith("The 0.9 update.")).toBe(true);
  });

  it("refuses a bad signature", async () => {
    const manifest = Buffer.from(MANIFEST.toString("utf8").replace("102668168", "102668169"));
    await rejects(fetchRelease(fakeGitHub({ manifest })), /doesn't verify/);
  });

  it("refuses a manifest for another tag", async () => {
    const release = clone(LATEST);
    release.tag_name = "salapiya-v0.9.1";
    await rejects(fetchRelease(fakeGitHub({ release })), /manifest is for salapiya-v0\.9\.0/);
  });

  it("refuses a missing file", async () => {
    const release = clone(LATEST);
    release.assets = release.assets.filter(
      (a) => a.name !== "Salapiya-0.9.0-windows-x64-setup.exe",
    );
    await rejects(fetchRelease(fakeGitHub({ release })), /not in the release/);
  });

  it("refuses a file of the wrong size", async () => {
    const release = clone(LATEST);
    release.assets.find((a) => a.name === "Salapiya-0.9.0-android-arm64.apk").size += 1;
    await rejects(fetchRelease(fakeGitHub({ release })), /manifest says 37552781/);
  });

  it("refuses a link that isn't the release's own https download", async () => {
    const release = clone(LATEST);
    release.assets.find((a) => a.name === "Salapiya-0.9.0-android.apk").browser_download_url =
      "http://github.com/RAbnza/salapiya-app/releases/download/salapiya-v0.9.0/Salapiya-0.9.0-android.apk";
    await rejects(fetchRelease(fakeGitHub({ release })), /https download link/);
  });

  it("refuses a release without the signed manifest, like 0.7.0", async () => {
    const release = clone(LATEST);
    release.assets = release.assets.filter((a) => a.name !== SIGNATURE_NAME);
    await rejects(fetchRelease(fakeGitHub({ release })), /no signed manifest/);
  });

  it("refuses a draft or pre-release", () => {
    const release = { ...clone(LATEST), prerelease: true };
    expect(() => checkRelease({ release, manifestBytes: MANIFEST, signature: SIGNATURE })).toThrow(
      /pre-release/,
    );
  });

  it("refuses a manifest over 512 KB", async () => {
    const release = clone(LATEST);
    release.assets.find((a) => a.name === MANIFEST_NAME).size = 512 * 1024 + 1;
    await rejects(fetchRelease(fakeGitHub({ release })), /512 KB/);
  });

  it("refuses when GitHub doesn't answer 200", async () => {
    const fetch = async () => new Response("rate limited", { status: 403 });
    await rejects(fetchRelease({ fetch, token: undefined }), /answered 403/);
  });

  it("sends the token to api.github.com only, never to a download host", async () => {
    const gh = fakeGitHub();
    await fetchRelease({ fetch: gh.fetch, token: "test-token" });
    for (const call of gh.calls) {
      const hasToken = "authorization" in call.headers;
      expect(hasToken).toBe(call.url.startsWith("https://api.github.com/"));
    }
    expect(gh.calls.some((c) => c.url === urlOf(LATEST, MANIFEST_NAME))).toBe(true);
  });
});
