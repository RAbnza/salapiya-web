import { describe, expect, it } from "vitest";
import {
  detectPlatform,
  HEAD_SCRIPT,
  MOTION_MEDIA,
  OPENING_INPUT,
  OPENING_KEY,
  THEME_KEY,
} from "./head-script";

const UA = {
  windows:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  android:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  iphone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  // iPadOS asks for desktop pages as a Mac.
  ipad: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
  linux:
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  chromeos:
    "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

/** Runs the inline script against a stand-in page and returns what it set on <html>. */
function run(
  userAgent: string,
  stored: string | null,
  storageThrows = false,
  media: { reduce?: boolean; tall?: boolean } | null = { reduce: false, tall: true },
  openingSeen = false,
) {
  const attributes = new Map<string, string>();
  const classes = new Set<string>();
  const documentElement = {
    classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) },
    setAttribute: (k: string, v: string) => attributes.set(k, v),
  };
  const localStorage = {
    getItem: (key: string) => {
      if (storageThrows) throw new Error("storage is off");
      return key === THEME_KEY ? stored : null;
    },
  };
  // null: a browser without matchMedia.
  const matchMedia = media
    ? (query: string) => ({
        matches:
          query === MOTION_MEDIA.reduce
            ? !!media.reduce
            : query === MOTION_MEDIA.tall && !!media.tall,
      })
    : undefined;
  const session = new Map<string, string>();
  const listeners = new Map<string, () => void>();
  const win = {
    matchMedia,
    addEventListener: (type: string, fn: () => void) => listeners.set(type, fn),
    removeEventListener: (type: string) => listeners.delete(type),
  };
  const sessionStorage = {
    getItem: (key: string) => {
      if (storageThrows) throw new Error("storage is off");
      return key === OPENING_KEY && openingSeen ? "seen" : null;
    },
    setItem: (key: string, value: string) => session.set(key, value),
  };
  new Function(
    "document",
    "navigator",
    "localStorage",
    "sessionStorage",
    "window",
    "matchMedia",
    HEAD_SCRIPT,
  )({ documentElement }, { userAgent }, localStorage, sessionStorage, win, matchMedia);
  return { attributes, classes, session, listeners };
}

describe("detectPlatform", () => {
  it("names each platform from its user agent", () => {
    expect(detectPlatform(UA.windows)).toBe("windows");
    expect(detectPlatform(UA.android)).toBe("android");
    expect(detectPlatform(UA.iphone)).toBe("apple");
    expect(detectPlatform(UA.ipad)).toBe("apple");
    expect(detectPlatform(UA.linux)).toBe("other");
    expect(detectPlatform(UA.chromeos)).toBe("other");
  });
});

describe("the head script", () => {
  it("marks JavaScript and picks the same platform as detectPlatform", () => {
    for (const ua of Object.values(UA)) {
      const { attributes, classes } = run(ua, null);
      expect(classes.has("js")).toBe(true);
      expect(attributes.get("data-platform")).toBe(detectPlatform(ua));
    }
  });

  it("puts back Light or Dark, and leaves System to the system", () => {
    expect(run(UA.windows, "dark").attributes.get("data-theme")).toBe("dark");
    expect(run(UA.windows, "light").attributes.get("data-theme")).toBe("light");
    expect(run(UA.windows, null).attributes.has("data-theme")).toBe(false);
    expect(run(UA.windows, "purple").attributes.has("data-theme")).toBe(false);
  });

  it("still picks the platform when storage is off", () => {
    const { attributes } = run(UA.android, null, true);
    expect(attributes.get("data-platform")).toBe("android");
    expect(attributes.has("data-theme")).toBe(false);
  });

  it("marks motion only when it may run: motion allowed and a window at least 560 tall", () => {
    expect(run(UA.windows, null).classes.has("motion")).toBe(true);
    expect(run(UA.windows, null, false, { reduce: true, tall: true }).classes.has("motion")).toBe(
      false,
    );
    expect(run(UA.windows, null, false, { reduce: false, tall: false }).classes.has("motion")).toBe(
      false,
    );
    expect(run(UA.windows, null, false, null).classes.has("motion")).toBe(false);
  });

  it("marks the opening on a visit's first page only, and only with motion", () => {
    const first = run(UA.windows, null);
    expect(first.classes.has("opening")).toBe(true);
    // Seen from the moment it shows, so a click away before it plays doesn't bring it back.
    expect(first.session.get(OPENING_KEY)).toBe("seen");
    expect(run(UA.windows, null, false, undefined, true).classes.has("opening")).toBe(false);
    expect(run(UA.windows, null, false, { reduce: true, tall: true }).classes.has("opening")).toBe(
      false,
    );
    expect(
      run(UA.windows, null, false, { reduce: false, tall: false }).classes.has("opening"),
    ).toBe(false);
    // Any input takes it away at once, and then stops listening.
    expect([...first.listeners.keys()]).toEqual([...OPENING_INPUT]);
    first.listeners.get("pointerdown")?.();
    expect(first.classes.has("opening")).toBe(false);
    expect(first.listeners.size).toBe(0);
    // Storage off: no opening, but motion still runs.
    const off = run(UA.windows, null, true);
    expect([off.classes.has("opening"), off.classes.has("motion")]).toEqual([false, true]);
  });

  it("never closes its own <script> tag", () => {
    expect(HEAD_SCRIPT).not.toMatch(/<\/script/i);
  });
});
