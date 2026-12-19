// Home's download block, in the first view and again in the closing card (plan §5, §9).
// Every option is in the prerendered page and links its file straight from the checked
// release. The head script marks the platform; base.css then shows only that option.
// Without JavaScript, or on Linux and ChromeOS, both buttons show and neither is the main one.
import { Link } from "react-router";
import { picks } from "../downloads";
import { formatSize } from "../format";
import type { Release } from "../release";
import styles from "./GetSalapiya.module.css";
import { Icon } from "./Icon";
import { NewerNotice } from "./NewerNotice";
import ui from "./ui.module.css";

export function GetSalapiya({ release, place }: { release: Release; place: "hero" | "card" }) {
  const { android, androidSmall, windows } = picks(release);
  const hero = place === "hero";
  return (
    <div className={`${styles.get} ${hero ? styles.hero : styles.card}`}>
      {android && (
        <div className={styles.option} data-pick="android">
          <a className={`${ui.btn} ${ui.primary}`} href={android.url}>
            <Icon name="download" small />
            Download for Android
          </a>
          <p className={`${ui.caption} ${ui.tabular}`}>
            Version {release.version} · {formatSize(android.size)}
          </p>
          {hero && androidSmall && (
            <a className={ui.linkRow} href={androidSmall.url}>
              Smaller file for newer phones · {formatSize(androidSmall.size)}
              <Icon name="chevron" small />
            </a>
          )}
        </div>
      )}
      {windows && (
        <div className={styles.option} data-pick="windows">
          <a className={`${ui.btn} ${ui.primary}`} href={windows.url}>
            <Icon name="download" small />
            Download for Windows
          </a>
          <p className={`${ui.caption} ${ui.tabular}`}>
            Version {release.version} · {formatSize(windows.size)} · Windows 11, 64-bit
          </p>
        </div>
      )}
      <div className={styles.option} data-pick="apple">
        {hero ? (
          <div className={ui.notice} role="note">
            <Icon name="info" />
            <p>
              There's no iPhone or Mac version yet, but I plan to make one. For now, Salapiya runs
              on Windows and Android.
            </p>
          </div>
        ) : (
          <p className={ui.caption}>
            There's no iPhone or Mac version yet, but I plan to make one.
          </p>
        )}
      </div>
      <NewerNotice builtTag={release.tag} />
      <div className={styles.more}>
        <Link className={ui.linkRow} to="/download" viewTransition>
          Other downloads
          <Icon name="chevron" small />
        </Link>
        {hero && (
          <Link className={ui.linkRow} to="/whats-new" viewTransition>
            New in {release.version}
            <Icon name="chevron" small />
          </Link>
        )}
      </div>
    </div>
  );
}
