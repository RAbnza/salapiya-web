// A release's notes file, as What's new shows it (plan §9). The files in salapiya-app use three
// things only: paragraphs, "- " lists and "## " headings, so they're read here without a
// markdown package. Text stays exactly as written: no other markdown is turned into markup.

export type NotesBlock =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] };

const HEADING = /^#{1,6}\s+(.*)$/;
const ITEM = /^[-*]\s+(.*)$/;

export function parseNotes(text: string): NotesBlock[] {
  const blocks: NotesBlock[] = [];
  let open: NotesBlock | null = null;

  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      open = null;
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      blocks.push({ kind: "heading", text: heading[1] ?? "" });
      open = null;
      continue;
    }
    const item = ITEM.exec(line);
    if (item) {
      if (open?.kind !== "list") {
        open = { kind: "list", items: [] };
        blocks.push(open);
      }
      open.items.push(item[1] ?? "");
      continue;
    }
    // An indented line carries on the item above it; any other line carries on the paragraph.
    if (open?.kind === "list" && /^\s/.test(raw)) {
      const last = open.items.length - 1;
      open.items[last] = `${open.items[last]} ${line}`;
    } else if (open?.kind === "paragraph") {
      open.text = `${open.text} ${line}`;
    } else {
      open = { kind: "paragraph", text: line };
      blocks.push(open);
    }
  }
  return blocks;
}
