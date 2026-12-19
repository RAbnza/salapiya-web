// Home's scroll story (plan §8 "Motion", §15), on top of the stacked page. What moves:
// - the logo hand-off (phone and tablet): the big logo rises, shrinks and fades as it goes
//   under the bar, and the bar's logo fades in;
// - the pinned tour: one screenshot column stays put while the parts scroll past, and the shot
//   swaps to match the part on the reading line;
// - the sections under it slide in once, and the closing Download card settles on the spring.
// Every animation goes through src/motion.ts. home.module.css lays the page out for it while
// <html> has the `motion` class.
import { type Motion, startMotion, type Step } from "../motion";

/** The hand-off runs from the logo's top sitting 20% of its height below the bar ... */
const HANDOFF_START = 0.2;
/** ... until 70% of it has gone under the bar. */
const HANDOFF_END = 0.7;
/** Between two parts the shot holds for the first third, swaps in the middle, then holds. */
const TOUR_HOLD = 1 / 3;
const TOUR_SWAP = 1 / 3;
/** Timeline units for the hand-off (its length doesn't matter, only the proportions). */
const HANDOFF_LENGTH = 1000;

const all = (root: ParentNode, selector: string) => [
  ...root.querySelectorAll<HTMLElement>(selector),
];

function handoff(motion: Motion, page: HTMLElement) {
  const box = page.querySelector<HTMLElement>("[data-handoff]");
  const bar = document.querySelector<HTMLElement>("[data-handoff-bar]");
  const header = bar?.closest("header");
  if (motion.wide || !box || !bar || !header) return undefined;
  const { rise, handoffScale, distance } = motion.values;
  return motion.scrub(
    box,
    () => ({ container: header.offsetHeight + HANDOFF_START * box.offsetHeight, target: "top" }),
    () => ({ container: header.offsetHeight - HANDOFF_END * box.offsetHeight, target: "top" }),
    HANDOFF_LENGTH,
    [
      {
        targets: all(box, "img"),
        from: { translateY: 0, scale: 1, opacity: 1 },
        to: { translateY: -rise, scale: handoffScale, opacity: 0 },
        at: 0,
        duration: HANDOFF_LENGTH,
      },
      {
        targets: all(bar, "img"),
        from: { translateY: distance / 3, opacity: 0 },
        to: { translateY: 0, opacity: 1 },
        at: HANDOFF_LENGTH / 2,
        duration: HANDOFF_LENGTH / 2,
      },
    ],
  );
}

function tour(motion: Motion, page: HTMLElement) {
  const story = page.querySelector<HTMLElement>("[data-story]");
  // On a wide screen the first view's Windows Overview is the tour's first shot.
  const anchors = all(page, motion.wide ? "[data-tour-anchor]" : '[data-tour-anchor="part"]');
  const layers = all(page, `[data-layers="${motion.wide ? "windows" : "phone"}"] > *`);
  if (!story || anchors.length < 2 || anchors.length !== layers.length) return undefined;
  const { distance, tourScale, move } = motion.values;
  const shown = { translateY: 0, scale: 1, opacity: 1 };
  const above = { translateY: -distance, scale: tourScale, opacity: 0 };
  const below = { translateY: distance, scale: tourScale, opacity: 0 };

  let stop: (() => void) | undefined;
  let frame = 0;
  // Measured from the page, so it's built again when the layout changes size.
  const build = () => {
    frame = 0;
    stop?.();
    stop = undefined;
    const boxes = anchors.map((a) => a.getBoundingClientRect());
    const centres = boxes.map((box) => box.top + window.scrollY + box.height / 2);
    const first = centres[0] ?? 0;
    const span = (centres.at(-1) ?? 0) - first;
    if (span <= 0) return;
    const steps: Step[] = [];
    for (let i = 0; i < layers.length - 1; i++) {
      const gap = (centres[i + 1] ?? 0) - (centres[i] ?? 0);
      const at = (centres[i] ?? 0) - first + TOUR_HOLD * gap;
      const duration = TOUR_SWAP * gap;
      steps.push(
        { targets: layers[i] as HTMLElement, from: shown, to: above, at, duration, ease: move },
        { targets: layers[i + 1] as HTMLElement, from: below, to: shown, at, duration, ease: move },
      );
    }
    const line = motion.wide ? motion.values.lineWide : motion.values.line;
    const half = (boxes[0]?.height ?? 0) / 2;
    stop = motion.scrub(
      anchors[0] as HTMLElement,
      { container: line, target: half },
      { container: line, target: half + span },
      span,
      steps,
    );
  };
  const resized = new ResizeObserver(() => {
    if (!frame) frame = requestAnimationFrame(build);
  });
  resized.observe(story);
  return () => {
    resized.disconnect();
    cancelAnimationFrame(frame);
    stop?.();
  };
}

function arrivals(motion: Motion, page: HTMLElement) {
  const { stagger, staggerMax } = motion.values;
  for (const group of all(page, "[data-arrive-group]")) {
    // Hidden ones (the other platform's section) don't take a place in the stagger.
    const items = all(group, "[data-arrive]").filter((el) => el.getClientRects().length > 0);
    items.forEach((el, i) => {
      motion.arrive(el, Math.min(i, staggerMax - 1) * stagger, el.dataset.arrive === "spring");
    });
  }
}

/** Starts Home's motion inside `page`. Returns a function that reverts all of it. */
export function startHomeMotion(page: HTMLElement): () => void {
  return startMotion((motion) => {
    const stops = [handoff(motion, page), tour(motion, page)];
    arrivals(motion, page);
    return () => {
      for (const stop of stops) stop?.();
    };
  });
}
