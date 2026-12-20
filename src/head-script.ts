// The one inline script, first in every page's <head>, so nothing flashes before it runs:
// - marks the page as having JavaScript (`js` on <html>), which shows the theme switch;
// - puts back the Light or Dark choice from localStorage (plan §12, decision 6);
// - guesses the platform for the main download button (plan §5);
// - adds `motion` to <html> when Home's scroll story may run (plan §8, "Motion"), so Home is
//   laid out for it from the first paint. src/motion.ts keeps it right after that;
// - with motion, adds `opening` on a visit's first page, so the opening screen (src/components/
//   Opening.tsx) covers the page from the first paint. It marks it seen in sessionStorage right
//   away, so a click that leaves the page before it plays doesn't bring it back on the next one,
//   and any click, key, touch or scroll takes it away at once, even before the page's script runs.
//
// Without JavaScript none of this happens: the theme follows the system and every file shows.
// scripts/csp.mjs allows this script by its hash, so its text must stay a fixed string.

export const THEME_KEY = "salapiya-theme";

export type Platform = "windows" | "android" | "apple" | "other";

/** On <html> while motion may run. Without it (no JavaScript, reduced motion) Home is stacked. */
export const MOTION_CLASS = "motion";

/** On <html> while the opening plays: a visit's first page, with motion. */
export const OPENING_CLASS = "opening";
/** sessionStorage: set as the opening is shown, so it plays once per visit. */
export const OPENING_KEY = "salapiya.opening";

/** Any of these ends the opening at once: the page is already there under it. */
export const OPENING_INPUT = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;

/** Under this height (a short window, or large text) Home stays stacked too. */
export const MOTION_MIN_HEIGHT = 560;

/** The media queries motion depends on: it runs only when `tall` matches and `reduce` doesn't. */
export const MOTION_MEDIA = {
  reduce: "(prefers-reduced-motion: reduce)",
  tall: `(min-height: ${MOTION_MIN_HEIGHT}px)`,
  wide: "(min-width: 1000px)",
} as const;

/**
 * The platform from a user-agent string. iPadOS asks for desktop pages as a Mac, so
 * "Macintosh" counts as Apple too. Android comes first: its user agent also says Linux.
 */
export const PLATFORM_TEST = {
  android: /Android/i,
  apple: /iPhone|iPad|iPod|Macintosh/i,
  windows: /Windows/i,
} as const;

export function detectPlatform(userAgent: string): Platform {
  if (PLATFORM_TEST.android.test(userAgent)) return "android";
  if (PLATFORM_TEST.apple.test(userAgent)) return "apple";
  if (PLATFORM_TEST.windows.test(userAgent)) return "windows";
  return "other";
}

export const HEAD_SCRIPT = [
  "(function(){",
  "var d=document.documentElement;",
  'd.classList.add("js");',
  `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")d.setAttribute("data-theme",t)}catch(e){}`,
  'var u=navigator.userAgent,p="other";',
  `if(${PLATFORM_TEST.android}.test(u))p="android";`,
  `else if(${PLATFORM_TEST.apple}.test(u))p="apple";`,
  `else if(${PLATFORM_TEST.windows}.test(u))p="windows";`,
  'd.setAttribute("data-platform",p);',
  `if(window.matchMedia&&!matchMedia("${MOTION_MEDIA.reduce}").matches&&matchMedia("${MOTION_MEDIA.tall}").matches){d.classList.add("${MOTION_CLASS}");`,
  `try{if(!sessionStorage.getItem("${OPENING_KEY}")){sessionStorage.setItem("${OPENING_KEY}","seen");d.classList.add("${OPENING_CLASS}");`,
  // Any input takes the opening away at once, even before the page's own script has loaded.
  `var o=${JSON.stringify(OPENING_INPUT)},x=function(){d.classList.remove("${OPENING_CLASS}");for(var i=0;i<o.length;i++)window.removeEventListener(o[i],x,true)};`,
  "for(var i=0;i<o.length;i++)window.addEventListener(o[i],x,{capture:true,passive:true})}}catch(e){}}",
  "})()",
].join("");
