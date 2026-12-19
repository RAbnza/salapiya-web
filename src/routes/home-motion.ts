// Home's scenes (plan §8 "Motion", §15), on top of the stacked page. The page scrolls natively
// and freely (no snap); each scene is an anime.js timeline tied to the scroll, gliding a little
// after it (--scroll-sync).
// - The story holds one stage still under the bar. Wide: the first view's Windows window grows
//   to fill the screen, then moves aside for the four parts, its screen changing to each one as
//   if the app were in use. Phones and tablets: the phone rises under the words and does the same.
//   A bar under each part's name fills as I scroll through it, so I can see how far the next is.
// - The sections under it come together as they scroll in, whole when they reach the bar.
// Screenshots are laid out at the largest size they reach and only ever scaled down, so they
// stay sharp. Every animation goes through src/motion.ts; home.module.css lays the page out for
// it while <html> has the `motion` class.
import { type Frame, type Motion, startMotion, type Step } from "../motion";

/** Timeline units per stage of scroll. */
const U = 1000;

/**
 * The story's beats, in stages of scroll from its top. Every change gets most of a stage, so
 * nothing rushes by; the story holds for --story-length less one stage (5.4 today).
 */
const BEAT = {
  /** The first view starts to leave. */
  leave: 0.1,
  /** Wide: the window grows until here ... */
  grown: 1,
  /** ... holds, then moves aside for the tour, over most of a stage. */
  aside: 1.25,
  asideFor: 0.6,
  /** Debts' change starts here; Groups' and Life's each one stage later. */
  nextPart: 2.3,
  /** How long a part's change takes. */
  swap: 0.6,
};
const all = (root: ParentNode, selector: string) => [
  ...root.querySelectorAll<HTMLElement>(selector),
];
const shown: Frame = { translateX: 0, translateY: 0, scale: 1, opacity: 1 };
/** For the step bars, which fill as evenly as the scroll. */
const linear = (t: number) => t;

/** Rebuilds `build` whenever `observed` changes size (the layout it measured has changed). */
function measured(observed: HTMLElement, build: () => (() => void) | undefined) {
  let stop = build();
  let frame = 0;
  const resized = new ResizeObserver(() => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      stop?.();
      stop = build();
    });
  });
  resized.observe(observed);
  return () => {
    resized.disconnect();
    cancelAnimationFrame(frame);
    stop?.();
  };
}

function story(motion: Motion, page: HTMLElement) {
  const story = page.querySelector<HTMLElement>("[data-story]");
  const stage = story?.firstElementChild;
  const intro = page.querySelector<HTMLElement>("[data-intro]");
  const tour = page.querySelector<HTMLElement>("[data-tour]");
  const header = document.querySelector("header");
  const parts = all(page, "[data-part]");
  const fills = all(page, "[data-step-fill]");
  if (!story || !(stage instanceof HTMLElement) || !intro || !tour || !header) {
    return undefined;
  }
  const { wide } = motion;
  const { distance, enter, exit, move, storyLength } = motion.values;

  const build = () => {
    const steps: Step[] = [];
    const undo: (() => void)[] = [];
    const add = (
      targets: HTMLElement | HTMLElement[] | undefined,
      from: Frame,
      to: Frame,
      at: number,
      duration: number,
      ease = move,
    ) => {
      if (targets && (!Array.isArray(targets) || targets.length > 0)) {
        steps.push({ targets, from, to, at: at * U, duration: duration * U, ease });
      }
    };
    const box = stage.getBoundingClientRect();

    const end = storyLength - 1;

    // The first view leaves up and out of the stage.
    const introBox = intro.getBoundingClientRect();
    add(
      intro,
      shown,
      { translateY: box.top - introBox.bottom, opacity: 0 },
      wide ? BEAT.leave : BEAT.leave / 2,
      wide ? 0.6 : 0.4,
      exit,
    );

    let screens: HTMLElement[];
    let tourAt: number;
    if (wide) {
      const art = page.querySelector<HTMLElement>("[data-hero-art]");
      const win = page.querySelector<HTMLElement>("[data-window]");
      if (!art || !win) return undefined;
      const phone = all(art, ":scope > :not([data-window])");
      screens = all(win, ":scope > *");
      // The window, laid out at the size it grows to and scaled down to the first view's box.
      const hero = win.getBoundingClientRect();
      win.setAttribute("data-grown", "");
      undo.push(() => win.removeAttribute("data-grown"));
      const full = win.getBoundingClientRect();
      const artBox = art.getBoundingClientRect();
      const centre = { x: hero.left + hero.width / 2, y: hero.top + hero.height / 2 };
      const start: Frame = { translateX: 0, translateY: 0, scale: hero.width / full.width };
      const grown: Frame = {
        translateX: box.left + box.width / 2 - centre.x,
        translateY: box.top + box.height / 2 - centre.y,
        scale: 1,
      };
      // Aside: its left edge where the first view's box starts; what's past the window's edge is cut.
      const aside: Frame = { ...grown, translateX: artBox.left + full.width / 2 - centre.x };
      undo.push(motion.set(win, start));
      add(win, start, grown, 0, BEAT.grown);
      add(win, grown, aside, BEAT.aside, BEAT.asideFor);
      add(
        phone,
        shown,
        { translateX: -4 * distance, translateY: 4 * distance, opacity: 0 },
        BEAT.leave,
        0.5,
        exit,
      );
      // The Overview turns into Money as the window moves aside.
      add(screens[1], { opacity: 0 }, { opacity: 1 }, BEAT.aside + 0.2, 0.4);
      tourAt = BEAT.aside + 0.25;
      screens = screens.slice(1);
    } else {
      const device = page.querySelector<HTMLElement>("[data-device]");
      if (!device) return undefined;
      screens = all(device, ":scope > *");
      // The phone rises under the words.
      add(
        device,
        { translateY: box.height / 2, opacity: 0 },
        { translateY: 0, opacity: 1 },
        0.25,
        0.6,
        enter,
      );
      tourAt = 0.6;
    }
    add(
      tour,
      { translateY: distance, opacity: 0 },
      { translateY: 0, opacity: 1 },
      tourAt,
      0.4,
      enter,
    );
    add(
      parts[0],
      { translateY: distance, opacity: 0 },
      { translateY: 0, opacity: 1 },
      tourAt + 0.1,
      0.4,
      enter,
    );

    // Each part's bar fills while I scroll through it; when it's full, the next part comes.
    const starts = [tourAt + 0.1, ...parts.slice(1).map((_, i) => BEAT.nextPart + i), end];
    fills.forEach((fill, i) => {
      const from = starts[i] ?? end;
      add(fill, { scaleX: 0 }, { scaleX: 1 }, from, (starts[i + 1] ?? end) - from, linear);
    });

    // Money → Debts → Groups → Life: the words swap and the screen changes under the still
    // window, as if the app were in use.
    for (let i = 1; i < parts.length; i++) {
      const at = BEAT.nextPart + (i - 1);
      const { swap } = BEAT;
      add(parts[i - 1], shown, { translateY: -distance, opacity: 0 }, at, swap * 0.45, exit);
      add(
        parts[i],
        { translateY: distance, opacity: 0 },
        shown,
        at + swap * 0.45,
        swap * 0.55,
        enter,
      );
      add(screens[i], { opacity: 0 }, { opacity: 1 }, at + swap * 0.2, swap * 0.5);
    }

    const stop = motion.scrub(
      story,
      { target: "top", container: header.offsetHeight },
      { target: "bottom", container: "bottom" },
      end * U,
      steps,
    );
    return () => {
      stop();
      for (const fn of undo.reverse()) fn();
    };
  };

  return measured(story, build);
}

/** A section that comes together while it scrolls in, from the bottom edge up to the bar. */
function scene(motion: Motion, section: HTMLElement) {
  const header = document.querySelector("header");
  const gallery = section.querySelector<HTMLElement>("[data-gallery]");
  if (!header || !gallery || section.getClientRects().length === 0) return undefined;
  const { distance, sceneScale, enter, move } = motion.values;
  const waiting: Frame = { translateX: 0, translateY: 4 * distance, scale: sceneScale, opacity: 0 };

  return measured(section, () => {
    const steps: Step[] = [];
    all(section, "[data-scene-head]").forEach((head, i) => {
      steps.push({
        targets: head,
        from: { translateY: 2 * distance, opacity: 0 },
        to: shown,
        at: i * 50,
        duration: 350,
        ease: enter,
      });
    });
    const items = all(gallery, ":scope > *").filter((el) => el.getClientRects().length > 0);
    // Phones side by side fan out from the middle one; anything else rises in turn.
    const fan = items.length === 3 && section.dataset.scene === "other";
    const middle = gallery.getBoundingClientRect();
    items.forEach((item, i) => {
      const box = item.getBoundingClientRect();
      const fromMiddle =
        fan && i !== 1 ? middle.left + middle.width / 2 - (box.left + box.width / 2) : 0;
      steps.push({
        targets: item,
        from: { ...waiting, translateX: fromMiddle },
        to: shown,
        at: fan ? (i === 1 ? 200 : 300) : 200 + i * 80,
        duration: fan ? 550 : 450,
        ease: move,
      });
    });
    return motion.scrub(
      section,
      { target: "top", container: "bottom" },
      { target: "top", container: header.offsetHeight },
      U,
      steps,
    );
  });
}

/** Starts Home's motion inside `page`. Returns a function that reverts all of it. */
export function startHomeMotion(page: HTMLElement): () => void {
  return startMotion((motion) => {
    const stops = [story(motion, page), ...all(page, "[data-scene]").map((s) => scene(motion, s))];
    return () => {
      for (const stop of stops) stop?.();
    };
  });
}
