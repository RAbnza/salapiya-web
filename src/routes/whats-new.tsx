// What's new (plan §3, §9 "What's new"): every version's notes, newest first, from the notes
// files the release check gathered from salapiya-app. Each version is shown in full; from five
// versions on, only the newest is open and the older ones sit in folds.
import { Fragment } from "react";
import { Icon } from "../components/Icon";
import ui from "../components/ui.module.css";
import { RELEASES_URL } from "../components/Footer";
import { formatDate } from "../format";
import { parseNotes } from "../notes";
import { release, type Release, type ReleaseNotes } from "../release";
import { pageMeta } from "../site";
import styles from "./reading.module.css";

const LEDE =
  "What changed in each version, newest first. It's the same text the app shows you after an update.";

/** From this many versions on, the older ones fold away. */
export const FOLD_FROM = 5;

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
  const fold = history.length >= FOLD_FROM;
  const oldest = history.at(-1)?.version;
  return (
    <div className={styles.page}>
      <h1>What's new</h1>
      <p className={styles.lede}>{LEDE}</p>
      <div className={styles.prose}>
        {history.map((version, i) =>
          fold && i > 0 ? (
            <details
              key={version.version}
              id={versionId(version.version)}
              className={`${ui.fold} ${styles.version}`}
            >
              <summary>
                <h2>{versionHeading(version)}</h2>
                <Icon name="expand" small />
              </summary>
              <Notes text={version.notes} />
            </details>
          ) : (
            <section
              key={version.version}
              id={versionId(version.version)}
              className={styles.version}
              aria-labelledby={`${versionId(version.version)}-title`}
            >
              <h2 id={`${versionId(version.version)}-title`}>{versionHeading(version)}</h2>
              <Notes text={version.notes} />
            </section>
          ),
        )}
      </div>
      {oldest && (
        <p className={styles.older}>Versions before {oldest} have their notes on GitHub.</p>
      )}
      <a className={ui.linkRow} href={RELEASES_URL}>
        Older releases on GitHub
        <Icon name="chevron" small />
      </a>
    </div>
  );
}

export default function WhatsNewPage() {
  return <WhatsNew history={release.history} />;
}
