// Privacy (plan §3, §9 "Privacy"): where the records are kept and who can see them, in one
// reading column.
// Written from salapiya-app's design docs and, for Backups, from 0.9.0's Backup & Recovery.
import { Icon } from "../components/Icon";
import ui from "../components/ui.module.css";
import { ISSUES_URL } from "../components/Footer";
import { release } from "../release";
import { pageMeta } from "../site";
import styles from "./reading.module.css";

const lede = (version: string) =>
  `Where your records are kept and who can see them. This is how Salapiya ${version} works.`;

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
          Connecting a Google account turns on sync. Your records are then copied to the services
          Salapiya syncs through, Supabase and PowerSync, so your phone and PC match and Groups
          work. They're encrypted in transit and in storage, but not end to end. That means the
          people who run those services, including me, could technically get to them. The app tells
          you this too.
        </p>
        <p>
          People in a group see that group's bills and payments. They never see your own records.
        </p>
        <p>Salapiya never asks for bank passwords, wallet PINs or full card numbers.</p>

        <h2>Backups</h2>
        <p>
          A backup is a file you make yourself, in Settings › Backup & Recovery. It holds your Money
          and Life records and their history, your lists, saved drafts, settings and profile
          picture. It doesn't hold your files' contents, your sign-ins or your notification choices.
        </p>
        <p>
          A backup is encrypted with a recovery secret that only you keep. Without the secret nobody
          can open it, not even me. Keep the backup and the secret in separate places.
        </p>

        <h2>App lock</h2>
        <p>
          App lock's PIN never leaves your device. Salapiya only keeps a salted hash of it, and the
          PIN is never put in a backup or synced.
        </p>

        <h2>This website</h2>
        <p>
          This website doesn't use cookies, analytics or trackers. If you pick Light or Dark, it
          remembers that in your browser's own storage, and it stays there.
        </p>
        <p>
          The download files are hosted on GitHub. Each visit also asks GitHub once whether there's
          a newer version, so GitHub sees that request like any other visit.
        </p>
      </div>
      <p className={styles.older}>Have a question?</p>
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
