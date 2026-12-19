// @vitest-environment jsdom
// What's new, Privacy and the 404 (plan §9), and the bar's part in Home's logo hand-off.
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Bar } from "../components/Bar";
import { testRelease } from "../components/test-release";
import type { ReleaseNotes } from "../release";

// The pages read the checked release; the tests use 0.9.0's copy, not the generated file.
vi.mock("../release", () => ({ release: testRelease }));

const { FOLD_FROM, versionHeading, WhatsNew } = await import("./whats-new");
const { ISSUES_URL, Privacy } = await import("./privacy");
const { default: NotFound } = await import("./not-found");

const at = (path: string, ui: React.ReactNode) =>
  render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>);

const version = (v: string, published: string | null, notes: string): ReleaseNotes => ({
  version: v,
  tag: `salapiya-v${v}`,
  published,
  url: `https://github.com/RAbnza/salapiya-app/releases/tag/salapiya-v${v}`,
  notes,
});

const HISTORY = [
  version(
    "0.9.0",
    "2026-12-15T15:53:14Z",
    "The 0.9 update.\n\n- Debts: add one you’re already paying.\n\n## Debts\n- Add a debt asks first.\n\n## Fixes\n- A fix.",
  ),
  version("0.8.0", "2026-12-01T21:49:07Z", "The 0.8 update.\n\n## Updating from 0.7.0\n- By hand."),
];

afterEach(cleanup);

describe("What's new", () => {
  it("heads each version with its number and date, newest first", () => {
    at("/whats-new", <WhatsNew history={HISTORY} />);
    expect(screen.getByRole("heading", { level: 1, name: "What's new" })).toBeTruthy();
    expect(
      screen.getByText(
        "Every version's notes, newest first: the same text Salapiya shows after an update.",
      ),
    ).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "0.9.0 · 15 Dec 2026",
      "0.8.0 · 1 Dec 2026",
    ]);
  });

  it("shows the notes as written, their ## headings as section titles", () => {
    at("/whats-new", <WhatsNew history={HISTORY} />);
    const newest = screen.getByRole("region", { name: "0.9.0 · 15 Dec 2026" });
    expect(
      within(newest)
        .getAllByRole("heading", { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(["Debts", "Fixes"]);
    expect(within(newest).getByText("Debts: add one you’re already paying.").tagName).toBe("LI");
    expect(within(newest).getByText("The 0.9 update.").tagName).toBe("P");
  });

  it("shows every version in full while there are fewer than five", () => {
    at("/whats-new", <WhatsNew history={HISTORY} />);
    expect(document.querySelectorAll("details")).toHaveLength(0);
    expect(screen.getAllByRole("region")).toHaveLength(2);
  });

  it("from five versions on, keeps the newest open and folds the older ones", () => {
    const many = ["1.2.0", "1.1.0", "1.0.0", "0.9.0", "0.8.0"].map((v, i) =>
      version(v, `2027-0${5 - i}-01T00:00:00Z`, `Notes for ${v}.`),
    );
    expect(many).toHaveLength(FOLD_FROM);
    at("/whats-new", <WhatsNew history={many} />);
    expect(screen.getAllByRole("region")).toHaveLength(1);
    const folds = [...document.querySelectorAll("details")];
    expect(folds.map((d) => d.querySelector("summary h2")?.textContent)).toEqual([
      "1.1.0 · 1 Apr 2027",
      "1.0.0 · 1 Mar 2027",
      "0.9.0 · 1 Feb 2027",
      "0.8.0 · 1 Jan 2027",
    ]);
    expect(folds.every((d) => !d.open)).toBe(true);
    // The text is still in the page, inside the fold.
    expect(screen.getByText("Notes for 0.8.0.")).toBeTruthy();
  });

  it("points to GitHub for versions before the oldest notes", () => {
    at("/whats-new", <WhatsNew history={HISTORY} />);
    expect(screen.getByText("Versions before 0.8.0 have their notes on GitHub.")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Older releases on GitHub" }).getAttribute("href"),
    ).toBe("https://github.com/RAbnza/salapiya-app/releases");
  });

  it("leaves the date out when a version has none", () => {
    expect(versionHeading(version("0.9.1", null, ""))).toBe("0.9.1");
  });
});

describe("Privacy", () => {
  it("has the five sections in order, and says which version it matches", () => {
    at("/privacy", <Privacy version="0.9.0" />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "On your device",
      "If you connect Google",
      "Backups",
      "App lock",
      "This website",
    ]);
    expect(screen.getByText(/so it matches the app at 0\.9\.0\.$/)).toBeTruthy();
  });

  it("says what a backup holds and that only its recovery secret opens it", () => {
    at("/privacy", <Privacy version="0.9.0" />);
    expect(
      screen.getByText(/^A backup is a file you make yourself, in Settings › Backup & Recovery\./),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "A backup is encrypted with a recovery secret that only you keep. Without the secret nobody can open it, me included, so keep the backup and the secret in separate places.",
      ),
    ).toBeTruthy();
  });

  it("sends questions to salapiya-app's issues", () => {
    at("/privacy", <Privacy version="0.9.0" />);
    const link = screen.getByRole("link", { name: "Open an issue on GitHub" });
    expect(link.getAttribute("href")).toBe(ISSUES_URL);
    expect(ISSUES_URL).toBe("https://github.com/RAbnza/salapiya-app/issues");
  });
});

describe("The 404", () => {
  it("says the page isn't here, with Download first and Home beside it", () => {
    at("/nowhere", <NotFound />);
    expect(screen.getByRole("heading", { level: 1, name: "This page isn't here" })).toBeTruthy();
    expect(screen.getByText("The link may be old or mistyped.")).toBeTruthy();
    const links = screen.getAllByRole("link");
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Download Salapiya", "/download"],
      ["Go to Home", "/"],
    ]);
  });
});

describe("Bar and the logo hand-off", () => {
  it("marks its logo for the hand-off on Home only", () => {
    at("/", <Bar />);
    expect(
      screen.getByRole("link", { name: /^Salapiya, home/ }).hasAttribute("data-handoff-bar"),
    ).toBe(true);
    cleanup();
    at("/download", <Bar />);
    expect(
      screen.getByRole("link", { name: /^Salapiya, home/ }).hasAttribute("data-handoff-bar"),
    ).toBe(false);
  });
});
