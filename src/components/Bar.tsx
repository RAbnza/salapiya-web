// The bar on every page (plan §9, "Shared parts"; §15, Navigation): the logo, Download,
// What's new and Privacy, then the theme switch. On a phone the links fold behind "Menu",
// a <details>, so it opens without JavaScript; the theme switch stays in view.
import { useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router";
import logoDark from "../assets/brand/salapiya_horizontal_on_dark.svg?url";
import logoLight from "../assets/brand/salapiya_horizontal_on_light.svg?url";
import styles from "./Bar.module.css";
import { Icon } from "./Icon";
import { ThemeSwitch } from "./ThemeSwitch";

export const NAV = [
  { to: "/download", label: "Download" },
  { to: "/whats-new", label: "What's new" },
  { to: "/privacy", label: "Privacy" },
] as const;

function NavLinks({ className }: { className?: string }) {
  return (
    <nav className={className} aria-label="Main">
      {NAV.map((item) => (
        <NavLink key={item.to} to={item.to} className={styles.link}>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export function Bar() {
  const menu = useRef<HTMLDetailsElement>(null);
  const { pathname } = useLocation();

  // Going to another page closes the menu.
  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [pathname]);

  return (
    <header className={styles.bar}>
      <div className={styles.inner}>
        {/* On Home, the logo hand-off (plan §8) fades this logo in as the big one goes under. */}
        <Link to="/" className={styles.logo} data-handoff-bar={pathname === "/" || undefined}>
          {/* The logo files are used as they are: never redrawn or recoloured (plan §8). */}
          <img
            className="only-light"
            src={logoLight}
            alt="Salapiya, home"
            width={112}
            height={36}
            loading="lazy"
          />
          <img
            className="only-dark"
            src={logoDark}
            alt="Salapiya, home"
            width={112}
            height={36}
            loading="lazy"
          />
        </Link>
        <NavLinks className={styles.wide} />
        <ThemeSwitch />
        <details
          ref={menu}
          className={styles.menu}
          onKeyDown={(event) => {
            if (event.key === "Escape" && menu.current?.open) {
              menu.current.open = false;
              menu.current.querySelector("summary")?.focus();
            }
          }}
        >
          <summary className={styles.summary}>
            <Icon name="menu" />
            <span className="visually-hidden">Menu</span>
          </summary>
          <NavLinks className={styles.panel} />
        </details>
      </div>
    </header>
  );
}
