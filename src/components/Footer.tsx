// The footer on every page (plan §9, "Shared parts"): the logo and what Salapiya never does on
// the left, the site's pages and the source in two columns, and who made it underneath.
import { Link } from "react-router";
import logoDark from "../assets/brand/salapiya_horizontal_on_dark.svg?url";
import logoLight from "../assets/brand/salapiya_horizontal_on_light.svg?url";
import { NAV } from "./Bar";
import styles from "./Footer.module.css";
import ui from "./ui.module.css";

export const SOURCE_URL = "https://github.com/RAbnza/salapiya-app";
export const RELEASES_URL = `${SOURCE_URL}/releases`;
export const ISSUES_URL = `${SOURCE_URL}/issues`;
export const AUTHOR_URL = "https://github.com/RAbnza";

const SOURCE = [
  { href: SOURCE_URL, label: "Source code" },
  { href: RELEASES_URL, label: "All releases" },
  { href: ISSUES_URL, label: "Report a problem" },
];

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div className={styles.about}>
            <Link className={styles.logo} to="/" viewTransition>
              <img
                className="only-light"
                src={logoLight}
                alt="Salapiya, home"
                width={1441}
                height={463}
                loading="lazy"
              />
              <img
                className="only-dark"
                src={logoDark}
                alt="Salapiya, home"
                width={1441}
                height={463}
                loading="lazy"
              />
            </Link>
            <p>Salapiya only keeps track. It never holds, sends or lends money.</p>
          </div>
          <nav className={styles.columns} aria-label="Footer">
            <div>
              <p id="footer-site" className={`${ui.eyebrow} ${styles.title}`}>
                Site
              </p>
              <ul aria-labelledby="footer-site">
                {NAV.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} viewTransition>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p id="footer-source" className={`${ui.eyebrow} ${styles.title}`}>
                On GitHub
              </p>
              <ul aria-labelledby="footer-source">
                {SOURCE.map((item) => (
                  <li key={item.href}>
                    <a href={item.href}>{item.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>
        <div className={styles.bottom}>
          <p>
            Made by <a href={AUTHOR_URL}>RAbnza</a>
          </p>
          <p>This site has no cookies and no analytics.</p>
        </div>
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
