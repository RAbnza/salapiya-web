// The footer on every page (plan §9, "Shared parts").
import { Link } from "react-router";
import { NAV } from "./Bar";
import styles from "./Footer.module.css";

export const SOURCE_URL = "https://github.com/RAbnza/salapiya-app";
export const RELEASES_URL = `${SOURCE_URL}/releases`;
export const AUTHOR_URL = "https://github.com/RAbnza";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <nav className={styles.links} aria-label="Footer">
          {NAV.map((item) => (
            <Link key={item.to} to={item.to}>
              {item.label}
            </Link>
          ))}
          <a href={SOURCE_URL}>Source on GitHub</a>
          <a href={RELEASES_URL}>All releases</a>
        </nav>
        <p>Salapiya tracks money that moves elsewhere. It never holds, sends or lends money.</p>
        <p>This website collects nothing: no cookies, no analytics.</p>
        <p>
          Made by <a href={AUTHOR_URL}>RAbnza</a>
        </p>
      </div>
    </footer>
  );
}

/** "Skip to content", the first link on every page. */
export function SkipLink() {
  return (
    <a className={styles.skip} href="#main">
      Skip to content
    </a>
  );
}
