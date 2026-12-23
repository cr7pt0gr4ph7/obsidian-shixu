// @vitest-environment jsdom
// UI tests for openspec/specs/task-clipboard/spec.md: cutting, copying and pasting tasks
import { describe, expect, it } from "vitest";
import { Platform } from "obsidian";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .qx-task-line")!;
const ALL = { defaultSection: "all", sortMode: "manual" } as const;

/** Select a task by clicking its row; the focus goes to the view */
async function select(h: Harness, title: string, root?: ParentNode) {
  await h.click(line(h.row(title, root)));
}
const copy = (h: Harness) => h.clipboardEvent("copy");
const cut = (h: Harness) => h.clipboardEvent("cut");
const paste = (h: Harness) => h.clipboardEvent("paste");

async function batch(h: Harness, ...titles: string[]) {
  await h.click(h.button("Batch"));
  for (const t of titles) await h.click(line(h.row(t)));
  h.root.focus();
}

const dimmed = (h: Harness) => h.$$(".qx-task.is-cut").map((r) => text(r.querySelector(".qx-title-text")));
const quad = (h: Harness, cls: string) => h.$(`.qx-quad-card.${cls}`)!;
const dayCard = (h: Harness, title: string) => h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes(title))!;

describe("task clipboard", () => {
  describe("copying tasks", () => {
    // @tg: verifies:: [[openspec:task-clipboard#Copying tasks#Copy the selected task]]
    it("copies the selected task's line and leaves the file as it is", async () => {
      const h = await setup({ files: { Home: "- [ ] Call Ana 📅 2026-12-20" }, settings: ALL });
      const before = h.file("Home");
      await select(h, "Call Ana");
      await copy(h);
      expect(h.clipboard.text).toBe("- [ ] Call Ana 📅 2026-12-20");
      expect(h.file("Home")).toBe(before);
      expect(h.notices).toContain("Copied 1 task");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Copying tasks#Copy a batch selection]]
    it("copies a batch selection and ends batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await batch(h, "a", "b");
      await copy(h);
      expect(h.clipboard.text).toBe("- [ ] a\n- [ ] b");
      expect(h.ctx.batchMode).toBe(false);
      expect(h.notices).toContain("Copied 2 tasks");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Copying tasks#Nothing selected]]
    it("does nothing with no task selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      h.clipboard.text = "before";
      h.root.focus();
      await copy(h);
      expect(h.clipboard.text).toBe("before");
      expect(h.notices).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Copying tasks#Copy a subtask]]
    it("copies a subtask without its parent and without indentation", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] c" }, settings: ALL });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await select(h, "c");
      await copy(h);
      expect(h.clipboard.text).toBe("- [ ] c");
    });
  });

  describe("clipboard text of tasks", () => {
    // @tg: verifies:: [[openspec:task-clipboard#Clipboard text of tasks#Note and subtasks]]
    it("puts the note lines and subtasks under the task", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  > n\n  - [ ] c" }, settings: ALL });
      await select(h, "p");
      await copy(h);
      expect(h.clipboard.text).toBe("- [ ] p\n  > n\n  - [ ] c");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Clipboard text of tasks#Fields left out]]
    it("leaves out the created date, postponed counter, order and block id", async () => {
      const h = await setup({
        files: { Home: "- [ ] Pay rent #home ➕ 2026-12-01 📅 2026-12-07 🔁 every month [important::yes] [postponed::2] [order::3] ^rent" },
        settings: ALL,
      });
      await select(h, "Pay rent");
      await copy(h);
      expect(h.clipboard.text).toBe("- [ ] Pay rent #home 📅 2026-12-07 🔁 every month [important::yes]");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Clipboard text of tasks#Completed task]]
    it("keeps the completion and its date", async () => {
      const h = await setup({ files: { Home: "- [x] Send invoice ✅ 2026-12-05" }, settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".qx-done-head")!);
      await select(h, "Send invoice");
      await copy(h);
      expect(h.clipboard.text).toBe("- [x] Send invoice ✅ 2026-12-05");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Clipboard text of tasks#Pasted into a note]]
    it("writes a line that reads back as the same task in a note", async () => {
      const h = await setup({ files: { Home: "- [ ] Call Ana 📅 2026-12-20" }, settings: ALL });
      await select(h, "Call Ana");
      await copy(h);
      // A note holds what the clipboard holds: a real task line
      h.vault.seed("Notes/Today.md", `${h.clipboard.text}\n`);
      expect(h.vault.text("Notes/Today.md")).toBe("- [ ] Call Ana 📅 2026-12-20\n");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Clipboard text of tasks#Order shown]]
    it("writes the tasks in the order shown, not the order selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await batch(h, "b", "a");
      await copy(h);
      expect(h.clipboard.text).toBe("- [ ] a\n- [ ] b");
    });
  });

  describe("cutting tasks", () => {
    // @tg: verifies:: [[openspec:task-clipboard#Cutting tasks#Cut marks the row]]
    it("dims the row, leaves the file and names the paste key", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      const before = h.file("Home");
      await select(h, "a");
      await cut(h);
      expect(h.file("Home")).toBe(before);
      expect(dimmed(h)).toEqual(["a"]);
      expect(h.notices).toContain("Cut 1 task. Paste with Ctrl+V");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Cutting tasks#Never pasted]]
    it("ends the cut with Escape and keeps the task", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await select(h, "a");
      await cut(h);
      await h.press("Escape");
      expect(dimmed(h)).toEqual([]);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Cutting tasks#Copy ends the cut]]
    it("ends the cut when another task is copied", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await select(h, "a");
      await cut(h);
      await select(h, "b");
      await copy(h);
      expect(dimmed(h)).toEqual([]);
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Cutting tasks#Clipboard changed elsewhere]]
    it("ends the cut when the clipboard holds something else at the paste", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w" }, settings: ALL });
      await select(h, "a");
      await cut(h);
      h.clipboard.text = "hello";
      await select(h, "w");
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
      expect(h.lines("Work")).toEqual(["- [ ] w"]);
      expect(dimmed(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Cutting tasks#Task changed outside]]
    it("ends the cut when the task's line is removed outside the plugin", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w" }, settings: ALL });
      await select(h, "a");
      await cut(h);
      await h.advance(2000);
      await h.vault.externalModify("Projects/Tasks/Home.md", "# Home\n\n- [ ] b\n");
      await h.advance(1000);
      expect(dimmed(h)).toEqual([]);
      await select(h, "w");
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Cutting tasks#Cut a batch selection]]
    it("cuts a batch selection and ends batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
      await batch(h, "a", "b");
      await cut(h);
      expect(h.ctx.batchMode).toBe(false);
      expect(dimmed(h)).toEqual(["a", "b"]);
    });

    it("ends the cut when the view closes", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await select(h, "a");
      await cut(h);
      const ctx = h.ctx;
      await h.closeView();
      expect(ctx.cut).toBeNull();
      expect(ctx.cutIds.size).toBe(0);
    });
  });

  describe("pasting cut tasks", () => {
    // @tg: verifies:: [[openspec:task-clipboard#Pasting cut tasks#Cut and paste to another list]]
    it("moves a cut task with its block id and subtask right after the selected task", async () => {
      const h = await setup({ files: { Work: "- [ ] Plan ^plan\n  - [ ] Outline", Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await h.click(h.$(".qx-chevron", h.row("Plan"))!);
      await select(h, "Plan");
      await cut(h);
      await select(h, "a");
      await paste(h);
      expect(h.lines("Work")).toEqual([]);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] Plan ^plan", "  - [ ] Outline", "- [ ] b"]);
      expect(h.notices).toContain("Pasted 1 task");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting cut tasks#Undo a paste of cut tasks]]
    it("takes back the paste in both files with one undo", async () => {
      const h = await setup({ files: { Work: "- [ ] x\n- [ ] y", Home: "- [ ] a" }, settings: ALL });
      const work = h.file("Work");
      const home = h.file("Home");
      await batch(h, "x", "y");
      await cut(h);
      await select(h, "a");
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] x", "- [ ] y"]);
      await h.press("z", { ctrl: true });
      expect(h.file("Work")).toBe(work);
      expect(h.file("Home")).toBe(home);
      expect(dimmed(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting cut tasks#Paste twice]]
    it("adds a copy on a second paste", async () => {
      const h = await setup({ files: { Work: "- [ ] x", Home: "- [ ] a" }, settings: ALL });
      await select(h, "x");
      await cut(h);
      await select(h, "a");
      await paste(h);
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] x", "- [ ] x"]);
      expect(h.lines("Work")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting cut tasks#Onto itself]]
    it("changes nothing when a cut task is pasted after itself", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      const before = h.file("Home");
      await select(h, "a");
      await cut(h);
      await paste(h);
      expect(h.file("Home")).toBe(before);
      expect(dimmed(h)).toEqual([]);
    });
  });

  describe("pasting copied tasks", () => {
    // @tg: verifies:: [[openspec:task-clipboard#Pasting copied tasks#Duplicate in place]]
    it("duplicates a task right below it and selects the copy", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await select(h, "a");
      const original = h.ctx.selectedId;
      await copy(h);
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] a", "- [ ] b"]);
      expect(h.ctx.selectedId).not.toBe(original);
      expect(h.ctx.selectedId).toBe(h.store.lists[0].tasks[1].id);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting copied tasks#What a copy drops]]
    it("gives the copy today's created date and no postponed counter or block id", async () => {
      const h = await setup({
        files: { Home: "- [ ] Pay rent ➕ 2026-12-01 📅 2026-12-27 [postponed::2] ^rent" },
        settings: { ...ALL, setCreatedDate: true },
        now: "2026-12-18T10:00",
      });
      await select(h, "Pay rent");
      await copy(h);
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] Pay rent ➕ 2026-12-01 📅 2026-12-27 [postponed::2] ^rent", "- [ ] Pay rent ➕ 2026-12-18 📅 2026-12-27"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting copied tasks#Copy keeps the time spent]]
    it("keeps the estimate and the time spent in the copy", async () => {
      const h = await setup({ files: { Home: "- [ ] Report [estimate::2h] [spent::1h]" }, settings: ALL });
      await select(h, "Report");
      await copy(h);
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] Report [estimate::2h] [spent::1h]", "- [ ] Report [estimate::2h] [spent::1h]"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting copied tasks#Completed task stays completed]]
    it("pastes a completed task as completed", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "all" } });
      await h.click(h.railItem("Home"));
      h.clipboard.text = "- [x] Send invoice ✅ 2026-12-05";
      h.root.focus();
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [x] Send invoice ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting copied tasks#Undo a paste]]
    it("removes all pasted tasks with one undo", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.click(h.railItem("Home"));
      h.clipboard.text = "- [ ] x\n- [ ] y\n- [ ] z";
      h.root.focus();
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] x", "- [ ] y", "- [ ] z"]);
      await h.press("z", { ctrl: true });
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting copied tasks#Paste several times]]
    it("adds one copy per paste", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] x" }, settings: ALL });
      await select(h, "x");
      await copy(h);
      await select(h, "a");
      await paste(h);
      await select(h, "a");
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] x", "- [ ] x"]);
    });

    it("ends batch mode when pasting in batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.click(h.railItem("Home"));
      h.clipboard.text = "- [ ] x";
      await h.click(h.button("Batch"));
      h.root.focus();
      await paste(h);
      expect(h.ctx.batchMode).toBe(false);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] x"]);
    });
  });

  describe("paste target", () => {
    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Paste into a day]]
    it("gives a cut task the date of the day card it is pasted into", async () => {
      const h = await setup({ files: { Work: "- [ ] a 📅 2026-12-18", Home: "- [ ] b 📅 2026-12-19" }, settings: { defaultSection: "day" }, now: "2026-12-18T10:00" });
      await select(h, "a");
      await cut(h);
      await select(h, "b");
      await paste(h);
      expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-19 [postponed::1]"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Paste into a quadrant]]
    it("gives a pasted copy the flags of the quadrant", async () => {
      const h = await setup({ files: { Work: "- [ ] a\n- [ ] q [important::yes] [urgent::yes]" }, settings: { defaultSection: "matrix" } });
      await select(h, "a");
      await copy(h);
      await select(h, "q");
      await paste(h);
      expect(h.lines("Work")).toEqual(["- [ ] a", "- [ ] q [important::yes] [urgent::yes]", "- [ ] a [important::yes] [urgent::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Paste into a list]]
    it("moves a cut task into the list of the selected task and keeps its date", async () => {
      const h = await setup({ files: { Work: "- [ ] x 📅 2026-12-20", Home: "- [ ] a" }, settings: ALL });
      await select(h, "x");
      await cut(h);
      await select(h, "a");
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] x 📅 2026-12-20"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Nothing selected]]
    it("adds the copy to the shown list with nothing selected", async () => {
      const h = await setup({ files: { Home: "", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
      await h.click(h.railItem("Work"));
      await select(h, "w");
      await copy(h);
      await h.click(h.railItem("Home"));
      h.ctx.selectedId = null;
      await h.advance(0);
      h.root.focus();
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] w"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Nothing selected in My day]]
    it("dates the copy today in My day with nothing selected, in the list it was copied from", async () => {
      const h = await setup({ files: { Work: "- [ ] a" }, settings: { defaultSection: "all" }, now: "2026-12-18T10:00" });
      await select(h, "a");
      await copy(h);
      await h.click(h.railItem("My day"));
      h.ctx.selectedId = null;
      await h.advance(0);
      h.root.focus();
      await paste(h);
      expect(h.lines("Work")).toEqual(["- [ ] a", "- [ ] a 📅 2026-12-18"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Paste from a list menu]]
    it("pastes into the list of a sidebar entry's menu", async () => {
      const h = await setup({ files: { Home: "", Work: "- [ ] w" }, settings: ALL });
      await select(h, "w");
      await copy(h);
      await h.contextmenu(h.railItem("Home"));
      await h.chooseMenu("Paste (Ctrl+V)");
      expect(h.lines("Home")).toEqual(["- [ ] w"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Paste into an hour slot]]
    it("gives a cut task the shown day and the hour of the selected task's slot in Schedule", async () => {
      const h = await setup({ files: { Work: "- [ ] a 📅 2026-12-18 ⏰ 09:20", Home: "- [ ] b 📅 2026-12-19 ⏰ 14:30" }, settings: { defaultSection: "all" }, now: "2026-12-18T10:00" });
      await select(h, "a");
      await cut(h);
      await h.click(h.railItem("Schedule"));
      h.ctx.scheduleOffset = 1;
      h.ctx.selectedId = h.store.find(h.store.list("Home")!.tasks[0].id)!.task.id;
      await h.advance(0);
      h.root.focus();
      await paste(h);
      expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-19 ⏰ 14:00 [postponed::1]"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Paste into the all-day area]]
    it("keeps the time of a copy pasted after an untimed task in Schedule", async () => {
      const h = await setup({ files: { Work: "- [ ] a ⏰ 09:20", Home: "- [ ] b 📅 2026-12-19" }, settings: { defaultSection: "all" }, now: "2026-12-18T10:00" });
      await select(h, "a");
      await copy(h);
      await h.click(h.railItem("Schedule"));
      h.ctx.scheduleOffset = 1;
      await h.advance(0);
      await select(h, "b");
      await paste(h);
      expect(h.lines("Work")).toEqual(["- [ ] a ⏰ 09:20", "- [ ] a 📅 2026-12-19 ⏰ 09:20"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Paste from a day card's menu]]
    it("dates a cut task with Paste in the ⋯ menu of an empty day card", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-21" }, settings: { defaultSection: "week" }, now: "2026-12-21T10:00" });
      await select(h, "a");
      await cut(h);
      await h.click(h.$(".qx-sec-more-btn", dayCard(h, "Sat"))!);
      await h.chooseMenu("Paste (Ctrl+V)");
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] a 📅 2026-12-26/);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Paste from a quadrant's menu]]
    it("gives a copy the flags of the quadrant whose ⋯ menu pastes it", async () => {
      const h = await setup({ files: { Work: "- [ ] a" }, settings: { defaultSection: "matrix" } });
      await select(h, "a");
      await copy(h);
      await h.click(h.$(".qx-sec-more-btn", quad(h, "q3"))!);
      await h.chooseMenu("Paste (Ctrl+V)");
      expect(h.lines("Work")).toEqual(["- [ ] a", "- [ ] a [urgent::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Paste from a day heading of the timeline]]
    it("dates a cut task from the menu of a day heading of the timeline", async () => {
      const h = await setup({ files: { Work: "- [ ] a 📅 2026-12-21" }, settings: { defaultSection: "week", weekLayout: "board" }, now: "2026-12-21T10:00" });
      h.ctx.selectedId = h.store.lists[0].tasks[0].id;
      h.ctx.render();
      await cut(h);
      const head = h.$(".qx-tlb-head[data-date='2026-12-26']")!;
      await h.contextmenu(head);
      const titles = h.menu.titles();
      expect(titles).toEqual(["New task", "Paste (Ctrl+V)"]);
      h.menu.hide();
      await h.click(h.$(".qx-sec-more-btn", head)!);
      expect(h.menu.titles()).toEqual(titles);
      await h.chooseMenu("Paste (Ctrl+V)");
      expect(h.lines("Work")[0]).toContain("📅 2026-12-26");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Goals and the history sections]]
    it.each(["Goals", "Recently deleted", "Activity"])("refuses to paste in %s", async (section) => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await select(h, "a");
      await copy(h);
      await h.click(h.railItem(section));
      h.root.focus();
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(h.notices).toContain("Tasks can't be pasted here");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#No Paste in task menus without a target]]
    it.each([
      ["recurring", ".qx-task"],
      ["goals", ".qx-goal-task"],
    ])("offers no Paste in the task menu in %s", async (defaultSection, row) => {
      const h = await setup({ files: { Home: "- [ ] a 🔁 every day [goal::[[G]]]\n- [ ] b [goal::[[G]]]", "Projects/Goals/G.md": "" }, settings: { defaultSection } as never });
      await h.contextmenu(h.$(row)!.querySelector(".qx-task-line")!);
      expect(h.menu.titles()).toContain("Copy (Ctrl+C)");
      expect(h.menu.titles()).not.toContain("Paste (Ctrl+V)");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste target#Board without a target]]
    it("refuses to paste in Recurring", async () => {
      const h = await setup({ files: { Home: "- [ ] a 🔁 every day" }, settings: { defaultSection: "recurring" } });
      const before = h.file("Home");
      await select(h, "a");
      await copy(h);
      await paste(h);
      expect(h.file("Home")).toBe(before);
      expect(h.notices).toContain("Tasks can't be pasted here");
    });
  });

  describe("paste position", () => {
    // @tg: verifies:: [[openspec:task-clipboard#Paste position#After the selected task]]
    it("places a cut task right after the selected task in the file", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
      await select(h, "c");
      await cut(h);
      await select(h, "a");
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] c", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste position#In a day under manual order]]
    it("renumbers the day with the pasted task right after the selected one", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-05 [order::1]\n- [ ] b 📅 2026-12-05 [order::2]\n- [ ] x 📅 2026-12-06" },
        settings: { defaultSection: "day", sortMode: "manual" },
      });
      await select(h, "x");
      await cut(h);
      await select(h, "a");
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [order::1]", "- [ ] b 📅 2026-12-05 [order::3]", "- [ ] x 📅 2026-12-05 [order::2]"]);
      expect(h.titles(dayCard(h, "Today").querySelector(".qx-day-card-body")!)).toEqual(["a", "x", "b"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste position#After a subtask]]
    it("pastes after a selected subtask as a subtask of its parent", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] c\n  - [ ] d", Work: "- [ ] x" }, settings: ALL });
      await select(h, "x");
      await copy(h);
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await select(h, "c");
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] c", "  - [ ] x", "  - [ ] d"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste position#Cut subtask to the top level]]
    it("makes a cut subtask a top-level task after the selected top-level task", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] c\n- [ ] a" }, settings: ALL });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await select(h, "c");
      await cut(h);
      await select(h, "a");
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] p", "- [ ] a", "- [ ] c"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste position#Sort mode kept]]
    it("keeps the sort mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] x [important::yes]" }, settings: { defaultSection: "all", sortMode: "smart" } });
      await select(h, "x");
      await copy(h);
      await select(h, "a");
      await paste(h);
      expect(h.settings.sortMode).toBe("smart");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] x [important::yes]"]);
      expect(h.titles(h.$(".qx-list-section[data-list='Home']")!)).toEqual(["x", "a"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Paste position#Several tasks keep their order]]
    it("places several pasted tasks in the order of the clipboard", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      h.clipboard.text = "- [ ] x\n- [ ] y";
      await select(h, "a");
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] x", "- [ ] y", "- [ ] b"]);
    });
  });

  describe("pasting task lines from outside", () => {
    // @tg: verifies:: [[openspec:task-clipboard#Pasting task lines from outside#Task lines from a note]]
    it("adds task lines copied in a note as they are", async () => {
      const h = await setup({ files: { Travel: "" }, settings: { defaultSection: "all" } });
      await h.click(h.railItem("Travel"));
      h.clipboard.text = "- [ ] Book flights 📅 2026-12-22\n- [x] Renew passport ✅ 2026-12-10";
      h.root.focus();
      await paste(h);
      expect(h.lines("Travel")).toEqual(["- [ ] Book flights 📅 2026-12-22", "- [x] Renew passport ✅ 2026-12-10"]);
      expect(h.notices).toContain("Pasted 2 tasks");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting task lines from outside#Subtasks and notes]]
    it("reads indented lines as the note and subtasks of the task above", async () => {
      const h = await setup({ files: { Travel: "" }, settings: { defaultSection: "all" } });
      await h.click(h.railItem("Travel"));
      h.clipboard.text = "- [ ] Pack\n  > light bag\n  - [ ] Charger";
      h.root.focus();
      await paste(h);
      expect(h.lines("Travel")).toEqual(["- [ ] Pack", "  > light bag", "  - [ ] Charger"]);
      const pack = h.store.list("Travel")!.tasks[0];
      expect(pack.note).toEqual(["light bag"]);
      expect(pack.children.map((c) => c.title)).toEqual(["Charger"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting task lines from outside#Block id dropped]]
    it("drops the block id of a pasted line", async () => {
      const h = await setup({ files: { Work: "" }, settings: { defaultSection: "all" } });
      await h.click(h.railItem("Work"));
      h.clipboard.text = "- [ ] Review the plan ^review";
      h.root.focus();
      await paste(h);
      expect(h.lines("Work")).toEqual(["- [ ] Review the plan"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting task lines from outside#Plain text]]
    it("creates nothing from plain text", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "all" } });
      await h.click(h.railItem("Home"));
      const before = h.file("Home");
      h.clipboard.text = "milk\neggs";
      h.root.focus();
      await paste(h);
      expect(h.file("Home")).toBe(before);
      expect(h.notices).toContain("The clipboard holds no tasks");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting task lines from outside#Bullets without a checkbox]]
    it("creates nothing when a top-level line has no checkbox", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "all" } });
      await h.click(h.railItem("Home"));
      const before = h.file("Home");
      h.clipboard.text = "- milk\n- [ ] eggs";
      h.root.focus();
      await paste(h);
      expect(h.file("Home")).toBe(before);
      expect(h.notices).toContain("The clipboard holds no tasks");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Pasting task lines from outside#Other field names]]
    it("writes fields with the configured names", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "all" } });
      await h.click(h.railItem("Home"));
      h.clipboard.text = "- [ ] a [重要::是]";
      h.root.focus();
      await paste(h);
      expect(h.lines("Home")).toEqual(["- [ ] a [important::yes]"]);
    });
  });

  describe("browser clipboard keys kept", () => {
    // @tg: verifies:: [[openspec:task-clipboard#Browser clipboard keys kept#Copy selected text]]
    it("leaves copying selected text to the browser", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n  > send the invoice" }, settings: ALL });
      await select(h, "a");
      // Text selected with the mouse outside a text field (jsdom has no rendered note preview: the row's title stands in)
      const range = document.createRange();
      range.selectNodeContents(h.row("a").querySelector(".qx-title-text")!);
      document.getSelection()!.removeAllRanges();
      document.getSelection()!.addRange(range);
      await copy(h);
      document.getSelection()!.removeAllRanges();
      expect(h.clipboard.text).not.toMatch(/^- \[ \]/);
      expect(h.notices.some((n) => n.startsWith("Copied"))).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Browser clipboard keys kept#Paste into the search box]]
    it("pastes into the search box", async () => {
      const h = await setup({ files: { Home: "- [ ] b" }, settings: ALL });
      h.clipboard.text = "- [ ] a";
      const search = h.$<HTMLInputElement>(".qx-header .qx-search")!;
      search.focus();
      await paste(h);
      expect(search.value).toBe("- [ ] a");
      expect(h.lines("Home")).toEqual(["- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Browser clipboard keys kept#Cut in the title field]]
    it("cuts text from the drawer's title field", async () => {
      const h = await setup({ files: { Home: "- [ ] invoice" }, settings: ALL });
      await select(h, "invoice");
      const title = h.$<HTMLTextAreaElement>(".qx-detail-title")!;
      title.focus();
      title.setSelectionRange(0, 3);
      await cut(h);
      expect(h.clipboard.text).toBe("inv");
      expect(title.value).toBe("oice");
      expect(dimmed(h)).toEqual([]);
    });
  });

  describe("clipboard controls", () => {
    // @tg: verifies:: [[openspec:task-clipboard#Clipboard controls#Copy from the menu]]
    it("copies from the task menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Copy (Ctrl+C)");
      expect(h.clipboard.text).toBe("- [ ] a");
      expect(h.notices).toContain("Copied 1 task");
    });

    // @tg: verifies:: [[openspec:task-clipboard#Clipboard controls#Keys in the menu]]
    it("names the keys in the desktop app", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await h.contextmenu(line(h.row("a")));
      expect(h.menu.titles()).toEqual(expect.arrayContaining(["Cut (Ctrl+X)", "Copy (Ctrl+C)", "Paste (Ctrl+V)"]));
    });

    // @tg: verifies:: [[openspec:task-clipboard#Clipboard controls#Cmd on macOS]]
    it("names Cmd on macOS", async () => {
      const platform = Platform as { isMacOS?: boolean };
      platform.isMacOS = true;
      try {
        const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
        await h.contextmenu(line(h.row("a")));
        expect(h.menu.titles()).toContain("Copy (Cmd+C)");
        await h.click(h.button("Batch"));
        expect(h.$(".qx-batch-copy")!.getAttribute("aria-label")).toBe("Copy (Cmd+C)");
      } finally {
        platform.isMacOS = false;
      }
    });

    // @tg: verifies:: [[openspec:task-clipboard#Clipboard controls#Phone menu]]
    it("offers Cut, Copy and Paste without key names on a phone", async () => {
      const was = Platform.isMobile;
      Platform.isMobile = true;
      try {
        const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL, coarse: true, width: 400 });
        await h.touch(line(h.row("a")), { x: 10, y: 10 }, { x: 10, y: 10 }, 600);
        expect(h.menu.titles()).toEqual(expect.arrayContaining(["Cut", "Copy", "Paste"]));
      } finally {
        Platform.isMobile = was;
      }
    });

    // @tg: verifies:: [[openspec:task-clipboard#Clipboard controls#Batch bar buttons]]
    it("cuts the selection with the batch bar's Cut button", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await batch(h, "a", "b");
      expect(h.$(".qx-batch-cut")!.getAttribute("aria-label")).toBe("Cut (Ctrl+X)");
      await h.click(h.$(".qx-batch-cut")!);
      expect(h.ctx.batchMode).toBe(false);
      expect(dimmed(h)).toEqual(["a", "b"]);
      expect(h.notices.some((n) => n.startsWith("Cut 2 tasks"))).toBe(true);
    });

    it("disables Cut and Copy in the batch bar while nothing is selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await h.click(h.button("Batch"));
      expect((h.$(".qx-batch-cut") as HTMLButtonElement).disabled).toBe(true);
      expect((h.$(".qx-batch-copy") as HTMLButtonElement).disabled).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Clipboard controls#Menu on a selected batch row]]
    it("copies the whole selection from the menu of a selected row", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await batch(h, "a", "b");
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Copy (Ctrl+C)");
      expect(h.clipboard.text).toBe("- [ ] a\n- [ ] b");
      expect(h.ctx.batchMode).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Clipboard controls#Paste from the phone menu]]
    it("pastes from the phone's ⋯ menu", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "all" }, coarse: true, width: 400 });
      await h.click(h.railItem("Home"));
      h.clipboard.text = "- [ ] w";
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Paste");
      expect(h.lines("Home")).toEqual(["- [ ] w"]);
    });
  });

  describe("clipboard failures", () => {
    // @tg: verifies:: [[openspec:task-clipboard#Clipboard failures#Write refused]]
    it("reports a refused write and marks nothing as cut", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      h.clipboard.failing = true;
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Cut (Ctrl+X)");
      expect(h.notices).toContain("Could not copy to the clipboard");
      expect(h.notices.some((n) => n.startsWith("Cut"))).toBe(false);
      expect(dimmed(h)).toEqual([]);
      await select(h, "a");
      await cut(h);
      expect(dimmed(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-clipboard#Clipboard failures#Read refused]]
    it("reports a refused read and changes nothing", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      const before = h.file("Home");
      h.clipboard.text = "- [ ] x";
      h.clipboard.unreadable = true;
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Paste (Ctrl+V)");
      expect(h.notices).toContain("Could not read the clipboard");
      expect(h.file("Home")).toBe(before);
    });
  });
});
