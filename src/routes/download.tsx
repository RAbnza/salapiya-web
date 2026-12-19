// Download (plan §3, §9 "Download", §15): a card for this device, every file as a row with its
// SHA-256 in a fold, then install help. Every link comes from the checked release, and every
// file is linked in the prerendered page. The head script marks the platform; base.css then
// shows only that platform's card. Without JavaScript there's one card per platform.
import { Icon } from "../components/Icon";
import ui from "../components/ui.module.css";
import { downloadLabel, fileText, picks, sortedFiles } from "../downloads";
import { formatDate, formatSize } from "../format";
import { RELEASES_URL } from "../components/Footer";
import { release } from "../release";
import { pageMeta } from "../site";
import styles from "./download.module.css";

export const meta = () =>
  pageMeta(
    "Download Salapiya",
    `Download Salapiya ${release.version} for Windows or Android, with install help and each file's SHA-256.`,
    "/download",
  );

export default function Download() {
  const { android, androidSmall, windows } = picks(release);
  const published = formatDate(release.published);
  return (
    <div className={styles.page}>
      <h1>Download Salapiya</h1>
      <div className={styles.meta}>
        <p className={ui.tabular}>
          Version {release.version}
          {published && ` · Published ${published}`}
        </p>
        <span className={`${ui.status} ${ui.success}`}>
          <Icon name="check" small />
          Signature checked
        </span>
      </div>
      <details className={`${ui.fold} ${styles.metaFold}`}>
        <summary>
          What this means
          <Icon name="expand" small />
        </summary>
        <p className={styles.prose}>
          This page lists only the files named in the release's signed manifest, checked with the
          same key Salapiya's own updater uses. If a check fails, the page keeps the last release
          that passed.
        </p>
      </details>

      <div className={styles.devices}>
        {android && (
          <section
            id="android"
            className={`${ui.card} ${ui.focal} ${styles.device}`}
            data-pick="android"
            aria-labelledby="android-title"
          >
            <p className={`${ui.eyebrow} ${styles.deviceEyebrow}`}>For Android</p>
            <h2 id="android-title">Android 7.0 or later</h2>
            <a className={`${ui.btn} ${ui.primary}`} href={android.url}>
              <Icon name="download" small />
              Download for Android
            </a>
            <p className={`${ui.caption} ${ui.tabular}`}>
              <strong>Universal APK</strong> · {formatSize(android.size)} · works on every phone.
              Not sure? Take this one.
            </p>
            {androidSmall && (
              <a className={ui.linkRow} href={androidSmall.url}>
                Smaller, for most recent phones: arm64 APK · {formatSize(androidSmall.size)}
                <Icon name="chevron" small />
              </a>
            )}
          </section>
        )}
        {windows && (
          <section
            id="windows"
            className={`${ui.card} ${ui.focal} ${styles.device}`}
            data-pick="windows"
            aria-labelledby="windows-title"
          >
            <p className={`${ui.eyebrow} ${styles.deviceEyebrow}`}>For Windows</p>
            <h2 id="windows-title">Windows 11, 64-bit (x64)</h2>
            <a className={`${ui.btn} ${ui.primary}`} href={windows.url}>
              <Icon name="download" small />
              Download for Windows
            </a>
            <p className={`${ui.caption} ${ui.tabular}`}>
              <strong>Setup</strong> · {formatSize(windows.size)}
            </p>
          </section>
        )}
        <section
          className={`${ui.card} ${ui.focal} ${styles.device}`}
          data-pick="apple"
          aria-labelledby="apple-title"
        >
          <p className={`${ui.eyebrow} ${styles.deviceEyebrow}`}>For iPhone and Mac</p>
          <h2 id="apple-title">Not yet</h2>
          <p className={ui.caption}>
            Salapiya isn't on iPhone or Mac yet. It's planned. Below are the files for Windows and
            Android, if you'd like it on another device.
          </p>
        </section>
      </div>

      <h2>Other downloads</h2>
      <ul className={`${ui.card} ${styles.rows}`}>
        {sortedFiles(release.files).map((file) => {
          const text = fileText(file);
          // The file already on this device's card isn't listed twice.
          const onCard =
            file.name === windows?.name
              ? "windows"
              : file.name === android?.name
                ? "android"
                : undefined;
          return (
            <li
              key={file.name}
              id={file.abi === "arm64-v8a" ? "android-arm64" : undefined}
              className={styles.row}
              data-pick-hide={onCard}
            >
              <div className={styles.rowMain}>
                <div className={styles.rowText}>
                  <p className={styles.rowTitle}>{text.title}</p>
                  <p className={`${ui.caption} ${ui.tabular}`}>
                    {text.detail} · {formatSize(file.size)}
                  </p>
                </div>
                <a
                  className={`${ui.btn} ${ui.quiet} ${styles.rowButton}`}
                  href={file.url}
                  aria-label={downloadLabel(file)}
                >
                  <Icon name="download" small />
                  Download
                </a>
              </div>
              <details className={ui.fold}>
                <summary>
                  SHA-256 fingerprint
                  <Icon name="expand" small />
                </summary>
                <p className={styles.hash}>{file.sha256}</p>
              </details>
            </li>
          );
        })}
      </ul>
      <div className={`${ui.notice} ${styles.appleNote}`} role="note" data-pick-hide="apple">
        <Icon name="info" />
        <p>iPhone and Mac: Salapiya isn't there yet. It's planned.</p>
      </div>

      <h2>Installing</h2>
      <div className={styles.folds}>
        <details className={ui.fold}>
          <summary>
            On Windows
            <Icon name="expand" small />
          </summary>
          <ol className={styles.steps}>
            <li>Open the setup file you downloaded.</li>
            <li>
              Windows may say it protected your PC, with the publisher as Unknown publisher. Choose{" "}
              <strong>More info</strong>, then <strong>Run anyway</strong>.
            </li>
            <li>Follow the setup.</li>
          </ol>
          <p className={styles.prose}>
            Windows warns because the setup isn't code-signed yet; signing needs a paid certificate.
            The SHA-256 fingerprint above shows it's the file I published.
          </p>
        </details>
        <details className={ui.fold}>
          <summary>
            On Android
            <Icon name="expand" small />
          </summary>
          <ol className={styles.steps}>
            <li>Your browser may ask whether to keep the APK. Keep it.</li>
            <li>Open the APK from your downloads.</li>
            <li>
              The first time, Android asks to allow installs from this source. Allow it once, then
              go back.
            </li>
            <li>
              Play Protect may offer to scan the app. Let it scan, or choose{" "}
              <strong>Install without scanning</strong>.
            </li>
          </ol>
          <p className={styles.prose}>
            Salapiya isn't on the Play Store yet, so Android checks with you first.
          </p>
        </details>
      </div>

      <h2>Updating</h2>
      <p className={styles.prose}>
        From 0.8.0 on, Salapiya checks for a new version once a day and offers it inside the app. It
        only offers an update whose signature checks out.
      </p>

      <h2>Checking a file by hand</h2>
      <p className={styles.prose}>
        Each file's SHA-256 fingerprint is listed above and in SHA256SUMS.txt on the release. On
        Windows, in PowerShell:
      </p>
      <code className={styles.code}>
        Get-FileHash -Algorithm SHA256 .\{windows?.name ?? "‹file›"}
      </code>
      <p className={styles.prose}>The result should match the fingerprint above.</p>

      <a className={ui.linkRow} href={RELEASES_URL}>
        All releases on GitHub
        <Icon name="chevron" small />
      </a>
    </div>
  );
}
