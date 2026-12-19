import { type ReactNode, useLayoutEffect, useRef } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation } from "react-router";
import type { Route } from "./+types/root";
import geistUrl from "./assets/fonts/Geist-Variable.woff2?url";
import { Bar, NAV } from "./components/Bar";
import { Footer, SkipLink } from "./components/Footer";
import { Opening } from "./components/Opening";
import { HEAD_SCRIPT } from "./head-script";
import baseHref from "./styles/base.css?url";
import fontsHref from "./styles/fonts.css?url";
import tokensHref from "./styles/tokens.css?url";

export const links: Route.LinksFunction = () => [
  { rel: "preload", href: geistUrl, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  { rel: "stylesheet", href: fontsHref },
  { rel: "stylesheet", href: tokensHref },
  { rel: "stylesheet", href: baseHref },
  // Made once from the logo mark by scripts/make-icons.mjs (plan §8).
  { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16.png" },
  { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32.png" },
  { rel: "icon", type: "image/png", sizes: "512x512", href: "/icon-512.png" },
  { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
];

export function Layout({ children }: { children: ReactNode }) {
  return (
    // The head script adds `js`, data-theme and data-platform before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT }} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

/** The pages in the bar's order, Home first. Any other page (the 404) counts as last. */
const PAGE_ORDER: readonly string[] = ["/", ...NAV.map((item) => item.to)];
const place = (pathname: string) => {
  const i = PAGE_ORDER.indexOf(pathname.replace(/(.)\/$/, "$1"));
  return i === -1 ? PAGE_ORDER.length : i;
};

export default function App() {
  // Which way the page turns (plan §8): to a page further along the bar it swipes left, back to
  // an earlier one it swipes right. Set while the view transition's update commits, before its
  // animation starts; base.css reads it.
  const { pathname } = useLocation();
  const previous = useRef(pathname);
  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    document.documentElement.dataset.turn =
      place(pathname) >= place(previous.current) ? "forward" : "back";
    previous.current = pathname;
  }, [pathname]);

  return (
    <>
      <Opening />
      <SkipLink />
      <Bar />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
