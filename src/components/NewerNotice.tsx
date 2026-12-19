// The notice for a release newer than this page (plan §4 layer 3, §9), by the download button
// on Home and Download. Nothing in the prerendered page: it appears only once the browser has
// asked GitHub and the answer is newer. The links around it stay as they were built.
import { useEffect, useState } from "react";
import { latestOnce, type Newer } from "../latest";
import { Icon } from "./Icon";
import styles from "./NewerNotice.module.css";
import ui from "./ui.module.css";

export function NewerNotice({ builtTag, className }: { builtTag: string; className?: string }) {
  const [newer, setNewer] = useState<Newer | null>(null);
  useEffect(() => {
    let gone = false;
    void latestOnce(builtTag).then((found) => {
      if (!gone) setNewer(found);
    });
    return () => {
      gone = true;
    };
  }, [builtTag]);

  // role="status" is in the page from the start, so a screen reader hears the notice arrive.
  return (
    <div role="status" className={`${styles.slot} ${className ?? ""}`}>
      {newer && (
        <div className={ui.notice}>
          <Icon name="info" />
          <div className={styles.text}>
            <p>
              Salapiya {newer.version} is out. This page will show it in a few minutes. Until then,
              you can get it on GitHub.
            </p>
            <a className={ui.linkRow} href={newer.url}>
              Get {newer.version} on GitHub
              <Icon name="chevron" small />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
