import type { ReactNode } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import type { Route } from "./+types/root";
import geistUrl from "./assets/fonts/Geist-Variable.woff2?url";
import { Bar } from "./components/Bar";
import { Footer, SkipLink } from "./components/Footer";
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

export default function App() {
  return (
    <>
      <SkipLink />
      <Bar />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
