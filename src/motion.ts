// The one motion helper (plan §8, "Motion"). Every anime.js call on the site goes through here.
// - Nothing runs with reduced motion, without JavaScript, or in a window under 560 tall: then
//   <html> loses the `motion` class and the page is the plain stacked layout.
// - Only position, scale and opacity move. Nothing loops, and nothing moves after it settles.
// - Durations, easings, distances and the scroll smoothing come from tokens.css.
// anime.js's scope reverts everything it made and starts again whenever one of the media
// queries changes (reduced motion turned on, the window resized past 560 tall or 1000 wide).
import {
  animate,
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
  translateY?: number;
  scale?: number;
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
  rise: number;
  handoffScale: number;
  tourScale: number;
  line: string;
  lineWide: string;
  enter: EasingFunction;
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
    rise: num("--handoff-rise"),
    handoffScale: num("--handoff-scale"),
    tourScale: num("--tour-scale"),
    line: raw("--tour-line"),
    lineWide: raw("--tour-line-wide"),
    enter: toEase(raw("--ease-enter")),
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
  for (const key of ["translateY", "scale", "opacity"] as const) {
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
  /**
   * Slides an element up by --distance as it scrolls into view, once. With `spring`, it settles
   * on the spring easing over --moment. Never hides an element that's already on screen.
   */
  arrive(element: HTMLElement, delay: number, spring?: boolean): void;
}

function motionFor(wide: boolean): Motion {
  const values = readMotionValues();
  return {
    values,
    wide,
    scrub(target, enter, leave, length, steps) {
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
      };
    },
    arrive(element, delay, spring = false) {
      if (element.getBoundingClientRect().top < window.innerHeight) return;
      utils.set(element, { opacity: 0, translateY: values.distance });
      animate(element, {
        opacity: { to: 1, duration: values.long, ease: values.enter },
        translateY: spring
          ? { to: 0, duration: values.moment, ease: values.spring }
          : { to: 0, duration: values.long, ease: values.enter },
        delay,
        // Plays when its top passes 90% of the window's height; never pauses or plays again.
        autoplay: onScroll({ target: element, enter: "90% top", sync: "play", repeat: false }),
      });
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
