// @vitest-environment jsdom
// UI tests for openspec/specs/unscheduled-board/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const UNDATED = { defaultSection: "undated" as const };
const sections = (h: Harness) => h.$$(".sx-list-section").map((s) => text(s.querySelector(".sx-col-name")));

describe("unscheduled board", () => {
  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Task gets a date]]
  it("removes a task from Unscheduled after Move to today", async () => {
    const h = await setup({ files: { Home: "- [ ] triage me\n- [ ] other" }, settings: UNDATED });
    await h.contextmenu(h.row("triage me").querySelector(":scope > .sx-task-line")!);
    await h.chooseMenu("Move to today");
    expect(h.lines("Home")[0]).toBe("- [ ] triage me 📅 2026-12-05");
    expect(h.queryRow("triage me")).toBeNull();
    expect(h.titles(h.board)).toEqual(["other"]);
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board]]
  it("groups undated top-level tasks by list with icon, open count and the list menu, hides other lists and applies the search", async () => {
    const h = await setup({
      files: { Home: "- [ ] h1\n- [ ] h2\n- [ ] dated 📅 2026-12-09\n  - [ ] undated child", Work: "- [ ] w1 meeting", Empty: "- [ ] e 📅 2026-12-07" },
      settings: UNDATED,
    });
    expect(sections(h)).toEqual(["Home", "Work"]);
    const home = h.$$(".sx-list-section")[0];
    expect(home.querySelector(".sx-list-ic")).not.toBeNull();
    expect(text(home.querySelector(".sx-col-count"))).toBe("2");
    expect(h.titles(home)).toEqual(["h1", "h2"]);
    await h.contextmenu(home.querySelector(".sx-list-sec-head")!);
    expect(h.menu.titles()).toContain("Rename list");

    await h.type(h.$(".sx-search") as HTMLInputElement, "meeting");
    expect(sections(h)).toEqual(["Work"]);
    await h.type(h.$(".sx-search") as HTMLInputElement, "nothing matches");
    expect(text(h.board)).toContain("No unscheduled tasks");
  });
});
