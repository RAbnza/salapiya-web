// Privacy (plan §3, §9 "Privacy"): a plain description, not legal text, in one reading column.
// Written from salapiya-app's design docs and, for Backups, from 0.9.0's Backup & Recovery.
import { Icon } from "../components/Icon";
import ui from "../components/ui.module.css";
import { SOURCE_URL } from "../components/Footer";
import { release } from "../release";
import { pageMeta } from "../site";
import styles from "./reading.module.css";

export const ISSUES_URL = `${SOURCE_URL}/issues`;

const lede = (version: string) =>
  `A plain description of what happens to your records, not legal text. I wrote it from Salapiya's own design docs, so it matches the app at ${version}.`;

export const meta = () => pageMeta("Privacy", lede(release.version), "/privacy");

export function Privacy({ version }: { version: string }) {
  return (
    <div className={styles.page}>
      <h1>Privacy</h1>
      <p className={styles.lede}>{lede(version)}</p>
      <div className={styles.prose}>
        <h2>On your device</h2>
        <p>
          Everything you add is saved on your device, in Salapiya's own database. The database is
          encrypted, and its key is kept in your device's secure storage. You don't need an account
          or the internet to use Money, Debts or Life.
        </p>

        <h2>If you connect Google</h2>
        <p>
          Connecting a Google account turns on sync. Your records are then uploaded to Salapiya's
          sync services, Supabase with PowerSync, so your phone and PC stay in step and Groups work.
          They're encrypted on the way and where they're stored, but not end to end: the people who
          run those services, me included, could technically reach them. The app says so too.
        </p>
        <p>People in a group see that group's bills and payments, never your private records.</p>
        <p>Salapiya never asks for bank passwords, wallet PINs or full card numbers.</p>

        <h2>Backups</h2>
        <p>
          A backup is a file you make yourself, in Settings › Backup & Recovery. It holds your Money
          and Life records and their history, your lists, saved drafts, settings and profile
          picture. It doesn't hold your files' contents, your sign-ins or your notification choices.
        </p>
        <p>
          A backup is encrypted with a recovery secret that only you keep. Without the secret nobody
          can open it, me included, so keep the backup and the secret in separate places.
        </p>

        <h2>App lock</h2>
        <p>
          App lock's PIN never leaves your device. Salapiya keeps only a salted hash of it, never
          the PIN itself, and the PIN is never in a backup or synced.
        </p>

        <h2>This website</h2>
        <p>
          The website collects nothing: no cookies, no analytics, no trackers. It remembers your
          Light or Dark choice in your browser's own storage, and that never leaves your browser.
        </p>
        <p>
          The downloads come from GitHub, where the releases live, and each visit asks GitHub's
          public API once whether there's a newer version. GitHub sees those requests as it sees any
          visit.
        </p>
      </div>
      <p className={styles.older}>Questions?</p>
      <a className={ui.linkRow} href={ISSUES_URL}>
        Open an issue on GitHub
        <Icon name="chevron" small />
      </a>
    </div>
  );
}

export default function PrivacyPage() {
  return <Privacy version={release.version} />;
}
