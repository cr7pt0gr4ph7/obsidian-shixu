// @vitest-environment jsdom
// UI tests for openspec/specs/list-boards/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const ALL = { defaultSection: "list" as const };
const sections = (h: Harness) => h.$$(".sx-list-section").map((s) => s.dataset.list);
const columns = (h: Harness) => h.$$(".sx-col[data-list]").map((c) => c.dataset.list);
const pill = (h: Harness, label: string) => h.byText(".sx-filter-pill", label);
const search = (h: Harness, q: string) => h.type(h.$(".sx-search") as HTMLInputElement, q);

describe("list-boards", () => {
  describe("layout switch", () => {
    // @tg: verifies:: [[openspec:list-boards#Layout switch#Switch to the board]]
    it("switches to the kanban layout and keeps it after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" }, settings: ALL });
      expect(h.$(".sx-list-section")).not.toBeNull();
      await h.click(h.button("Board"));
      expect(columns(h)).toEqual(["Home", "Work"]);
      expect(h.saved.boardLayout).toBe("kanban");
      await h.restart();
      expect(h.$(".sx-col.sx-col-all")).not.toBeNull();
      await h.click(h.button("List"));
      expect(h.$(".sx-list-section")).not.toBeNull();
      expect(h.saved.boardLayout).toBe("list");
    });
  });

  describe("list layout", () => {
    // @tg: verifies:: [[openspec:list-boards#List layout#Filter hides empty lists]]
    it("hides lists without matching tasks while a quick filter is active", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b [important::yes]", Empty: "" }, settings: ALL });
      expect(sections(h)).toEqual(["Empty", "Home", "Work"]);
      await h.click(pill(h, "Important"));
      expect(sections(h)).toEqual(["Work"]);
      await h.click(pill(h, "All"));
      expect(sections(h)).toEqual(["Empty", "Home", "Work"]);
    });

    // @tg: verifies:: [[openspec:list-boards#List layout]]
    it("shows icon, name, open count, + and ⋯ per section, collapses on header click and accepts drops", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [x] c ✅ 2026-12-01", Work: "- [ ] w" }, settings: ALL });
      const sec = h.$(".sx-list-section[data-list='Home']")!;
      const head = h.$(".sx-list-sec-head", sec)!;
      expect(text(h.$(".sx-col-name", head))).toBe("Home");
      expect(text(h.$(".sx-col-count", head))).toBe("2");
      expect(h.$(".sx-list-ic", head)).not.toBeNull();
      expect(h.$(".sx-col-more", head)).not.toBeNull();

      await h.click(h.$(".sx-list-ic", head)!);
      expect(h.modals).toHaveLength(1);
      h.modal.close();

      await h.click(h.$(".sx-col-more", head)!);
      expect(h.menu.titles()).toContain("Rename list");
      await h.contextmenu(h.$(".sx-list-sec-head", h.$(".sx-list-section[data-list='Home']")!)!);
      expect(h.menu.titles()).toContain("Rename list");

      await h.click(h.$("[aria-label='New task in Home'], .sx-sec-add-btn", h.$(".sx-list-section[data-list='Home'] .sx-list-sec-head")!)!);
      expect((h.modal.contentEl.querySelector(".sx-field-list") as HTMLSelectElement).value).toBe("Home");
      h.modal.close();

      await h.click(h.$(".sx-list-sec-head", h.$(".sx-list-section[data-list='Home']")!)!);
      expect(h.queryRow("a")).toBeNull();
      await h.click(h.$(".sx-list-sec-head", h.$(".sx-list-section[data-list='Home']")!)!);
      expect(h.queryRow("a")).not.toBeNull();

      await h.drag(h.row("w"), h.$(".sx-list-section[data-list='Home']")!);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [x] c ✅ 2026-12-01", "- [ ] w"]);
    });
  });

  describe("kanban layout", () => {
    // @tg: verifies:: [[openspec:list-boards#Kanban layout#Reorder columns]]
    it("places a dragged column before the target, in the board and in the sidebar", async () => {
      const h = await setup({ files: { A: "", B: "", C: "" }, settings: { ...ALL, boardLayout: "kanban" } });
      expect(columns(h)).toEqual(["A", "B", "C"]);
      await h.drag(h.$(".sx-col[data-list='C'] .sx-col-head")!, h.$(".sx-col[data-list='A']")!);
      expect(columns(h)).toEqual(["C", "A", "B"]);
      expect(h.railLabels(".sx-rail-lists .sx-rail-item")).toEqual(["C", "A", "B"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Kanban layout]]
    it("shows an All column, one column per list and a New list column", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b\n- [ ] c" }, settings: { ...ALL, boardLayout: "kanban" } });
      const all = h.$(".sx-col.sx-col-all")!;
      expect(text(h.$(".sx-col-name", all))).toBe("All");
      expect(h.titles(all).sort()).toEqual(["a", "b", "c"]);
      expect(text(h.$(".sx-col[data-list='Work'] .sx-col-count"))).toBe("2");
      expect(text(h.$(".sx-col-add"))).toBe("New list");
      await h.click(h.$(".sx-col-add")!);
      expect(h.modals).toHaveLength(1);
    });
  });

  describe("single list", () => {
    // @tg: verifies:: [[openspec:list-boards#Single list#Show a list]]
    it("shows only the clicked list's tasks with its name in the header", async () => {
      const h = await setup({ files: { Home: "- [ ] dishes", Work: "- [ ] report" }, settings: ALL });
      await h.click(h.railItem("Home"));
      expect(h.titles(h.board)).toEqual(["dishes"]);
      expect(text(h.$(".sx-title"))).toContain("Home");
    });

    // @tg: verifies:: [[openspec:list-boards#Single list]]
    it("falls back to the first list when the shown list no longer exists", async () => {
      const h = await setup({ files: { Home: "- [ ] dishes", Work: "- [ ] report" }, settings: ALL });
      await h.click(h.railItem("Work"));
      await h.vault.delete(h.vault.getAbstractFileByPath("Shixu/Tasks/Work.md")!);
      await h.store.load(false);
      await h.view.render();
      expect(h.titles(h.board)).toEqual(["dishes"]);
    });
  });

  describe("quick filters", () => {
    // @tg: verifies:: [[openspec:list-boards#Quick filters#Postponed filter]]
    it("shows only open tasks that were postponed or are overdue", async () => {
      const h = await setup({
        files: { Home: "- [ ] late 📅 2026-12-01\n- [ ] moved 📅 2026-12-07 [postponed::2]\n- [ ] fine 📅 2026-12-07\n- [x] done 📅 2026-12-01 [postponed::1] ✅ 2026-12-02" },
        settings: { ...ALL, autoPostpone: false },
      });
      await h.click(pill(h, "Postponed"));
      expect(h.titles(h.board)).toEqual(["late", "moved"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Quick filters#Favorites filter]]
    it("shows only pinned lists under Favorites, and an empty state when none is pinned", async () => {
      const h = await setup({ files: { Work: "- [ ] w", Home: "- [ ] h" }, settings: { ...ALL, pinnedLists: ["Work"] } });
      await h.click(pill(h, "Favorites"));
      expect(sections(h)).toEqual(["Work"]);
      h.store.getSettings().pinnedLists = [];
      await h.view.render();
      expect(h.$(".sx-list-section")).toBeNull();
      expect(text(h.board)).toContain("No pinned lists");
    });

    // @tg: verifies:: [[openspec:list-boards#Quick filters]]
    it("filters top-level tasks by Today, Important, Urgent and Recurring, offers Favorites only in All, and clears the tag filter", async () => {
      const h = await setup({
        files: {
          Home: [
            "- [ ] today 📅 2026-12-05",
            "- [ ] trip 🛫 2026-12-04 📅 2026-12-06",
            "- [ ] imp [important::yes]",
            "- [ ] urg #x [urgent::yes]",
            "- [ ] rep 📅 2026-12-09 🔁 every week",
            "- [ ] parent",
            "  - [ ] sub 📅 2026-12-05",
          ].join("\n"),
        },
        settings: ALL,
      });
      const show = async (label: string) => {
        await h.click(pill(h, label));
        return h.titles(h.board);
      };
      expect(await show("Today")).toEqual(["today", "trip"]);
      expect(await show("Important")).toEqual(["imp"]);
      expect(await show("Urgent")).toEqual(["urg"]);
      expect(await show("Recurring")).toEqual(["rep"]);

      await h.click(pill(h, "All"));
      expect(h.titles(h.board)).toHaveLength(6);
      await h.click(h.byText(".sx-filter-tag", "#x"));
      expect(h.titles(h.board)).toEqual(["urg"]);
      await h.click(pill(h, "Important"));
      expect(h.$(".sx-filter-tag.is-active")).toBeNull();
      expect(h.titles(h.board)).toEqual(["imp"]);

      await h.click(h.railItem("Home"));
      expect(h.queryByText(".sx-filter-pill", "Favorites")).toBeNull();
      expect(h.queryByText(".sx-filter-pill", "Today")).not.toBeNull();
    });
  });

  describe("tag pills", () => {
    // @tg: verifies:: [[openspec:list-boards#Tag pills#Tag pill]]
    it("sets and clears the tag filter", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work\n- [ ] b" }, settings: ALL });
      await h.click(h.byText(".sx-filter-tag", "#work"));
      expect(h.titles(h.board)).toEqual(["a"]);
      expect(h.byText(".sx-filter-tag", "#work").classList).toContain("is-active");
      await h.click(h.byText(".sx-filter-tag", "#work"));
      expect(h.titles(h.board)).toEqual(["a", "b"]);
      expect(h.byText(".sx-filter-tag", "#work").classList).not.toContain("is-active");
    });

    // @tg: verifies:: [[openspec:list-boards#Tag pills]]
    it("shows pills for the 8 tags with the most open tasks", async () => {
      const lines: string[] = [];
      for (let i = 1; i <= 10; i++) for (let n = 0; n < i; n++) lines.push(`- [ ] t${i}-${n} #tag${i}`);
      for (let n = 0; n < 20; n++) lines.push(`- [x] old${n} #closed ✅ 2026-12-01`);
      const h = await setup({ files: { Home: lines.join("\n") }, settings: ALL });
      expect(h.$$(".sx-filter-tag").map(text)).toEqual(["#tag10", "#tag9", "#tag8", "#tag7", "#tag6", "#tag5", "#tag4", "#tag3"]);
    });
  });

  describe("completed tasks in a group", () => {
    // @tg: verifies:: [[openspec:list-boards#Completed tasks in a group#Hidden by default]]
    it("shows no completed group and No tasks for a list with only completed tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [x] b ✅ 2026-12-01", Done: "- [x] c ✅ 2026-12-01" }, settings: ALL });
      expect(h.$(".sx-done-head")).toBeNull();
      expect(text(h.$(".sx-list-section[data-list='Done'] .sx-list-sec-body"))).toContain("No tasks");
    });

    // @tg: verifies:: [[openspec:list-boards#Completed tasks in a group#Shown with Hide completed off]]
    it("lists open tasks followed by a collapsed Completed (3) group", async () => {
      const h = await setup({ files: { Home: "- [x] d1 ✅ 2026-12-01\n- [ ] a\n- [-] d2 ❌ 2026-12-02\n- [ ] b\n- [x] d3 ✅ 2026-12-03" }, settings: ALL });
      await h.change(h.$(".sx-header .sx-toggle input") as HTMLInputElement, false);
      const body = h.$(".sx-list-section[data-list='Home'] .sx-list-sec-body")!;
      expect(h.titles(body)).toEqual(["a", "b"]);
      expect(text(h.$(".sx-done-head", body))).toBe("Completed (3)");
      expect(body.lastElementChild!.classList).toContain("sx-done-group");
    });

    // @tg: verifies:: [[openspec:list-boards#Completed tasks in a group]]
    it("orders completed tasks newest completion first, undated ones by their date", async () => {
      const h = await setup({
        files: { Home: "- [x] old ✅ 2026-11-01\n- [x] new ✅ 2026-12-04\n- [x] nodate 📅 2026-11-20\n- [-] failed ❌ 2026-12-02" },
        settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.$(".sx-done-head")!);
      expect(h.titles(h.$(".sx-done-group")!)).toEqual(["new", "failed", "nodate", "old"]);
    });
  });

  describe("expanding the completed group", () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => `- [x] done ${i + 1} ✅ 2026-11-${String((i % 28) + 1).padStart(2, "0")}`).join("\n");

    // @tg: verifies:: [[openspec:list-boards#Expanding the completed group#Load more]]
    it("shows 20 completed tasks, then 30 more with Load more", async () => {
      const h = await setup({ files: { Home: many(45) }, settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".sx-done-head")!);
      expect(h.$$(".sx-done-group .sx-task")).toHaveLength(20);
      expect(text(h.$(".sx-load-more-btn"))).toBe("Load more (25 left)");
      await h.click(h.$(".sx-load-more-btn")!);
      expect(h.$$(".sx-done-group .sx-task")).toHaveLength(45);
      expect(h.$(".sx-load-more-btn")).toBeNull();
    });

    // @tg: verifies:: [[openspec:list-boards#Expanding the completed group#Search expands the group]]
    it("expands the group with only matching completed tasks while searching", async () => {
      const h = await setup({ files: { Home: "- [ ] invoice open\n- [x] pay invoice ✅ 2026-12-01\n- [x] other ✅ 2026-12-01" }, settings: ALL });
      await search(h, "invoice");
      const group = h.$(".sx-done-group")!;
      expect(text(h.$(".sx-done-head", group))).toBe("Completed (1)");
      expect(h.titles(group)).toEqual(["pay invoice"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Expanding the completed group]]
    it("collapses by default and keeps state and page size per section until the view is reopened", async () => {
      const h = await setup({ files: { Home: many(25), Work: "- [x] w ✅ 2026-12-01" }, settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } } });
      const group = (l: string) => h.$(`.sx-list-section[data-list='${l}'] .sx-done-group`)!;
      expect(h.$$(".sx-task", group("Home"))).toHaveLength(0);
      await h.click(h.$(".sx-done-head", group("Home"))!);
      await h.click(h.$(".sx-load-more-btn", group("Home"))!);
      expect(h.$$(".sx-task", group("Home"))).toHaveLength(25);
      expect(h.$$(".sx-task", group("Work"))).toHaveLength(0);
      await h.click(h.railItem("My day"));
      await h.click(h.railItem("All"));
      expect(h.$$(".sx-task", group("Home"))).toHaveLength(25);
      await h.click(h.$(".sx-done-head", group("Home"))!);
      expect(h.$$(".sx-task", group("Home"))).toHaveLength(0);

      await h.click(h.$(".sx-done-head", group("Home"))!);
      await h.closeView();
      await h.openView();
      expect(h.$$(".sx-task", group("Home"))).toHaveLength(0);
    });
  });

  describe("drag and drop", () => {
    // @tg: verifies:: [[openspec:list-boards#Drag and drop in list boards#Drop at the end]]
    it("makes a task dropped on the end zone the last task and switches to Manual", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w" }, settings: ALL });
      await h.drag(h.row("w"), h.$(".sx-list-section[data-list='Home'] .sx-task-drop-end")!);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] w"]);
      expect(h.saved.sortMode).toBe("manual");
    });

    // @tg: verifies:: [[openspec:list-boards#Drag and drop in list boards]]
    it("places a task dropped on a row before it, and makes rows not draggable with a coarse pointer", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
      await h.drag(h.row("c"), h.row("b"));
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] c", "- [ ] b"]);

      const m = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL, coarse: true });
      expect(m.row("a").draggable).toBe(false);
    });
  });
});
