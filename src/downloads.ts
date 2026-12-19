// What each release file is called on the site (plan §9, "Download"), from its platform and
// abi in the signed manifest. A file the site doesn't know yet still gets a row, by its name.
import { formatSize } from "./format";
import type { Release, ReleaseFile } from "./release";

export interface FileText {
  /** The row's title on Download. */
  title: string;
  /** The row's caption, before the size. */
  detail: string;
  /** Who the screen reader label names: "Download ‹label›, ‹size›". */
  label: string;
}

const KNOWN: Record<string, FileText> = {
  "windows/x64": {
    title: "Windows setup (x64)",
    detail: "Windows 11, 64-bit",
    label: "the Windows setup",
  },
  "android/universal": {
    title: "Android, universal APK",
    detail: "Every phone, Android 7.0 or later",
    label: "the universal APK",
  },
  "android/arm64-v8a": {
    title: "Android, arm64 APK",
    detail: "Smaller, for most recent phones",
    label: "the arm64 APK",
  },
};

/** Download's row order: Windows, then the universal APK, then the arm64 one, then the rest. */
const ORDER = Object.keys(KNOWN);

export function fileText(file: ReleaseFile): FileText {
  return (
    KNOWN[`${file.platform}/${file.abi}`] ?? {
      title: file.name,
      detail: file.platform,
      label: file.name,
    }
  );
}

export function sortedFiles(files: readonly ReleaseFile[]): ReleaseFile[] {
  const rank = (f: ReleaseFile) => {
    const i = ORDER.indexOf(`${f.platform}/${f.abi}`);
    return i === -1 ? ORDER.length : i;
  };
  return [...files].sort((a, b) => rank(a) - rank(b));
}

/** The screen reader label for a file's Download button. */
export function downloadLabel(file: ReleaseFile): string {
  return `Download ${fileText(file).label}, ${formatSize(file.size)}`;
}

/** The files each platform's main button offers, as the release check picked them. */
export function picks(release: Release) {
  const byName = (name: string | null) => release.files.find((f) => f.name === name) ?? null;
  return {
    windows: byName(release.pick.windows),
    android: byName(release.pick.android),
    androidSmall: byName(release.pick.androidSmall),
  };
}
