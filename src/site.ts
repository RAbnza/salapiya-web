// The site's address and each page's <head> tags.
import type { MetaDescriptor } from "react-router";

/** Where the site lives (plan §7). Social previews need an absolute image link. */
export const SITE_URL = "https://salapiya.vercel.app";

/** Title, description and the social preview (plan §8) for one page. */
export function pageMeta(title: string, description: string, path: string): MetaDescriptor[] {
  return [
    { title },
    { name: "description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "Salapiya" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: `${SITE_URL}${path}` },
    { property: "og:image", content: `${SITE_URL}/social-preview.png` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: "The Salapiya logo: Your money, on your terms." },
    { name: "twitter:card", content: "summary_large_image" },
    { tagName: "link", rel: "canonical", href: `${SITE_URL}${path}` },
  ];
}
