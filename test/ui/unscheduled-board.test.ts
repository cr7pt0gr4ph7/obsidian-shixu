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

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Grouped by list]]
  it("shows a group for each list with undated tasks, with the list's icon, name and open count, and none for a list of dated tasks", async () => {
    const h = await setup({
      files: {
        Inbox: "- [ ] i1\n- [ ] i2\n- [x] i3 done ✅ 2026-12-04",
        Work: "- [ ] w1",
        Home: "- [ ] h 📅 2026-12-07",
      },
      settings: { ...UNDATED, listIcons: { Inbox: "inbox", Work: "briefcase" } },
    });
    await h.change(h.$(".sx-header .sx-toggle input") as HTMLInputElement, false);
    expect(sections(h)).toEqual(["Inbox", "Work"]);
    const [inbox, work] = h.$$(".sx-list-section");
    expect(inbox.querySelector(".sx-list-ic")!.getAttribute("data-icon")).toBe("inbox");
    expect(work.querySelector(".sx-list-ic")!.getAttribute("data-icon")).toBe("briefcase");
    expect(h.titles(inbox)).toEqual(["i1", "i2"]);
    expect(text(inbox.querySelector(".sx-done-head"))).toBe("Completed (1)");
    expect(text(inbox.querySelector(".sx-col-count"))).toBe("2");
    expect(text(work.querySelector(".sx-col-count"))).toBe("1");
    expect(h.queryRow("h")).toBeNull();
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Group menu]]
  it("opens the list menu of Work on a right-click on its group heading", async () => {
    const h = await setup({ files: { Inbox: "- [ ] i", Work: "- [ ] w1\n- [ ] w2" }, settings: UNDATED });
    const work = h.$$(".sx-list-section").find((s) => text(s.querySelector(".sx-col-name")) === "Work")!;
    await h.contextmenu(work.querySelector(".sx-list-sec-head")!);
    expect(h.menu.titles()).toEqual(expect.arrayContaining(["Rename list", "Delete list"]));
    await h.chooseMenu("Delete list");
    expect(text(h.modal.contentEl)).toContain("Work");
    expect(text(h.modal.contentEl)).not.toContain("Inbox");
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Group menu]]
  it("opens the list menu of Work from the ⋯ button of its group heading", async () => {
    const h = await setup({ files: { Inbox: "- [ ] i", Work: "- [ ] w1" }, settings: UNDATED });
    const work = h.$$(".sx-list-section").find((s) => text(s.querySelector(".sx-col-name")) === "Work")!;
    await h.click(work.querySelector(".sx-list-sec-head .sx-col-more")!);
    expect(h.menu.titles()).toEqual(expect.arrayContaining(["Rename list", "Delete list"]));
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Scheduled emoji counts as a date]]
  it("does not show a task with only a scheduled date", async () => {
    const h = await setup({ files: { Home: "- [ ] a ⏳ 2026-12-10\n- [ ] b" }, settings: UNDATED });
    expect(h.queryRow("a")).toBeNull();
    expect(h.titles(h.board)).toEqual(["b"]);
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Subtasks are not shown on their own]]
  it("shows neither a dated task nor its undated subtask", async () => {
    const h = await setup({ files: { Home: "- [ ] parent 📅 2026-12-09\n  - [ ] child\n- [ ] loose" }, settings: UNDATED });
    expect(h.queryRow("parent")).toBeNull();
    expect(h.queryRow("child")).toBeNull();
    expect(h.titles(h.board)).toEqual(["loose"]);
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Nothing unscheduled]]
  it("shows No unscheduled tasks when every top-level task has a date", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-07\n  - [ ] sub", Work: "- [ ] b ⏳ 2026-12-08" }, settings: UNDATED });
    expect(h.$$(".sx-list-section")).toHaveLength(0);
    expect(text(h.board)).toContain("No unscheduled tasks");
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Search in Unscheduled]]
  it("shows only the matching undated task while searching", async () => {
    const h = await setup({ files: { Home: "- [ ] Call bank\n- [ ] Buy paint" }, settings: UNDATED });
    await h.type(h.$(".sx-search") as HTMLInputElement, "bank");
    expect(h.titles(h.board)).toEqual(["Call bank"]);
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Task with only a start date]]
  it("neither shows nor counts a task with only a start date", async () => {
    const h = await setup({ files: { Home: "- [ ] planned 🛫 2026-12-08\n- [ ] loose" }, settings: UNDATED });
    expect(h.queryRow("planned")).toBeNull();
    expect(h.titles(h.board)).toEqual(["loose"]);
    expect(h.railItem("Unscheduled").querySelector(".sx-rail-badge")?.textContent ?? null).toBe("1");
  });
});
