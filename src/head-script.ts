// The one inline script, first in every page's <head>, so nothing flashes before it runs:
// - marks the page as having JavaScript (`js` on <html>), which shows the theme switch;
// - puts back the Light or Dark choice from localStorage (plan §12, decision 6);
// - guesses the platform for the main download button (plan §5).
//
// Without JavaScript none of this happens: the theme follows the system and every file shows.
// scripts/csp.mjs allows this script by its hash, so its text must stay a fixed string.

export const THEME_KEY = "salapiya-theme";

export type Platform = "windows" | "android" | "apple" | "other";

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
  'd.setAttribute("data-platform",p)',
  "})()",
].join("");
