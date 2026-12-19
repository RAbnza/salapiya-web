import sharp from "sharp";
import { describe, expect, it } from "vitest";
import content from "../src/content/screenshots.json" with { type: "json" };
import {
  blobSha,
  convert,
  fetchShot,
  MAX_SHOT,
  shotNames,
  ShotError,
} from "./fetch-screenshots.mjs";

const png = (width, height) =>
  sharp({ create: { width, height, channels: 3, background: "#808080" } })
    .png()
    .toBuffer();

describe("shotNames", () => {
  it("asks for the light and dark file of every screen in screenshots.json", () => {
    const names = shotNames(content);
    expect(names).toHaveLength(Object.keys(content).length * 2);
    expect(names).toContainEqual({
      key: "windows-overview",
      theme: "dark",
      name: "windows-dark-overview",
      checked: content["windows-overview"].dark,
    });
    expect(names.map((n) => n.name)).toContain("android-light-shared");
  });
});

describe("blobSha", () => {
  it("matches git's blob hash, as GitHub lists it", () => {
    // `git hash-object` of a file holding "hello\n".
    expect(blobSha(Buffer.from("hello\n"))).toBe("ce013625030ba8dba906f756967f9e9ca394464a");
  });
});

describe("convert", () => {
  it("makes AVIF and WebP, keeping today's Windows shot at its full size", async () => {
    const out = await convert("windows-light-overview", await png(2160, 1350));
    expect(out.width).toBe(2160);
    expect(out.height).toBe(1350);
    expect((await sharp(out.avif).metadata()).format).toBe("heif");
    expect((await sharp(out.webp).metadata()).format).toBe("webp");
  });

  it("scales a shot wider than its platform's limit down", async () => {
    const out = await convert("windows-light-overview", await png(3240, 2025));
    expect([out.width, out.height]).toEqual([2160, 1350]);
  });

  it("never scales a small shot up", async () => {
    const out = await convert("android-light-money", await png(400, 900));
    expect([out.width, out.height]).toEqual([400, 900]);
  });

  it("refuses a file that isn't a PNG", async () => {
    await expect(convert("android-light-money", Buffer.from("GIF89a....."))).rejects.toThrow(
      ShotError,
    );
  });

  it("refuses a file over the size limit", async () => {
    await expect(convert("android-light-money", Buffer.alloc(MAX_SHOT + 1))).rejects.toThrow(
      /larger than/,
    );
  });
});

describe("fetchShot", () => {
  it("asks the API for the file at the release's tag, sending the token only there", async () => {
    const calls = [];
    const fetch = async (url, init) => {
      calls.push({ url, init });
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    };
    const bytes = await fetchShot("android-light-money", "salapiya-v0.9.0", { fetch, token: "t" });
    expect([...bytes]).toEqual([1, 2, 3]);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(
      "https://api.github.com/repos/RAbnza/salapiya-app/contents/docs/screenshots/android-light-money.png?ref=salapiya-v0.9.0",
    );
    expect(calls[0].init.headers.authorization).toBe("Bearer t");
  });

  it("fails the build when GitHub doesn't have the file", async () => {
    const fetch = async () => new Response("", { status: 404 });
    await expect(fetchShot("android-light-money", "salapiya-v0.9.0", { fetch })).rejects.toThrow(
      "GitHub answered 404 for android-light-money.png.",
    );
  });
});
