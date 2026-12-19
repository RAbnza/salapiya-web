// Makes the favicons and the social preview once, from the logo files copied from salapiya-app
// (plan §8). The output is committed in public/; run this again only if the logo changes:
//   node scripts/make-icons.mjs
//
// The logo is only scaled, never redrawn or recoloured. sharp is a build-only dependency.

import { mkdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const brand = resolve(root, "src/assets/brand");
const out = resolve(root, "public");

/** The page background, read from tokens.css so the preview matches the site. */
async function canvasColour() {
  const css = await readFile(resolve(root, "src/styles/tokens.css"), "utf8");
  const m = /--canvas:\s*(#[0-9A-Fa-f]{6})/.exec(css);
  if (!m) throw new Error("No --canvas colour in tokens.css.");
  return m[1];
}

const clear = { r: 0, g: 0, b: 0, alpha: 0 };

async function main() {
  await mkdir(out, { recursive: true });
  const mark = resolve(brand, "salapiya_mark.png");
  const icons = [
    ["favicon-16.png", 16],
    ["favicon-32.png", 32],
    ["apple-touch-icon.png", 180],
    ["icon-512.png", 512],
  ];
  for (const [name, size] of icons) {
    await sharp(mark)
      .resize(size, size, { fit: "contain", background: clear })
      .png({ compressionLevel: 9 })
      .toFile(resolve(out, name));
  }

  // 1200 × 630: the horizontal logo (it carries the tagline) centred on the canvas colour.
  const logo = await sharp(resolve(brand, "salapiya_horizontal_on_light.svg"), { density: 144 })
    .resize({ width: 760 })
    .png()
    .toBuffer();
  await sharp({
    create: { width: 1200, height: 630, channels: 4, background: await canvasColour() },
  })
    .composite([{ input: logo, gravity: "center" }])
    .png({ compressionLevel: 9 })
    .toFile(resolve(out, "social-preview.png"));

  console.log(`Wrote ${icons.length} icons and social-preview.png to public/.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
