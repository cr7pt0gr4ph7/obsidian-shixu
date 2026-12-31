// @vitest-environment jsdom
// UI tests for openspec/specs/today-panel/spec.md
import { describe, expect, it, vi } from "vitest";
import { Platform } from "obsidian";
import type { Harness } from "./harness";
import { css, settle, setup, text } from "./harness";
import { WORK } from "./helpers";
import { TaskDetailModal } from "#obsidian-plugin/view/modals/taskDetail";
import { VIEW_TYPE_QX } from "#obsidian-plugin/view/view";

const NOW = "2026-12-21T10:00"; // a Monday

const cards = (h: Harness) => h.$$(".qx-today-card", h.panelRoot);
const cardTitles = (h: Harness) => cards(h).map((c) => text(c.querySelector(".qx-day-card-title")));
const count = (card: Element) => text(card.querySelector(".qx-col-count"));
const rows = (card: Element) => [...card.querySelectorAll(".qx-day-card-body > .qx-task")].map((r) => text(r.querySelector(":scope > .qx-task-line .qx-title-text")));
const todayRows = (h: Harness) => rows(cards(h)[0]);
const spanBtn = (h: Harness, label: string) => h.button(label, h.panelRoot.querySelector(".qx-today-head")!);
const mainViewOpen = (h: Harness) => h.app.workspace.getLeavesOfType(VIEW_TYPE_QX).length > 0;
const dialog = (h: Harness) => (h.modals.at(-1) instanceof TaskDetailModal ? (h.modals.at(-1) as TaskDetailModal) : null);
const myDayRows = (h: Harness) => [...h.$$(".qx-day-card")[0].querySelectorAll(".qx-day-card-body > .qx-task")].map((r) => text(r.querySelector(":scope > .qx-task-line .qx-title-text")));

async function panel(opts: Parameters<typeof setup>[0] = {}) {
  const h = await setup({ now: NOW, open: false, ...opts });
  await h.openPanel();
  return h;
}

describe("today panel", () => {
  describe("opening the Today panel", () => {
    // @tg: verifies:: [[openspec:today-panel#Opening the Today panel#Open by command]]
    it("opens in the right sidebar and expands it, without opening the Quiet Tasks view", async () => {
      const h = await setup({ now: NOW, open: false, files: { Home: "- [ ] a 📅 2026-12-21" } });
      expect(h.app.workspace.rightCollapsed).toBe(true);
      await h.runCommand("Open Today panel");
      expect(h.panelLeaf!.side).toBe("right");
      expect(h.app.workspace.rightCollapsed).toBe(false);
      expect(h.panel.getDisplayText()).toBe("Today");
      expect(h.panel.getIcon()).toBe("sun");
      expect(mainViewOpen(h)).toBe(false);
      expect(todayRows(h)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:today-panel#Opening the Today panel#Only one panel]]
    it("reveals the open panel where it is instead of opening a second one", async () => {
      const h = await panel();
      const leaf = h.panelLeaf!;
      leaf.side = "left";
      await h.runCommand("Open Today panel");
      expect(h.app.workspace.getLeavesOfType("quiet-tasks-today")).toEqual([leaf]);
      expect(h.app.workspace.revealed.at(-1)).toBe(leaf);
      expect(h.app.workspace.leftCollapsed).toBe(false);
    });

    // @tg: verifies:: [[openspec:today-panel#Opening the Today panel#Restored after a restart]]
    it("shows today's tasks when the workspace restores it after a restart, without the Quiet Tasks view", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21" } });
      await h.panelLeaf!.detach();
      await h.restart(false);
      // Obsidian's workspace puts the panel back where it was
      const leaf = h.app.workspace.getLeaf("tab");
      leaf.side = "left";
      await leaf.setViewState({ type: "quiet-tasks-today" });
      await settle();
      expect(todayRows(h)).toEqual(["a"]);
      expect(mainViewOpen(h)).toBe(false);
    });

    // @tg: verifies:: [[openspec:today-panel#Opening the Today panel#Open from the ribbon menu]]
    // @tg: verifies:: [[openspec:main-view#Opening the view#Ribbon menu]]
    it("opens from the right-click menu of the ribbon icon", async () => {
      const h = await setup({ now: NOW, open: false });
      await h.contextmenu(h.ribbon);
      expect(h.menu.items.filter((i) => !i.isSeparator).map((i) => i.title)).toEqual(["Open task panel", "Open Today panel"]);
      await h.chooseMenu("Open Today panel");
      expect(h.panelLeaf!.side).toBe("right");
      expect(mainViewOpen(h)).toBe(false);
    });

    it("opens the Quiet Tasks view from the ribbon menu's first entry", async () => {
      const h = await setup({ now: NOW, open: false });
      await h.contextmenu(h.ribbon);
      await h.chooseMenu("Open task panel");
      expect(mainViewOpen(h)).toBe(true);
    });

    // @tg: verifies:: [[openspec:main-view#Opening the view#View and Today panel together]]
    it("stays open when the ribbon icon opens the Quiet Tasks view", async () => {
      const h = await panel();
      await h.app.__ribbon[0].cb(new MouseEvent("click"));
      await settle();
      expect(mainViewOpen(h)).toBe(true);
      expect(h.panelLeaf).not.toBeNull();
      expect(h.panel.contentEl.isConnected).toBe(true);
    });
  });

  describe("content", () => {
    // @tg: verifies:: [[openspec:today-panel#Today panel content#Today only by default]]
    it("shows one card for today by default", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-22" } });
      expect(cardTitles(h)).toHaveLength(1);
      expect(cardTitles(h)[0]).toMatch(/^Today/);
      expect(count(cards(h)[0])).toBe("1");
      expect(todayRows(h)).toEqual(["a"]);
      expect(spanBtn(h, "Today only").getAttribute("aria-pressed")).toBe("true");
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel content#Same tasks and order as My day]]
    it("lists the tasks of today's card of My day in the same order", async () => {
      const files = { Home: "- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-18\n- [ ] c [important::yes] 📅 2026-12-21" };
      const h = await panel({ files, settings: { sortMode: "smart", autoPostpone: false } });
      await h.openView();
      expect(todayRows(h)).toHaveLength(3);
      expect(todayRows(h)).toEqual(myDayRows(h));
    });

    it("follows the shared day order in the manual sort mode", async () => {
      const files = { Home: "- [ ] a 📅 2026-12-21 [order::2]\n- [ ] b 📅 2026-12-21 [order::1]" };
      const h = await panel({ files, settings: { sortMode: "manual" } });
      expect(todayRows(h)).toEqual(["b", "a"]);
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel content#Three days]]
    // @tg: verifies:: [[openspec:settings#Status bar settings#Panel day span survives a restart]]
    it("shows three cards after a click on 3 days, also after a restart", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-23" } });
      await h.click(spanBtn(h, "3 days"));
      expect(cardTitles(h).map((t) => t.split(" · ")[0])).toEqual(["Today", "Tomorrow", "In 2 days"]);
      expect(cards(h).map((c) => c.dataset.date)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23"]);
      expect(h.saved.todayPanelDaySpan).toBe(3);
      await h.panelLeaf!.detach();
      await h.restart(false);
      await h.openPanel();
      expect(cards(h)).toHaveLength(3);
      expect(rows(cards(h)[2])).toEqual(["a"]);
    });

    it("shows seven cards after a click on 7 days", async () => {
      const h = await panel();
      await h.click(spanBtn(h, "7 days"));
      expect(cards(h)).toHaveLength(7);
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel content#Day span apart from My day]]
    it("keeps its day span apart from the one of My day", async () => {
      const h = await panel({ settings: { daySpan: 7, todayPanelDaySpan: 3 } });
      await h.click(spanBtn(h, "Today only"));
      expect(cards(h)).toHaveLength(1);
      await h.openView();
      expect(h.$$(".qx-day-card:not(.qx-shelf-card)")).toHaveLength(7);
      expect(h.settings.daySpan).toBe(7);
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel content#Collapse a later card]]
    it("hides and shows the tasks of a later card on a click on its header", async () => {
      const h = await panel({ files: { Home: "- [ ] b 📅 2026-12-22" }, settings: { todayPanelDaySpan: 3 } });
      const head = cards(h)[1].querySelector<HTMLElement>(".qx-day-card-head")!;
      expect(rows(cards(h)[1])).toEqual(["b"]);
      await h.click(head);
      expect(rows(cards(h)[1])).toEqual([]);
      await h.click(head);
      expect(rows(cards(h)[1])).toEqual(["b"]);
      // Today's card can't be collapsed
      expect(cards(h)[0].querySelector(".qx-day-card-head.is-clickable")).toBeNull();
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel content#Shelved tasks]]
    it("leaves out shelved tasks and has no Shelved tasks card", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21 [shelved::yes]" } });
      expect(todayRows(h)).toEqual(["a"]);
      expect(h.panelRoot.querySelector(".qx-shelf-card")).toBeNull();
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel content#Completed tasks leave the card]]
    it("drops a completed task from the card and its count", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21" } });
      await h.click(h.row("a", h.panelRoot).querySelector(".qx-circle")!);
      await h.advance(1000);
      expect(todayRows(h)).toEqual(["b"]);
      expect(count(cards(h)[0])).toBe("1");
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel content#Chosen context]]
    it("shows only the tasks of the chosen context", async () => {
      const h = await panel({
        files: { Home: "- [ ] a #work 📅 2026-12-21\n- [ ] b #home 📅 2026-12-21" },
        settings: { contexts: [WORK], activeContext: { kind: "context", name: "Work" } },
      });
      expect(todayRows(h)).toEqual(["a"]);
    });

    it("follows a context chosen in the Quiet Tasks view", async () => {
      const h = await panel({ files: { Home: "- [ ] a #work 📅 2026-12-21\n- [ ] b #home 📅 2026-12-21" }, settings: { contexts: [WORK] } });
      await h.openView();
      expect(todayRows(h)).toEqual(["a", "b"]);
      await h.ctx.setChosenContexts([{ kind: "context", name: "Work", negated: false }]);
      await settle();
      expect(todayRows(h)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel content#Search does not narrow the panel]]
    it("is not narrowed by the search and the filters of the Quiet Tasks view", async () => {
      const h = await panel({ files: { Home: "- [ ] a #x 📅 2026-12-21\n- [ ] b 📅 2026-12-21" } });
      await h.openView();
      h.ctx.query = "a";
      h.ctx.filters = [{ kind: "tag", value: "x", negated: false }];
      h.ctx.refresh();
      await settle();
      expect(myDayRows(h)).toEqual(["a"]);
      expect(todayRows(h)).toEqual(["a", "b"]);
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel content#Open My day]]
    it("opens the Quiet Tasks view on My day with Open My day", async () => {
      const h = await panel({ settings: { defaultSection: "all" } });
      await h.click(h.button("Open My day", h.panelRoot));
      expect(h.ctx.section).toBe("day");
      expect(h.app.workspace.activeLeaf).toBe(h.leaf);
    });

    it("has no ‹ and › buttons", async () => {
      const h = await panel();
      expect(h.queryByText("button", "‹", h.panelRoot)).toBeNull();
      expect(h.queryByText("button", "›", h.panelRoot)).toBeNull();
    });
  });

  describe("progress", () => {
    const eight = ["- [x] d1 📅 2026-12-21 ✅ 2026-12-21", "- [x] d2 📅 2026-12-21 ✅ 2026-12-21", "- [x] d3 📅 2026-12-21 ✅ 2026-12-21", ...[1, 2, 3, 4, 5].map((i) => `- [ ] o${i} 📅 2026-12-21`)].join("\n");

    // @tg: verifies:: [[openspec:today-panel#Today panel progress#Progress line]]
    it("reads done/total (pct%) with the tooltip of My day", async () => {
      const h = await panel({ files: { Home: eight } });
      const bar = h.$(".qx-day-progress", h.panelRoot)!;
      expect(text(bar.querySelector(".qx-day-progress-text"))).toBe("3/8 (38%)");
      await h.openView();
      expect(h.$(".qx-day-progress")!.getAttribute("aria-label")).toBe(bar.getAttribute("aria-label"));
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel progress#Expand the done list]]
    it("shows the completed tasks below the bar on a click, apart from the done list of My day", async () => {
      const h = await panel({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [ ] b 📅 2026-12-21\n- [ ] c 📅 2026-12-21\n- [-] d 📅 2026-12-21 ❌ 2026-12-21" } });
      await h.openView();
      expect(h.$(".qx-day-done-list", h.panelRoot)).toBeNull();
      await h.click(h.$(".qx-day-progress", h.panelRoot)!);
      expect(h.$$(".qx-day-done-item", h.panelRoot).map((e) => text(e))).toEqual(["a Home", "d Home"]);
      expect(h.$(".qx-day-done-list .qx-task", h.panelRoot)).toBeNull();
      expect(h.ctx.dayProgressExpanded).toBe(false);
      await h.press("Enter", {}, h.$(".qx-day-progress", h.panelRoot)!);
      expect(h.$(".qx-day-done-list", h.panelRoot)).toBeNull();
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel progress#Completing an overdue task in the panel]]
    it("keeps an overdue task completed in the panel in its done list", async () => {
      const h = await panel({ files: { Home: "- [ ] late 📅 2026-12-18\n- [ ] c 📅 2026-12-21" }, settings: { autoPostpone: false } });
      await h.click(h.$(".qx-day-progress", h.panelRoot)!);
      await h.click(h.row("late", h.panelRoot).querySelector(".qx-circle")!);
      await vi.waitFor(() => expect(h.$$(".qx-day-done-title", h.panelRoot).map(text)).toEqual(["late"]));
      expect(h.$$(".qx-done-area-head", h.panelRoot).map(text)).toEqual(["Planned earlier, completed this day"]);
      expect(text(h.$(".qx-day-progress-text", h.panelRoot))).toBe("1/2 (50%)");
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel progress#Reopen from the done list]]
    it.each(["click", "Enter"])("opens the details of a task of the done list with %s, where it is reopened", async (how) => {
      const h = await panel({ files: { Home: "- [x] a [[Notes/B|b]] 📅 2026-12-21 ✅ 2026-12-21\n- [ ] c 📅 2026-12-21" } });
      await h.click(h.$(".qx-day-progress", h.panelRoot)!);
      const item = h.$(".qx-day-done-item", h.panelRoot)!;
      expect(text(item.querySelector(".qx-day-done-title"))).toBe("a b");
      if (how === "click") await h.click(item);
      else await h.press("Enter", {}, item);
      expect(dialog(h)?.host.selectedId).toBe(h.store.lists[0].tasks[0].id);
      await h.click(h.button("Reopen", dialog(h)!.contentEl));
      expect(h.lines("Home")[0]).toBe("- [ ] a [[Notes/B|b]] 📅 2026-12-21");
      expect(todayRows(h)).toHaveLength(2);
    });
  });

  describe("task rows", () => {
    // @tg: verifies:: [[openspec:today-panel#Task rows in the Today panel#Complete in the panel]]
    it("completes a task with its circle, and the progress bar counts it", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21" } });
      await h.click(h.row("a", h.panelRoot).querySelector(".qx-circle")!);
      await h.advance(1000);
      expect(h.lines("Home")[0]).toMatch(/^- \[x\] a 📅 2026-12-21 ✅ 2026-12-21/);
      expect(text(h.$(".qx-day-progress-text", h.panelRoot))).toBe("1/2 (50%)");
    });

    // @tg: verifies:: [[openspec:today-panel#Task rows in the Today panel#Rename in the panel]]
    it("renames a task with a double-click on its title", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21" } });
      await h.dblclick(h.row("a", h.panelRoot).querySelector(".qx-title-text")!);
      const input = h.$(".qx-inline-edit", h.panelRoot) as HTMLInputElement;
      input.value = "b";
      await h.press("Enter", {}, input);
      expect(h.lines("Home")).toEqual(["- [ ] b 📅 2026-12-21"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Editing a title by double-click#Double-click edits without opening the details]]
    it("edits the title on a double-click without opening the details dialog, which a single click opens", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21" } });
      const title = () => h.row("a", h.panelRoot).querySelector(".qx-title-text")!;
      await h.pointerDblclick(title());
      await h.advance(1000);
      const input = h.$(".qx-inline-edit", h.panelRoot) as HTMLInputElement;
      expect(input).not.toBeNull();
      expect(dialog(h)).toBeNull();
      await h.press("Escape", {}, input);
      await h.pointerClick(title());
      await h.advance(300);
      expect(dialog(h)).not.toBeNull();
    });

    it("expands subtasks and completes them, and names the list after the tags", async () => {
      const h = await panel({ files: { Home: "- [ ] a #x 📅 2026-12-21\n  - [ ] s" } });
      const row = h.row("a", h.panelRoot);
      expect(text(row.querySelector(".qx-task-list"))).toBe("Home");
      await h.click(row.querySelector(".qx-chevron")!);
      await h.click(h.row("s", h.panelRoot).querySelector(".qx-circle")!);
      await h.advance(1000);
      expect(h.lines("Home")[1]).toMatch(/^ {2}- \[x\] s/);
    });

    // @tg: verifies:: [[openspec:today-panel#Task rows in the Today panel#Task menu]]
    it("opens the task menu of My day with a right-click and the ⋯ button", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21", Work: "" } });
      await h.contextmenu(h.row("a", h.panelRoot).querySelector(".qx-task-line")!);
      const titles = h.menu.items.filter((i) => !i.isSeparator).map((i) => i.title);
      expect(titles).toEqual(["Mark complete", "Mark failed", "Status", "Start focus", "Move to today", "Move to tomorrow", "Move to shelf", "Postpone one week", "Modify tags…", "Move to list…", "Duplicate", "Save as template…", "Edit details", "Open file", "Delete"]);
      await h.click(h.row("a", h.panelRoot).querySelector(".qx-task-more")!);
      expect(h.menu.items.filter((i) => !i.isSeparator).map((i) => i.title)).toEqual(titles);
    });

    // @tg: verifies:: [[openspec:today-panel#Task rows in the Today panel#List name menu in the panel]]
    it("opens the menu of the list name without filters, and the list in the Quiet Tasks view", async () => {
      const h = await panel({ files: { Home: "", Work: "- [ ] a 📅 2026-12-21" } });
      const name = h.row("a", h.panelRoot).querySelector(".qx-task-list")!;
      await h.contextmenu(name);
      expect(h.menu.layout()).toEqual(["Work", "Add task", "---", "Edit list", "Open list", "Open file"]);
      await h.chooseMenu("Open list");
      await settle();
      expect(mainViewOpen(h)).toBe(true);
      expect([h.ctx.section, h.ctx.activeListName]).toEqual(["single-list", "Work"]);
    });

    // @tg: verifies:: [[openspec:today-panel#Task rows in the Today panel#Rename a list from the panel]]
    it("lets the open Quiet Tasks view follow a list renamed from the panel", async () => {
      const h = await panel({ files: { Home: "", Work: "- [ ] a 📅 2026-12-21" } });
      await h.contextmenu(h.row("a", h.panelRoot).querySelector(".qx-task-list")!);
      await h.chooseMenu("Open list");
      await settle();
      await h.contextmenu(h.row("a", h.panelRoot).querySelector(".qx-task-list")!);
      await h.chooseMenu("Edit list");
      expect(await (h.modal as unknown as { rename: (to: string) => Promise<string | null> }).rename("Job")).toBe("Job");
      await settle();
      expect(h.ctx.activeListName).toBe("Job");
      expect(text(h.row("a", h.panelRoot).querySelector(".qx-task-list"))).toBe("Job");
    });

    // @tg: verifies:: [[openspec:today-panel#Task rows in the Today panel#Tag menu in the panel]]
    it("offers only Remove tag in the menu of a tag", async () => {
      const h = await panel({ files: { Work: "- [ ] a #work 📅 2026-12-21" } });
      await h.contextmenu(h.row("a", h.panelRoot).querySelector(".qx-task-tag")!);
      expect(h.menu.layout()).toEqual(["#work", "---", "Remove tag"]);
      await h.chooseMenu("Remove tag");
      await settle();
      expect(h.row("a", h.panelRoot).querySelector(".qx-task-tag")).toBeNull();
    });

    // @tg: verifies:: [[openspec:today-panel#Task rows in the Today panel#Move to tomorrow]]
    it("drops a task moved to tomorrow from Today only", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21" } });
      await h.contextmenu(h.row("a", h.panelRoot).querySelector(".qx-task-line")!);
      await h.chooseMenu("Move to tomorrow");
      expect(todayRows(h)).toEqual([]);
      expect(h.store.lists[0].tasks[0].due).toBe("2026-12-22");
    });

    it("puts a task on the shelf from the menu", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21" } });
      await h.contextmenu(h.row("a", h.panelRoot).querySelector(".qx-task-line")!);
      await h.chooseMenu("Move to shelf");
      expect(todayRows(h)).toEqual([]);
    });

    it("opens the details dialog with Edit details", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21" } });
      await h.contextmenu(h.row("a", h.panelRoot).querySelector(".qx-task-line")!);
      await h.chooseMenu("Edit details");
      expect(dialog(h)).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:today-panel#Task rows in the Today panel#Tags are not filters]]
    it("sets no filter on a click on a tag or the list name", async () => {
      const h = await panel({ files: { Home: "- [ ] a #work 📅 2026-12-21\n- [ ] b 📅 2026-12-21" } });
      await h.openView();
      await h.click(h.row("a", h.panelRoot).querySelector(".qx-task-tag")!);
      await h.click(h.row("a", h.panelRoot).querySelector(".qx-task-list")!);
      expect(h.ctx.filters).toEqual([]);
      expect(todayRows(h)).toEqual(["a", "b"]);
      expect(h.row("a", h.panelRoot).querySelector(".qx-task-tag")!.classList).toContain("is-static");
    });

    // @tg: verifies:: [[openspec:today-panel#Task rows in the Today panel#No batch mode]]
    it.each([{ shiftKey: true }, { ctrlKey: true }])("starts no batch mode on a click with %o", async (mods) => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21" } });
      await h.openView();
      await h.click(h.row("a", h.panelRoot).querySelector(".qx-task-line")!, mods);
      expect(h.ctx.batchMode).toBe(false);
      expect(h.$(".qx-batch-chk", h.panelRoot)).toBeNull();
    });

    it("can't drag rows", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21" } });
      expect(h.row("a", h.panelRoot).getAttribute("draggable")).not.toBe("true");
    });

    it("lets no shortcut of the Quiet Tasks view act", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21" } });
      h.panelRoot.focus();
      for (const key of ["n", "/", "ArrowDown", " "]) await h.press(key, {}, h.panelRoot);
      expect(h.modals).toHaveLength(0);
      expect(h.$(".qx-addrow-input", h.panelRoot)).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-21"]);
    });

    // @tg: verifies:: [[openspec:today-panel#Task rows in the Today panel#Narrow rows]]
    // The two-row layout follows the row's own width through a CSS container query, which jsdom does not resolve:
    // the panel uses the rows of the Quiet Tasks view, whose layout is checked in real Obsidian
    it("uses the task rows of the Quiet Tasks view, with their meta information", async () => {
      const h = await panel({ files: { Home: "- [ ] a #x 📅 2026-12-21 ⏰ 14:30" } });
      const row = h.row("a", h.panelRoot);
      expect(row.matches(".qx-task")).toBe(true);
      expect(text(row.querySelector(".qx-task-meta"))).toBe("#xHomeToday 14:30");
    });
  });

  describe("task details", () => {
    // @tg: verifies:: [[openspec:today-panel#Task details from the panel#Click a row]]
    it("opens the details in a dialog, leaving the note in its tab and opening no Quiet Tasks view", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21", "Notes/Note.md": "text" } });
      const noteLeaf = h.app.workspace.getLeaf("tab");
      await noteLeaf.openFile(h.vault.getAbstractFileByPath("Notes/Note.md") as never, { active: true });
      await h.click(h.row("a", h.panelRoot).querySelector(".qx-task-line")!);
      const d = dialog(h)!;
      expect(text(d.contentEl.querySelector(".qx-detail-title") as HTMLTextAreaElement)).toBe("");
      expect((d.contentEl.querySelector(".qx-detail-title") as HTMLTextAreaElement).value).toBe("a");
      expect(mainViewOpen(h)).toBe(false);
      expect(noteLeaf.opened.map((o) => o.path)).toEqual(["Notes/Note.md"]);
      // The panel has the focus now; the note is still the tab that is in front in the main area
      expect(h.app.workspace.getLeaf(false)).toBe(noteLeaf);
    });

    // @tg: verifies:: [[openspec:today-panel#Task details from the panel#Quiet Tasks view keeps its selection]]
    it("leaves the drawer of the Quiet Tasks view on its task", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21" } });
      await h.openView();
      await h.click(h.row("b").querySelector(".qx-task-line")!);
      const b = h.ctx.selectedId;
      await h.click(h.row("a", h.panelRoot).querySelector(".qx-task-line")!);
      expect((dialog(h)!.contentEl.querySelector(".qx-detail-title") as HTMLTextAreaElement).value).toBe("a");
      expect(h.ctx.selectedId).toBe(b);
      expect((h.detail!.querySelector(".qx-detail-title") as HTMLTextAreaElement).value).toBe("b");
    });
  });

  describe("adding tasks", () => {
    const line = (h: Harness) => h.$("button.qx-addrow", cards(h)[0])!;
    const field = (h: Harness) => h.$(".qx-addrow-input", h.panelRoot) as HTMLInputElement;
    const chip = (h: Harness) => h.$(".qx-addrow-list", h.panelRoot) as HTMLInputElement;

    // @tg: verifies:: [[openspec:today-panel#Adding tasks in the Today panel#Add for today]]
    it("adds a task for today to the list of the previous new task and keeps the field open", async () => {
      const h = await panel({ files: { Home: "", Errands: "" } });
      h.store.lastAddList = "Errands";
      await h.click(line(h));
      expect(chip(h).value).toBe("Errands");
      await h.type(field(h), "Buy bread");
      await h.press("Enter", {}, field(h));
      expect(h.lines("Errands")).toEqual(["- [ ] Buy bread 📅 2026-12-21"]);
      expect(todayRows(h)).toEqual(["Buy bread"]);
      expect(document.activeElement).toBe(field(h));
    });

    // @tg: verifies:: [[openspec:today-panel#Adding tasks in the Today panel#Change the list]]
    it("adds to the list picked in the chip, which every view remembers", async () => {
      const h = await panel({ files: { Errands: "", Work: "" } });
      await h.click(line(h));
      await h.type(field(h), "Send report");
      await h.click(chip(h));
      await h.press("ArrowDown", {}, chip(h));
      await h.press("Enter", {}, chip(h));
      await h.press("Enter", {}, field(h));
      expect(h.lines("Work")).toEqual(["- [ ] Send report 📅 2026-12-21"]);
      expect(chip(h).value).toBe("Work");
      await h.openView();
      await h.click(h.$("button.qx-addrow", h.$$(".qx-day-card")[0])!);
      expect((h.$(".qx-addrow-list") as HTMLInputElement).value).toBe("Work");
    });

    // @tg: verifies:: [[openspec:today-panel#Adding tasks in the Today panel#Typed date wins]]
    it("takes a typed date over today and says so", async () => {
      const h = await panel({ files: { Home: "" } });
      await h.click(line(h));
      await h.type(field(h), "Dentist tomorrow");
      await h.press("Enter", {}, field(h));
      expect(h.store.lists[0].tasks[0].due).toBe("2026-12-22");
      expect(h.notices.at(-1)).toMatch(/Tomorrow|12/);
    });

    // @tg: verifies:: [[openspec:today-panel#Adding tasks in the Today panel#Filters of the view are not applied]]
    it("does not give the tag of the Quiet Tasks view's filter", async () => {
      const h = await panel({ files: { Home: "" } });
      await h.openView();
      h.ctx.activeTag = "errand";
      await h.click(line(h));
      await h.type(field(h), "Buy bread");
      await h.press("Enter", {}, field(h));
      expect(h.store.lists[0].tasks[0].tags ?? []).toEqual([]);
    });

    // @tg: verifies:: [[openspec:today-panel#Adding tasks in the Today panel#Empty day]]
    it("shows Add task and not No tasks on an empty day", async () => {
      const h = await panel({ files: { Home: "" } });
      expect(line(h)).not.toBeNull();
      expect(h.$(".qx-empty", cards(h)[0])).toBeNull();
    });

    it("adds a completed task with Ctrl+Shift+Enter, claimed by the panel's scope", async () => {
      const h = await panel({ files: { Home: "" } });
      await h.click(line(h));
      await h.type(field(h), "Done thing");
      await h.press("Enter", { ctrl: true, shift: true }, field(h));
      expect(h.lines("Home")[0]).toMatch(/^- \[x\] Done thing/);
    });

    // @tg: verifies:: [[openspec:today-panel#Adding tasks in the Today panel#Tooltip without a key]]
    it("names no key in the tooltip of its line", async () => {
      const h = await panel({ files: { Home: "" } });
      expect(line(h)!.getAttribute("aria-label")).toBe("Add task");
      await h.openView();
      expect(h.$("button.qx-addrow", h.root)!.getAttribute("aria-label")).toBe("Add task (Shift+N)");
    });

    it("does not open the field with Shift+N", async () => {
      const h = await panel({ files: { Home: "" } });
      h.panelRoot.focus();
      await h.press("N", { shift: true }, h.panelRoot);
      expect(h.$(".qx-addrow-input", h.panelRoot)).toBeNull();
    });
  });

  describe("staying up to date", () => {
    // @tg: verifies:: [[openspec:today-panel#Today panel stays up to date#Completed in the Quiet Tasks view]]
    it("drops a task completed in My day and counts it", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21" } });
      await h.openView();
      await h.click(h.row("a").querySelector(".qx-circle")!);
      await h.advance(1000);
      expect(todayRows(h)).toEqual(["b"]);
      expect(text(h.$(".qx-day-progress-text", h.panelRoot))).toBe("1/2 (50%)");
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel stays up to date#Completed in the panel]]
    it("shows a task completed in the panel as completed in My day", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21" }, settings: { hideDoneByView: { tasks: true, plan: false, month: false } } });
      await h.openView();
      await h.click(h.row("a", h.panelRoot).querySelector(".qx-circle")!);
      await h.advance(1000);
      expect(h.row("a").classList).toContain("is-done");
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel stays up to date#Changed in the note]]
    it("follows a change of the list file outside the plugin", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21" } });
      await h.vault.modify(h.vault.getAbstractFileByPath("Projects/Tasks/Home.md") as never, "# Home\n\n- [x] a 📅 2026-12-21 ✅ 2026-12-21\n");
      await h.advance(500);
      expect(todayRows(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel stays up to date#Sort mode]]
    it("follows the sort mode chosen in the Quiet Tasks view", async () => {
      const files = { Home: "- [ ] a 📅 2026-12-21 ⏰ 15:00\n- [ ] b [important::yes] 📅 2026-12-21 ⏰ 09:00\n- [ ] c 📅 2026-12-21 ⏰ 08:00" };
      const h = await panel({ files, settings: { sortMode: "smart" } });
      await h.openView();
      h.settings.sortMode = "time";
      await h.ctx.saveSettings();
      h.ctx.refresh();
      await settle();
      expect(todayRows(h)).toEqual(myDayRows(h));
      expect(todayRows(h)).not.toEqual(["b", "a", "c"]);
    });

    it("follows the Groups button", async () => {
      const h = await panel({ files: { Home: "- [ ] a #w 📅 2026-12-21" }, settings: { groupingRules: [{ enabled: true, header: "W", match: "#w" }] } });
      expect(h.$(".qx-task-group-head", h.panelRoot)).toBeNull();
      h.settings.groupTasks = "rules";
      await h.plugin.saveSettings();
      await settle();
      expect(text(h.$(".qx-task-group-head", h.panelRoot))).toBe("W");
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel stays up to date#New day]]
    it("moves to the new day within a minute", async () => {
      const h = await setup({ now: "2026-12-21T23:59", open: false, files: { Home: "- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-22" }, settings: { autoPostpone: false } });
      await h.openPanel();
      expect(cards(h)[0].dataset.date).toBe("2026-12-21");
      await h.advance(61000);
      expect(cards(h)[0].dataset.date).toBe("2026-12-22");
      expect(cardTitles(h)[0]).toMatch(/^Today/);
      expect(todayRows(h)).toEqual(["a", "b"]);
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel stays up to date#Undo]]
    it("shows a task reopened by undo in the Quiet Tasks view", async () => {
      const h = await panel({ files: { Home: "- [ ] a 📅 2026-12-21" } });
      await h.openView();
      await h.click(h.row("a", h.panelRoot).querySelector(".qx-circle")!);
      await h.advance(1000);
      expect(todayRows(h)).toEqual([]);
      await h.ctx.doUndo();
      await settle();
      expect(todayRows(h)).toEqual(["a"]);
    });

    it("shows its texts in the new interface language", async () => {
      const h = await panel();
      await h.plugin.setLanguage("zh");
      await settle();
      expect(h.queryByText("button", "仅今天", h.panelRoot)).not.toBeNull();
    });
  });

  describe("phones", () => {
    // @tg: verifies:: [[openspec:today-panel#Today panel on phones#Open on a phone]]
    it("opens in Obsidian's right drawer", async () => {
      Platform.isMobile = true;
      try {
        const h = await panel({ coarse: true });
        expect(h.panelLeaf!.side).toBe("right");
        expect(h.app.workspace.rightCollapsed).toBe(false);
      } finally {
        Platform.isMobile = false;
      }
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel on phones#Layout on a phone]]
    it("keeps its header above the day cards at a phone's width", async () => {
      const h = await panel({ coarse: true, width: 400, files: { Home: "- [ ] a 📅 2026-12-21" } });
      expect(h.panelRoot.classList).toContain("qx-today-root");
      expect(css(h.panelRoot).flexDirection).toBe("column");
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel on phones#Long-press a row]]
    it("opens the task menu on a long-press", async () => {
      const h = await panel({ coarse: true, files: { Home: "- [ ] a 📅 2026-12-21" } });
      await h.touch(h.row("a", h.panelRoot).querySelector(".qx-task-line")!, { x: 10, y: 10 }, { x: 10, y: 10 }, 600);
      expect(h.menu.items.some((i) => i.title === "Move to shelf")).toBe(true);
    });

    // @tg: verifies:: [[openspec:today-panel#Today panel on phones#Details on a phone]]
    it("shows the details full screen with a Back button", async () => {
      Platform.isMobile = true;
      try {
        const h = await panel({ coarse: true, files: { Home: "- [ ] a 📅 2026-12-21" } });
        await h.click(h.row("a", h.panelRoot).querySelector(".qx-task-line")!);
        const d = dialog(h)!;
        expect(d.modalEl.classList).toContain("is-fullscreen");
        expect(text(d.contentEl.querySelector(".qx-mobile-back-btn"))).toBe("‹ Back");
      } finally {
        Platform.isMobile = false;
      }
    });
  });
});

describe("open number of the Today panel", () => {
  // @tg: verifies:: [[openspec:planning-boards#Days off#Not counted on the other boards]]
  it("leaves day-off tasks out", async () => {
    const h = await panel({ files: { Home: "- [ ] Holiday #off 📅 2026-12-21\n- [ ] a 📅 2026-12-21" }, now: NOW, settings: { dayOffTag: "off" } });
    expect(count(cards(h)[0])).toBe("1");
    expect(todayRows(h).sort()).toEqual(["Holiday", "a"]);
  });
});
