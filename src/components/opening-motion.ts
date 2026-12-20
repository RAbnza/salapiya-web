// The opening's animation (see Opening.tsx), through src/motion.ts like all motion on the site.
// Loaded only on a visit's first page, after the page is on screen.
// The head script already marked it seen in sessionStorage when it showed it, and Opening.tsx
// ends it on any input.
import { type Step, startMotion } from "../motion";

/** Waits for an image to be ready to draw, but never longer than `limit` ms. */
const ready = (img: HTMLImageElement | null, limit: number) =>
  Promise.race([
    img?.decode().catch(() => undefined) ?? Promise.resolve(),
    new Promise((resolve) => setTimeout(resolve, limit)),
  ]);

/**
 * Plays the opening once and calls `done` when it's over (straight away if it can't play).
 * Returns a function that stops it early.
 */
export function playOpening(done: () => void): () => void {
  const screen = document.querySelector<HTMLElement>("[data-opening]");
  const logo = document.querySelector<HTMLElement>("[data-opening-logo]");
  const track = document.querySelector<HTMLElement>("[data-opening-track]");
  const fill = document.querySelector<HTMLElement>("[data-opening-fill]");
  if (!screen || !logo || !track || !fill) {
    done();
    return () => undefined;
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
      if (cancelled) return;
      played = motion.play(steps);
      void played.done.then(done);
    });
    return () => {
      cancelled = true;
      played?.revert();
    };
  });
  // startMotion runs nothing with reduced motion or in a short window: then there's no opening.
  if (!document.documentElement.classList.contains("motion")) done();
  return stopMotion;
}
