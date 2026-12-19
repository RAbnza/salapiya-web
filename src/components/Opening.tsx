// The opening (plan §8, "Motion"): on a visit's first page, the Salapiya logo rises in, a bar
// under it fills, then the screen lifts away to show the page. About a second and a half, once
// per visit: not on a reload, not when changing pages or clicking the logo.
// - The head script adds `opening` to <html> before the first paint, only with motion allowed
//   (JavaScript on, no reduced motion, a window at least 560 tall) and only if this visit hasn't
//   seen it. Otherwise this screen never shows.
// - The page is under it the whole time and takes clicks straight away: any click, key, touch or
//   scroll ends the opening at once, so it never delays anything.
// - If the script never runs, base.css takes the screen away after --opening-failsafe.
import { useEffect } from "react";
import logoDark from "../assets/brand/salapiya_vertical_on_dark.svg?url";
import logoLight from "../assets/brand/salapiya_vertical_on_light.svg?url";
import { OPENING_CLASS } from "../head-script";
import styles from "./Opening.module.css";

export function Opening() {
  useEffect(() => {
    if (!document.documentElement.classList.contains(OPENING_CLASS)) return;
    let stop: (() => void) | undefined;
    let gone = false;
    void import("./opening-motion").then(({ playOpening }) => {
      if (!gone) stop = playOpening();
    });
    return () => {
      gone = true;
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
