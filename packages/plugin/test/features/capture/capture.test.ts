import { describe, expect, it } from "vitest";
import { captureText, isSeveralListItems, nearestHeading, replaceItemsWithLinks, replaceWithLink, sourceLink, taskLink } from "#obsidian-plugin/features/capture/capture";

describe("captureText", () => {
  it("strips list and quote markers", () => {
    expect(captureText("> - Send the slides").title).toBe("Send the slides");
    expect(captureText("  1. Call Anna").title).toBe("Call Anna");
  });

  it("drops the block id of a checkbox line", () => {
    expect(captureText("- [ ] Review the plan ^review").title).toBe("Review the plan");
  });

  it("keeps the attributes of a checkbox line and the state of a checked one", () => {
    const c = captureText("- [x] Pay rent 📅 2026-12-07 ✅ 2026-12-06");
    expect([c.title, c.due, c.done, c.completedAt]).toEqual(["Pay rent", "2026-12-07", true, "2026-12-06"]);
  });

  it("keeps the placeholders of a checkbox line", () => {
    const c = captureText("- [ ] Pay rent ⏰ {{time}}");
    expect([c.title, c.extra?.placeholders]).toEqual(["Pay rent", { time: "{{time}}" }]);
  });

  it("takes the first line as the title and the rest as the note", () => {
    const c = captureText("Plan the offsite\nBook rooms\nAsk for budget");
    expect([c.title, c.note]).toEqual(["Plan the offsite", ["Book rooms", "Ask for budget"]]);
  });
});

describe("isSeveralListItems", () => {
  it("is true for two or more items at the same level", () => {
    expect(isSeveralListItems("- a\n- b")).toBe(true);
    expect(isSeveralListItems("- a\n  - b")).toBe(false);
    expect(isSeveralListItems("- a")).toBe(false);
    expect(isSeveralListItems("a\nb")).toBe(false);
  });
});

describe("nearestHeading", () => {
  it("finds the heading above the line, outside frontmatter and code blocks", () => {
    const lines = ["---", "# not a heading", "---", "# Agenda", "```", "# code", "```", "Send the slides"];
    expect(nearestHeading(lines, 7)).toBe("Agenda");
    expect(nearestHeading(["Send the slides"], 0)).toBeNull();
  });

  it("returns null for a heading that can't be linked", () => {
    expect(nearestHeading(["## Q&A [draft]", "x"], 1)).toBeNull();
  });
});

describe("links", () => {
  it("builds source and task links", () => {
    expect(sourceLink("Meeting notes", "Agenda")).toBe("[[Meeting notes#Agenda]]");
    expect(sourceLink("Meeting notes", null)).toBe("[[Meeting notes]]");
    expect(taskLink("Tasks/Work", "qx-k3m9q2", "Pay rent")).toBe("[[Tasks/Work#^qx-k3m9q2|Pay rent]]");
  });

  it("keeps the marker and indentation of a list item but not its checkbox", () => {
    expect(replaceWithLink("  - [ ] Pay rent", "[[W#^x|Pay rent]]")).toBe("  - [[W#^x|Pay rent]]");
    expect(replaceItemsWithLinks("- a\n- b", ["[[W#^1|a]]", "[[W#^2|b]]"])).toBe("- [[W#^1|a]]\n- [[W#^2|b]]");
  });
});
