// Home (plan §3, §9 "Home", §15). The prerendered page is the stacked layout: each part with
// its own whole screenshot, nothing moving. That's what reduced motion, no JavaScript and windows
// under 560 tall get. Otherwise home-motion.ts turns it into scenes (plan §8): the first view's
// Windows window grows to fill the screen, then holds still beside the four parts while its
// screen changes from one to the next, as if the app were in use. The sections under it come in
// as they scroll into place.
import { useEffect, useRef } from "react";
import { Link } from "react-router";
import mark from "../assets/brand/salapiya_mark.svg?url";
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
    "Track your money, your debts and the bills you split with friends. Free for Windows and Android, and your records stay on your device.",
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
    text: "Log what you spend and earn from your bank, wallets and cash, and Salapiya shows your Available money. Credit cards and pay-later plans go in Credit & Installments.",
    icon: "wallet",
    accent: "violet",
    phone: "android-money",
    windows: "windows-money",
  },
  {
    title: "Debts",
    text: "Add the debts you already have and log each payment as you make it. What you owe goes down with every payment, and you can see when the next one is due.",
    icon: "receipt",
    accent: "teal",
    phone: "android-debts",
    windows: "windows-debts",
  },
  {
    title: "Groups",
    text: "Split a bill with friends or your household and keep track of who owes whom. Everyone still pays the usual way. Salapiya only keeps the record.",
    icon: "group",
    accent: "plum",
    phone: "android-shared",
    windows: "windows-shared",
  },
  {
    title: "Life",
    text: "Your grocery list, tasks, meal plans and calendar live here too, in the same app as your money.",
    icon: "spa",
    accent: "ochre",
    phone: "android-life",
    windows: "windows-life",
  },
];

const RECORDS: { title: string; text: string; icon: IconName }[] = [
  {
    title: "Saved on your device",
    text: "Everything you add is saved on your phone or PC. You don't need an account.",
    icon: "mobile",
  },
  {
    title: "Encrypted",
    text: "Salapiya stores your records encrypted. Turn on App lock to open it with a PIN, your fingerprint or Windows Hello.",
    icon: "lock",
  },
  {
    title: "Works offline",
    text: "You can log and look things up with no internet.",
    icon: "offline",
  },
  {
    title: "Syncs only if you connect Google",
    text: "Connect Google to sync your phone and PC and to use Groups. Until you do, your records never leave your device.",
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
        <div className={styles.stage}>
          <div className={styles.copy}>
            <div className={styles.intro} data-intro>
              {/* The logo's mark, small, then the name in the sentence, in purple. */}
              <img
                className={styles.mark}
                src={mark}
                alt=""
                width={1486}
                height={1491}
                fetchPriority="high"
              />
              <p className={styles.pill}>Free for Windows and Android</p>
              <h1 id="hero-title" className={styles.headline}>
                <span className={styles.name}>Salapiya</span> keeps track of your money, your debts
                and the bills you split.
              </h1>
              <p className={styles.lede}>
                Your groceries, tasks and calendar are in the same app. Everything stays on your
                device until you connect Google.
              </p>
              <GetSalapiya release={release} place="hero" />
            </div>

            <div className={styles.tour} data-tour>
              <p className={`${ui.eyebrow} ${styles.eyebrow}`}>What it does</p>
              <h2 className={styles.tourTitle}>What I keep track of with it</h2>
              {/* While the scenes run: where the tour is, and how much scrolling is left until the
                  next part (each bar fills as I scroll, and the next part comes when it's full). */}
              <div className={styles.steps} aria-hidden="true">
                {PARTS.map((part) => (
                  <span key={part.title} className={styles.step}>
                    {part.title}
                    <span className={styles.track}>
                      <span className={styles.fill} data-step-fill />
                    </span>
                  </span>
                ))}
              </div>
              <div className={styles.parts}>
                {PARTS.map((part) => (
                  <article
                    key={part.title}
                    className={styles.part}
                    data-accent={part.accent}
                    data-part
                  >
                    <div className={styles.partText}>
                      <div className={styles.partHead}>
                        <span className={styles.partIcon}>
                          <Icon name={part.icon} />
                        </span>
                        <h3>{part.title}</h3>
                      </div>
                      <p>{part.text}</p>
                    </div>
                    <Screenshot shot={part.phone} className={styles.forPhone} />
                    <Screenshot shot={part.windows} className={styles.forWindows} />
                  </article>
                ))}
              </div>
            </div>
          </div>

          {/* Wide screens: the Windows window and the phone beside the first view. While the
              scenes run, the window grows from here and its screen follows the tour. */}
          <div className={styles.heroArt} aria-hidden="true" data-hero-art>
            <div className={styles.window} data-window>
              <Screenshot shot="windows-overview" className={styles.screen} />
              {PARTS.map((part) => (
                <Screenshot key={part.title} shot={part.windows} className={styles.screen} />
              ))}
            </div>
            <Screenshot shot="android-money" className={styles.heroPhone} />
          </div>

          {/* Phones and tablets, while the scenes run: the phone, its screen following the tour. */}
          <div className={styles.device} aria-hidden="true" data-device>
            {PARTS.map((part) => (
              <Screenshot key={part.title} shot={part.phone} className={styles.screen} />
            ))}
          </div>
        </div>
      </section>

      <section
        className={`${styles.band} ${styles.surface} ${styles.small}`}
        aria-labelledby="windows-title"
        data-scene="other"
      >
        <div className={styles.wrap}>
          <h2 id="windows-title" data-scene-head>
            On Windows too
          </h2>
          <p className={styles.sectionLede} data-scene-head>
            It's the same app on your PC. Connect Google and what you log on one shows up on the
            other.
          </p>
          <div className={styles.gallery} data-gallery>
            <Screenshot shot="windows-overview" className={styles.galleryShot} />
            <Screenshot shot="windows-debts" className={styles.galleryShot} />
          </div>
        </div>
      </section>

      <section
        className={`${styles.band} ${styles.surface} ${styles.wide}`}
        aria-labelledby="phone-title"
        data-scene="other"
      >
        <div className={styles.wrap}>
          <h2 id="phone-title" data-scene-head>
            On your phone too
          </h2>
          <p className={styles.sectionLede} data-scene-head>
            It's the same app on Android. Connect Google and what you log on one shows up on the
            other.
          </p>
          <div className={styles.phones} data-gallery>
            <Screenshot shot="android-money" className={styles.galleryShot} />
            <Screenshot shot="android-debts" className={styles.galleryShot} />
            <Screenshot shot="android-life" className={styles.galleryShot} />
          </div>
        </div>
      </section>

      <section className={styles.band} aria-labelledby="records-title" data-scene="records">
        <div className={styles.wrap}>
          <h2 id="records-title" data-scene-head>
            How your records are kept
          </h2>
          <p className={styles.sectionLede} data-scene-head>
            You don't need an account to start.
          </p>
          <div className={styles.records} data-gallery>
            {RECORDS.map((record) => (
              <div key={record.title} className={styles.record}>
                <Icon name={record.icon} />
                <h3>{record.title}</h3>
                <p>{record.text}</p>
              </div>
            ))}
          </div>
          <Link className={ui.linkRow} to="/privacy" data-scene-head viewTransition>
            How Salapiya handles your records
            <Icon name="chevron" small />
          </Link>
        </div>
      </section>

      {/* The closing scene: the download beside the app itself, both platforms rising out of the
          card's edge. */}
      <section className={styles.band} aria-labelledby="final-title" data-scene="closing">
        <div className={styles.wrap}>
          <div className={styles.final}>
            <div className={styles.finalMain}>
              <p className={`${ui.eyebrow} ${styles.finalEyebrow}`} data-scene-head>
                For Windows and Android
              </p>
              <h2 id="final-title" data-scene-head>
                Download Salapiya
              </h2>
              <p className={styles.finalLede} data-scene-head>
                It's free, with no ads and no account to make.
              </p>
              <div className={styles.finalGet} data-scene-head>
                <GetSalapiya release={release} place="card" />
              </div>
              <figure className={styles.why} data-scene-head>
                <blockquote>
                  <p>
                    I built Salapiya to keep my money, my debts and the bills I share in one place,
                    on my own phone and PC.
                  </p>
                </blockquote>
                <figcaption>RAbnza, who made Salapiya</figcaption>
              </figure>
            </div>
            <div className={styles.finalArt} aria-hidden="true" data-gallery>
              <Screenshot shot="windows-money" className={styles.finalWindow} />
              <Screenshot shot="android-life" className={styles.finalPhone} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
