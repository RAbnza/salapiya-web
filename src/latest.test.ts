// Layer 3 in the browser (plan §4, §13), with the saved 0.9.0 answer from GitHub: nothing for
// the same tag, the newer release for a newer one, quiet when GitHub doesn't answer, and one
// question per visit.
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  checkLatest,
  compareVersions,
  FRESH_FOR,
  LATEST_URL,
  STORAGE_KEY,
  versionOf,
} from "./latest";

const saved090 = JSON.parse(
  readFileSync(new URL("../scripts/fixtures/0.9.0/latest.json", import.meta.url), "utf8"),
) as Record<string, unknown>;
const BUILT = "salapiya-v0.9.0";
const as091 = {
  ...saved090,
  tag_name: "salapiya-v0.9.1",
  html_url: "https://github.com/RAbnza/salapiya-app/releases/tag/salapiya-v0.9.1",
};

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    items,
  };
}

const answer = (body: unknown, status = 200, etag = 'W/"abc"') =>
  new Response(status === 304 ? null : JSON.stringify(body), {
    status,
    headers: { ETag: etag, "Content-Type": "application/json" },
  });

describe("versions", () => {
  it("reads the version from the release's tag", () => {
    expect(versionOf("salapiya-v0.9.0")).toBe("0.9.0");
    expect(versionOf("v0.9.0")).toBeNull();
    expect(versionOf("salapiya-v0.9")).toBeNull();
  });

  it("compares them by number, not as text", () => {
    expect(compareVersions("0.10.0", "0.9.0")).toBeGreaterThan(0);
    expect(compareVersions("0.9.0", "0.9.0")).toBe(0);
    expect(compareVersions("0.8.9", "0.9.0")).toBeLessThan(0);
  });
});

describe("checkLatest", () => {
  it("does nothing when GitHub's latest is the release the page was built from", async () => {
    const get = vi.fn(async () => answer(saved090));
    expect(await checkLatest({ builtTag: BUILT, fetch: get, storage: memory() })).toBeNull();
    expect(get).toHaveBeenCalledWith(LATEST_URL, expect.anything());
  });

  it("names a newer release and links its release page, never a file", async () => {
    const get = vi.fn(async () => answer(as091));
    expect(await checkLatest({ builtTag: BUILT, fetch: get, storage: memory() })).toEqual({
      version: "0.9.1",
      url: "https://github.com/RAbnza/salapiya-app/releases/tag/salapiya-v0.9.1",
    });
  });

  it("says nothing about an older release, a draft or a pre-release", async () => {
    for (const body of [
      {
        ...saved090,
        tag_name: "salapiya-v0.8.0",
        html_url: `${String(as091.html_url).replace("0.9.1", "0.8.0")}`,
      },
      { ...as091, draft: true },
      { ...as091, prerelease: true },
    ]) {
      const get = vi.fn(async () => answer(body));
      expect(await checkLatest({ builtTag: BUILT, fetch: get, storage: memory() })).toBeNull();
    }
  });

  it("never links anywhere but salapiya-app's own release page", async () => {
    const get = vi.fn(async () => answer({ ...as091, html_url: "https://example.com/salapiya" }));
    expect(await checkLatest({ builtTag: BUILT, fetch: get, storage: memory() })).toBeNull();
  });

  it("stays quiet when GitHub doesn't answer, refuses or is rate limited", async () => {
    const failures = [
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
      vi.fn(async () => answer({ message: "API rate limit exceeded" }, 403)),
      vi.fn(async () => answer({ message: "Not Found" }, 404)),
      vi.fn(async () => new Response("not json", { status: 200 })),
    ];
    for (const get of failures) {
      expect(await checkLatest({ builtTag: BUILT, fetch: get, storage: memory() })).toBeNull();
    }
  });

  it("asks once per visit, keeping the answer and its ETag in session storage", async () => {
    const storage = memory();
    const get = vi.fn(async () => answer(as091));
    await checkLatest({ builtTag: BUILT, fetch: get, storage, now: () => 1000 });
    const again = await checkLatest({ builtTag: BUILT, fetch: get, storage, now: () => 2000 });
    expect(get).toHaveBeenCalledTimes(1);
    expect(again?.version).toBe("0.9.1");
    expect(JSON.parse(storage.items.get(STORAGE_KEY) ?? "{}")).toMatchObject({
      etag: 'W/"abc"',
      tag: "salapiya-v0.9.1",
    });
  });

  it("asks again in a tab left open, with If-None-Match, and keeps the answer on a 304", async () => {
    const storage = memory();
    await checkLatest({
      builtTag: BUILT,
      fetch: async () => answer(as091),
      storage,
      now: () => 0,
    });
    const get = vi.fn<typeof fetch>(async () => answer(null, 304));
    const later = await checkLatest({ builtTag: BUILT, fetch: get, storage, now: () => FRESH_FOR });
    expect(get.mock.calls[0]?.[1]?.headers).toMatchObject({ "If-None-Match": 'W/"abc"' });
    expect(later?.version).toBe("0.9.1");
  });

  it("still works when session storage is blocked", async () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    const found = await checkLatest({
      builtTag: BUILT,
      fetch: async () => answer(as091),
      storage: blocked,
    });
    expect(found?.version).toBe("0.9.1");
  });
});
