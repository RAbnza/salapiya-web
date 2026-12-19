// The 404 (plan §3, §9 "404"), for any path that isn't a page. It's prerendered as /404 and
// moved to build/client/404.html (react-router.config.ts), which Vercel and
// scripts/serve-build.mjs serve for a missing page. A link inside the site to a missing page
// lands here too.
import { Link } from "react-router";
import { Icon } from "../components/Icon";
import ui from "../components/ui.module.css";
import styles from "./reading.module.css";

const TITLE = "This page doesn't exist";

export const meta = () => [{ title: TITLE }, { name: "robots", content: "noindex" }];

export default function NotFound() {
  return (
    <div className={`${styles.page} ${styles.lost}`}>
      <h1>{TITLE}</h1>
      <p className={styles.lede}>The link might be old, or there's a typo in it.</p>
      <div className={styles.actions}>
        <Link className={`${ui.btn} ${ui.primary}`} to="/download" viewTransition>
          <Icon name="download" small />
          Download Salapiya
        </Link>
        <Link className={`${ui.btn} ${ui.quiet}`} to="/" viewTransition>
          Go to Home
        </Link>
      </div>
    </div>
  );
}
