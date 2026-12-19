// Layer 3 of staying current (plan §4): in the visitor's browser, the app updater's question,
// asked once per visit. If GitHub's latest release is newer than the one this page was built
// from, the page says so and links the release page. It never links a file: a page can't read
// a release's files to check them (stage 2), so the links stay as built until the site
// rebuilds. Offline, rate limited or any other trouble: nothing is shown.

export const REPOSITORY = "RAbnza/salapiya-app";
export const LATEST_URL = `https://api.github.com/repos/${REPOSITORY}/releases/latest`;
const RELEASE_PAGE = `https://github.com/${REPOSITORY}/releases/tag/`;
/** sessionStorage, so a visit asks once and nothing outlives the tab. */
export const STORAGE_KEY = "salapiya.latest";
/** A tab left open asks again after this long, with the ETag, so an unchanged answer is a 304. */
export const FRESH_FOR = 60 * 60 * 1000;

/** A release newer than the built one: what the notice names and links. */
export interface Newer {
  version: string;
  url: string;
}

/** What's kept for the visit: GitHub's answer, boiled down, and its ETag. */
interface Saved {
  etag: string | null;
  tag: string | null;
  url: string | null;
  checked: number;
}

export interface CheckOptions {
  /** The tag this page was built from, like "salapiya-v0.9.0". */
  builtTag: string;
  fetch?: typeof fetch;
  storage?: Pick<Storage, "getItem" | "setItem"> | null;
  now?: () => number;
}

/** "salapiya-v0.9.1" → "0.9.1"; anything else → null. */
export function versionOf(tag: string): string | null {
  return /^salapiya-v(\d+\.\d+\.\d+)$/.exec(tag)?.[1] ?? null;
}

/** Below zero when a is older than b. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return (pa[i] ?? 0) - (pb[i] ?? 0);
  return 0;
}

/** The release in GitHub's answer, or null if it isn't one the site would name. */
function readAnswer(json: unknown): Pick<Saved, "tag" | "url"> {
  const r = json as Record<string, unknown> | null;
  const tag = r?.tag_name;
  const url = r?.html_url;
  if (
    !r ||
    r.draft === true ||
    r.prerelease === true ||
    typeof tag !== "string" ||
    typeof url !== "string" ||
    // Only ever this repository's own release page.
    url !== `${RELEASE_PAGE}${tag}`
  ) {
    return { tag: null, url: null };
  }
  return { tag, url };
}

function load(storage: CheckOptions["storage"]): Saved | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Saved;
    return typeof saved.checked === "number" ? saved : null;
  } catch {
    return null;
  }
}

function keep(storage: CheckOptions["storage"], saved: Saved) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Storage full or blocked: the next page asks again, that's all.
  }
}

function newer(saved: Saved | null, builtTag: string): Newer | null {
  if (!saved?.tag || !saved.url) return null;
  const latest = versionOf(saved.tag);
  const built = versionOf(builtTag);
  if (!latest || !built || compareVersions(latest, built) <= 0) return null;
  return { version: latest, url: saved.url };
}

/**
 * Asks GitHub for the latest release, once per visit, and returns it when it's newer than the
 * built one. Never throws: any trouble is null.
 */
export async function checkLatest({
  builtTag,
  fetch: get = globalThis.fetch,
  storage = typeof sessionStorage === "undefined" ? null : sessionStorage,
  now = Date.now,
}: CheckOptions): Promise<Newer | null> {
  const saved = load(storage);
  if (saved && now() - saved.checked < FRESH_FOR) return newer(saved, builtTag);
  try {
    const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
    if (saved?.etag) headers["If-None-Match"] = saved.etag;
    const answer = await get(LATEST_URL, { headers, cache: "no-store" });
    if (answer.status === 304 && saved) {
      const kept = { ...saved, checked: now() };
      keep(storage, kept);
      return newer(kept, builtTag);
    }
    if (!answer.ok) return null;
    const fresh: Saved = {
      etag: answer.headers.get("ETag"),
      ...readAnswer(await answer.json()),
      checked: now(),
    };
    keep(storage, fresh);
    return newer(fresh, builtTag);
  } catch {
    return null;
  }
}

let pending: Promise<Newer | null> | undefined;

/** checkLatest for this page load: every notice on the page shares one question. */
export function latestOnce(builtTag: string): Promise<Newer | null> {
  pending ??= checkLatest({ builtTag });
  return pending;
}
