// Every page on the built site (plan §13): without JavaScript, per platform, with axe in light,
// dark and high contrast, and with nothing fetched from anywhere but the site and GitHub. Then
// Home's scenes: reduced motion and short windows keep the stacked page, still; otherwise the
// window grows without blurring, the part bars show how far the next part is, and each scene
// is whole once it reaches the bar.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { Release } from "../src/release";

const release = JSON.parse(
  readFileSync(new URL("../src/generated/release.json", import.meta.url), "utf8"),
) as Release;
const file = (name: string | null) => {
  const found = release.files.find((f) => f.name === name);
  if (!found) throw new Error(`No file ${name} in release.json`);
  return found;
};
const windows = file(release.pick.windows);
const android = file(release.pick.android);
const androidSmall = file(release.pick.androidSmall);

/** The pages that link the release's files. */
const FILE_PAGES = ["/", "/download"];
/** A path that isn't a page: the server answers 404 with 404.html. */
const MISSING = "/no-such-page";
const PAGES = [...FILE_PAGES, "/whats-new", "/privacy", MISSING];

const UA = {
  windows:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  android:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  iphone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  linux:
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};
const PHONE = { width: 390, height: 844 };
const WIDE = { width: 1366, height: 900 };

// Layer 3 asks GitHub for the latest release. Tests never reach the real GitHub: every page
// gets GitHub's saved 0.9.0 answer, retagged as the release the site was built from, unless a
// test answers otherwise.
const LATEST_URL = "https://api.github.com/repos/RAbnza/salapiya-app/releases/latest";
const saved090 = JSON.parse(
  readFileSync(new URL("../scripts/fixtures/0.9.0/latest.json", import.meta.url), "utf8"),
) as Record<string, unknown>;
const answerFor = (tag: string) => ({
  ...saved090,
  tag_name: tag,
  html_url: `https://github.com/RAbnza/salapiya-app/releases/tag/${tag}`,
});
const [major, minor, patch] = release.version.split(".").map(Number) as [number, number, number];
const NEWER = `${major}.${minor}.${patch + 1}`;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Expose-Headers": "ETag" };

async function githubAnswers(page: Page, answer: "same" | "newer" | "rate limited" | "offline") {
  await page.unroute(LATEST_URL);
  await page.route(LATEST_URL, (route) => {
    if (answer === "offline") return route.abort("internetdisconnected");
    if (answer === "rate limited") {
      return route.fulfill({
        status: 403,
        headers: CORS,
        json: { message: "API rate limit exceeded" },
      });
    }
    const tag = answer === "newer" ? `salapiya-v${NEWER}` : release.tag;
    return route.fulfill({ headers: { ...CORS, ETag: 'W/"test"' }, json: answerFor(tag) });
  });
}

test.beforeEach(async ({ page }) => {
  await githubAnswers(page, "same");
  // The opening plays once per visit; every test but its own starts as if it had played.
  await page.addInitScript(() => sessionStorage.setItem("salapiya.opening", "seen"));
});

/** The visible links to `url` on the page. */
const visibleLinks = (page: Page, url: string) => page.locator(`a[href="${url}"]:visible`);
const visibleButton = (page: Page, name: string) =>
  page.getByRole("link", { name, exact: true }).locator("visible=true");

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const path of FILE_PAGES) {
    test(`${path} still links every file`, async ({ page }) => {
      await page.goto(path);
      for (const f of release.files) {
        await expect(visibleLinks(page, f.url).first()).toBeVisible();
      }
      // Both platforms, no main button, and no iPhone note.
      await expect(visibleButton(page, "Download for Android").first()).toBeVisible();
      await expect(visibleButton(page, "Download for Windows").first()).toBeVisible();
      await expect(page.getByRole("button", { name: /^Theme:/ })).toBeHidden();
    });
  }

  test("/download shows one card per platform and every fingerprint", async ({ page }) => {
    await page.goto("/download");
    await expect(page.getByRole("heading", { name: "Android 7.0 or later" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Windows 11, 64-bit (x64)" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Not yet" })).toBeHidden();
    for (const f of release.files) {
      await expect(page.getByText(f.sha256)).toBeAttached();
    }
  });

  test("/ is the stacked page: nothing pinned, each part with its own screenshot", async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/");
    await expectStacked(page);
  });

  test("/whats-new shows every version's notes, newest first", async ({ page }) => {
    await page.goto("/whats-new");
    const headings = page.getByRole("heading", { level: 2 });
    await expect(headings).toHaveCount(release.history.length);
    await expect(headings.first()).toHaveText(new RegExp(`^${release.history[0]?.version} · `));
    await expect(page.getByRole("link", { name: "Older releases on GitHub" })).toBeVisible();
  });

  test("/privacy shows its five sections", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText([
      "On your device",
      "If you connect Google",
      "Backups",
      "App lock",
      "This website",
    ]);
  });

  test("a missing page answers 404, with the way to Download and Home", async ({ page }) => {
    const response = await page.goto(MISSING);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page doesn't exist");
    await expect(page.getByRole("link", { name: "Download Salapiya" })).toHaveAttribute(
      "href",
      "/download",
    );
    await expect(page.getByRole("link", { name: "Go to Home" })).toHaveAttribute("href", "/");
  });

  test("the phone menu opens without JavaScript", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/");
    await page.locator("summary", { hasText: "Menu" }).click();
    const bar = page.getByRole("banner");
    await expect(bar.getByRole("link", { name: "Privacy" }).locator("visible=true")).toBeVisible();
  });
});

test.describe("the main button for each platform", () => {
  test.describe("Windows", () => {
    test.use({ userAgent: UA.windows, viewport: WIDE });

    test("Home offers the Windows setup", async ({ page }) => {
      await page.goto("/");
      const main = visibleButton(page, "Download for Windows");
      await expect(main).toHaveCount(2); // the first view and the closing scene
      await expect(main.first()).toHaveAttribute("href", windows.url);
      await expect(visibleButton(page, "Download for Android")).toHaveCount(0);
      await expect(
        page.getByText("isn't on iPhone or Mac yet").locator("visible=true"),
      ).toHaveCount(0);
    });

    test("Download shows the Windows card and lists the APKs below", async ({ page }) => {
      await page.goto("/download");
      await expect(page.getByRole("heading", { name: "Windows 11, 64-bit (x64)" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Android 7.0 or later" })).toBeHidden();
      await expect(visibleLinks(page, windows.url)).toHaveCount(1);
      await expect(visibleLinks(page, android.url)).toHaveCount(1);
      await expect(visibleLinks(page, androidSmall.url)).toHaveCount(1);
      await expect(page.getByRole("note")).toContainText("no iPhone or Mac version yet");
    });
  });

  test.describe("Android", () => {
    test.use({ userAgent: UA.android, viewport: PHONE, isMobile: true, hasTouch: true });

    test("Home offers the universal APK, with the smaller arm64 one beside it", async ({
      page,
    }) => {
      await page.goto("/");
      const main = visibleButton(page, "Download for Android");
      await expect(main).toHaveCount(2);
      await expect(main.first()).toHaveAttribute("href", android.url);
      await expect(visibleButton(page, "Download for Windows")).toHaveCount(0);
      await expect(
        page.getByRole("link", { name: /Smaller file for newer phones/ }),
      ).toHaveAttribute("href", androidSmall.url);
    });

    test("Download shows the Android card", async ({ page }) => {
      await page.goto("/download");
      await expect(page.getByRole("heading", { name: "Android 7.0 or later" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Windows 11, 64-bit (x64)" })).toBeHidden();
      // The universal APK is on the card, so its row is left out; the others stay.
      await expect(visibleLinks(page, android.url)).toHaveCount(1);
      await expect(visibleLinks(page, windows.url)).toHaveCount(1);
      await expect(visibleLinks(page, androidSmall.url)).toHaveCount(2);
    });
  });

  test.describe("iPhone", () => {
    test.use({ userAgent: UA.iphone, viewport: PHONE, isMobile: true, hasTouch: true });

    test("Home says it isn't there yet, with no main button", async ({ page }) => {
      await page.goto("/");
      await expect(
        page.getByText("There's no iPhone or Mac version yet, but I plan to make one. For now"),
      ).toBeVisible();
      await expect(visibleButton(page, "Download for Android")).toHaveCount(0);
      await expect(visibleButton(page, "Download for Windows")).toHaveCount(0);
      await expect(page.getByRole("link", { name: "Other downloads" }).first()).toBeVisible();
    });

    test("Download says Not yet and still lists every file", async ({ page }) => {
      await page.goto("/download");
      await expect(page.getByRole("heading", { name: "Not yet" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Android 7.0 or later" })).toBeHidden();
      await expect(page.getByRole("heading", { name: "Windows 11, 64-bit (x64)" })).toBeHidden();
      for (const f of release.files) await expect(visibleLinks(page, f.url)).toHaveCount(1);
      await expect(page.getByRole("note")).toBeHidden();
    });
  });

  test.describe("Linux", () => {
    test.use({ userAgent: UA.linux, viewport: WIDE });

    test("Home shows both platforms, with no main button", async ({ page }) => {
      await page.goto("/");
      await expect(visibleButton(page, "Download for Android")).toHaveCount(2);
      await expect(visibleButton(page, "Download for Windows")).toHaveCount(2);
    });
  });
});

test.describe("accessibility (axe)", () => {
  const modes = [
    { name: "light", colorScheme: "light", contrast: "no-preference" },
    { name: "dark", colorScheme: "dark", contrast: "no-preference" },
    { name: "light, high contrast", colorScheme: "light", contrast: "more" },
    { name: "dark, high contrast", colorScheme: "dark", contrast: "more" },
  ] as const;

  for (const path of PAGES) {
    for (const viewport of [PHONE, WIDE]) {
      for (const mode of modes) {
        test(`${path} at ${viewport.width} px, ${mode.name}`, async ({ page }) => {
          await page.setViewportSize(viewport);
          await page.emulateMedia({ colorScheme: mode.colorScheme, contrast: mode.contrast });
          await page.goto(path);
          // Open every fold, so the fingerprints and install steps are checked too.
          await page.evaluate(() => {
            for (const d of document.querySelectorAll("details")) d.open = true;
          });
          const results = await new AxeBuilder({ page }).analyze();
          expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
        });
      }
    }
  }

  test("the theme switch's Dark choice passes too, and survives a reload", async ({ page }) => {
    await page.goto("/download");
    const button = page.getByRole("button", { name: /^Theme:/ });
    await button.click();
    await button.click();
    await expect(button).toHaveAccessibleName("Theme: Dark. Change theme");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
});

test.describe("requests", () => {
  for (const path of PAGES) {
    for (const viewport of [PHONE, WIDE]) {
      test(`${path} at ${viewport.width} px asks nothing of anyone but the site and GitHub`, async ({
        page,
        baseURL,
      }) => {
        const allowed = [new URL(baseURL ?? "").origin, "https://api.github.com"];
        const elsewhere: string[] = [];
        const problems: string[] = [];
        page.on("request", (request) => {
          const url = request.url();
          if (url.startsWith("data:")) return;
          if (!allowed.includes(new URL(url).origin)) elsewhere.push(url);
        });
        page.on("console", (message) => {
          // The missing page's own 404 answer is the one error that belongs there.
          const own = path === MISSING && message.location().url.endsWith(MISSING);
          if (message.type() === "error" && !own) problems.push(message.text());
        });
        page.on("pageerror", (error) => problems.push(error.message));

        await page.setViewportSize(viewport);
        await page.goto(path, { waitUntil: "networkidle" });
        // Scroll to the end so every lazy screenshot loads.
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
            window.scrollTo(0, y);
            await new Promise((resolve) => setTimeout(resolve, 50));
          }
        });
        await page.waitForLoadState("networkidle");

        expect(elsewhere).toEqual([]);
        // No CSP violation and no hydration error.
        expect(problems).toEqual([]);
      });
    }
  }

  test("only the shown theme's screenshots download", async ({ page }) => {
    const images: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "image") images.push(request.url());
    });
    await page.setViewportSize(WIDE);
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    });
    await page.waitForLoadState("networkidle");
    const shots = images.filter((url) => /\/(android|windows)-(light|dark)-/.test(url));
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.filter((url) => url.includes("-light-"))).toEqual([]);
    expect(images.some((url) => url.includes("_on_light"))).toBe(false);
  });
});

/** Home as the stacked page: no `motion` class, no pinned phone, each part's own screenshot. */
async function expectStacked(page: Page) {
  await expect(page.locator("html")).not.toHaveClass(/(^|\s)motion(\s|$)/);
  await expect(page.locator("[data-device]")).toBeHidden();
  await expect(page.locator("[data-part] img:visible")).toHaveCount(4);
}

/** Walks to the end of the page and back, the way a reader would. */
async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 3) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    window.scrollTo(0, 0);
  });
}

/** Scrolls the story to `stages` screens past its start. */
async function scrollStory(page: Page, stages: number) {
  await page.evaluate((k) => {
    const bar = document.querySelector("header")?.offsetHeight ?? 0;
    window.scrollTo(0, Math.round(k * (window.innerHeight - bar)));
  }, stages);
}

/** Elements anything has moved or faded: an inline transform or opacity. */
const moved = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[style]")]
      .filter((el) => el.style.transform || el.style.opacity)
      .map((el) => el.outerHTML.slice(0, 80)),
  );

const opacityOf = (locator: Locator) => locator.evaluate((el) => getComputedStyle(el).opacity);

test.describe("Home's motion", () => {
  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    for (const [size, viewport] of [
      ["phone", PHONE],
      ["wide", WIDE],
    ] as const) {
      test(`Home stays stacked and still (${size})`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.goto("/", { waitUntil: "networkidle" });
        await scrollThrough(page);
        await page.waitForTimeout(500);
        await expectStacked(page);
        expect(await moved(page)).toEqual([]);
        // The bar's logo is there from the start.
        await expect(page.locator("header img:visible")).toHaveCSS("opacity", "1");
      });
    }
  });

  test("a window under 560 tall keeps the stacked page too", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 500 });
    await page.goto("/", { waitUntil: "networkidle" });
    await scrollThrough(page);
    await page.waitForTimeout(500);
    await expectStacked(page);
    expect(await moved(page)).toEqual([]);
  });

  test("the first view's links take the clicks, not the tour waiting unseen under them", async ({
    page,
  }) => {
    for (const viewport of [PHONE, WIDE]) {
      await page.setViewportSize(viewport);
      await page.goto("/", { waitUntil: "networkidle" });
      const covered = await page.locator("[data-intro] a:visible").evaluateAll((links) =>
        links
          .filter((a) => {
            const box = a.getBoundingClientRect();
            const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
            return !a.contains(hit);
          })
          .map((a) => a.textContent),
      );
      expect(covered).toEqual([]);
    }
    await page.getByRole("link", { name: /^New in / }).click();
    await expect(page).toHaveURL(/\/whats-new$/);
  });

  test("Home scrolls freely: a short scroll is never pulled back", async ({ page }) => {
    await page.setViewportSize(WIDE);
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveCSS("scroll-snap-type", "none");
    await page.mouse.move(WIDE.width / 2, WIDE.height / 2);
    await page.mouse.wheel(0, 150);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(150);
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => window.scrollY)).toBe(150);
  });

  test("on a phone, the phone rises and its screen follows the part", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveClass(/(^|\s)motion(\s|$)/);
    const screens = page.locator("[data-device] > *");
    await expect(page.locator("[data-device]")).toBeVisible();
    await expect(page.locator("[data-part] img:visible")).toHaveCount(0);
    // The bar's logo is there from the start: the first view has no logo of its own.
    await expect(page.locator("header img:visible")).toHaveCSS("opacity", "1");

    // Debts, where the page settles: its screen is the one on top.
    await scrollStory(page, 3.05);
    await expect.poll(() => opacityOf(screens.nth(1)), { timeout: 5000 }).toBe("1");
    expect(await opacityOf(screens.nth(2))).toBe("0");

    // Debts' bar is part full, Money's full and Life's empty: how far the next part is.
    const fill = (i: number) =>
      page
        .locator("[data-step-fill]")
        .nth(i)
        .evaluate((el) => el.getBoundingClientRect().width / (el.parentElement?.clientWidth ?? 1));
    await expect.poll(() => fill(0), { timeout: 5000 }).toBeGreaterThan(0.99);
    await expect.poll(() => fill(1), { timeout: 5000 }).toBeGreaterThan(0.5);
    expect(await fill(1)).toBeLessThan(0.99);
    expect(await fill(3)).toBeLessThan(0.01);

    // Scrolling back reverses it.
    await scrollStory(page, 0);
    await expect.poll(() => opacityOf(screens.nth(1)), { timeout: 5000 }).toBe("0");
  });

  test("wide, the window grows from the first view and is never shown past its own size", async ({
    page,
  }) => {
    await page.setViewportSize(WIDE);
    await page.goto("/", { waitUntil: "networkidle" });
    const win = page.locator("[data-window]");
    const art = await page.locator("[data-hero-art]").boundingBox();
    const width = async () => (await win.boundingBox())?.width ?? 0;
    expect(Math.abs((await width()) - (art?.width ?? 0))).toBeLessThan(2);

    await scrollStory(page, 1);
    await expect.poll(width, { timeout: 5000 }).toBeGreaterThan((art?.width ?? 0) * 1.4);
    // Every screenshot on screen is drawn at its own size or smaller, so it stays sharp.
    const upscaled = await page.evaluate(() =>
      [...document.querySelectorAll("img")]
        .filter((img) => img.complete && img.naturalWidth > 0 && img.getClientRects().length > 0)
        .filter((img) => img.getBoundingClientRect().width > img.naturalWidth + 1)
        .map((img) => img.currentSrc),
    );
    expect(upscaled).toEqual([]);

    // Groups: the window has moved aside and shows Groups.
    await scrollStory(page, 4.05);
    const screens = page.locator("[data-window] > *");
    await expect.poll(() => opacityOf(screens.nth(3)), { timeout: 5000 }).toBe("1");
    expect(await opacityOf(screens.nth(4))).toBe("0");
  });

  test("each section under it waits hidden from the first load, so nothing shows then replays", async ({
    page,
  }) => {
    for (const viewport of [PHONE, WIDE]) {
      await page.setViewportSize(viewport);
      await page.goto("/", { waitUntil: "networkidle" });
      const visible = await page.locator("[data-scene]:visible").evaluateAll((scenes) =>
        scenes.flatMap((scene) =>
          [...scene.querySelectorAll<HTMLElement>("[data-scene-head], [data-gallery] > *")]
            .filter((item) => item.getClientRects().length > 0)
            .filter((item) => getComputedStyle(item).opacity !== "0")
            .map((item) => item.outerHTML.slice(0, 80)),
        ),
      );
      expect(visible).toEqual([]);
    }
  });

  test("each section under it is whole once it reaches the bar", async ({ page }) => {
    for (const viewport of [PHONE, WIDE]) {
      await page.setViewportSize(viewport);
      await page.goto("/", { waitUntil: "networkidle" });
      const scenes = page.locator("[data-scene]:visible");
      for (let i = 0; i < (await scenes.count()); i++) {
        await scenes.nth(i).evaluate((el) => {
          const bar = document.querySelector("header")?.offsetHeight ?? 0;
          window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - bar);
        });
        await expect
          .poll(
            () =>
              scenes
                .nth(i)
                .evaluate((el) =>
                  [...el.querySelectorAll<HTMLElement>("[data-scene-head], [data-gallery] > *")]
                    .filter((item) => item.getClientRects().length > 0)
                    .every((item) => getComputedStyle(item).opacity === "1"),
                ),
            { timeout: 5000 },
          )
          .toBe(true);
      }
    }
  });
});

test.describe("turning the page", () => {
  test("a link to another page swipes, forward or back by the bar's order", async ({ page }) => {
    await page.setViewportSize(WIDE);
    await page.goto("/download", { waitUntil: "networkidle" });
    // Count the view transitions the links start.
    await page.evaluate(() => {
      const counted = window as unknown as { turns: number };
      counted.turns = 0;
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = ((update: ViewTransitionUpdateCallback) => {
        counted.turns++;
        return start(update);
      }) as typeof document.startViewTransition;
    });
    const nav = page.locator("nav[aria-label=Main]:visible");

    await nav.getByRole("link", { name: "What's new" }).click();
    await expect(page).toHaveURL(/\/whats-new$/);
    await expect(page.locator("html")).toHaveAttribute("data-turn", "forward");

    await nav.getByRole("link", { name: "Download" }).click();
    await expect(page).toHaveURL(/\/download$/);
    await expect(page.locator("html")).toHaveAttribute("data-turn", "back");
    expect(await page.evaluate(() => (window as unknown as { turns: number }).turns)).toBe(2);
  });
});

test.describe("a release newer than the page (layer 3)", () => {
  const notice = (page: Page) =>
    page.getByText(`Salapiya ${NEWER} is out.`).locator("visible=true");

  test("the same release as the page: nothing shows, and a visit asks GitHub once", async ({
    page,
  }) => {
    const asked: string[] = [];
    page.on("request", (request) => {
      if (request.url() === LATEST_URL) asked.push(request.method());
    });
    await page.setViewportSize(WIDE);
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: "Download", exact: true }).first().click();
    await expect(page).toHaveURL(/\/download$/);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText(/ is out\./)).toHaveCount(0);
    expect(asked.filter((method) => method === "GET")).toHaveLength(1);
  });

  for (const viewport of [PHONE, WIDE]) {
    test(`a newer one, at ${viewport.width} px: the notice by the button, the links unchanged`, async ({
      page,
    }) => {
      await githubAnswers(page, "newer");
      await page.setViewportSize(viewport);
      await page.goto("/", { waitUntil: "networkidle" });
      // Home has two download spots, the first view and the closing section: both say it.
      await expect(notice(page)).toHaveCount(2);
      const link = page
        .getByRole("link", { name: `Get ${NEWER} on GitHub` })
        .locator("visible=true");
      await expect(link.first()).toHaveAttribute(
        "href",
        `https://github.com/RAbnza/salapiya-app/releases/tag/salapiya-v${NEWER}`,
      );
      // Home's main button still offers the built, checked file.
      await expect(visibleLinks(page, windows.url).first()).toBeVisible();

      await page.goto("/download", { waitUntil: "networkidle" });
      await expect(notice(page)).toHaveCount(1);
      await expect(visibleLinks(page, windows.url)).toHaveCount(1);
    });
  }

  for (const answer of ["offline", "rate limited"] as const) {
    test(`GitHub ${answer}: nothing shows`, async ({ page }) => {
      await githubAnswers(page, answer);
      await page.goto("/download", { waitUntil: "networkidle" });
      await expect(page.getByText(/ is out\./)).toHaveCount(0);
      await expect(visibleLinks(page, windows.url)).toHaveCount(1);
    });
  }

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("nothing asks GitHub", async ({ page }) => {
      let asked = 0;
      page.on("request", (request) => {
        if (request.url() === LATEST_URL) asked++;
      });
      await page.goto("/", { waitUntil: "networkidle" });
      await page.goto("/download", { waitUntil: "networkidle" });
      expect(asked).toBe(0);
    });
  });

  const modes = [
    { name: "light", colorScheme: "light", contrast: "no-preference" },
    { name: "dark", colorScheme: "dark", contrast: "no-preference" },
    { name: "light, high contrast", colorScheme: "light", contrast: "more" },
    { name: "dark, high contrast", colorScheme: "dark", contrast: "more" },
  ] as const;
  for (const path of FILE_PAGES) {
    for (const mode of modes) {
      test(`axe with the notice: ${path}, ${mode.name}`, async ({ page }) => {
        await githubAnswers(page, "newer");
        await page.setViewportSize(PHONE);
        await page.emulateMedia({ colorScheme: mode.colorScheme, contrast: mode.contrast });
        await page.goto(path, { waitUntil: "networkidle" });
        await expect(notice(page)).toHaveCount(path === "/" ? 2 : 1);
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
      });
    }
  }
});

test.describe("the opening", () => {
  const isOpening = (page: Page) =>
    page.evaluate(() => document.documentElement.classList.contains("opening"));

  test("plays on a visit's first page, then not on a reload, a page change or the logo", async ({
    browser,
  }) => {
    const page = await browser.newPage({ viewport: WIDE });
    await githubAnswers(page, "same");
    await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(await isOpening(page)).toBe(true);
    await expect(page.locator("[data-opening]")).toBeVisible();
    // It plays and goes by itself.
    await expect.poll(() => isOpening(page), { timeout: 5000 }).toBe(false);
    await expect(page.locator("[data-opening]")).toBeHidden();

    await page.reload({ waitUntil: "domcontentloaded" });
    expect(await isOpening(page)).toBe(false);
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Download" })
      .click();
    await page.getByRole("link", { name: "Salapiya, home" }).first().click();
    await expect(page).toHaveURL(/\/$/);
    expect(await isOpening(page)).toBe(false);
    await page.close();
  });

  test("never holds a click: one during it goes straight to the page", async ({ browser }) => {
    const page = await browser.newPage({ viewport: WIDE });
    await githubAnswers(page, "same");
    await page.goto("/", { waitUntil: "domcontentloaded" });
    // While the opening covers the page, click a link in the bar under it.
    await expect(page.locator("[data-opening]")).toBeVisible();
    expect(await isOpening(page)).toBe(true);
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Privacy" })
      .click();
    await expect(page).toHaveURL(/\/privacy$/);
    expect(await isOpening(page)).toBe(false);
    await page.close();
  });

  test("never shows with reduced motion or without JavaScript", async ({ browser }) => {
    const reduced = await browser.newPage({ reducedMotion: "reduce" });
    await reduced.goto("/", { waitUntil: "domcontentloaded" });
    expect(await isOpening(reduced)).toBe(false);
    await expect(reduced.locator("[data-opening]")).toBeHidden();
    await reduced.close();

    const context = await browser.newContext({ javaScriptEnabled: false });
    const plain = await context.newPage();
    await plain.goto("/");
    await expect(plain.locator("[data-opening]")).toBeHidden();
    await context.close();
  });
});

test.describe("the other pages' arrivals", () => {
  const opacities = (page: Page) =>
    page
      .locator("[data-arrive]:visible")
      .evaluateAll((parts) => parts.map((part) => Number(getComputedStyle(part).opacity)));

  for (const path of ["/download", "/whats-new", "/privacy"]) {
    test(`${path}: the first screen is whole, the rest comes in as it scrolls in`, async ({
      page,
    }) => {
      await page.setViewportSize(WIDE);
      await page.goto(path, { waitUntil: "networkidle" });
      // Whatever starts on screen is never hidden.
      const onScreen = await page
        .locator("[data-arrive]:visible")
        .evaluateAll((parts) =>
          parts
            .filter((part) => part.getBoundingClientRect().top < window.innerHeight)
            .map((part) => Number(getComputedStyle(part).opacity)),
        );
      expect(onScreen.every((o) => o === 1)).toBe(true);
      await expect.poll(async () => (await opacities(page)).some((o) => o < 1)).toBe(true);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      // The scroll smoothing eases into the end, so "whole" is within a hair of 1.
      await expect
        .poll(async () => (await opacities(page)).every((o) => o > 0.99), { timeout: 10_000 })
        .toBe(true);
    });
  }

  test("reduced motion shows every part at once", async ({ browser }) => {
    const page = await browser.newPage({ viewport: WIDE, reducedMotion: "reduce" });
    await githubAnswers(page, "same");
    await page.goto("/privacy", { waitUntil: "networkidle" });
    expect((await opacities(page)).every((o) => o === 1)).toBe(true);
    await page.close();
  });
});

test.describe("the theme switch", () => {
  test("shows what it follows: a laptop for System, a sun for Light, a moon for Dark", async ({
    page,
  }) => {
    await page.goto("/download");
    const button = page.getByRole("button", { name: /^Theme:/ });
    const icon = () => button.locator("svg path").getAttribute("d");
    const seen: (string | null)[] = [];
    for (const name of ["System", "Light", "Dark"]) {
      await expect(button).toHaveAccessibleName(`Theme: ${name}. Change theme`);
      seen.push(await icon());
      await button.click();
    }
    expect(new Set(seen).size).toBe(3);
  });
});
