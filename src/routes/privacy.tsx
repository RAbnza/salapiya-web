// Privacy (plan §3, §9 "Privacy"; restyled in stage 7, "topics with icons"): one line on where
// the records are kept, then each topic as a row with its icon, in alternating bands.
// Written from salapiya-app's design docs and, for Backups, from 0.9.0's Backup & Recovery.
import { type ReactNode, useRef } from "react";
import { Icon, type IconName } from "../components/Icon";
import ui from "../components/ui.module.css";
import { ISSUES_URL } from "../components/Footer";
import { release } from "../release";
import { pageMeta } from "../site";
import bands from "./bands.module.css";
import styles from "./reading.module.css";
import { useArrive } from "./use-arrive";

const lede = (version: string) =>
  `Where your records are kept and who can see them. This is how Salapiya ${version} works.`;

export const meta = () => pageMeta("Privacy", lede(release.version), "/privacy");

const TOPICS: { id: string; title: string; icon: IconName; text: ReactNode }[] = [
  {
    id: "device",
    title: "On your device",
    icon: "mobile",
    text: (
      <p>
        Everything you add is saved on your device, in Salapiya's own database. The database is
        encrypted, and its key is kept in your device's secure storage. You don't need an account or
        the internet to use Money, Debts or Life.
      </p>
    ),
  },
  {
    id: "google",
    title: "If you connect Google",
    icon: "sync",
    text: (
      <>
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
      </>
    ),
  },
  {
    id: "backups",
    title: "Backups",
    icon: "backup",
    text: (
      <>
        <p>
          A backup is a file you make yourself, in Settings › Backup & Recovery. It holds your Money
          and Life records and their history, your lists, saved drafts, settings and profile
          picture. It doesn't hold your files' contents, your sign-ins or your notification choices.
        </p>
        <p>
          A backup is encrypted with a recovery secret that only you keep. Without the secret nobody
          can open it, not even me. Keep the backup and the secret in separate places.
        </p>
      </>
    ),
  },
  {
    id: "app-lock",
    title: "App lock",
    icon: "lock",
    text: (
      <p>
        App lock's PIN never leaves your device. Salapiya only keeps a salted hash of it, and the
        PIN is never put in a backup or synced.
      </p>
    ),
  },
  {
    id: "website",
    title: "This website",
    icon: "web",
    text: (
      <>
        <p>
          This website doesn't use cookies, analytics or trackers. If you pick Light or Dark, it
          remembers that in your browser's own storage, and it stays there.
        </p>
        <p>
          The download files are hosted on GitHub. Each visit also asks GitHub once whether there's
          a newer version, so GitHub sees that request like any other visit.
        </p>
      </>
    ),
  },
];

export function Privacy({ version }: { version: string }) {
  const page = useRef<HTMLDivElement>(null);
  useArrive(page);
  return (
    <div ref={page}>
      <section className={bands.top} aria-labelledby="privacy-title">
        <p className={bands.pill}>Privacy</p>
        <h1 id="privacy-title" className={bands.title}>
          <span className={bands.name}>Salapiya</span> keeps your records on your device until you
          connect Google.
        </h1>
        <p className={bands.lede}>{lede(version)}</p>
      </section>

      {TOPICS.map((topic, i) => (
        <section
          key={topic.id}
          id={topic.id}
          className={i % 2 === 0 ? `${styles.topic} ${bands.surface}` : styles.topic}
          aria-labelledby={`${topic.id}-title`}
        >
          <div className={`${bands.wrap} ${styles.topicRow}`} data-arrive>
            <div className={styles.topicHead}>
              <span className={styles.topicIcon}>
                <Icon name={topic.icon} />
              </span>
              <h2 id={`${topic.id}-title`}>{topic.title}</h2>
            </div>
            <div className={styles.topicText}>{topic.text}</div>
          </div>
        </section>
      ))}

      <div className={styles.topic}>
        <div className={bands.wrap} data-arrive>
          <p className={styles.quiet}>Have a question?</p>
          <a className={ui.linkRow} href={ISSUES_URL}>
            Open an issue on GitHub
            <Icon name="chevron" small />
          </a>
        </div>
      </div>
    </div>
  );
}

export default function PrivacyPage() {
  return <Privacy version={release.version} />;
}
