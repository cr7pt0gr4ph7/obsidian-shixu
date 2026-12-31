// @vitest-environment jsdom
// UI tests for openspec/specs/main-view/spec.md
import { describe, expect, it, vi } from "vitest";
import { claims, css, GOALS, MEMOS, setup, settle, text, type Harness } from "./harness";
import { DEFAULT_DELETED, deletedFile, flush, openSection, shownHistoryView } from "./history";
import { expectFailure } from "../expect-failure";
import { Menu, Platform } from "obsidian";

/** Another tab (e.g. a note) becomes active: the Quiet Tasks view is now a background tab */
const activateOther = (h: Harness) => h.app.workspace.setActiveLeaf(h.app.workspace.getLeaf("tab"));

describe("main view", () => {
  describe("opening the view", () => {
    // @tg: verifies:: [[openspec:main-view#Opening the view#Open a section by command]]
    it("brings the existing tab to the front, activates it and shows the requested section", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      const leaf = h.leaf!;
      expect(h.$(".qx-title")?.textContent).toBe("My day");
      // Another tab (e.g. a note) becomes active: the Quiet Tasks view is now a background tab
      const other = h.app.workspace.getLeaf("tab");
      h.app.workspace.setActiveLeaf(other);

      await h.runCommand("Open Eisenhower matrix");

      expect(h.app.workspace.getLeavesOfType("quiet-tasks-view")).toEqual([leaf]);
      expect(h.app.workspace.revealed.at(-1)).toBe(leaf);
      expect(h.app.workspace.activeLeaf).toBe(leaf);
      expect(document.activeElement).toBe(h.root);
      expect(h.$(".qx-quad-grid")).not.toBeNull();
      expect(h.$(".qx-title")?.textContent).toBe("Matrix");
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
          "Open Unscheduled",
          "Open Recurring",
          "Open Memos",
        ])
      );
      expect(h.leaf).toBeNull();
      await h.app.__ribbon[0].cb(new MouseEvent("click"));
      await settle();
      expect(h.leaf).not.toBeNull();
      await h.runCommand("Open My week");
      await h.runCommand("Open statistics & review");
      expect(h.app.workspace.getLeavesOfType("quiet-tasks-view")).toHaveLength(1);
      expect(h.$(".qx-stats")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Opening the view#Open from the ribbon]]
    it.each(["ribbon icon", "Open task panel"])("opens the view in a new, active and focused tab from the %s", async (how) => {
      const h = await setup({ open: false });
      expect(h.leaf).toBeNull();
      if (how === "ribbon icon") {
        await h.app.__ribbon[0].cb(new MouseEvent("click"));
        await settle();
      } else {
        await h.runCommand("Open task panel");
      }
      expect(h.leaf).not.toBeNull();
      expect(h.app.workspace.activeLeaf).toBe(h.leaf);
      expect(document.activeElement).toBe(h.root);
    });

    // @tg: verifies:: [[openspec:main-view#Opening the view#Section commands]]
    it.each([
      ["Open My day", "My day"],
      ["Open All tasks", "All"],
      ["Open Eisenhower matrix", "Matrix"],
      ["Open My week", "My week"],
      ["Open My month", "My month"],
      ["Open schedule timeline", "Schedule"],
      ["Open statistics & review", "Statistics"],
    ])("%s shows %s", async (command, section) => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: section === "My day" ? "all" : "day" } });
      await h.runCommand(command);
      expect(h.$(".qx-rail-item.is-active .qx-rail-label")?.textContent).toBe(section);
      expect(h.$(".qx-title")?.textContent).toBe(section === "My month" ? "Dec 2026" : section);
    });

    // Obsidian stores hotkeys per command id: the ids of the section commands stay when the section names change
    // @tg: verifies:: [[openspec:main-view#Opening the view#Section commands]]
    it.each([
      ["open-day", "My day"],
      ["open-list", "All"],
      ["open-quadrant", "Matrix"],
      ["open-week", "My week"],
      ["open-month", "My month"],
      ["open-schedule", "Schedule"],
      ["open-stats", "Statistics"],
    ])("the command id %s still shows %s", async (id, section) => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: section === "My day" ? "all" : "day" } });
      await h.runCommand(id);
      expect(h.$(".qx-rail-item.is-active .qx-rail-label")?.textContent).toBe(section);
    });

    // @tg: verifies:: [[openspec:main-view#Opening the view#Commands for Waiting for, Goals and the history sections]]
    it.each([
      ["Open Waiting for", "Waiting for"],
      ["Open Goals", "Goals"],
      ["Open recently deleted", "Activity", "Recently deleted"],
      ["Open activity", "Activity", "Changes"],
    ])("%s opens %s", async (command, section, view = "") => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      await h.runCommand(command);
      expect(h.$(".qx-title")?.textContent).toBe(section);
      expect(shownHistoryView(h)).toBe(view);
    });

    // @tg: verifies:: [[openspec:main-view#Opening the view#Commands for Unscheduled, Recurring and Memos]]
    it.each([
      ["Open Unscheduled", "Unscheduled"],
      ["Open Recurring", "Recurring"],
      ["Open Memos", "Memos"],
    ])("%s shows %s", async (command, section) => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      activateOther(h);
      await h.runCommand(command);
      expect(h.app.workspace.activeLeaf).toBe(h.leaf);
      expect(h.$(".qx-rail-item.is-active .qx-rail-label")?.textContent).toBe(section);
      expect(h.$(".qx-title")?.textContent).toBe(section);
    });

    // @tg: verifies:: [[openspec:main-view#Opening the view#Only one view]]
    it("reveals the open tab instead of opening a second view when the ribbon icon is clicked", async () => {
      const h = await setup();
      const leaf = h.leaf!;
      h.app.workspace.setActiveLeaf(h.app.workspace.getLeaf("tab"));
      await h.app.__ribbon[0].cb(new MouseEvent("click"));
      await settle();
      expect(h.app.workspace.getLeavesOfType("quiet-tasks-view")).toEqual([leaf]);
      expect(h.app.workspace.revealed.at(-1)).toBe(leaf);
    });

    // @tg: verifies:: [[openspec:main-view#Opening the view#Escape acts on the opened view]]
    it("lets Escape clear the search of a view opened by a command, without switching tabs", async () => {
      const h = await setup({ files: { Home: "- [ ] Send invoice 📅 2026-12-05\n- [ ] other 📅 2026-12-05" }, open: false });
      await h.runCommand("Open My day");
      await h.type(h.$(".qx-search") as HTMLInputElement, "invoice");
      await h.blur(h.$(".qx-search")!);
      const ev = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
      document.body.dispatchEvent(ev);
      await settle();
      expect(ev.defaultPrevented).toBe(true);
      expect(h.ctx.query).toBe("");
      expect((h.$(".qx-search") as HTMLInputElement).value).toBe("");
      expect(h.titles(h.$(".qx-day-card-body")!)).toEqual(["Send invoice", "other"]);
      expect(h.app.workspace.activeLeaf).toBe(h.leaf);
    });
  });

  describe("sections", () => {
    // @tg: verifies:: [[openspec:main-view#Sections#Default view]]
    it("shows the section chosen as default view when the view opens", async () => {
      const h = await setup({ settings: { defaultSection: "matrix" } });
      expect(h.$(".qx-quad-grid")).not.toBeNull();
      expect(h.railItem("Matrix").classList).toContain("is-active");
    });

    // @tg: verifies:: [[openspec:main-view#Sections]]
    it("lists the sections grouped in the sidebar, plus one entry per list, and opens on My day by default", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" }, settings: { defaultSection: undefined } });
      expect(h.$$(".qx-rail > .qx-rail-group:not(.qx-rail-group-row)").map((g) => g.textContent)).toEqual(["Tasks", "Notes", "Planning", "Insights"]);
      expect(h.railLabels(".qx-rail-item").slice(0, 12)).toEqual([
        "All",
        "Matrix",
        "Schedule",
        "Unscheduled",
        "Recurring",
        "Waiting for",
        "Memos",
        "My day",
        "My week",
        "My month",
        "Statistics",
        "Goals",
      ]);
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["Home", "Work"]);
      expect(h.$(".qx-title")?.textContent).toBe("My day");
    });

    // @tg: verifies:: [[openspec:main-view#Sections#Sidebar groups]]
    it("groups the sections under Tasks, Notes, Planning and Insights", async () => {
      const h = await setup();
      const groups: Record<string, string[]> = {};
      let current = "";
      for (const el of [...h.$(".qx-rail")!.children] as HTMLElement[]) {
        if (el.classList.contains("qx-rail-group-row")) break;
        if (el.classList.contains("qx-rail-group")) groups[(current = text(el))] = [];
        else if (current && el.classList.contains("qx-rail-item")) groups[current].push(el.querySelector(".qx-rail-label")!.textContent!);
      }
      expect(groups).toEqual({
        Tasks: ["All", "Matrix", "Schedule", "Unscheduled", "Recurring", "Waiting for"],
        Notes: ["Memos"],
        Planning: ["My day", "My week", "My month"],
        Insights: ["Statistics", "Goals"],
      });
    });

    // @tg: verifies:: [[openspec:main-view#Sections#Default view by default]]
    it("opens on My day when Default view was never changed", async () => {
      const h = await setup({ rawData: undefined });
      expect(h.$(".qx-title")?.textContent).toBe("My day");
      expect(h.railItem("My day").classList).toContain("is-active");
    });

    // @tg: verifies:: [[openspec:main-view#Sections#Section per list]]
    it("shows the section of a list when it is clicked in the sidebar", async () => {
      const h = await setup({ files: { Home: "- [ ] chores", Work: "- [ ] report" } });
      await h.click(h.railItem("Home"));
      expect(h.ctx.section).toBe("single-list");
      expect(h.ctx.activeListName).toBe("Home");
      expect(h.$(".qx-title")?.textContent).toBe("Home");
      expect(h.titles()).toEqual(["chores"]);
    });

    // @tg: verifies:: [[openspec:main-view#Sections#Lists are loaded on opening]]
    it("loads the list files of the task folder when the view opens", async () => {
      const h = await setup({ files: { Home: "- [ ] chores", Work: "- [ ] report" }, settings: { defaultSection: "all" } });
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["Home", "Work"]);
      expect(h.titles()).toEqual(["chores", "report"]);
    });
  });

  describe("header", () => {
    // @tg: verifies:: [[openspec:main-view#Header stays on one line#Menu button before the phone header]]
    it("shows ⋯ and keeps search, date navigation and day spans in the collapse step before the phone header", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1000 });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      // what fitLayout() sets when the header's fourth breakpoint doesn't fit but its fifth does (jsdom has no layout)
      h.header.classList.add("qx-cmp-btns", "qx-cmp-span", "qx-cmp-exit", "qx-cmp-more");
      const shown = (el: Element | null) => !!el && css(el).display !== "none";
      const navTexts = h.$$(".qx-nav > button", h.header).filter(shown).map((b) => text(b));
      expect(navTexts).toEqual(["‹", "Today", "›", "List"]);
      expect(shown(h.$(".qx-seg-group", h.header))).toBe(true);
      expect(shown(h.$(".qx-search-wrap", h.header))).toBe(true);
      expect(shown(h.$(".qx-mobile-more-btn", h.header))).toBe(true);
      expect(shown(h.$(".qx-header-add", h.header))).toBe(true);
      for (const sel of [".qx-collapsible", ".qx-undo-btn", ".qx-view-toggles", ".qx-mobile-search-btn", ".qx-mobile-menu-btn"])
        for (const el of h.$$(sel, h.header)) expect(shown(el), sel).toBe(false);
      expect(h.$(".qx-undo-btn", h.header)).not.toBeNull();
      // the full menu, as on a phone
      await h.click(h.$(".qx-mobile-more-btn", h.header)!);
      const titles = h.menu.titles().filter(Boolean);
      for (const t of ["Previous day", "Back to today", "Next day", "Today only", "Copy daily report", "Batch edit"]) expect(titles).toContain(t);
      expect(titles.some((t) => t.startsWith("Undo"))).toBe(true);
    });

    // @tg: verifies:: [[openspec:main-view#Header#Header of My day]]
    it("shows navigation, day span, report, sort, batch, search, Hide completed and + in My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      const nav = h.$$(".qx-header .qx-nav > button, .qx-header .qx-nav .qx-seg-btn").map((b) => text(b));
      expect(nav).toEqual(["‹", "Today", "›", "Today only", "3 days", "7 days", "List", "Report", "Priority first", "Groups", "Batch"]);
      expect(h.$(".qx-header .qx-search")).not.toBeNull();
      expect(h.$(".qx-header .qx-hide-done-btn")?.getAttribute("aria-label")).toBe("Show completed");
      expect(h.$(".qx-header .qx-header-add")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Header#Undo button]]
    it("shows Undo with its icon and label after completing a task", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1000 });
      expect(h.$(".qx-undo-btn")).toBeNull();
      await h.click(h.$(".qx-circle", h.row("a"))!);
      const undo = h.$(".qx-undo-btn")!;
      // icon and label, between Groups and Batch
      expect(text(undo)).toBe("Undo");
      expect(h.$(".qx-btn-ic", undo)).not.toBeNull();
      expect(css(h.$(".qx-btn-label", undo)!).display).not.toBe("none");
      expect(undo.getAttribute("aria-label")).toBe("Undo (Ctrl+Z)");
      const nav = h.$$(".qx-header .qx-nav > button").map((b) => text(b));
      expect(nav.slice(-3)).toEqual(["Groups", "Undo", "Batch"]);
    });

    // @tg: verifies:: [[openspec:main-view#Header stays on one line#Narrow pane]]
    it("collapses Undo to its icon together with Groups and Batch", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1000 });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      // what fitLayout() sets when only the header's second breakpoint fits (jsdom has no layout)
      h.header.classList.add("qx-cmp-btns");
      for (const sel of [".qx-undo-btn", ".qx-groups-btn"]) {
        const btn = h.$(sel, h.header)!;
        expect(css(btn).display, sel).not.toBe("none");
        expect(css(h.$(".qx-btn-label", btn)!).display, sel).toBe("none");
      }
      expect(h.$(".qx-undo-btn", h.header)!.getAttribute("aria-label")).toBe("Undo (Ctrl+Z)");
    });

    // @tg: verifies:: [[openspec:main-view#Header stays on one line#Exit batch keeps its label]]
    it("keeps the label of Exit batch until its own collapse step", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1000 });
      const button = (label: string) => h.$$(".qx-nav > button", h.header).find((b) => text(b) === label)!;
      const labelled = (b: HTMLElement) => css(h.$(".qx-btn-label", b)!).display !== "none";
      // what fitLayout() sets when a narrower breakpoint fits (jsdom has no layout)
      h.header.classList.add("qx-cmp-btns", "qx-cmp-span");
      expect(labelled(button("Batch"))).toBe(false);
      await h.click(button("Batch"));
      h.header.classList.add("qx-cmp-btns", "qx-cmp-span");
      const exit = button("Exit batch");
      expect(labelled(exit)).toBe(true);
      expect(labelled(button("Groups"))).toBe(false);
      h.header.classList.add("qx-cmp-exit");
      expect(css(exit).display).not.toBe("none");
      expect(labelled(exit)).toBe(false);
      expect(exit.getAttribute("aria-label")).toBe("Exit batch (Esc)");
      // "Batch" collapses with the others again
      await h.click(exit);
      h.header.classList.add("qx-cmp-btns");
      expect(labelled(button("Batch"))).toBe(false);
    });

    // @tg: verifies:: [[openspec:main-view#Header]]
    it("adapts the header to the section", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      const navTexts = () => h.$$(".qx-header .qx-nav > button").map((b) => text(b));

      await h.click(h.railItem("All"));
      expect(navTexts()).toEqual(["List", "By list", "Priority first", "Groups", "Batch"]);

      await h.click(h.railItem("My month"));
      expect(h.$(".qx-title")?.textContent).toBe("Dec 2026");
      expect(navTexts()).toEqual(["‹", "This month", "›", "Report", "Priority first", "Groups", "Batch"]);

      await h.click(h.railItem("Schedule"));
      expect(navTexts()).toEqual(["‹", "Today", "›", "Batch"]);

      await h.click(h.railItem("Home"));
      expect(h.$(".qx-title")?.textContent).toBe("Home");
      expect(h.$(".qx-title-wrap .qx-list-ic")?.dataset.icon).toBe("home");
      await h.click(h.$(".qx-title-wrap .qx-list-ic")!);
      expect(h.modal.titleEl.textContent).toBe("Edit list");
    });

    // @tg: verifies:: [[openspec:main-view#Header#Header of a single list]]
    it("shows the icon and name of a single list, and opens Edit list from the icon", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      await h.click(h.railItem("Home"));
      expect(h.$(".qx-title-wrap .qx-title")?.textContent).toBe("Home");
      const icon = h.$(".qx-title-wrap .qx-list-ic")!;
      expect(icon.dataset.icon).toBe("home");
      await h.click(icon);
      expect(h.modal.titleEl.textContent).toBe("Edit list");
      expect(text(h.modal.contentEl.querySelector(".qx-appear-name"))).toBe("Home");
    });

    // @tg: verifies:: [[openspec:main-view#Header#Header of My month]]
    it("shows the month, date navigation, report, sort, Batch, search, Completed only and + in My month", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, now: "2026-12-18T10:00", settings: { defaultSection: "month" } });
      expect(h.$(".qx-title")?.textContent).toBe("Dec 2026");
      expect(h.$$(".qx-header .qx-nav > button").map((b) => text(b))).toEqual(["‹", "This month", "›", "Report", "Priority first", "Groups", "Batch"]);
      expect(h.$(".qx-header-right .qx-search")).not.toBeNull();
      expect(text(h.$(".qx-header-right .qx-toggle"))).toBe("Completed only");
      expect(h.$(".qx-header-right .qx-header-add")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Header#Header of My day in the board layout]]
    it("shows navigation, day span, List, report, sort, search, Hide completed and + but no Batch or Groups in the board layout of My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { dayLayout: "board" } });
      const nav = h.$$(".qx-header .qx-nav > button, .qx-header .qx-nav .qx-seg-btn").map((b) => text(b));
      expect(nav).toEqual(["‹", "Today", "›", "Today only", "3 days", "7 days", "Board", "Report", "Priority first"]);
      expect(h.$(".qx-header .qx-search")).not.toBeNull();
      expect(h.$(".qx-header .qx-hide-done-btn")).not.toBeNull();
      expect(h.$(".qx-header .qx-header-add")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Header#Header of My week]]
    it("shows the layout switch in My week and hides Batch and Groups after switching to Board", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "week" } });
      const nav = () => h.$$(".qx-header .qx-nav > button").map((b) => text(b));
      expect(nav()).toEqual(["‹", "This week", "›", "List", "Report", "Priority first", "Groups", "Batch"]);
      const sw = h.$(".qx-plan-layout-btn", h.header)!;
      expect(sw.getAttribute("aria-label")).toBe("Layout: List. Click for the next layout, hold to choose one");
      expect(h.$(".qx-btn-ic", sw)!.dataset.icon).toBe("list");
      await h.click(h.button("List", h.header));
      expect(nav()).toEqual(["‹", "This week", "›", "Board", "Report", "Priority first"]);
      expect(h.$(".qx-btn-ic", h.$(".qx-plan-layout-btn", h.header)!)!.dataset.icon).toBe("columns");
    });

    // @tg: verifies:: [[openspec:main-view#Header#Groups choice is kept]]
    it("keeps Groups on across a switch to the board layout and back", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "week" } });
      await h.click(h.button("Groups", h.header));
      expect(h.saved.groupTasks).toBe("context");
      await h.click(h.button("List", h.header));
      await h.click(h.button("Board", h.header));
      expect(h.saved.groupTasks).toBe("context");
      expect(h.$(".qx-groups-btn", h.header)!.classList).toContain("is-active-btn");
    });

    // @tg: verifies:: [[openspec:main-view#Header#Header of All]]
    it("shows the layout switch, sort, Groups and Batch, but no date navigation or report buttons, in All", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      expect(h.$$(".qx-header .qx-nav > button").map((b) => text(b))).toEqual(["List", "By list", "Priority first", "Groups", "Batch"]);
      expect(h.queryByText(".qx-header button", "‹")).toBeNull();
      expect(h.queryByText(".qx-header button", "Report")).toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Header#Header of Schedule]]
    it("shows Batch but no sort button in Schedule", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "schedule" } });
      expect(h.$(".qx-header .qx-sort")).toBeNull();
      expect(h.queryByText(".qx-header button", "Batch")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Header#No Undo button without undo]]
    it("shows no Undo button while nothing can be undone", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      for (const section of ["My day", "All", "Matrix", "My month"]) {
        await h.click(h.railItem(section));
        expect(h.$(".qx-undo-btn"), section).toBeNull();
        expect(h.queryByText(".qx-header button", "Undo"), section).toBeNull();
      }
    });
  });

  describe("header search and toggles", () => {
    // @tg: verifies:: [[openspec:main-view#Header search and toggles#Statistics header]]
    it("shows only the title in Statistics", async () => {
      const h = await setup({ settings: { defaultSection: "stats" } });
      expect(text(h.$(".qx-title"))).toBe("Statistics");
      expect(h.$$(".qx-header .qx-nav > *")).toHaveLength(0);
      // Only the "What now?" button, which every section has
      expect(h.$$(".qx-header .qx-header-right > *").map((el) => el.className)).toEqual(["qx-btn qx-whatnow-btn"]);
    });

    // @tg: verifies:: [[openspec:main-view#Header search and toggles]]
    it("shows search, Hide completed and + on task boards, Completed only in My month, and only a search box in Memos", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      await h.click(h.railItem("All"));
      expect(h.$(".qx-header-right .qx-search")).not.toBeNull();
      expect(h.$(".qx-header-right .qx-hide-done-btn")).not.toBeNull();
      expect(h.$(".qx-header-right .qx-row-tags-btn")).not.toBeNull();
      await h.click(h.$(".qx-header-add")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      h.modal.close();

      await h.click(h.railItem("My month"));
      expect(text(h.$(".qx-header-right .qx-toggle"))).toBe("Completed only");

      await h.click(h.railItem("Memos"));
      expect(h.$$(".qx-header-right .qx-search")).toHaveLength(1);
      expect(h.$(".qx-header-right .qx-toggle")).toBeNull();
      expect(h.$(".qx-header-right .qx-view-toggles")).toBeNull();
      expect(h.$(".qx-header-right .qx-header-add")).toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Header search and toggles#No lists button where rows name no list]]
    it("shows the Hide completed, tags and dates buttons but no lists button in All", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      expect(h.$$(".qx-header .qx-view-toggles button").map((b) => b.getAttribute("aria-label"))).toEqual(["Show completed", "Hide tags", "Hide dates"]);
    });

    // @tg: verifies:: [[openspec:main-view#Header search and toggles#Plus opens New task]]
    it("opens New task from + in the header of All", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-header .qx-header-add")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
    });

    // @tg: verifies:: [[openspec:main-view#Header search and toggles#Completed only in My month]]
    it("shows Completed only instead of Hide completed in My month", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "month" } });
      expect(h.$$(".qx-header .qx-toggle").map((t) => text(t))).toEqual(["Completed only"]);
      expect(h.$(".qx-header .qx-hide-done-btn")).toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Header search and toggles#Memos header]]
    it("shows the memos' own search box, but no Hide completed and no + in Memos", async () => {
      const h = await setup({ files: { Home: "- [ ] a", "Projects/Memos/Shopping.md": "milk", "Projects/Memos/Ideas.md": "x" }, settings: { defaultSection: "memos" } });
      const search = h.$$(".qx-header-right .qx-search");
      expect(search).toHaveLength(1);
      expect(h.$(".qx-header-right .qx-toggle")).toBeNull();
      expect(h.$(".qx-header-right .qx-header-add")).toBeNull();
      // the box searches the memos, not the tasks
      await h.type(search[0] as HTMLInputElement, "shop");
      expect(h.ctx.memoQuery).toBe("shop");
      expect(h.ctx.query).toBe("");
      expect(h.$$(".qx-memo-item .qx-memo-title").map(text)).toEqual(["Shopping"]);
    });
  });

  describe("sort mode", () => {
    // @tg: verifies:: [[openspec:main-view#Sort mode#Cycle the sort mode]]
    it("cycles Priority first → Date first → Manual and keeps the mode after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      const sortBtn = () => h.$(".qx-sort")!;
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

      await h.click(h.$(".qx-sort")!);
      expect(open()).toEqual(["plain", "important early", "important late", "both", "urgent", "undated"]);

      await h.click(h.$(".qx-sort")!);
      expect(open()).toEqual(["plain", "urgent", "both", "undated", "important late", "important early"]);

      // shared by all boards
      await h.click(h.railItem("All"));
      expect(text(h.$(".qx-sort"))).toBe("Manual");
    });

    // @tg: verifies:: [[openspec:main-view#Sort mode#Priority first order]]
    it("lists important+urgent, important, urgent, then normal tasks by date, and completed tasks last", async () => {
      const h = await setup({
        files: {
          Home: [
            "- [ ] A 📅 2026-12-10",
            "- [ ] B 📅 2026-12-12 [urgent::yes]",
            "- [ ] C [important::yes]",
            "- [ ] D 📅 2026-12-15 [important::yes] [urgent::yes]",
            "- [ ] E 📅 2026-12-09",
            "- [x] F ✅ 2026-12-01",
          ].join("\n"),
        },
        settings: { sortMode: "smart", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.railItem("Home"));
      await h.click(h.$(".qx-done-head")!);
      expect(h.titles()).toEqual(["D", "C", "B", "E", "A", "F"]);
    });

    // @tg: verifies:: [[openspec:main-view#Sort mode#Priority first breaks ties by date and time]]
    it("breaks ties in Priority first by date, then time, with undated tasks last", async () => {
      const h = await setup({
        files: { Home: "- [ ] A ⏰ 15:00 📅 2026-12-10\n- [ ] B ⏰ 09:00 📅 2026-12-10\n- [ ] C" },
        settings: { sortMode: "smart" },
      });
      await h.click(h.railItem("Home"));
      expect(h.titles()).toEqual(["B", "A", "C"]);
    });

    // @tg: verifies:: [[openspec:main-view#Sort mode#Date first order]]
    it("lists open tasks by date, then priority, and completed tasks last, in Date first", async () => {
      const h = await setup({
        files: { Home: "- [ ] A 📅 2026-12-12 [important::yes]\n- [ ] B 📅 2026-12-10\n- [ ] C 📅 2026-12-12\n- [x] D 📅 2026-12-01 ✅ 2026-12-01" },
        settings: { sortMode: "time", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.railItem("Home"));
      await h.click(h.$(".qx-done-head")!);
      expect(h.titles()).toEqual(["B", "A", "C", "D"]);
    });

    // @tg: verifies:: [[openspec:main-view#Sort mode#Manual order]]
    it("keeps the file order in Manual, with completed tasks after the open ones", async () => {
      const h = await setup({
        files: { Home: "- [ ] A\n- [x] B ✅ 2026-12-01\n- [ ] C" },
        settings: { sortMode: "manual", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.railItem("Home"));
      await h.click(h.$(".qx-done-head")!);
      expect(h.titles()).toEqual(["A", "C", "B"]);
    });

    // @tg: verifies:: [[openspec:main-view#Sort mode#Manual order in My day]]
    it("orders My day by [order::n] in Manual", async () => {
      const h = await setup({
        files: { Home: "- [ ] A 📅 2026-12-05 [order::2]\n- [ ] B 📅 2026-12-05 [order::1]" },
        settings: { sortMode: "manual" },
      });
      expect(h.titles(h.$(".qx-day-card-body")!)).toEqual(["B", "A"]);
    });

    // @tg: verifies:: [[openspec:main-view#Sort mode#Shared by all boards]]
    it("uses the sort mode chosen in All on the matrix too, also after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { sortMode: "smart", defaultSection: "all" } });
      await h.click(h.$(".qx-sort")!);
      expect(text(h.$(".qx-sort"))).toBe("Date first");
      await h.click(h.railItem("Matrix"));
      expect(text(h.$(".qx-sort"))).toBe("Date first");
      expect(h.ctx.sortMode()).toBe("time");
      expect(h.saved.sortMode).toBe("time");
      await h.restart();
      await h.click(h.railItem("Matrix"));
      expect(text(h.$(".qx-sort"))).toBe("Date first");
    });
  });

  describe("hide completed tasks", () => {
    // @tg: verifies:: [[openspec:main-view#Hide completed tasks#Separate per group]]
    it("remembers Hide completed separately for task boards and planning boards", async () => {
      const h = await setup({ files: { Home: "- [ ] open 📅 2026-12-05\n- [x] closed 📅 2026-12-05 ✅ 2026-12-05" } });
      await h.click(h.railItem("All"));
      expect(h.titles()).toEqual(["open"]);
      await h.click(h.$(".qx-header .qx-hide-done-btn")!);
      expect(h.saved.hideDoneByView).toMatchObject({ tasks: false, plan: true });
      await h.click(h.$(".qx-done-head")!);
      expect(h.titles()).toEqual(["open", "closed"]);

      await h.click(h.railItem("My day"));
      expect(h.$(".qx-header .qx-hide-done-btn")!.getAttribute("aria-pressed")).toBe("false");
      expect(h.titles(h.$(".qx-day-card-body")!)).toEqual(["open"]);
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

      await h.type(h.$(".qx-search") as HTMLInputElement, "invoice");
      // The completed group stays collapsed, because an open task matches too
      expect(text(h.$(".qx-done-head"))).toBe("Completed (2)");
      await h.click(h.$(".qx-done-head")!);
      expect(h.titles().sort()).toEqual(["Lost invoice", "Paid invoice", "Send invoice"]);

      await h.click(h.$(".qx-search-clear")!);
      await h.click(h.byText(".qx-filter-pill", "billing"));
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

    // @tg: verifies:: [[openspec:main-view#Hide completed tasks#Failed tasks are hidden too]]
    it("hides failed tasks as well as completed ones", async () => {
      const h = await setup({
        files: { Home: "- [ ] Open\n- [x] Done ✅ 2026-12-04\n- [-] Call back ❌ 2026-12-04" },
        settings: { defaultSection: "all" },
      });
      expect(h.$(".qx-header .qx-hide-done-btn")!.getAttribute("aria-pressed")).toBe("false");
      expect(h.titles()).toEqual(["Open"]);
      expect(h.$(".qx-done-head")).toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Hide completed tasks#On by default]]
    it("is on by default in the task boards, My day and My week", async () => {
      const h = await setup({ rawData: { folder: "Projects/Tasks" }, files: { Home: "- [ ] a" } });
      for (const section of ["All", "Matrix", "Schedule", "Unscheduled", "Recurring", "My day", "My week"]) {
        await h.click(h.railItem(section));
        expect(h.$(".qx-header .qx-hide-done-btn")!.getAttribute("aria-pressed"), section).toBe("false");
      }
    });

    // @tg: verifies:: [[openspec:main-view#Hide completed tasks#Shared within a group]]
    it("shares the toggle between My day and My week, but not with All", async () => {
      const h = await setup({ files: { Home: "- [ ] open 📅 2026-12-05\n- [x] closed 📅 2026-12-05 ✅ 2026-12-05" } });
      await h.click(h.$(".qx-header .qx-hide-done-btn")!);
      expect(h.titles(h.$(".qx-day-card-body")!)).toContain("closed");

      await h.click(h.railItem("My week"));
      expect(h.$(".qx-header .qx-hide-done-btn")!.getAttribute("aria-pressed")).toBe("true");
      expect(h.titles()).toContain("closed");

      await h.click(h.railItem("All"));
      expect(h.$(".qx-header .qx-hide-done-btn")!.getAttribute("aria-pressed")).toBe("false");
      expect(h.titles()).toEqual(["open"]);
    });

    // @tg: verifies:: [[openspec:main-view#Hide completed tasks#Search in Matrix and Unscheduled]]
    it.each(["Matrix", "Unscheduled"])("shows completed and failed matches while searching in %s", async (section) => {
      const h = await setup({
        files: { Home: "- [ ] Send invoice\n- [x] Paid invoice ✅ 2026-12-04\n- [-] Lost invoice ❌ 2026-12-03\n- [x] Old bill ✅ 2026-12-01\n- [ ] Other" },
      });
      await h.click(h.railItem(section));
      expect(h.titles().sort()).toEqual(["Other", "Send invoice"]);
      await h.type(h.$(".qx-search") as HTMLInputElement, "invoice");
      // "Matrix" has no completed group; that of "Unscheduled" stays collapsed, because an open task matches too
      if (section === "Unscheduled") await h.click(h.$(".qx-done-head")!);
      expect(h.titles().sort()).toEqual(["Lost invoice", "Paid invoice", "Send invoice"]);
    });

    // @tg: verifies:: [[openspec:main-view#Hide completed tasks#Quick filter does not show completed tasks]]
    it("keeps completed tasks hidden under the quick filter Important", async () => {
      const h = await setup({
        files: { Home: "- [ ] open important [important::yes]\n- [x] done important [important::yes] ✅ 2026-12-04\n- [-] failed important [important::yes] ❌ 2026-12-04\n- [ ] plain" },
        settings: { defaultSection: "all" },
      });
      await h.click(h.byText(".qx-filter-pill", "Important"));
      expect(h.titles()).toEqual(["open important"]);
    });
  });

  describe("completed only in My month", () => {
    // @tg: verifies:: [[openspec:main-view#Completed only in My month#Not remembered]]
    it("turns Completed only off again when the view is reopened", async () => {
      const h = await setup({ files: { Home: "- [x] done 📅 2026-12-03 ✅ 2026-12-03" }, settings: { defaultSection: "month" } });
      await h.change(h.$(".qx-header .qx-toggle input") as HTMLInputElement, true);
      expect((h.$(".qx-header .qx-toggle input") as HTMLInputElement).checked).toBe(true);
      await h.closeView();
      await h.openView();
      expect((h.$(".qx-header .qx-toggle input") as HTMLInputElement).checked).toBe(false);
      expect(JSON.stringify(h.saved)).not.toMatch(/monthOnlyDone/);
    });

    // @tg: verifies:: [[openspec:main-view#Completed only in My month]]
    it("limits the day stream to completed tasks, leaving out failed ones", async () => {
      const h = await setup({
        files: { Home: "- [x] done 📅 2026-12-05 ✅ 2026-12-05\n- [-] failed 📅 2026-12-05 ❌ 2026-12-05\n- [ ] open 📅 2026-12-05" },
        settings: { defaultSection: "month" },
      });
      const stream = () => h.$(".qx-month-stream")!;
      expect(h.titles(stream()).sort()).toEqual(["done", "failed", "open"]);
      await h.change(h.$(".qx-header .qx-toggle input") as HTMLInputElement, true);
      expect(h.titles(stream())).toEqual(["done"]);
    });

    // @tg: verifies:: [[openspec:main-view#Completed only in My month#Only completed tasks]]
    it("shows only the completed task of December once Completed only is on", async () => {
      const h = await setup({
        files: { Home: "- [ ] open 📅 2026-12-10\n- [x] done 📅 2026-12-11 ✅ 2026-12-11\n- [-] failed 📅 2026-12-12 ❌ 2026-12-12" },
        now: "2026-12-18T10:00",
        settings: { defaultSection: "month" },
      });
      const stream = () => h.$(".qx-month-stream")!;
      expect(h.titles(stream()).sort()).toEqual(["done", "failed", "open"]);
      await h.change(h.$(".qx-header .qx-toggle input") as HTMLInputElement, true);
      expect(h.titles(stream())).toEqual(["done"]);
    });
  });

  describe("search", () => {
    // @tg: verifies:: [[openspec:main-view#Search#Search finds a completed task]]
    it("lists open tasks matching the search, and completed ones in the completed group", async () => {
      const h = await setup({
        files: { Home: "- [ ] Send invoice\n- [x] Paid invoice ✅ 2026-12-04\n- [ ] Unrelated" },
      });
      await h.click(h.railItem("All"));
      await h.type(h.$(".qx-search") as HTMLInputElement, "invoice");
      expect(h.titles()).toEqual(["Send invoice"]);
      const head = h.$(".qx-done-head")!;
      expect(text(head)).toBe("Completed (1)");
      await h.click(head);
      expect(h.titles()).toEqual(["Send invoice", "Paid invoice"]);
      expect(h.$(".qx-done-chev", head)?.dataset.icon).toBe("chevron-down");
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
      const search = h.$(".qx-search") as HTMLInputElement;
      await h.type(search, "invoice");
      expect(h.titles().filter((t) => t !== "check invoice")).toEqual(["by title INVOICE", "by note", "by tag", "by subtask", "in matching list"]);

      await h.click(h.$(".qx-search-clear")!);
      expect(h.titles()).toContain("no match");

      // "/" focuses the search box
      h.root.focus();
      await h.press("/");
      expect(document.activeElement).toBe(h.$(".qx-search"));

      // a removable pill shows the query on boards without their own filter bar
      await h.type(h.$(".qx-search") as HTMLInputElement, "title");
      await h.click(h.railItem("My week"));
      const pill = h.byText(".qx-filterbar .qx-filter-pill", '"title" ×');
      await h.click(pill);
      expect(h.ctx.query).toBe("");
      expect(h.$(".qx-filterbar")).toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Search#Search fields]]
    it("matches the note, tags, list name and subtasks, ignoring case", async () => {
      const h = await setup({
        files: {
          Home: "- [ ] Call bank\n  > ask about invoice\n- [ ] Pay #invoices\n- [ ] Taxes\n  - [ ] Send invoice\n- [ ] Unrelated",
          Invoices: "- [ ] Review",
        },
        settings: { defaultSection: "all" },
      });
      await h.type(h.$(".qx-search") as HTMLInputElement, "INVOICE");
      expect(h.titles().filter((t) => t !== "Send invoice")).toEqual(["Call bank", "Pay", "Taxes", "Review"]);
    });

    // @tg: verifies:: [[openspec:main-view#Search#List name on every board]]
    it.each(["all", "day", "week", "month", "matrix", "schedule"] as const)("finds a task by its list's name in %s", async (section) => {
      const h = await setup({ files: { Work: "- [ ] Report 📅 2026-12-05", Home: "- [ ] Rest 📅 2026-12-05" } });
      h.ctx.setSection(section);
      await settle();
      expect(h.board.textContent).toContain("Rest");
      await h.type(h.$(".qx-search") as HTMLInputElement, "work");
      expect(h.board.textContent).toContain("Report");
      expect(h.board.textContent).not.toContain("Rest");
      expect(h.$$(".qx-other-matches:not(.qx-matching-lists) .qx-other-match-title")).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:main-view#Search#Clear the search]]
    it("clears the search with × and shows all tasks again", async () => {
      const h = await setup({ files: { Home: "- [ ] Send invoice\n- [ ] Other" }, settings: { defaultSection: "all" } });
      const search = h.$(".qx-search") as HTMLInputElement;
      await h.type(search, "invoice");
      expect(h.titles()).toEqual(["Send invoice"]);
      expect(h.$(".qx-search-clear")!.classList).not.toContain("qx-hidden");
      await h.click(h.$(".qx-search-clear")!);
      expect(h.ctx.query).toBe("");
      expect((h.$(".qx-search") as HTMLInputElement).value).toBe("");
      expect(h.titles()).toEqual(["Send invoice", "Other"]);
    });

    // @tg: verifies:: [[openspec:main-view#Search#Focus with slash]]
    it("focuses the search box when / is pressed", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      h.root.focus();
      await h.press("/", {}, h.root);
      expect(document.activeElement).toBe(h.$(".qx-search"));
    });

    describe("Ctrl+F", () => {
      /** Press Ctrl+F the way Obsidian's keymap hands it to the view's Scope; whether the view claimed the key */
      const ctrlF = async (h: Harness, init: KeyboardEventInit = {}) => {
        const ev = new KeyboardEvent("keydown", { key: "f", ctrlKey: true, bubbles: true, cancelable: true, ...init });
        const claimed = claims(h.view.scope!, ev);
        await settle();
        return claimed;
      };
      const box = (h: Harness) => h.$(".qx-header .qx-search") as HTMLInputElement;

      // @tg: verifies:: [[openspec:main-view#Focusing the search with Ctrl+F#Focus with Ctrl+F]]
      it.each(["all", "matrix", "memos", "goals", "deleted", "activity"] as const)("focuses the search box in %s and selects its text", async (section) => {
        const h = await setup({ files: { Home: "- [ ] a" } });
        h.ctx.setSection(section);
        await settle();
        await h.type(box(h), "abc");
        h.root.focus();
        expect(await ctrlF(h)).toBe(true);
        expect(document.activeElement).toBe(box(h));
        expect([box(h).selectionStart, box(h).selectionEnd]).toEqual([0, 3]);
      });

      // @tg: verifies:: [[openspec:main-view#Focusing the search with Ctrl+F#From a text field]]
      it("moves the focus from a text field of the details to the search box", async () => {
        const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
        await h.click(h.row("a"));
        const title = h.$(".qx-detail textarea, .qx-detail input")!;
        title.focus();
        expect(document.activeElement).toBe(title);
        expect(await ctrlF(h)).toBe(true);
        expect(document.activeElement).toBe(box(h));
      });

      // @tg: verifies:: [[openspec:main-view#Focusing the search with Ctrl+F#From a field with open suggestions]]
      it("works from a field whose open suggestion list keeps the key from the view's Scope", async () => {
        const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
        await h.click(h.row("a"));
        const list = h.$(".qx-detail-list-input")!;
        list.focus();
        await settle();
        expect(list.classList).toContain("is-suggesting");
        await h.press("f", { ctrl: true }, list);
        expect(document.activeElement).toBe(box(h));
        expect(list.classList).not.toContain("is-suggesting");
      });

      // @tg: verifies:: [[openspec:main-view#Focusing the search with Ctrl+F#No search box]]
      it("leaves the key to Obsidian in Statistics, under What now? and while composing text", async () => {
        const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
        h.root.focus();
        expect(await ctrlF(h, { isComposing: true })).toBe(false);
        await h.press("w", {}, h.root);
        expect(h.ctx.whatNow).toBeTruthy();
        expect(await ctrlF(h)).toBe(false);
        await h.press("Escape", {}, h.root);
        h.ctx.setSection("stats");
        await settle();
        expect(await ctrlF(h)).toBe(false);
      });
    });

    // Fails on the current implementation: typing in the header's search box only redraws the board, so the
    // filter banner with the query pill appears only after the next full redraw (e.g. switching sections).
    // @tg: verifies:: [[openspec:main-view#Search#Query pill]]
    it("shows the query as a pill in My day that clears the search when clicked", async () => {
      const h = await setup({ files: { Home: "- [ ] Send invoice 📅 2026-12-05\n- [ ] Other 📅 2026-12-05" } });
      await h.type(h.$(".qx-search") as HTMLInputElement, "invoice");
      expect(h.titles(h.$(".qx-day-card-body")!)).toEqual(["Send invoice"]);
      await h.click(h.byText(".qx-filterbar .qx-filter-pill", '"invoice" ×'));
      expect(h.ctx.query).toBe("");
      expect(h.titles(h.$(".qx-day-card-body")!)).toEqual(["Send invoice", "Other"]);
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
    it("toggles from chips and pills, switches Memos to All, and shows a pill and a clear button", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, settings: { defaultSection: "memo" } });
      await h.click(h.railItem("x"));
      expect(h.$(".qx-title")?.textContent).toBe("All");
      expect(h.titles()).toEqual(["a"]);
      // clicking the same tag again clears it
      await h.click(h.railItem("x"));
      expect(h.titles()).toEqual(["a", "b"]);

      await h.click(h.railItem("My day"));
      await h.click(h.$(".qx-task-tag", h.row("a"))!);
      expect(h.titles()).toEqual(["a"]);
      expect(h.byText(".qx-filterbar .qx-filter-pill", "x ×")).toBeTruthy();
      expect(h.$(".qx-rail-tag-clear")).not.toBeNull();
      await h.click(h.$(".qx-rail-tag-clear")!);
      expect(h.titles().sort()).toEqual(["a", "b"]);

      await h.click(h.railItem("x"));
      await h.click(h.railItem("Memos"));
      await h.click(h.railItem("x")); // clear
      await h.click(h.railItem("x")); // set again while in Memos
      expect(h.$(".qx-title")?.textContent).toBe("All");
    });

    // @tg: verifies:: [[openspec:main-view#Tag filter#Tag chip on a task]]
    it("filters the boards by the tag chip clicked on a task", async () => {
      const h = await setup({ files: { Home: "- [ ] a #project\n- [ ] b", Work: "- [ ] c #project" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-task-tag", h.row("a"))!);
      expect(h.ctx.activeTag).toBe("project");
      expect(h.titles()).toEqual(["a", "c"]);
      await h.click(h.railItem("Matrix"));
      expect(h.titles().sort()).toEqual(["a", "c"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Tags in different cases#Filter by a tag in different cases]]
    it("filters by a tag whatever its case", async () => {
      const h = await setup({ files: { Home: "- [ ] a #Work\n- [ ] b #work\n- [ ] c #work\n- [ ] d" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-task-tag", h.row("a"))!);
      expect(h.titles()).toEqual(["a", "b", "c"]);
      expect(h.ctx.activeTag).toBe("work");
      await h.click(h.railItem("work"));
      expect(h.ctx.activeTag).toBeNull();
      expect(h.titles()).toEqual(["a", "b", "c", "d"]);
    });

    // @tg: verifies:: [[openspec:main-view#Tag filter#Click the same tag again]]
    it("clears the tag filter when the same tag is clicked again in the sidebar", async () => {
      const h = await setup({ files: { Home: "- [ ] a #project\n- [ ] b" }, settings: { defaultSection: "all" } });
      await h.click(h.railItem("project"));
      expect(h.titles()).toEqual(["a"]);
      await h.click(h.railItem("project"));
      expect(h.ctx.activeTag).toBeNull();
      expect(h.titles()).toEqual(["a", "b"]);
    });

    // @tg: verifies:: [[openspec:main-view#Tag filter#Tag from Memos switches to All]]
    it("switches from Memos to All when a tag is clicked in the sidebar", async () => {
      const h = await setup({ files: { Home: "- [ ] a #project\n- [ ] b" }, settings: { defaultSection: "memos" } });
      await h.click(h.railItem("project"));
      expect(h.$(".qx-title")?.textContent).toBe("All");
      expect(h.railItem("All").classList).toContain("is-active");
      expect(h.titles()).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:main-view#Tag filter#Tag from Statistics stays in Statistics]]
    it("stays in Statistics when a tag is clicked in the sidebar there, and shows its pill", async () => {
      const h = await setup({ files: { Home: "- [ ] a #project\n- [ ] b" }, settings: { defaultSection: "stats" } });
      await h.click(h.railItem("project"));
      expect(h.ctx.section).toBe("stats");
      expect(h.$(".qx-stats")).not.toBeNull();
      expect(h.byText(".qx-filterbar .qx-filter-pill", "project ×")).toBeTruthy();
    });

    // @tg: verifies:: [[openspec:main-view#Tag filter#Tag pill and clear button]]
    it.each(["pill", "clear button"])("shows a tag pill and a clear button in My day, and clears the filter with the %s", async (how) => {
      const h = await setup({ files: { Home: "- [ ] a #project 📅 2026-12-05\n- [ ] b 📅 2026-12-05" } });
      await h.click(h.railItem("project"));
      expect(h.titles(h.$(".qx-day-card-body")!)).toEqual(["a"]);
      const pill = h.byText(".qx-filterbar .qx-filter-pill", "project ×");
      const clear = h.$(".qx-rail-tag-clear")!;
      expect(clear).not.toBeNull();
      await h.click(how === "pill" ? pill : clear);
      expect(h.ctx.activeTag).toBeNull();
      expect(h.titles(h.$(".qx-day-card-body")!)).toEqual(["a", "b"]);
      expect(h.$(".qx-rail-tag-clear")).toBeNull();
    });
  });

  describe("list filter", () => {
    const FILES = {
      Home: "- [ ] a #x 📅 2026-12-05\n- [ ] b 📅 2026-12-05",
      Work: "- [ ] c #x 📅 2026-12-05\n- [ ] d 📅 2026-12-06",
    };

    // @tg: verifies:: [[openspec:main-view#List filter#List name after the tags]]
    it.each(["day", "week", "month"])("names the list after the tags in %s, but not in All", async (section) => {
      const h = await setup({ files: FILES, settings: { defaultSection: section as never } });
      const meta = h.$(".qx-task-meta", h.row("a"))!;
      expect([...meta.children].map((el) => el.className.split(" ")[0])).toEqual(expect.arrayContaining(["qx-task-tag", "qx-task-list"]));
      const parts = [...meta.children].map((el) => el.textContent);
      expect(parts.indexOf("Home")).toBe(parts.indexOf("#x") + 1);
      await h.click(h.railItem("All"));
      expect(h.$(".qx-task-list", h.row("a"))).toBeNull();
      expect(h.$(".qx-task-tag", h.row("a"))).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#List filter#List name in Matrix, Recurring and Waiting for]]
    it.each(["matrix", "recurring", "waiting"])("names the list in %s and filters by it on a click", async (section) => {
      const files = { Home: "- [ ] a #x 🔁 every day [waiting::Bob]\n- [ ] p\n  - [ ] s [waiting::Bob]", Work: "- [ ] b 🔁 every day [waiting::Bob]" };
      const h = await setup({ files, settings: { defaultSection: section as never } });
      const parts = [...h.$(".qx-task-meta", h.row("a"))!.children].map((el) => el.textContent);
      expect(parts.indexOf("Home")).toBe(parts.indexOf("#x") + 1);
      if (section === "waiting") expect(text(h.$(".qx-task-list", h.row("s")))).toBe("Home");
      await h.click(h.$(".qx-task-list", h.row("a"))!);
      expect(h.titles()).toContain("a");
      expect(h.titles()).not.toContain("b");
    });

    // @tg: verifies:: [[openspec:main-view#List filter]]
    it("shows no list name on subtasks or completed tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n\t- [ ] sub\n- [x] done 📅 2026-12-05 ✅ 2026-12-05" }, settings: { hideDoneByView: { tasks: true, plan: false, month: true }, defaultSection: "week" } });
      expect(h.$(".qx-task-list", h.row("a"))).not.toBeNull();
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      expect(h.$(".qx-task-list", h.row("sub"))).toBeNull();
      expect(h.$(".qx-task-list", h.row("done"))).toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#List filter#Filter by list]]
    it("filters all boards to the clicked list", async () => {
      const h = await setup({ files: FILES, settings: { defaultSection: "week" } });
      await h.click(h.$(".qx-task-list", h.row("c"))!);
      expect(h.ctx.filters).toEqual([{ kind: "list", value: "Work", negated: false }]);
      expect(h.titles().sort()).toEqual(["c", "d"]);
      // The click filters, it doesn't open the task
      expect(h.detail).toBeNull();
      await h.click(h.railItem("All"));
      expect(h.titles()).toEqual(["c", "d"]);
      await h.click(h.railItem("Matrix"));
      expect(h.titles().sort()).toEqual(["c", "d"]);
    });

    // @tg: verifies:: [[openspec:main-view#List filter#Filter by list]]
    it("filters the shelved tasks card by the list too", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] s1 [shelved::yes]", Work: "- [ ] s2 [shelved::yes]" } });
      expect(h.titles().sort()).toEqual(["a", "s1", "s2"]);
      await h.click(h.$(".qx-task-list", h.row("s2"))!);
      expect(h.titles()).toEqual(["s2"]);
    });

    // @tg: verifies:: [[openspec:main-view#List filter#Click the list again]]
    it("clears the list filter when the list is clicked again", async () => {
      const h = await setup({ files: FILES });
      await h.click(h.$(".qx-task-list", h.row("c"))!);
      expect(h.titles()).toEqual(["c", "d"]);
      await h.click(h.$(".qx-task-list", h.row("c"))!);
      expect(h.ctx.filters).toEqual([]);
      expect(h.titles().sort()).toEqual(["a", "b", "c", "d"]);
    });

    // @tg: verifies:: [[openspec:main-view#List filter]]
    it("replaces a tag filter with the clicked list", async () => {
      const h = await setup({ files: FILES });
      await h.click(h.$(".qx-task-tag", h.row("a"))!);
      expect(h.titles().sort()).toEqual(["a", "c"]);
      await h.click(h.$(".qx-task-list", h.row("c"))!);
      expect(h.ctx.filters).toEqual([{ kind: "list", value: "Work", negated: false }]);
      expect(h.titles()).toEqual(["c", "d"]);
    });

    // @tg: verifies:: [[openspec:main-view#List filter#New task in the filtered list]]
    it("presets the filtered list in New task", async () => {
      const h = await setup({ files: FILES, settings: { defaultSection: "week" } });
      await h.click(h.$(".qx-task-list", h.row("c"))!);
      h.root.focus();
      await h.press("n", {}, h.root);
      expect((h.modal.contentEl.querySelector(".qx-field-list") as HTMLSelectElement).value).toBe("Work");
    });
  });

  describe("filtering from a task row", () => {
    const FILES = {
      Home: "- [ ] a #x 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] parent 📅 2026-12-05\n\t- [ ] child #x",
      Work: "- [ ] c 📅 2026-12-05",
    };
    const NEG_X = { kind: "tag", value: "x", negated: true };

    describe("with Shift", () => {
      const SHIFT_FILES = {
        Home: "- [ ] h1 #x 📅 2026-12-05\n- [ ] h2 #y 📅 2026-12-05",
        Work: "- [ ] w1 #x 📅 2026-12-05\n- [ ] w2 📅 2026-12-05",
        Errands: "- [ ] e1 #x 📅 2026-12-05",
      };
      const tag = (v: string, negated = false) => ({ kind: "tag", value: v, negated });
      const list = (v: string, negated = false) => ({ kind: "list", value: v, negated });
      const chip = (h: Awaited<ReturnType<typeof setup>>, row: string, sel = ".qx-task-tag") => h.$(sel, h.row(row))!;

      // @tg: verifies:: [[openspec:main-view#Filtering from a task row#Add a filter with Shift]]
      it("adds a filter to the active ones", async () => {
        const h = await setup({ files: SHIFT_FILES });
        await h.click(chip(h, "h1"));
        await h.click(chip(h, "w1", ".qx-task-list"), { shiftKey: true });
        expect(h.ctx.filters).toEqual([tag("x"), list("Work")]);
        expect(h.titles()).toEqual(["w1"]);
        expect(h.$$(".qx-filterbar .qx-filter-pill").map((el) => text(el))).toEqual(["x ×", "Work ×"]);
        expect(h.detail).toBeNull();
      });

      // @tg: verifies:: [[openspec:main-view#Filtering from a task row#Remove a filter with Shift]]
      it("removes an active filter", async () => {
        const h = await setup({ files: SHIFT_FILES });
        h.ctx.filters = [tag("x"), list("Work")];
        await settle();
        await h.click(chip(h, "w1"), { shiftKey: true });
        expect(h.ctx.filters).toEqual([list("Work")]);
        expect(h.titles()).toEqual(["w1", "w2"]);
      });

      // @tg: verifies:: [[openspec:main-view#Filtering from a task row#A click replaces the filters]]
      it("replaces the active filters on a click without Shift", async () => {
        const h = await setup({ files: SHIFT_FILES });
        h.ctx.filters = [tag("x"), list("Home")];
        await settle();
        await h.click(chip(h, "h1", ".qx-task-list"));
        expect(h.ctx.filters).toEqual([list("Home")]);
        await h.click(chip(h, "h2"));
        expect(h.ctx.filters).toEqual([tag("y")]);
        expect(h.titles()).toEqual(["h2"]);
      });

      // @tg: verifies:: [[openspec:main-view#Filtering from a task row#Ctrl+Shift+click adds a negative filter]]
      // @tg: verifies:: [[openspec:main-view#Filtering from a task row#Ctrl+Shift+click replaces the positive filter]]
      it("adds a negative filter with Ctrl+Shift, replacing the positive one", async () => {
        const h = await setup({ files: SHIFT_FILES });
        await h.click(chip(h, "w1", ".qx-task-list"));
        await h.click(chip(h, "w1"), { shiftKey: true, ctrlKey: true });
        expect(h.ctx.filters).toEqual([list("Work"), tag("x", true)]);
        expect(h.titles()).toEqual(["w2"]);
        await h.click(h.byText(".qx-filterbar .qx-filter-pill", "-x ×"));
        await h.click(chip(h, "w1"), { shiftKey: true });
        expect(h.ctx.filters).toEqual([list("Work"), tag("x")]);
        await h.click(chip(h, "w1"), { shiftKey: true, ctrlKey: true });
        expect(h.ctx.filters).toEqual([list("Work"), tag("x", true)]);
        expect(h.$$(".qx-filterbar .qx-filter-pill").map((el) => text(el))).toEqual(["Work ×", "-x ×"]);
      });

      // @tg: verifies:: [[openspec:main-view#Filtering from a task row#Several lists]]
      it("shows the tasks of any of the lists filtered for, with all of the tags filtered for", async () => {
        const h = await setup({ files: SHIFT_FILES });
        h.ctx.filters = [list("Home"), list("Work")];
        await settle();
        expect(h.titles().sort()).toEqual(["h1", "h2", "w1", "w2"]);
        await h.click(chip(h, "h1"), { shiftKey: true });
        expect(h.titles().sort()).toEqual(["h1", "w1"]);
        h.ctx.filters = [...h.ctx.filters, tag("y")];
        await settle();
        expect(h.titles()).toEqual([]);
      });

      // @tg: verifies:: [[openspec:main-view#Filtering from a task row]]
      it("doesn't select text on Shift+click", async () => {
        const h = await setup({ files: SHIFT_FILES });
        const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, shiftKey: true });
        chip(h, "h1").dispatchEvent(down);
        expect(down.defaultPrevented).toBe(true);
        const plain = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
        chip(h, "h1").dispatchEvent(plain);
        expect(plain.defaultPrevented).toBe(false);
      });
    });

    // @tg: verifies:: [[openspec:main-view#Filtering from a task row#Exclude a tag]]
    it("hides the tasks tagged with a Ctrl+clicked tag, but not those with only a tagged subtask", async () => {
      const h = await setup({ files: FILES });
      await h.click(h.$(".qx-task-tag", h.row("a"))!, { ctrlKey: true });
      expect(h.ctx.filters).toEqual([NEG_X]);
      expect(h.titles().filter((t) => t !== "child").sort()).toEqual(["b", "c", "parent"]);
      const pill = h.byText(".qx-filterbar .qx-filter-pill", "-x ×");
      expect(pill.classList).toContain("is-negated");
      expect(h.detail).toBeNull();
      // The sidebar's tag entry is not active but marked as hidden
      expect(h.railItem("-x").classList).not.toContain("is-active");
      expect(h.railItem("-x").classList).toContain("is-negated");
    });

    // @tg: verifies:: [[openspec:main-view#Filtering from a task row#Exclude a list]]
    it("hides the tasks of a Ctrl+clicked list", async () => {
      const h = await setup({ files: FILES });
      await h.click(h.$(".qx-task-list", h.row("c"))!, { ctrlKey: true });
      expect(h.ctx.filters).toEqual([{ kind: "list", value: "Work", negated: true }]);
      expect(h.titles().filter((t) => t !== "child").sort()).toEqual(["a", "b", "parent"]);
      expect(h.byText(".qx-filterbar .qx-filter-pill", "-Work ×")).toBeTruthy();
      // The negative list filter applies to every board
      await h.click(h.railItem("All"));
      expect(h.titles().filter((t) => t !== "child")).toEqual(["a", "b", "parent"]);
    });

    // @tg: verifies:: [[openspec:main-view#Filtering from a task row#Tooltips]]
    it("tells what a click on a tag or list shows, with and without Ctrl", async () => {
      const h = await setup({ files: FILES });
      const tag = h.$(".qx-task-tag", h.row("a"))!;
      const list = h.$(".qx-task-list", h.row("a"))!;
      expect(tag.getAttribute("aria-label")).toBe("Show only tasks tagged with #x");
      expect(list.getAttribute("aria-label")).toBe("Show only tasks from Home");
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Control", ctrlKey: true }));
      await settle();
      expect(tag.getAttribute("aria-label")).toBe("Show only tasks not tagged with #x");
      expect(list.getAttribute("aria-label")).toBe("Show only tasks not from Home");
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "Control" }));
      await settle();
      expect(tag.getAttribute("aria-label")).toBe("Show only tasks tagged with #x");
    });

    // @tg: verifies:: [[openspec:main-view#Filtering from a task row#Cmd on macOS]]
    it("negates with Cmd like with Ctrl", async () => {
      const h = await setup({ files: FILES });
      await h.click(h.$(".qx-task-tag", h.row("a"))!, { metaKey: true });
      expect(h.ctx.filters).toEqual([NEG_X]);
    });

    // @tg: verifies:: [[openspec:main-view#Filtering from a task row]]
    it("replaces a negative filter with the positive one on a plain click, and clears the only filter on a second Ctrl+click", async () => {
      const h = await setup({ files: FILES });
      const tag = () => h.$(".qx-task-tag", h.row("a"))!;
      await h.click(tag(), { ctrlKey: true });
      await h.click(h.$(".qx-filterbar .qx-filter-pill")!);
      await h.click(tag());
      expect(h.ctx.filters).toEqual([{ kind: "tag", value: "x", negated: false }]);
      await h.click(tag(), { ctrlKey: true });
      expect(h.ctx.filters).toEqual([NEG_X]);
      // `a` is hidden now: Ctrl+click the tag of the subtask, the only filter, to clear it
      await h.click(h.$(".qx-chevron", h.row("parent"))!);
      await h.click(h.$(".qx-task-tag", h.row("child"))!, { ctrlKey: true });
      expect(h.ctx.filters).toEqual([]);
    });

    // @tg: verifies:: [[openspec:main-view#Filtering from a task row#Red while Ctrl is held]]
    it("marks the tags and lists of the rows red while Ctrl is held", async () => {
      const h = await setup({ files: FILES, width: 1200 });
      const tag = h.$(".qx-task-tag", h.row("a"))!;
      const list = h.$(".qx-task-list", h.row("a"))!;
      expect(tag.classList).not.toContain("is-negating");
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Control", ctrlKey: true }));
      await settle();
      expect(tag.classList).toContain("is-negating");
      expect(list.classList).toContain("is-negating");
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "Control" }));
      await settle();
      expect(tag.classList).not.toContain("is-negating");
      // Ctrl pressed while another window had the focus: the pointer entering the chip tells
      tag.dispatchEvent(new MouseEvent("mouseenter", { ctrlKey: true }));
      await settle();
      expect(tag.classList).toContain("is-negating");
      window.dispatchEvent(new Event("blur"));
      await settle();
      expect(tag.classList).not.toContain("is-negating");
      // The hover color of a negating chip is red, the theme color otherwise
      const rules = [...document.styleSheets].flatMap((sh) => [...sh.cssRules]) as CSSStyleRule[];
      const color = (sel: string) => rules.filter((r) => r.selectorText?.split(/,\s*/).includes(sel)).map((r) => r.style.color);
      expect(color(".qx-root .qx-task .qx-task-tag.is-negating:hover")).toEqual(["var(--qx-red)"]);
      expect(color(".qx-root .qx-task .qx-task-list.is-negating:hover")).toEqual(["var(--qx-red)"]);
      expect(color(".qx-root .qx-task .qx-task-tag:hover")).toContain("var(--qx-primary)");
    });
  });

  describe("filter pills", () => {
    // @tg: verifies:: [[openspec:main-view#Filter pills#Pill per filter]]
    it("shows a removable pill per filter and removes only the clicked one", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x 📅 2026-12-05", Work: "- [ ] c #x 📅 2026-12-05\n- [ ] d 📅 2026-12-05" } });
      h.ctx.filters = [
        { kind: "tag", value: "x", negated: false },
        { kind: "list", value: "Work", negated: false },
      ];
      await settle();
      expect(h.titles()).toEqual(["c"]);
      expect(h.$$(".qx-filterbar .qx-filter-pill").map((el) => text(el))).toEqual(["x ×", "Work ×"]);
      await h.click(h.byText(".qx-filterbar .qx-filter-pill", "Work ×"));
      expect(h.ctx.filters).toEqual([{ kind: "tag", value: "x", negated: false }]);
      expect(h.titles().sort()).toEqual(["a", "c"]);
    });

    // @tg: verifies:: [[openspec:main-view#Filter pills#Icons of the pills]]
    // @tg: verifies:: [[openspec:main-view#Filter pills#Colors of the pills]]
    it("shows with an icon and a class for the color what a pill filters by", async () => {
      const h = await setup({
        files: { Home: "- [ ] report a 📅 2026-12-05", Work: "- [ ] c 📅 2026-12-05" },
        settings: { contexts: [{ name: "Office", tags: [{ tag: "office", includeSubtags: true }], color: "blue", icon: "briefcase" }], activeContext: "Office" },
      });
      h.ctx.filters = [
        { kind: "tag", value: "x", negated: true },
        { kind: "list", value: "Work", negated: false },
      ];
      h.ctx.query = "report";
      await settle();
      const pills = h.$$(".qx-filterbar .qx-filter-pill");
      expect(pills.map((el) => [text(el), h.$(".qx-filter-ic", el)?.dataset.icon])).toEqual([
        ["Office ×", "shapes"],
        ["-x ×", "hash"],
        ["Work ×", "folder-open"],
        ['"report" ×', "search"],
      ]);
      expect(pills.map((el) => ["context", "tag", "list", "query"].filter((k) => el.classList.contains(`qx-filter-${k}`)))).toEqual([["context"], ["tag"], ["list"], ["query"]]);
      expect(pills.map((el) => el.classList.contains("is-negated"))).toEqual([false, true, false, false]);
    });

    // @tg: verifies:: [[openspec:main-view#Filter pills#Pill tooltips]]
    it("tells which filter a pill removes", async () => {
      const h = await setup({ files: { Home: "- [ ] report a 📅 2026-12-05", Work: "- [ ] c 📅 2026-12-05" } });
      h.ctx.filters = [
        { kind: "tag", value: "x", negated: true },
        { kind: "list", value: "Work", negated: false },
      ];
      h.ctx.query = "report";
      await settle();
      expect(h.$$(".qx-filterbar .qx-filter-pill").map((el) => [text(el), el.getAttribute("aria-label")])).toEqual([
        ["-x ×", "Remove '-#x' filter"],
        ["Work ×", "Remove 'Work' filter"],
        ['"report" ×', "Remove 'report' filter"],
      ]);
    });

    // @tg: verifies:: [[openspec:main-view#Filter pills#Tooltip of an active tag pill]]
    it("gives the active tag pill of the list boards a tooltip", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x\n- [ ] b #y" }, settings: { defaultSection: "all" } });
      await h.click(h.byText(".qx-filter-pill", "x"));
      expect(h.byText(".qx-filter-pill", "x").getAttribute("aria-label")).toBe("Remove '#x' filter");
      expect(h.byText(".qx-filter-pill", "y").getAttribute("aria-label")).toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Filter pills#List pill in the list boards]]
    it("follows the tag pills with pills for the other filters in the list boards", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x", Work: "- [ ] c" }, settings: { defaultSection: "all" } });
      h.ctx.filters = [{ kind: "list", value: "Work", negated: false }];
      await settle();
      const pills = h.$$(".qx-filterbar .qx-filter-pill").map((el) => text(el));
      expect(pills.slice(-2)).toEqual(["x", "Work ×"]);
      expect(h.titles()).toEqual(["c"]);
      await h.click(h.byText(".qx-filterbar .qx-filter-pill", "Work ×"));
      expect(h.ctx.filters).toEqual([]);
      expect(h.titles()).toEqual(["a", "c"]);
    });
  });

  describe("list pill menu", () => {
    const x = { kind: "tag", value: "x", negated: false } as const;
    const work = (negated = false) => ({ kind: "list", value: "Work", negated }) as const;
    const files = { Home: "- [ ] a #x 📅 2026-12-05", Work: "- [ ] c #x 📅 2026-12-05" };
    const pill = (h: Awaited<ReturnType<typeof setup>>, label: string) => h.byText(".qx-filterbar .qx-filter-pill", label);

    // @tg: verifies:: [[openspec:main-view#List pill menu#Entries of the list pill menu]]
    it.each(["day", "all", "matrix"])("opens the menu of the list name on a right-click in %s", async (defaultSection) => {
      const h = await setup({ files, settings: { defaultSection } });
      h.ctx.filters = [work()];
      await settle();
      await h.contextmenu(pill(h, "Work ×"));
      expect(h.menu.layout()).toEqual(["Work", "Add task", "---", "Modify filter", "Show tasks from this list", "Hide tasks from this list", "---", "Edit list", "Open list", "Open file"]);
      expect(h.menuItem("Show tasks from this list").checked).toBe(true);
      expect(h.ctx.filters).toEqual([work()]);
    });

    // @tg: verifies:: [[openspec:main-view#List pill menu#Turn a list filter around]]
    it("turns a negative filter around and keeps the others", async () => {
      const h = await setup({ files });
      h.ctx.filters = [x, work(true)];
      await settle();
      await h.contextmenu(pill(h, "-Work ×"));
      expect(h.menuItem("Hide tasks from this list").checked).toBe(true);
      await h.chooseMenu("Show tasks from this list");
      expect(h.ctx.filters).toEqual([x, work()]);
      expect(h.titles()).toEqual(["c"]);
    });

    // @tg: verifies:: [[openspec:main-view#List pill menu#Add task from a list pill]]
    it("prefills the list and what the board presets", async () => {
      const h = await setup({ files });
      h.ctx.filters = [work(true)];
      await settle();
      await h.contextmenu(pill(h, "-Work ×"));
      await h.chooseMenu("Add task");
      expect((h.modal as unknown as { opts: Record<string, unknown> }).opts).toMatchObject({ defaultList: "Work", dateStr: "2026-12-05" });
    });

    // @tg: verifies:: [[openspec:main-view#List pill menu#Long-press on a list pill]]
    it("opens on a long-press and keeps the filter", async () => {
      const h = await setup({ files, coarse: true });
      h.ctx.filters = [work()];
      await settle();
      pill(h, "Work ×").dispatchEvent(Object.assign(new Event("touchstart", { bubbles: true }), { touches: [{ clientX: 10, clientY: 10 }] }));
      await vi.advanceTimersByTimeAsync(600);
      expect(h.menu.titles().slice(0, 2)).toEqual(["Work", "Add task"]);
      expect(h.ctx.filters).toEqual([work()]);
    });

    // @tg: verifies:: [[openspec:main-view#List pill menu#Pill of a missing list]]
    it("opens no menu for a missing list or a goal", async () => {
      const h = await setup({ files });
      h.ctx.filters = [{ kind: "goal", value: "G", negated: false }, { ...work(), value: "Gone" }];
      await settle();
      await h.contextmenu(pill(h, "Gone ×"));
      await h.contextmenu(pill(h, "◎ G ×"));
      expect(Menu.last).toBeNull();
    });
  });

  describe("tag pill menu", () => {
    const x = (negated = false) => ({ kind: "tag", value: "x", negated }) as const;
    const work = { kind: "list", value: "Work", negated: false } as const;
    const files = { Home: "- [ ] a 📅 2026-12-05", Work: "- [ ] c #x 📅 2026-12-05\n- [ ] d 📅 2026-12-05" };
    const entries = ["#x", "---", "Modify filter", "Show tasks with this tag", "Hide tasks with this tag"];
    const pill = (h: Awaited<ReturnType<typeof setup>>, label: string) => h.byText(".qx-filterbar .qx-filter-pill", label);

    // @tg: verifies:: [[openspec:main-view#Tag pill menu#Entries of the tag pill menu]]
    it("opens a menu about the tag on a right-click", async () => {
      const h = await setup({ files });
      h.ctx.filters = [x(true)];
      await settle();
      await h.contextmenu(pill(h, "-x ×"));
      expect(h.menu.layout()).toEqual(entries);
      expect(h.menu.items.filter((i) => i.isLabel).map((i) => i.title)).toEqual(["#x", "Modify filter"]);
      expect(h.menuItem("Hide tasks with this tag").checked).toBe(true);
      expect(h.ctx.filters).toEqual([x(true)]);
    });

    // @tg: verifies:: [[openspec:main-view#Tag pill menu#Hide a most used tag]]
    it("opens on the pills of the most used tags and keeps the other filters", async () => {
      const h = await setup({ files, settings: { defaultSection: "all" } });
      h.ctx.filters = [work];
      await settle();
      await h.contextmenu(pill(h, "x"));
      expect(h.menu.layout()).toEqual(entries);
      expect(h.ctx.filters).toEqual([work]);
      await h.chooseMenu("Hide tasks with this tag");
      expect(h.ctx.filters).toEqual([work, x(true)]);
      expect(h.titles()).toEqual(["d"]);
    });

    // @tg: verifies:: [[openspec:main-view#Tag pill menu#Long-press on a tag pill]]
    it.each([["day", "x ×"], ["all", "x"]])("opens on a long-press in %s and keeps the filter", async (defaultSection, label) => {
      const h = await setup({ files, coarse: true, settings: { defaultSection } });
      h.ctx.filters = [x()];
      await settle();
      pill(h, label).dispatchEvent(Object.assign(new Event("touchstart", { bubbles: true }), { touches: [{ clientX: 10, clientY: 10 }] }));
      await vi.advanceTimersByTimeAsync(600);
      expect(h.menu.layout()).toEqual(entries);
      expect(h.ctx.filters).toEqual([x()]);
    });
  });

  describe("removing all filters", () => {
    const clearAll = (h: Awaited<ReturnType<typeof setup>>) => h.$(".qx-filterbar .qx-filter-clear-all") as HTMLButtonElement;

    // @tg: verifies:: [[openspec:main-view#Removing all filters#Remove all filters]]
    it("removes the tag and list filters and the search in My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x 📅 2026-12-05\n- [ ] report b 📅 2026-12-05", Work: "- [ ] c 📅 2026-12-05" } });
      h.ctx.filters = [
        { kind: "tag", value: "x", negated: false },
        { kind: "list", value: "Work", negated: true },
      ];
      h.ctx.query = "report";
      await settle();
      const btn = clearAll(h);
      expect(btn.previousElementSibling).toBeNull();
      expect(btn.disabled).toBe(false);
      expect(btn.getAttribute("aria-label")).toBe("Remove all filters");
      expect(h.$(".qx-filter-clear-idle", btn)!.dataset.icon).toBe("filter");
      expect(h.$(".qx-filter-clear-hover", btn)!.dataset.icon).toBe("filter-x");
      await h.click(btn);
      expect(h.ctx.filters).toEqual([]);
      expect(h.ctx.query).toBe("");
      expect(h.$(".qx-filterbar")).toBeNull();
      expect(h.titles().sort()).toEqual(["a", "c", "report b"]);
    });

    // @tg: verifies:: [[openspec:main-view#Removing all filters#List boards]]
    it("resets the quick filter of the list boards", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x [urgent::yes]\n- [ ] b" }, settings: { defaultSection: "all" } });
      await h.click(h.byText(".qx-filter-pill", "Urgent"));
      h.ctx.activeTag = "x";
      await settle();
      expect(h.titles()).toEqual(["a"]);
      await h.click(clearAll(h));
      expect(h.ctx.quickFilter).toBe("all");
      expect(h.ctx.filters).toEqual([]);
      expect(h.byText(".qx-filter-pill", "All").classList).toContain("is-active");
      expect(h.titles()).toEqual(["a", "b"]);
    });

    // @tg: verifies:: [[openspec:main-view#Removing all filters#Matrix]]
    it("resets the list and date filters of the matrix", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05", Work: "- [ ] b 📅 2026-12-05\n- [ ] c" }, settings: { defaultSection: "matrix" } });
      await h.change(h.$(".qx-quad-filter-sel") as HTMLSelectElement, "Work");
      await h.click(h.byText(".qx-quad-filterbar .qx-filter-pill", "Today"));
      expect(h.titles()).toEqual(["b"]);
      expect(clearAll(h).nextElementSibling?.classList).toContain("qx-quad-filter-sel");
      await h.click(clearAll(h));
      expect(h.ctx.quadListFilter).toBe("");
      expect(h.ctx.quadDateFilter).toBe("all");
      expect(h.titles().sort()).toEqual(["a", "b", "c"]);
    });

    // @tg: verifies:: [[openspec:main-view#Removing all filters#Nothing to remove]]
    it("is disabled while there is nothing to remove", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x" }, settings: { defaultSection: "all" }, width: 1200 });
      expect(clearAll(h).disabled).toBe(true);
      // Not hovered: the filter icon, not the "remove filters" one. Both lie in the same grid cell and only their
      // visibility changes, so the icon doesn't shift on hover
      const idle = css(h.$(".qx-filter-clear-idle", clearAll(h))!);
      const hover = css(h.$(".qx-filter-clear-hover", clearAll(h))!);
      expect(css(clearAll(h)).display).toMatch(/grid$/);
      expect([idle.visibility, hover.visibility]).toEqual(["visible", "hidden"]);
      expect([idle.display, hover.display]).toEqual(["flex", "flex"]);
      expect([idle.gridArea, hover.gridArea]).toEqual([idle.gridArea, idle.gridArea]);
      expect(clearAll(h).getAttribute("aria-label")).toBeNull();
      await h.click(h.byText(".qx-filter-pill", "x"));
      expect(clearAll(h).disabled).toBe(false);
    });
  });

  describe("filter bar overlay", () => {
    /** Resize observers that run when the test says so (jsdom has none) */
    class FakeResizeObserver {
      static all: FakeResizeObserver[] = [];
      constructor(readonly cb: () => void) {
        FakeResizeObserver.all.push(this);
      }
      observe() {}
      disconnect() {
        FakeResizeObserver.all = FakeResizeObserver.all.filter((o) => o !== this);
      }
    }

    /** Open the view with a filter bar whose height is `bar.h`, and a board whose scroll position can be set */
    async function setupOverlay() {
      FakeResizeObserver.all = [];
      vi.stubGlobal("ResizeObserver", FakeResizeObserver);
      const h = await setup({
        files: { Home: Array.from({ length: 30 }, (_, i) => `- [ ] t${i} #x 📅 2026-12-05`).join("\n") },
        width: 1200,
      });
      vi.unstubAllGlobals();
      // Obsidian defines the scrollbar's width, which the boards' padding uses
      document.body.style.setProperty("--scrollbar-width", "12px");
      const bar = { h: 0 };
      const overlay = h.$(".qx-filterbar-overlay")!;
      Object.defineProperty(overlay, "offsetHeight", { get: () => bar.h });
      let top = 0;
      Object.defineProperty(h.board, "scrollTop", { get: () => top, set: (v: number) => (top = Math.max(0, v)) });
      const resize = async (height: number) => {
        bar.h = height;
        for (const o of FakeResizeObserver.all) o.cb();
        await settle();
      };
      return { h, resize, overlay };
    }

    // @tg: verifies:: [[openspec:main-view#Filter bar overlay]]
    // @tg: verifies:: [[openspec:main-view#Filter bar overlay#Usable with the drawer open]]
    it("lies over the top of the board, between the drawer's backdrop and the drawer", async () => {
      const { h, overlay } = await setupOverlay();
      await h.click(h.$(".qx-task-tag", h.row("t0"))!);
      expect(h.$(".qx-filterbar")!.parentElement).toBe(overlay);
      expect(overlay.parentElement).toBe(h.$(".qx-body"));
      expect(overlay.nextElementSibling).toBe(h.board);
      expect(css(overlay).position).toBe("absolute");
      await h.click(h.row("t0"));
      const z = (sel: string) => Number(css(h.$(sel)!).zIndex);
      expect(z(".qx-filterbar-overlay")).toBeGreaterThan(z(".qx-drawer-backdrop"));
      expect(z(".qx-filterbar-overlay")).toBeLessThan(z(".qx-detail"));
    });

    // @tg: verifies:: [[openspec:main-view#Filter bar overlay#At the top]]
    it("pads the board by the bar's height, so the first task is below it at the top", async () => {
      const { h, resize } = await setupOverlay();
      const body = h.$(".qx-body")!;
      expect(body.style.getPropertyValue("--qx-filterbar-h")).toBe("");
      expect(css(h.board).paddingTop).toBe("14px");
      await h.click(h.$(".qx-task-tag", h.row("t0"))!);
      await resize(32);
      expect(body.style.getPropertyValue("--qx-filterbar-h")).toBe("32px");
      expect(h.board.scrollTop).toBe(0);
      // The board's own padding (14px) plus the bar
      expect(css(h.board).paddingTop).toBe("46px");
    });

    // @tg: verifies:: [[openspec:main-view#Filter bar overlay#Scrolled down]]
    it("scrolls a scrolled board along with the bar's height, so the tasks on screen stay put", async () => {
      const { h, resize } = await setupOverlay();
      h.board.scrollTop = 300;
      await h.click(h.$(".qx-task-tag", h.row("t0"))!);
      await resize(32);
      expect(h.board.scrollTop).toBe(332);
      // A second row of pills
      await resize(60);
      expect(h.board.scrollTop).toBe(360);
      await h.click(h.$(".qx-filterbar .qx-filter-pill")!);
      await resize(0);
      expect(h.board.scrollTop).toBe(300);
      expect(h.$(".qx-body")!.style.getPropertyValue("--qx-filterbar-h")).toBe("0px");
    });
  });

  describe("keyboard shortcuts", () => {
    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Select the next task]]
    it("opens the first visible task in the drawer on ↓ with nothing selected", async () => {
      const h = await setup({ files: { Home: "- [ ] first 📅 2026-12-05\n- [ ] second 📅 2026-12-05" } });
      h.root.focus();
      await h.press("ArrowDown");
      expect((h.$(".qx-detail .qx-detail-title") as HTMLTextAreaElement).value).toBe("first");
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts]]
    it("handles N, ↑/↓ with wrap-around, Space and Ctrl+Z, but not while typing in a field or composing", async () => {
      const h = await setup({ files: { Home: "- [ ] first 📅 2026-12-05\n- [ ] second 📅 2026-12-05" } });
      const titleInDrawer = () => (h.$(".qx-detail .qx-detail-title") as HTMLTextAreaElement | null)?.value;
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
      const search = h.$(".qx-search") as HTMLInputElement;
      search.focus();
      await h.press("n", {}, search);
      expect(h.modals).toHaveLength(0);

      await h.press("n", {}, h.root);
      expect(h.modal.titleEl.textContent).toBe("New task");
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts]]
    it("ignores keys typed with an input method editor", async () => {
      const h = await setup({ files: { Home: "- [ ] first 📅 2026-12-05" } });
      const search = h.$(".qx-search") as HTMLInputElement;
      search.focus();
      await h.type(search, "ni");
      search.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", isComposing: true, bubbles: true, cancelable: true }));
      await settle();
      expect(document.activeElement).toBe(search);
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#New task with N]]
    it("opens New task with today's date when N is pressed in My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      h.root.focus();
      await h.press("n", {}, h.root);
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect((h.modal.contentEl.querySelector(".qx-add-field-col:nth-child(2) input") as HTMLInputElement).value).toBe("2026-12-05");
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Wrap around]]
    it("wraps from the last to the first visible task with ↓ and back with ↑", async () => {
      const h = await setup({ files: { Home: "- [ ] first 📅 2026-12-05\n- [ ] middle 📅 2026-12-05\n- [ ] last 📅 2026-12-05" } });
      const titleInDrawer = () => (h.$(".qx-detail .qx-detail-title") as HTMLTextAreaElement | null)?.value;
      await h.click(h.row("last").querySelector(".qx-task-line")!);
      expect(titleInDrawer()).toBe("last");
      h.root.focus();
      await h.press("ArrowDown", {}, h.root);
      expect(h.ctx.selectedId).toBe(h.row("first").dataset.id);
      expect(titleInDrawer()).toBe("first");
      await h.press("ArrowUp", {}, h.root);
      expect(h.ctx.selectedId).toBe(h.row("last").dataset.id);
      expect(titleInDrawer()).toBe("last");
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Complete with Space]]
    it("completes the selected task with Space and reopens it with Space again", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      h.root.focus();
      await h.press("ArrowDown", {}, h.root);
      await h.press(" ", {}, h.root);
      expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-05 ✅ 2026-12-05"]);
      await h.press(" ", {}, h.root);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Undo with Ctrl+Z]]
    it.each([
      ["Ctrl+Z", { ctrl: true }],
      ["Cmd+Z", { meta: true }],
    ])("restores a deleted task with %s", async (_name, mods) => {
      const h = await setup({ files: { Home: "- [ ] keep 📅 2026-12-05\n- [ ] gone 📅 2026-12-05" } });
      await h.click(h.row("gone").querySelector(".qx-task-line")!);
      await h.click(h.button("Delete", h.detail!));
      expect(h.lines("Home")).toEqual(["- [ ] keep 📅 2026-12-05"]);
      h.root.focus();
      await h.press("z", mods, h.root);
      expect(h.lines("Home")).toEqual(["- [ ] keep 📅 2026-12-05", "- [ ] gone 📅 2026-12-05"]);
      expect(h.titles(h.$(".qx-day-card-body")!)).toEqual(["keep", "gone"]);
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Undo right after completing from the checkbox]]
    it("undoes completing a task from its checkbox with Ctrl+Z while nothing has the focus", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, open: false });
      await h.runCommand("Open My day");
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Home")[0]).toBe("- [x] a 📅 2026-12-05 ✅ 2026-12-05");
      // the completed row and its checkbox are gone: the focus is on the page's body, outside the view
      (document.activeElement as HTMLElement | null)?.blur();
      const ev = new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true });
      document.body.dispatchEvent(ev);
      await settle();
      expect(ev.defaultPrevented).toBe(true);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Keys in a text field]]
    it("types n into the search box instead of opening New task", async () => {
      const h = await setup({ files: { Home: "- [ ] a" } });
      const search = h.$(".qx-search") as HTMLInputElement;
      search.focus();
      await h.press("n", {}, search);
      await h.type(search, "n");
      expect(h.modals).toHaveLength(0);
      expect(document.activeElement).toBe(search);
      expect(search.value).toBe("n");
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Input method editor]]
    it.each([
      ["Space", " "],
      ["N", "n"],
    ])("does not handle %s as a shortcut while composing", async (_name, key) => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      h.root.focus();
      await h.press("ArrowDown", {}, h.root);
      h.root.dispatchEvent(new KeyboardEvent("keydown", { key, isComposing: true, bubbles: true, cancelable: true }));
      await settle();
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
    });
  });

  describe("keyboard shortcuts on shared boards", () => {
    const opened = (h: Harness) => (h.$(".qx-detail .qx-detail-title") as HTMLTextAreaElement | null)?.value;

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Task shown on several days]]
    it("walks once through a task shown on several day cards", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-05 📅 2026-12-06\n- [ ] last 📅 2026-12-06" } });
      expect(h.$$(".qx-day-card .qx-task").length).toBe(3);
      h.root.focus();
      const seen = [];
      for (let i = 0; i < 3; i++) {
        await h.press("ArrowDown", {}, h.root);
        seen.push(opened(h));
      }
      expect(seen).toEqual(["trip", "last", "trip"]);
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Space on the day progress bar]]
    it("leaves Space to a focused progress bar", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [x] b 📅 2026-12-05 ✅ 2026-12-05" } });
      h.root.focus();
      await h.press("ArrowDown", {}, h.root);
      expect(opened(h)).toBe("a");
      const bar = h.$(".qx-day-progress")!;
      await h.press(" ", {}, bar);
      expect(bar.getAttribute("aria-expanded")).toBe("true");
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-05");
    });

    // @tg: verifies:: [[openspec:main-view#Search#Focus with slash]]
    it("shows and focuses the search box of the phone header on /", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, coarse: true, width: 400 });
      const wrap = () => h.$(".qx-header .qx-search-wrap")!;
      expect(css(wrap()).display).toBe("none");
      h.root.focus();
      await h.press("/", {}, h.root);
      expect(css(wrap()).display).not.toBe("none");
      expect(document.activeElement).toBe(h.$(".qx-header .qx-search"));
    });
  });

  describe("keyboard shortcuts with Alt", () => {
    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Alt with an arrow key does not select]]
    it("moves the selected task with Alt+Down instead of selecting the next one", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "list", sortMode: "manual" } });
      await h.click(h.row("a").querySelector(":scope > .qx-task-line")!);
      const id = h.ctx.selectedId;
      await h.press("ArrowDown", { alt: true });
      expect(h.ctx.selectedId).toBe(id);
      expect(h.titles()).toEqual(["b", "a", "c"]);
    });
  });

  describe("escape key", () => {
    // @tg: verifies:: [[openspec:main-view#Escape key#Escape closes the drawer]]
    it("saves pending edits, closes the drawer and keeps the Quiet Tasks tab active", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.row("a").querySelector(".qx-task-line")!);
      const note = h.$(".qx-detail .qx-detail-note") as HTMLTextAreaElement;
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

    // @tg: verifies:: [[openspec:main-view#Escape key#Escape cancels a cut first]]
    it("cancels a pending cut before it closes the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "list" } });
      await h.click(h.row("a").querySelector(":scope > .qx-task-line")!);
      await h.clipboardEvent("cut");
      await h.click(h.row("b").querySelector(":scope > .qx-task-line")!);
      expect(h.detail).not.toBeNull();
      expect(h.row("a").classList).toContain("is-cut");
      await h.press("Escape");
      expect(h.row("a").classList).not.toContain("is-cut");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
      expect(h.detail).not.toBeNull();
      await h.press("Escape");
      await h.advance(0);
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Escape key#Escape closes a menu only]]
    it("ends nothing when it closes an open menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "list" } });
      await h.click(h.button("Batch"));
      const menu = document.body.appendChild(document.createElement("div"));
      menu.className = "menu";
      await settle();
      // As Obsidian's menus do: gone on Escape before the view sees the key, and the key goes on
      window.addEventListener("keydown", () => menu.remove(), { capture: true, once: true });
      await h.press("Escape", {}, h.root);
      expect(menu.isConnected).toBe(false);
      expect(h.ctx.batchMode).toBe(true);
      await h.press("Escape", {}, h.root);
      expect(h.ctx.batchMode).toBe(false);
    });

    /** Batch mode with a and b selected and the "New task" dialog open, in which nothing has the focus */
    async function dialogOverBatch() {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "list" } });
      await h.click(h.button("Batch"));
      for (const title of ["a", "b"]) await h.click(h.row(title).querySelector(":scope > .qx-task-line")!);
      await h.press("n", {}, h.root);
      expect(h.modals).toHaveLength(1);
      (document.activeElement as HTMLElement | null)?.blur();
      return h;
    }

    // @tg: verifies:: [[openspec:main-view#Escape key#Keys in a dialog don't reach the board]]
    it("keeps keys pressed with nothing focused in a dialog away from the board", async () => {
      const h = await dialogOverBatch();
      document.body.dispatchEvent(new Event("cut", { bubbles: true, cancelable: true }));
      await h.press("w", {}, document.body);
      expect(h.ctx.cutIds.size).toBe(0);
      expect(h.ctx.whatNow).toBeFalsy();
      expect(h.modals).toHaveLength(1);
      expect(h.ctx.batchIds.size).toBe(2);
    });

    // @tg: verifies:: [[openspec:main-view#Escape key#Escape closes a dialog only]]
    it.each(["before", "after"])("keeps batch mode on Escape with nothing focused, when Obsidian closes the dialog %s the view sees the key", async (when) => {
      const h = await dialogOverBatch();
      const modal = h.modal;
      if (when === "before") window.addEventListener("keydown", () => modal.close(), { capture: true, once: true });
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      if (when === "after") modal.close();
      await settle();
      expect(h.modals).toHaveLength(0);
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.batchIds.size).toBe(2);
      await h.press("Escape", {}, document.body);
      expect(h.ctx.batchMode).toBe(false);
    });

    // @tg: verifies:: [[openspec:main-view#Escape key#Escape clears the search of a section]]
    it("clears the search of Goals, Memos, Recently deleted and Activity", async () => {
      const h = await setup({ files: { Home: "- [ ] a", "Projects/Memos/One.md": "1" } });
      for (const label of ["Goals", "Memos", "Recently deleted", "Activity"]) {
        await openSection(h, label);
        const box = () => h.$(".qx-header .qx-search") as HTMLInputElement;
        await h.type(box(), "one");
        await h.blur(box());
        h.root.focus();
        await h.press("Escape", {}, h.root);
        expect([label, box().value]).toEqual([label, ""]);
      }
    });

    // @tg: verifies:: [[openspec:main-view#Escape key#Escape in a field]]
    it("only blurs a focused text field", async () => {
      const h = await setup({ files: { Home: "- [ ] invoice 📅 2026-12-05" } });
      await h.click(h.row("invoice").querySelector(".qx-task-line")!);
      const search = h.$(".qx-search") as HTMLInputElement;
      await h.type(search, "inv");
      expect(document.activeElement).toBe(search);
      await h.press("Escape", {}, search);
      expect(document.activeElement).not.toBe(search);
      expect(h.ctx.query).toBe("inv");
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Escape key]]
    it("leaves the zoomed quadrant, then batch mode, then clears search and tag filter, in that order", async () => {
      const h = await setup({ files: { Home: "- [ ] a #t 📅 2026-12-05" }, settings: { defaultSection: "matrix" } });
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

    // @tg: verifies:: [[openspec:main-view#Escape key#Escape leaves the zoomed quadrant first]]
    it("first leaves the zoomed quadrant, keeping batch mode and the search", async () => {
      const h = await setup({ files: { Home: "- [ ] a [important::yes]\n- [ ] b" }, settings: { defaultSection: "matrix" } });
      await h.click(h.$(".qx-quad-card.q2 .qx-quad-zoom")!);
      expect(h.$$(".qx-quad-card")).toHaveLength(1);
      await h.click(h.button("Batch"));
      await h.type(h.$(".qx-search") as HTMLInputElement, "a");
      await h.blur(h.$(".qx-search")!);
      h.root.focus();
      await h.press("Escape", {}, h.root);
      expect(h.$$(".qx-quad-card")).toHaveLength(4);
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.query).toBe("a");
    });

    // @tg: verifies:: [[openspec:main-view#Escape key#Escape closes the drawer before leaving batch mode]]
    it("closes a drawer opened in batch mode before leaving batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "list" } });
      await h.click(h.button("Batch"));
      await h.click(h.row("a").querySelector(".qx-task-line")!);
      await h.click(h.row("b").querySelector(".qx-task-line")!);
      await h.contextmenu(h.row("c").querySelector(".qx-task-line")!);
      await h.chooseMenu("Edit details");
      expect(h.$(".qx-detail")).not.toBeNull();
      h.root.focus();
      await h.press("Escape", {}, h.root);
      expect(h.$(".qx-detail")).toBeNull();
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.batchIds.size).toBe(2);
      await h.press("Escape", {}, h.root);
      expect(h.ctx.batchMode).toBe(false);
    });

    // @tg: verifies:: [[openspec:main-view#Escape key#Escape leaves batch mode]]
    it("leaves batch mode and clears the selection, keeping the search", async () => {
      const h = await setup({ files: { Home: "- [ ] a1\n- [ ] a2\n- [ ] b" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      await h.type(h.$(".qx-search") as HTMLInputElement, "a");
      await h.blur(h.$(".qx-search")!);
      await h.toggle(h.$(".qx-batch-chk", h.row("a1")) as HTMLInputElement);
      await h.toggle(h.$(".qx-batch-chk", h.row("a2")) as HTMLInputElement);
      expect(h.ctx.batchIds.size).toBe(2);
      h.root.focus();
      await h.press("Escape", {}, h.root);
      expect(h.ctx.batchMode).toBe(false);
      expect(h.ctx.batchIds.size).toBe(0);
      expect(h.$(".qx-batch-chk")).toBeNull();
      expect(h.ctx.query).toBe("a");
    });

    // @tg: verifies:: [[openspec:main-view#Escape key#Escape clears the filters]]
    it("clears the search and the tag filter when nothing else is open", async () => {
      const h = await setup({ files: { Home: "- [ ] Send invoice #billing\n- [ ] Other" }, settings: { defaultSection: "all" } });
      await h.click(h.railItem("billing"));
      await h.type(h.$(".qx-search") as HTMLInputElement, "invoice");
      await h.blur(h.$(".qx-search")!);
      expect(h.titles()).toEqual(["Send invoice"]);
      h.root.focus();
      await h.press("Escape", {}, h.root);
      expect(h.ctx.query).toBe("");
      expect(h.ctx.activeTag).toBeNull();
      expect(h.titles()).toEqual(["Send invoice", "Other"]);
    });
  });

  describe("context defaults for new tasks", () => {
    // @tg: verifies:: [[openspec:main-view#Context defaults for new tasks#New task in a list]]
    it("presets the shown list and the active tag", async () => {
      const h = await setup({ files: { Home: "- [ ] a #errand", Work: "- [ ] b" } });
      await h.click(h.railItem("Home"));
      await h.click(h.byText(".qx-filter-pill", "errand"));
      h.root.focus();
      await h.press("n", {}, h.root);
      const m = h.modal.contentEl;
      expect((m.querySelector(".qx-field-list") as HTMLInputElement).value).toBe("Home");
      expect((m.querySelector(".qx-add-tag-inp") as HTMLInputElement).value).toBe("#errand");
    });

    // @tg: verifies:: [[openspec:main-view#Context defaults for new tasks]]
    it("presets today in My day and Schedule, the selected day in My month, the matrix filters, else the last used list", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" } });
      const due = () => (h.modal.contentEl.querySelector(".qx-add-field-col:nth-child(2) input") as HTMLInputElement).value;
      const list = () => (h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement).value;
      const openAdd = async () => {
        for (const m of [...h.modals]) m.close();
        await h.click(h.$(".qx-header-add")!);
      };

      await openAdd();
      expect(due()).toBe("2026-12-05");
      await h.click(h.railItem("Schedule"));
      await openAdd();
      expect(due()).toBe("2026-12-05");

      await h.click(h.railItem("My month"));
      await h.click(h.byText(".qx-hm-cell", "20"));
      await openAdd();
      expect(due()).toBe("2026-12-20");

      await h.click(h.railItem("Matrix"));
      await h.change(h.$(".qx-quad-filter-sel") as HTMLSelectElement, "Work");
      await h.click(h.byText(".qx-filter-pill", "Today"));
      await openAdd();
      expect(due()).toBe("2026-12-05");
      expect(list()).toBe("Work");

      // the list of the previous new task
      await h.click(h.railItem("All"));
      await openAdd();
      expect(due()).toBe("");
      await h.change(h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement, "Work");
      await h.type(h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement, "new one");
      await h.click(h.button("Create task", h.modal.contentEl));
      await openAdd();
      expect(list()).toBe("Work");
    });

    // @tg: verifies:: [[openspec:main-view#Context defaults for new tasks#My day and Schedule]]
    it.each([
      ["My day", "day"],
      ["Schedule", "schedule"],
    ] as const)("presets today in %s", async (_name, section) => {
      const h = await setup({ files: { Home: "- [ ] a" }, now: "2026-12-18T10:00", settings: { defaultSection: section } });
      await h.click(h.$(".qx-header-add")!);
      expect((h.modal.contentEl.querySelector(".qx-add-field-col:nth-child(2) input") as HTMLInputElement).value).toBe("2026-12-18");
    });

    // @tg: verifies:: [[openspec:main-view#Context defaults for new tasks#Another day shown]]
    it.each([
      ["My day", "day"],
      ["Schedule", "schedule"],
    ] as const)("presets today in %s while another day is shown", async (_name, section) => {
      const h = await setup({ files: { Home: "- [ ] a" }, now: "2026-12-18T10:00", settings: { defaultSection: section } });
      for (let i = 0; i < 3; i++) await h.click(h.button("›"));
      const date = () => (h.modal.contentEl.querySelector(".qx-add-field-col:nth-child(2) input") as HTMLInputElement).value;
      await h.click(h.$(".qx-header-add")!);
      expect(date()).toBe("2026-12-18");
      h.modal.close();
      h.root.focus();
      await h.press("n", {}, h.root);
      expect(date()).toBe("2026-12-18");
    });

    // @tg: verifies:: [[openspec:main-view#Context defaults for new tasks#Selected day in My month]]
    it("presets the day selected in My month when N is pressed", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, now: "2026-12-18T10:00", settings: { defaultSection: "month" } });
      await h.click(h.byText(".qx-hm-cell", "22"));
      h.root.focus();
      await h.press("n", {}, h.root);
      expect((h.modal.contentEl.querySelector(".qx-add-field-col:nth-child(2) input") as HTMLInputElement).value).toBe("2026-12-22");
    });

    // @tg: verifies:: [[openspec:main-view#Context defaults for new tasks#Matrix date and list filters]]
    it("presets the matrix's list filter and custom day", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" }, now: "2026-12-18T10:00", settings: { defaultSection: "matrix" } });
      await h.change(h.$(".qx-quad-filter-sel") as HTMLSelectElement, "Work");
      await h.change(h.$(".qx-quad-date-input") as HTMLInputElement, "2026-12-20");
      await h.click(h.$(".qx-header-add")!);
      const m = h.modal.contentEl;
      expect((m.querySelector(".qx-field-list") as HTMLInputElement).value).toBe("Work");
      expect((m.querySelector(".qx-add-field-col:nth-child(2) input") as HTMLInputElement).value).toBe("2026-12-20");
    });

    // @tg: verifies:: [[openspec:main-view#Context defaults for new tasks#Previous list otherwise]]
    it("presets the list of the previous new task and no date in All", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Errands: "- [ ] b" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-header-add")!);
      await h.change(h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement, "Errands");
      await h.type(h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement, "buy milk");
      await h.click(h.button("Create task", h.modal.contentEl));
      expect(h.lines("Errands")).toContain("- [ ] buy milk");
      expect(h.modals).toHaveLength(0);

      await h.click(h.$(".qx-header-add")!);
      const m = h.modal.contentEl;
      expect((m.querySelector(".qx-field-list") as HTMLInputElement).value).toBe("Errands");
      expect((m.querySelector(".qx-add-field-col:nth-child(2) input") as HTMLInputElement).value).toBe("");
    });
  });

  describe("day rollover", () => {
    // @tg: verifies:: [[openspec:main-view#Day rollover#Open overnight]]
    it("shows the new day and postpones overdue tasks within a minute of midnight", async () => {
      const h = await setup({ files: { Home: "- [ ] late 📅 2026-12-05" }, now: "2026-12-05T23:59" });
      expect(text(h.$(".qx-day-card-title"))).toBe("Today · Dec 5 Sat");
      await vi.advanceTimersByTimeAsync(60_000);
      await settle();
      expect(text(h.$(".qx-day-card-title"))).toBe("Today · Dec 6 Sun");
      expect(h.lines("Home")).toEqual(["- [ ] late 📅 2026-12-06 [postponed::1]"]);
      expect(h.titles(h.$(".qx-day-card-body")!)).toEqual(["late"]);
    });

    // @tg: verifies:: [[openspec:main-view#Day rollover]]
    it("lets My month's selected day follow and moves the schedule's current-time line", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, now: "2026-12-05T23:59", settings: { defaultSection: "month", autoPostpone: false } });
      expect(h.$(".qx-hm-cell.is-selected")?.textContent).toBe("5");
      await vi.advanceTimersByTimeAsync(60_000);
      await settle();
      expect(h.$(".qx-hm-cell.is-selected")?.textContent).toBe("6");

      await h.click(h.railItem("Schedule"));
      vi.setSystemTime(new Date("2026-12-06T14:00:00"));
      h.ctx.render();
      expect(h.$(".qx-tl-nowline")!.style.top).toBe("0%");
      await vi.advanceTimersByTimeAsync(30 * 60_000);
      expect(h.$(".qx-tl-nowline")!.style.top).toBe("50%");
    });

    // @tg: verifies:: [[openspec:main-view#Day rollover#My month follows the new day]]
    it("moves My month's selection to the new day when today was selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, now: "2026-12-18T23:59", settings: { defaultSection: "month", autoPostpone: false } });
      expect(h.$(".qx-hm-cell.is-selected")?.textContent).toBe("18");
      await h.advance(60_000);
      expect(h.$(".qx-hm-cell.is-selected")?.textContent).toBe("19");
      expect(h.ctx.monthSelectedDate).toBe("2026-12-19");
    });

    // @tg: verifies:: [[openspec:main-view#Day rollover#Other selected day stays]]
    it("keeps another selected day in My month when the date changes", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, now: "2026-12-18T23:59", settings: { defaultSection: "month", autoPostpone: false } });
      await h.click(h.byText(".qx-hm-cell", "25"));
      expect(h.$(".qx-hm-cell.is-selected")?.textContent).toBe("25");
      await h.advance(60_000);
      expect(h.$(".qx-hm-cell.is-selected")?.textContent).toBe("25");
      expect(h.ctx.monthSelectedDate).toBe("2026-12-25");
    });

    // @tg: verifies:: [[openspec:main-view#Day rollover#Current-time line]]
    it("moves the schedule's current-time line every minute", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, now: "2026-12-18T14:00", settings: { defaultSection: "schedule" } });
      expect(h.$(".qx-tl-nowline")!.style.top).toBe("0%");
      await h.advance(60_000);
      expect(h.$(".qx-tl-nowline")!.style.top).toBe("2%");
      await h.advance(29 * 60_000);
      expect(h.$(".qx-tl-nowline")!.style.top).toBe("50%");
    });

    // @tg: verifies:: [[openspec:main-view#Day rollover#No postponing when disabled]]
    it("shows the new day without postponing overdue tasks when automatic postponing is off", async () => {
      const h = await setup({ files: { Home: "- [ ] late 📅 2026-12-18" }, now: "2026-12-18T23:59", settings: { autoPostpone: false } });
      expect(text(h.$(".qx-day-card-title"))).toBe("Today · Dec 18 Fri");
      await h.advance(60_000);
      expect(text(h.$(".qx-day-card-title"))).toBe("Today · Dec 19 Sat");
      expect(h.lines("Home")).toEqual(["- [ ] late 📅 2026-12-18"]);
    });
  });

  describe("stable scroll and focus", () => {
    // @tg: verifies:: [[openspec:main-view#Stable scroll and focus#Add a tag in the drawer]]
    it("keeps the drawer's scroll position and the tag input's focus after adding a tag", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.row("a").querySelector(".qx-task-line")!);
      h.$(".qx-detail-body")!.scrollTop = 240;
      const input = h.$(".qx-detail .qx-tag-input") as HTMLInputElement;
      input.focus();
      input.value = "focus";
      await h.press("Enter", {}, input);
      expect(h.lines("Home")).toEqual(["- [ ] a #focus 📅 2026-12-05"]);
      const after = h.$(".qx-detail .qx-tag-input");
      expect(document.activeElement).toBe(after);
      expect(h.$(".qx-detail-body")!.scrollTop).toBe(240);
    });

    // @tg: verifies:: [[openspec:main-view#Stable scroll and focus]]
    it("keeps the scroll position of the board, the sidebar and the columns across redraws", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" } });
      await h.click(h.railItem("All"));
      h.$(".qx-rail")!.scrollTop = 50;
      h.$("[data-scroll-key='all:list']")!.scrollTop = 70;
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.$(".qx-rail")!.scrollTop).toBe(50);
      expect(h.$("[data-scroll-key='all:list']")!.scrollTop).toBe(70);
    });

    // @tg: verifies:: [[openspec:main-view#Stable scroll and focus#Board and columns keep their scroll]]
    it("keeps the scroll positions of the kanban board and its columns after completing a task", async () => {
      const h = await setup({
        files: { Home: "- [ ] a", Work: "- [ ] w1\n- [ ] w2\n- [ ] w3" },
        settings: { defaultSection: "all", boardLayout: "kanban" },
      });
      expect(h.$("[data-scroll-key='col:Work']")).not.toBeNull();
      h.board.scrollLeft = 120;
      h.board.scrollTop = 30;
      h.$("[data-scroll-key='col:Work']")!.scrollTop = 80;
      await h.click(h.$(".qx-circle", h.row("a", h.$(".qx-col[data-list='Home']")!))!);
      expect(h.lines("Home")[0]).toMatch(/^- \[x\] a/);
      expect(h.board.scrollLeft).toBe(120);
      expect(h.board.scrollTop).toBe(30);
      expect(h.$("[data-scroll-key='col:Work']")!.scrollTop).toBe(80);
    });

    // @tg: verifies:: [[openspec:main-view#Stable scroll and focus#Another section starts at the top]]
    it("shows another section from its top", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      h.board.scrollTop = 900;
      await h.click(h.railItem("Unscheduled"));
      expect(h.board.scrollTop).toBe(0);
    });

    // @tg: verifies:: [[openspec:main-view#Stable scroll and focus#Memo list and sidebar keep their scroll]]
    it("keeps the scroll positions of the memo list and the sidebar across a redraw", async () => {
      const h = await setup({
        files: { Home: "- [ ] a", "Projects/Memos/One.md": "1", "Projects/Memos/Two.md": "2" },
        settings: { defaultSection: "memos" },
      });
      h.$(".qx-memo-list")!.scrollTop = 90;
      h.$(".qx-rail")!.scrollTop = 40;
      h.view.render();
      await settle();
      expect(h.$(".qx-memo-list")!.scrollTop).toBe(90);
      expect(h.$(".qx-rail")!.scrollTop).toBe(40);
    });

    // @tg: verifies:: [[openspec:main-view#Stable scroll and focus#Sidebar search keeps focus and selection]]
    it("keeps the focus and cursor of the sidebar's list search across a redraw", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" } });
      await h.click(h.$(".qx-rail-search-toggle")!);
      const input = () => h.$(".qx-rail-search[data-rail-search='lists'] input") as HTMLInputElement;
      await h.type(input(), "wor");
      input().setSelectionRange(3, 3);
      h.view.render();
      await settle();
      expect(document.activeElement).toBe(input());
      expect(input().value).toBe("wor");
      expect([input().selectionStart, input().selectionEnd]).toEqual([3, 3]);
    });
  });

  describe("saving pending edits when leaving", () => {
    // @tg: verifies:: [[openspec:main-view#Saving pending edits when leaving#Close the tab while typing a note]]
    it("saves a note typed right before the tab is closed", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.row("a").querySelector(".qx-task-line")!);
      const note = h.$(".qx-detail .qx-detail-note") as HTMLTextAreaElement;
      note.focus();
      note.value = "typed quickly";
      note.dispatchEvent(new Event("input", { bubbles: true }));
      await h.closeView();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "  > typed quickly"]);
    });

    // @tg: verifies:: [[openspec:main-view#Saving pending edits when leaving]]
    it("saves pending drawer edits before switching sections in the sidebar", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.row("a").querySelector(".qx-task-line")!);
      const note = h.$(".qx-detail .qx-detail-note") as HTMLTextAreaElement;
      await h.type(note, "before switching");
      await h.click(h.railItem("All"));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "  > before switching"]);
    });

    // @tg: verifies:: [[openspec:main-view#Saving pending edits when leaving]]
    it("saves pending drawer edits before switching sections with a command", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.row("a").querySelector(".qx-task-line")!);
      const note = h.$(".qx-detail .qx-detail-note") as HTMLTextAreaElement;
      await h.type(note, "before switching");
      // The command palette takes the focus
      note.blur();
      await h.runCommand("Open My week");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "  > before switching"]);
    });

    // @tg: verifies:: [[openspec:main-view#Saving pending edits when leaving#Close the drawer while typing]]
    it("saves a title typed right before the drawer is closed", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.click(h.row("a").querySelector(".qx-task-line")!);
      await h.type(h.$(".qx-detail .qx-detail-title") as HTMLTextAreaElement, "renamed");
      await h.click(h.$('.qx-detail [data-focus-key="close"]')!);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] renamed 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:main-view#Saving pending edits when leaving#Switch sections while typing]]
    it.each(["Matrix", "Work"])("saves a note typed right before %s is clicked in the sidebar", async (target) => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05", Work: "- [ ] b" } });
      await h.click(h.row("a").querySelector(".qx-task-line")!);
      const note = h.$(".qx-detail .qx-detail-note") as HTMLTextAreaElement;
      note.focus();
      note.value = "before switching";
      note.dispatchEvent(new Event("input", { bubbles: true }));
      await h.click(h.railItem(target));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "  > before switching"]);
      expect(h.$(".qx-title")?.textContent).toBe(target);
    });

    // @tg: verifies:: [[openspec:main-view#Saving pending edits when leaving#Switch memos while typing]]
    it("saves a memo typed right before another memo is opened", async () => {
      const h = await setup({
        files: { Home: "", "Projects/Memos/First.md": "old", "Projects/Memos/Second.md": "other" },
        settings: { defaultSection: "memos" },
      });
      const item = (name: string) => h.$$(".qx-memo-item").find((i) => text(i.querySelector(".qx-memo-title")) === name)!;
      await h.click(item("First"));
      const editor = h.$(".qx-memo-content") as HTMLTextAreaElement;
      editor.focus();
      editor.value = "new text";
      editor.dispatchEvent(new Event("input", { bubbles: true }));
      await h.click(item("Second"));
      expect(h.file("Projects/Memos/First.md")).toBe("new text");
      expect((h.$(".qx-memo-content") as HTMLTextAreaElement).value).toBe("other");
    });
  });

  describe("visible keyboard focus", () => {
    // @tg: verifies:: [[openspec:main-view#Visible keyboard focus#Focused controls]]
    it("outlines the header's buttons, card buttons and completion circles with the keyboard focus", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" }, width: 1200 });
      for (const el of [h.$(".qx-header button.qx-btn")!, h.$(".qx-sec-add-btn")!, h.$(".qx-circle", h.row("a"))!]) {
        expect(css(el).outlineStyle).not.toBe("solid");
        el.focus();
        expect(css(el).outlineStyle).toBe("solid");
        expect(css(el).outlineWidth).toBe("2px");
        el.blur();
      }
    });
  });

  describe("names of icon buttons", () => {
    // @tg: verifies:: [[openspec:main-view#Header#Names of the date buttons]]
    it("names ‹ and › after the day, week or month they go to", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "day" } });
      const names = () => h.$$(".qx-header button").filter((b) => /^[‹›]$/.test(text(b))).map((b) => b.getAttribute("aria-label"));
      expect(names()).toEqual(["Previous day", "Next day"]);
      await h.click(h.railItem("My week"));
      expect(names()).toEqual(["Previous week", "Next week"]);
      await h.click(h.railItem("My month"));
      expect(names()).toEqual(["Previous month", "Next month"]);
      await h.click(h.railItem("Schedule"));
      expect(names()).toEqual(["Previous day", "Next day"]);
    });
  });

  describe("menu buttons for context menus", () => {
    // @tg: verifies:: [[openspec:main-view#Menu buttons for context menus#Items with a menu button]]
    it("gives sidebar entries, task rows and list headers a ⋯ button", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work" }, settings: { defaultSection: "all" } });
      expect(h.$(".qx-rail-list-item .qx-rail-more")).not.toBeNull();
      expect(h.$(".qx-rail-tags .qx-rail-item .qx-rail-more")).not.toBeNull();
      expect(h.$(".qx-task-more", h.row("a"))).not.toBeNull();
      expect(h.$(".qx-list-sec-head .qx-sec-more-btn")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Menu buttons for context menus#Items with a menu button]]
    it("gives memos a ⋯ button", async () => {
      const h = await setup({ files: { Home: "", "Projects/Memos/a.md": "" }, settings: { defaultSection: "memos" } });
      expect(h.$(".qx-memo-item .qx-memo-more")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Menu buttons for context menus#Items with a menu button]]
    it("gives day cards, the days of My month and quadrants a ⋯ button", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: { defaultSection: "week" } });
      expect(h.$(".qx-day-card .qx-day-card-head .qx-sec-more-btn")).not.toBeNull();
      await h.click(h.railItem("My month"));
      expect(h.$(".qx-month-day-card .qx-day-card-head .qx-sec-more-btn")).not.toBeNull();
      await h.click(h.railItem("Matrix"));
      expect(h.$$(".qx-quad-head .qx-sec-more-btn")).toHaveLength(4);
    });

    // @tg: verifies:: [[openspec:main-view#Card menus#Columns of Recurring]]
    it("offers New task and Select all from the ⋯ button of the Daily column of Recurring", async () => {
      const h = await setup({ files: { Home: "- [ ] a 🔁 every day" }, settings: { defaultSection: "repeat" } });
      const head = h.$$(".qx-col-head").find((el) => text(el).includes("Daily"))!;
      expect(h.$(".qx-sec-add-btn", head)).not.toBeNull();
      await h.click(h.$(".qx-sec-more-btn", head)!);
      expect(h.menu.layout()).toEqual(["New task", "---", "Select all"]);
      const custom = h.$$(".qx-col-head").find((el) => text(el).includes("Custom"));
      if (custom) {
        await h.contextmenu(custom);
        expect(h.menu.layout()).toEqual(["Select all"]);
      }
    });

    // @tg: verifies:: [[openspec:main-view#Menu buttons for context menus#Menu button of a day card]]
    it("shows +, Reset manual order and ⋯ on a day card, whose menu adds Paste and Select all", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09 [order::1]" }, settings: { defaultSection: "week" }, now: "2026-12-07T10:00" });
      const card = h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes("Dec 9"))!;
      const head = h.$(".qx-day-card-head", card)!;
      expect(h.$$("button", head).map((b) => b.getAttribute("aria-label"))).toEqual(["Reset manual order", expect.stringContaining("New task"), "More options"]);
      await h.click(h.$(".qx-sec-more-btn", head)!);
      expect(h.menu.layout()).toEqual(["New task", "---", "Paste tasks from clipboard (Ctrl+V)", "---", "Reset manual order", "Select all"]);
      await h.contextmenu(head);
      expect(h.menu.layout()).toEqual(["New task", "---", "Paste tasks from clipboard (Ctrl+V)", "---", "Reset manual order", "Select all"]);
    });

    // @tg: verifies:: [[openspec:main-view#Menu buttons for context menus#Menu button of a quadrant]]
    it("offers New task, Paste and Select all from the ⋯ button of a quadrant", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "quadrant" } });
      await h.click(h.$(".qx-quad-card.q2 .qx-sec-more-btn")!);
      expect(h.menu.layout()).toEqual(["New task", "---", "Paste tasks from clipboard (Ctrl+V)", "---", "Select all"]);
    });

    // @tg: verifies:: [[openspec:main-view#Card menus#Days of My month]]
    it("offers New task, Paste and Select all from the ⋯ button of a day of My month", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: { defaultSection: "month" } });
      await h.click(h.$(".qx-month-day-card .qx-sec-more-btn")!);
      expect(h.menu.layout()).toEqual(["New task", "---", "Paste tasks from clipboard (Ctrl+V)", "---", "Select all"]);
    });

    // @tg: verifies:: [[openspec:main-view#Card menus#Card without other entries]]
    it.each([
      ["day", "- [ ] a 📑", ".qx-day-card .qx-sec-more-btn", (el: HTMLElement) => text(el.closest(".qx-day-card-head")).includes("Shelved")],
      ["waiting", "- [ ] a [waiting::Bob]", ".qx-waiting-card-head .qx-sec-more-btn", () => true],
      ["schedule", "- [ ] a 📅 2026-12-05", ".qx-timeline-allday-head .qx-sec-more-btn", () => true],
    ] as const)("offers only Select all from the ⋯ button of a card without + in %s", async (section, line, button, match) => {
      const h = await setup({ files: { Home: line }, settings: { defaultSection: section } });
      const btn = h.$$(button).find((el) => match(el))!;
      await h.click(btn);
      expect(h.menu.layout()).toEqual(["Select all"]);
      h.menu.hide();
      await h.contextmenu(btn.parentElement!);
      expect(h.menu.layout()).toEqual(["Select all"]);
    });

    // @tg: verifies:: [[openspec:main-view#Card menus#Timeline without Select all]]
    it("offers no Select all in the timeline, whose shelved tasks have no ⋯", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] s 📑" }, settings: { defaultSection: "day", dayLayout: "board" } });
      await h.click(h.$(".qx-tlb-head .qx-sec-more-btn")!);
      expect(h.menu.layout()).toEqual(["New task", "---", "Paste tasks from clipboard (Ctrl+V)"]);
      expect(h.$(".qx-day-card .qx-sec-more-btn")).toBeNull();
    });
  });

  describe("shortcuts in tooltips", () => {
    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Header plus names N]]
    it("names N in the tooltip of the header's plus button", async () => {
      const h = await setup({ files: { Home: "" } });
      expect((h.$(".qx-header-add") as HTMLButtonElement).getAttribute("aria-label")).toBe("New task (N)");
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Header and board controls]]
    it("names the shortcuts of Undo, search, Exit batch, Back to 2×2 and the memo preview", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b !!" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect((h.$(".qx-undo-btn") as HTMLButtonElement).getAttribute("aria-label")).toBe("Undo (Ctrl+Z)");
      expect((h.$(".qx-header .qx-search") as HTMLInputElement).getAttribute("aria-label")).toBe("Search (/, Ctrl+F)");
      expect((h.$(".qx-mobile-search-btn") as HTMLButtonElement).getAttribute("aria-label")).toBe("Search (/, Ctrl+F)");
      expect(h.$$(".qx-header button").map((b) => b.getAttribute("aria-label"))).toContain("New task (N)");

      await h.click(h.button("Batch"));
      expect(h.button("Exit batch").getAttribute("aria-label")).toBe("Exit batch (Esc)");

      await h.click(h.railItem("Matrix"));
      await h.click(h.$(".qx-quad-zoom")!);
      expect(h.$(".qx-quad-zoom")!.getAttribute("aria-label")).toBe("Back to 2×2 (Esc)");

      const m = await setup({ files: { Home: "", [`${MEMOS}/a.md`]: "hello" }, settings: { defaultSection: "memos" } });
      await m.click(m.$$(".qx-memo-item")[0]);
      const preview = m.$$(".qx-memo-head button")[0];
      expect(preview.getAttribute("aria-label")).toBe("Preview (Ctrl+E)");
      await m.click(preview);
      expect(m.$$(".qx-memo-head button")[0].getAttribute("aria-label")).toBe("Edit (Ctrl+E)");
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Dialog buttons]]
    it("names Escape on Cancel and Enter on the confirming button of dialogs", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
      const entry = (name: string) => h.$(`.qx-rail-lists [data-rail-key="lists:list:${name}"]`)!;
      const titles = () => [...h.modal.contentEl.querySelectorAll<HTMLButtonElement>(".qx-modal-btns button")].map((b) => b.getAttribute("aria-label"));

      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      expect(titles()).toEqual(["Cancel (Esc)", "OK (Enter)"]);
      h.modal.close();

      await h.contextmenu(entry("Work"));
      await h.chooseMenu("Delete list");
      expect(titles()).toEqual(["Cancel (Esc)", "Delete (Enter)"]);
      h.modal.close();

      await h.click(h.$(".qx-list-ic", h.$$(".qx-list-section > .qx-list-sec-head").find((e) => text(e).includes("Work")))!);
      expect(h.modal.titleEl.textContent).toBe("Edit list");
      expect(titles()).toEqual(["Cancel (Esc)", "Apply (Enter)"]);
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Cmd on macOS]]
    it("names Cmd instead of Ctrl on macOS", async () => {
      const h = await setup({ files: { Home: "" } });
      const platform = Platform as { isMacOS?: boolean };
      platform.isMacOS = true;
      try {
        await h.click(h.$(".qx-header-add")!);
        await h.advance(30);
        expect(h.button("Create task", h.modal.contentEl).getAttribute("aria-label")).toBe("Create task (Cmd+Enter)");
      } finally {
        platform.isMacOS = false;
      }
    });

    // The tooltip of a header button by its label; null when it has none
    const tip = (h: Harness, label: string) => h.button(label, h.$(".qx-header")!).getAttribute("aria-label");
    // Obsidian's Hotkeys settings: bind hotkeys to a command of the plugin, or remove them with none
    const bind = (h: Harness, command: string, ...keys: string[]) => h.app.hotkeyManager!.bind(`quiet-tasks:${command}`, ...keys);

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#User hotkey after the fixed key]]
    it("names the user's hotkey after the fixed key of the plus button and the search box", async () => {
      const h = await setup({ files: { Home: "" }, hotkeys: { "view-new-task": ["Alt+N"], "search-tasks": ["Mod+Shift+F"] } });
      expect(h.$(".qx-header-add")!.getAttribute("aria-label")).toBe("New task (N, Alt+N)");
      expect(h.$(".qx-header .qx-search")!.getAttribute("aria-label")).toBe("Search (/, Ctrl+F, Ctrl+Shift+F)");
      expect(h.$(".qx-mobile-search-btn")!.getAttribute("aria-label")).toBe("Search (/, Ctrl+F, Ctrl+Shift+F)");
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Hotkey equal to a fixed key]]
    it("names Ctrl+F once when the user also bound it to Search tasks", async () => {
      const h = await setup({ files: { Home: "" }, hotkeys: { "search-tasks": ["Mod+F"] } });
      expect(h.$(".qx-header .qx-search")!.getAttribute("aria-label")).toBe("Search (/, Ctrl+F)");
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Search box in the other sections]]
    it("names only the fixed keys on the search of the sections that Search tasks leaves for All", async () => {
      const h = await setup({ files: { Home: "" }, hotkeys: { "search-tasks": ["Mod+Shift+F"] } });
      const tips: Record<string, string | null> = {};
      for (const label of ["Recently deleted", "Activity", "Memos", "Goals"]) {
        await openSection(h, label);
        tips[label] = h.$(".qx-header .qx-search")!.getAttribute("aria-label");
      }
      expect(tips).toEqual({ "Recently deleted": "Search (/, Ctrl+F)", Activity: "Search (/, Ctrl+F)", Memos: "Search (/, Ctrl+F)", Goals: "Search (/, Ctrl+F)" });
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#User hotkey on a control without a fixed key]]
    it("names the user's hotkey alone on Batch and nothing on a toggle whose command has none", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" }, hotkeys: { "view-toggle-batch-mode": ["Alt+B"] } });
      expect(tip(h, "Batch")).toBe("Batch (Alt+B)");
      expect(h.$(".qx-hide-done-btn")!.getAttribute("aria-label")).toBe("Show completed");
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Layout switch, Hide completed and the daily report]]
    it("names the user's hotkeys of the layout switch, Hide completed and the daily report", async () => {
      const h = await setup({
        files: { Home: "- [ ] a" },
        settings: { defaultSection: "list" },
        hotkeys: { "view-switch-layout": ["Alt+L"], "view-toggle-hide-completed": ["Alt+H"], "copy-daily-report": ["Alt+R"] },
      });
      expect(tip(h, "List")).toBe("Layout: List. Click for the next layout, hold to choose one (Alt+L)");
      expect(h.$(".qx-hide-done-btn")!.getAttribute("aria-label")).toBe("Show completed (Alt+H)");
      await h.click(h.$(".qx-hide-done-btn")!);
      expect(h.$(".qx-hide-done-btn")!.getAttribute("aria-label")).toBe("Hide completed (Alt+H)");
      await h.click(h.railItem("My day"));
      expect(tip(h, "Report")).toBe("Copy daily report (Alt+R)");
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Exit batch names both]]
    it("names Esc and the user's hotkey on Exit batch", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" }, hotkeys: { "view-toggle-batch-mode": ["Alt+B"] } });
      await h.click(h.button("Batch"));
      expect(tip(h, "Exit batch")).toBe("Exit batch (Esc, Alt+B)");
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Undo with a user hotkey]]
    it("names Ctrl+Z and the user's hotkey on Undo", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "list" }, hotkeys: { "view-undo": ["Alt+U"] } });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.$(".qx-undo-btn")!.getAttribute("aria-label")).toBe("Undo (Ctrl+Z, Alt+U)");
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Several hotkeys]]
    it("names only the first of several hotkeys", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" }, hotkeys: { "view-toggle-batch-mode": ["Alt+B", "F6"] } });
      expect(tip(h, "Batch")).toBe("Batch (Alt+B)");
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#User hotkey on macOS]]
    it("writes the user's hotkey with Cmd on macOS", async () => {
      const platform = Platform as { isMacOS?: boolean };
      platform.isMacOS = true;
      try {
        const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" }, hotkeys: { "view-toggle-batch-mode": ["Mod+Shift+B"] } });
        expect(tip(h, "Batch")).toBe("Batch (Cmd+Shift+B)");
      } finally {
        platform.isMacOS = false;
      }
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Changed hotkey]]
    it("names a changed hotkey once the pointer enters the header or the view becomes active again", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" }, hotkeys: { "view-toggle-batch-mode": ["Alt+B"] } });
      expect(tip(h, "Batch")).toBe("Batch (Alt+B)");

      // Closing Obsidian's settings window leaves the view active: the tooltip follows when the pointer reaches the header
      bind(h, "view-toggle-batch-mode");
      h.$(".qx-header")!.dispatchEvent(new Event("pointerenter"));
      await settle();
      expect(tip(h, "Batch")).toBeNull();

      // Settings changed while another tab was active
      activateOther(h);
      bind(h, "view-toggle-batch-mode", "Alt+X");
      h.app.workspace.setActiveLeaf(h.leaf!);
      await settle();
      expect(tip(h, "Batch")).toBe("Batch (Alt+X)");

      // Focus entering the header, for keyboard users
      bind(h, "view-toggle-batch-mode", "F7");
      h.$(".qx-header .qx-search")!.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
      await settle();
      expect(tip(h, "Batch")).toBe("Batch (F7)");
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Month report names no hotkey]]
    it("names no hotkey on the Report button of My month", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "month" }, hotkeys: { "report-copy-monthly": ["Alt+M"] } });
      expect(tip(h, "Report")).toBe("Copy monthly report (Markdown)");
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#Hotkeys not available]]
    it("names only the fixed keys when Obsidian has no hotkey manager", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" }, hotkeys: null });
      expect(h.$(".qx-header-add")!.getAttribute("aria-label")).toBe("New task (N)");
      expect(tip(h, "Batch")).toBeNull();
      await h.click(h.button("Batch"));
      expect(tip(h, "Exit batch")).toBe("Exit batch (Esc)");
    });
  });

  describe("goals section", () => {
    // @tg: verifies:: [[openspec:main-view#Sections#Goals as the default view]]
    it("opens on the goals when Goals is the default view", async () => {
      const h = await setup({ files: { Home: "", "Projects/Goals/Ship v2.md": "" }, settings: { defaultSection: "goals" } });
      expect(h.$(".qx-title")?.textContent).toBe("Goals");
      expect(h.$$(".qx-goal-card").map((c) => c.dataset.goal)).toEqual(["Ship v2"]);
    });
  });

  describe("goal filter", () => {
    const GOALS = { "Projects/Goals/Ship v2.md": "", "Projects/Goals/Learn Rust.md": "" };
    const D = "📅 2026-12-05";
    const chip = (h: import("./harness").Harness, title: string, name = "Ship v2") =>
      h.$$(":scope > .qx-task-line .qx-task-goal", h.row(title)).find((c) => text(c) === `◎ ${name}`)!;
    const pills = (h: import("./harness").Harness) => h.$$(".qx-filterbar .qx-filter-pill").map((p) => text(p));

    // @tg: verifies:: [[openspec:main-view#Goal filter#Filter by goal across lists]]
    it("filters every board to the tasks that name the clicked goal", async () => {
      const h = await setup({ files: { Work: `- [ ] a ${D} [goal::[[Ship v2]]]`, Plugin: `- [ ] b ${D} [goal::[[Ship v2]]]`, Home: `- [ ] c ${D}`, ...GOALS }, settings: { defaultSection: "week" } });
      await h.click(chip(h, "a"));
      expect(h.titles().sort()).toEqual(["a", "b"]);
      expect(pills(h)).toContain("◎ Ship v2 ×");
      await h.click(h.railItem("All"));
      expect(h.titles().sort()).toEqual(["a", "b"]);
    });

    // @tg: verifies:: [[openspec:main-view#Goal filter#Task shown through a subtask]]
    it("shows a task whose subtask names the goal", async () => {
      const h = await setup({ files: { Home: `- [ ] Release ${D}\n  - [ ] Write changelog [goal::[[Ship v2]]]\n- [ ] Other ${D}`, ...GOALS } });
      h.ctx.filters = [{ kind: "goal", value: "Ship v2", negated: false }];
      await settle();
      expect(h.titles().filter((t) => t !== "Write changelog")).toEqual(["Release"]);
    });

    // @tg: verifies:: [[openspec:main-view#Goal filter#Click again clears]]
    it("clears the filter when the only filter's chip is clicked again", async () => {
      const h = await setup({ files: { Home: `- [ ] a ${D} [goal::[[Ship v2]]]\n- [ ] b ${D}`, ...GOALS } });
      await h.click(chip(h, "a"));
      expect(h.ctx.filters.length).toBe(1);
      await h.click(chip(h, "a"));
      expect(h.ctx.filters).toEqual([]);
    });

    // @tg: verifies:: [[openspec:main-view#Goal filter#Add with Shift]]
    it("adds the goal to the active filters with Shift", async () => {
      const h = await setup({ files: { Home: `- [ ] a #x ${D} [goal::[[Ship v2]]]\n- [ ] b #x ${D}\n- [ ] c ${D} [goal::[[Ship v2]]]`, ...GOALS } });
      h.ctx.filters = [{ kind: "tag", value: "x", negated: false }];
      await settle();
      await h.click(chip(h, "a"), { shiftKey: true });
      expect(h.ctx.filters).toEqual([
        { kind: "tag", value: "x", negated: false },
        { kind: "goal", value: "Ship v2", negated: false },
      ]);
      expect(h.titles()).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:main-view#Goal filter#Two goals]]
    it("shows only tasks that match every goal filter", async () => {
      const h = await setup({ files: { Home: `- [ ] a ${D} [goal::[[Ship v2]]] [goal::[[Learn Rust]]]\n- [ ] b ${D} [goal::[[Ship v2]]]`, ...GOALS } });
      h.ctx.filters = [
        { kind: "goal", value: "Ship v2", negated: false },
        { kind: "goal", value: "Learn Rust", negated: false },
      ];
      await settle();
      expect(h.titles()).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:main-view#Goal filter#Exclude a goal]]
    it("hides the tasks that name a Ctrl+clicked goal", async () => {
      const h = await setup({ files: { Home: `- [ ] a ${D} [goal::[[Ship v2]]]\n- [ ] b ${D}`, ...GOALS } });
      await h.click(chip(h, "a"), { ctrlKey: true });
      expect(h.titles()).toEqual(["b"]);
      expect(pills(h)).toContain("-◎ Ship v2 ×");
    });

    // @tg: verifies:: [[openspec:main-view#Goal filter#Remove with the pill]]
    it("removes the goal filter with its pill, after the list pill", async () => {
      const h = await setup({ files: { Work: `- [ ] a ${D} [goal::[[Ship v2]]]`, ...GOALS } });
      h.ctx.filters = [
        { kind: "goal", value: "Ship v2", negated: false },
        { kind: "list", value: "Work", negated: false },
      ];
      await settle();
      expect(pills(h)).toEqual(["Work ×", "◎ Ship v2 ×"]);
      await h.click(h.byText(".qx-filterbar .qx-filter-pill", "◎ Ship v2 ×"));
      expect(h.ctx.filters).toEqual([{ kind: "list", value: "Work", negated: false }]);
    });

    // @tg: verifies:: [[openspec:main-view#Goal filter#Tooltips]]
    it("tells what a click on a goal chip shows, with and without Ctrl", async () => {
      const h = await setup({ files: { Home: `- [ ] a ${D} [goal::[[Ship v2]]]`, ...GOALS } });
      expect(chip(h, "a").getAttribute("aria-label")).toBe("Show only tasks for Ship v2");
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Control", ctrlKey: true }));
      await settle();
      expect(chip(h, "a").getAttribute("aria-label")).toBe("Show only tasks not for Ship v2");
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "Control" }));
      await settle();
    });

    // @tg: verifies:: [[openspec:main-view#Goal filter#Remove all filters]]
    it("removes the goal filters with the filter icon", async () => {
      const h = await setup({ files: { Home: `- [ ] a #x ${D} [goal::[[Ship v2]]]`, ...GOALS } });
      h.ctx.filters = [
        { kind: "goal", value: "Ship v2", negated: false },
        { kind: "tag", value: "x", negated: false },
      ];
      await settle();
      await h.click(h.$(".qx-filter-clear-all")!);
      expect(h.ctx.filters).toEqual([]);
    });

    // @tg: verifies:: [[openspec:main-view#Goal filter#Unknown goal]]
    it("does not filter by the chip of an unknown goal", async () => {
      const h = await setup({ files: { Home: `- [ ] a ${D} [goal::[[Old goal]]]` } });
      await h.click(chip(h, "a", "Old goal"));
      expect(h.ctx.filters).toEqual([]);
    });

    // @tg: verifies:: [[openspec:main-view#Goal filter presets new tasks#New task for the filtered goal]]
    it("chooses the filtered goal in New task", async () => {
      const h = await setup({ files: { Home: "", ...GOALS }, settings: { defaultSection: "week" } });
      h.ctx.filters = [{ kind: "goal", value: "Ship v2", negated: false }];
      await settle();
      await h.press("n", {}, h.root);
      await h.advance(30);
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect([...h.modal.contentEl.querySelectorAll(".qx-goal-pill-name")].map((e) => text(e))).toEqual(["◎ Ship v2"]);
    });

    // @tg: verifies:: [[openspec:main-view#Goal filter presets new tasks#Negative filter presets nothing]]
    it("chooses no goal for a negative goal filter", async () => {
      const h = await setup({ files: { Home: "", ...GOALS }, settings: { defaultSection: "week" } });
      h.ctx.filters = [{ kind: "goal", value: "Ship v2", negated: true }];
      await settle();
      await h.press("n", {}, h.root);
      await h.advance(30);
      expect(h.modal.contentEl.querySelectorAll(".qx-goal-pill-name").length).toBe(0);
    });
  });
});

describe("main view: Recently deleted and Activity", () => {
  /** Labels of the header's buttons and toggles, and whether it has a search box */
  const headerControls = (h: Awaited<ReturnType<typeof setup>>) => ({
    buttons: h.$$(".qx-header .qx-nav button").map((b) => text(b)),
    search: !!h.$(".qx-header .qx-search"),
    sort: !!h.$(".qx-header .qx-sort"),
    hideDone: !!h.$(".qx-header .qx-hide-done-btn"),
    add: !!h.$(".qx-header .qx-header-add"),
  });

  // @tg: verifies:: [[openspec:main-view#Sections#Recently deleted is not a default view]]
  it("does not offer Recently deleted or Activity as default view", async () => {
    const h = await setup();
    const tab = h.app.__settingTabs[0];
    document.body.appendChild(tab.containerEl);
    tab.display();
    const item = [...tab.containerEl.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === "Default view")!;
    const options = [...item.querySelector("select")!.options].map((o) => o.text);
    expect(options).not.toContain("Recently deleted");
    expect(options).not.toContain("Activity");
  });

  // @tg: verifies:: [[openspec:main-view#Header#Header of Recently deleted]]
  it("shows the title, Empty and the search box in the header of Recently deleted", async () => {
    const h = await setup({ open: false });
    h.vault.seedHidden(DEFAULT_DELETED, deletedFile([["2026-12-04 10:00", "Home", ["- [ ] a"]]]));
    await h.openView();
    await openSection(h, "Recently deleted");
    expect(text(h.$(".qx-title"))).toBe("Activity");
    expect(headerControls(h)).toEqual({ buttons: ["Changes", "Recently deleted", "Empty"], search: true, sort: false, hideDone: false, add: false });
    expect(h.queryByText(".qx-header button", /^(Batch|Groups)$/)).toBeNull();
  });

  // @tg: verifies:: [[openspec:main-view#Header search and toggles#Recently deleted header]]
  it("shows only the search box on the right of the header of Recently deleted", async () => {
    const h = await setup();
    await openSection(h, "Recently deleted");
    expect(h.$(".qx-header .qx-search")).not.toBeNull();
    expect(h.$(".qx-header .qx-hide-done-btn")).toBeNull();
    expect(h.$(".qx-header .qx-header-add")).toBeNull();
  });

  // @tg: verifies:: [[openspec:main-view#Header#Header of Activity]]
  it("shows the title, Clear log and the search box in the header of Activity", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
    await h.store.toggle(h.store.lists[0].tasks[0].id);
    await flush(h);
    await openSection(h, "Activity");
    expect(text(h.$(".qx-title"))).toBe("Activity");
    const c = headerControls(h);
    expect(c.buttons.filter((b) => b !== "Undo")).toEqual(["Changes", "Recently deleted", "Clear log"]);
    expect({ ...c, buttons: undefined }).toEqual({ buttons: undefined, search: true, sort: false, hideDone: false, add: false });
    expect(h.queryByText(".qx-header button", /^(Batch|Groups)$/)).toBeNull();
  });

  // @tg: verifies:: [[openspec:main-view#Header search and toggles#Activity header]]
  it("shows only the search box on the right of the header of Activity", async () => {
    const h = await setup();
    await openSection(h, "Activity");
    expect(h.$(".qx-header .qx-search")).not.toBeNull();
    expect(h.$(".qx-header .qx-hide-done-btn")).toBeNull();
    expect(h.$(".qx-header .qx-header-add")).toBeNull();
  });
});

describe("filter pills in the matrix", () => {
  // @tg: verifies:: [[openspec:main-view#Filter pills#Pills in the matrix]]
  it("shows a pill for every filter the tag selector does not show", async () => {
    const h = await setup({ files: { Home: "- [ ] a #x", Work: "- [ ] b #x\n- [ ] c" }, settings: { defaultSection: "matrix" } });
    h.ctx.filters = [
      { kind: "tag", value: "x", negated: false },
      { kind: "list", value: "Work", negated: false },
    ];
    h.ctx.render();
    expect(h.$$<HTMLSelectElement>(".qx-quad-filter-sel")[1].value).toBe("x");
    expect(h.$$(".qx-filterbar .qx-filter-pill.is-active").map(text)).toEqual(["All", "Work ×"]);
    expect(h.titles()).toEqual(["b"]);
    await h.click(h.byText(".qx-filterbar .qx-filter-pill", "Work ×"));
    expect(h.ctx.filters).toEqual([{ kind: "tag", value: "x", negated: false }]);
  });

  // @tg: verifies:: [[openspec:matrix-board#Matrix filters#Number of matching tasks]]
  it("counts the tasks the quadrants show", async () => {
    const h = await setup({ files: { Work: "- [ ] work plan\n- [ ] Report" }, settings: { defaultSection: "matrix" } });
    h.ctx.quadListFilter = "Work";
    h.ctx.query = "work";
    h.ctx.render();
    expect(h.titles()).toEqual(["work plan", "Report"]);
    expect(text(h.$(".qx-quad-match-cnt"))).toContain("2");
    h.ctx.query = "plan";
    h.ctx.render();
    expect(h.titles()).toEqual(["work plan"]);
    expect(text(h.$(".qx-quad-match-cnt"))).toContain("1");
  });
});

describe("nothing matches the search or filters", () => {
  const files = { Home: "- [ ] a\n- [ ] w [waiting::Bob]\n- [ ] d 📅 2026-12-05" };
  const empties = (h: Harness) => h.$$(".qx-empty").map((e) => text(e));
  async function searchIn(defaultSection: string, extra: Partial<Parameters<typeof setup>[0]> = {}) {
    const h = await setup({ files, settings: { defaultSection } as never, ...extra });
    h.ctx.query = "zzz";
    h.ctx.render();
    return h;
  }

  // @tg: verifies:: [[openspec:main-view#Nothing matches the search or filters#Search without a match in All]]
  it("says No matches in All", async () => {
    expect(empties(await searchIn("all"))).toEqual(["No matches"]);
  });

  // @tg: verifies:: [[openspec:main-view#Nothing matches the search or filters#Boards with an empty text]]
  it.each([["unscheduled"], ["waiting"], ["matrix"], ["recurring"]])("says No matches in %s", async (section) => {
    const h = await setup({ files });
    h.ctx.setSection(section as never);
    h.ctx.query = "zzz";
    h.ctx.render();
    expect(empties(h).length).toBeGreaterThan(0);
    expect(new Set(empties(h))).toEqual(new Set(["No matches"]));
  });

  // @tg: verifies:: [[openspec:main-view#Nothing matches the search or filters]]
  it("says No matches while a quick filter or a chosen context hides everything", async () => {
    const h = await setup({ files, settings: { defaultSection: "all", contexts: [{ name: "Work", tags: [{ tag: "work", includeSubtags: true }], color: "blue", icon: "briefcase" }] } });
    expect(empties(h)).toEqual([]);
    h.ctx.quickFilter = "urgent";
    h.ctx.render();
    expect(empties(h)).toEqual(["No matches"]);
    h.ctx.quickFilter = "all";
    await h.ctx.setChosenContexts([{ kind: "context", name: "Work", negated: false }]);
    h.ctx.render();
    expect(empties(h)).toEqual(["No matches"]);
  });

  // @tg: verifies:: [[openspec:main-view#Nothing matches the search or filters#Filtered day of My month]]
  it("tells a filtered day of My month from a free one", async () => {
    const h = await searchIn("month");
    const day = (d: string) => h.$(`.qx-month-day-card[data-date='${d}']`)!;
    const shown = (d: string) => [text(day(d).querySelector(".qx-col-count")), text(day(d).querySelector(".qx-empty"))];
    expect(shown("2026-12-05")).toEqual(["No matches", "No matches"]);
    expect(shown("2026-12-06")).toEqual(["Free", "No tasks on this day"]);
  });

  // @tg: verifies:: [[openspec:main-view#Nothing matches the search or filters#Goals and memos]]
  it("says No matches in Goals and Memos", async () => {
    const h = await setup({ files: { ...files, [`${GOALS}/Ship v2.md`]: "", [`${MEMOS}/Meeting.md`]: "x" } });
    h.ctx.setSection("goals");
    h.ctx.goalQuery = "zzz";
    h.ctx.render();
    expect(empties(h)).toEqual(["No matches"]);
    h.ctx.setSection("memos");
    h.ctx.memoQuery = "zzz";
    h.ctx.render();
    expect(empties(h)[0]).toBe("No matches");
  });
});

describe("completed matches of My day", () => {
  // @tg: verifies:: [[openspec:main-view#Matches in other views#Completed match hidden on the board]]
  it("lists a hidden completed match under Matches in other views, unless the done list shows it", async () => {
    const h = await setup({ files: { Home: "- [x] Pay invoice 📅 2026-12-05 ✅ 2026-12-05" } });
    h.ctx.query = "invoice";
    h.ctx.render();
    await settle();
    expect(h.$$(".qx-other-match-title").map(text)).toEqual(["Pay invoice"]);
    await h.click(h.$(".qx-day-progress")!);
    expect(h.$$(".qx-other-match-title")).toHaveLength(0);
  });
});
