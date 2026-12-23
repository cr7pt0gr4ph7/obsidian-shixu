// @vitest-environment jsdom
// UI tests for openspec/specs/unscheduled-board/spec.md
import { describe, expect, it, vi } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const UNDATED = { defaultSection: "unscheduled" as const };
const sections = (h: Harness) => h.$$(".qx-list-section").map((s) => text(s.querySelector(".qx-col-name")));

describe("unscheduled board", () => {
  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Task gets a date]]
  it("removes a task from Unscheduled after Move to today", async () => {
    const h = await setup({ files: { Home: "- [ ] triage me\n- [ ] other" }, settings: UNDATED });
    await h.contextmenu(h.row("triage me").querySelector(":scope > .qx-task-line")!);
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
    const home = h.$$(".qx-list-section")[0];
    expect(home.querySelector(".qx-list-ic")).not.toBeNull();
    expect(text(home.querySelector(".qx-col-count"))).toBe("2");
    expect(h.titles(home)).toEqual(["h1", "h2"]);
    await h.contextmenu(home.querySelector(".qx-list-sec-head")!);
    expect(h.menu.titles()).toContain("Rename list");

    await h.type(h.$(".qx-search") as HTMLInputElement, "meeting");
    expect(sections(h)).toEqual(["Work"]);
    await h.type(h.$(".qx-search") as HTMLInputElement, "nothing matches");
    expect(text(h.board)).toContain("No matches");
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
    await h.click(h.$(".qx-header .qx-hide-done-btn")!);
    expect(sections(h)).toEqual(["Inbox", "Work"]);
    const [inbox, work] = h.$$(".qx-list-section");
    expect(inbox.querySelector(".qx-list-ic")!.getAttribute("data-icon")).toBe("inbox");
    expect(work.querySelector(".qx-list-ic")!.getAttribute("data-icon")).toBe("briefcase");
    expect(h.titles(inbox)).toEqual(["i1", "i2"]);
    expect(text(inbox.querySelector(".qx-done-head"))).toBe("Completed (1)");
    expect(text(inbox.querySelector(".qx-col-count"))).toBe("2");
    expect(text(work.querySelector(".qx-col-count"))).toBe("1");
    expect(h.queryRow("h")).toBeNull();
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Group menu]]
  it("opens the list menu of Work on a right-click on its group heading", async () => {
    const h = await setup({ files: { Inbox: "- [ ] i", Work: "- [ ] w1\n- [ ] w2" }, settings: UNDATED });
    const work = h.$$(".qx-list-section").find((s) => text(s.querySelector(".qx-col-name")) === "Work")!;
    await h.contextmenu(work.querySelector(".qx-list-sec-head")!);
    expect(h.menu.titles()).toEqual(expect.arrayContaining(["Rename list", "Delete list"]));
    await h.chooseMenu("Delete list");
    expect(text(h.modal.contentEl)).toContain("Work");
    expect(text(h.modal.contentEl)).not.toContain("Inbox");
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Group menu]]
  it("opens the list menu of Work from the ⋯ button of its group heading", async () => {
    const h = await setup({ files: { Inbox: "- [ ] i", Work: "- [ ] w1" }, settings: UNDATED });
    const work = h.$$(".qx-list-section").find((s) => text(s.querySelector(".qx-col-name")) === "Work")!;
    await h.click(work.querySelector(".qx-list-sec-head .qx-sec-more-btn")!);
    expect(h.menu.titles()).toEqual(expect.arrayContaining(["Rename list", "Delete list"]));
  });

  const group = (h: Harness, name: string) => h.$$(".qx-list-section").find((s) => text(s.querySelector(".qx-col-name")) === name)!;
  const LISTS = { Inbox: "- [ ] i", Work: "- [ ] w1\n- [ ] w2" };

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Collapse a group]]
  it("collapses and expands a group with a click on its heading, apart from All", async () => {
    const h = await setup({ files: LISTS, settings: UNDATED });
    await h.click(group(h, "Work").querySelector(".qx-list-sec-head")!);
    expect(h.titles(h.board)).toEqual(["i"]);
    expect(text(group(h, "Work").querySelector(".qx-col-count"))).toBe("2");
    await h.click(h.railItem("All"));
    expect(h.titles(h.board)).toEqual(["i", "w1", "w2"]);
    await h.click(h.railItem("Unscheduled"));
    await h.click(group(h, "Work").querySelector(".qx-list-sec-head")!);
    expect(h.titles(h.board)).toEqual(["i", "w1", "w2"]);
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Appearance from the icon of a group]]
  it("opens List appearance from the icon of a group", async () => {
    const h = await setup({ files: LISTS, settings: UNDATED });
    await h.click(group(h, "Work").querySelector(".qx-list-ic")!);
    expect(text(h.modal.titleEl)).toContain("List appearance");
    expect(h.titles(group(h, "Work"))).toEqual(["w1", "w2"]);
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#New task in a group]]
  it("adds a task without a date from the + of a group", async () => {
    const h = await setup({ files: LISTS, settings: UNDATED });
    await h.click(group(h, "Work").querySelector(".qx-sec-add-btn")!);
    await h.type(h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement, "Buy paint");
    await h.click(h.button("Create task", h.modal.contentEl));
    expect(h.lines("Work")).toContain("- [ ] Buy paint");
    expect(h.titles(group(h, "Work"))).toContain("Buy paint");
  });

  // @tg: verifies:: [[openspec:task-operations#Keyboard moves across cards]]
  it("expands a collapsed group a task moves into with the keyboard", async () => {
    const h = await setup({ files: LISTS, settings: { ...UNDATED, sortMode: "manual" } });
    await h.click(group(h, "Work").querySelector(".qx-list-sec-head")!);
    h.ctx.selectedId = h.store.lists.flatMap((l) => l.tasks).find((t) => t.title === "i")!.id;
    await h.press("ArrowDown", { alt: true });
    expect(h.titles(group(h, "Work"))).toEqual(["i", "w1", "w2"]);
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
    expect(h.$$(".qx-list-section")).toHaveLength(0);
    expect(text(h.board)).toContain("No unscheduled tasks");
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Search in Unscheduled]]
  it("shows only the matching undated task while searching", async () => {
    const h = await setup({ files: { Home: "- [ ] Call bank\n- [ ] Buy paint" }, settings: UNDATED });
    await h.type(h.$(".qx-search") as HTMLInputElement, "bank");
    expect(h.titles(h.board)).toEqual(["Call bank"]);
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Task with only a start date]]
  it("neither shows nor counts a task with only a start date", async () => {
    const h = await setup({ files: { Home: "- [ ] planned 🛫 2026-12-08\n- [ ] loose" }, settings: UNDATED });
    expect(h.queryRow("planned")).toBeNull();
    expect(h.titles(h.board)).toEqual(["loose"]);
    expect(h.railItem("Unscheduled").querySelector(".qx-rail-badge")?.textContent ?? null).toBe("1");
  });
});

describe("deadline-only tasks in Unscheduled", () => {
  const badge = (h: Harness) => h.railItem("Unscheduled").querySelector(".qx-rail-badge")?.textContent ?? null;
  const toggle = (h: Harness) => h.$(".qx-header .qx-deadline-only-btn") as HTMLButtonElement;
  const FILES = { Home: "- [ ] a\n- [ ] Tax return 🗓️ 2026-12-31" };

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Deadline-only task hidden by default]]
  it("hides deadline-only tasks in a new installation", async () => {
    const h = await setup({ files: FILES, settings: UNDATED });
    expect(h.titles(h.board)).toEqual(["a"]);
    expect(badge(h)).toBe("1");
    expect(toggle(h).getAttribute("aria-pressed")).toBe("false");
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Show deadline-only tasks]]
  it("shows them with their deadline mark when the toggle is on, without changing the badge", async () => {
    const h = await setup({ files: FILES, settings: UNDATED });
    await h.click(toggle(h));
    expect(h.titles(h.board).sort()).toEqual(["Tax return", "a"]);
    expect(text(h.$(".qx-meta-deadline", h.row("Tax return")))).toBe("Due 12/31 Thu");
    expect(badge(h)).toBe("1");
    expect(toggle(h).getAttribute("aria-pressed")).toBe("true");
    expect(h.saved.showDeadlineOnly).toBe(true);
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Task with a date and a deadline stays hidden]]
  it("does not show a task with a date and a deadline", async () => {
    const h = await setup({ files: { Home: "- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11" }, settings: { ...UNDATED, showDeadlineOnly: true } });
    expect(h.queryRow("Report")).toBeNull();
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board#Toggle survives a restart]]
  it("keeps the toggle after a restart", async () => {
    const h = await setup({ files: FILES, settings: UNDATED });
    await h.click(toggle(h));
    await h.restart();
    expect(toggle(h).getAttribute("aria-pressed")).toBe("true");
    expect(h.titles(h.board).sort()).toEqual(["Tax return", "a"]);
  });

  // @tg: verifies:: [[openspec:unscheduled-board#Unscheduled board]]
  it("offers the toggle only in Unscheduled", async () => {
    const h = await setup({ files: FILES, settings: { defaultSection: "all" } });
    expect(toggle(h)).toBeNull();
  });

  describe("dragging", () => {
    const group = (h: Harness, name: string) => h.$(`.qx-list-section[data-list='${name}']`)!;
    const marked = (h: Harness) => h.$$(".is-drag-over, .is-drop-before, .is-drop-after, .is-drop-into");

    // @tg: verifies:: [[openspec:unscheduled-board#Dragging in Unscheduled#Drop on a heading]]
    it("moves a task dropped on a group's heading to that list", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w" }, settings: UNDATED });
      const drag = await h.dragAcross(h.row("a"), group(h, "Work").querySelector(".qx-list-sec-head")!);
      expect(marked(h)).toEqual([group(h, "Work")]);
      await drag.drop();
      expect(h.lines("Work")).toEqual(["- [ ] w", "- [ ] a"]);
      expect(h.lines("Home")).toEqual(["- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:unscheduled-board#Dragging in Unscheduled#Drop between rows]]
    it("places a task dropped between two rows there", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] v\n- [ ] w" }, settings: UNDATED });
      ["v", "w"].forEach((t, i) => vi.spyOn(h.row(t), "getBoundingClientRect").mockReturnValue({ top: 100 + i * 50, height: 40, bottom: 140 + i * 50 } as DOMRect));
      const drag = await h.dragAcross(h.row("a"), [group(h, "Work").querySelector(".qx-list-sec-body")!, 145]);
      expect(marked(h)).toEqual([h.row("w")]);
      expect(h.row("w").classList).toContain("is-drop-before");
      await drag.drop();
      expect(h.lines("Work")).toEqual(["- [ ] v", "- [ ] a", "- [ ] w"]);
    });

    // @tg: verifies:: [[openspec:unscheduled-board#Dragging in Unscheduled#Subtask over a group]]
    it("refuses a subtask on the heading and between the rows", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n  - [ ] sub", Work: "- [ ] w" }, settings: UNDATED });
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      for (const part of [".qx-list-sec-head", ".qx-list-sec-body"]) {
        const drag = await h.dragAcross(h.row("sub"), group(h, "Work").querySelector(part)!);
        expect(marked(h)).toEqual([]);
        await drag.drop();
      }
      expect(h.lines("Work")).toEqual(["- [ ] w"]);
    });
  });
});
