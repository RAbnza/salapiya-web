// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_KEY } from "../head-script";
import { latestOnce } from "../latest";
import { Bar } from "./Bar";
import { Footer, SkipLink } from "./Footer";
import { GetSalapiya } from "./GetSalapiya";
import { NewerNotice } from "./NewerNotice";
import { testRelease } from "./test-release";
import { ThemeSwitch } from "./ThemeSwitch";

// No real GitHub: the in-browser check answers "nothing newer" unless a test says otherwise.
vi.mock("../latest", () => ({ latestOnce: vi.fn(async () => null) }));

const at = (path: string, ui: React.ReactNode) =>
  render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>);

const [universal, arm64, windows] = testRelease.files as [
  (typeof testRelease.files)[number],
  (typeof testRelease.files)[number],
  (typeof testRelease.files)[number],
];

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});

describe("ThemeSwitch", () => {
  beforeEach(() => localStorage.clear());

  it("goes System, Light, Dark and back, and keeps the choice", () => {
    render(<ThemeSwitch />);
    const button = screen.getByRole("button", { name: "Theme: System. Change theme" });
    expect(button.textContent).toBe("System");

    fireEvent.click(button);
    expect(button.getAttribute("aria-label")).toBe("Theme: Light. Change theme");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(localStorage.getItem(THEME_KEY)).toBe("light");

    fireEvent.click(button);
    expect(button.textContent).toBe("Dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");

    fireEvent.click(button);
    expect(button.textContent).toBe("System");
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
  });

  it("starts from a saved choice", () => {
    localStorage.setItem(THEME_KEY, "dark");
    render(<ThemeSwitch />);
    expect(screen.getByRole("button", { name: "Theme: Dark. Change theme" })).toBeTruthy();
  });

  it("is hidden without JavaScript", () => {
    render(<ThemeSwitch />);
    expect(screen.getByRole("button").classList.contains("needs-js")).toBe(true);
  });
});

describe("Bar", () => {
  it("has the logo linking home, the three links and the theme switch", () => {
    at("/", <Bar />);
    // Both logos (light and dark) are in the markup; CSS shows one, which a browser names.
    const home = screen.getByRole("link", { name: /^Salapiya, home/ });
    expect(home.getAttribute("href")).toBe("/");
    expect(within(home).getAllByAltText("Salapiya, home")).toHaveLength(2);
    const nav = screen.getAllByRole("navigation", { name: "Main" });
    // The wide links and the phone menu hold the same three.
    expect(nav).toHaveLength(2);
    for (const list of nav) {
      expect(
        within(list)
          .getAllByRole("link")
          .map((a) => a.textContent),
      ).toEqual(["Download", "What's new", "Privacy"]);
    }
    expect(screen.getByRole("button", { name: /^Theme: / })).toBeTruthy();
  });

  it("folds the links behind Menu, a <details> that works without JavaScript", () => {
    at("/", <Bar />);
    const summary = screen.getByText("Menu").closest("summary");
    expect(summary?.parentElement?.tagName).toBe("DETAILS");
  });

  it("marks the page it's on", () => {
    at("/download", <Bar />);
    for (const link of screen.getAllByRole("link", { name: "Download" })) {
      expect(link.getAttribute("aria-current")).toBe("page");
    }
    for (const link of screen.getAllByRole("link", { name: "Privacy" })) {
      expect(link.hasAttribute("aria-current")).toBe(false);
    }
  });

  it("closes the menu with Escape", () => {
    at("/", <Bar />);
    const details = screen.getByText("Menu").closest("details") as HTMLDetailsElement;
    details.open = true;
    fireEvent.keyDown(details, { key: "Escape" });
    expect(details.open).toBe(false);
  });
});

describe("Footer and skip link", () => {
  it("says who made it, linking my GitHub profile", () => {
    at("/", <Footer />);
    const me = screen.getByRole("link", { name: "RAbnza" });
    expect(me.getAttribute("href")).toBe("https://github.com/RAbnza");
    expect(me.parentElement?.textContent).toBe("Made by RAbnza");
  });

  it("links the pages, the source, all releases and issues, and says what Salapiya never does", () => {
    at("/", <Footer />);
    const nav = screen.getByRole("navigation", { name: "Footer" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((a) => a.textContent),
    ).toEqual([
      "Download",
      "What's new",
      "Privacy",
      "Source code",
      "All releases",
      "Report a problem",
    ]);
    expect(
      screen.getByText("Salapiya only keeps track. It never holds, sends or lends money."),
    ).toBeTruthy();
    expect(screen.getByText("This site has no cookies and no analytics.")).toBeTruthy();
  });

  it("skips to the content", () => {
    render(<SkipLink />);
    expect(screen.getByRole("link", { name: "Skip to content" }).getAttribute("href")).toBe(
      "#main",
    );
  });
});

describe("GetSalapiya", () => {
  it("links both files straight from the release, each marked for the platform pick", () => {
    at("/", <GetSalapiya release={testRelease} place="hero" />);
    const android = screen.getByRole("link", { name: "Download for Android" });
    const win = screen.getByRole("link", { name: "Download for Windows" });
    expect(android.getAttribute("href")).toBe(universal.url);
    expect(win.getAttribute("href")).toBe(windows.url);
    expect(android.closest("[data-pick]")?.getAttribute("data-pick")).toBe("android");
    expect(win.closest("[data-pick]")?.getAttribute("data-pick")).toBe("windows");
    expect(screen.getByText("Version 0.9.0 · 102.7 MB")).toBeTruthy();
    expect(screen.getByText("Version 0.9.0 · 18.1 MB · Windows 11, 64-bit")).toBeTruthy();
  });

  it("offers the smaller arm64 file in the first view", () => {
    at("/", <GetSalapiya release={testRelease} place="hero" />);
    const small = screen.getByRole("link", { name: /Smaller file for newer phones/ });
    expect(small.getAttribute("href")).toBe(arm64.url);
    expect(small.textContent).toContain("37.6 MB");
  });

  it("has the iPhone and Mac note, shown only to them, and the links under the buttons", () => {
    at("/", <GetSalapiya release={testRelease} place="hero" />);
    const note = screen.getByRole("note");
    expect(note.textContent).toContain(
      "There's no iPhone or Mac version yet, but I plan to make one.",
    );
    expect(note.closest("[data-pick]")?.getAttribute("data-pick")).toBe("apple");
    expect(screen.getByRole("link", { name: "Other downloads" }).getAttribute("href")).toBe(
      "/download",
    );
    expect(screen.getByRole("link", { name: "New in 0.9.0" }).getAttribute("href")).toBe(
      "/whats-new",
    );
  });

  it("is shorter in the closing card", () => {
    at("/", <GetSalapiya release={testRelease} place="card" />);
    expect(screen.queryByRole("link", { name: /Smaller file/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /New in/ })).toBeNull();
    expect(
      screen.getByText("There's no iPhone or Mac version yet, but I plan to make one."),
    ).toBeTruthy();
  });

  it("leaves out a platform the release has no file for", () => {
    const noWindows = {
      ...testRelease,
      files: testRelease.files.filter((f) => f.platform !== "windows"),
      pick: { ...testRelease.pick, windows: null },
    };
    at("/", <GetSalapiya release={noWindows} place="hero" />);
    expect(screen.queryByRole("link", { name: "Download for Windows" })).toBeNull();
    expect(screen.getByRole("link", { name: "Download for Android" })).toBeTruthy();
  });
});

describe("NewerNotice", () => {
  const newer = {
    version: "0.9.1",
    url: "https://github.com/RAbnza/salapiya-app/releases/tag/salapiya-v0.9.1",
  };

  it("shows nothing when the page's release is still the latest", async () => {
    render(<NewerNotice builtTag="salapiya-v0.9.0" />);
    await Promise.resolve();
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("names a newer release and links its release page", async () => {
    vi.mocked(latestOnce).mockResolvedValueOnce(newer);
    render(<NewerNotice builtTag="salapiya-v0.9.0" />);
    expect(
      await screen.findByText(
        "Salapiya 0.9.1 is out. This page will show it in a few minutes. Until then, you can get it on GitHub.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Get 0.9.1 on GitHub" }).getAttribute("href")).toBe(
      newer.url,
    );
    expect(latestOnce).toHaveBeenCalledWith("salapiya-v0.9.0");
  });

  it("sits under the download buttons without changing them", async () => {
    vi.mocked(latestOnce).mockResolvedValueOnce(newer);
    at("/", <GetSalapiya release={testRelease} place="hero" />);
    await screen.findByRole("link", { name: "Get 0.9.1 on GitHub" });
    expect(screen.getByRole("link", { name: "Download for Windows" }).getAttribute("href")).toBe(
      windows.url,
    );
  });
});
