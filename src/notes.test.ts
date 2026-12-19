import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseNotes } from "./notes";

const fixture = (version: string) =>
  readFileSync(new URL(`../scripts/fixtures/0.9.0/notes/${version}.txt`, import.meta.url), "utf8");

describe("parseNotes", () => {
  it("reads 0.9.0's notes: the opening, its list, then each ## section", () => {
    const blocks = parseNotes(fixture("0.9.0"));
    expect(blocks[0]).toEqual({
      kind: "paragraph",
      text: "The 0.9 update. Most of it is about debts and the forms I fill in every week, and App lock and clearer reminders came with it.",
    });
    expect(blocks[1]?.kind).toBe("list");
    expect(
      blocks.filter((b) => b.kind === "heading").map((b) => b.kind === "heading" && b.text),
    ).toEqual([
      "Debts",
      "Forms",
      "Security and reminders",
      "Look and feel",
      "Profile and setup",
      "Fixes",
    ]);
    // Every line of the file is in a block: 8 opening items, then each section's.
    const items = blocks.flatMap((b) => (b.kind === "list" ? b.items : []));
    expect(items).toHaveLength(8 + 7 + 3 + 3 + 2 + 2 + 9);
  });

  it("keeps the text as written, other characters and all", () => {
    const blocks = parseNotes(fixture("0.9.0"));
    const items = blocks.flatMap((b) => (b.kind === "list" ? b.items : []));
    expect(items).toContain(
      "Debts › Schedule shows paid payments on their dates, so you can look back at past months.",
    );
    expect(
      items.some((item) =>
        item.startsWith(
          'Schedule keeps a paid payment on its due date as Paid ("Paid 9 Dec · due 7 Dec" when late). ‹ goes back',
        ),
      ),
    ).toBe(true);
  });

  it("reads 0.8.0's single section", () => {
    const blocks = parseNotes(fixture("0.8.0"));
    expect(blocks.map((b) => b.kind)).toEqual(["paragraph", "list", "heading", "list"]);
  });

  it("joins wrapped lines, and an indented line onto the item above", () => {
    expect(
      parseNotes(
        "First line\nsecond line.\n\n- An item\n  that wraps.\n- Next\r\n\r\n## Title\n- Last",
      ),
    ).toEqual([
      { kind: "paragraph", text: "First line second line." },
      { kind: "list", items: ["An item that wraps.", "Next"] },
      { kind: "heading", text: "Title" },
      { kind: "list", items: ["Last"] },
    ]);
  });

  it("turns no other markdown into markup", () => {
    expect(parseNotes("Some **bold** and `code`.")).toEqual([
      { kind: "paragraph", text: "Some **bold** and `code`." },
    ]);
  });
});
