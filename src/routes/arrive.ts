// Download, What's new and Privacy (plan §8 "Motion"): each part marked `data-arrive` rises and
// fades in as it scrolls in, tied to the scroll like Home's sections under the story, and is
// whole by the time its top reaches the middle of the screen (near the end of the page, by the
// time the page can't scroll further). What's already on screen stays put, so nothing is hidden
// at first. Nothing holds the page. Every animation goes through src/motion.ts.
import { type Frame, type Motion, startMotion } from "../motion";

/** Timeline units for one part's arrival. */
const U = 1000;
const shown: Frame = { translateY: 0, opacity: 1 };

function arrivals(motion: Motion, page: HTMLElement) {
  const { distance, enter } = motion.values;
  const lowest = document.documentElement.scrollHeight - window.innerHeight;
  const stops = [...page.querySelectorAll<HTMLElement>("[data-arrive]")]
    // On screen (or above it) now: it stays as it is.
    .filter((part) => part.getBoundingClientRect().top >= window.innerHeight)
    .map((part) => {
      const top = part.getBoundingClientRect().top + window.scrollY;
      return motion.scrub(
        part,
        { target: "top", container: "bottom" },
        { target: "top", container: Math.max(window.innerHeight / 2, top - lowest) },
        U,
        [
          {
            targets: part,
            from: { translateY: 2 * distance, opacity: 0 },
            to: shown,
            at: 0,
            duration: U,
            ease: enter,
          },
        ],
      );
    });
  return () => {
    for (const stop of stops) stop();
  };
}

/** Starts the arrivals inside `page`. Returns a function that reverts them. */
export function startArrive(page: HTMLElement): () => void {
  return startMotion((motion) => {
    let stop = arrivals(motion, page);
    // When the page changes size (a font or picture loads, a fold opens), measure again.
    let frame = 0;
    const resized = new ResizeObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        stop();
        stop = arrivals(motion, page);
      });
    });
    resized.observe(page);
    return () => {
      resized.disconnect();
      cancelAnimationFrame(frame);
      stop();
    };
  });
}
