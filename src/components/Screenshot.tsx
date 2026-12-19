// A screenshot from salapiya-app, light or dark by the page's theme (plan §8, §15): plain,
// with the card corner and a hairline, AVIF with WebP as the fallback. Both themes' images are
// in the page; CSS hides one, and loading="lazy" keeps the hidden one from downloading.
import content from "../content/screenshots.json";
import sizes from "../generated/shots.json";
import styles from "./Screenshot.module.css";

// Written by scripts/fetch-screenshots.mjs; Vite gives each a hashed URL.
const FILES = import.meta.glob<string>("../generated/shots/*.{avif,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});

export type ShotKey = keyof typeof content;

function source(name: string) {
  const avif = FILES[`../generated/shots/${name}.avif`];
  const webp = FILES[`../generated/shots/${name}.webp`];
  const size = (sizes as Record<string, { width: number; height: number } | undefined>)[name];
  if (!avif || !webp || !size) {
    throw new Error(`No converted screenshot ${name}. Run node scripts/fetch-screenshots.mjs.`);
  }
  return { avif, webp, ...size };
}

export function Screenshot({ shot, className }: { shot: ShotKey; className?: string }) {
  const [platform, screen] = shot.split(/-(.+)/);
  const { alt } = content[shot];
  return (
    <div className={className ? `${styles.shot} ${className}` : styles.shot}>
      {(["light", "dark"] as const).map((theme) => {
        const file = source(`${platform}-${theme}-${screen}`);
        return (
          <picture key={theme} className={`only-${theme}`}>
            <source type="image/avif" srcSet={file.avif} />
            <img
              src={file.webp}
              alt={alt}
              width={file.width}
              height={file.height}
              loading="lazy"
              decoding="async"
            />
          </picture>
        );
      })}
    </div>
  );
}
