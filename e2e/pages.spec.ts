// Every page on the built site (plan §13): without JavaScript, per platform, with axe in light,
// dark and high contrast, and with nothing fetched from anywhere but the site and GitHub. Then
// Home's motion: reduced motion and short windows keep the stacked page, still.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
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
    await expectStacked(page, "phone");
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
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page isn't here");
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
      await expect(main).toHaveCount(2); // the first view and the closing card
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
      await expect(page.getByRole("note")).toContainText("iPhone and Mac");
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
        page.getByRole("link", { name: /Smaller file for most recent phones/ }),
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
        page.getByText("Salapiya isn't on iPhone or Mac yet. It's planned. For now it runs"),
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

/** Home as the stacked page: no `motion` class, no pinned column, each part's own screenshot. */
async function expectStacked(page: Page, size: "phone" | "wide") {
  await expect(page.locator("html")).not.toHaveClass(/(^|\s)motion(\s|$)/);
  await expect(page.locator("[data-layers]").first()).toBeHidden();
  const own = page.locator("[data-tour-anchor=part] img:visible");
  await expect(own).toHaveCount(4);
  if (size === "phone") await expect(page.locator("[data-handoff] img:visible")).toHaveCount(1);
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

/** Elements anything has moved or faded: an inline transform or opacity. */
const moved = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[style]")]
      .filter((el) => el.style.transform || el.style.opacity)
      .map((el) => el.outerHTML.slice(0, 80)),
  );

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
        await expectStacked(page, size);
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
    await expectStacked(page, "wide");
    expect(await moved(page)).toEqual([]);
  });

  test("otherwise the tour is pinned and its shot follows the part being read", async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveClass(/(^|\s)motion(\s|$)/);
    const layers = page.locator('[data-layers="phone"] > *');
    await expect(layers.first()).toBeVisible();
    await expect(page.locator("[data-tour-anchor=part] img:visible")).toHaveCount(0);
    // The bar's logo waits for the hand-off.
    await expect(page.locator("header img:visible")).toHaveCSS("opacity", "0");

    const opacity = (i: number) => layers.nth(i).evaluate((el) => getComputedStyle(el).opacity);
    // Debts on the reading line: its shot is the one showing.
    await page
      .locator("[data-tour-anchor=part]")
      .nth(1)
      .evaluate((el) => {
        const box = el.getBoundingClientRect();
        window.scrollTo(0, window.scrollY + box.top + box.height / 2 - window.innerHeight * 0.72);
      });
    await expect.poll(() => opacity(1), { timeout: 5000 }).toBe("1");
    expect(await opacity(0)).toBe("0");
    await expect(page.locator("header img:visible")).toHaveCSS("opacity", "1");

    // Scrolling back reverses it.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => opacity(0), { timeout: 5000 }).toBe("1");
  });

  test("the sections under it arrive once and stay", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/", { waitUntil: "networkidle" });
    await scrollThrough(page);
    await page.waitForTimeout(2000);
    const unsettled = await page.evaluate(
      () =>
        [...document.querySelectorAll<HTMLElement>("[data-arrive]")]
          .filter((el) => el.getClientRects().length > 0)
          .filter((el) => getComputedStyle(el).opacity !== "1").length,
    );
    expect(unsettled).toBe(0);
  });
});
