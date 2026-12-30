// @vitest-environment jsdom
// UI tests for openspec/specs/commands/spec.md
// Commands run as the command palette or a bound hotkey runs them: through their `checkCallback` (see
// `runCommand`, `pressHotkey`, `available` and `palette` in the harness). Real key presses for hotkeys need Obsidian
// itself; these tests check what the plugin decides.
import { describe, expect, it } from "vitest";
import { Modal } from "obsidian";
import { COMMAND_IDS } from "../fixtures/command-ids";
import type { Harness } from "./harness";
import { setup, text } from "./harness";
import { line } from "./helpers";
import { openSection } from "./history";

const ALL = { defaultSection: "all" as const };

/** Select a task: click its row, which shows it in the detail drawer */
async function select(h: Harness, title: string) {
  await h.click(line(h.row(title)));
  expect(h.ctx.selectedId).not.toBeNull();
}

/** Turn batch mode on and tick the tasks */
async function tick(h: Harness, ...titles: string[]) {
  await h.click(h.button("Batch"));
  for (const t of titles) await h.click(line(h.row(t)));
}

/** A note becomes the active tab: the Quiet Tasks view stays open in the background */
function activateNote(h: Harness) {
  const other = h.app.workspace.getLeaf("tab");
  h.app.workspace.setActiveLeaf(other);
  return other;
}

const title = (h: Harness) => text(h.$(".qx-header .qx-title"));
const picker = () => Modal.openModals.at(-1) as Modal & { inputEl: HTMLInputElement; shownTexts: string[] };

describe("commands", () => {
  describe("commands and their ids", () => {
    // @tg: verifies:: [[openspec:commands#Commands and their ids#Commands in the palette]]
    it("offers the task and view commands while the view is active and a task is selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await select(h, "a");
      expect(h.palette).toEqual(expect.arrayContaining(["Complete or reopen selected task", "Next section"]));
    });

    // @tg: verifies:: [[openspec:commands#Commands and their ids]]
    it("registers every command under its id and name", async () => {
      const h = await setup({ open: false });
      expect(h.app.__commands.map((c) => [c.id, c.name])).toEqual(COMMAND_IDS);
    });

    // @tg: verifies:: [[openspec:commands#Commands and their ids#No default hotkeys]]
    it("gives no command a default hotkey", async () => {
      const h = await setup({ open: false });
      for (const c of h.app.__commands) expect(c.hotkeys).toBeUndefined();
    });

    // @tg: verifies:: [[openspec:commands#Commands and their ids#A bound hotkey survives an update]]
    it("keeps the id of every command of earlier versions", async () => {
      // Obsidian stores hotkeys by command id: an id of the fixture that is renamed or removed loses the user's hotkey
      const h = await setup({ open: false });
      const ids = h.app.__commands.map((c) => c.id);
      for (const [id] of COMMAND_IDS) expect(ids).toContain(id);
      expect(h.command("task-move-to-tomorrow").name).toBe("Move selected task to tomorrow");
    });

    // @tg: verifies:: [[openspec:commands#Commands and their ids#Chinese names]]
    it("names the commands in Chinese in a Chinese interface", async () => {
      const h = await setup({ lang: "zh", open: false });
      const names = h.app.__commands.map((c) => c.name);
      expect(names).toContain("下一个视图");
      expect(names).toContain("完成或重新打开所选事项");
      expect(names).toEqual(expect.arrayContaining(["添加到 Quiet Tasks", "为此笔记新建事项"]));
    });
  });

  describe("command availability", () => {
    // @tg: verifies:: [[openspec:commands#Command availability#Task command without a selected task]]
    it("offers no task command while no task is selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      expect(h.available("Delete selected task")).toBe(false);
      expect(h.available("Next section")).toBe(true);
    });

    // @tg: verifies:: [[openspec:commands#Command availability#View command in a note]]
    it("does nothing on a hotkey while a note is the active tab", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: ALL });
      await select(h, "a");
      activateNote(h);
      expect(await h.pressHotkey("Move selected task to tomorrow")).toBe(false);
      expect(await h.pressHotkey("Next section")).toBe(false);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
      expect(h.ctx.section).toBe("all");
    });

    // @tg: verifies:: [[openspec:commands#Command availability]]
    it("offers the commands that open the view, search and copy reports everywhere", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      activateNote(h);
      for (const id of ["open", "open-memos", "quick-add", "search-tasks", "copy-daily-report", "report-copy-weekly", "report-copy-monthly"]) {
        expect(h.available(id)).toBe(true);
      }
      expect(h.palette.some((n) => /selected task|section/i.test(n))).toBe(false);
    });

    // @tg: verifies:: [[openspec:commands#Command availability#Available from the command palette]]
    it("toggles the selected task's important flag from the command palette", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await select(h, "a");
      await h.runCommand("Toggle important on selected task");
      expect(h.store.find(h.ctx.selectedId!)!.task.important).toBe(true);
    });

    // @tg: verifies:: [[openspec:commands#Command availability#Fixed keys keep working]]
    it("keeps the fixed key N working next to a hotkey for the same action", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      h.root.focus();
      await h.press("n");
      expect(h.modals).toHaveLength(1);
      expect(text(h.modal.titleEl) || h.modal.contentEl.textContent).toContain("New task");
      h.modal.close();
      expect(await h.pressHotkey("New task in current section")).toBe(true);
      expect(h.modals).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:commands#Command availability#Hotkey while typing in the drawer]]
    it("saves the note being typed before moving the task to tomorrow", async () => {
      const h = await setup({ files: { Home: "- [ ] report 📅 2026-12-05" }, settings: ALL });
      await select(h, "report");
      const note = h.$<HTMLTextAreaElement>('[data-focus-key="note"]', h.detail!) as unknown as HTMLTextAreaElement;
      await h.type(note, "call back");
      expect(document.activeElement).toBe(note);
      expect(await h.pressHotkey("Move selected task to tomorrow")).toBe(true);
      expect(h.lines("Home")).toEqual(["- [ ] report 📅 2026-12-06 [postponed::1]", "  > call back"]);
    });

    // @tg: verifies:: [[openspec:commands#Command availability#Capture commands in a note]]
    it("offers both capture commands in a note in live preview", async () => {
      const h = await setup({ open: false, files: { Home: "" } });
      await h.openNote("Meeting notes.md", "Send the slides\n", { cursor: 0 });
      expect(h.palette).toEqual(expect.arrayContaining(["Add to Quiet Tasks", "Add task about this note"]));
    });

    // @tg: verifies:: [[openspec:commands#Command availability#Capture commands in the reading view]]
    it("offers only Add task about this note in the reading view", async () => {
      const h = await setup({ open: false, files: { Home: "" } });
      await h.openNote("Meeting notes.md", "Send the slides\n", { mode: "preview" });
      expect(h.palette).toContain("Add task about this note");
      expect(h.palette).not.toContain("Add to Quiet Tasks");
    });
  });

  describe("search tasks command", () => {
    // @tg: verifies:: [[openspec:commands#Search tasks command#Search from a note]]
    it("activates the view, keeps the section and focuses the search box", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      const leaf = h.leaf;
      activateNote(h);
      await h.runCommand("Search tasks");
      expect(h.app.workspace.activeLeaf).toBe(leaf);
      expect(title(h)).toBe("All");
      expect(document.activeElement).toBe(h.$(".qx-header .qx-search"));
    });

    // @tg: verifies:: [[openspec:commands#Search tasks command]]
    it("selects the text in the search box", async () => {
      const h = await setup({ files: { Home: "- [ ] invoice" }, settings: ALL });
      const search = h.$(".qx-header .qx-search") as HTMLInputElement;
      await h.type(search, "invoice");
      search.blur();
      await h.runCommand("Search tasks");
      expect(document.activeElement).toBe(search);
      expect([search.selectionStart, search.selectionEnd]).toEqual([0, 7]);
    });

    // @tg: verifies:: [[openspec:commands#Search tasks command#View not open]]
    it("opens the view on the default section with the focus in the search box", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, open: false, settings: { defaultSection: "day" } });
      await h.runCommand("Search tasks");
      expect(h.leaf).not.toBeNull();
      expect(title(h)).toBe("My day");
      expect(document.activeElement).toBe(h.$(".qx-header .qx-search"));
    });

    // @tg: verifies:: [[openspec:commands#Search tasks command#In Statistics]]
    it.each([
      ["stats", "Statistics"],
      ["memos", "Memos"],
    ])("switches from %s to All", async (section) => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: section } });
      await h.runCommand("Search tasks");
      expect(title(h)).toBe("All");
      expect(document.activeElement).toBe(h.$(".qx-header .qx-search"));
    });

    // @tg: verifies:: [[openspec:commands#Search tasks command]]
    it("opens the search of the phone header first", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL, width: 400 });
      await h.runCommand("Search tasks");
      expect(h.ctx.mobileSearchOpen).toBe(true);
      expect(h.$(".qx-search-wrap")!.classList).toContain("is-mobile-open");
      expect(document.activeElement).toBe(h.$(".qx-header .qx-search"));
    });
  });

  describe("report commands", () => {
    const files = {
      Home: "- [x] laundry ✅ 2026-12-15\n- [x] taxes ✅ 2026-11-20\n- [x] old ✅ 2026-12-10",
    };

    // @tg: verifies:: [[openspec:commands#Report commands#Weekly report from a note]]
    it("copies this week's report from a note", async () => {
      const h = await setup({ files, now: "2026-12-18T10:00" });
      activateNote(h);
      await h.runCommand("Copy weekly report");
      expect(h.clipboard.text!.split("\n")[0]).toBe("## Weekly report · 2026-12-14 ~ 2026-12-20");
      expect(h.clipboard.text).toContain("laundry");
      expect(h.clipboard.text).not.toContain("old");
      expect(h.notices.at(-1)).toBe("Weekly report copied to clipboard");
    });

    // @tg: verifies:: [[openspec:commands#Report commands#Monthly report of the current month]]
    it("copies the current month's report, not the shown month's", async () => {
      const h = await setup({ files, now: "2026-12-18T10:00", settings: { defaultSection: "month" } });
      await h.click(h.button("‹"));
      expect(title(h)).toBe("Nov 2026");
      await h.runCommand("Copy monthly report");
      expect(h.clipboard.text!.split("\n")[0]).toBe("## Monthly report · Dec 2026");
      expect(h.clipboard.text).not.toContain("taxes");
      expect(h.notices.at(-1)).toBe("Report for Dec 2026 copied to clipboard");
    });

    // @tg: verifies:: [[openspec:commands#Report commands#View never opened]]
    it("loads the lists first when the view was never opened", async () => {
      const h = await setup({ files, now: "2026-12-18T10:00", open: false });
      await h.runCommand("Copy weekly report");
      expect(h.clipboard.text).toContain("laundry");
    });

    // @tg: verifies:: [[openspec:commands#Report commands]]
    it("shows the report button's notice when the clipboard fails", async () => {
      const h = await setup({ files, now: "2026-12-18T10:00" });
      h.clipboard.failing = true;
      await h.runCommand("Copy weekly report");
      expect(h.notices.at(-1)).not.toBe("Weekly report copied to clipboard");
    });
  });

  describe("view commands", () => {
    // @tg: verifies:: [[openspec:commands#View commands#New task with section defaults]]
    it("opens New task with today's date in My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "day" } });
      await h.runCommand("New task in current section");
      expect(h.modals).toHaveLength(1);
      expect(h.modal.contentEl.querySelectorAll<HTMLInputElement>("input[type=date]")[1].value).toBe("2026-12-05");
    });

    // @tg: verifies:: [[openspec:commands#View commands#Toggle hide completed]]
    it("shows completed tasks and saves the choice", async () => {
      const h = await setup({ files: { Home: "- [ ] open\n- [x] done ✅ 2026-12-04" }, settings: ALL });
      expect(h.$(".qx-done-head")).toBeNull();
      await h.runCommand("Toggle hide completed");
      expect(h.saved.hideDoneByView.tasks).toBe(false);
      expect(h.$(".qx-header .qx-hide-done-btn")!.getAttribute("aria-pressed")).toBe("true");
      expect(h.$(".qx-done-head")).not.toBeNull();
      await h.restart();
      expect(h.ctx.hideDone()).toBe(false);
    });

    // @tg: verifies:: [[openspec:commands#View commands#Toggle batch mode]]
    it("turns batch mode on and off, clearing the selection", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await h.runCommand("Toggle batch mode");
      expect(h.$$(".qx-batch-chk").length).toBeGreaterThan(0);
      await h.click(line(h.row("a")));
      expect(h.ctx.batchIds.size).toBe(1);
      await h.runCommand("Toggle batch mode");
      expect(h.ctx.batchMode).toBe(false);
      expect(h.ctx.batchIds.size).toBe(0);
      expect(h.$$(".qx-batch-chk")).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:commands#View commands#Switch layout in My week]]
    it("switches My week to the timeline and back", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "week" } });
      await h.runCommand("Switch to the next layout");
      expect(h.saved.weekLayout).toBe("board");
      expect(h.$(".qx-tlb")).not.toBeNull();
      await h.runCommand("Switch to the next layout");
      expect(h.$(".qx-tlb")).toBeNull();
    });

    // @tg: verifies:: [[openspec:commands#View commands#Switch layout]]
    it("switches All to the kanban layout", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      expect(h.$(".qx-col.qx-col-all")).toBeNull();
      await h.runCommand("Switch to the next layout");
      expect(h.saved.boardLayout).toBe("kanban");
      expect(h.$(".qx-col.qx-col-all")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:commands#View commands#Undo]]
    it("restores a deleted task", async () => {
      const h = await setup({ files: { Home: "- [ ] Pay rent\n- [ ] other" }, settings: ALL });
      await select(h, "Pay rent");
      await h.runCommand("Delete selected task");
      expect(h.lines("Home")).toEqual(["- [ ] other"]);
      await h.runCommand("Undo last change");
      expect(h.lines("Home")).toEqual(["- [ ] Pay rent", "- [ ] other"]);
      expect(h.notices.at(-1)).toMatch(/^Undone: /);
    });

    // @tg: verifies:: [[openspec:commands#View commands#Controls the section lacks]]
    it("offers only the commands whose control Statistics has", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "stats" } });
      for (const name of ["Toggle hide completed", "Toggle batch mode", "Switch to the next layout", "Undo last change"]) {
        expect(h.available(name), name).toBe(false);
      }
      expect(h.available("Next section")).toBe(true);
      expect(h.available("Toggle sidebar")).toBe(true);
    });

    // @tg: verifies:: [[openspec:commands#View commands]]
    it.each([
      ["day", true, true, true],
      ["week", true, true, true],
      ["month", false, true, false],
      ["schedule", true, true, false],
      ["memos", false, false, false],
      ["all", true, true, true],
      ["matrix", true, true, false],
      ["unscheduled", true, true, false],
      ["recurring", true, true, false],
    ] as const)("in %s offers hide completed: %s, batch mode: %s, layout: %s", async (section, hide, batch, layout) => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: section } });
      expect(h.available("Toggle hide completed")).toBe(hide);
      expect(h.available("Toggle batch mode")).toBe(batch);
      expect(h.available("Switch to the next layout")).toBe(layout);
      // the header shows the controls of the commands it offers
      expect(!!h.$(".qx-hide-done-btn")).toBe(hide);
      expect(!!h.queryByText("button", /^Batch$/)).toBe(batch);
    });
  });

  describe("section cycling", () => {
    // @tg: verifies:: [[openspec:commands#Section cycling#Next section]]
    it("shows the next section of the sidebar", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "matrix" } });
      await h.runCommand("Next section");
      expect(title(h)).toBe("Schedule");
    });

    // @tg: verifies:: [[openspec:commands#Section cycling#Wrap around]]
    it("wraps around at the ends", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "goals" } });
      await h.runCommand("Next section");
      expect(title(h)).toBe("All");
      await h.runCommand("Previous section");
      expect(title(h)).toBe("Goals");
    });

    // @tg: verifies:: [[openspec:commands#Section cycling]]
    it("walks through the sections in the sidebar's order", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      const seen = [title(h)];
      for (let i = 0; i < 11; i++) {
        await h.runCommand("Next section");
        seen.push(h.ctx.section === "month" ? "My month" : title(h));
      }
      expect(seen).toEqual(["All", "Matrix", "Schedule", "Unscheduled", "Recurring", "Waiting for", "Memos", "My day", "My week", "My month", "Statistics", "Goals"]);
      expect(h.railLabels().slice(0, 12)).toEqual(seen);
    });

    // @tg: verifies:: [[openspec:commands#Section cycling#Recently deleted is not in the cycle]]
    it("skips Recently deleted, and starts over from it", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "waiting" } });
      await h.runCommand("Next section");
      expect(title(h)).toBe("Memos");
      await openSection(h, "Recently deleted");
      await h.runCommand("Next section");
      expect(title(h)).toBe("All");
    });

    // @tg: verifies:: [[openspec:commands#Section cycling#Activity is not in the cycle]]
    it("skips Activity, and starts over from it", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "goals" } });
      await h.runCommand("Next section");
      expect(title(h)).toBe("All");
      await openSection(h, "Activity");
      await h.runCommand("Previous section");
      expect(title(h)).toBe("Goals");
    });

    // @tg: verifies:: [[openspec:commands#Section cycling#From a list]]
    it.each([
      ["Next section", "All"],
      ["Previous section", "Goals"],
    ])("%s from a list shows %s", async (command, section) => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" }, settings: ALL });
      await h.click(h.railItem("Home"));
      expect(title(h)).toBe("Home");
      await h.runCommand(command);
      expect(title(h)).toBe(section);
    });

    // @tg: verifies:: [[openspec:commands#Section cycling]]
    it("saves the memo being edited before switching", async () => {
      const h = await setup({ files: { "Projects/Memos/Idea.md": "first" }, settings: { defaultSection: "memos" } });
      const editor = h.$(".qx-memo-content") as HTMLTextAreaElement;
      await h.type(editor, "second");
      await h.runCommand("Next section");
      expect(title(h)).toBe("My day");
      expect(h.vault.text("Projects/Memos/Idea.md")).toBe("second");
    });
  });

  describe("selected task commands", () => {
    // @tg: verifies:: [[openspec:commands#Selected task commands#Complete and reopen]]
    it("completes the selected task and reopens it", async () => {
      const h = await setup({ files: { Home: "- [ ] Pay rent" }, settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } } });
      await select(h, "Pay rent");
      await h.runCommand("Complete or reopen selected task");
      expect(h.lines("Home")).toEqual(["- [x] Pay rent ✅ 2026-12-05"]);
      await h.runCommand("Complete or reopen selected task");
      expect(h.lines("Home")).toEqual(["- [ ] Pay rent"]);
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands#Move to tomorrow]]
    it("moves the selected task to tomorrow and counts the postponement", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: ALL });
      await select(h, "a");
      await h.runCommand("Move selected task to tomorrow");
      const t = h.store.find(h.ctx.selectedId!)!.task;
      expect(t.due).toBe("2026-12-06");
      expect(t.postponed).toBe(1);
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands#Date commands on a completed task]]
    it("sets the completion date of a completed task and offers no later day", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await select(h, "a");
      await h.runCommand("Complete or reopen selected task");
      await h.store.setCompletionDate(h.ctx.selectedId!, "2026-12-01");
      expect(h.available("Move selected task to tomorrow")).toBe(false);
      expect(h.available("Postpone selected task one week")).toBe(false);
      await h.runCommand("Move selected task to today");
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands]]
    it("moves the selected task to today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-20" }, settings: ALL });
      await select(h, "a");
      await h.runCommand("Move selected task to today");
      expect(h.store.find(h.ctx.selectedId!)!.task.due).toBe("2026-12-05");
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands#Postpone one week]]
    it("sets the date to one week from today", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await select(h, "a");
      await h.runCommand("Postpone selected task one week");
      expect(h.store.find(h.ctx.selectedId!)!.task.due).toBe("2026-12-12");
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands#Duplicate by command]]
    it("duplicates the selected task and keeps it selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-08\n- [ ] b" }, settings: ALL });
      await select(h, "a");
      const id = h.ctx.selectedId;
      await h.runCommand("Duplicate selected task");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-08", "- [ ] a 📅 2026-12-08", "- [ ] b"]);
      expect(h.ctx.selectedId).toBe(id);
      expect(h.notices.at(-1)).toBe("Task duplicated");
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands#Toggle important and urgent]]
    it("toggles the important and urgent flags and the drawer follows", async () => {
      const h = await setup({ files: { Home: "- [ ] Call Anna" }, settings: ALL });
      await select(h, "Call Anna");
      const shownPriority = () => text(h.$(".qx-detail-pri-pills .is-on", h.detail!));
      expect(shownPriority()).toBe("Normal");
      await h.runCommand("Toggle important on selected task");
      await h.runCommand("Toggle urgent on selected task");
      const t = () => h.store.find(h.ctx.selectedId!)!.task;
      expect([t().important, t().urgent]).toEqual([true, true]);
      expect(shownPriority()).toBe("Important & urgent");
      await h.runCommand("Toggle urgent on selected task");
      expect([t().important, t().urgent]).toEqual([true, false]);
      expect(shownPriority()).toBe("Important");
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands#Mark failed only for open tasks]]
    it("offers Mark failed only for open tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] open\n- [x] done ✅ 2026-12-04" }, settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } } });
      await select(h, "open");
      expect(h.available("Mark selected task failed")).toBe(true);
      await h.runCommand("Mark selected task failed");
      expect(h.lines("Home")[0]).toBe("- [-] open ❌ 2026-12-05");
      await h.click(h.$(".qx-done-head")!);
      await select(h, "done");
      expect(h.available("Mark selected task failed")).toBe(false);
      expect(h.available("Complete or reopen selected task")).toBe(true);
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands#Shelve in My day]]
    it("shelves a task in My day and takes it off the shelf again", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, settings: { defaultSection: "day" } });
      await select(h, "a");
      await h.runCommand("Shelve or unshelve selected task");
      const t = () => h.store.find(h.ctx.selectedId!)!.task;
      expect(t().shelved).toBe(true);
      expect(t().due).toBe("2026-12-05");
      const shelf = h.$(".qx-shelf-card")!;
      expect(h.titles(shelf)).toEqual(["a"]);
      await h.click(line(h.row("a", shelf)));
      await h.runCommand("Shelve or unshelve selected task");
      expect(t().shelved).toBe(false);
      expect(h.$(".qx-shelf-card")).toBeNull();
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands#Shelve not offered elsewhere]]
    it("does not offer shelving outside My day and My week, nor for subtasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n  - [ ] sub" }, settings: ALL });
      await select(h, "a");
      expect(h.available("Shelve or unshelve selected task")).toBe(false);
      await h.runCommand("Open My week");
      expect(h.available("Shelve or unshelve selected task")).toBe(true);
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      await select(h, "sub");
      expect(h.available("Shelve or unshelve selected task")).toBe(false);
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands#Delete and undo]]
    it("deletes the task with its subtasks, closes the drawer, and undo brings them back", async () => {
      const lines = ["- [ ] Pay rent", "  - [ ] transfer", "  - [ ] receipt", "- [ ] other"];
      const h = await setup({ files: { Home: lines.join("\n") }, settings: ALL });
      await select(h, "Pay rent");
      await h.runCommand("Delete selected task");
      expect(h.lines("Home")).toEqual(["- [ ] other"]);
      expect(h.detail).toBeNull();
      expect(h.notices.at(-1)).toBe("Deleted");
      await h.runCommand("Undo last change");
      expect(h.lines("Home")).toEqual(lines);
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands#Open in file]]
    it("opens the list file with the cursor on the subtask's line", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] first child\n  - [ ] second child" }, settings: ALL });
      await h.click(h.$(".qx-chevron", h.row("parent"))!);
      await select(h, "second child");
      await h.runCommand("Open selected task in its file");
      const view = h.app.workspace.activeLeaf!.view as unknown as { file: { path: string }; editor: { cursor: { line: number } | null } };
      expect(view.file.path).toBe("Projects/Tasks/Home.md");
      expect(h.file("Home")!.split("\n")[view.editor.cursor!.line]).toBe("  - [ ] second child");
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands#Only one list]]
    it("does not offer moving to another list when there is only one list", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a" }, settings: ALL });
      await select(h, "a");
      expect(h.available("Move selected task to list…")).toBe(false);
    });

    // @tg: verifies:: [[openspec:commands#Selected task commands]]
    it("checks again after saving the drawer's edits: the task commands run as one undo step each", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await select(h, "a");
      await h.runCommand("Postpone selected task one week");
      await h.runCommand("Undo last change");
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });
  });

  describe("task commands in batch mode", () => {
    // @tg: verifies:: [[openspec:commands#Task commands in batch mode#Complete the ticked tasks]]
    it("completes the open ticked tasks, leaves the completed one and keeps batch mode", async () => {
      const h = await setup({
        files: { Home: "- [ ] A\n- [ ] B\n- [x] C ✅ 2026-12-04" },
        settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.$(".qx-done-head")!);
      await tick(h, "A", "B", "C");
      await h.runCommand("Complete or reopen selected task");
      expect(h.lines("Home")).toEqual(["- [x] A ✅ 2026-12-05", "- [x] B ✅ 2026-12-05", "- [x] C ✅ 2026-12-04"]);
      expect(h.ctx.batchMode).toBe(true);
      expect(h.notices.at(-1)).toBe("Completed 2 tasks");
    });

    // @tg: verifies:: [[openspec:commands#Task commands in batch mode#Postpone the ticked tasks]]
    it("postpones the ticked tasks one week as one undo step", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-01\n- [ ] b 📅 2026-12-03" }, settings: { ...ALL, autoPostpone: false } });
      await tick(h, "a", "b");
      await h.runCommand("Postpone selected task one week");
      expect(h.lines("Home").map((l) => l.match(/📅 (\S+)/)![1])).toEqual(["2026-12-12", "2026-12-12"]);
      await h.runCommand("Undo last change");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-01", "- [ ] b 📅 2026-12-03"]);
    });

    // @tg: verifies:: [[openspec:commands#Task commands in batch mode]]
    it.each([
      ["Move selected task to today", "2026-12-05"],
      ["Move selected task to tomorrow", "2026-12-06"],
    ])("%s moves every ticked task", async (command, date) => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-20\n- [ ] b 📅 2026-12-21" }, settings: ALL });
      await tick(h, "a", "b");
      await h.runCommand(command);
      expect(h.lines("Home").map((l) => l.match(/📅 (\S+)/)![1])).toEqual([date, date]);
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.batchIds.size).toBe(2);
    });

    // @tg: verifies:: [[openspec:commands#Task commands in batch mode]]
    it("shelves the ticked tasks in My day unless all of them are shelved", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, settings: { defaultSection: "day" } });
      await tick(h, "a", "b");
      await h.runCommand("Shelve or unshelve selected task");
      expect(h.store.lists[0].tasks.map((t) => t.shelved)).toEqual([true, true]);
      await h.runCommand("Shelve or unshelve selected task");
      expect(h.store.lists[0].tasks.map((t) => t.shelved)).toEqual([false, false]);
    });

    // @tg: verifies:: [[openspec:commands#Task commands in batch mode#Move the ticked tasks]]
    it("moves the ticked tasks to the chosen list", async () => {
      const h = await setup({ files: { Inbox: "- [ ] A", Work: "- [ ] B" }, settings: ALL });
      await tick(h, "A", "B");
      await h.runCommand("Move selected task to list…");
      expect(picker().shownTexts).toEqual(["Inbox", "Work"]);
      await h.type(picker().inputEl, "Work");
      await h.press("Enter", {}, picker().inputEl);
      expect(h.lines("Work")).toEqual(["- [ ] B", "- [ ] A"]);
      expect(h.lines("Inbox")).toEqual([]);
      expect(h.notices.at(-1)).toMatch(/^Moved 1 task/);
    });

    // @tg: verifies:: [[openspec:commands#Task commands in batch mode#Delete the ticked tasks]]
    it("deletes the ticked tasks as one undo step", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d" }, settings: ALL });
      await tick(h, "a", "b", "c");
      await h.runCommand("Delete selected task");
      expect(h.lines("Home")).toEqual(["- [ ] d"]);
      await h.runCommand("Undo last change");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c", "- [ ] d"]);
    });

    // @tg: verifies:: [[openspec:commands#Task commands in batch mode#Commands without a batch form]]
    it("offers no command without a batch form", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await select(h, "a");
      await tick(h, "a", "b");
      for (const name of ["Mark selected task failed", "Toggle important on selected task", "Toggle urgent on selected task", "Open selected task in its file"]) {
        expect(h.available(name), name).toBe(false);
      }
      expect(h.available("Delete selected task")).toBe(true);
    });

    // @tg: verifies:: [[openspec:commands#Task commands in batch mode#Batch details open]]
    it("offers no command that changes tasks while the batch details are open", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
      await tick(h, "a", "b");
      await h.runCommand("Duplicate selected task");
      const before = h.palette;
      const file = h.file("Home");
      const changing = (names: string[]) => names.filter((n) => /selected task|^Undo last change$|^Paste tasks$/.test(n));
      expect(changing(before)).toEqual(expect.arrayContaining(["Delete selected task", "Undo last change", "Paste tasks"]));
      await h.click(h.$(".qx-batch-details")!);
      expect(changing(h.palette)).toEqual([]);
      expect(h.palette).toEqual(before.filter((n) => !changing([n]).length));
      for (const name of ["Delete selected task", "Complete or reopen selected task", "Undo last change"]) expect(await h.pressHotkey(name)).toBe(false);
      expect(h.file("Home")).toBe(file);
      expect(h.ctx.batchDetail).not.toBeNull();
      await h.click(h.button("Cancel", h.$(".qx-batch-detail")!));
      expect(h.palette).toEqual(before);
    });

    // @tg: verifies:: [[openspec:commands#Task commands in batch mode#Nothing ticked]]
    it("offers no task command while nothing is ticked, even with a task in the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await select(h, "a");
      await h.runCommand("Toggle batch mode");
      expect(h.palette.filter((n) => n.includes("selected task"))).toEqual([]);
    });
  });

  describe("clipboard and keyboard move commands", () => {
    // @tg: verifies:: [[openspec:commands#Clipboard and keyboard move commands#Move down by command]]
    it("moves the selected task down and keeps it selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { ...ALL, sortMode: "manual" } });
      await select(h, "a");
      const id = h.ctx.selectedId;
      await h.runCommand("Move selected task down");
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] a", "- [ ] c"]);
      expect(h.ctx.selectedId).toBe(id);
      await h.runCommand("Move selected task up");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
    });

    // @tg: verifies:: [[openspec:commands#Clipboard and keyboard move commands#Cut and paste by command]]
    it("cuts a task and pastes it after the selected task of another list", async () => {
      const h = await setup({ files: { Work: "- [ ] a", Home: "- [ ] b" }, settings: ALL });
      await select(h, "a");
      await h.runCommand("Cut selected tasks");
      expect(h.row("a").classList).toContain("is-cut");
      await select(h, "b");
      await h.runCommand("Paste tasks");
      expect(h.lines("Work")).toEqual([]);
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:commands#Clipboard and keyboard move commands#Copy the ticked tasks]]
    it("copies the ticked tasks and keeps batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await tick(h, "a", "b");
      await h.runCommand("Copy selected tasks");
      expect(h.clipboard.text).toBe("- [ ] a\n- [ ] b");
      expect(h.ctx.batchMode).toBe(true);
    });

    // @tg: verifies:: [[openspec:commands#Task commands in batch mode#Duplicate the ticked tasks]]
    it("duplicates the ticked tasks in one undo step and keeps batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
      await tick(h, "a", "c");
      await h.runCommand("Duplicate selected task");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] a", "- [ ] b", "- [ ] c", "- [ ] c"]);
      expect(h.ctx.batchMode).toBe(true);
      expect(h.notices.at(-1)).toBe("Duplicated 2 tasks");
      await h.runCommand("Undo last change");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
    });

    // @tg: verifies:: [[openspec:commands#Task commands in batch mode]]
    it("moves the ticked tasks as a block and keeps batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { ...ALL, sortMode: "manual" } });
      await tick(h, "a", "b");
      await h.runCommand("Move selected task down");
      expect(h.lines("Home")).toEqual(["- [ ] c", "- [ ] a", "- [ ] b"]);
      expect(h.ctx.batchMode).toBe(true);
    });

    // @tg: verifies:: [[openspec:commands#Clipboard and keyboard move commands#Paste with nothing selected]]
    it("pastes into the shown list with nothing selected", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.click(h.railItem("Home"));
      h.clipboard.text = "- [ ] x";
      expect(h.ctx.selectedId).toBeNull();
      await h.runCommand("Paste tasks");
      expect(h.lines("Home")).toEqual(["- [ ] x"]);
    });

    // @tg: verifies:: [[openspec:commands#Clipboard and keyboard move commands#Not offered in Recurring]]
    it("offers no move and no paste command in Recurring", async () => {
      const h = await setup({ files: { Home: "- [ ] a 🔁 every day" }, settings: { defaultSection: "recurring" } });
      await select(h, "a");
      expect(h.palette).not.toContain("Move selected task up");
      expect(h.palette).not.toContain("Paste tasks");
      expect(h.palette).toContain("Copy selected tasks");
    });

    it("offers no move command for a completed task", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-01" }, settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".qx-done-head")!);
      await select(h, "a");
      expect(h.palette).not.toContain("Move selected task down");
      expect(h.palette).toContain("Cut selected tasks");
    });
  });

  describe("list picker", () => {
    const files = { Inbox: "- [ ] Call Anna", Work: "- [ ] report", Home: "- [ ] dishes" };
    const settings = { ...ALL, listOrder: ["Inbox", "Work", "Home"] };

    // @tg: verifies:: [[openspec:commands#List picker#Pick a list]]
    it("moves the task to the end of the list chosen by typing and Enter, and the drawer keeps showing it", async () => {
      const h = await setup({ files, settings });
      await select(h, "Call Anna");
      await h.runCommand("Move selected task to list…");
      await h.type(picker().inputEl, "ho");
      expect(picker().shownTexts).toEqual(["Home"]);
      await h.press("Enter", {}, picker().inputEl);
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Home")).toEqual(["- [ ] dishes", "- [ ] Call Anna"]);
      expect(h.lines("Inbox")).toEqual([]);
      expect(h.detail).not.toBeNull();
      expect((h.$(".qx-detail-title", h.detail!) as HTMLTextAreaElement | HTMLInputElement).value).toBe("Call Anna");
    });

    // @tg: verifies:: [[openspec:commands#List picker#Own list is not offered]]
    it("lists the other lists in the sidebar's order", async () => {
      const h = await setup({ files, settings });
      await select(h, "Call Anna");
      await h.runCommand("Move selected task to list…");
      expect(picker().shownTexts).toEqual(["Work", "Home"]);
      expect(picker().inputEl.placeholder).toBe("Enter list name");
    });

    const instructions = (h: Harness) => h.modal.modalEl.querySelector(".prompt-instructions")!.textContent;

    // @tg: verifies:: [[openspec:commands#New list from the list picker#Move to a new list]]
    it("creates the typed list with Shift+Enter, although another list matches, and moves the task there", async () => {
      const h = await setup({ files, settings });
      await select(h, "Call Anna");
      await h.runCommand("Move selected task to list…");
      expect(instructions(h)).toBe("Moving task Call Anna · shift ↵to create a new list");
      await h.type(picker().inputEl, " Ho ");
      await h.press("Enter", { shift: true }, picker().inputEl);
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Ho")).toEqual(["- [ ] Call Anna"]);
      expect(h.lines("Inbox")).toEqual([]);
      expect(h.notices).toContain('Created "Ho"');
    });

    // @tg: verifies:: [[openspec:commands#New list from the list picker#Nothing typed]]
    it("asks for the new list's name when nothing is typed", async () => {
      const h = await setup({ files, settings });
      await select(h, "Call Anna");
      await h.runCommand("Move selected task to list…");
      await h.press("Enter", { shift: true }, picker().inputEl);
      expect(h.modal.titleEl.textContent).toBe("New list");
      expect(h.lines("Inbox")).toEqual(["- [ ] Call Anna"]);
      await h.type(h.modal.contentEl.querySelector("input")!, "Calls");
      await h.click(h.button("OK", h.modal.contentEl));
      expect(h.lines("Calls")).toEqual(["- [ ] Call Anna"]);
    });

    // @tg: verifies:: [[openspec:commands#New list from the list picker#Name of an existing list]]
    it("uses an offered list of that name, and refuses the task's own list", async () => {
      const h = await setup({ files, settings });
      await select(h, "Call Anna");
      await h.runCommand("Move selected task to list…");
      await h.type(picker().inputEl, "inbox");
      await h.press("Enter", { shift: true }, picker().inputEl);
      expect(h.lines("Inbox")).toEqual(["- [ ] Call Anna"]);
      expect(h.notices.at(-1)).toContain("Inbox");
      await h.runCommand("Move selected task to list…");
      await h.type(picker().inputEl, "home");
      await h.press("Enter", { shift: true }, picker().inputEl);
      expect(h.lines("Home")).toEqual(["- [ ] dishes", "- [ ] Call Anna"]);
    });

    // @tg: verifies:: [[openspec:commands#List picker#Cancel]]
    it("moves nothing on Escape", async () => {
      const h = await setup({ files, settings });
      await select(h, "Call Anna");
      await h.runCommand("Move selected task to list…");
      await h.press("Escape", {}, picker().inputEl);
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Inbox")).toEqual(["- [ ] Call Anna"]);
    });
  });
});

describe("search and paste in the history sections", () => {
  // @tg: verifies:: [[openspec:commands#Search tasks command#In Recently deleted]]
  it.each(["Recently deleted", "Activity"])("Search tasks switches from %s to All", async (section) => {
    const h = await setup({ files: { Home: "- [ ] a" } });
    await openSection(h, section);
    await h.runCommand("Search tasks");
    expect(h.$(".qx-title")?.textContent).toBe("All");
    expect(document.activeElement?.classList).toContain("qx-search");
  });

  // @tg: verifies:: [[openspec:commands#View commands#Recently deleted and Activity]]
  it.each(["Recently deleted", "Activity"])("offers no batch, hide completed or paste command in %s", async (section) => {
    const h = await setup({ files: { Home: "- [ ] a" } });
    await openSection(h, section);
    for (const id of ["view-toggle-batch-mode", "view-toggle-hide-completed", "view-paste"]) expect(h.available(id)).toBe(false);
  });
});

describe("template commands", () => {
  const TT = "Projects/Templates/Tasks";
  const templates = { [`${TT}/Packing.md`]: "# Packing\n\n- [ ] Pack\n", [`${TT}/Trip.md`]: "# Trip\n\n- [ ] Trip\n  - [ ] Book flights\n" };
  const picker = (h: Harness) => h.modal as unknown as { inputEl: HTMLInputElement; shownTexts: string[] };

  // @tg: verifies:: [[openspec:commands#Commands and their ids#Template commands]]
  it("offers New task from template and Open template in the palette", async () => {
    const h = await setup({ files: { Home: "" }, open: false });
    expect(h.palette.filter((n) => /template/i.test(n))).toEqual(["New task from template…", "Open template…"]);
  });

  // @tg: verifies:: [[openspec:commands#New task from template command#Pick a template from the command]]
  it("opens the New task dialog with the picked template, without the view", async () => {
    const h = await setup({ files: { Home: "", ...templates }, open: false });
    await h.runCommand("New task from template…");
    expect(picker(h).shownTexts).toEqual(["Packing", "Trip"]);
    await h.type(picker(h).inputEl, "tr");
    await h.press("Enter", {}, picker(h).inputEl);
    expect(h.leaf).toBeNull();
    expect(h.modal.titleEl.textContent).toBe("New task");
    expect((h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement).value).toBe("Trip");
    expect([...h.modal.contentEl.querySelectorAll<HTMLInputElement>(".qx-subtask input[type=text]")].map((i) => i.value)).toEqual(["Book flights"]);
    await h.click(h.button("Create task", h.modal.contentEl));
    expect(h.lines("Home")).toEqual(["- [ ] Trip", "  - [ ] Book flights"]);
  });

  // @tg: verifies:: [[openspec:commands#New task from template command#Cancel the template picker]]
  it("closes the picker with Escape and opens no dialog", async () => {
    const h = await setup({ files: { Home: "", ...templates }, open: false });
    await h.runCommand("New task from template…");
    await h.press("Escape", {}, picker(h).inputEl);
    expect(h.modals).toHaveLength(0);
    expect(h.lines("Home")).toEqual([]);
  });

  // @tg: verifies:: [[openspec:commands#New task from template command#No task templates]]
  it("says there are no task templates yet", async () => {
    const h = await setup({ files: { Home: "" }, open: false });
    await h.runCommand("New task from template…");
    expect(h.modals).toHaveLength(0);
    expect(h.notices).toContain("There are no task templates yet");
  });
});
