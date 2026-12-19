// System, Light or Dark (plan §12, decision 6), kept in localStorage like the app's own setting.
// The head script puts the choice back before the page paints; this button changes it.
// Hidden without JavaScript, when the page follows the system.
import { useSyncExternalStore } from "react";
import { THEME_KEY } from "../head-script";
import { Icon } from "./Icon";
import styles from "./ThemeSwitch.module.css";

export type Theme = "system" | "light" | "dark";

const ORDER: Theme[] = ["system", "light", "dark"];
const LABEL: Record<Theme, string> = { system: "System", light: "Light", dark: "Dark" };

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

function applyTheme(theme: Theme) {
  if (theme === "system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", theme);
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  // Another tab changed it: follow along.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_KEY && event.key !== null) return;
    applyTheme(readTheme());
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage is off: the choice lasts until the page closes.
  }
  applyTheme(theme);
  for (const listener of listeners) listener();
}

export function ThemeSwitch() {
  // The prerendered page always says System; the browser's own choice follows on hydration.
  const theme = useSyncExternalStore(subscribe, readTheme, () => "system" as const);
  const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length] ?? "system";
  return (
    <button
      type="button"
      className={`${styles.switch} needs-js`}
      aria-label={`Theme: ${LABEL[theme]}. Change theme`}
      onClick={() => setTheme(next)}
    >
      {/* What the page follows now: the device (a laptop), Light (a sun) or Dark (a moon). */}
      <Icon name={theme} />
      <span>{LABEL[theme]}</span>
    </button>
  );
}
