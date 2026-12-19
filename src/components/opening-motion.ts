// The opening's animation (see Opening.tsx), through src/motion.ts like all motion on the site.
// Loaded only on a visit's first page, after the page is on screen.
import { OPENING_CLASS, OPENING_KEY } from "../head-script";
import { type Step, startMotion } from "../motion";

/** Any of these ends the opening at once: the page is already there under it. */
const INPUT = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;

/** Waits for an image to be ready to draw, but never longer than `limit` ms. */
const ready = (img: HTMLImageElement | null, limit: number) =>
  Promise.race([
    img?.decode().catch(() => undefined) ?? Promise.resolve(),
    new Promise((resolve) => setTimeout(resolve, limit)),
  ]);

/** Plays the opening once and takes it away. Returns a function that stops it early. */
export function playOpening(): () => void {
  const root = document.documentElement;
  const screen = document.querySelector<HTMLElement>("[data-opening]");
  const logo = document.querySelector<HTMLElement>("[data-opening-logo]");
  const track = document.querySelector<HTMLElement>("[data-opening-track]");
  const fill = document.querySelector<HTMLElement>("[data-opening-fill]");
  try {
    sessionStorage.setItem(OPENING_KEY, "seen");
  } catch {
    // Storage is off: the opening may play again on the next page load, that's all.
  }

  let ended = false;
  const stops: (() => void)[] = [];
  const end = () => {
    if (ended) return;
    ended = true;
    for (const type of INPUT) window.removeEventListener(type, end, { capture: true });
    root.classList.remove(OPENING_CLASS);
    for (const stop of stops) stop();
  };
  if (!screen || !logo || !track || !fill) {
    end();
    return end;
  }
  for (const type of INPUT) {
    window.addEventListener(type, end, { capture: true, passive: true });
  }

  const stopMotion = startMotion((motion) => {
    const { long, distance, enter, exit, move, spring } = motion.values;
    // The beats, from the tokens: the logo comes in, the bar fills, the screen lifts.
    const inAt = 0;
    const fillAt = long / 2;
    const fillFor = long * 2;
    const liftAt = fillAt + fillFor + long / 3;
    const steps: Step[] = [
      {
        targets: logo,
        from: { translateY: 2 * distance, scale: 0.8, opacity: 0 },
        to: { translateY: 0, scale: 1, opacity: 1 },
        at: inAt,
        duration: long * 2,
        ease: spring,
      },
      {
        targets: track,
        from: { opacity: 0 },
        to: { opacity: 1 },
        at: fillAt / 2,
        duration: long,
        ease: enter,
      },
      {
        targets: fill,
        from: { scaleX: 0 },
        to: { scaleX: 1 },
        at: fillAt,
        duration: fillFor,
        ease: move,
      },
      {
        targets: [logo, track],
        from: { translateY: 0, scale: 1, opacity: 1 },
        to: { translateY: -2 * distance, scale: 0.9, opacity: 0 },
        at: liftAt,
        duration: long,
        ease: exit,
      },
      {
        targets: screen,
        from: { translateY: 0 },
        to: { translateY: -window.innerHeight },
        at: liftAt + long / 2,
        duration: long * 1.5,
        ease: move,
      },
    ];
    let played: ReturnType<typeof motion.play> | undefined;
    let cancelled = false;
    // The logo file for the theme that shows (the other one is display: none).
    const shown = [...logo.querySelectorAll("img")].find((img) => img.getClientRects().length > 0);
    void ready(shown ?? null, long).then(() => {
      if (cancelled || ended) return;
      played = motion.play(steps);
      void played.done.then(end);
    });
    return () => {
      cancelled = true;
      played?.revert();
    };
  });
  stops.push(stopMotion);
  // startMotion runs nothing with reduced motion or in a short window: then there's no opening.
  if (!root.classList.contains("motion")) end();
  return end;
}
