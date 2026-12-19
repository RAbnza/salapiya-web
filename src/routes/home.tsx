// Home (plan §3, §9 "Home", §15). The prerendered page is the stacked layout: each part has its
// own screenshot under it and nothing moves. That's what reduced motion, no JavaScript and
// windows under 560 tall get. Otherwise home-motion.ts adds the scroll story on top (plan §8):
// the logo hand-off, the pinned tour and the sections arriving.
import { type ReactNode, useEffect, useRef } from "react";
import { Link } from "react-router";
import logoDark from "../assets/brand/salapiya_vertical_on_dark.svg?url";
import logoLight from "../assets/brand/salapiya_vertical_on_light.svg?url";
import { GetSalapiya } from "../components/GetSalapiya";
import { Icon, type IconName } from "../components/Icon";
import { Screenshot, type ShotKey } from "../components/Screenshot";
import ui from "../components/ui.module.css";
import { release } from "../release";
import { pageMeta } from "../site";
import styles from "./home.module.css";

export const meta = () =>
  pageMeta(
    "Salapiya: Your money, on your terms.",
    "Salapiya keeps track of your money, your debts, the bills you share and your week, on your device first. For Windows and Android.",
    "/",
  );

const PARTS: {
  title: string;
  text: string;
  icon: IconName;
  accent: string;
  phone: ShotKey;
  windows: ShotKey;
}[] = [
  {
    title: "Money",
    text: "Log what you spend and earn across your bank, wallets and cash, and see your Available money at a glance. Cards and pay-later accounts sit in Credit & Installments.",
    icon: "wallet",
    accent: "violet",
    phone: "android-money",
    windows: "windows-money",
  },
  {
    title: "Debts",
    text: "Add the debts you already have and log each payment you make. See What you owe, and every payment on its date.",
    icon: "receipt",
    accent: "teal",
    phone: "android-debts",
    windows: "windows-debts",
  },
  {
    title: "Groups",
    text: "Split a bill with friends or a household and track who owes whom. Salapiya keeps the record; the money moves elsewhere.",
    icon: "group",
    accent: "plum",
    phone: "android-shared",
    windows: "windows-shared",
  },
  {
    title: "Life",
    text: "Groceries, tasks, meals and your calendar, right beside your money.",
    icon: "spa",
    accent: "ochre",
    phone: "android-life",
    windows: "windows-life",
  },
];

const RECORDS: { title: string; text: string; icon: IconName }[] = [
  {
    title: "On your device first",
    text: "Everything you add is saved on this device. No account or internet needed.",
    icon: "mobile",
  },
  {
    title: "Encrypted",
    text: "Your records are stored encrypted, and App lock adds a PIN, fingerprint or Windows Hello.",
    icon: "lock",
  },
  {
    title: "Works offline",
    text: "Log and look things up with no connection at all.",
    icon: "offline",
  },
  {
    title: "Syncs only if you connect Google",
    text: "Connect Google to keep your phone and PC in step, and to use Groups. Until then, nothing syncs.",
    icon: "sync",
  },
];

export default function Home() {
  const page = useRef<HTMLDivElement>(null);

  // The scroll story loads after the page is on screen, so it never holds up the first view.
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    void import("./home-motion").then(({ startHomeMotion }) => {
      if (!gone && page.current) stop = startHomeMotion(page.current);
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  return (
    <div ref={page}>
      <section className={styles.story} aria-labelledby="hero-title" data-story>
        <div className={styles.hero} data-tour-anchor="hero">
          <div className={styles.heroLogo} data-handoff>
            <img
              className="only-light"
              src={logoLight}
              alt="Salapiya"
              width={168}
              height={141}
              loading="lazy"
            />
            <img
              className="only-dark"
              src={logoDark}
              alt="Salapiya"
              width={168}
              height={141}
              loading="lazy"
            />
          </div>
          <h1 id="hero-title" className={styles.headline}>
            Keep track of your money, debts and groups.
          </h1>
          <p className={styles.lede}>
            Salapiya keeps the record of money that moves elsewhere, with your groceries, tasks and
            calendar beside it. On your device first.
          </p>
          <GetSalapiya release={release} place="hero" />
        </div>

        {/* Wide screens: the Windows Overview beside the first view. */}
        <Screenshot shot="windows-overview" className={styles.heroShot} />

        <div className={styles.tour}>
          <p className={`${ui.eyebrow} ${styles.eyebrow}`}>What it does</p>
          <h2 className={styles.tourTitle}>Four parts, one place</h2>
          {/* The pinned column, only while the scroll story runs (the part's own shot is hidden
              then). On a wide screen it starts with the first view's Windows Overview. */}
          <div className={styles.media}>
            <div className={`${styles.layers} ${styles.phoneLayers}`} data-layers="phone">
              {PARTS.map((part) => (
                <Screenshot key={part.title} shot={part.phone} className={styles.layer} />
              ))}
            </div>
            <div className={`${styles.layers} ${styles.windowsLayers}`} data-layers="windows">
              <Screenshot shot="windows-overview" className={styles.layer} />
              {PARTS.map((part) => (
                <Screenshot key={part.title} shot={part.windows} className={styles.layer} />
              ))}
            </div>
          </div>
          <div className={styles.parts}>
            {PARTS.map((part) => (
              <article
                key={part.title}
                className={styles.part}
                data-accent={part.accent}
                data-tour-anchor="part"
              >
                <div className={styles.partHead}>
                  <span className={styles.partIcon}>
                    <Icon name={part.icon} />
                  </span>
                  <h3>{part.title}</h3>
                </div>
                <p>{part.text}</p>
                <Screenshot shot={part.phone} className={styles.forPhone} />
                <Screenshot shot={part.windows} className={styles.forWindows} />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className={`${styles.section} ${styles.small}`}
        aria-labelledby="windows-title"
        data-arrive-group
      >
        <h2 id="windows-title" data-arrive>
          On Windows too
        </h2>
        <p className={styles.sectionLede} data-arrive>
          The same app on your PC. Connect Google and your phone and PC stay in step.
        </p>
        <div className={styles.gallery}>
          <Arrive>
            <Screenshot shot="windows-overview" />
          </Arrive>
          <Arrive>
            <Screenshot shot="windows-debts" />
          </Arrive>
        </div>
      </section>

      <section
        className={`${styles.section} ${styles.wide}`}
        aria-labelledby="phone-title"
        data-arrive-group
      >
        <h2 id="phone-title" data-arrive>
          On your phone too
        </h2>
        <p className={styles.sectionLede} data-arrive>
          The same app on Android. Connect Google and your phone and PC stay in step.
        </p>
        <div className={styles.phones}>
          <Arrive>
            <Screenshot shot="android-money" />
          </Arrive>
          <Arrive>
            <Screenshot shot="android-debts" />
          </Arrive>
          <Arrive>
            <Screenshot shot="android-life" />
          </Arrive>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="records-title" data-arrive-group>
        <h2 id="records-title" data-arrive>
          How your records are kept
        </h2>
        <p className={styles.sectionLede} data-arrive>
          No account needed to start, and nothing to sign up for.
        </p>
        <div className={styles.records}>
          {RECORDS.map((record) => (
            <div key={record.title} className={`${ui.card} ${styles.record}`} data-arrive>
              <Icon name={record.icon} />
              <div>
                <h3>{record.title}</h3>
                <p>{record.text}</p>
              </div>
            </div>
          ))}
        </div>
        <Link className={ui.linkRow} to="/privacy" data-arrive>
          How Salapiya handles your records
          <Icon name="chevron" small />
        </Link>
      </section>

      <section className={styles.section} aria-labelledby="final-title" data-arrive-group>
        <div className={`${ui.card} ${ui.focal} ${styles.final}`} data-arrive="spring">
          <h2 id="final-title">Download Salapiya</h2>
          <GetSalapiya release={release} place="card" />
          <p className={ui.caption}>Free, with no ads and no account needed.</p>
        </div>
        <figure className={styles.why} data-arrive>
          <blockquote>
            <p>
              I built Salapiya to keep my money, my debts and the bills I share in one place, on my
              own phone and PC.
            </p>
          </blockquote>
          <figcaption>RAbnza, who builds Salapiya</figcaption>
        </figure>
      </section>
    </div>
  );
}

/** A wrapper that slides in with its section (a screenshot keeps its own box). */
function Arrive({ children }: { children: ReactNode }) {
  return <div data-arrive>{children}</div>;
}
