// @vitest-environment jsdom
// The motion helper (plan §8, "Motion"): it reads its values from tokens.css, and it runs only
// when motion is allowed and the window is at least 560 tall.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { MOTION_MEDIA } from "./head-script";
import { type Motion, readMotionValues, startMotion, toEase } from "./motion";

// Vitest runs from the project folder; under jsdom import.meta.url isn't a file URL.
const tokens = readFileSync(join(process.cwd(), "src/styles/tokens.css"), "utf8");

/** tokens.css's first :root block, as inline custom properties (jsdom has no cascade for them). */
beforeAll(() => {
  const root = /:root\s*\{([\s\S]*?)\n\}/.exec(tokens)?.[1] ?? "";
  for (const [, name, value] of root
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    document.documentElement.style.setProperty(name as string, (value as string).trim());
  }
});

/** A stand-in for matchMedia, with the queries motion depends on answered as given. */
function media(state: { reduce: boolean; tall: boolean; wide?: boolean }) {
  const answers: Record<string, boolean> = {
    [MOTION_MEDIA.reduce]: state.reduce,
    [MOTION_MEDIA.tall]: state.tall,
    [MOTION_MEDIA.wide]: state.wide ?? false,
  };
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: answers[query] ?? false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.classList.remove("motion");
});

describe("the motion values", () => {
  it("come from tokens.css, in milliseconds and pixels", () => {
    const values = readMotionValues();
    expect(values).toMatchObject({
      long: 360,
      moment: 1200,
      distance: 24,
      stagger: 30,
      staggerMax: 6,
      sync: 0.12,
      storyLength: 6.4,
      sceneScale: 0.9,
    });
  });

  it("turn the CSS easings into the same curves", () => {
    const enter = toEase("cubic-bezier(0.33, 1, 0.68, 1)");
    expect(enter(0)).toBe(0);
    expect(enter(1)).toBe(1);
    // outCubic is well past halfway at the halfway point.
    expect(enter(0.5)).toBeGreaterThan(0.8);
    const spring = toEase("cubic-bezier(0.34, 1.56, 0.64, 1)");
    // The spring overshoots, then settles.
    expect(Math.max(...[0.6, 0.7, 0.8].map(spring))).toBeGreaterThan(1);
  });

  it("refuse an easing that isn't a cubic-bezier()", () => {
    expect(() => toEase("ease-in-out")).toThrow(/cubic-bezier/);
  });

  it("read a time in milliseconds even when the browser gives it in seconds", () => {
    // Chrome hands "360ms" back as "0.36s"; read as a bare number it was a thousand times short.
    const css = getComputedStyle(document.documentElement);
    vi.spyOn(window, "getComputedStyle").mockReturnValueOnce({
      getPropertyValue: (name: string) =>
        ({ "--long": "0.36s", "--moment": "1.2s", "--stagger": "0.03s" })[name] ??
        css.getPropertyValue(name),
    } as unknown as CSSStyleDeclaration);
    expect(readMotionValues()).toMatchObject({ long: 360, moment: 1200, stagger: 30 });
  });

  it("refuse a token that's missing", () => {
    const element = document.createElement("div");
    element.style.setProperty("--long", "");
    document.body.append(element);
    vi.spyOn(window, "getComputedStyle").mockReturnValueOnce({
      getPropertyValue: () => "",
    } as unknown as CSSStyleDeclaration);
    expect(() => readMotionValues(element)).toThrow(/--long is missing/);
  });
});

describe("startMotion", () => {
  it("does nothing with reduced motion, and takes the motion class off", () => {
    media({ reduce: true, tall: true });
    document.documentElement.classList.add("motion");
    const setup = vi.fn(() => undefined);
    const stop = startMotion(setup);
    expect(setup).not.toHaveBeenCalled();
    expect(document.documentElement.classList.contains("motion")).toBe(false);
    stop();
  });

  it("does nothing in a window under 560 tall", () => {
    media({ reduce: false, tall: false });
    const setup = vi.fn(() => undefined);
    startMotion(setup)();
    expect(setup).not.toHaveBeenCalled();
    expect(document.documentElement.classList.contains("motion")).toBe(false);
  });

  it("runs when motion may, and reverts what it set up when stopped", () => {
    media({ reduce: false, tall: true, wide: true });
    const cleanup = vi.fn();
    const setup = vi.fn<(motion: Motion) => () => void>(() => cleanup);
    const stop = startMotion(setup);
    expect(setup).toHaveBeenCalledOnce();
    expect(setup.mock.calls[0]?.[0]).toMatchObject({ wide: true, values: { long: 360 } });
    expect(document.documentElement.classList.contains("motion")).toBe(true);
    stop();
    expect(cleanup).toHaveBeenCalledOnce();
  });
});
