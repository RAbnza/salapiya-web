// After `react-router build`: gives every prerendered page a Content-Security-Policy that
// allows its own inline scripts by hash, never with 'unsafe-inline' (plan §7).
//
// React Router writes a few inline scripts into each page (scroll restoration, the router's
// context, the module imports) and their text changes with every build, so the hashes are
// worked out here, per page, and written into a <meta> tag. vercel.json adds the parts a
// <meta> policy can't carry (frame-ancestors).

import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * GitHub's API is the only other host a page talks to (layer 3 in the browser). The release
 * files can't be read from a page (stage 2's check: GitHub's download hosts send no CORS
 * header), so they're only ever linked, never fetched.
 */
export const CONNECT = ["https://api.github.com"];

const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;
const META = /<meta http-equiv="Content-Security-Policy"[^>]*>/;

export function inlineScriptHashes(html) {
  const hashes = [];
  for (const [, body] of html.matchAll(INLINE_SCRIPT)) {
    if (body.length === 0) continue;
    hashes.push(`'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`);
  }
  return [...new Set(hashes)];
}

export function policyFor(html) {
  return [
    "default-src 'none'",
    ["script-src 'self'", ...inlineScriptHashes(html)].join(" "),
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    ["connect-src 'self'", ...CONNECT].join(" "),
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

/** The page with its policy as the first thing in <head>, replacing any earlier one. */
export function withPolicy(html) {
  const tag = `<meta http-equiv="Content-Security-Policy" content="${policyFor(html.replace(META, ""))}"/>`;
  if (META.test(html)) return html.replace(META, tag);
  if (!/<head>/i.test(html)) throw new Error("A page has no <head>.");
  return html.replace(/<head>/i, (head) => `${head}${tag}`);
}

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(path);
    else if (entry.name.endsWith(".html")) yield path;
  }
}

async function main() {
  const root = resolve(fileURLToPath(import.meta.url), "../../build/client");
  let pages = 0;
  for await (const file of htmlFiles(root)) {
    await writeFile(file, withPolicy(await readFile(file, "utf8")));
    pages++;
  }
  if (pages === 0) throw new Error("No pages found in build/client. Run react-router build first.");
  console.log(`Content-Security-Policy written into ${pages} pages.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
