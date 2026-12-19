import { describe, expect, it } from "vitest";
import { downloadLabel, fileText, sortedFiles } from "./downloads";
import { formatDate, formatSize } from "./format";
import type { ReleaseFile } from "./release";

const file = (platform: "android" | "windows", abi: string, size: number): ReleaseFile => ({
  name: `Salapiya-0.9.0-${platform}-${abi}`,
  platform,
  abi,
  size,
  sha256: "0".repeat(64),
  url: `https://github.com/RAbnza/salapiya-app/releases/download/salapiya-v0.9.0/${abi}`,
});

describe("formatSize", () => {
  it("writes decimal megabytes with one decimal place, like 0.9.0's files", () => {
    expect(formatSize(102668168)).toBe("102.7 MB");
    expect(formatSize(37552781)).toBe("37.6 MB");
    expect(formatSize(18129610)).toBe("18.1 MB");
    expect(formatSize(1_234_567_890)).toBe("1,234.6 MB");
  });
});

describe("formatDate", () => {
  it("writes the day, short month and year in UTC", () => {
    expect(formatDate("2026-12-15T15:53:14Z")).toBe("15 Dec 2026");
    expect(formatDate("2026-09-01T00:00:00Z")).toBe("1 Sep 2026");
    expect(formatDate("2026-12-31T23:59:59Z")).toBe("31 Dec 2026");
  });

  it("gives nothing for a missing or broken date", () => {
    expect(formatDate(null)).toBeNull();
    expect(formatDate("not a date")).toBeNull();
  });
});

describe("the files' names on the site", () => {
  const universal = file("android", "universal", 102668168);
  const arm64 = file("android", "arm64-v8a", 37552781);
  const windows = file("windows", "x64", 18129610);

  it("lists Windows, then the universal APK, then arm64, then anything new", () => {
    const other = file("android", "x86_64", 40_000_000);
    expect(sortedFiles([other, arm64, universal, windows])).toEqual([
      windows,
      universal,
      arm64,
      other,
    ]);
  });

  it("names each file and its size for screen readers", () => {
    expect(fileText(windows).title).toBe("Windows setup (x64)");
    expect(downloadLabel(windows)).toBe("Download the Windows setup, 18.1 MB");
    expect(downloadLabel(universal)).toBe("Download the universal APK, 102.7 MB");
    expect(downloadLabel(arm64)).toBe("Download the arm64 APK, 37.6 MB");
  });

  it("still names a file it doesn't know, by its file name", () => {
    const other = file("android", "x86_64", 40_000_000);
    expect(fileText(other).title).toBe(other.name);
    expect(downloadLabel(other)).toBe(`Download ${other.name}, 40.0 MB`);
  });
});
