// @vitest-environment jsdom
// UI tests for moving tasks with the keyboard (openspec/specs/task-operations/spec.md "Moving tasks with the keyboard"
// and the requirements after it, matrix-board "Changing priority with the keyboard") and for the menu's "Move up" and
// "Move down"
import { describe, expect, it } from "vitest";
import type { Harness, Mods } from "./harness";
import { GOALS, setup, text } from "./harness";

const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .qx-task-line")!;
const ALL = { defaultSection: "all", sortMode: "manual" } as const;
const MY_DAY = { defaultSection: "day", sortMode: "manual" } as const;
const MATRIX = { defaultSection: "matrix" } as const;

/** Select a task by clicking its row, as the user does before pressing a key */
async function select(h: Harness, title: string, root?: ParentNode) {
  await h.click(line(h.row(title, root)));
}

const altDown = (h: Harness, mods: Mods = {}) => h.press("ArrowDown", { alt: true, ...mods });
const altUp = (h: Harness, mods: Mods = {}) => h.press("ArrowUp", { alt: true, ...mods });

/** The day card whose title contains `title` */
const dayCard = (h: Harness, title: string) => h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes(title))!;
const bodyTitles = (h: Harness, card: HTMLElement) => h.titles(card.querySelector(".qx-day-card-body")!);
const quad = (h: Harness, cls: string) => h.$(`.qx-quad-card.${cls}`)!;

describe("moving tasks with the keyboard", () => {
  describe("within a card", () => {
    // @tg: verifies:: [[openspec:task-operations#Moving tasks with the keyboard#Move down in a list]]
    it("moves the selected task below the next one in the list file and keeps it selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
      await select(h, "a");
      await altDown(h);
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] a", "- [ ] c"]);
      expect(h.ctx.selectedId).toBe(h.store.lists[0].tasks[1].id);
      expect(h.row("a").classList).toContain("is-selected");
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks with the keyboard#Move up in a list]]
    it("moves the selected task up twice to the top of the list", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
      await select(h, "c");
      await altUp(h);
      await altUp(h);
      expect(h.lines("Home")).toEqual(["- [ ] c", "- [ ] a", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks with the keyboard#Move within a day]]
    it("renumbers the day's tasks when a task moves down in My day", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-05 [order::1]\n- [ ] b 📅 2026-12-05 [order::2]\n- [ ] c 📅 2026-12-05 [order::3]" },
        settings: MY_DAY,
      });
      await select(h, "a");
      await altDown(h);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [order::2]", "- [ ] b 📅 2026-12-05 [order::1]", "- [ ] c 📅 2026-12-05 [order::3]"]);
      expect(bodyTitles(h, dayCard(h, "Today"))).toEqual(["b", "a", "c"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks with the keyboard#Switches to manual order]]
    it("switches to the sort mode Manual with a notice, as a drop does", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-05 [important::yes] [urgent::yes]\n- [ ] b 📅 2026-12-05 [important::yes]\n- [ ] c 📅 2026-12-05" },
        settings: { defaultSection: "day", sortMode: "smart" },
      });
      expect(bodyTitles(h, dayCard(h, "Today"))).toEqual(["a", "b", "c"]);
      await select(h, "c");
      await altUp(h);
      expect(bodyTitles(h, dayCard(h, "Today"))).toEqual(["a", "c", "b"]);
      expect(h.settings.sortMode).toBe("manual");
      expect(h.notices).toContain("Sort mode: Manual");
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks with the keyboard#Board without manual order]]
    it("shows a notice and changes nothing in Recurring", async () => {
      const h = await setup({ files: { Home: "- [ ] a 🔁 every day\n- [ ] b 🔁 every day" }, settings: { defaultSection: "recurring" } });
      const before = h.file("Home");
      await select(h, "a");
      await altDown(h);
      expect(h.file("Home")).toBe(before);
      expect(h.notices).toContain("Tasks can't be reordered on this board");
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks with the keyboard#Notice in the timeline, Waiting for and Goals]]
    it.each([
      ["the timeline", { defaultSection: "day", dayLayout: "board" }],
      ["Waiting for", { defaultSection: "waiting" }],
      ["Goals", { defaultSection: "goals" }],
    ])("shows a notice and changes nothing in %s", async (_name, settings) => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-05 [waiting::Bob] [goal::[[G]]]\n- [ ] b 📅 2026-12-05 [waiting::Bob] [goal::[[G]]]", [`${GOALS}/G.md`]: "" },
        settings: { sortMode: "manual", ...settings } as never,
      });
      const before = h.file("Home");
      h.ctx.selectedId = h.store.lists[0].tasks[0].id;
      h.ctx.render();
      await altDown(h);
      expect(h.file("Home")).toBe(before);
      expect(h.notices).toContain("Tasks can't be reordered on this board");
      expect(h.available("task-move-down")).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks with the keyboard#Completed task]]
    it("leaves a completed task where it is", async () => {
      const h = await setup({
        files: { Home: "- [ ] a\n- [x] b ✅ 2026-12-01" },
        settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.$(".qx-done-head")!);
      const before = h.file("Home");
      await select(h, "b");
      await altUp(h);
      expect(h.file("Home")).toBe(before);
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks with the keyboard#With group headers]]
    it("moves across a group header and keeps the attribute the tasks are grouped by", async () => {
      const h = await setup({
        files: { Home: "- [ ] a #x\n- [ ] b #x\n- [ ] c #y" },
        settings: {
          ...ALL,
          groupTasks: true,
          groupingRules: [{ id: "tags", enabled: true, kind: "tags", tags: ["x", "y"] }] as never,
        },
      });
      await select(h, "b");
      await altDown(h);
      expect(h.lines("Home")).toEqual(["- [ ] a #x", "- [ ] c #y", "- [ ] b #x"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks with the keyboard#Move up from the menu]]
    it("moves a task up with Move up in its menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await h.contextmenu(line(h.row("b")));
      await h.chooseMenu("Move up (Alt+↑)");
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] a"]);
    });

    it("leaves Alt+Up and Alt+Down to a focused text field", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await select(h, "a");
      const search = h.$<HTMLInputElement>(".qx-header .qx-search")!;
      search.focus();
      await altDown(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
    });

    it("ignores Alt+Down typed with an input method editor", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await select(h, "a");
      h.root.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", altKey: true, isComposing: true, bubbles: true, cancelable: true }));
      await h.advance(0);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
    });
  });

  describe("across cards", () => {
    // @tg: verifies:: [[openspec:task-operations#Keyboard moves across cards#To the next day]]
    it("moves the last task of a day to the top of the next day, with a notice", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-06" },
        settings: MY_DAY,
      });
      await select(h, "a");
      await altDown(h);
      await select(h, "a");
      // a is the last task of today now: the next fresh press takes it to tomorrow
      await altDown(h);
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] a 📅 2026-12-06/);
      expect(bodyTitles(h, dayCard(h, "Tomorrow"))).toEqual(["a", "c"]);
      expect(h.notices.some((n) => n.startsWith("Rescheduled to"))).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-operations#Keyboard moves across cards]]
    it("expands a collapsed card of My week the task moves into", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] c 📅 2026-12-06" }, settings: { ...MY_DAY, defaultSection: "week" } });
      await h.click(h.$('.qx-day-card[data-date="2026-12-06"] .qx-day-card-head')!);
      expect(h.titles()).toEqual(["a"]);
      await select(h, "a");
      await altDown(h);
      expect(h.titles()).toEqual(["a", "c"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Keyboard moves across cards#To the previous day]]
    it("moves the first task of a day below the open tasks of the day before", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] c 📅 2026-12-06\n- [ ] d 📅 2026-12-06" },
        settings: MY_DAY,
      });
      await select(h, "c");
      await altUp(h);
      expect(h.lines("Home")[1]).toMatch(/^- \[ \] c 📅 2026-12-05/);
      expect(bodyTitles(h, dayCard(h, "Today"))).toEqual(["a", "c"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Keyboard moves across cards#To the next list]]
    it("moves the last task of a list section to the top of the next list in All", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] c" }, settings: { ...ALL, listOrder: ["Home", "Work"] } });
      await select(h, "b");
      await altDown(h);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(h.lines("Work")).toEqual(["- [ ] b", "- [ ] c"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Keyboard moves across cards#Held key stops at the edge]]
    it("stops at the edge of the card while the key is held down", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-06" },
        settings: MY_DAY,
      });
      await select(h, "a");
      await altDown(h);
      await altDown(h, { repeat: true });
      await altDown(h, { repeat: true });
      expect(bodyTitles(h, dayCard(h, "Today"))).toEqual(["b", "a"]);
      await altDown(h);
      expect(bodyTitles(h, dayCard(h, "Tomorrow"))).toEqual(["a", "c"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Keyboard moves across cards#Into a collapsed card]]
    it("expands a collapsed card the task moves into", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] c 📅 2026-12-06" }, settings: MY_DAY });
      await h.click(dayCard(h, "Tomorrow").querySelector(".qx-day-card-head")!);
      expect(dayCard(h, "Tomorrow").querySelector(".qx-day-card-body")).toBeNull();
      await select(h, "a");
      await altDown(h);
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] a 📅 2026-12-06/);
      expect(bodyTitles(h, dayCard(h, "Tomorrow"))).toEqual(["a", "c"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Keyboard moves across cards#Last card]]
    it("changes nothing at the last card", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] c" }, settings: { ...ALL, listOrder: ["Home", "Work"] } });
      await select(h, "c");
      await altDown(h);
      expect(h.lines("Work")).toEqual(["- [ ] c"]);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });
  });

  describe("subtasks", () => {
    // @tg: verifies:: [[openspec:task-operations#Keyboard moves of subtasks#Move a subtask down]]
    it("moves a subtask among the subtasks of its parent", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] a\n  - [ ] b\n  - [ ] c" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await select(h, "a");
      await altDown(h);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] b", "  - [ ] a", "  - [ ] c"]);
      expect(h.titles(h.row("p"))).toEqual(["b", "a", "c"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Keyboard moves of subtasks#Subtask at the edge]]
    it("leaves the last subtask where it is", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] a\n  - [ ] b", Work: "- [ ] w" }, settings: { ...ALL, listOrder: ["Home", "Work"] } });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await select(h, "b");
      await altDown(h);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] a", "  - [ ] b"]);
      expect(h.lines("Work")).toEqual(["- [ ] w"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Keyboard moves of subtasks#In the matrix]]
    it("moves a subtask in the matrix without a notice", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] a\n  - [ ] b" }, settings: MATRIX });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await select(h, "b");
      await altUp(h);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] b", "  - [ ] a"]);
      expect(h.notices).toEqual([]);
    });
  });

  describe("batch selection", () => {
    async function batch(h: Harness, ...titles: string[]) {
      await h.click(h.button("Batch"));
      for (const t of titles) await h.click(line(h.row(t)));
      h.root.focus();
    }

    // @tg: verifies:: [[openspec:task-operations#Keyboard moves of a batch selection#Move a block]]
    it("moves the selected tasks as a block and keeps batch mode and the selection", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d" }, settings: ALL });
      await batch(h, "b", "c");
      await altDown(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] d", "- [ ] b", "- [ ] c"]);
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.batchIds.size).toBe(2);
    });

    // @tg: verifies:: [[openspec:task-operations#Keyboard moves of a batch selection#Selection with a gap]]
    it("closes the gap of a selection when it moves up", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d" }, settings: ALL });
      await batch(h, "b", "d");
      await altUp(h);
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] d", "- [ ] a", "- [ ] c"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Keyboard moves of a batch selection#Selection over two cards]]
    it("refuses a selection over two day cards with a notice", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] c 📅 2026-12-06" }, settings: MY_DAY });
      const before = h.file("Home");
      await batch(h, "a", "c");
      await altDown(h);
      expect(h.file("Home")).toBe(before);
      expect(h.notices).toContain("Select tasks of one card to move them");
    });

    // @tg: verifies:: [[openspec:task-operations#Keyboard moves of a batch selection#Block at the edge]]
    it("stops a block at the edge of its card", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-06" },
        settings: MY_DAY,
      });
      const before = h.file("Home");
      await batch(h, "a", "b");
      await altDown(h);
      expect(h.file("Home")).toBe(before);
    });
  });

  describe("undo", () => {
    // @tg: verifies:: [[openspec:task-operations#Undo of keyboard moves#Several presses, one step]]
    it("takes back a run of moves with one undo", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d" }, settings: ALL });
      await select(h, "a");
      await altDown(h);
      await altDown(h);
      await altDown(h);
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] c", "- [ ] d", "- [ ] a"]);
      await h.press("z", { ctrl: true });
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c", "- [ ] d"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Undo of keyboard moves#Another change starts a new step]]
    it("starts a new step after another change", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d" }, settings: ALL });
      await select(h, "a");
      await altDown(h);
      await h.store.toggle(h.store.lists[0].tasks[3].id);
      await h.advance(0);
      await select(h, "a");
      await altDown(h);
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] c", "- [ ] a", "- [x] d ✅ 2026-12-05"]);
      await h.press("z", { ctrl: true });
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] a", "- [ ] c", "- [x] d ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Undo of keyboard moves#Across a card]]
    it("takes back a move within a day and to the next day together", async () => {
      const original = "- [ ] a 📅 2026-12-05 [order::1]\n- [ ] b 📅 2026-12-05 [order::2]\n- [ ] c 📅 2026-12-06";
      const h = await setup({ files: { Home: original }, settings: MY_DAY });
      await select(h, "a");
      await altDown(h);
      await altDown(h);
      expect(h.lines("Home")[0]).toMatch(/^- \[ \] a 📅 2026-12-06/);
      await h.press("z", { ctrl: true });
      expect(h.lines("Home")).toEqual(original.split("\n"));
    });

    // @tg: verifies:: [[openspec:task-operations#Undo of keyboard moves#Sort mode stays]]
    it("keeps the sort mode Manual after the undo", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all", sortMode: "smart" } });
      await select(h, "a");
      await altDown(h);
      expect(h.settings.sortMode).toBe("manual");
      await h.press("z", { ctrl: true });
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
      expect(h.settings.sortMode).toBe("manual");
    });
  });
});

describe("changing priority with the keyboard in Matrix", () => {
  // @tg: verifies:: [[openspec:matrix-board#Changing priority with the keyboard#To the next quadrant]]
  it("moves the selected task to the next quadrant with a notice and keeps it selected", async () => {
    const h = await setup({ files: { Home: "- [ ] a [important::yes] [urgent::yes]" }, settings: MATRIX });
    await select(h, "a");
    await altDown(h);
    expect(h.lines("Home")).toEqual(["- [ ] a [important::yes]"]);
    expect(h.titles(quad(h, "q2"))).toEqual(["a"]);
    expect(h.row("a").classList).toContain("is-selected");
    expect(h.notices).toContain('Moved to "Important, not urgent"');
  });

  // @tg: verifies:: [[openspec:matrix-board#Changing priority with the keyboard#Through all quadrants]]
  it("goes through the quadrants one per key press", async () => {
    const h = await setup({ files: { Home: "- [ ] a [important::yes]" }, settings: MATRIX });
    await select(h, "a");
    await altDown(h);
    expect(h.lines("Home")).toEqual(["- [ ] a [urgent::yes]"]);
    await altDown(h);
    expect(h.lines("Home")).toEqual(["- [ ] a"]);
  });

  // @tg: verifies:: [[openspec:matrix-board#Changing priority with the keyboard#Back up]]
  it("moves a task of quadrant Ⅳ back to Ⅲ", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: MATRIX });
    await select(h, "a");
    await altUp(h);
    expect(h.lines("Home")).toEqual(["- [ ] a [urgent::yes]"]);
  });

  // @tg: verifies:: [[openspec:matrix-board#Changing priority with the keyboard#Last quadrant]]
  it("changes nothing in quadrant Ⅳ with Alt+Down", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: MATRIX });
    await select(h, "a");
    await altDown(h);
    expect(h.lines("Home")).toEqual(["- [ ] a"]);
  });

  // @tg: verifies:: [[openspec:matrix-board#Changing priority with the keyboard#Held key]]
  it("moves one quadrant only while the key is held", async () => {
    const h = await setup({ files: { Home: "- [ ] a [important::yes] [urgent::yes]" }, settings: MATRIX });
    await select(h, "a");
    await altDown(h);
    await altDown(h, { repeat: true });
    await altDown(h, { repeat: true });
    expect(h.titles(quad(h, "q2"))).toEqual(["a"]);
  });

  // @tg: verifies:: [[openspec:matrix-board#Changing priority with the keyboard#Sort mode kept]]
  it("keeps the sort mode", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: { ...MATRIX, sortMode: "smart" } });
    await select(h, "a");
    await altUp(h);
    expect(h.settings.sortMode).toBe("smart");
  });

  // @tg: verifies:: [[openspec:matrix-board#Changing priority with the keyboard#Batch selection]]
  it("moves each task of a batch selection one quadrant, as one undo step", async () => {
    const h = await setup({ files: { Home: "- [ ] a [important::yes] [urgent::yes]\n- [ ] c [urgent::yes]" }, settings: MATRIX });
    await h.click(h.button("Batch"));
    await h.click(line(h.row("a")));
    await h.click(line(h.row("c")));
    h.root.focus();
    await altDown(h);
    expect(h.titles(quad(h, "q2"))).toEqual(["a"]);
    expect(h.titles(quad(h, "q4"))).toEqual(["c"]);
    expect(h.ctx.batchMode).toBe(true);
    await h.press("z", { ctrl: true });
    expect(h.lines("Home")).toEqual(["- [ ] a [important::yes] [urgent::yes]", "- [ ] c [urgent::yes]"]);
  });
});
