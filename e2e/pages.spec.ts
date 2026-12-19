// Home and Download on the built site (plan §13): without JavaScript, per platform, with axe in
// light, dark and high contrast, and with nothing fetched from anywhere but the site and GitHub.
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

const PAGES = ["/", "/download"];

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

  for (const path of PAGES) {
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
          if (message.type() === "error") problems.push(message.text());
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
