// What's new (plan §3, §9 "What's new"; restyled in stage 7 as a timeline): every version's
// notes, newest first, from the notes files the release check gathered from salapiya-app. A line
// runs down the versions with a dot and a date for each. The newest is open, marked Latest; the
// older ones sit in folds, their text still in the page.
import { Fragment, useRef } from "react";
import { Icon } from "../components/Icon";
import ui from "../components/ui.module.css";
import { RELEASES_URL } from "../components/Footer";
import { formatDate } from "../format";
import { parseNotes } from "../notes";
import { release, type Release, type ReleaseNotes } from "../release";
import { pageMeta } from "../site";
import bands from "./bands.module.css";
import styles from "./reading.module.css";
import { useArrive } from "./use-arrive";

const LEDE =
  "What changed in each version, newest first. It's the same text the app shows you after an update.";

/** From this many versions on, the older ones fold away: as soon as there's more than one. */
export const FOLD_FROM = 2;

export const meta = () => pageMeta("What's new", LEDE, "/whats-new");

/** "0.9.0 · 15 Dec 2026" */
export function versionHeading(version: ReleaseNotes) {
  const date = formatDate(version.published);
  return date ? `${version.version} · ${date}` : version.version;
}

/** An id to link a version: "v0-9-0". */
const versionId = (version: string) => `v${version.replace(/\W+/g, "-")}`;

function Notes({ text }: { text: string }) {
  return parseNotes(text).map((block, i) => (
    <Fragment key={i}>
      {block.kind === "heading" && <h3>{block.text}</h3>}
      {block.kind === "paragraph" && <p>{block.text}</p>}
      {block.kind === "list" && (
        <ul>
          {block.items.map((item, j) => (
            <li key={j}>{item}</li>
          ))}
        </ul>
      )}
    </Fragment>
  ));
}

export function WhatsNew({ history }: { history: Release["history"] }) {
  const page = useRef<HTMLDivElement>(null);
  useArrive(page);
  const fold = history.length >= FOLD_FROM;
  const oldest = history.at(-1)?.version;
  return (
    <div ref={page}>
      <section className={`${bands.top} ${bands.narrow}`} aria-labelledby="whats-new-title">
        <p className={bands.pill}>Release notes</p>
        <h1 id="whats-new-title" className={bands.title}>
          What's new
        </h1>
        <p className={bands.lede}>{LEDE}</p>
      </section>

      <div className={`${bands.band} ${bands.surface}`}>
        <div className={`${bands.wrap} ${bands.narrow}`}>
          <ol className={styles.timeline}>
            {history.map((version, i) => (
              <li
                key={version.version}
                className={i === 0 ? `${styles.entry} ${styles.latest}` : styles.entry}
                data-arrive
              >
                {fold && i > 0 ? (
                  <details id={versionId(version.version)} className={`${ui.fold} ${styles.older}`}>
                    <summary>
                      <h2>{versionHeading(version)}</h2>
                      <Icon name="expand" small />
                    </summary>
                    <div className={styles.prose}>
                      <Notes text={version.notes} />
                    </div>
                  </details>
                ) : (
                  <section
                    id={versionId(version.version)}
                    className={styles.open}
                    aria-labelledby={`${versionId(version.version)}-title`}
                  >
                    <div className={styles.entryHead}>
                      <h2 id={`${versionId(version.version)}-title`}>{versionHeading(version)}</h2>
                      {i === 0 && <span className={bands.pill}>Latest</span>}
                    </div>
                    <div className={styles.prose}>
                      <Notes text={version.notes} />
                    </div>
                  </section>
                )}
              </li>
            ))}
          </ol>
          <div className={styles.after} data-arrive>
            {oldest && (
              <p className={styles.quiet}>Versions before {oldest} have their notes on GitHub.</p>
            )}
            <a className={ui.linkRow} href={RELEASES_URL}>
              Older releases on GitHub
              <Icon name="chevron" small />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WhatsNewPage() {
  return <WhatsNew history={release.history} />;
}
