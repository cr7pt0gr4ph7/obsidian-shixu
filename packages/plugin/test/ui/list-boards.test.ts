// @vitest-environment jsdom
// UI tests for openspec/specs/list-boards/spec.md
import { Notice } from "obsidian";
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const ALL = { defaultSection: "all" as const };
const sections = (h: Harness) => h.$$(".qx-list-section").map((s) => s.dataset.list);
const columns = (h: Harness) => h.$$(".qx-col[data-list]").map((c) => c.dataset.list);
const pill = (h: Harness, label: string) => h.byText(".qx-filter-pill", label);
const search = (h: Harness, q: string) => h.type(h.$(".qx-search") as HTMLInputElement, q);
const section = (h: Harness, list: string) => h.$(`.qx-list-section[data-list='${list}']`)!;
const head = (h: Harness, list: string) => h.$(":scope > .qx-list-sec-head", section(h, list))!;
const h$ = (h: Harness, sel: string, root?: ParentNode) => h.$(sel, root)!;

describe("list boards", () => {
  describe("layout switch", () => {
    // @tg: verifies:: [[openspec:list-boards#Layout switch#Switch to the board]]
    it("switches to the kanban layout and keeps it after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" }, settings: ALL });
      expect(h.$(".qx-list-section")).not.toBeNull();
      // The button shows the current layout; a click goes to the next one
      await h.click(h.button("List", h.header));
      expect(columns(h)).toEqual(["Home", "Work"]);
      expect(h.saved.boardLayout).toBe("kanban");
      await h.restart();
      expect(h.$(".qx-col.qx-col-all")).not.toBeNull();
      expect(h.$(".qx-list-section")).toBeNull();
    });

    // @tg: verifies:: [[openspec:list-boards#Layout switch#Switch back to the list]]
    it("goes on from Board to Matrix and back to List, and keeps it after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" }, settings: { ...ALL, boardLayout: "kanban" } });
      expect(h.$(".qx-col.qx-col-all")).not.toBeNull();
      await h.click(h.button("Board", h.header));
      expect(h.$(".qx-quad-grid")).not.toBeNull();
      expect(h.saved.boardLayout).toBe("matrix");
      await h.click(h.button("Matrix", h.header));
      expect(sections(h)).toEqual(["Home", "Work"]);
      expect(h.saved.boardLayout).toBe("list");
      await h.restart();
      expect(sections(h)).toEqual(["Home", "Work"]);
      expect(h.$(".qx-col")).toBeNull();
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

    // @tg: verifies:: [[openspec:list-boards#List layout#One section per list]]
    it("shows one section per list in list order with icon, name, open count, + and ⋯", async () => {
      const h = await setup({
        files: { Home: "- [ ] h", Inbox: "- [ ] i1\n- [ ] i2\n- [x] i3 ✅ 2026-12-01", Work: "- [ ] w" },
        settings: { ...ALL, listOrder: ["Inbox", "Work", "Home"] },
      });
      expect(sections(h)).toEqual(["Inbox", "Work", "Home"]);
      for (const head of h.$$(".qx-list-section > .qx-list-sec-head")) {
        expect(h.$(".qx-list-ic", head)).not.toBeNull();
        expect(h.$(".qx-sec-add-btn", head)).not.toBeNull();
        expect(h.$(".qx-sec-more-btn", head)).not.toBeNull();
      }
      expect(h.$$(".qx-list-sec-head .qx-col-name").map(text)).toEqual(["Inbox", "Work", "Home"]);
      expect(h.$$(".qx-list-sec-head .qx-col-count").map(text)).toEqual(["2", "1", "1"]);
    });

    // @tg: verifies:: [[openspec:list-boards#List layout#Section icon opens Edit list]]
    it("opens Edit list from the section icon without collapsing the section", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Work: "- [ ] w" }, settings: ALL });
      await h.click(h.$(".qx-list-ic", head(h, "Work"))!);
      expect(h.modals).toHaveLength(1);
      expect(h.modal.titleEl.textContent).toBe("Edit list");
      expect(text(h.modal.contentEl.querySelector(".qx-appear-name"))).toBe("Work");
      h.modal.close();
      expect(h.queryRow("w")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:list-boards#List layout#New task from a section]]
    it("opens New task with the section's list preset from +", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Work: "- [ ] w" }, settings: ALL });
      await h.click(h.$(".qx-sec-add-btn", head(h, "Home"))!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect((h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement).value).toBe("Home");
    });

    // @tg: verifies:: [[openspec:list-boards#List layout#Section menu]]
    it("opens the list menu from ⋯ and from a right-click on the header", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Work: "- [ ] w" }, settings: ALL });
      await h.click(h.$(".qx-sec-more-btn", head(h, "Home"))!);
      await h.chooseMenu("Edit list");
      expect((h.modal.contentEl.querySelector("input") as HTMLInputElement).value).toBe("Home");
      h.modal.close();

      await h.contextmenu(head(h, "Home"));
      await h.chooseMenu("Edit list");
      expect((h.modal.contentEl.querySelector("input") as HTMLInputElement).value).toBe("Home");
    });

    // @tg: verifies:: [[openspec:list-boards#List layout#Collapse a section]]
    it("hides and shows a section's tasks on header clicks", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Work: "- [ ] w1\n- [ ] w2" }, settings: ALL });
      await h.click(head(h, "Work"));
      expect(h.queryRow("w1")).toBeNull();
      expect(h.queryRow("w2")).toBeNull();
      expect(h.queryRow("h")).not.toBeNull();
      await h.click(head(h, "Work"));
      expect(h.titles(section(h, "Work"))).toEqual(["w1", "w2"]);
    });

    // @tg: verifies:: [[openspec:list-boards#List layout#Collapsed state is not saved]]
    it("expands a collapsed section again after the view is reopened", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Work: "- [ ] w" }, settings: ALL });
      await h.click(head(h, "Work"));
      expect(h.queryRow("w")).toBeNull();
      await h.closeView();
      await h.openView();
      expect(h.queryRow("w")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:list-boards#List layout#Search hides empty lists]]
    it("hides lists without matching tasks while searching", async () => {
      const h = await setup({ files: { Home: "- [ ] dishes", Inbox: "- [ ] read", Work: "- [ ] send invoice" }, settings: ALL });
      await search(h, "invoice");
      expect(sections(h)).toEqual(["Work"]);
    });

    // @tg: verifies:: [[openspec:list-boards#List layout#Tag filter hides empty lists]]
    it("hides lists without matching tasks while a tag filter is active", async () => {
      const h = await setup({ files: { Home: "- [ ] stamps #errand\n- [ ] cook", Work: "- [ ] report" }, settings: ALL });
      await h.click(h.byText(".qx-filter-tag", "errand"));
      expect(sections(h)).toEqual(["Home"]);
      expect(h.titles(h.board)).toEqual(["stamps"]);
    });

    // @tg: verifies:: [[openspec:list-boards#List layout#Chosen context hides empty lists]]
    it("hides lists without tasks in the chosen context", async () => {
      const work = { name: "Work", tags: [{ tag: "work", includeSubtags: true }], color: "blue", icon: "briefcase" };
      const h = await setup({ files: { Home: "- [ ] cook", Inbox: "- [ ] call #work", Work: "- [ ] report #work" }, settings: { ...ALL, contexts: [work] } });
      expect(sections(h)).toEqual(["Home", "Inbox", "Work"]);
      await h.click(h.$(`.qx-rail-contexts [data-rail-key="contexts:Work"]`)!);
      expect(sections(h)).toEqual(["Inbox", "Work"]);
      await h.click(h.$(`.qx-rail-contexts [data-rail-key="contexts:Work"]`)!);
      expect(sections(h)).toEqual(["Home", "Inbox", "Work"]);
    });

    // @tg: verifies:: [[openspec:list-boards#List layout#All keeps empty lists]]
    it("keeps lists without tasks to show under the All filter, with the Add task line", async () => {
      const h = await setup({ files: { Home: "- [x] done ✅ 2026-12-01", Work: "- [ ] w" }, settings: ALL });
      expect(sections(h)).toEqual(["Home", "Work"]);
      expect(h.titles(h.$(".qx-list-sec-body", section(h, "Home"))!)).toEqual([]);
      expect(text(h.$(".qx-list-sec-body", section(h, "Home")))).toBe("Add task");
    });

    // @tg: verifies:: [[openspec:list-boards#List layout#Drop on a section]]
    it("moves a task dropped on a section to that list", async () => {
      const h = await setup({ files: { Inbox: "- [ ] stray\n- [ ] keep", Work: "- [ ] w" }, settings: ALL });
      await h.drag(h.row("stray"), section(h, "Work"));
      expect(h.lines("Inbox")).toEqual(["- [ ] keep"]);
      expect(h.lines("Work")).toEqual(["- [ ] w", "- [ ] stray"]);
      expect(h.titles(section(h, "Work"))).toContain("stray");
    });
  });

  describe("kanban layout", () => {
    const KANBAN = { ...ALL, boardLayout: "kanban" as const };

    // @tg: verifies:: [[openspec:list-boards#Kanban layout#Reorder columns]]
    // @tg: verifies:: [[openspec:task-lists#List order#Drag a kanban column header]]
    it("places a dragged column before the target, in the board and in the sidebar", async () => {
      const h = await setup({ files: { A: "", B: "", C: "" }, settings: KANBAN });
      expect(columns(h)).toEqual(["A", "B", "C"]);
      await h.drag(h.$(".qx-col[data-list='C'] .qx-col-head")!, h.$(".qx-col[data-list='A']")!);
      expect(columns(h)).toEqual(["C", "A", "B"]);
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["C", "A", "B"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Kanban layout#Columns of the board]]
    it("shows an All column, one column per list with its header controls and a New list column at the end", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a", Work: "- [ ] b\n- [ ] c" }, settings: KANBAN });
      const cols = h.$$(".qx-board > .qx-col");
      expect(cols[0].classList).toContain("qx-col-all");
      expect(cols[cols.length - 1].classList).toContain("qx-col-add");
      expect(cols.slice(1, -1).map((c) => c.dataset.list)).toEqual(["Inbox", "Work"]);

      const all = cols[0];
      expect(text(h.$(".qx-col-name", all))).toBe("All");
      expect(h.titles(all).sort()).toEqual(["a", "b", "c"]);
      for (const [name, count] of [["Inbox", "1"], ["Work", "2"]]) {
        const head = h.$(`.qx-col[data-list='${name}'] .qx-col-head`)!;
        expect(h.$(".qx-list-ic", head)).not.toBeNull();
        expect(text(h.$(".qx-col-name", head))).toBe(name);
        expect(text(h.$(".qx-col-count", head))).toBe(count);
        expect(h.$(".qx-sec-add-btn", head)).not.toBeNull();
        expect(h.$(".qx-sec-more-btn", head)).not.toBeNull();
      }
      expect(text(cols[cols.length - 1])).toBe("New list");
    });

    // @tg: verifies:: [[openspec:list-boards#Kanban layout#Column menu]]
    it("opens the list menu from the ⋯ button or a right-click on a column header", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a", Work: "- [ ] b" }, settings: KANBAN });
      const head = h.$(".qx-col[data-list='Work'] .qx-col-head")!;
      await h.contextmenu(head);
      expect(h.menu.titles()[0]).toBe("New task");
      expect(h.menu.titles()).toContain("Edit list");
      await h.click(h.$(".qx-sec-more-btn", head)!);
      expect(h.menu.titles()).toContain("Edit list");
    });

    // @tg: verifies:: [[openspec:list-boards#Kanban layout#New list column]]
    it("creates a list from the New list column and shows it as a new column", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a" }, settings: KANBAN });
      await h.click(h.$(".qx-col-add")!);
      expect(h.modal.titleEl.textContent).toBe("New list");
      await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, "Garden");
      await h.click(h.button("OK", h.modal.contentEl));
      expect(h.file("Garden")).toBeDefined();
      expect(columns(h).sort()).toEqual(["Garden", "Inbox"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Kanban layout#Drop a task on a column]]
    it("moves a task dropped on a column to that list", async () => {
      const h = await setup({ files: { Inbox: "- [ ] stray\n- [ ] keep", Work: "- [ ] w" }, settings: KANBAN });
      await h.drag(h.row("stray", h.$(".qx-col[data-list='Inbox']")!), h.$(".qx-col[data-list='Work']")!);
      expect(h.lines("Inbox")).toEqual(["- [ ] keep"]);
      expect(h.lines("Work")).toEqual(["- [ ] w", "- [ ] stray"]);
      expect(h.titles(h.$(".qx-col[data-list='Work']")!)).toContain("stray");
    });
  });

  describe("single list", () => {
    // @tg: verifies:: [[openspec:list-boards#Single list#Show a list]]
    it("shows only the clicked list's tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] dishes\n- [ ] laundry", Work: "- [ ] report" }, settings: ALL });
      await h.click(h.railItem("Home"));
      expect(h.$$(".qx-list-section")).toHaveLength(1);
      expect(h.titles(h.board)).toEqual(["dishes", "laundry"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Single list#List header]]
    it("shows the list's icon and name in the header", async () => {
      const h = await setup({ files: { Home: "- [ ] dishes", Work: "- [ ] report" }, settings: ALL });
      await h.click(h.railItem("Home"));
      expect(h.$(".qx-title-wrap .qx-list-ic", h.header)).not.toBeNull();
      expect(text(h.$(".qx-title", h.header))).toBe("Home");
    });

    // @tg: verifies:: [[openspec:list-boards#Single list#List no longer exists]]
    it("falls back to the first list, with its name in the header, when the shown list no longer exists", async () => {
      const h = await setup({ files: { Home: "- [ ] dishes", Inbox: "- [ ] read" }, settings: { ...ALL, listOrder: ["Inbox", "Home"] } });
      await h.click(h.railItem("Home"));
      expect(h.titles(h.board)).toEqual(["dishes"]);
      await h.vault.delete(h.vault.getAbstractFileByPath("Projects/Tasks/Home.md")!);
      await h.store.load();
      await h.view.render();
      expect(h.titles(h.board)).toEqual(["read"]);
      // Bug: the header is built before the board falls back to the first list, so it still looks up the
      // deleted list and shows the generic title "List" without an icon (see bugs-to-fix.md)
      expect(text(h.$(".qx-title", h.header))).toBe("Inbox");
      expect(h.$(".qx-title-wrap .qx-list-ic", h.header)).not.toBeNull();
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
    it("shows only pinned lists under Favorites", async () => {
      const h = await setup({ files: { Work: "- [ ] w", Home: "- [ ] h" }, settings: { ...ALL, pinnedLists: ["Work"] } });
      await h.click(pill(h, "Favorites"));
      expect(sections(h)).toEqual(["Work"]);
      expect(h.titles(h.board)).toEqual(["w"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Quick filters#Today filter includes multi-day tasks]]
    it("includes multi-day tasks covering today under Today", async () => {
      const h = await setup({
        files: { Home: "- [ ] Trip 🛫 2026-12-17 📅 2026-12-19\n- [ ] Call 📅 2026-12-18\n- [ ] Later 📅 2026-12-20\n- [ ] Before 📅 2026-12-17" },
        settings: { ...ALL, autoPostpone: false },
        now: "2026-12-18T10:00",
      });
      await h.click(pill(h, "Today"));
      expect(h.titles(h.board).sort()).toEqual(["Call", "Trip"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Quick filters#Today filter leaves out overdue tasks]]
    it("leaves overdue tasks out of Today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-18\n- [ ] b 📅 2026-12-15" }, settings: { ...ALL, autoPostpone: false }, now: "2026-12-18T10:00" });
      await h.click(pill(h, "Today"));
      expect(h.titles(h.board)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Quick filters#Overdue filter]]
    it("shows the open tasks whose date or deadline has passed under Overdue", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-18\n- [ ] b 📅 2026-12-15\n- [ ] c 📅 2026-12-20 🗓️ 2026-12-16\n- [ ] d 📅 2026-12-20 [postponed::2]\n- [x] e 📅 2026-12-15 ✅ 2026-12-15" },
        settings: { ...ALL, autoPostpone: false, hideDoneByView: { tasks: false, plan: false, month: false } },
        now: "2026-12-18T10:00",
      });
      await h.click(pill(h, "Overdue"));
      expect(h.titles(h.board)).toEqual(["b", "c"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Quick filters#Quick filter and tag are both highlighted]]
    it("keeps the quick filter highlighted when a tag is added", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c #work" }, settings: ALL });
      const active = () => h.$$(".qx-filterbar .qx-filter-pill.is-active").map(text);
      await h.click(pill(h, "Today"));
      await h.click(h.$(".qx-filter-tag")!);
      expect(active()).toEqual(["Today", "work"]);
      expect(h.titles(h.board)).toEqual(["a"]);
      await h.click(h.$(".qx-filter-tag")!);
      await h.click(pill(h, "All"));
      expect(active()).toEqual(["All"]);
      await h.click(h.$(".qx-filter-tag")!);
      expect(active()).toEqual(["work"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Quick filters#Important, Urgent and Recurring filters]]
    it("shows only important, urgent or recurring tasks", async () => {
      const h = await setup({
        files: { Home: "- [ ] imp [important::yes]\n- [ ] urg [urgent::yes]\n- [ ] rep 📅 2026-12-09 🔁 every week\n- [ ] plain" },
        settings: ALL,
      });
      await h.click(pill(h, "Important"));
      expect(h.titles(h.board)).toEqual(["imp"]);
      await h.click(pill(h, "Urgent"));
      expect(h.titles(h.board)).toEqual(["urg"]);
      await h.click(pill(h, "Recurring"));
      expect(h.titles(h.board)).toEqual(["rep"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Quick filters#All filter]]
    it("stops filtering when All is picked", async () => {
      const h = await setup({ files: { Home: "- [ ] imp [important::yes]\n- [ ] plain" }, settings: ALL });
      await h.click(pill(h, "Important"));
      expect(h.titles(h.board)).toEqual(["imp"]);
      await h.click(pill(h, "All"));
      expect(h.titles(h.board).sort()).toEqual(["imp", "plain"]);
      expect(pill(h, "All").classList).toContain("is-active");
    });

    // @tg: verifies:: [[openspec:list-boards#Quick filters#Favorites only in All]]
    it("does not offer Favorites in a single list", async () => {
      const h = await setup({ files: { Home: "- [ ] h" }, settings: ALL });
      expect(h.queryByText(".qx-filter-pill", "Favorites")).not.toBeNull();
      await h.click(h.railItem("Home"));
      expect(h.queryByText(".qx-filter-pill", "Today")).not.toBeNull();
      expect(h.queryByText(".qx-filter-pill", "Favorites")).toBeNull();
    });

    // @tg: verifies:: [[openspec:list-boards#Quick filters#Favorites with no pinned list]]
    it("shows an empty state asking to pin a list when none is pinned", async () => {
      const h = await setup({ files: { Work: "- [ ] w", Home: "- [ ] h" }, settings: ALL });
      await h.click(pill(h, "Favorites"));
      expect(h.$(".qx-list-section")).toBeNull();
      expect(text(h.board)).toContain("No pinned lists yet (right-click a list → Pin to favorites)");
    });

    // @tg: verifies:: [[openspec:list-boards#Quick filters#Filters apply to top-level tasks]]
    it("does not show a task only because a subtask matches", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] sub [important::yes]\n- [ ] imp [important::yes]" }, settings: ALL });
      await h.click(pill(h, "Important"));
      expect(h.queryRow("parent")).toBeNull();
      expect(h.titles(h.board)).toEqual(["imp"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Quick filters#Quick filter clears the tag filter]]
    it("clears the tag filter when a quick filter is picked", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work [urgent::yes]\n- [ ] b [urgent::yes]\n- [ ] c #work" }, settings: ALL });
      await h.click(h.byText(".qx-filter-tag", "work"));
      expect(h.titles(h.board)).toEqual(["a", "c"]);
      await h.click(pill(h, "Urgent"));
      expect(h.$(".qx-filter-tag.is-active")).toBeNull();
      expect(h.titles(h.board)).toEqual(["a", "b"]);
    });
  });

  describe("tag pills", () => {
    // @tg: verifies:: [[openspec:list-boards#Tag pills#Tag pill]]
    it("sets and clears the tag filter", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work\n- [ ] b" }, settings: ALL });
      await h.click(h.byText(".qx-filter-tag", "work"));
      expect(h.titles(h.board)).toEqual(["a"]);
      expect(h.byText(".qx-filter-tag", "work").classList).toContain("is-active");
      await h.click(h.byText(".qx-filter-tag", "work"));
      expect(h.titles(h.board)).toEqual(["a", "b"]);
      expect(h.byText(".qx-filter-tag", "work").classList).not.toContain("is-active");
    });

    // @tg: verifies:: [[openspec:list-boards#Tag pills#Top eight tags]]
    it("shows pills for the 8 tags with the most open tasks after the quick filters", async () => {
      const lines: string[] = [];
      for (let i = 1; i <= 10; i++) for (let n = 0; n < i; n++) lines.push(`- [ ] t${i}-${n} #tag${i}`);
      for (let n = 0; n < 20; n++) lines.push(`- [x] old${n} #closed ✅ 2026-12-01`);
      const h = await setup({ files: { Home: lines.join("\n") }, settings: ALL });
      expect(h.$$(".qx-filter-tag").map(text)).toEqual(["tag10", "tag9", "tag8", "tag7", "tag6", "tag5", "tag4", "tag3"]);
      const pills = h.$$(".qx-filter-pill, .qx-filter-tag");
      const firstTag = pills.findIndex((p) => p.classList.contains("qx-filter-tag"));
      expect(pills.slice(firstTag).every((p) => p.classList.contains("qx-filter-tag"))).toBe(true);
      expect(pills.slice(0, firstTag).map(text)).toContain("Recurring");
    });
  });

  describe("completed tasks in a group", () => {
    const SHOW_DONE = { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } };

    // @tg: verifies:: [[openspec:list-boards#Completed tasks in a group#Hidden by default]]
    it("shows no completed group and no task rows for a list with only completed tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [x] b ✅ 2026-12-01", Done: "- [x] c ✅ 2026-12-01" }, settings: ALL });
      expect(h.$(".qx-done-head")).toBeNull();
      expect(h.titles(h.$(".qx-list-section[data-list='Done'] .qx-list-sec-body")!)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:list-boards#Completed tasks in a group#Shown with Hide completed off]]
    it("lists open tasks followed by a collapsed Completed (3) group", async () => {
      const h = await setup({ files: { Home: "- [x] d1 ✅ 2026-12-01\n- [ ] a\n- [-] d2 ❌ 2026-12-02\n- [ ] b\n- [x] d3 ✅ 2026-12-03" }, settings: ALL });
      await h.click(h.$(".qx-header .qx-hide-done-btn")!);
      const body = h.$(".qx-list-section[data-list='Home'] .qx-list-sec-body")!;
      expect(h.titles(body)).toEqual(["a", "b"]);
      expect(text(h.$(".qx-done-head", body))).toBe("Completed (3)");
      expect(body.lastElementChild!.classList).toContain("qx-done-group");
    });

    // @tg: verifies:: [[openspec:list-boards#Completed tasks in a group#Order of the completed group]]
    it("lists the newest completion first and a task without a completion date last", async () => {
      const h = await setup({ files: { Home: "- [x] tenth ✅ 2026-12-10\n- [x] nodate\n- [x] fifteenth ✅ 2026-12-15" }, settings: SHOW_DONE });
      expect(text(h.$(".qx-done-head"))).toBe("Completed (3)");
      await h.click(h.$(".qx-done-head")!);
      expect(h.titles(h.$(".qx-done-group")!)).toEqual(["fifteenth", "tenth", "nodate"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Completed tasks in a group#Undated completed tasks by their date]]
    it("orders completed tasks without a completion date by their dates", async () => {
      const h = await setup({ files: { Home: "- [x] eighth 📅 2026-12-08\n- [x] twelfth 📅 2026-12-12" }, settings: SHOW_DONE });
      await h.click(h.$(".qx-done-head")!);
      expect(h.titles(h.$(".qx-done-group")!)).toEqual(["twelfth", "eighth"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Completed tasks in a group#Failed tasks in the group]]
    it("lists a failed task in the completed group, not among the open tasks", async () => {
      const h = await setup({ files: { Home: "- [-] Call back\n- [ ] Open one" }, settings: SHOW_DONE });
      const body = h.$(".qx-list-sec-body", section(h, "Home"))!;
      expect(h.titles(body)).toEqual(["Open one"]);
      expect(text(h.$(".qx-done-head", body))).toBe("Completed (1)");
      await h.click(h.$(".qx-done-head", body)!);
      expect(h.titles(h.$(".qx-done-group")!)).toEqual(["Call back"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Completed tasks in a group#Same grouping in Unscheduled and Recurring]]
    it("groups completed tasks the same way in Unscheduled and Recurring", async () => {
      const files = { Home: "- [x] old undated ✅ 2026-12-01\n- [ ] undated\n- [x] old daily 📅 2026-12-04 🔁 every day ✅ 2026-12-04\n- [ ] daily 📅 2026-12-05 🔁 every day" };
      const groupsOpenFirst = (h: Harness, container: HTMLElement) => {
        const kids = [...container.children];
        const group = kids.findIndex((k) => k.classList.contains("qx-done-group"));
        expect(group).toBe(kids.length - 1);
        expect(kids.slice(0, group).some((k) => k.classList.contains("qx-task"))).toBe(true);
        expect(text(h.$(".qx-done-head", container))).toBe("Completed (1)");
      };

      const u = await setup({ files, settings: { ...SHOW_DONE, defaultSection: "unscheduled" } });
      groupsOpenFirst(u, h$(u, ".qx-list-section .qx-list-sec-body"));

      const r = await setup({ files, settings: { ...SHOW_DONE, defaultSection: "recurring" } });
      const daily = r.$$(".qx-col").find((c) => text(c.querySelector(".qx-col-name")) === "Daily")!;
      groupsOpenFirst(r, h$(r, ".qx-col-body", daily));
    });

    // @tg: verifies:: [[openspec:list-boards#Completed tasks in a group#Empty list]]
    it("shows No tasks in the section of a list without tasks in batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Empty: "" }, settings: ALL });
      await h.click(h.button("Batch"));
      const body = h.$(".qx-list-sec-body", section(h, "Empty"))!;
      expect(h.titles(body)).toEqual([]);
      expect(text(h.$(".qx-empty", body))).toBe("No tasks");
    });
  });

  describe("expanding the completed group", () => {
    const SHOW_DONE = { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } };
    const many = (n: number) => Array.from({ length: n }, (_, i) => `- [x] done ${i + 1} ✅ 2026-11-${String((i % 28) + 1).padStart(2, "0")}`).join("\n");

    // @tg: verifies:: [[openspec:list-boards#Expanding the completed group#Load more]]
    it("shows all 45 completed tasks after Load more", async () => {
      const h = await setup({ files: { Home: many(45) }, settings: SHOW_DONE });
      await h.click(h.$(".qx-done-head")!);
      await h.click(h.$(".qx-load-more-btn")!);
      expect(h.$$(".qx-done-group .qx-task")).toHaveLength(45);
      expect(h.$(".qx-load-more-btn")).toBeNull();
    });

    // @tg: verifies:: [[openspec:list-boards#Expanding the completed group#Search expands the group]]
    it("expands the group with only matching completed tasks while searching", async () => {
      const h = await setup({ files: { Home: "- [ ] open one\n- [x] pay invoice ✅ 2026-12-01\n- [x] other ✅ 2026-12-01" }, settings: ALL });
      await search(h, "invoice");
      const group = h.$(".qx-done-group")!;
      expect(text(h.$(".qx-done-head", group))).toBe("Completed (1)");
      expect(h.titles(group)).toEqual(["pay invoice"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Expanding the completed group#Open tasks match too]]
    it("keeps the group as it was while an open task of the same list matches", async () => {
      const files = { Home: "- [ ] invoice open\n- [x] pay invoice ✅ 2026-12-01", Work: "- [ ] report\n- [x] old invoice ✅ 2026-12-01" };
      const h = await setup({ files, settings: SHOW_DONE });
      const group = (l: string) => h.$(`.qx-list-section[data-list='${l}'] .qx-done-group`)!;
      await search(h, "invoice");
      expect(text(h.$(".qx-done-head", group("Home")))).toBe("Completed (1)");
      expect(h.titles(group("Home"))).toEqual([]);
      // Each list decides for itself
      expect(h.titles(group("Work"))).toEqual(["old invoice"]);
      await search(h, "");
      await h.click(h.$(".qx-done-head", group("Home"))!);
      await search(h, "invoice");
      expect(h.titles(group("Home"))).toEqual(["pay invoice"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Expanding the completed group#Click the heading during a search]]
    it("collapses and expands the group during a search without changing its state after it", async () => {
      const h = await setup({ files: { Home: "- [ ] open one\n- [x] pay invoice ✅ 2026-12-01" }, settings: SHOW_DONE });
      const shown = () => h.titles(h.$(".qx-done-group")!);
      const click = () => h.click(h.$(".qx-done-head")!);
      await search(h, "invoice");
      await click();
      expect(shown()).toEqual([]);
      await click();
      expect(shown()).toEqual(["pay invoice"]);
      await click();
      await search(h, "invoic");
      expect(shown()).toEqual(["pay invoice"]);
      await search(h, "");
      expect(shown()).toEqual([]);
    });

    // @tg: verifies:: [[openspec:list-boards#Expanding the completed group#Collapsed by default]]
    it("is collapsed by default and expands and collapses on heading clicks", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [x] b ✅ 2026-12-01\n- [x] c ✅ 2026-12-02" }, settings: SHOW_DONE });
      expect(h.$$(".qx-done-group .qx-task")).toHaveLength(0);
      await h.click(h.$(".qx-done-head")!);
      expect(h.titles(h.$(".qx-done-group")!)).toEqual(["c", "b"]);
      await h.click(h.$(".qx-done-head")!);
      expect(h.$$(".qx-done-group .qx-task")).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:list-boards#Expanding the completed group#First twenty tasks]]
    it("shows 20 completed tasks and Load more (25 left) when expanded", async () => {
      const h = await setup({ files: { Home: many(45) }, settings: SHOW_DONE });
      await h.click(h.$(".qx-done-head")!);
      expect(h.$$(".qx-done-group .qx-task")).toHaveLength(20);
      expect(text(h.$(".qx-load-more-btn"))).toBe("Load more (25 left)");
      expect(h.$(".qx-done-group")!.lastElementChild!.classList).toContain("qx-load-more-btn");
    });

    // @tg: verifies:: [[openspec:list-boards#Expanding the completed group#State kept until reopening]]
    it("keeps each group's state and page size when switching sections, until the view is reopened", async () => {
      const h = await setup({ files: { Home: "- [x] h ✅ 2026-12-01", Work: many(60) }, settings: SHOW_DONE });
      const group = (l: string) => h.$(`.qx-list-section[data-list='${l}'] .qx-done-group`)!;
      await h.click(h.$(".qx-done-head", group("Work"))!);
      await h.click(h.$(".qx-load-more-btn", group("Work"))!);
      expect(h.$$(".qx-task", group("Work"))).toHaveLength(50);
      expect(h.$$(".qx-task", group("Home"))).toHaveLength(0);

      await h.click(h.railItem("Matrix"));
      expect(h.$(".qx-list-section")).toBeNull();
      await h.click(h.railItem("All"));
      expect(h.$$(".qx-task", group("Work"))).toHaveLength(50);
      expect(text(h.$(".qx-load-more-btn", group("Work")))).toBe("Load more (10 left)");
      expect(h.$$(".qx-task", group("Home"))).toHaveLength(0);

      await h.closeView();
      await h.openView();
      expect(h.$$(".qx-task", group("Work"))).toHaveLength(0);
    });
  });

  describe("drag and drop", () => {
    // @tg: verifies:: [[openspec:list-boards#Drag and drop in list boards#Drop at the end]]
    it("makes a task dropped on the end zone the last task and switches to Manual", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w" }, settings: ALL });
      await h.drag(h.row("w"), h.$(".qx-list-section[data-list='Home'] .qx-task-drop-end")!);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] w"]);
      expect(h.saved.sortMode).toBe("manual");
    });

    // @tg: verifies:: [[openspec:list-boards#Drag and drop in list boards#Drop on a task row]]
    it("places a task dropped on a row before that row", async () => {
      const h = await setup({ files: { Home: "- [ ] A\n- [ ] B\n- [ ] C" }, settings: ALL });
      expect(h.row("C").draggable).toBe(true);
      await h.drag(h.row("C"), h.row("B"));
      expect(h.lines("Home")).toEqual(["- [ ] A", "- [ ] C", "- [ ] B"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Drag and drop in list boards#No dragging on touch devices]]
    it("makes task rows not draggable on a device with a coarse pointer only", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL, coarse: true });
      expect(h.$$(".qx-task").length).toBeGreaterThan(0);
      for (const row of h.$$(".qx-task")) expect(row.draggable).toBe(false);
    });
  });

  describe("groups", () => {
    const RULES = [
      { enabled: true, header: "Header 1", match: "#one" },
      { enabled: true, header: "Header 2", match: "#two" },
    ];
    const JOB = [{ name: "Job", tags: [{ tag: "Work", includeSubtags: true }], color: "blue", icon: "briefcase" }];
    const FOUR = "- [ ] Task 1 #one\n- [ ] Task 2 #one\n- [ ] Task 3 #one\n- [ ] Task 4 #two";
    /** Group headers (`# Header`) and titles of the top-level task rows of a list section, in document order */
    const layout = (h: Harness, list: string) =>
      h
        .$$(":scope > .qx-task-group-head, :scope > .qx-task", h$(h, ".qx-list-sec-body", section(h, list)))
        .map((el) => (el.classList.contains("qx-task-group-head") ? `# ${text(el)}` : text(el.querySelector(":scope > .qx-task-line .qx-title-text"))));

    // @tg: verifies:: [[openspec:list-boards#Group headers in a task group#Headers between runs of tasks]]
    it("shows a header before every run of tasks of the same group", async () => {
      const h = await setup({ files: { Home: FOUR }, settings: { ...ALL, groupTasks: "rules", groupingRules: RULES } });
      expect(layout(h, "Home")).toEqual(["# Header 1", "Task 1", "Task 2", "Task 3", "# Header 2", "Task 4"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Group headers in a task group#Moving a task does not regroup]]
    it("keeps the order of the tasks when a task is dragged into another group", async () => {
      const h = await setup({ files: { Home: FOUR }, settings: { ...ALL, sortMode: "manual", groupTasks: "rules", groupingRules: RULES } });
      await h.drag(h.row("Task 4"), h.row("Task 2"));
      expect(h.lines("Home")).toEqual(["- [ ] Task 1 #one", "- [ ] Task 4 #two", "- [ ] Task 2 #one", "- [ ] Task 3 #one"]);
      expect(layout(h, "Home")).toEqual(["# Header 1", "Task 1", "# Header 2", "Task 4", "# Header 1", "Task 2", "Task 3"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Group headers in a task group#Ungrouped tasks]]
    it("shows Other for ungrouped tasks after a group, but no header before the first group", async () => {
      const rules = [{ enabled: true, header: "Work", match: "#Work" }];
      const h = await setup({
        files: { A: "- [ ] a #Work\n- [ ] b #Work\n- [ ] c", B: "- [ ] c2\n- [ ] a2 #Work\n- [ ] b2 #Work" },
        settings: { ...ALL, sortMode: "manual", groupTasks: "rules", groupingRules: rules },
      });
      expect(layout(h, "A")).toEqual(["# Work", "a", "b", "# Other", "c"]);
      expect(layout(h, "B")).toEqual(["c2", "# Work", "a2", "b2"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Group headers in a task group#No headers without grouping]]
    it("shows no headers without grouping", async () => {
      const h = await setup({ files: { Home: FOUR }, settings: { ...ALL, groupingRules: RULES } });
      expect(h.$(".qx-task-group-head")).toBeNull();
      expect(layout(h, "Home")).toEqual(["Task 1", "Task 2", "Task 3", "Task 4"]);
    });

    it("groups the shown completed tasks too", async () => {
      const h = await setup({
        files: { Home: "- [x] d1 #one ✅ 2026-12-03\n- [x] d2 #two ✅ 2026-12-02" },
        settings: { ...ALL, groupTasks: "rules", groupingRules: RULES, hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h$(h, ".qx-done-head", section(h, "Home")));
      expect(h.$$(".qx-done-group > .qx-task-group-head", section(h, "Home")).map(text)).toEqual(["Header 1", "Header 2"]);
    });

    it("shows group headers in the kanban layout and in a single list", async () => {
      const h = await setup({ files: { Home: FOUR }, settings: { ...ALL, boardLayout: "kanban", groupTasks: "rules", groupingRules: RULES } });
      expect(h.$$(".qx-col[data-list='Home'] .qx-task-group-head").map(text)).toEqual(["Header 1", "Header 2"]);
      await h.click(h.railItem("Home"));
      expect(h.$$(".qx-task-group-head").map(text)).toEqual(["Header 1", "Header 2"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Groups button#Cycle through the groupings]]
    it("cycles through the groupings from the header and keeps the chosen one after a restart", async () => {
      const h = await setup({
        files: { Home: "- [ ] w #Work" },
        settings: { ...ALL, contexts: JOB, groupingRules: [{ enabled: true, header: "Work", match: "#Work" }] },
      });
      const btn = () => h.button("Groups");
      const heads = () => h.$$(".qx-task-group-head").map(text);
      expect(btn().classList.contains("is-active-btn")).toBe(false);
      await h.click(btn());
      expect(h.saved.groupTasks).toBe("context");
      expect(heads()).toEqual(["Job"]);
      expect(btn().classList.contains("is-active-btn")).toBe(true);
      expect(btn().getAttribute("aria-label")).toBe("Groups: Group by context. Click for the next mode, hold to choose one");
      await h.click(btn());
      expect(h.saved.groupTasks).toBe("list");
      await h.click(btn());
      expect(h.saved.groupTasks).toBe("rules");
      expect(heads()).toEqual(["Work"]);
      await h.restart();
      expect(heads()).toEqual(["Work"]);
      await h.click(btn());
      expect(heads()).toEqual([]);
      expect(h.saved.groupTasks).toBe("none");
      expect(btn().classList.contains("is-active-btn")).toBe(false);
    });

    // @tg: verifies:: [[openspec:list-boards#Groups button#Notice after a click]]
    it("names the new grouping in a notice that replaces the one before", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { ...ALL, groupTasks: "list" } });
      await h.click(h.button("Groups"));
      await h.click(h.button("Groups"));
      expect(h.notices).toEqual(["Switched to 'Group by grouping rules'", "Switched to 'No grouping'"]);
      expect(Notice.instances.map((n) => n.hidden)).toEqual([true, false]);
    });

    // @tg: verifies:: [[openspec:list-boards#Groups button#No notice from the menu]]
    it("shows no notice for a grouping chosen in the menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await h.contextmenu(h.button("Groups"));
      await h.chooseMenu("Group by list");
      expect(h.saved.groupTasks).toBe("list");
      expect(h.notices).toEqual([]);
    });

    // @tg: verifies:: [[openspec:list-boards#Groups button#Choice of an earlier version]]
    it("reads the on/off choice of earlier versions as grouping rules or no grouping", async () => {
      const on = await setup({ files: { Home: FOUR }, settings: { ...ALL, groupTasks: true as never, groupingRules: RULES } });
      expect(on.settings.groupTasks).toBe("rules");
      expect(on.$$(".qx-task-group-head").map(text)).toEqual(["Header 1", "Header 2"]);
      const off = await setup({ files: { Home: FOUR }, settings: { ...ALL, groupTasks: false as never, groupingRules: RULES } });
      expect(off.settings.groupTasks).toBe("none");
    });

    // @tg: verifies:: [[openspec:list-boards#Grouping by context or list#By context]]
    it("groups by the first context a task is in, with Unassigned after a context", async () => {
      const contexts = [...JOB, { name: "Private", tags: [{ tag: "home", includeSubtags: true }], color: "green", icon: "home" }];
      const h = await setup({
        files: { Home: "- [ ] a #home #Work\n- [ ] b\n- [ ] c #home\n- [ ] d\n\t- [ ] s #Work" },
        settings: { ...ALL, sortMode: "manual", groupTasks: "context", contexts },
      });
      expect(layout(h, "Home")).toEqual(["# Job", "a", "# Unassigned", "b", "# Private", "c", "# Job", "d"]);
    });

    it("shows no headers by context without contexts", async () => {
      const h = await setup({ files: { Home: FOUR }, settings: { ...ALL, groupTasks: "context" } });
      expect(h.$(".qx-task-group-head")).toBeNull();
    });

    // @tg: verifies:: [[openspec:list-boards#Grouping by context or list#By list]]
    it("groups by list in cards with tasks of several lists", async () => {
      const files = { A: "- [ ] a1 🔁 every day 📅 2026-12-05\n- [ ] a2 🔁 every day 📅 2026-12-05", B: "- [ ] b1 🔁 every day 📅 2026-12-05" };
      const h = await setup({ files, now: "2026-12-05T10:00", settings: { defaultSection: "day", sortMode: "manual", groupTasks: "list" } });
      expect(h.$$(".qx-task-group-head").map(text)).toEqual(["A", "B"]);
      await h.click(h.railItem("Recurring"));
      expect(h.$$(".qx-task-group-head").map(text)).toEqual(["A", "B"]);
    });

    // @tg: verifies:: [[openspec:list-boards#Grouping by context or list#Cards of one list]]
    it("repeats no list name in the cards of a single list", async () => {
      const h = await setup({ files: { A: "- [ ] a", B: "- [ ] b" }, settings: { ...ALL, groupTasks: "list" } });
      expect(h.$(".qx-task-group-head")).toBeNull();
      await h.click(h.button("By list"));
      expect(h.$$(".qx-task-group-head").map(text)).toEqual(["A", "B"]);
      await h.click(h.railItem("A"));
      expect(h.$(".qx-task-group-head")).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Groups from the menu]]
    it("offers the groupings in the mobile menu", async () => {
      const h = await setup({ files: { Home: "- [ ] w #Work" }, settings: { ...ALL, groupingRules: [{ enabled: true, header: "Work", match: "#Work" }] } });
      await h.click(h$(h, ".qx-mobile-more-btn", h.header));
      await h.chooseMenu("Group by grouping rules");
      expect(h.$$(".qx-task-group-head").map(text)).toEqual(["Work"]);
      await h.click(h$(h, ".qx-mobile-more-btn", h.header));
      expect(h.menu.items.find((i) => i.title === "Group by grouping rules")?.checked).toBe(true);
      await h.chooseMenu("No grouping");
      expect(h.$(".qx-task-group-head")).toBeNull();
    });

    it("shows the Groups button with the group icon", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      expect(h.button("Groups").querySelector(".qx-btn-ic")?.getAttribute("data-icon")).toBe("group");
    });

    // @tg: verifies:: [[openspec:list-boards#Groups button#In the planning boards]]
    it("has a Groups button in My day, My week and My month", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "day" } });
      for (const board of ["My day", "My week", "My month"]) {
        await h.click(h.railItem(board));
        expect(h.queryByText(".qx-header button", "Groups")).not.toBeNull();
      }
    });

    it("offers the groupings in the mobile menu of My month", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "day" } });
      await h.click(h.railItem("My month"));
      await h.click(h$(h, ".qx-mobile-more-btn", h.header));
      await h.chooseMenu("Group by list");
      expect(h.saved.groupTasks).toBe("list");
    });

    // @tg: verifies:: [[openspec:list-boards#Groups button#Not in the schedule]]
    it("has no Groups button in Schedule", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "day" } });
      await h.click(h.railItem("Schedule"));
      expect(h.queryByText(".qx-header button", "Groups")).toBeNull();
    });
  });
});
