import type { ReactNode } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import type { Route } from "./+types/root";
import geistUrl from "./assets/fonts/Geist-Variable.woff2?url";
import baseHref from "./styles/base.css?url";
import fontsHref from "./styles/fonts.css?url";
import tokensHref from "./styles/tokens.css?url";

export const links: Route.LinksFunction = () => [
  { rel: "preload", href: geistUrl, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  { rel: "stylesheet", href: fontsHref },
  { rel: "stylesheet", href: tokensHref },
  { rel: "stylesheet", href: baseHref },
];

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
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
  return <Outlet />;
}
