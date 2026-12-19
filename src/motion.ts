// The one motion helper (plan §8, "Motion"). Every anime.js call on the site goes through here.
// - Nothing runs with reduced motion, without JavaScript, or in a window under 560 tall: then
//   <html> loses the `motion` class and the page is the plain stacked layout.
// - Only position, scale and opacity move. Nothing loops, and nothing moves after it settles.
// - Durations, easings, distances and the scroll smoothing come from tokens.css.
// anime.js's scope reverts everything it made and starts again whenever one of the media
// queries changes (reduced motion turned on, the window resized past 560 tall or 1000 wide).
import {
  createScope,
  createTimeline,
  cubicBezier,
  type EasingFunction,
  onScroll,
  type ScrollThresholdParam,
  utils,
} from "animejs";
import { MOTION_CLASS, MOTION_MEDIA } from "./head-script";

/** What may move (plan §8): position, scale and opacity, nothing else. */
export interface Frame {
  translateX?: number;
  translateY?: number;
  scale?: number;
  /** Scale across only, for a bar filling from its left edge. */
  scaleX?: number;
  opacity?: number;
}

type Targets = HTMLElement | readonly HTMLElement[];

/** One change inside a scroll-linked timeline: `at` and `duration` in the timeline's units. */
export interface Step {
  targets: Targets;
  from: Frame;
  to: Frame;
  at: number;
  duration: number;
  ease?: EasingFunction;
}

export type Threshold = ScrollThresholdParam | (() => ScrollThresholdParam);

/** The motion values from tokens.css, in milliseconds and pixels. */
export interface MotionValues {
  long: number;
  moment: number;
  distance: number;
  stagger: number;
  staggerMax: number;
  sync: number;
  storyLength: number;
  sceneScale: number;
  enter: EasingFunction;
  exit: EasingFunction;
  move: EasingFunction;
  spring: EasingFunction;
}

/** Reads the motion values from tokens.css. A missing one is a mistake, so it throws. */
export function readMotionValues(element: Element = document.documentElement): MotionValues {
  const css = getComputedStyle(element);
  const raw = (name: string) => {
    const value = css.getPropertyValue(name).trim();
    if (!value) throw new Error(`${name} is missing from tokens.css`);
    return value;
  };
  const num = (name: string) => {
    const value = Number.parseFloat(raw(name));
    if (Number.isNaN(value)) throw new Error(`${name} in tokens.css isn't a number`);
    return value;
  };
  return {
    long: num("--long"),
    moment: num("--moment"),
    distance: num("--distance"),
    stagger: num("--stagger"),
    staggerMax: num("--stagger-max"),
    sync: num("--scroll-sync"),
    storyLength: num("--story-length"),
    sceneScale: num("--scene-scale"),
    enter: toEase(raw("--ease-enter")),
    exit: toEase(raw("--ease-exit")),
    move: toEase(raw("--ease-move")),
    spring: toEase(raw("--ease-spring")),
  };
}

/** A CSS `cubic-bezier(…)` token as the same curve for anime.js. */
export function toEase(css: string): EasingFunction {
  const points = /^cubic-bezier\(([^)]*)\)$/.exec(css)?.[1]?.split(",").map(Number);
  if (points?.length !== 4 || points.some(Number.isNaN)) {
    throw new Error(`Not a cubic-bezier() easing: ${css}`);
  }
  const [x1, y1, x2, y2] = points as [number, number, number, number];
  return cubicBezier(x1, y1, x2, y2);
}

const linear: EasingFunction = (t) => t;

function tween(from: Frame, to: Frame) {
  const params: Record<string, [number, number]> = {};
  for (const key of ["translateX", "translateY", "scale", "scaleX", "opacity"] as const) {
    const a = from[key];
    const b = to[key];
    if (a !== undefined && b !== undefined) params[key] = [a, b];
  }
  return params;
}

/** What a page's motion gets to work with. */
export interface Motion {
  values: MotionValues;
  /** True at 1000 px and wider. */
  wide: boolean;
  /**
   * A timeline tied to the scroll between `enter` and `leave` (thresholds on `target`), trailing
   * the scroll a little (--scroll-sync) and then settling. Scrolling back reverses it; the page
   * itself always scrolls natively. `length` is the timeline's end, in the steps' units.
   * Returns a function that reverts it.
   */
  scrub(
    target: HTMLElement,
    enter: Threshold,
    leave: Threshold,
    length: number,
    steps: Step[],
  ): () => void;
  /** Puts elements in a frame at once, before a timeline takes them. Returns its undo. */
  set(targets: Targets, frame: Frame): () => void;
}

function motionFor(wide: boolean): Motion {
  const values = readMotionValues();
  return {
    values,
    wide,
    scrub(target, enter, leave, length, steps) {
      // anime.js only puts an element in its starting frame once the playhead reaches its step,
      // so until then it would show as it's laid out and jump back when its turn came. Each
      // element starts in the `from` of its first step instead.
      const first = new Map<HTMLElement, Step>();
      for (const step of steps) {
        const targets = Array.isArray(step.targets) ? step.targets : [step.targets];
        for (const el of targets as HTMLElement[]) {
          const seen = first.get(el);
          if (!seen || step.at < seen.at) first.set(el, step);
        }
      }
      const starts = [...first].map(([el, step]) => utils.set(el, { ...step.from }));
      const observer = onScroll({ target, enter, leave, sync: values.sync });
      const timeline = createTimeline({ autoplay: observer, defaults: { ease: linear } });
      for (const step of steps) {
        timeline.add(
          step.targets as HTMLElement[],
          { ...tween(step.from, step.to), duration: step.duration, ease: step.ease ?? linear },
          step.at,
        );
      }
      // The timeline spans the whole scroll range, so its progress is the scroll's.
      timeline.add({ duration: 1 }, Math.max(length - 1, 0));
      return () => {
        timeline.revert();
        observer.revert();
        for (const start of starts.reverse()) start.revert();
      };
    },
    set(targets, frame) {
      const set = utils.set(targets as HTMLElement[], { ...frame });
      return () => set.revert();
    },
  };
}

/**
 * Runs `setup` whenever motion may run, and again after a media query changes. Keeps the
 * `motion` class on <html> in step. Returns a function that reverts everything.
 */
export function startMotion(setup: (motion: Motion) => (() => void) | undefined): () => void {
  const root = document.documentElement;
  const scope = createScope({ mediaQueries: { ...MOTION_MEDIA } });
  scope.add((self) => {
    const matches = self?.matches ?? {};
    const allowed = !matches.reduce && !!matches.tall;
    root.classList.toggle(MOTION_CLASS, allowed);
    if (!allowed) return;
    return setup(motionFor(!!matches.wide));
  });
  return () => scope.revert();
}
