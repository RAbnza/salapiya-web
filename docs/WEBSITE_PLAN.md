# Salapiya website plan

A public website for Salapiya: mainly a place to download it, with enough around the download that someone who's never heard of it knows what it is, which file to take, how to install it and what happens to their records. It's its own repository, built with React and anime.js, frontend only, and published on Vercel. The app and its releases stay in [RAbnza/salapiya-app](https://github.com/RAbnza/salapiya-app).

I wrote this on 16 December 2026, the day after Salapiya 0.9.0 shipped. Every colour, size and rule below comes from the app as it is at 0.9.0, mostly its [design system](https://github.com/RAbnza/salapiya-app/blob/main/docs/DESIGN_SYSTEM.md), so the site and the app look like one product.

## Contents

- [1. What the site is for, and what it isn't](#1-what-the-site-is-for-and-what-it-isnt)
- [2. Where things live](#2-where-things-live)
- [3. Pages](#3-pages)
- [4. Staying current, like the app's updater](#4-staying-current-like-the-apps-updater)
- [5. Picking the right download](#5-picking-the-right-download)
- [6. The stack](#6-the-stack)
- [7. Vercel](#7-vercel)
- [8. Salapiya's look: colours, fonts and the rest](#8-salapiyas-look-colours-fonts-and-the-rest)
- [9. Words](#9-words)
- [10. Changes in salapiya-app](#10-changes-in-salapiya-app)
- [11. Stages](#11-stages)
- [12. Decisions to make](#12-decisions-to-make)
- [13. Checks](#13-checks)
- [14. Risks](#14-risks)
- [15. Designing it together first](#15-designing-it-together-first)
- [16. Decision log](#16-decision-log)

## 1. What the site is for, and what it isn't

**For:**
- One link I can share: "get Salapiya here".
- A download button that picks the right file for the device, with every file still listed.
- Install help for what actually comes up:
  - Windows' Unknown publisher;
  - Android's Allow from this source and Play Protect, both seen in 0.9's update checks.
- What Salapiya is, in its own words ([section 9](#9-words)): it keeps track of money activity that happens elsewhere; it never lends, borrows or pays.
- What happens to your records: on the device first, encrypted, synced only if you connect Google.
- Every version's What's new.
- **Staying current by itself:** a new release shows on the site without my touching the site's repository ([section 4](#4-staying-current-like-the-apps-updater)).

**Not:**
- No web version of the app, no accounts, no sign-in, nothing that touches a profile.
- No backend of my own: no API routes, server functions or database. Vercel only serves files.
- No analytics, cookies, trackers or third-party requests, apart from GitHub (where the files are).
- No payments, ads or newsletter.
- No promises with dates. iOS and Mac are "planned", nothing more, until the app's 1.0 is.

## 2. Where things live

| What | Where | Why |
|---|---|---|
| The website | A new public repository, `RAbnza/salapiya-web`, deployed by Vercel | Its own stack, history and deploys, separate from the Flutter app. |
| The downloads | GitHub Releases on `RAbnza/salapiya-app` | Where the app's updater already looks. The site links to them and never copies them, so Vercel never serves a large file. |
| The release's truth | Each release's `salapiya-release.json` and `.sig`, signed with my update key | The site trusts the same thing the updater trusts. |
| The invite page | `https://rabnza.github.io/salapiya-app/join/#‹code›`, GitHub Pages in salapiya-app | Invite links already sent point there, and Android's App Links filter names that host. It stays where it is and only gains a link to the website. |
| What's new | `apps/salapiya/assets/release_notes/‹version›.txt` in salapiya-app | The same text the app shows after an update. |
| Screenshots | `docs/screenshots/` in salapiya-app (24 images, retaken each release) | They stay current with the app. |
| The brand files | `apps/salapiya/assets/branding/` and `apps/salapiya/assets/fonts/geist/` in salapiya-app | Copied once into the website's repository ([section 8](#8-salapiyas-look-colours-fonts-and-the-rest)). |

## 3. Pages

| Path | What's on it |
|---|---|
| `/` | The logo's mark, small, a pill, "Free for Windows and Android", then the heading "Salapiya keeps track of your money, your debts and the bills you split.", with the name in purple; a Download button for this device ([section 5](#5-picking-the-right-download)) with the version and size under it; what Salapiya does (Money, Debts, Groups, Life, the same four as the app's welcome screen), told as a scroll story beside its screenshots; the other platform's screenshots ("On Windows too" on a phone, "On your phone too" on a wide screen), light or dark by the page's theme; how records are kept (on the device, encrypted, works offline, optional Google sync); the Download button again; a footer with the source on GitHub, "Salapiya tracks money that moves elsewhere. It never holds, sends or lends money." and who made it ("Made by RAbnza"). The layout is in [section 15](#what-i-picked) and the words in [section 9](#page-text). |
| `/download` | Every file of the latest release: what it's for, its size and its SHA-256. Which APK to take (as the release notes say: the universal one if you're not sure). What it needs: Windows x64, tested on Windows 11; Android 7.0 or later (the APK's `minSdk` is 24). Installing on Windows: Unknown publisher › More info › Run anyway. Installing on Android: open the APK, Allow from this source once, then Play Protect's scan or Install without scanning. Updating: in the app, from 0.8.0 on. Checking a file by hand: `Get-FileHash -Algorithm SHA256 ‹file›`. iPhone and Mac: not yet. A link to all releases. |
| `/whats-new` | Every version's notes, newest first, from the release notes files. |
| `/privacy` | A plain description, not legal text: what stays on the device; what syncs and where (Supabase and PowerSync) when Google is connected; what a backup holds; that App lock's PIN never leaves the device; that the website collects nothing. Written from salapiya-app's DATABASE and ARCHITECTURE docs so it matches the app. |
| 404 | "This page doesn't exist", with links home and to Download. |

## 4. Staying current, like the app's updater

### How the app's updater does it

From `apps/salapiya/lib/app/updates.dart`, so the site can follow the same rules:
1. **Where it asks:** `GET https://api.github.com/repos/RAbnza/salapiya-app/releases/latest`, which skips drafts and pre-releases. It sends the last answer's ETag (`If-None-Match`) so an unchanged answer is a cheap 304, checks once a day, and tries again an hour after a failure.
2. **What it reads:** the release's files. A release without `salapiya-release.json` and `salapiya-release.json.sig` offers nothing (0.7.0 had neither). It downloads both, each at most 512 KB.
3. **What it trusts:** an update is offered only when all of these hold:
   - the manifest's Ed25519 signature checks out against my update key (the public half is in `apps/salapiya/lib/app/update_key.dart`: `Jb49hHSc7AU7+kchQMhGKWMwuofwTNV+h4dXSzgaffI=`);
   - the manifest's `tag` is the release's own tag;
   - its `build` is newer than the installed one;
   - a file for this device is listed;
   - the release really holds that file at the manifest's size, behind an `https` link.
4. **Which file:** Windows takes the x64 setup. An arm64 phone takes the arm64 APK when the release has one, and the universal APK otherwise.

The manifest (`schema: 1`) carries `app`, `tag`, `version`, `build`, `published`, `notes` (that version's What's new) and `assets`. Each asset has a `name`, `platform`, `abi`, `size` and `sha256`. 0.9.0's has three: the universal APK, the arm64 APK and the Windows x64 setup.

### The site does it in three layers

**1. When the site builds, from the signed manifest.** A Node script runs before the build (`scripts/fetch-release.mjs`, Node's own `fetch` and `crypto`, no packages):
- It asks for the latest release, with a read-only GitHub token so Vercel's shared build machines don't hit GitHub's 60-an-hour limit for unsigned requests.
- It downloads the manifest and signature and checks them by the updater's rules above, against the same public key.
- It writes `src/generated/release.json` (ignored by git): version, build, tag, published date, notes, and each file's name, platform, abi, size, SHA-256 and download link.
- It gathers every version's notes for What's new from salapiya-app's `release_notes` folder.

The pages are prerendered from that file, so the links, sizes and hashes are in the HTML itself and work without JavaScript. **If any check fails, the build fails, and Vercel keeps the last good site live.** The site never links a release the updater wouldn't install.

**2. A new release rebuilds the site by itself.** A Vercel Deploy Hook is a private URL that starts a production build when something posts to it. A small workflow in salapiya-app posts to it ([section 10](#10-changes-in-salapiya-app)):
- when a release is published or edited;
- once a day, as a safety net, the same way the app checks daily. This catches a release whose files went up after it was published (as happened with 0.9.0), since uploading files doesn't count as publishing again. It also catches a hook call that failed.
- by hand, when I want a rebuild now.

A rebuild takes a minute or two, then the new version is live everywhere.

**3. In the visitor's browser, like the updater.** The page asks GitHub the updater's question once per visit, in case it was built before the latest release:
- It calls `GET https://api.github.com/repos/RAbnza/salapiya-app/releases/latest`. The API allows calls from a web page, with a limit of 60 an hour per visitor. It keeps the answer and its ETag in `sessionStorage` (not a cookie) so a visit asks only once. A tab left open over an hour asks again with `If-None-Match`, so an unchanged answer is a 304. It's in `src/latest.ts`.
- **The same tag as the built page:** nothing happens.
- **A newer release:** the links stay as they are, with a notice by the download button, on Home (the first view and the closing section) and on Download: "Salapiya ‹version› is out. This page will show it in a few minutes. Until then, you can get it on GitHub." and the link "Get ‹version› on GitHub" to the release page. It only names a release whose tag is `salapiya-v` and a version newer than the page's, and only links salapiya-app's own release page. The site never links a file it hasn't verified.
- **If GitHub doesn't answer** (offline, rate limited): nothing changes, and nothing is shown.

**What stage 2 found (19 December 2026):** a page can't read a release's files, so layer 3 is the notice only. I tried from a page served on `localhost` in Edge 159, and checked the headers with curl:
- the release's download link on `github.com` answers 302 with no `Access-Control-Allow-Origin`, so the browser stops there;
- the API's asset link (`/releases/assets/‹id›` with `Accept: application/octet-stream`) allows any origin, but it redirects to `release-assets.githubusercontent.com`, which sends no CORS header either;
- `releases/latest` works from a page, ETag included, and Web Crypto's Ed25519 verified 0.9.0's real signature.

So the page can know a newer release exists but can't verify its files, and it never swaps links. Layers 1 and 2 bring the new version within a few minutes. If GitHub ever adds CORS to its download host, the swap can come back: the Ed25519 check already works in the browser.

### Why not the simpler ways

| Option | Verdict |
|---|---|
| Versionless copies of each file on every release, linked as `releases/latest/download/‹name›` | No. It changes the release's files, and the manifest and sums would list files the updater doesn't use. |
| Only asking GitHub in the browser | No. It needs JavaScript, can't show anything until GitHub answers, and can't always verify the manifest. It stays as layer 3, not the whole job. |
| Server-side rendering or an API route that asks GitHub | No. That's a backend, even a small one. |

## 5. Picking the right download

- The page guesses the device from the browser and puts that platform's file on the main button:
  - Windows: the setup.
  - Android: the universal APK, with the arm64 one beside it as the smaller option for newer phones. That matches the release notes' advice, because a browser can't tell a phone's processor reliably and the updater's arm64 check only works inside the app.
  - iPhone, iPad and Mac: "There's no iPhone or Mac version yet, but I plan to make one." Then the other platforms' files.
  - Anything else (Linux, ChromeOS): what's available, with no main button.
- **It works without JavaScript:** every file is linked in the prerendered HTML, and the script only chooses which one gets the main button.
- "Other downloads" always shows the rest.

## 6. The stack

| Piece | Choice | Why |
|---|---|---|
| UI | React 19 with TypeScript (strict) | My pick; TypeScript keeps the release data's shape honest. |
| Build and routes | Vite, with React Router 7 in framework mode, `ssr: false` and `prerender` for every page | Each page ships as finished HTML: fast, readable by search engines and without JavaScript, and static files only, so no server. React Router 7 is maintained (7.18.8 came out on 16 December 2026, beside 8.5.5), and Vercel supports it. A small `src/entry.server.tsx` prerenders with React's own `renderToReadableStream`, so no server runtime package (`@react-router/node`) is needed. |
| Motion | anime.js 4 | My pick. Its timings use the app's motion values ([section 8](#motion)). |
| Styles | Plain CSS with custom properties (`tokens.css`) and CSS Modules, which Vite has built in | No framework to learn or update. The tokens are the app's, one-to-one. Tailwind 4 could map the same variables if I ever want it; not needed now. |
| Font | Geist, self-hosted: the app's own file (1.800) converted to WOFF2 once, `src/assets/fonts/Geist-Variable.woff2` (69.6 KB), with `OFL.txt` | The app's typeface ([section 8](#fonts)), the same build as the app. Bundled with the site, never a font CDN, and no font package. |
| Icons | Material Symbols, Outlined, as SVGs imported one by one (`@material-symbols/svg-400`) | The Android app uses Material's outlined icons, so they match. Only the icons used are shipped. |
| Images | Screenshots fetched from salapiya-app at build time and converted to AVIF and WebP (`sharp`, a build-only dependency) | They stay current with each release and stay small. |
| Tests | Vitest and Testing Library for components and the release script; Playwright with `@axe-core/playwright` for a few page checks and accessibility | Small and fast. |
| Quality | ESLint, Prettier, `tsc --noEmit` | The same habits as salapiya-app's web tooling. |
| Versions | Node 24.21.0 and pnpm 12.9.1, pinned (`engines`, `packageManager`, `.node-version`); every package at an exact version | The same as salapiya-app's root. TypeScript is 6.0.3, not 7, because typescript-eslint supports only up to 6.0. |

Stage 2 installed only what it uses: React 19.3.1, React Router 7.18.8, Vite 8.4.4, TypeScript 6.0.3, Vitest 5.1.2, ESLint 10.17.0 with typescript-eslint 8.76.0 and the React hooks rules, and Prettier 3.10.3. The rest join in the stage that uses them: anime.js in stage 4. pnpm runs install scripts only for packages named in `pnpm-workspace.yaml`'s `allowBuilds`: today just esbuild.

Stage 3 added `@material-symbols/svg-400` 0.51.0, `sharp` 0.35.6, `@testing-library/react` 16.3.3 with its peer `@testing-library/dom` 10.4.2, `@playwright/test` 1.66.1 and `@axe-core/playwright` 4.14.1. One package outside the list above: `jsdom` 31.3.0, the browser stand-in Vitest needs to run Testing Library. It's maintained, runs offline and only ever runs in tests. sharp comes with prebuilt binaries for Windows and Linux, so it needs no install script either. Playwright's Chromium is a separate download, once per machine: `pnpm exec playwright install chromium`.

Stage 4 added `animejs` 4.5.0, the last 4.x (22 June 2026). anime.js 5 is out (5.1.0 on 16 December 2026), but the plan says 4 and 4 does everything Home needs, so moving up is a later choice, like React Router 8. It has no dependencies and no install script, and only Home's motion chunk imports it, after the page is on screen. What's new reads the notes files with a few lines of its own (`src/notes.ts`), not a markdown package: the files use only paragraphs, `- ` lists and `## ` headings.

**Not adding:** a UI component library (the app's look is simple to build from tokens), a state library (one small JSON file), a CMS, analytics, or a second animation library (CSS transitions cover hover and focus, anime.js the rest).

## 7. Vercel

- **Project:** imported from the website's repository as plain static output (`"framework": null` in `vercel.json`, since `ssr: false` leaves no server to run). A build is `pnpm install --frozen-lockfile`, then `pnpm build`: `node scripts/fetch-release.mjs`, `node scripts/fetch-screenshots.mjs`, `react-router build`, then `node scripts/csp.mjs`. Vercel serves `build/client` as is.
- **The 404:** every path that isn't a page matches a `*` route. `react-router.config.ts` prerenders it as `/404` and its `buildEnd` moves `404/index.html` to `build/client/404.html`, which Vercel serves for a missing page with a 404 status, and so does `scripts/serve-build.mjs`.
- **Production and previews:** `main` deploys to production; every pull request gets its own preview link.
- **Plan:** Hobby (free). It's for personal, non-commercial projects, and Salapiya is free with no ads. Traffic stays tiny because the downloads come from GitHub, not Vercel.
- **Settings it needs:**
  - `GITHUB_TOKEN`: a fine-grained, read-only token for public repositories, available at build time only. The site needs no other secret, and none reaches the browser: Vite only exposes variables named `VITE_…`, and none are used.
  - A Deploy Hook on `main`. Its URL goes into salapiya-app's secrets as `VERCEL_DEPLOY_HOOK_URL` ([section 10](#10-changes-in-salapiya-app)).
- **`vercel.json`:**
  - `cleanUrls`, the 404 page, long caching for hashed assets, short caching for HTML;
  - headers: `Referrer-Policy: strict-origin-when-cross-origin`; `X-Content-Type-Options: nosniff`; a `Permissions-Policy` that turns off camera, microphone and location; and a Content-Security-Policy header with the parts a `<meta>` tag can't carry: `frame-ancestors 'none'; object-src 'none'; base-uri 'self'`.
- **The Content-Security-Policy itself** is in each page, as a `<meta>` tag. React Router writes five inline scripts into every prerendered page (scroll restoration, its context, the module imports, the data stream), and their text changes with each build, so a fixed header can't list their hashes. The site adds one of its own, first in `<head>` (`src/head-script.ts`): it puts back the Light or Dark choice and marks the platform before the page paints. `scripts/csp.mjs` runs after the build, hashes each page's inline scripts and writes the policy first in its `<head>`: `default-src 'none'`, scripts from the site plus those hashes (never `unsafe-inline`), styles, images and fonts from the site, and `connect-src 'self' https://api.github.com`. GitHub's download hosts aren't in it: the release files are only linked, never fetched ([section 4](#4-staying-current-like-the-apps-updater)). Checked in stage 2: the built page hydrates in Edge with no violation, and Geist loads.
- **Address:** `salapiya.vercel.app`, the project `salapiya`, live since 20 December 2026. A custom domain can come later ([section 12](#12-decisions-to-make)). Vercel adds HTTPS either way.
- **Node and pnpm on Vercel:** Vercel takes Node's major version from `engines` (24.x). For pnpm 12.9.1 from `packageManager`, the project sets `ENABLE_EXPERIMENTAL_COREPACK=1`.
- **Off:** Vercel Web Analytics and Speed Insights.

## 8. Salapiya's look: colours, fonts and the rest

Copied from salapiya-app's DESIGN_SYSTEM §3 at 0.9.0. The app's tokens live in `apps/salapiya/lib/design_system/theme.dart`. If the app changes a colour, the site follows.

### Colours

**Neutrals and brand**

| Token | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#F4F4F7` | `#131318` | Page background |
| `surface` | `#FFFFFF` | `#1C1C23` | Cards, fields, lists |
| `raised` | `#FFFFFF` | `#25242D` | Menus, dialogs, popovers |
| `subtle` | `#EFEEF3` | `#2A2932` | Grouping, read-only and disabled fill |
| `text` | `#1D1B22` | `#F2F1F5` | Main text |
| `secondary` | `#5E5C68` | `#B9B7C3` | Labels, captions, context lines |
| `border` | `#7A7886` | `#8D8B99` | Essential control outlines |
| `divider` | `#E4E3EA` | `#35343E` | Hairlines and card edges |
| `primary`, `focus` | `#6546A3` | `#CABDFA` | Primary action, links, focus ring |
| `on-primary` | `#FFFFFF` | `#1E1730` | Text and icons on primary |
| `hover` / `pressed` | `#573A91` / `#4A2F7E` | `#D7CDFB` / `#BBABF3` | Primary fill states |
| `selection` / `on-selection` | `#EEE9F8` / `#4A2F7E` | `#30284A` / `#DDD3FC` | A selected item; the one tinted focal card |
| `scrim` | black 44% | black 64% | Behind a dialog |

Every text pair is at least 4.5:1, and borders are at least 3:1.

**Status** (foreground / tinted surface). Always with an icon and a word, never by colour alone.

| Token | Light | Dark | Use |
|---|---|---|---|
| `success` | `#146C43` / `#EDF8F1` | `#75D5A5` / `#142B22` | Done, verified ("Signature checked") |
| `warning` | `#8A4B0F` / `#FFF4DF` | `#F3C16B` / `#312716` | Needs a look |
| `error` | `#B42318` / `#FFF0ED` | `#FDA29B` / `#371D22` | Something failed |
| `information` | `#235EA7` / `#EDF4FF` | `#9AC5FF` / `#19283B` | Explanation ("Windows may say Unknown publisher") |

**Accents** (the app's chart series, in order, light / dark): violet `#6546A3` / `#CABDFA`, teal `#266C80` / `#79C4D2`, plum `#9A4C72` / `#E6BCD4`, ochre `#80631B` / `#E4C572`, blue `#395EB2` / `#A9BCFF`, neutral `#59616F` / `#B9B9C6`. Only for small decorative touches, such as the four feature icons on Home. Purple stays the brand accent.

**High contrast** (`prefers-contrast: more`): `secondary`, `border` and `divider` become `text`, and tinted status surfaces become `surface`. Effects and shadows go. With `forced-colors: active`, the system's colours win and the site only keeps its outlines.

**The logo's own colours** belong to the logo files and are never re-made as tokens: the light wordmark is `#553995` with `#8361B2` lettering, the dark one `#F8F8F8` with `#F4DDFF`.

**Starter `tokens.css`:**

```css
:root {
  color-scheme: light dark;
  --canvas: #F4F4F7; --surface: #FFFFFF; --raised: #FFFFFF; --subtle: #EFEEF3;
  --text: #1D1B22; --secondary: #5E5C68; --border: #7A7886; --divider: #E4E3EA;
  --primary: #6546A3; --on-primary: #FFFFFF; --hover: #573A91; --pressed: #4A2F7E;
  --selection: #EEE9F8; --on-selection: #4A2F7E; --scrim: rgb(0 0 0 / 0.44);
  --success: #146C43; --success-surface: #EDF8F1;
  --warning: #8A4B0F; --warning-surface: #FFF4DF;
  --error: #B42318; --error-surface: #FFF0ED;
  --information: #235EA7; --information-surface: #EDF4FF;
  --accent-violet: #6546A3; --accent-teal: #266C80; --accent-plum: #9A4C72;
  --accent-ochre: #80631B; --accent-blue: #395EB2; --accent-neutral: #59616F;
  --shadow-overlay: 0 4px 16px rgb(0 0 0 / 0.08), 0 1px 3px rgb(0 0 0 / 0.04);
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --canvas: #131318; --surface: #1C1C23; --raised: #25242D; --subtle: #2A2932;
    --text: #F2F1F5; --secondary: #B9B7C3; --border: #8D8B99; --divider: #35343E;
    --primary: #CABDFA; --on-primary: #1E1730; --hover: #D7CDFB; --pressed: #BBABF3;
    --selection: #30284A; --on-selection: #DDD3FC; --scrim: rgb(0 0 0 / 0.64);
    --success: #75D5A5; --success-surface: #142B22;
    --warning: #F3C16B; --warning-surface: #312716;
    --error: #FDA29B; --error-surface: #371D22;
    --information: #9AC5FF; --information-surface: #19283B;
    --accent-violet: #CABDFA; --accent-teal: #79C4D2; --accent-plum: #E6BCD4;
    --accent-ochre: #E4C572; --accent-blue: #A9BCFF; --accent-neutral: #B9B9C6;
    --shadow-overlay: 0 8px 24px rgb(0 0 0 / 0.36);
  }
}

/* A [data-theme="dark"] block repeats the dark values, for the theme switch. */

@media (prefers-contrast: more) {
  :root {
    --secondary: var(--text); --border: var(--text); --divider: var(--text);
    --success-surface: var(--surface); --warning-surface: var(--surface);
    --error-surface: var(--surface); --information-surface: var(--surface);
    --shadow-overlay: none;
  }
}
```

### Fonts

- **Geist**, the app's only typeface, a variable font with weights 100 to 900 in one file. The app ships `Geist[wght].ttf` (saved as `apps/salapiya/assets/fonts/geist/regular.ttf`), version 1.800, under the SIL Open Font License 1.1, from the Geist Project (Vercel). Its licence file goes in the site's repository with the font.
- **On the web:**
  - self-hosted WOFF2 with `font-display: swap`, preloaded on every page, and no font CDN;
  - fallbacks `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  - figures that line up (sizes, versions, hashes) use `font-variant-numeric: tabular-nums`, as the app's amounts do;
  - hashes use `ui-monospace, "Cascadia Mono", Consolas, monospace`, as the invite page's code does.
- Nunito Sans and Source Sans 3 are in the app only as comparison specimens in its gallery. The site doesn't use them.

**Type scale** (the app's phone scale: size / line height in px, weight):

| Role | Size / line | Weight | On the site |
|---|---|---|---|
| `display-large` | 45 / 52 | 600 | Home's main line, wide screens |
| `display-medium` | 36 / 44 | 600, tabular | Home's main line on a phone; the version number |
| `headline-medium` | 24 / 32 | 600 | Page titles |
| `title-large` | 18 / 26 | 600 | Section titles |
| `title-medium` | 16 / 24 | 600 | Card titles |
| `body-large` | 16 / 24 | 400 | Long reading text |
| `body-medium` | 14 / 20 | 400 | Default text in cards and tables |
| `body-small` | 12 / 16 | 400 | Captions, file sizes, helper lines |
| `label-large` | 14 / 20 | 600 | Buttons |
| `label-small` | 11 / 16 | 600, +0.6 tracking | Eyebrow labels, the only uppercase text |

Sizes go in `rem`, so the browser's text size scales them, as the app follows the system's.

### Spacing, corners, depth and widths

- **Spacing:** `2, 4, 8, 12, 16, 24, 32, 48`, named `xxs` to `xxxl`. The page gutter is 16 on a phone, 24 on a tablet and 32 on a wide screen, with 24 / 32 / 32 between sections and 12 / 16 / 16 between cards. Card padding is 16 on a phone and 20 above. Home's bands are `--space-section` apart: 64 on a phone and tablet, 112 from 1000 wide.
- **Touch targets:** at least 48 px tall on touch, as on the app's phone layout.
- **Corners:** controls 10, cards 14, dialogs and popovers 20, pills fully round (the app's phone values).
- **Depth:** two levels only. Cards are `surface` with a 1 px `divider` border and no shadow; menus and dialogs are `raised` with `--shadow-overlay`.
- **Widths:** content at most 1280 wide; reading text and forms at most 640. Breakpoints are the app's: phone under 600, tablet 600 to 999, desktop 1000 to 1439, wide from 1440.

### Motion

The app's motion tokens, for anime.js and CSS:

| Token | Value | On the site |
|---|---|---|
| `quick` | 100 ms | Hover, focus ring, a press going down |
| `short` | 160 ms | Menus, tooltips, the theme switch, small disclosures |
| `medium` | 240 ms | Dialogs, a card expanding, a press springing back |
| `long` | 360 ms | A section arriving |
| `moment` | 1200 ms | Home's first view, once per visit, at most |
| Exits | 75% of the entrance | Leaving is quicker than arriving |
| `enter` | anime.js `outCubic` / CSS `cubic-bezier(0.33, 1, 0.68, 1)` | Something appearing |
| `exit` | anime.js `inCubic` / CSS `cubic-bezier(0.32, 0, 0.67, 0)` | Something leaving |
| `move` | anime.js `inOutCubic` / CSS `cubic-bezier(0.65, 0, 0.35, 1)` | From one place to another |
| `spring` | cubic-bézier `(0.34, 1.56, 0.64, 1)` in both | A press released: a slight overshoot that settles |
| Press scale | 0.94 icons, 0.96 buttons, 0.98 cards | How far a press sinks |
| Distance | 24 px | How far things slide in |
| Stagger | 30 ms, at most 6 items | A group arriving together |
| Scroll smoothing | `sync: 0.12` | How far a scene glides after the scroll before it settles |
| Stage | the window's height under the bar (`--stage-h`) | One scene of Home's story |
| Story length | 6.4 stages (`--story-length`); it holds for 5.4 | How long the story's stage stays put; each part gets a stage of scroll and each change most of one |
| Scene scale | 90% (`--scene-scale`) | A piece waiting to come in |

**Rules, the app's own:**
- Only position, scale and opacity: no blur and nothing that redraws the whole page every frame.
- **Reduce motion** (`prefers-reduced-motion: reduce`) makes everything instant. A hook reads it once, and every anime.js call goes through one helper that respects it.
- Motion never delays a click, and nothing loops or moves on its own after it settles.
- Where it's used (Home's scenes, from the 20 Dec 2026 redesign in [section 16](#16-decision-log)):
  - **The story** holds one stage still under the bar (`position: sticky`) for 5.4 stages of scroll. On a wide screen the first view's Windows window grows to fill the screen while the words and the phone leave, holds, then moves aside for What it does, its edge past the window cut off. Its screen changes Overview, Money, Debts, Groups, Life as the parts change, a crossfade, so it looks like the app in use. Under the four part names, a bar per part fills as I scroll through it; when it's full, the next part comes, so I can see how much scrolling is left. On a phone or tablet the phone rises under the words and its screen changes the same way, and the bar's logo fades in as the big one leaves.
  - **The sections under it** (the other platform, How your records are kept) come together while they scroll in: headings rise 48, pictures rise 96 from 90% scale, and the three phones fan out from the middle one. Each is whole when its top reaches the bar.
  - **No snap:** the page always scrolls freely. Snapping jumped a whole scene in a fraction of a second, so the changes looked rushed, and Chrome pulled short scrolls back.
  - Every scene uses anime.js 4's `onScroll()` with `sync: 0.12`, so it glides after the scroll and settles, and scrolling back reverses it.
  - **The closing scene** comes together the same way: the download and my note on one side, and on the other a Windows window and a phone rising out of the card's edge (whole screenshots, cut by the card).
  - **Turning the page:** a link to another page swipes with the browser's view transitions. The old page slides 96 and fades out (`exit-medium`, `exit`), the new one slides in from 96 on the other side (`long`, `enter`), and the bar stays put. To a page further along the bar (Home, Download, What's new, Privacy) it swipes left; back to an earlier one, right. Browsers without view transitions change the page at once.
  - **The opening,** once per visit, on its first page only (the head script adds `opening` to `<html>` when sessionStorage hasn't seen it): the stacked logo rises in on `spring`, a bar under it fills, then the logo and bar leave upward and the whole screen lifts off the page (about 1.5 s, all from `long`). The page is already there under it: any click, key, touch, wheel or scroll ends it at once, and the click goes through. The head script listens from the first paint and marks it seen as it shows it, so a click before the page's script has loaded doesn't bring it back on the next page. A reload, another page or the bar's logo doesn't bring it back. It never shows with reduced motion, without JavaScript or in a window under 560 tall, and a CSS failsafe (`--opening-failsafe`, 4 s) hides it if the script never runs.
  - **Download, What's new and Privacy** (stage 7): each part rises 48 and fades in as it scrolls in, tied to the scroll, whole by the time its top reaches the middle of the screen (near the page's end, by the time it can't scroll further). What's on screen when the page opens never moves. `src/routes/arrive.ts`, through the helper, measured again when the page changes size.
  - Buttons sinking on press; disclosures growing open. Nothing else. (The version roll is gone: layer 3 can't verify a newer release's files, so it never swaps the version in place.)
  - Screenshots are laid out at the largest size they reach and only ever scaled down, so they stay sharp.
- With reduced motion, without JavaScript, or in a window under 560 tall (large text), Home is the plain stacked page: each part with its own whole screenshot, nothing moving.

**How it's built (stage 4):**
- The values are in `tokens.css`, the table's new rows included. `src/motion.ts` is the one helper: it reads them, and it's the only file that imports anime.js.
- The head script adds `motion` to `<html>` before the first paint when motion may run, so Home is laid out for its scenes from the start instead of jumping after it loads. `home.module.css` only pins the stage while that class is there.
- The helper runs inside an anime.js scope that watches reduced motion, the 560 height and the 1000 width. When one changes, it reverts everything and starts again, or stops and takes the class off.
- `src/routes/home-motion.ts` says what moves: the story and each section are timelines tied to the scroll with `onScroll`, measured from the page and built again when the layout changes size.

### Icons, logos and images

- **Icons:** Material Symbols Outlined at 24 px; 20 px inside buttons. An icon with a meaning has a label; a decorative one is hidden from screen readers. In 0.51.0 two names changed from the mockup: `smartphone` is now `mobile`, and `expand_more` is `keyboard_arrow_down`.
- **Logos** (copy from `apps/salapiya/assets/branding/`, never redraw or recolour):
  - `horizontal/salapiya_horizontal_on_light.svg` and `…_on_dark.svg` for the header;
  - `vertical/…_on_light.svg` and `…_on_dark.svg` for Home's first view on a phone;
  - `mark/salapiya_mark.svg` for small places;
  - `display/*.png` as raster versions.
  - The SVGs are about 165 KB each because each one embeds PNG images. They're fine served compressed in the header, but for the favicon and the social preview I make PNGs once from `display/salapiya_mark.png`.
- **Favicon and social preview:** made once from the mark (16, 32, 180 and 512 px) and a 1200 × 630 preview with the horizontal logo on `canvas`. `scripts/make-icons.mjs` makes them with sharp, only scaling the logo, and they're committed in `public/`. I run it again only if the logo changes. The preview's link is absolute (`https://salapiya.vercel.app/social-preview.png`, in `src/site.ts`), so it changes with the address.
- **Screenshots:** the 24 in salapiya-app's `docs/screenshots/`:
  - phone (light and dark): `android-{light,dark}-{money,debts,history,life,shared}.png` and `android-light-getting-started.png`;
  - Windows (light and dark): `windows-{light,dark}-{overview,money,debts,history,life,shared}.png` and `windows-light-getting-started.png`.

  Home uses 18 of them (Money, Debts, Groups and Life on both platforms, and the Windows Overview, each in light and dark), picked by the page's theme, each with alt text that says what's on screen.
- **How screenshots reach the page:** `scripts/fetch-screenshots.mjs` fetches them from salapiya-app at the checked release's tag and converts each to AVIF (quality 72) and WebP (quality 90) with sharp, at their full size: today 824 wide on a phone and 2160 on Windows (the limits are 1080 and 2160). Smaller and lower-quality files blurred the app's text once Home showed the window large. The list and the alt text live in `src/content/screenshots.json`, which also keeps the git blob SHA of each image the alt text was written from. When salapiya-app retakes a screenshot, the build prints a warning so I check the alt text against the new image; it doesn't fail, so a release still rebuilds the site.

## 9. Words

The app's glossary (DESIGN_SYSTEM §7) applies to the site's text too:
- Salapiya **tracks** money activity that happens elsewhere. It never lends, borrows or pays, and never holds, sends or lends money.
- **Add** creates a thing you track (an account, a debt, a group). **Log** records a money event that happened elsewhere (an expense, income, a payment).
- No button or title uses Pay, Send, Transfer, Borrow, Lend, Settle, Request, Withdraw or Deposit as its verb. As nouns or past tense they're fine ("Payment", "Money you borrowed").
- The four sections are **Money, Debts, Groups and Life**. Names used in the app: Available money, What you owe, Credit & Installments, Backup & Recovery, App lock, Invite code.
- **Plain words, short sentences**, first person where it's me speaking ("I built Salapiya to…").
- The download button says **Download for Windows** or **Download for Android**, never "Get it free now".
- **Sizes** are decimal: 1 MB is 1,000,000 bytes, one decimal place ("102.7 MB"), as Android's Files app and GitHub's release page show them.
- **Hashes** are called the "SHA-256 fingerprint", in a fold, as the app calls a checksum a Fingerprint under View details.
- **Sounds like me, not a report.** Short sentences, "I" where it's me and "you" for the reader. No page describing itself ("a plain description of…"), no colon lists in a sentence, no "X, not Y" turns, no slogans.

### Page text

I drafted this in stage 1, with 0.9.0's figures. Versions, sizes, dates and hashes come from `release.json` when the site builds; ‹…› marks those. Every page has the shared parts at the end.

**Home** (`/`)
- Title: "Salapiya: Your money, on your terms." Description: "Track your money, your debts and the bills you split with friends. Free for Windows and Android, and your records stay on your device."
- The logo's mark (the flower, from `salapiya_mark.svg`), small at 64 px, then a small pill: "Free for Windows and Android".
- Heading: "Salapiya keeps track of your money, your debts and the bills you split.", with "Salapiya" in purple. Then: "Your groceries, tasks and calendar are in the same app. Everything stays on your device until you connect Google."
- Windows: **Download for Windows**, then "Version ‹0.9.0› · ‹18.1 MB› · Windows 11, 64-bit".
- Android: **Download for Android**, then "Version ‹0.9.0› · ‹102.7 MB›", and the link "Smaller file for newer phones · ‹37.6 MB›".
- iPhone, iPad and Mac: "There's no iPhone or Mac version yet, but I plan to make one. For now, Salapiya runs on Windows and Android."
- Anything else, and without JavaScript: both buttons, no main one.
- Under the buttons: "Other downloads" and "New in ‹0.9.0›".
- What it does (eyebrow), "What I keep track of with it":
  - **Money:** "Log what you spend and earn from your bank, wallets and cash, and Salapiya shows your Available money. Credit cards and pay-later plans go in Credit & Installments."
  - **Debts:** "Add the debts you already have and log each payment as you make it. What you owe goes down with every payment, and you can see when the next one is due."
  - **Groups:** "Split a bill with friends or your household and keep track of who owes whom. Everyone still pays the usual way. Salapiya only keeps the record."
  - **Life:** "Your grocery list, tasks, meal plans and calendar live here too, in the same app as your money."
- **On Windows too** (on a phone): "It's the same app on your PC. Connect Google and what you log on one shows up on the other." **On your phone too** (on a wide screen): "It's the same app on Android. Connect Google and what you log on one shows up on the other."
- **How your records are kept:** "You don't need an account to start."
  - **Saved on your device:** "Everything you add is saved on your phone or PC. You don't need an account."
  - **Encrypted:** "Salapiya stores your records encrypted. Turn on App lock to open it with a PIN, your fingerprint or Windows Hello."
  - **Works offline:** "You can log and look things up with no internet."
  - **Syncs only if you connect Google:** "Connect Google to sync your phone and PC and to use Groups. Until you do, your records never leave your device."
  - Link: "How Salapiya handles your records" (to Privacy).
- **Download Salapiya** (the closing card): "For Windows and Android", the same button and caption as the first view, "Other downloads", "It's free, with no ads and no account to make.", and my note, beside the Windows Money screen and the phone's Life screen.
- My own line, first person, in the card: "I built Salapiya to keep my money, my debts and the bills I share in one place, on my own phone and PC." It's signed "RAbnza, who made Salapiya".
- Screenshot alt text says what's on screen, for example "Money on a phone: Available money of ₱29,300.75 and a list of accounts". Each is written in stage 3 from the screenshot itself.

**Download** (`/download`)
- Title: "Download Salapiya". Description: "Download Salapiya ‹0.9.0› for Windows or Android, and see how to install it."
- First view (stage 7): the pill "Version ‹0.9.0› · ‹15 Dec 2026›", the heading "Download **Salapiya**" (the name in purple), the line "It's free, with no ads and no account to make.", this device's download, then the status "Signature checked" (success, with its icon) and its fold. On a wide screen the Windows Overview and the phone's Money screen sit beside it.
- Fold **What this means:** "Every release comes with a signed list of its files. This page checks that list with the same key the app's updater uses, and only links files that are on it. If a new release ever fails the check, the page stays on the last one that passed."
- **For Windows** first, then **For Android**, each with its platform's icon.
- **For Android**, "Android 7.0 or later": **Download for Android**; "Universal APK · ‹102.7 MB›. It works on every phone, so pick this one if you're not sure."; the link "Smaller arm64 APK for newer phones · ‹37.6 MB›".
- **For Windows**, "Windows 11, 64-bit (x64)": **Download for Windows**; "Setup · ‹18.1 MB›".
- **For iPhone and Mac**, "Not yet": "There's no iPhone or Mac version yet, but I plan to make one. If you also have a Windows PC or an Android phone, the files for those are below."
- **Other downloads**, with the line "Every file in ‹0.9.0›, each with its SHA-256 fingerprint so you can check it.", a card per platform (**Windows**, "Windows 11, 64-bit (x64)"; **Android**, "Android 7.0 or later"), one row per file. The file already in the first view is left out, and a card with nothing left is too:
  - "Windows setup (x64)": "Windows 11, 64-bit · ‹18.1 MB›";
  - "Android, universal APK": "Every phone, Android 7.0 or later · ‹102.7 MB›";
  - "Android, arm64 APK": "Smaller, for newer phones · ‹37.6 MB›";
  - each with a **Download** button (its label for screen readers names the file and size) and the fold "SHA-256 fingerprint".
- The notice, when the visitor isn't on iPhone or Mac: "There's no iPhone or Mac version yet, but I plan to make one."
- **Installing**, with the line "Salapiya isn't in a store yet, so Windows and Android check with you first.", two folds:
  - **On Windows:** 1. "Open the setup file you downloaded." 2. "Windows may say it protected your PC and list the publisher as unknown. Choose **More info**, then **Run anyway**." 3. "Follow the setup." Then: "Windows warns you because I haven't code-signed the setup yet, which needs a paid certificate. To be sure the file is the one I published, compare its SHA-256 fingerprint with the one above."
  - **On Android:** 1. "Your browser may ask whether to keep the APK. Keep it." 2. "Open the APK from your downloads." 3. "The first time, Android asks to allow installs from this source. Allow it once, then go back." 4. "Play Protect may offer to scan the app. Let it scan, or choose **Install without scanning**." Then: "Salapiya isn't on the Play Store yet, so Android checks with you first."
- Under them, side by side on a wide screen, with their icons:
- **Updating:** "Since 0.8.0, Salapiya checks for a new version once a day and offers it inside the app. It only offers an update if its signature checks out."
- **Checking a file by hand:** "Each file's SHA-256 fingerprint is listed above and in SHA256SUMS.txt on the release. On Windows, in PowerShell:" `Get-FileHash -Algorithm SHA256 .\‹Salapiya-0.9.0-windows-x64-setup.exe›` "The result should match the fingerprint above."
- Link: "All releases on GitHub".
- Layer 3's notice ([section 4](#4-staying-current-like-the-apps-updater)), in the site's information notice under the download button: "Salapiya ‹version› is out. This page will show it in a few minutes. Until then, you can get it on GitHub." Link: "Get ‹version› on GitHub".

**What's new** (`/whats-new`)
- Title: "What's new", under the pill "Release notes". Line: "What changed in each version, newest first. It's the same text the app shows you after an update."
- Each version: "‹0.9.0› · ‹15 Dec 2026›" as its heading, then that version's notes file as written, its `##` headings as section titles.
- A timeline (stage 7): a line down the versions with a dot for each. The newest is open in a card with the pill "Latest"; each older one sits in a fold with its heading as the label.
- At the end: "Versions before ‹0.8.0› have their notes on GitHub." with the link "Older releases on GitHub". The version is the oldest one with a notes file.

**Privacy** (`/privacy`)
- Title: "Privacy", in the pill. Heading (stage 7): "**Salapiya** keeps your records on your device until you connect Google." (the name in purple). Line: "Where your records are kept and who can see them. This is how Salapiya ‹0.9.0› works."
- Each topic is a band with its icon: a phone, sync, backup and restore, a lock, a globe.
- **On your device:** "Everything you add is saved on your device, in Salapiya's own database. The database is encrypted, and its key is kept in your device's secure storage. You don't need an account or the internet to use Money, Debts or Life."
- **If you connect Google:** "Connecting a Google account turns on sync. Your records are then copied to the services Salapiya syncs through, Supabase and PowerSync, so your phone and PC match and Groups work. They're encrypted in transit and in storage, but not end to end. That means the people who run those services, including me, could technically get to them. The app tells you this too." "People in a group see that group's bills and payments. They never see your own records." "Salapiya never asks for bank passwords, wallet PINs or full card numbers."
- **Backups:** "A backup is a file you make yourself, in Settings › Backup & Recovery. It holds your Money and Life records and their history, your lists, saved drafts, settings and profile picture. It doesn't hold your files' contents, your sign-ins or your notification choices." "A backup is encrypted with a recovery secret that only you keep. Without the secret nobody can open it, not even me. Keep the backup and the secret in separate places." (From 0.9.0's Backup & Recovery and Help, and I confirmed the lost-secret line.)
- **App lock:** "App lock's PIN never leaves your device. Salapiya only keeps a salted hash of it, and the PIN is never put in a backup or synced."
- **This website:** "This website doesn't use cookies, analytics or trackers. If you pick Light or Dark, it remembers that in your browser's own storage, and it stays there." "The download files are hosted on GitHub. Each visit also asks GitHub once whether there's a newer version, so GitHub sees that request like any other visit."
- "Have a question?" with the link "Open an issue on GitHub", to salapiya-app's issues.

**404**
- Title and heading: "This page doesn't exist". Line: "The link might be old, or there's a typo in it." Two buttons, centred: **Download Salapiya** (the primary one) and **Go to Home**.

**Shared parts**
- Bar: the horizontal logo (alt "Salapiya, home"), "Download", "What's new", "Privacy"; on a phone they fold behind "Menu". The theme switch reads "System", "Light" or "Dark", with the label "Theme: ‹System›. Change theme", and its icon shows the same: a laptop for System, a sun for Light, a moon for Dark.
- "Skip to content" as the first link.
- Footer: a band of its own. Left: the horizontal logo (linking Home) and "Salapiya only keeps track. It never holds, sends or lends money." Right, two columns: **Site** ("Download", "What's new", "Privacy") and **On GitHub** ("Source code", "All releases", "Report a problem"). Underneath: "Made by RAbnza", the name linking to my GitHub profile, `https://github.com/RAbnza`, and "This site has no cookies and no analytics."

## 10. Changes in salapiya-app

Small, and each goes through salapiya-app's own review:
1. **A workflow that rebuilds the site:** `.github/workflows/salapiya-website.yml` posts to `VERCEL_DEPLOY_HOOK_URL` (a repository secret):
   - on `release: [published, edited]`;
   - on a daily `schedule`;
   - on `workflow_dispatch`.

   It runs only on `RAbnza/salapiya-app`, with no permissions beyond reading, and its only step is the `curl -fsS -X POST`.

   I wrote the file in stage 5. It goes into salapiya-app through its own review, as `.github/workflows/salapiya-website.yml`:

   ```yaml
   # Rebuilds the Salapiya website (RAbnza/salapiya-web on Vercel), so /download shows the
   # newest release: when a release is published or edited, once a day, and by hand.
   name: Salapiya website

   on:
     release:
       types: [published, edited]
     schedule:
       - cron: "17 3 * * *" # 03:17 UTC daily; catches files uploaded after publishing
     workflow_dispatch:

   permissions:
     contents: read

   concurrency:
     group: salapiya-website
     cancel-in-progress: true

   jobs:
     rebuild:
       if: github.repository == 'RAbnza/salapiya-app'
       runs-on: ubuntu-latest
       timeout-minutes: 5
       steps:
         - name: Ask Vercel to rebuild the website
           env:
             HOOK: ${{ secrets.VERCEL_DEPLOY_HOOK_URL }}
           run: curl -fsS --retry 3 --retry-all-errors -X POST "$HOOK" -o /dev/null
   ```

   The hook's URL goes through `env`, never straight into the command, and `-o /dev/null` keeps Vercel's answer out of the log. Turning it on, once the Vercel project exists:
   1. Vercel › the `salapiya` project › Settings › Git › Deploy Hooks: create `salapiya-app release` for branch `main`, and copy its URL. It's a secret: never in a repository, a log or a chat.
   2. salapiya-app › Settings › Secrets and variables › Actions › New repository secret: `VERCEL_DEPLOY_HOOK_URL`, the URL.
   3. Add the workflow above to salapiya-app in a pull request, and merge it.
   4. salapiya-app › Actions › Salapiya website › Run workflow. Vercel's Deployments page should show a new production build from the Deploy Hook within a minute, and the job should be green.
2. **The invite page's "Get Salapiya" links** point to the website's `/download`. Android's `intent:` fallback stays on `releases/latest`, which works even if the site is down.
3. **The README** links to the website above the screenshots.
4. **OPERATIONS_AND_RELEASE** gets a "The website" section: what rebuilds it, what it refuses, and how to rebuild by hand. The release steps gain one check after publishing: `/download` shows the new version, and its hashes match `SHA256SUMS.txt`.
5. **A release's GitHub text** ends with "Install help: https://salapiya.vercel.app/download". Not the notes file: those are plain text the app shows as it is, with no links.

## 11. Stages

Separate from the app, so it can ship between app releases. Before the app's 1.0 makes sense, so 1.0's iPhone and Mac downloads go onto a site that already exists.

1. **Decisions, design and words:** the answers to [section 12](#12-decisions-to-make), the design worked out with me in [section 15](#15-designing-it-together-first), and each page's text, all approved before any page is built.
2. **The repository and the release data:**
   - the stack from [section 6](#6-the-stack), `tokens.css`, the font, the logos;
   - `fetch-release.mjs` with its tests;
   - the Vercel project with a preview;
   - checking whether a browser can download release files from GitHub (layer 3).
3. **Home and Download:** the core, with the platform pick and the no-JavaScript fallback.
4. **What's new, Privacy, the 404, and motion** (anime.js, reduced motion).
5. **Staying current:** layer 3 in the browser, the Deploy Hook, and the salapiya-app workflow (section 10, item 1).
6. **Launch:** production on Vercel, the manual checks in [section 13](#13-checks), then salapiya-app's items 2 to 5.
7. **The other pages in Home's look:** Download, What's new and Privacy restyled to match Home's redesign, with my picks first, and a few minor fixes.

## 12. Decisions to make

All nine were decided on 19 December 2026, in stage 1. The options I didn't pick stay here so I can see what I turned down.

1. **The repository:** `RAbnza/salapiya-web`, public, like salapiya-app. It matches my local folder. (Not `salapiya-website`, not private.)
2. **Address:** `salapiya.vercel.app` to start, if it's free. A custom domain costs a yearly fee. It could later also serve `/.well-known/assetlinks.json` for Android App Links, but the app's filter names `rabnza.github.io`, so that needs an app release too. A website alone doesn't change Google's "Continue to ‹supabase.co›" sign-in screen.
3. **Pages:** Home, Download, What's new and Privacy, plus the 404. (Not a single page, not Home and Download only.)
4. **Android's main button:** the universal APK, matching the release notes, with the arm64 one beside it as the smaller file. (Not arm64: a browser can't tell a phone's processor.)
5. **iPhone and Mac visitors:** "Not yet, it's planned", with no dates. (Not nothing at all.)
6. **Theme:** follows the system, with a System, Light and Dark switch kept in `localStorage`, like the app's own setting. Without JavaScript it follows the system.
7. **Language:** English only, like the app.
8. **Analytics:** none. GitHub's download counts are enough.
9. **Layer 3, the in-browser check:** built. Stage 2 finds out whether a browser can fetch the manifest; if it can't, layer 3 shrinks to the notice.

## 13. Checks

**Tests** (in the website's repository):
- `fetch-release.mjs`, with saved copies of the 0.9.0 release's API answer, manifest and signature:
  - it writes the right links, sizes and hashes;
  - it refuses a bad signature, a manifest for another tag, a missing file and a file of the wrong size;
  - it builds What's new from the notes files.
- The in-browser check, with the same copies: it does nothing for the same tag; it shows the notice for a newer one; it stays quiet when GitHub doesn't answer.
- Playwright on the built site:
  - every page loads with JavaScript off and still links every file;
  - a Windows, an Android and an iPhone browser each get the right main button;
  - axe finds no accessibility problem in light, dark and high contrast;
  - no request goes anywhere but the site and GitHub.

**Manual checks:**
- On my phone and on Windows, in light, dark and high contrast: the main button offers the right file, and the download's SHA-256 matches `SHA256SUMS.txt`.
- Reduce motion on: nothing moves.
- The browser's text at 200%: nothing is cut off.
- The browser question for stage 2: can `fetch()` from the site read `salapiya-release.json` from the release's download link? Answered on 19 December 2026: no, by either route ([section 4](#4-staying-current-like-the-apps-updater)), so layer 3 is the notice.
- The next app release: the site rebuilds by itself within a few minutes and shows it, and a page opened before the rebuild shows the new version (or the notice) on its own.
- `https://rabnza.github.io/salapiya-app/join/#K7M2QXP` still works, and its link goes to the site.

## 14. Risks

- **The release check breaks the build:** Vercel keeps the last good site, and the build log says why. If GitHub itself is down, a site-only change can't deploy until it's back. That's acceptable, and I can rerun the build later.
- **The Deploy Hook URL leaks:** anyone with it can start a rebuild, but not change the site. It lives only in salapiya-app's secrets, and I can make a new one in Vercel at any time.
- **GitHub's API limits:** the build uses a token; a visitor's browser gets 60 calls an hour, far more than one visit needs.
- **Download warnings:** SmartScreen's Unknown publisher, and Chrome's warning for an APK. Only code signing (a paid certificate) or the Play Store changes that, so `/download` says so plainly.
- **The site and the app drifting apart:** colours and type are copied from the app at 0.9.0, so a change to the app's DESIGN_SYSTEM tokens needs the same change here. The release notes and screenshots come from salapiya-app at build time, so those can't drift.
- **Invite links:** `/join/` stays on GitHub Pages in salapiya-app and never moves.

## 15. Designing it together first

The site's look and layout aren't decided yet, on purpose. Before any page is built, I want to be asked and to brainstorm: questions with a few options each, a recommendation first, and sketches I can react to. Only the brand in [section 8](#8-salapiyas-look-colours-fonts-and-the-rest) is fixed: the logo and name, purple as the accent, the colour tokens, Geist, light, dark and high contrast, and reduced motion. Everything else is open.

**How it goes:**
- A few questions at a time, each with two to four options and why, the recommended one first.
- Sketches to react to: rough wireframes in text first, then a small static mockup of the one or two directions I pick, viewable on Vercel preview or locally.
- Every pick goes into the [decision log](#16-decision-log) with its date, and nothing styled is built until I've approved the direction.

**What to ask about:**
- **Feel:** close to the app itself (calm, cards and lists), a product landing page (big type, strong first view), or something between; how much purple; light or dark as the first impression.
- **Home's first view:** what's in it (logo, tagline, one line, the download button, a screenshot), how the screenshot is shown (a plain image, in a phone or window frame, phone and Windows together), and what's above the fold on a phone.
- **Home's order:** which sections, in what order (what it does, screenshots, how records are kept, What's new, the download again), and how long the page should be.
- **Navigation:** a top bar with Home, Download, What's new and Privacy, or fewer; the theme switch's place; the footer.
- **Download page layout:** one big card for this device and a list for the rest, a table of every file, or platform tabs; where the install help and the hashes sit.
- **Screenshots:** which of the 24, how many, a gallery or a few placed in the story, light and dark following the page's theme.
- **Motion:** where anime.js earns its place (the first view, sections arriving, the version rolling), how much is too much, and one signature moment, if any.
- **Illustration and decoration:** none, the app's accent colours as shapes, or the logo's wings and pearl as a motif.
- **Tone:** how much of my own voice ("I built Salapiya to…") versus neutral product text.
- **Phone versus desktop:** what changes between them beyond the columns.

### What I picked

Worked out on 19 December 2026. Each pick is a row in the [decision log](#16-decision-log).

- **Feel:** between the app and a landing page. Home opens with one strong first view (big type and the download button); everything under it is the app's calm cards and lists.
- **Purple:** the accent only: the main button, links, the focus ring and the one tinted `selection` card (the device card on Download, the closing card on Home). The canvas stays neutral.
- **Tone:** neutral product text for the facts, first person in set places: my own line on Home, Privacy, and the Windows install note.
- **First view:** on a phone, the vertical logo, the line, the button, and no image. On a wide screen, the text and button on the left and a Windows screenshot on the right, with the horizontal logo only in the bar.
- **Screenshots:** plain images with the card corner (14) and a 1 px `divider` border. No drawn phone or window frames.
- **Navigation:** the horizontal logo, Download, What's new and Privacy, then the theme switch. On a phone the links fold behind a menu (a `<details>`, so it works without JavaScript) and the theme switch stays in view.
- **Decoration:** none beyond the four accent-coloured feature icons. The screenshots carry the visuals.
- **Home's order:** first view, What it does (the pinned tour), the other platform's screenshots, how records are kept, the Download card again, the footer. About four phone screens. What's new is a link under the button, not a section.
- **Download's layout:** a card for this device, then "Other downloads" as rows with the SHA-256 in a fold, then install help as folds, Updating, Checking a file by hand. Without JavaScript there's one card per platform. (Stage 7 restyled it: see section 16.)
- **Motion:** the scroll story in [section 8](#motion). I turned down scroll-jacking (a smooth-scroll library): it fights the keyboard, find-in-page and screen readers, and lags on slow phones.
- **Phone versus desktop:** each visitor sees their own platform first: phone screenshots in the tour on a phone, Windows ones on a wide screen, and the other platform in the gallery after it.
- **What's new, Privacy and the 404** (picked in stage 4): one reading column, at most 760 wide and centred like Download. What's new shows every version in full until there are five, then folds all but the newest. Privacy is headings and paragraphs, no cards. The 404 centres its heading, line and two buttons. (Stage 7 restyled What's new and Privacy: see section 16. The 404 stays as it is.)

**Wireframes** (text, as approved before the mockup):

```
HOME, PHONE                          HOME, WIDE
[bar: theme · menu]                  [logo]  Download  What's new  Privacy  [theme]
[vertical logo]  ← hand-off          Headline              ┌──────────────────┐
Headline                             Line                  │ Windows shot     │ sticky,
Line                                 [Download for Windows]│ Overview → Money │ swaps as
[Download for Android]               0.9.0 · 18.1 MB       │ → Debts → Groups │ the parts
0.9.0 · 102.7 MB · smaller file ›    ■ Money …             │ → Life           │ pass
Other downloads ›  New in 0.9.0 ›    ■ Debts …             └──────────────────┘
WHAT IT DOES                         ■ Groups …
┌ phone shot, sticky ┐               ■ Life …
■ Money / Debts / Groups / Life      On your phone too: 3 phone shots
On Windows too: 2 Windows shots      How your records are kept: 4 cards
How your records are kept: 4 cards   [Download Salapiya card]
[Download Salapiya card]             footer
footer

DOWNLOAD (phone; wide is the same at most 760 wide, centred)
Download Salapiya · Version 0.9.0 · Published 15 Dec 2026 · ✓ Signature checked
┌ FOR ANDROID (selection card) ┐   Other downloads: rows, each with
│ [Download for Android]       │   size, Download and a SHA-256 fold
│ Universal APK · smaller ›    │   ⓘ iPhone and Mac: not yet
└──────────────────────────────┘   Installing ▸ Windows ▸ Android
                                   Updating · Checking a file by hand
                                   All releases on GitHub ›
```

**The mockup** is in `mockups/` (`index.html` and `download.html`), plain HTML with `tokens.css` and no packages. `mock.js` stands in for anime.js: it eases each scroll-linked value toward its target every frame, like `onScroll({ sync: 0.25 })`, and stops once everything has settled. A toolbar marked "Mockup" switches the device and rolls the version. The logos, the font, 18 screenshots and 19 icons in `mockups/assets/` are copies from salapiya-app and Google's Material Symbols repository on GitHub, for the mockup only; stage 2 brings in the real ones.

## 16. Decision log

| Date | Decision |
|---|---|
| 16 Dec 2026 | The website is its own repository, React and anime.js, frontend only, on Vercel. It stays current like the app's updater: verified at build, rebuilt on each release, checked again in the browser. |
| 16 Dec 2026 | Its design is worked out with me first, through questions, options and sketches (section 15), before any page is built. |
| 19 Dec 2026 | The nine decisions in section 12: `RAbnza/salapiya-web`, public; `salapiya.vercel.app` to start; Home, Download, What's new, Privacy and a 404; the universal APK on Android's main button; "Not yet, it's planned" for iPhone and Mac; System, Light and Dark; English only; no analytics; layer 3 built. |
| 19 Dec 2026 | Feel: between the app and a landing page, one strong first view and calm cards under it. Purple as the accent only. First person only in set places. |
| 19 Dec 2026 | Home's first view: the vertical logo, the line and the button on a phone, no image; on a wide screen the text left and a sticky Windows screenshot right. Screenshots plain, with the card corner and a hairline. |
| 19 Dec 2026 | Navigation: logo, Download, What's new, Privacy and the theme switch; a menu on a phone. No decoration beyond the four feature icons. |
| 19 Dec 2026 | Home's order: first view, the pinned tour of the four parts, the other platform's screenshots, how records are kept, the Download card again. Download: a card for this device, other files as rows with the SHA-256 in a fold, install help as folds. |
| 19 Dec 2026 | Motion: the scroll story (logo hand-off, pinned tour, the closing card settling), scroll-linked with anime.js `onScroll` smoothing. The page scrolls natively; no scroll-jacking. This replaces section 8's earlier list of where motion is used. |
| 19 Dec 2026 | Home's headline is "Keep track of your money, debts and groups.", not the tagline, because both logo files already carry "Your money, on your terms." |
| 19 Dec 2026 | Sizes in decimal MB ("102.7 MB"). Hashes are the "SHA-256 fingerprint", in a fold. |
| 19 Dec 2026 | The local database is encrypted at 0.9.0 (I confirmed it), so Home and Privacy say "encrypted". salapiya-app's ARCHITECTURE still lists gate G4 as open; its wording is for salapiya-app to settle. |
| 19 Dec 2026 | Every page names me as the developer: "Made by RAbnza" in the footer, linking to my GitHub profile, and my line on Home is signed. |
| 19 Dec 2026 | Stage 1 approved: the decisions, the design in section 15 and the page text in section 9. The mockup stays out of git (`mockups/` is in `.gitignore`). |
| 19 Dec 2026 | Stage 2: the repository and the release data. `docs/WEBSITE_PLAN.md` is tracked in git; CLAUDE.md stays local. |
| 19 Dec 2026 | Geist is the app's own 1.800 file converted to WOFF2 once, not `@fontsource-variable/geist`. |
| 19 Dec 2026 | React Router stays on 7 (7.18.8, maintained) though 8 is out; TypeScript is 6.0.3 for typescript-eslint. A custom `entry.server.tsx` replaces `@react-router/node` and `isbot`. Packages join in the stage that uses them. |
| 19 Dec 2026 | A page can't read a release's files (no CORS on GitHub's download hosts), so layer 3 is the notice only and the version roll is dropped. |
| 19 Dec 2026 | The Content-Security-Policy goes into each page as a `<meta>` tag with its inline scripts' hashes, written after the build by `scripts/csp.mjs`; `vercel.json` adds `frame-ancestors`. Vercel serves the static output with no framework preset. |
| 19 Dec 2026 | My line on Home: "I built Salapiya to keep my money, my debts and the bills I share in one place, on my own phone and PC." |
| 19 Dec 2026 | Stage 3: Home and Download, the bar, the skip link and the footer, the favicons and the social preview. Home is the stacked layout for now; the scroll story comes with anime.js in stage 4. |
| 19 Dec 2026 | The platform pick is one small inline script in `<head>` that sets `data-platform` on `<html>`; CSS then hides the other platforms' options. The same script puts back the theme. Nothing flashes, React doesn't have to agree with it, and without JavaScript every option shows. |
| 19 Dec 2026 | Home's buttons link the files themselves, from the checked release; "Other downloads" leads to Download. On Download, the card's smaller-file link is the arm64 file too. (The mockup pointed them at Download only because it had no real files.) |
| 19 Dec 2026 | On a wide screen, Home's stacked layout puts the four parts in two columns under the first view, each with its Windows screenshot. The mockup's reduced-motion view kept them in the narrow left column with nothing beside them. |
| 19 Dec 2026 | Styles sit in CSS cascade layers (base, ui, components, page), declared at the top of every stylesheet, because React Router doesn't load route styles after the shared ones. The show and hide rules for the theme and the platform stay outside the layers so they always win. |
| 19 Dec 2026 | Screenshots come from salapiya-app at the release's tag, as AVIF and WebP, with their alt text in `src/content/screenshots.json`. `jsdom` joins the tests for Testing Library. |
| 19 Dec 2026 | Stage 4: What's new, Privacy, the 404, and Home's motion with anime.js. |
| 19 Dec 2026 | Privacy › Backups says what 0.9.0's backup holds and doesn't, and that it's encrypted with a recovery secret only the person who made it keeps: without it nobody can open the backup, me included. |
| 19 Dec 2026 | What's new shows every version in full while there are four or fewer; from five on, only the newest is open and the older ones are folds. Privacy is a plain reading column. The 404 has two centred buttons, Download Salapiya first. |
| 19 Dec 2026 | anime.js stays on 4 (4.5.0) though 5 is out. What's new reads the notes files with its own few lines, not a markdown package. |
| 19 Dec 2026 | The head script adds `motion` to `<html>` when motion may run, so Home is laid out for the scroll story from the first paint. The scroll story's geometry (sync, hand-off, tour scale, reading line, part heights) joins the motion tokens in `tokens.css`. |
| 19 Dec 2026 | The 404 is a `*` route, prerendered as `/404` and moved to `404.html` in `react-router.config.ts`'s `buildEnd`. |
| 20 Dec 2026 | A redesign after looking at stage 4: the screenshots took over Home (whole Windows shots too small to read, phone shots two screens tall), the sections ran together on one grey background, the spacing was uneven (half an empty screen under the first view on a wide monitor), and the scroll story felt like a template. |
| 20 Dec 2026 | Direction: product in focus. Fewer, larger, readable pieces of the app; full-width bands that alternate canvas and surface; bigger headings and one spacing scale for sections. Every section stays. |
| 20 Dec 2026 | Screenshots: cropped details. Each part shows the one card that matters, cropped from the real screenshot at the build and shown large enough to read; the first view keeps one whole Windows shot. |
| 20 Dec 2026 | Motion: grand, scroll-driven scenes with anime.js. Home is a few full-screen scenes; each holds still while the scroll drives its sequence, and the page snaps to the next scene with CSS scroll snap (the browser's own scrolling, never scroll-jacking). The first view's moment zooms into the Windows Overview's Available money card, which becomes the Money scene. Reduced motion, no JavaScript and short windows keep a stacked page. This replaces the stage 1 scroll story. |
| 20 Dec 2026 | After the mockup of those picks I dropped the crops and the zoom. Every part looked the same (a card and a phone crop, each showing the same numbers), and blowing up small crops blurred them. Instead: **one window, in use.** One big Windows window holds still while I scroll, and its screen changes Overview, Money, Debts, Groups, Life; the sidebar is the same in every screenshot, so it looks like the app being used. The phone does the same on a phone. Screenshots are only ever shown at their own size or smaller. |
| 20 Dec 2026 | Opening move: **the window grows to fill the screen**, from beside the headline, then moves aside for the four parts. It replaces the zoom into Available money. |
| 20 Dec 2026 | I built this straight into the site instead of a second mockup, and checked it with screenshots of the built pages. Screenshots are now converted at their full size and higher quality. |
| 20 Dec 2026 | Smoother scrolling. The scenes glide longer after the scroll (`sync` 0.25 to 0.12), every change gets most of a stage of scroll, and a bar under each part's name fills as I scroll through it, so I can see how far the next part is. The snap is gone: it jumped whole scenes at once, which made the changes look rushed, and Chrome pulled short scrolls back. |
| 20 Dec 2026 | The closing card was too plain (centred text on a flat tint). It's now a scene like the others: two columns, the download and my note left-aligned on one side, a Windows window and a phone rising out of the card's edge on the other. The card no longer settles on the spring; it comes together with the scroll. |
| 20 Dec 2026 | Page changes swipe instead of cutting: view transitions on every link between pages, left when going further along the bar, right when going back, with the bar held still. Reduced motion turns them off. |
| 20 Dec 2026 | Home's first view on a wide screen was plain. **The name leads** now: the horizontal logo, with the app's tagline in it, is the heading; the phone keeps the stacked logo. The old headline "Keep track of your money, debts and groups." became a shorter line under it. |
| 20 Dec 2026 | The footer was a row of underlined links. It's now **a band with the logo and two link columns** (Site, On GitHub), with "Made by RAbnza" and the no-cookies line underneath. |
| 20 Dec 2026 | Every page's text rewritten in my own plain voice, because parts read like an AI wrote them. The rule is in section 9. |
| 20 Dec 2026 | The big logo in the first view didn't look good and the bold text was too large on both phone and Windows. Now **the name is in the sentence**: a small "Free for Windows and Android" pill, then one smaller heading (24 px on a phone, 36 px from 600 px wide) with "Salapiya" in purple. No logo there, so the bar's logo shows from the start and the logo hand-off is gone. The footer is centred on phones. |
| 20 Dec 2026 | The logo back in the first view, but small: the mark alone at 64 px above the pill. The stacked logo carries the tagline, which is unreadable at that size, and the name is already in the heading. |
| 20 Dec 2026 | Stage 5, staying current. Layer 3's notice sits **by the download button** (Home's first view and closing section, and Download), in the information notice style, rather than a band under the bar or a floating card: it's where people look before downloading. A visit asks GitHub once; a tab left open asks again after an hour with the ETag. |
| 20 Dec 2026 | The Deploy Hook workflow for salapiya-app is written out in section 10 with its four setup steps. It isn't added to salapiya-app from here; it waits for the Vercel project. |
| 20 Dec 2026 | Live: main pushed to `RAbnza/salapiya-web`, the Vercel project `salapiya` deployed to production at `salapiya.vercel.app` (pages 200, the 404 answers 404, headers and the CSP in place, 0.9.0's three files linked). The Deploy Hook `salapiya-app release` is in salapiya-app as `VERCEL_DEPLOY_HOOK_URL`, the workflow is merged there, and its first run by hand was green. |
| 20 Dec 2026 | Stage 6 checks from here on the live site: every page and the 404 answer as they should, with no console errors or CSP blocks, and only the site and GitHub's API are asked. The three 0.9.0 files linked from the live Download page match `SHA256SUMS.txt` and the page's fingerprints. |
| 20 Dec 2026 | Section 10's item 5 moves from the notes file to the GitHub release's text, because the notes are plain text with no links. Restyling Download, What's new and Privacy to Home's look, with some minor fixes, is its own stage after launch. |
| 20 Dec 2026 | Stage 7's first fixes. The theme switch's half-and-half circle didn't say which theme was on, so it now shows **a laptop for System, a sun for Light and a moon for Dark**. And an **opening** plays on a visit's first page: the logo rises in, a bar fills, the screen lifts away. It's skippable by any input, never replays on a reload or the logo, and is off with reduced motion, without JavaScript or in a short window (section 8). |
| 20 Dec 2026 | Stage 7's restyle picks. **Download: my device leads**: a first view like Home's with the download for the device I'm on beside its screenshot, the other platforms as smaller cards under it, then other downloads and the install help. **What's new: a timeline**: a line with a dot and date per version, the newest open with a "Latest" pill. **Privacy: topics with icons**: a short summary, then each topic as a row with an icon, in alternating bands. **Motion: arrive on scroll**: each section rises and fades in once as it scrolls in, tied to the scroll like Home's lower sections; nothing holds the page. |
| 20 Dec 2026 | Stage 7's restyle built. Download: Windows leads before Android when both show, and the other files are grouped in a card per platform. What's new: older versions now fold as soon as there's more than one (it was from five), because the timeline shows them as dots and dates. Privacy's heading is now the one-line summary, with "Privacy" in the pill. Six icons added: android, desktop_windows, settings_backup_restore, language, update, verified_user. |
| 20 Dec 2026 | Stage 6 closed. My manual checks on devices are done, and salapiya-app has items 2 to 5 (merged as #9): the invite page and the README link the site, OPERATIONS_AND_RELEASE has "The website", and its release checklist ends each release's text with "Install help: https://salapiya.vercel.app/download", from the release after 0.9.0. Every stage in section 11 is built. |
