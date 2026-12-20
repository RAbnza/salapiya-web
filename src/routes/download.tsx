// Download (plan §3, §9 "Download", §15; restyled in stage 7, "my device leads"): a first view
// like Home's with the download for this device beside the app, then every file grouped by
// platform with its SHA-256 in a fold, then install help. Every link comes from the checked
// release, and every file is linked in the prerendered page. The head script marks the platform;
// base.css then shows only that platform's download in the first view and leaves its file out of
// the list below. Without JavaScript both platforms lead and every file is listed.
import { useRef } from "react";
import { Icon, type IconName } from "../components/Icon";
import { NewerNotice } from "../components/NewerNotice";
import { Screenshot } from "../components/Screenshot";
import ui from "../components/ui.module.css";
import { downloadLabel, fileText, picks, sortedFiles } from "../downloads";
import { formatDate, formatSize } from "../format";
import { RELEASES_URL } from "../components/Footer";
import { release, type Platform, type ReleaseFile } from "../release";
import { pageMeta } from "../site";
import bands from "./bands.module.css";
import styles from "./download.module.css";
import { useArrive } from "./use-arrive";

export const meta = () =>
  pageMeta(
    "Download Salapiya",
    `Download Salapiya ${release.version} for Windows or Android, and see how to install it.`,
    "/download",
  );

const PLATFORMS: { platform: Platform; name: string; needs: string; icon: IconName }[] = [
  { platform: "windows", name: "Windows", needs: "Windows 11, 64-bit (x64)", icon: "windows" },
  { platform: "android", name: "Android", needs: "Android 7.0 or later", icon: "android" },
];

function FileRow({ file, onCard }: { file: ReleaseFile; onCard: Platform | undefined }) {
  const text = fileText(file);
  return (
    <li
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
}

export default function Download() {
  const page = useRef<HTMLDivElement>(null);
  useArrive(page);
  const { android, androidSmall, windows } = picks(release);
  const published = formatDate(release.published);
  const files = sortedFiles(release.files);
  // The file already in the first view for this device isn't listed twice.
  const onCard = (file: ReleaseFile): Platform | undefined =>
    file.name === windows?.name ? "windows" : file.name === android?.name ? "android" : undefined;

  return (
    <div ref={page}>
      <section className={bands.top} aria-labelledby="download-title">
        <div className={styles.first}>
          <div className={styles.lead}>
            <p className={bands.pill}>
              Version {release.version}
              {published && ` · ${published}`}
            </p>
            <h1 id="download-title" className={bands.title}>
              Download <span className={bands.name}>Salapiya</span>
            </h1>
            <p className={bands.lede}>It's free, with no ads and no account to make.</p>

            <div className={styles.devices}>
              {windows && (
                <section
                  id="windows"
                  className={styles.device}
                  data-pick="windows"
                  aria-labelledby="windows-title"
                >
                  <p className={`${ui.eyebrow} ${styles.deviceEyebrow}`}>
                    <Icon name="windows" small />
                    For Windows
                  </p>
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
              {android && (
                <section
                  id="android"
                  className={styles.device}
                  data-pick="android"
                  aria-labelledby="android-title"
                >
                  <p className={`${ui.eyebrow} ${styles.deviceEyebrow}`}>
                    <Icon name="android" small />
                    For Android
                  </p>
                  <h2 id="android-title">Android 7.0 or later</h2>
                  <a className={`${ui.btn} ${ui.primary}`} href={android.url}>
                    <Icon name="download" small />
                    Download for Android
                  </a>
                  <p className={`${ui.caption} ${ui.tabular}`}>
                    <strong>Universal APK</strong> · {formatSize(android.size)}. It works on every
                    phone, so pick this one if you're not sure.
                  </p>
                  {androidSmall && (
                    <a className={ui.linkRow} href={androidSmall.url}>
                      Smaller arm64 APK for newer phones · {formatSize(androidSmall.size)}
                      <Icon name="chevron" small />
                    </a>
                  )}
                </section>
              )}
              <section className={styles.device} data-pick="apple" aria-labelledby="apple-title">
                <p className={`${ui.eyebrow} ${styles.deviceEyebrow}`}>For iPhone and Mac</p>
                <h2 id="apple-title">Not yet</h2>
                <p className={ui.caption}>
                  There's no iPhone or Mac version yet, but I plan to make one. If you also have a
                  Windows PC or an Android phone, the files for those are below.
                </p>
              </section>
            </div>

            <NewerNotice builtTag={release.tag} className={styles.newer} />

            <div className={styles.check}>
              <span className={`${ui.status} ${ui.success}`}>
                <Icon name="check" small />
                Signature checked
              </span>
              <details className={ui.fold}>
                <summary>
                  What this means
                  <Icon name="expand" small />
                </summary>
                <p className={styles.prose}>
                  Every release comes with a signed list of its files. This page checks that list
                  with the same key the app's updater uses, and only links files that are on it. If
                  a new release ever fails the check, the page stays on the last one that passed.
                </p>
              </details>
            </div>
          </div>

          {/* Wide screens: the app beside the download, the Windows window and the phone. */}
          <div className={styles.art} aria-hidden="true">
            <Screenshot shot="windows-overview" className={styles.window} />
            <Screenshot shot="android-money" className={styles.phone} />
          </div>
        </div>
      </section>

      <section className={`${bands.band} ${bands.surface}`} aria-labelledby="files-title">
        <div className={bands.wrap}>
          <h2 id="files-title" className={bands.heading} data-arrive>
            Other downloads
          </h2>
          <p className={bands.sectionLede} data-arrive>
            Every file in {release.version}, each with its SHA-256 fingerprint so you can check it.
          </p>
          <div className={styles.platforms}>
            {PLATFORMS.map(({ platform, name, needs, icon }) => {
              const own = files.filter((file) => file.platform === platform);
              if (own.length === 0) return null;
              // When this device's file is the platform's only one, the whole card is left out.
              const allOnCard = own.every((file) => onCard(file) === platform);
              return (
                <section
                  key={platform}
                  className={`${ui.card} ${styles.platform}`}
                  aria-labelledby={`${platform}-files`}
                  data-pick-hide={allOnCard ? platform : undefined}
                  data-arrive
                >
                  <div className={styles.platformHead}>
                    <span className={styles.platformIcon}>
                      <Icon name={icon} />
                    </span>
                    <div>
                      <h3 id={`${platform}-files`}>{name}</h3>
                      <p className={ui.caption}>{needs}</p>
                    </div>
                  </div>
                  <ul className={styles.rows}>
                    {own.map((file) => (
                      <FileRow key={file.name} file={file} onCard={onCard(file)} />
                    ))}
                  </ul>
                </section>
              );
            })}
            <div
              className={`${ui.notice} ${styles.appleNote}`}
              role="note"
              data-pick-hide="apple"
              data-arrive
            >
              <Icon name="info" />
              <p>There's no iPhone or Mac version yet, but I plan to make one.</p>
            </div>
          </div>
        </div>
      </section>

      <section className={bands.band} aria-labelledby="install-title">
        <div className={bands.wrap}>
          <h2 id="install-title" className={bands.heading} data-arrive>
            Installing
          </h2>
          <p className={bands.sectionLede} data-arrive>
            Salapiya isn't in a store yet, so Windows and Android check with you first.
          </p>
          <div className={styles.install}>
            <div className={styles.folds} data-arrive>
              <details className={ui.fold}>
                <summary>
                  <span className={styles.foldLabel}>
                    <Icon name="windows" />
                    On Windows
                  </span>
                  <Icon name="expand" small />
                </summary>
                <ol className={styles.steps}>
                  <li>Open the setup file you downloaded.</li>
                  <li>
                    Windows may say it protected your PC and list the publisher as unknown. Choose{" "}
                    <strong>More info</strong>, then <strong>Run anyway</strong>.
                  </li>
                  <li>Follow the setup.</li>
                </ol>
                <p className={styles.prose}>
                  Windows warns you because I haven't code-signed the setup yet, which needs a paid
                  certificate. To be sure the file is the one I published, compare its SHA-256
                  fingerprint with the one above.
                </p>
              </details>
              <details className={ui.fold}>
                <summary>
                  <span className={styles.foldLabel}>
                    <Icon name="android" />
                    On Android
                  </span>
                  <Icon name="expand" small />
                </summary>
                <ol className={styles.steps}>
                  <li>Your browser may ask whether to keep the APK. Keep it.</li>
                  <li>Open the APK from your downloads.</li>
                  <li>
                    The first time, Android asks to allow installs from this source. Allow it once,
                    then go back.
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

            <div className={styles.notes}>
              <div className={styles.note} data-arrive>
                <Icon name="update" />
                <h3>Updating</h3>
                <p>
                  Since 0.8.0, Salapiya checks for a new version once a day and offers it inside the
                  app. It only offers an update if its signature checks out.
                </p>
              </div>
              <div className={styles.note} data-arrive>
                <Icon name="verified" />
                <h3>Checking a file by hand</h3>
                <p>
                  Each file's SHA-256 fingerprint is listed above and in SHA256SUMS.txt on the
                  release. On Windows, in PowerShell:
                </p>
                <code className={styles.code}>
                  Get-FileHash -Algorithm SHA256 .\{windows?.name ?? "‹file›"}
                </code>
                <p>The result should match the fingerprint above.</p>
              </div>
            </div>
          </div>

          <a className={ui.linkRow} href={RELEASES_URL} data-arrive>
            All releases on GitHub
            <Icon name="chevron" small />
          </a>
        </div>
      </section>
    </div>
  );
}
