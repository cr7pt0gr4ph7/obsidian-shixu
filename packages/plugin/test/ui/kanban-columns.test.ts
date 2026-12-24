// @vitest-environment jsdom
// UI tests for the layouts and groupings of "All" and of single lists (list-boards "Layout switch", "Grouping choice",
// "Status groups", "Matrix layout", "Storing layout and grouping", "Single list"; main-view "Hide completed tasks",
// "Header mode menus"; task-lists "Layout and grouping in the frontmatter"; settings "Layout property names")
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, TASKS, text } from "./harness";

const ALL = { defaultSection: "all" as const, sortMode: "manual" as const };
const KANBAN = { ...ALL, boardLayout: "kanban" as const };
const FM = { ...ALL, storeListAppearanceInFrontmatter: true };

const col = (h: Harness, key: string) => h.$(`.qx-value-col[data-column='${key}']`)!;
const colNames = (h: Harness) => h.$$(".qx-value-col").map((c) => text(c.querySelector(".qx-col-name")));
const layoutBtn = (h: Harness) => h.$(".qx-layout-btn", h.header)!;
const groupingBtn = (h: Harness) => h.$(".qx-grouping-btn", h.header);
const hideDoneBtn = (h: Harness) => h.$(".qx-hide-done-btn", h.header);
const m = (h: Harness) => h.modal.contentEl;

/** The titles in each status group */
const byColumn = (h: Harness) => Object.fromEntries(h.$$(".qx-value-col").map((c) => [c.dataset.column, h.titles(c)]));

/** Show the list `name` from the sidebar */
async function openList(h: Harness, name: string) {
  await h.click(h.railItem(name));
}

/** Hold the mouse button on `el` for `ms` milliseconds, then let go and click: a long press opens the button's menu */
async function hold(h: Harness, el: HTMLElement, ms = 600) {
  el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
  await h.advance(ms);
  el.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button: 0 }));
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
  await h.advance(0);
}

/** The entries of the open menu and the one ticked */
const menuChoices = (h: Harness) => {
  const items = h.menu.items.filter((i) => !i.isSeparator);
  return { titles: items.map((i) => i.title), checked: items.filter((i) => i.checked).map((i) => i.title) };
};

describe("kanban columns", () => {
  describe("layout switch", () => {
    // @tg: verifies:: [[openspec:list-boards#Layout switch#Cycle through the layouts]]
    it("shows the current layout and goes List, Board, Matrix and back to List on clicks", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      expect(text(layoutBtn(h))).toBe("List");
      await h.click(layoutBtn(h));
      expect(text(layoutBtn(h))).toBe("Board");
      expect(h.saved.boardLayout).toBe("kanban");
      await h.click(layoutBtn(h));
      expect(text(layoutBtn(h))).toBe("Matrix");
      expect(h.$(".qx-quad-grid")).not.toBeNull();
      await h.click(layoutBtn(h));
      expect(text(layoutBtn(h))).toBe("List");
      expect(h.$(".qx-list-section")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:list-boards#Layout switch#Per list]]
    it("keeps the layout per list, apart from All and other lists", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Work: "- [ ] w" }, settings: ALL });
      await openList(h, "Work");
      await h.click(layoutBtn(h));
      expect(h.$(".qx-col")).not.toBeNull();
      await openList(h, "Home");
      expect(h.$(".qx-col")).toBeNull();
      await h.click(h.railItem("All"));
      expect(h.$(".qx-list-section")).not.toBeNull();
      await h.restart();
      await openList(h, "Work");
      expect(h.$(".qx-col")).not.toBeNull();
    });
  });

  describe("header mode menus", () => {
    // @tg: verifies:: [[openspec:main-view#Header mode menus#Hold the layout button]]
    it("offers the layouts on a long press of the layout button, without cycling", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await hold(h, layoutBtn(h));
      expect(menuChoices(h)).toEqual({ titles: ["List", "Board", "Matrix"], checked: ["List"] });
      expect(text(layoutBtn(h))).toBe("List");
      await h.chooseMenu("Matrix");
      expect(h.saved.boardLayout).toBe("matrix");
      expect(h.$(".qx-quad-grid")).not.toBeNull();
    });

    it("offers the layouts on a right-click too", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: KANBAN });
      await h.contextmenu(layoutBtn(h));
      expect(menuChoices(h).checked).toEqual(["Board"]);
    });

    it("still cycles on a short click", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await hold(h, layoutBtn(h), 100);
      expect(text(layoutBtn(h))).toBe("Board");
    });

    // @tg: verifies:: [[openspec:main-view#Header mode menus#Hold the other mode buttons]]
    it("offers the groupings, the sort modes and the layouts of My week on a long press", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await hold(h, groupingBtn(h)!);
      expect(menuChoices(h)).toEqual({ titles: ["By status", "By list"], checked: ["By list"] });
      await hold(h, h.$(".qx-sort")!);
      expect(menuChoices(h)).toEqual({ titles: ["Priority first", "Date first", "Manual"], checked: ["Manual"] });
      await h.chooseMenu("Date first");
      expect(h.saved.sortMode).toBe("time");
      await h.click(h.railItem("My week"));
      await hold(h, h.$(".qx-plan-layout-btn", h.header)!);
      expect(menuChoices(h)).toEqual({ titles: ["List", "Board"], checked: ["List"] });
      await h.chooseMenu("Board");
      expect(h.$(".qx-tlb")).not.toBeNull();
    });
  });

  describe("grouping choice", () => {
    // @tg: verifies:: [[openspec:list-boards#Grouping choice#Defaults]]
    it("groups All by list and a list's board by status unless chosen otherwise", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [/] b" }, settings: { ...KANBAN, listLayouts: { Home: { layout: "board" } } } });
      expect(text(groupingBtn(h))).toBe("By list");
      expect(h.$(".qx-col.qx-col-all")).not.toBeNull();
      await openList(h, "Home");
      expect(text(groupingBtn(h))).toBe("By status");
      expect(colNames(h)).toEqual(["To do", "In progress", "Waiting", "Done"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Grouping choice#Per layout]]
    it("remembers the grouping of the List and the Board layout independently", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [/] b" }, settings: ALL });
      await h.click(groupingBtn(h)!);
      expect(h.saved.allListGrouping).toBe("status");
      expect(h.$$(".qx-list-section.qx-value-col")).toHaveLength(4);
      await h.click(layoutBtn(h));
      expect(text(groupingBtn(h))).toBe("By list");
      expect(h.$(".qx-col.qx-col-all")).not.toBeNull();
      await h.click(layoutBtn(h));
      await h.click(layoutBtn(h));
      expect(text(groupingBtn(h))).toBe("By status");
      await h.restart();
      expect(h.$$(".qx-list-section.qx-value-col")).toHaveLength(4);
      expect(h.saved.allBoardGrouping).toBe("list");
    });

    // @tg: verifies:: [[openspec:list-boards#Grouping choice#Not in the Matrix layout]]
    it("has no grouping button in the Matrix layout", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { ...ALL, boardLayout: "matrix" } });
      expect(groupingBtn(h)).toBeNull();
      expect(h.$(".qx-quad-grid")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:list-boards#Grouping choice#New task in a group]]
    it("opens New task with the list and the column's status from + in a column", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "" }, settings: { ...ALL, listLayouts: { Home: { layout: "board" } } } });
      await openList(h, "Home");
      await h.click(h.$("button", h.$(".qx-col-head", col(h, "in-progress"))!)!);
      expect((m(h).querySelector(".qx-field-list") as HTMLInputElement).value).toBe("Home");
      await h.type(m(h).querySelector(".qx-add-title-inp") as HTMLInputElement, "Paint the fence");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [/] Paint the fence"]);
    });

    it("offers the layouts and the groupings in the phone ⋯ menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: KANBAN, width: 400 });
      await h.click(h.$(".qx-mobile-more-btn, .qx-more-btn", h.header)!);
      expect(h.menu.titles()).toEqual(expect.arrayContaining(["List", "Board", "Matrix", "By status", "By list"]));
      await h.chooseMenu("By status");
      expect(h.saved.allBoardGrouping).toBe("status");
    });
  });

  describe("status groups", () => {
    const HOME = "- [ ] a\n- [?] b\n- [!] c\n- [/] d\n- [&] e\n- [x] f ✅ 2026-12-05\n- [-] g ❌ 2026-12-04";
    const statusBoard = (files: Record<string, string>, more: object = {}) =>
      setup({ files, settings: { ...ALL, listLayouts: { Home: { layout: "board" } }, ...more } }).then(async (h) => {
        await openList(h, "Home");
        return h;
      });

    // @tg: verifies:: [[openspec:list-boards#Status groups#Groups]]
    it("puts each task in the column of its status type, without an Other column", async () => {
      const h = await statusBoard({ Home: HOME });
      expect(colNames(h)).toEqual(["To do", "In progress", "Waiting", "Done"]);
      expect(byColumn(h)).toEqual({ todo: ["a", "b", "c"], "in-progress": ["d"], waiting: ["e"], done: ["f", "g"] });
      // The open tasks of a column, and for Done the tasks it holds
      const counts = [...h.$$(".qx-value-col")].map((c) => c.querySelector(".qx-col-count")!.textContent);
      expect(counts).toEqual(["3", "1", "1", "2"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Status groups#Sections in the List layout]]
    it("shows the status groups as collapsible sections in the List layout", async () => {
      const h = await setup({ files: { Home: HOME }, settings: { ...ALL, listLayouts: { Home: { listGrouping: "status" } } } });
      await openList(h, "Home");
      expect(h.$(".qx-col")).toBeNull();
      expect(h.$$(".qx-list-section.qx-value-col").map((c) => c.dataset.column)).toEqual(["todo", "in-progress", "waiting", "done"]);
      expect(byColumn(h).todo).toEqual(["a", "b", "c"]);
      await h.drag(h.row("d"), col(h, "waiting"));
      expect(h.lines("Home")[3]).toBe("- [&] d");
      await h.click(h.$(".qx-list-sec-head", col(h, "todo"))!);
      expect(h.titles(col(h, "todo"))).toEqual([]);
    });

    // @tg: verifies:: [[openspec:list-boards#Status groups#Start by dropping]]
    it("starts a task dropped on In progress", async () => {
      const h = await statusBoard({ Home: "- [ ] a" });
      await h.drag(h.row("a"), col(h, "in-progress"));
      expect(h.lines("Home")).toEqual(["- [/] a"]);
      expect(h.titles(col(h, "in-progress"))).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Status groups#Complete by dropping]]
    it("completes a repeating task dropped on Done and adds its next occurrence to To do", async () => {
      const h = await statusBoard({ Home: "- [/] Review 📅 2026-12-05 🔁 every week" });
      await h.drag(h.row("Review"), col(h, "done"));
      expect(h.lines("Home")).toEqual(["- [x] Review 📅 2026-12-05 🔁 every week ✅ 2026-12-05", "- [ ] Review 📅 2026-12-12 🔁 every week"]);
      expect(h.titles(col(h, "todo"))).toEqual(["Review"]);
      expect(h.titles(col(h, "done"))).toEqual(["Review"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Status groups#Reopen by dropping]]
    it("reopens a completed task dropped on To do", async () => {
      const h = await statusBoard({ Home: "- [x] f ✅ 2026-12-05" });
      await h.drag(h.row("f"), col(h, "todo"));
      expect(h.lines("Home")).toEqual(["- [ ] f"]);
    });

    it("keeps a failed task failed when it is dropped on Done", async () => {
      const h = await statusBoard({ Home: "- [-] g ❌ 2026-12-04\n- [ ] a" });
      await h.drag(h.row("g"), col(h, "done"));
      expect(h.lines("Home")).toEqual(["- [-] g ❌ 2026-12-04", "- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Status groups#Drop within the group keeps the status]]
    it("keeps the status of a task dropped on a row of its own column and places it before that row", async () => {
      const h = await statusBoard({ Home: "- [ ] a\n- [?] b" });
      await h.drag(h.row("b"), h.$(".qx-task-line", h.row("a"))!);
      expect(h.lines("Home")).toEqual(["- [?] b", "- [ ] a"]);
    });

    it("sets the column's status and places the task before the row it is dropped on", async () => {
      const h = await statusBoard({ Home: "- [ ] a\n- [/] d" });
      await h.drag(h.row("a"), h.$(".qx-task-line", h.row("d"))!);
      expect(h.lines("Home")).toEqual(["- [/] a", "- [/] d"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Status groups#Other group]]
    it("shows an Other column while a task has a status of the type Other", async () => {
      const statuses = [
        { id: "open", label: "", boxes: [" "], type: "open", symbol: "" },
        { id: "idea", label: "Idea", boxes: ["I"], type: "other", symbol: "lightbulb" },
        { id: "completed", label: "", boxes: ["x", "X"], type: "completed", symbol: "check" },
        { id: "failed", label: "", boxes: ["-"], type: "failed", symbol: "x" },
      ];
      const h = await statusBoard({ Home: "- [I] Podcast\n- [ ] a" }, { taskStatuses: statuses });
      expect(colNames(h)).toEqual(["To do", "In progress", "Waiting", "Other", "Done"]);
      expect(h.titles(col(h, "other"))).toEqual(["Podcast"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Status groups#Done ignores Hide completed]]
    it("lists completed tasks in Done whatever Hide completed says, without the control", async () => {
      const h = await statusBoard({ Home: HOME }, { hideDoneByView: { tasks: true, plan: true, month: false } });
      expect(h.titles(col(h, "done"))).toEqual(["f", "g"]);
      expect(hideDoneBtn(h)).toBeNull();
    });

    it("shows Done newest first, 20 at a time with Load more", async () => {
      const lines = Array.from({ length: 25 }, (_, i) => `- [x] t${i + 1} ✅ 2026-11-${String(i + 1).padStart(2, "0")}`);
      const h = await statusBoard({ Home: lines.join("\n") });
      const done = col(h, "done");
      expect(h.titles(done)).toHaveLength(20);
      expect(h.titles(done)[0]).toBe("t25");
      await h.click(h.$(".qx-load-more-btn", done)!);
      expect(h.titles(col(h, "done"))).toHaveLength(25);
    });

    // @tg: verifies:: [[openspec:list-boards#Status groups#No dragging on touch devices]]
    it("cannot drag cards on touch devices; the status menu sets the status", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, coarse: true, settings: { ...ALL, listLayouts: { Home: { layout: "board" } } } });
      await openList(h, "Home");
      expect(h.row("a").draggable).toBe(false);
      await h.contextmenu(h.$(".qx-task-circle, .qx-circle", h.row("a"))!);
      await h.chooseMenu("In progress");
      expect(h.lines("Home")).toEqual(["- [/] a"]);
    });

    it("shows the status columns of all lists in All", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [/] w" }, settings: { ...KANBAN, allBoardGrouping: "status" } });
      expect(byColumn(h)).toEqual({ todo: ["a"], "in-progress": ["w"], waiting: [], done: [] });
      expect(h.$(".qx-col-all")).toBeNull();
      expect(h.$(".qx-col-add")).toBeNull();
    });
  });

  describe("matrix layout", () => {
    // @tg: verifies:: [[openspec:list-boards#Matrix layout#Matrix of All]]
    it("shows the Eisenhower matrix of all lists in All", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b [important::yes]" }, settings: { ...ALL, boardLayout: "matrix" } });
      expect(h.$$(".qx-quad-card")).toHaveLength(4);
      expect(h.titles(h.$(".qx-quad-card[data-quad='1']")!)).toEqual(["b"]);
      expect(h.titles(h.$(".qx-quad-card[data-quad='3']")!)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Matrix layout#Matrix of a list]]
    it("shows only the list's tasks in a list's Matrix layout", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] w" }, settings: { ...ALL, listLayouts: { Home: { layout: "matrix" } } } });
      await openList(h, "Home");
      expect(h.titles(h.board)).toEqual(["a"]);
      await h.drag(h.row("a"), h.$(".qx-quad-card[data-quad='0']")!);
      expect(h.lines("Home")).toEqual(["- [ ] a [important::yes] [urgent::yes]"]);
    });
  });

  describe("storing layout and grouping", () => {
    // @tg: verifies:: [[openspec:list-boards#Storing layout and grouping#In the settings]]
    it("keeps a list's layout and grouping in the settings while the frontmatter setting is off", async () => {
      const h = await setup({ files: { Work: "- [ ] a\n- [/] b" }, settings: ALL });
      await openList(h, "Work");
      await h.click(layoutBtn(h));
      await h.click(groupingBtn(h)!);
      expect(h.file("Work")).toBe("# Work\n\n- [ ] a\n- [/] b\n");
      expect(h.saved.listLayouts).toEqual({ Work: { layout: "board", boardGrouping: "list" } });
      await h.restart();
      await openList(h, "Work");
      expect(h.$$(".qx-col").map((c) => c.dataset.list)).toEqual(["Work"]);
    });

    it("follows a list renamed in the plugin", async () => {
      const h = await setup({ files: { Work: "- [ ] a" }, settings: { ...ALL, listLayouts: { Work: { layout: "board", boardGrouping: "list" } } } });
      await h.store.renameList("Work", "Job");
      expect(h.saved.listLayouts).toEqual({ Job: { layout: "board", boardGrouping: "list" } });
    });
  });

  describe("single list", () => {
    // @tg: verifies:: [[openspec:list-boards#Single list#A list as a status board]]
    it("shows a list as a status board with only its tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [/] b", Work: "- [ ] w" }, settings: ALL });
      await openList(h, "Home");
      await h.click(layoutBtn(h));
      expect(byColumn(h)).toEqual({ todo: ["a"], "in-progress": ["b"], waiting: [], done: [] });
    });

    // @tg: verifies:: [[openspec:list-boards#Single list#A list's board by list]]
    it("shows only the list's own column on its board grouped by list", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] w" }, settings: { ...ALL, listLayouts: { Home: { layout: "board", boardGrouping: "list" } } } });
      await openList(h, "Home");
      expect(h.$$(".qx-col").map((c) => c.dataset.list)).toEqual(["Home"]);
      expect(h.$(".qx-col-all")).toBeNull();
      expect(h.$(".qx-col-add")).toBeNull();
      expect(h.titles(h.board)).toEqual(["a"]);
    });
  });

  describe("hide completed", () => {
    // @tg: verifies:: [[openspec:main-view#Hide completed tasks#Not when grouped by status]]
    it("hides the control when grouped by status and shows it again, still on, grouped by list", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [x] f ✅ 2026-12-05" }, settings: { ...ALL, listLayouts: { Home: { layout: "board" } } } });
      await openList(h, "Home");
      expect(hideDoneBtn(h)).toBeNull();
      expect(h.available("Toggle hide completed")).toBe(false);
      await h.click(groupingBtn(h)!);
      expect(hideDoneBtn(h)).not.toBeNull();
      expect(hideDoneBtn(h)!.getAttribute("aria-pressed")).toBe("false");
      expect(h.titles(h.board)).toEqual(["a"]);
    });
  });

  describe("frontmatter", () => {
    // @tg: verifies:: [[openspec:task-lists#Layout and grouping in the frontmatter#Written when switched]]
    it("writes the layout and the grouping to the frontmatter when they are switched", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: "---\ncolor: teal\n---\n# Work\n\n- [ ] a\n" }, settings: FM });
      await openList(h, "Work");
      await h.click(layoutBtn(h));
      expect(h.file("Work")).toBe("---\ncolor: teal\nlayout: board\n---\n# Work\n\n- [ ] a\n");
      await h.click(groupingBtn(h)!);
      expect(h.file("Work")).toBe("---\ncolor: teal\nlayout: board\nboard-group-by: list\n---\n# Work\n\n- [ ] a\n");
      expect(h.saved.listLayouts ?? {}).toEqual({});
    });

    // @tg: verifies:: [[openspec:task-lists#Layout and grouping in the frontmatter#Read from the file]]
    it("reads the layout and the grouping from the frontmatter", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: "---\nlayout: list\nlist-group-by: status\n---\n# Work\n\n- [ ] a\n" }, settings: FM });
      await openList(h, "Work");
      expect(h.$$(".qx-list-section.qx-value-col").map((c) => c.dataset.column)).toEqual(["todo", "in-progress", "waiting", "done"]);
    });

    it("reads the Matrix layout from the frontmatter", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: "---\nlayout: matrix\n---\n# Work\n\n- [ ] a\n" }, settings: FM });
      await openList(h, "Work");
      expect(h.$(".qx-quad-grid")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-lists#Layout and grouping in the frontmatter#Invalid value]]
    it("shows the list layout for an invalid value and leaves the file alone", async () => {
      const content = "---\nlayout: grid\nlist-group-by: color\n---\n# Work\n\n- [ ] a\n";
      const h = await setup({ files: { [`${TASKS}/Work.md`]: content }, settings: FM });
      await openList(h, "Work");
      expect(h.$(".qx-list-section")).not.toBeNull();
      expect(text(groupingBtn(h))).toBe("By list");
      expect(h.file("Work")).toBe(content);
    });

    // @tg: verifies:: [[openspec:task-lists#Layout and grouping in the frontmatter#Ignored while off]]
    it("ignores the frontmatter while the setting is off", async () => {
      const h = await setup({
        files: { [`${TASKS}/Work.md`]: "---\nlayout: board\n---\n# Work\n\n- [ ] a\n" },
        settings: { ...ALL, listLayouts: { Work: { layout: "list" } } },
      });
      await openList(h, "Work");
      expect(h.$(".qx-list-section")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:settings#Layout property names#Rename the layout property]]
    it("stops reading layout: board once the layout property is renamed", async () => {
      const content = "---\nlayout: board\n---\n# Work\n\n- [ ] a\n";
      const h = await setup({ files: { [`${TASKS}/Work.md`]: content }, settings: { ...FM, listLayoutField: "qx-layout" } });
      await openList(h, "Work");
      expect(h.$(".qx-list-section")).not.toBeNull();
      expect(h.file("Work")).toBe(content);
    });
  });
});
