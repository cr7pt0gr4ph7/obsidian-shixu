// @vitest-environment jsdom
// UI tests for openspec/specs/main-view/spec.md
import { describe, expect, it, vi } from "vitest";
import { setup, settle, text } from "./harness";

describe("main-view", () => {
  describe("opening the view", () => {
    // @tg: verifies:: [[openspec:main-view#Opening the view#Open a section by command]]
    it("brings the existing tab to the front, activates it and shows the requested section", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      const leaf = h.leaf!;
      expect(h.$(".sx-title")?.textContent).toBe("My day");
      // Another tab (e.g. a note) becomes active: the Shixu view is now a background tab
      const other = h.app.workspace.getLeaf("tab");
      h.app.workspace.setActiveLeaf(other);

      await h.runCommand("Open Eisenhower matrix");

      expect(h.app.workspace.getLeavesOfType("shixu-view")).toEqual([leaf]);
      expect(h.app.workspace.revealed.at(-1)).toBe(leaf);
      expect(h.app.workspace.activeLeaf).toBe(leaf);
      expect(document.activeElement).toBe(h.root);
      expect(h.$(".sx-quad-grid")).not.toBeNull();
      expect(h.$(".sx-title")?.textContent).toBe("Matrix");
    });

    // @tg: verifies:: [[openspec:main-view#Opening the view]]
    it("offers a ribbon icon and one command per section, and opens a new tab only when none exists", async () => {
      const h = await setup({ open: false });
      expect(h.app.__ribbon.map((r) => r.title)).toEqual(["Open task panel"]);
      expect(h.app.__commands.map((c) => c.name)).toEqual(
        expect.arrayContaining([
          "Open task panel",
          "Open My day",
          "Open All tasks",
          "Open Eisenhower matrix",
          "Open My week",
          "Open My month",
          "Open schedule timeline",
          "Open statistics & review",
        ])
      );
      expect(h.leaf).toBeNull();
      await h.app.__ribbon[0].cb(new MouseEvent("click"));
      await settle();
      expect(h.leaf).not.toBeNull();
      await h.runCommand("Open My week");
      await h.runCommand("Open statistics & review");
      expect(h.app.workspace.getLeavesOfType("shixu-view")).toHaveLength(1);
      expect(h.$(".sx-stats")).not.toBeNull();
    });
  });

  describe("sections", () => {
    // @tg: verifies:: [[openspec:main-view#Sections#Default view]]
    it("shows the section chosen as default view when the view opens", async () => {
      const h = await setup({ settings: { defaultSection: "quadrant" } });
      expect(h.$(".sx-quad-grid")).not.toBeNull();
      expect(h.railItem("Matrix").classList).toContain("is-active");
    });

    // @tg: verifies:: [[openspec:main-view#Sections]]
    it("lists the sections grouped in the sidebar, plus one entry per list, and opens on My day by default", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" }, settings: { defaultSection: undefined } });
      expect(h.$$(".sx-rail > .sx-rail-group:not(.sx-rail-group-row)").map((g) => g.textContent)).toEqual(["Tasks", "Notes", "Planning", "Insights"]);
      expect(h.railLabels(".sx-rail-item").slice(0, 10)).toEqual([
        "All",
        "Matrix",
        "Schedule",
        "Unscheduled",
        "Recurring",
        "Memos",
        "My day",
        "My week",
        "My month",
        "Statistics",
      ]);
      expect(h.railLabels(".sx-rail-lists .sx-rail-item")).toEqual(["Home", "Work"]);
      expect(h.$(".sx-title")?.textContent).toBe("My day");
    });
  });

  describe("header", () => {
    // @tg: verifies:: [[openspec:main-view#Header#Header of My day]]
    it("shows navigation, day span, report, sort, batch, search, Hide completed and + in My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      const nav = h.$$(".sx-header .sx-nav > button, .sx-header .sx-nav .sx-seg-btn").map((b) => text(b));
      expect(nav).toEqual(["‹", "Today", "›", "Today only", "3 days", "7 days", "Report", "Priority first", "Batch"]);
      expect(h.$(".sx-header .sx-search")).not.toBeNull();
      expect(text(h.$(".sx-header .sx-toggle"))).toBe("Hide completed");
      expect(h.$(".sx-header .sx-header-add")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Header#Undo button]]
    it("shows Undo with the step's label as tooltip after completing a task", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      expect(h.$(".sx-undo-btn")).toBeNull();
      await h.click(h.$(".sx-circle", h.row("a"))!);
      const undo = h.$(".sx-undo-btn")!;
      expect(text(undo)).toBe("Undo");
      expect(undo.title).toBe('complete "a"');
    });

    // @tg: verifies:: [[openspec:main-view#Header]]
    it("adapts the header to the section", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      const navTexts = () => h.$$(".sx-header .sx-nav > button").map((b) => text(b));

      await h.click(h.railItem("All"));
      expect(navTexts()).toEqual(["Board", "Priority first", "Batch"]);

      await h.click(h.railItem("My month"));
      expect(h.$(".sx-title")?.textContent).toBe("Dec 2026");
      expect(navTexts()).toEqual(["‹", "This month", "›", "Report", "Priority first"]);

      await h.click(h.railItem("Schedule"));
      expect(navTexts()).toEqual(["‹", "Today", "›"]);

      await h.click(h.railItem("Home"));
      expect(h.$(".sx-title")?.textContent).toBe("Home");
      expect(h.$(".sx-title-wrap .sx-list-ic")?.dataset.icon).toBe("home");
      await h.click(h.$(".sx-title-wrap .sx-list-ic")!);
      expect(h.modal.titleEl.textContent).toBe("List appearance");
    });
  });

  describe("header search and toggles", () => {
    // @tg: verifies:: [[openspec:main-view#Header search and toggles#Statistics header]]
    it("shows only the title in Statistics", async () => {
      const h = await setup({ settings: { defaultSection: "stats" } });
      expect(text(h.$(".sx-title"))).toBe("Statistics");
      expect(h.$$(".sx-header .sx-nav > *")).toHaveLength(0);
      expect(h.$$(".sx-header .sx-header-right > *")).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:main-view#Header search and toggles]]
    it("shows search, Hide completed and + on task boards, Completed only in My month, and only a search box in Memos", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      await h.click(h.railItem("All"));
      expect(h.$(".sx-header-right .sx-search")).not.toBeNull();
      expect(text(h.$(".sx-header-right .sx-toggle"))).toBe("Hide completed");
      await h.click(h.$(".sx-header-add")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      h.modal.close();

      await h.click(h.railItem("My month"));
      expect(text(h.$(".sx-header-right .sx-toggle"))).toBe("Completed only");

      await h.click(h.railItem("Memos"));
      expect(h.$$(".sx-header-right .sx-search")).toHaveLength(1);
      expect(h.$(".sx-header-right .sx-toggle")).toBeNull();
      expect(h.$(".sx-header-right .sx-header-add")).toBeNull();
    });
  });

  describe("sort mode", () => {
    // @tg: verifies:: [[openspec:main-view#Sort mode#Cycle the sort mode]]
    it("cycles Priority first → Date first → Manual and keeps the mode after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      const sortBtn = () => h.$(".sx-sort")!;
      expect(text(sortBtn())).toBe("Priority first");
      await h.click(sortBtn());
      expect(text(sortBtn())).toBe("Date first");
      await h.click(sortBtn());
      expect(text(sortBtn())).toBe("Manual");
      expect(h.saved.sortMode).toBe("manual");

      await h.restart();
      expect(text(sortBtn())).toBe("Manual");
    });

    // @tg: verifies:: [[openspec:main-view#Sort mode]]
    it("orders tasks by priority, by date or in file order, shared by all boards", async () => {
      const h = await setup({
        files: {
          Home: [
            "- [ ] plain 📅 2026-12-06",
            "- [ ] urgent 📅 2026-12-09 [urgent::yes]",
            "- [x] done 📅 2026-12-01 ✅ 2026-12-01",
            "- [ ] both 📅 2026-12-08 [important::yes] [urgent::yes]",
            "- [ ] undated",
            "- [ ] important late ⏰ 18:00 📅 2026-12-07 [important::yes]",
            "- [ ] important early ⏰ 08:00 📅 2026-12-07 [important::yes]",
          ].join("\n"),
        },
        settings: { hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.railItem("Home"));
      const open = () => h.titles().filter((t) => t !== "done");
      expect(open()).toEqual(["both", "important early", "important late", "urgent", "plain", "undated"]);

      await h.click(h.$(".sx-sort")!);
      expect(open()).toEqual(["plain", "important early", "important late", "both", "urgent", "undated"]);

      await h.click(h.$(".sx-sort")!);
      expect(open()).toEqual(["plain", "urgent", "both", "undated", "important late", "important early"]);

      // shared by all boards
      await h.click(h.railItem("All"));
      expect(text(h.$(".sx-sort"))).toBe("Manual");
    });
  });

  describe("hide completed tasks", () => {
    // @tg: verifies:: [[openspec:main-view#Hide completed tasks#Separate per group]]
    it("remembers Hide completed separately for task boards and planning boards", async () => {
      const h = await setup({ files: { Home: "- [ ] open 📅 2026-12-05\n- [x] closed 📅 2026-12-05 ✅ 2026-12-05" } });
      await h.click(h.railItem("All"));
      expect(h.titles()).toEqual(["open"]);
      await h.change(h.$(".sx-header .sx-toggle input") as HTMLInputElement, false);
      expect(h.saved.hideDoneByView).toMatchObject({ tasks: false, plan: true });
      await h.click(h.$(".sx-done-head")!);
      expect(h.titles()).toEqual(["open", "closed"]);

      await h.click(h.railItem("My day"));
      expect((h.$(".sx-header .sx-toggle input") as HTMLInputElement).checked).toBe(true);
      expect(h.titles(h.$(".sx-day-card-body")!)).toEqual(["open"]);
    });

    // @tg: verifies:: [[openspec:main-view#Hide completed tasks#Search shows completed tasks]]
    it("shows completed and failed tasks while searching, but not for a tag filter", async () => {
      const h = await setup({
        files: {
          Home: [
            "- [ ] Send invoice #billing",
            "- [x] Paid invoice #billing ✅ 2026-12-04",
            "- [-] Lost invoice ❌ 2026-12-03",
            "- [x] Old bill #billing ✅ 2026-12-01",
            "- [ ] Other",
          ].join("\n"),
        },
      });
      await h.click(h.railItem("All"));
      expect(h.titles()).toEqual(["Send invoice", "Other"]);

      await h.type(h.$(".sx-search") as HTMLInputElement, "invoice");
      expect(h.titles().sort()).toEqual(["Lost invoice", "Paid invoice", "Send invoice"]);

      await h.click(h.$(".sx-search-clear")!);
      await h.click(h.byText(".sx-filter-pill", "#billing"));
      expect(h.titles()).toEqual(["Send invoice"]);
    });

    // @tg: verifies:: [[openspec:main-view#Hide completed tasks]]
    it("hides completed and failed tasks by default on task and planning boards", async () => {
      const h = await setup({
        files: { Home: "- [ ] open 📅 2026-12-05\n- [x] done 📅 2026-12-05 ✅ 2026-12-05\n- [-] failed 📅 2026-12-05 ❌ 2026-12-05" },
        settings: { hideDoneByView: undefined },
      });
      for (const section of ["All", "Matrix", "Schedule", "Unscheduled", "My day", "My week"]) {
        await h.click(h.railItem(section));
        expect(h.titles(), section).not.toContain("done");
        expect(h.titles(), section).not.toContain("failed");
      }
    });
  });

  describe("completed only in My month", () => {
    // @tg: verifies:: [[openspec:main-view#Completed only in My month#Not remembered]]
    it("turns Completed only off again when the view is reopened", async () => {
      const h = await setup({ files: { Home: "- [x] done 📅 2026-12-03 ✅ 2026-12-03" }, settings: { defaultSection: "month" } });
      await h.change(h.$(".sx-header .sx-toggle input") as HTMLInputElement, true);
      expect((h.$(".sx-header .sx-toggle input") as HTMLInputElement).checked).toBe(true);
      await h.closeView();
      await h.openView();
      expect((h.$(".sx-header .sx-toggle input") as HTMLInputElement).checked).toBe(false);
      expect(JSON.stringify(h.saved)).not.toMatch(/monthOnlyDone/);
    });

    // @tg: verifies:: [[openspec:main-view#Completed only in My month]]
    it("limits the day stream to completed tasks, leaving out failed ones", async () => {
      const h = await setup({
        files: { Home: "- [x] done 📅 2026-12-05 ✅ 2026-12-05\n- [-] failed 📅 2026-12-05 ❌ 2026-12-05\n- [ ] open 📅 2026-12-05" },
        settings: { defaultSection: "month" },
      });
      const stream = () => h.$(".sx-month-stream")!;
      expect(h.titles(stream()).sort()).toEqual(["done", "failed", "open"]);
      await h.change(h.$(".sx-header .sx-toggle input") as HTMLInputElement, true);
      expect(h.titles(stream())).toEqual(["done"]);
    });
  });

  describe("search", () => {
    // @tg: verifies:: [[openspec:main-view#Search#Search finds a completed task]]
    it("lists open and completed tasks matching the search, with the completed group expanded", async () => {
      const h = await setup({
        files: { Home: "- [ ] Send invoice\n- [x] Paid invoice ✅ 2026-12-04\n- [ ] Unrelated" },
      });
      await h.click(h.railItem("All"));
      await h.type(h.$(".sx-search") as HTMLInputElement, "invoice");
      expect(h.titles()).toEqual(["Send invoice", "Paid invoice"]);
      const head = h.$(".sx-done-head")!;
      expect(text(head)).toBe("Completed (1)");
      expect(h.$(".sx-done-chev", head)?.dataset.icon).toBe("chevron-down");
    });

    // @tg: verifies:: [[openspec:main-view#Search]]
    it("matches title, note, tags, list name and subtasks case-insensitively; × clears and / focuses the search", async () => {
      const h = await setup({
        files: {
          Home: "- [ ] by title INVOICE\n- [ ] by note\n  > about the Invoice\n- [ ] by tag #invoices\n- [ ] by subtask\n  - [ ] check invoice\n- [ ] no match",
          Invoices: "- [ ] in matching list",
        },
      });
      await h.click(h.railItem("All"));
      const search = h.$(".sx-search") as HTMLInputElement;
      await h.type(search, "invoice");
      expect(h.titles().filter((t) => t !== "check invoice")).toEqual(["by title INVOICE", "by note", "by tag", "by subtask", "in matching list"]);

      await h.click(h.$(".sx-search-clear")!);
      expect(h.titles()).toContain("no match");

      // "/" focuses the search box
      h.root.focus();
      await h.press("/");
      expect(document.activeElement).toBe(h.$(".sx-search"));

      // a removable pill shows the query on boards without their own filter bar
      await h.type(h.$(".sx-search") as HTMLInputElement, "title");
      await h.click(h.railItem("My week"));
      const pill = h.byText(".sx-filterbar .sx-filter-pill", '"title" ×');
      await h.click(pill);
      expect(h.ctx.query).toBe("");
      expect(h.$(".sx-filterbar")).toBeNull();
    });
  });

  describe("tag filter", () => {
    // @tg: verifies:: [[openspec:main-view#Tag filter#Filter by tag across lists]]
    it("filters all boards to tasks tagged directly or through a subtask", async () => {
      const h = await setup({
        files: {
          Home: "- [ ] direct #project 📅 2026-12-05\n- [ ] other 📅 2026-12-05",
          Work: "- [ ] parent 📅 2026-12-05\n  - [ ] child #project",
        },
      });
      await h.click(h.railItem("project"));
      expect(h.titles().filter((t) => t !== "child")).toEqual(["direct", "parent"]);
      await h.click(h.railItem("All"));
      expect(h.titles()).toEqual(["direct", "parent"]);
      await h.click(h.railItem("Matrix"));
      expect(h.titles().sort()).toEqual(["direct", "parent"]);
    });

    // @tg: verifies:: [[openspec:main-view#Tag filter]]
    it("toggles from chips and pills, switches Memos/Statistics to All, and shows a pill and a clear button", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, settings: { defaultSection: "stats" } });
      await h.click(h.railItem("x"));
      expect(h.$(".sx-title")?.textContent).toBe("All");
      expect(h.titles()).toEqual(["a"]);
      // clicking the same tag again clears it
      await h.click(h.railItem("x"));
      expect(h.titles()).toEqual(["a", "b"]);

      await h.click(h.railItem("My day"));
      await h.click(h.$(".sx-task-tag", h.row("a"))!);
      expect(h.titles()).toEqual(["a"]);
      expect(h.byText(".sx-filterbar .sx-filter-pill", "#x ×")).toBeTruthy();
      expect(h.$(".sx-rail-tag-clear")).not.toBeNull();
      await h.click(h.$(".sx-rail-tag-clear")!);
      expect(h.titles().sort()).toEqual(["a", "b"]);

      await h.click(h.railItem("x"));
      await h.click(h.railItem("Memos"));
      await h.click(h.railItem("x")); // clear
      await h.click(h.railItem("x")); // set again while in Memos
      expect(h.$(".sx-title")?.textContent).toBe("All");
    });
  });

  describe("keyboard shortcuts", () => {
    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Select the next task]]
    it("opens the first visible task in the drawer on ↓ with nothing selected", async () => {
      const h = await setup({ files: { Home: "- [ ] first 📅 2026-12-05\n- [ ] second 📅 2026-12-05" } });
      h.root.focus();
      await h.press("ArrowDown");
      expect((h.$(".sx-detail .sx-detail-title") as HTMLTextAreaElement).value).toBe("first");
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts]]
    it("handles N, ↑/↓ with wrap-around, Space and Ctrl+Z, but not while typing in a field or composing", async () => {
      const h = await setup({ files: { Home: "- [ ] first 📅 2026-12-05\n- [ ] second 📅 2026-12-05" } });
      const titleInDrawer = () => (h.$(".sx-detail .sx-detail-title") as HTMLTextAreaElement | null)?.value;
      h.root.focus();
      await h.press("ArrowUp");
      expect(titleInDrawer()).toBe("second");
      await h.press("ArrowDown", {}, h.root);
      expect(titleInDrawer()).toBe("first");

      await h.press(" ", {}, h.root);
      expect(h.lines("Home")[0]).toBe("- [x] first 📅 2026-12-05 ✅ 2026-12-05");
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Home")[0]).toBe("- [ ] first 📅 2026-12-05");
      expect(h.notices.at(-1)).toBe('Undone: complete "first"');

      // Keys typed in a text field are ignored
      const search = h.$(".sx-search") as HTMLInputElement;
      search.focus();
      await h.press("n", {}, search);
      expect(h.modals).toHaveLength(0);

      await h.press("n", {}, h.root);
      expect(h.modal.titleEl.textContent).toBe("New task");
    });

    // Fails on the current implementation: onGlobalKey never checks isImeEvent, so Escape pressed to
    // cancel a composition in the search box leaves the search box instead.
    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts]]
    it("ignores keys typed with an input method editor", async () => {
      const h = await setup({ files: { Home: "- [ ] first 📅 2026-12-05" } });
      const search = h.$(".sx-search") as HTMLInputElement;
      search.focus();
      await h.type(search, "ni");
      search.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", isComposing: true, bubbles: true, cancelable: true }));
      await settle();
      expect(document.activeElement).toBe(search);
    });

  });

  describe("escape key", () => {
    // @tg: verifies:: [[openspec:main-view#Escape key#Escape closes the drawer]]
    it("saves pending edits, closes the drawer and keeps the Shixu tab active", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.row("a").querySelector(".sx-task-line")!);
      const note = h.$(".sx-detail .sx-detail-note") as HTMLTextAreaElement;
      note.focus();
      note.value = "remember this";
      note.dispatchEvent(new Event("input", { bubbles: true }));
      // Nothing has focus any more (like clicking on an empty area); the key goes to the body
      (document.activeElement as HTMLElement).blur();
      await settle();
      const ev = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
      document.body.dispatchEvent(ev);
      await settle();

      expect(ev.defaultPrevented).toBe(true);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "  > remember this"]);
      expect(h.app.workspace.activeLeaf).toBe(h.leaf);
    });

    // @tg: verifies:: [[openspec:main-view#Escape key#Escape in a field]]
    it("only blurs a focused text field", async () => {
      const h = await setup({ files: { Home: "- [ ] invoice 📅 2026-12-05" } });
      await h.click(h.row("invoice").querySelector(".sx-task-line")!);
      const search = h.$(".sx-search") as HTMLInputElement;
      await h.type(search, "inv");
      expect(document.activeElement).toBe(search);
      await h.press("Escape", {}, search);
      expect(document.activeElement).not.toBe(search);
      expect(h.ctx.query).toBe("inv");
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Escape key]]
    it("leaves the zoomed quadrant, then batch mode, then clears search and tag filter, in that order", async () => {
      const h = await setup({ files: { Home: "- [ ] a #t 📅 2026-12-05" }, settings: { defaultSection: "quadrant" } });
      h.ctx.query = "a";
      h.ctx.activeTag = "t";
      h.ctx.batchMode = true;
      h.ctx.expandedQuad = "q1";
      h.ctx.render();
      h.root.focus();
      await h.press("Escape", {}, h.root);
      expect(h.ctx.expandedQuad).toBeNull();
      expect(h.ctx.batchMode).toBe(true);
      await h.press("Escape", {}, h.root);
      expect(h.ctx.batchMode).toBe(false);
      expect(h.ctx.query).toBe("a");
      await h.press("Escape", {}, h.root);
      expect(h.ctx.query).toBe("");
      expect(h.ctx.activeTag).toBeNull();
    });
  });

  describe("context defaults for new tasks", () => {
    // @tg: verifies:: [[openspec:main-view#Context defaults for new tasks#New task in a list]]
    it("presets the shown list and the active tag", async () => {
      const h = await setup({ files: { Home: "- [ ] a #errand", Work: "- [ ] b" } });
      await h.click(h.railItem("Home"));
      await h.click(h.byText(".sx-filter-pill", "#errand"));
      h.root.focus();
      await h.press("n", {}, h.root);
      const m = h.modal.contentEl;
      expect((m.querySelector(".sx-field-list") as HTMLSelectElement).value).toBe("Home");
      expect((m.querySelector(".sx-add-tag-inp") as HTMLInputElement).value).toBe("#errand");
    });

    // @tg: verifies:: [[openspec:main-view#Context defaults for new tasks]]
    it("presets today in My day and Schedule, the selected day in My month, the matrix filters, else the last used list", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" } });
      const due = () => (h.modal.contentEl.querySelector(".sx-add-field-col:nth-child(2) input") as HTMLInputElement).value;
      const list = () => (h.modal.contentEl.querySelector(".sx-field-list") as HTMLSelectElement).value;
      const openAdd = async () => {
        for (const m of [...h.modals]) m.close();
        await h.click(h.$(".sx-header-add")!);
      };

      await openAdd();
      expect(due()).toBe("2026-12-05");
      await h.click(h.railItem("Schedule"));
      await openAdd();
      expect(due()).toBe("2026-12-05");

      await h.click(h.railItem("My month"));
      await h.click(h.byText(".sx-hm-cell", "20"));
      await openAdd();
      expect(due()).toBe("2026-12-20");

      await h.click(h.railItem("Matrix"));
      await h.change(h.$(".sx-quad-filter-sel") as HTMLSelectElement, "Work");
      await h.click(h.byText(".sx-filter-pill", "Today"));
      await openAdd();
      expect(due()).toBe("2026-12-05");
      expect(list()).toBe("Work");

      // the list of the previous new task
      await h.click(h.railItem("All"));
      await openAdd();
      expect(due()).toBe("");
      await h.change(h.modal.contentEl.querySelector(".sx-field-list") as HTMLSelectElement, "Work");
      await h.type(h.modal.contentEl.querySelector(".sx-add-title-inp") as HTMLInputElement, "new one");
      await h.click(h.button("Create task", h.modal.contentEl));
      await openAdd();
      expect(list()).toBe("Work");
    });
  });

  describe("day rollover", () => {
    // @tg: verifies:: [[openspec:main-view#Day rollover#Open overnight]]
    it("shows the new day and postpones overdue tasks within a minute of midnight", async () => {
      const h = await setup({ files: { Home: "- [ ] late 📅 2026-12-05" }, now: "2026-12-05T23:59" });
      expect(text(h.$(".sx-day-card-title"))).toBe("Today · Dec 5 Sat");
      await vi.advanceTimersByTimeAsync(60_000);
      await settle();
      expect(text(h.$(".sx-day-card-title"))).toBe("Today · Dec 6 Sun");
      expect(h.lines("Home")).toEqual(["- [ ] late 📅 2026-12-06 [postponed::1]"]);
      expect(h.titles(h.$(".sx-day-card-body")!)).toEqual(["late"]);
    });

    // @tg: verifies:: [[openspec:main-view#Day rollover]]
    it("lets My month's selected day follow and moves the schedule's current-time line", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, now: "2026-12-05T23:59", settings: { defaultSection: "month", autoPostpone: false } });
      expect(h.$(".sx-hm-cell.is-selected")?.textContent).toBe("5");
      await vi.advanceTimersByTimeAsync(60_000);
      await settle();
      expect(h.$(".sx-hm-cell.is-selected")?.textContent).toBe("6");

      await h.click(h.railItem("Schedule"));
      vi.setSystemTime(new Date("2026-12-06T14:00:00"));
      h.ctx.render();
      expect(h.$(".sx-tl-nowline")!.style.top).toBe("0%");
      await vi.advanceTimersByTimeAsync(30 * 60_000);
      expect(h.$(".sx-tl-nowline")!.style.top).toBe("50%");
    });
  });

  describe("stable scroll and focus", () => {
    // @tg: verifies:: [[openspec:main-view#Stable scroll and focus#Add a tag in the drawer]]
    it("keeps the drawer's scroll position and the tag input's focus after adding a tag", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.row("a").querySelector(".sx-task-line")!);
      h.$(".sx-detail-body")!.scrollTop = 240;
      const input = h.$(".sx-detail .sx-tag-input") as HTMLInputElement;
      input.focus();
      input.value = "focus";
      await h.press("Enter", {}, input);
      expect(h.lines("Home")).toEqual(["- [ ] a #focus 📅 2026-12-05"]);
      const after = h.$(".sx-detail .sx-tag-input");
      expect(after).not.toBe(input); // the drawer was rebuilt
      expect(document.activeElement).toBe(after);
      expect(h.$(".sx-detail-body")!.scrollTop).toBe(240);
    });

    // @tg: verifies:: [[openspec:main-view#Stable scroll and focus]]
    it("keeps the scroll position of the board, the sidebar and the columns across redraws", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" } });
      await h.click(h.railItem("All"));
      h.$(".sx-rail")!.scrollTop = 50;
      h.$("[data-scroll-key='all:list']")!.scrollTop = 70;
      await h.click(h.$(".sx-circle", h.row("a"))!);
      expect(h.$(".sx-rail")!.scrollTop).toBe(50);
      expect(h.$("[data-scroll-key='all:list']")!.scrollTop).toBe(70);
    });
  });

  describe("saving pending edits when leaving", () => {
    // @tg: verifies:: [[openspec:main-view#Saving pending edits when leaving#Close the tab while typing a note]]
    it("saves a note typed right before the tab is closed", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.row("a").querySelector(".sx-task-line")!);
      const note = h.$(".sx-detail .sx-detail-note") as HTMLTextAreaElement;
      note.focus();
      note.value = "typed quickly";
      note.dispatchEvent(new Event("input", { bubbles: true }));
      await h.closeView();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "  > typed quickly"]);
    });

    // @tg: verifies:: [[openspec:main-view#Saving pending edits when leaving]]
    it("saves pending drawer edits before switching sections in the sidebar", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.row("a").querySelector(".sx-task-line")!);
      const note = h.$(".sx-detail .sx-detail-note") as HTMLTextAreaElement;
      await h.type(note, "before switching");
      await h.click(h.railItem("All"));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "  > before switching"]);
    });

    // @tg: verifies:: [[openspec:main-view#Saving pending edits when leaving]]
    it("saves pending drawer edits before switching sections with a command", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.row("a").querySelector(".sx-task-line")!);
      const note = h.$(".sx-detail .sx-detail-note") as HTMLTextAreaElement;
      await h.type(note, "before switching");
      await h.runCommand("Open My week");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "  > before switching"]);
    });
  });
});
