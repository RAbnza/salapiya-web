// The opening (plan §8, "Motion"): on a visit's first page, the Salapiya logo rises in, a bar
// under it fills, then the screen lifts away to show the page. About a second and a half, once
// per visit: not on a reload, not when changing pages or clicking the logo.
// - The head script adds `opening` to <html> before the first paint, only with motion allowed
//   (JavaScript on, no reduced motion, a window at least 560 tall) and only if this visit hasn't
//   seen it. Otherwise this screen never shows.
// - The page is under it the whole time and takes clicks straight away: any click, key, touch or
//   scroll ends the opening at once, from the first paint (the head script listens), so it never
//   delays anything.
// - If the script never runs, base.css takes the screen away after --opening-failsafe.
import { useEffect } from "react";
import logoDark from "../assets/brand/salapiya_vertical_on_dark.svg?url";
import logoLight from "../assets/brand/salapiya_vertical_on_light.svg?url";
import { OPENING_CLASS, OPENING_INPUT as INPUT } from "../head-script";
import styles from "./Opening.module.css";

export function Opening() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains(OPENING_CLASS)) return;
    let stop: (() => void) | undefined;
    let over = false;
    const quiet = () => {
      for (const type of INPUT) window.removeEventListener(type, end, { capture: true });
    };
    // The head script already takes the screen away on input; this also stops the animation.
    function end() {
      if (over) return;
      over = true;
      quiet();
      root.classList.remove(OPENING_CLASS);
      stop?.();
    }
    for (const type of INPUT) window.addEventListener(type, end, { capture: true, passive: true });
    void import("./opening-motion").then(({ playOpening }) => {
      if (over) return;
      const stopPlaying = playOpening(end);
      // It may have ended straight away (no motion allowed): then stop it now.
      if (over) stopPlaying();
      else stop = stopPlaying;
    });
    return () => {
      over = true;
      quiet();
      stop?.();
    };
  }, []);

  return (
    <div className={styles.screen} aria-hidden="true" data-opening>
      <div className={styles.logo} data-opening-logo>
        {/* loading="lazy" keeps the hidden theme's file (and both, when there's no opening) from downloading. */}
        <img
          className="only-light"
          src={logoLight}
          alt=""
          width={168}
          height={141}
          loading="lazy"
        />
        <img className="only-dark" src={logoDark} alt="" width={168} height={141} loading="lazy" />
      </div>
      <span className={styles.track} data-opening-track>
        <span className={styles.fill} data-opening-fill />
      </span>
    </div>
  );
}
