// @vitest-environment jsdom
// UI tests for openspec/specs/mobile/spec.md
// The phone layout itself (single-row header, sidebar as a drawer, full-screen detail drawer) is CSS
// (`@media (max-width: 760px)`, and in wider windows the classes fitLayout() sets); tests of it use the harness's `width` option, which loads the stylesheet for that
// width, and read computed styles.
import { describe, expect, it, vi } from "vitest";
import { Menu } from "obsidian";
import { css, Harness, MEMOS, settle, setup, text } from "./harness";
import { activityButton, DEFAULT_DELETED, DEFAULT_LOG, deletedFile, flush, openSection } from "./history";

/** A phone: a touch device with a view 400 pixels wide */
const PHONE = { coarse: true, width: 400 };
const cards = (h: Harness) => h.$$(".qx-day-card:not(.qx-shelf-card)");
const isOpen = (h: Harness) => h.$(".qx-rail")!.classList.contains("is-mobile-open");
const shown = (el: Element | null) => !!el && css(el).display !== "none";
const taskLine = (h: Harness, title: string) => h.row(title).querySelector(":scope > .qx-task-line")!;

describe("mobile", () => {
  describe("phone layout", () => {
    // @tg: verifies:: [[openspec:mobile#Phone layout#Open a list on a phone]]
    it("closes the sidebar drawer and shows the list after tapping the menu button and a list", async () => {
      const h = await setup({ files: { Home: "- [ ] dishes", Work: "- [ ] report" }, coarse: true });
      expect(h.$(".qx-rail")!.classList).not.toContain("is-mobile-open");
      await h.click(h.$(".qx-mobile-menu-btn")!);
      expect(h.$(".qx-rail")!.classList).toContain("is-mobile-open");
      await h.click(h.railItem("Home"));
      expect(h.$(".qx-rail")!.classList).not.toContain("is-mobile-open");
      expect(h.$(".qx-mobile-backdrop")).toBeNull();
      expect(h.titles(h.board)).toEqual(["dishes"]);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Phone header]]
    it("shows a single-row header with menu button, title, search and ⋯ buttons, and hides the sidebar", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      expect(css(h.header).flexWrap).toBe("nowrap");
      const menu = h.$(".qx-mobile-menu-btn", h.header)!;
      const title = h.$(".qx-title", h.header)!;
      const search = h.$(".qx-mobile-search-btn", h.header)!;
      const more = h.$(".qx-mobile-more-btn", h.header)!;
      for (const el of [menu, title, search, more]) expect(shown(el)).toBe(true);
      expect(text(title)).toBe("My day");
      // in this order from left to right
      const all = h.$$("*", h.header);
      const pos = [menu, title, search, more].map((el) => all.indexOf(el));
      expect(pos).toEqual([...pos].sort((a, b) => a - b));
      // the desktop controls are tucked away
      expect(shown(h.$(".qx-search-wrap", h.header))).toBe(false);
      expect(shown(h.$(".qx-view-toggles", h.header))).toBe(false);
      // the sidebar is a closed drawer, moved out of view
      expect(isOpen(h)).toBe(false);
      expect(css(h.$(".qx-rail")!).position).toBe("absolute");
      expect(css(h.$(".qx-rail")!).transform).toBe("translateX(-105%)");
      expect(h.$(".qx-mobile-backdrop")).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Search button in Memos]]
    it("shows the search box of Memos after tapping its search button", async () => {
      const h = await setup({ files: { Home: "", [`${MEMOS}/Plan.md`]: "x", [`${MEMOS}/Trip.md`]: "y" }, settings: { defaultSection: "memos" }, ...PHONE });
      expect(shown(h.$(".qx-search-wrap", h.header))).toBe(false);
      await h.click(h.$(".qx-mobile-search-btn", h.header)!);
      expect(shown(h.$(".qx-search-wrap", h.header))).toBe(true);
      await h.type(h.$<HTMLInputElement>(".qx-search", h.header)!, "trip");
      expect(h.$$(".qx-memo-title").map(text)).toEqual(["Trip"]);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Search button]]
    it("shows and focuses the search box after tapping the search button", async () => {
      const h = await setup({ files: { Home: "- [ ] dishes 📅 2026-12-05\n- [ ] report 📅 2026-12-05" }, ...PHONE });
      await h.click(h.$(".qx-mobile-search-btn")!);
      const wrap = h.$(".qx-search-wrap")!;
      expect(wrap.classList).toContain("is-mobile-open");
      expect(shown(wrap)).toBe(true);
      expect(h.$(".qx-mobile-search-btn")!.classList).toContain("is-on");
      // Over the board: the header is a stacking context (backdrop filter), so it needs a z-index itself
      const header = css(h.$(".qx-header")!);
      expect(header.position).toBe("relative");
      expect(Number(header.zIndex)).toBeGreaterThan(480);
      expect(Number(header.zIndex)).toBeLessThan(490);
      const input = h.$(".qx-search", wrap) as HTMLInputElement;
      expect(document.activeElement).toBe(input);
      await h.type(input, "dish");
      expect(h.titles(h.board)).toEqual(["dishes"]);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Backdrop closes the drawer]]
    it("closes the drawer and keeps the section when the backdrop is tapped", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE, settings: { defaultSection: "week" } });
      expect(text(h.$(".qx-header .qx-title"))).toBe("My week");
      await h.click(h.$(".qx-mobile-menu-btn")!);
      expect(isOpen(h)).toBe(true);
      expect(css(h.$(".qx-rail")!).transform).toBe("translateX(0px)");
      const backdrop = h.$(".qx-mobile-backdrop")!;
      expect(shown(backdrop)).toBe(true);
      await h.click(backdrop);
      expect(isOpen(h)).toBe(false);
      expect(h.$(".qx-mobile-backdrop")).toBeNull();
      expect(text(h.$(".qx-header .qx-title"))).toBe("My week");
      expect(h.ctx.section).toBe("week");
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Choose a section or tag in the drawer]]
    it("closes the drawer and shows the matrix or the tag filter after tapping Matrix or a tag", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work [important::yes] [urgent::yes] 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, ...PHONE });
      await h.click(h.$(".qx-mobile-menu-btn")!);
      await h.click(h.railItem("Matrix"));
      expect(isOpen(h)).toBe(false);
      expect(text(h.$(".qx-header .qx-title"))).toBe("Matrix");
      expect(h.titles(h.$(".qx-quad-card.q1")!)).toEqual(["a"]);

      await h.click(h.$(".qx-mobile-menu-btn")!);
      await h.click(h.railItem("work"));
      expect(isOpen(h)).toBe(false);
      expect(h.ctx.activeTag).toBe("work");
      expect(h.titles()).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Desktop layout above 760 pixels]]
    it("shows the sidebar beside the board and the desktop header controls in a view 1000 pixels wide", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1000 });
      const rail = h.$(".qx-rail")!;
      expect(css(rail).position).not.toBe("absolute");
      expect(css(rail).transform).toBe("none");
      expect(shown(rail)).toBe(true);
      expect(shown(h.$(".qx-rail-resizer"))).toBe(true);
      expect(rail.nextElementSibling?.nextElementSibling).toBe(h.$(".qx-main"));
      expect(h.$(".qx-board", h.$(".qx-main")!)).not.toBeNull();
      // desktop controls: search box and "Hide completed"; no phone buttons
      expect(shown(h.$(".qx-search-wrap", h.header))).toBe(true);
      expect(shown(h.$(".qx-view-toggles", h.header))).toBe(true);
      expect(h.$$("button", h.$(".qx-view-toggles", h.header)!).map((b) => b.getAttribute("aria-label"))).toEqual(["Show completed", "Hide tags", "Hide lists", "Hide dates"]);
      for (const sel of [".qx-mobile-menu-btn", ".qx-mobile-search-btn", ".qx-mobile-more-btn"]) expect(shown(h.$(sel))).toBe(false);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Narrow view in a wide window]]
    it("shows the phone header and the drawer in a wide window when the header and sidebar are switched", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1000 });
      // what fitLayout() sets for a narrow view (jsdom has no layout to measure)
      h.header.classList.add("qx-cmp-btns", "qx-cmp-span", "qx-cmp-exit", "qx-cmp-more", "qx-cmp-phone");
      h.ctx.contentEl.classList.add("qx-rail-drawer");
      expect(css(h.header).flexWrap).toBe("nowrap");
      for (const sel of [".qx-mobile-menu-btn", ".qx-mobile-search-btn", ".qx-mobile-more-btn"]) expect(shown(h.$(sel, h.header))).toBe(true);
      expect(shown(h.$(".qx-search-wrap", h.header))).toBe(false);
      expect(shown(h.$(".qx-nav", h.header))).toBe(false);
      expect(css(h.$(".qx-rail")!).position).toBe("absolute");
      expect(css(h.$(".qx-rail")!).transform).toBe("translateX(-105%)");
      expect(shown(h.$(".qx-rail-resizer"))).toBe(false);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Phone header beside the sidebar]]
    it("keeps the sidebar and hides the menu button when only the header is switched", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1000 });
      h.header.classList.add("qx-cmp-btns", "qx-cmp-span", "qx-cmp-exit", "qx-cmp-more", "qx-cmp-phone");
      expect(shown(h.$(".qx-mobile-search-btn", h.header))).toBe(true);
      expect(shown(h.$(".qx-mobile-menu-btn", h.header))).toBe(false);
      expect(css(h.$(".qx-rail")!).position).not.toBe("absolute");
      expect(shown(h.$(".qx-rail-resizer"))).toBe(true);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout]]
    it("has menu, search and ⋯ buttons, closes the drawer with its backdrop and when choosing a section or tag", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x" }, coarse: true });
      expect(h.$(".qx-mobile-menu-btn")).not.toBeNull();
      expect(h.$(".qx-mobile-search-btn")).not.toBeNull();
      expect(h.$(".qx-mobile-more-btn")).not.toBeNull();

      await h.click(h.$(".qx-mobile-menu-btn")!);
      await h.click(h.$(".qx-mobile-backdrop")!);
      expect(h.$(".qx-rail")!.classList).not.toContain("is-mobile-open");

      await h.click(h.$(".qx-mobile-menu-btn")!);
      await h.click(h.railItem("My week"));
      expect(h.$(".qx-rail")!.classList).not.toContain("is-mobile-open");
      expect(h.$(".qx-header .qx-title")!.textContent).toContain("My week");

      await h.click(h.$(".qx-mobile-menu-btn")!);
      await h.click(h.railItem("x"));
      expect(h.$(".qx-rail")!.classList).not.toContain("is-mobile-open");

      await h.click(h.$(".qx-mobile-search-btn")!);
      expect(h.$(".qx-search-wrap")!.classList).toContain("is-mobile-open");
    });
  });

  describe("narrow view in a wide window", () => {
    /** What fitLayout() sets for a view 320 pixels wide (jsdom has no layout to measure) */
    function narrow(h: Harness) {
      h.header.classList.add("qx-cmp-btns", "qx-cmp-span", "qx-cmp-exit", "qx-cmp-more", "qx-cmp-phone");
      h.ctx.contentEl.classList.add("qx-rail-drawer");
      h.ctx.contentEl.parentElement!.classList.add("qx-narrow-view");
    }

    // @tg: verifies:: [[openspec:mobile#Phone layout#Boards in a narrow view]]
    it("lays out the day cards as on a phone", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1400 });
      const card = h.$(".qx-day-card")!;
      const desktop = css(card.querySelector(".qx-day-card-head")!).padding;
      narrow(h);
      expect(css(card).borderRadius).toBe("14px");
      expect(css(card.querySelector(".qx-day-card-head")!).padding).not.toBe(desktop);
      expect(css(card.querySelector(".qx-day-card-head")!).padding).toBe("11px 12px 8px");
      expect(css(h.$(".qx-rail")!).position).toBe("absolute");
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Filter bar in a narrow view]]
    it("keeps the filter bar on one line that scrolls sideways", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" }, width: 1400 });
      const bar = h.$(".qx-filterbar")!;
      expect(css(bar).flexWrap).toBe("wrap");
      narrow(h);
      expect(css(bar).flexWrap).toBe("nowrap");
      expect(css(bar).overflowX).toBe("auto");
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Detail drawer in a narrow view]]
    it("lets the detail drawer cover the board with a Back button", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1400 });
      narrow(h);
      await h.click(taskLine(h, "a"));
      const detail = h.detail!;
      expect(css(detail).position).toBe("absolute");
      expect(css(detail).width).toBe("100%");
      expect(shown(detail.querySelector(".qx-mobile-back-btn"))).toBe(true);
      expect(css(h.root).position).toBe("relative");
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Dialogs follow the window]]
    it("keeps the desktop layout of dialogs", async () => {
      const h = await setup({ files: { Home: "" }, width: 1400 });
      narrow(h);
      await h.runCommand("quick-add");
      const btns = h.modal.contentEl.querySelector(".qx-modal-btns");
      if (btns) expect(css(btns).display).toBe("flex");
      expect(h.modal.contentEl.closest(".qx-narrow-view")).toBeNull();
    });

    it("keeps the desktop layout without the class", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1400 });
      expect(css(h.$(".qx-day-card-head")!).padding).toBe("13px 16px 10px");
    });
  });

  describe("overflow menu", () => {
    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Daily report on a phone]]
    it("copies the daily report from ⋯ in My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Copy daily report");
      expect(h.clipboard.text).toContain("## Daily report · 2026-12-05 Sat");
      expect(h.notices.at(-1)).toBe("Daily report copied");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Menu in My day]]
    it("offers day navigation, day spans, report, Hide/Show completed, sort, batch edit and undo in My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, ...PHONE });
      const open = () => h.click(h.$(".qx-mobile-more-btn")!);
      await open();
      expect(h.menu.titles().filter(Boolean)).toEqual([
        "What now?",
        "Previous day",
        "Back to today",
        "Next day",
        "Today only",
        "3 days",
        "7 days",
        "Board layout",
        "Copy daily report",
        "Show completed",
        "Change sort (current: Priority first)",
        "Batch edit",
        "Hide tags",
        "Hide lists",
        "Hide dates",
        "No grouping",
        "Group by context",
        "Group by list",
        "Group by grouping rules",
        "Paste tasks from clipboard",
      ]);
      await h.chooseMenu("Show completed");
      await open();
      expect(h.menu.titles()).toContain("Hide completed");
      expect(h.menu.titles()).not.toContain("Show completed");
      expect(h.menu.titles().some((t) => t.startsWith("Undo"))).toBe(false);

      await h.click(h.$(".qx-circle", h.row("a"))!);
      await open();
      expect(h.menu.titles().filter(Boolean).at(-1)).toBe('Undo: complete "a"');
      await h.chooseMenu('Undo: complete "a"');
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Deadline-only tasks from the menu]]
    it("shows and hides the deadline-only tasks of Unscheduled", async () => {
      const h = await setup({ files: { Home: "- [ ] a 🗓️ 2026-12-31" }, ...PHONE, settings: { defaultSection: "unscheduled" } });
      expect(h.queryByText(".qx-task-title", "a")).toBeNull();
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Show deadline-only tasks");
      expect(h.row("a")).not.toBeNull();
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("Hide deadline-only tasks");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Menu in My week]]
    it("offers week navigation in My week", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE, settings: { defaultSection: "week" } });
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean).slice(0, 4)).toEqual(["What now?", "Previous week", "Back to this week", "Next week"]);
      await h.chooseMenu("Next week");
      expect(h.ctx.planOffset.week).toBe(7);
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Back to this week");
      expect(h.ctx.planOffset.week).toBe(0);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Menu in My week]]
    it("offers Board layout and the shown week's report after the week navigation in My week", async () => {
      const h = await setup({ files: { Home: "" }, ...PHONE, settings: { defaultSection: "week" } });
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean).slice(0, 5)).toEqual(["What now?", "Previous week", "Back to this week", "Next week", "Board layout"]);
      await h.chooseMenu("Next week");
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Copy weekly report");
      expect(h.clipboard.text.split("\n")[0]).toBe("## Weekly report · 2026-12-07 ~ 2026-12-13");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Board layout from the menu]]
    it("shows the timeline after Board layout, then offers List layout and neither batch nor groups", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE, settings: { defaultSection: "week" } });
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("Batch edit");
      await h.chooseMenu("Board layout");
      expect(h.$(".qx-tlb")).not.toBeNull();
      expect(h.saved.weekLayout).toBe("board");
      await h.click(h.$(".qx-mobile-more-btn")!);
      const titles = h.menu.titles();
      expect(titles).toContain("List layout");
      expect(titles).not.toContain("Board layout");
      expect(titles).not.toContain("Batch edit");
      expect(titles).not.toContain("No grouping");
      expect(titles).not.toContain("Group by list");
      await h.chooseMenu("List layout");
      expect(h.$(".qx-tlb")).toBeNull();
      expect(cards(h)).toHaveLength(7);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Menu in My month]]
    it("offers month navigation, Completed only and the monthly report in My month", async () => {
      const h = await setup({ files: { Home: "- [ ] z\n- [x] a 📅 2026-12-05 ✅ 2026-12-05" }, ...PHONE, settings: { defaultSection: "month" } });
      await h.click(h.$(".qx-mobile-more-btn")!);
      const titles = h.menu.titles().filter(Boolean);
      expect(titles.slice(0, 4)).toEqual(["What now?", "Previous month", "Back to this month", "Next month"]);
      expect(titles).toEqual(expect.arrayContaining(["Completed only", "Copy monthly report", "Batch edit"]));
      await h.chooseMenu("Copy monthly report");
      expect(h.clipboard.text).toContain("2026-12");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Menu on a list's page]]
    it("holds the list's menu entries on the page of a list", async () => {
      const h = await setup({ files: { Work: "- [ ] a" }, settings: { defaultSection: "list" }, ...PHONE });
      h.ctx.activeListName = "Work";
      h.ctx.section = "single-list";
      h.ctx.render();
      await settle();
      expect(getComputedStyle(h.$(".qx-title-more")!).display).toBe("none");
      await h.click(h.$(".qx-mobile-more-btn")!);
      const titles = h.menu.layout();
      const at = titles.indexOf("Edit list");
      expect(titles.slice(at, at + 8)).toEqual(["Edit list", "Move up / left", "Move down / right", "Pin to favorites", "Save as template…", "Open file", "---", "Delete list"]);
      expect(titles.filter((x) => /^Paste/.test(x))).toHaveLength(1);
      expect(titles[at - 1]).toBe("---");
      expect(titles[at - 2]).toBe("Select all");
      await h.chooseMenu("Pin to favorites");
      expect(h.saved.pinnedLists).toEqual(["Work"]);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Batch mode from the menu]]
    it("starts batch mode from ⋯ in All and then offers Exit batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, ...PHONE });
      await h.click(h.railItem("All"));
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Batch edit");
      expect(h.ctx.batchMode).toBe(true);
      expect(h.$(".qx-batchbar")).not.toBeNull();
      expect(h.$$(".qx-batch-chk")).toHaveLength(2);

      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("Exit batch mode");
      expect(h.menu.titles()).not.toContain("Batch edit");
      await h.chooseMenu("Exit batch mode");
      expect(h.ctx.batchMode).toBe(false);
      expect(h.$(".qx-batchbar")).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Batch mode in My month and Schedule]]
    it.each(["month", "schedule"] as const)("offers Batch edit in %s", async (section) => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: { defaultSection: section }, ...PHONE });
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Batch edit");
      expect(h.ctx.batchMode).toBe(true);
      expect(h.$(".qx-batch-chk")).not.toBeNull();
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("Exit batch mode");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Board layout of All from the menu]]
    it("switches the layout of All from the menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" }, ...PHONE });
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles()).toEqual(expect.arrayContaining(["List", "Board", "Matrix", "By status", "By list"]));
      await h.chooseMenu("Board");
      expect(h.$(".qx-col")).not.toBeNull();
      expect(h.saved.boardLayout).toBe("kanban");
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.items.filter((i) => i.checked).map((i) => i.title)).toEqual(["Board", "By list", "No grouping"]);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Fit my day from the menu]]
    it("opens the timetable preview from ⋯ in Schedule", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-21" }, ...PHONE, now: "2026-12-21T08:00", settings: { defaultSection: "schedule" } });
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean).slice(0, 5)).toEqual(["What now?", "Previous day", "Back to today", "Next day", "Fit my day"]);
      await h.chooseMenu("Fit my day");
      expect(h.$(".qx-fit-bar")).not.toBeNull();
      expect(h.$$(".qx-tl-block").map((b) => text(b.querySelector(".qx-tl-time")))).toEqual(["09:00–09:30"]);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Fit my day unavailable]]
    it("disables Fit my day in ⋯ on a day before today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-20" }, ...PHONE, now: "2026-12-21T08:00", settings: { defaultSection: "schedule", autoPostpone: false } });
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Previous day");
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menuItem("Fit my day").disabled).toBe(true);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu]]
    it("names Re-fit from now in ⋯ like the board's button", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]" }, ...PHONE, now: "2026-12-21T08:00", settings: { defaultSection: "schedule" } });
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("Re-fit from now");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Chosen entry in the menu]]
    it("marks the chosen day span with the menu's check mark", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      const checked = async () => {
        await h.click(h.$(".qx-mobile-more-btn")!);
        return h.menu.items.filter((i) => i.checked).map((i) => i.title);
      };
      expect(await checked()).toEqual(["3 days", "No grouping"]);
      await h.chooseMenu("7 days");
      expect(await checked()).toEqual(["7 days", "No grouping"]);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Menu in My month]]
    it("offers the sort in My month", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: { defaultSection: "month" }, ...PHONE });
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("Change sort (current: Priority first)");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu]]
    it("offers navigation, day span, Completed only, report, Hide completed, sort, batch and undo per section", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean)).toEqual([
        "What now?",
        "Previous day",
        "Back to today",
        "Next day",
        "Today only",
        "3 days",
        "7 days",
        "Board layout",
        "Copy daily report",
        "Show completed",
        "Change sort (current: Priority first)",
        "Batch edit",
        "Hide tags",
        "Hide lists",
        "Hide dates",
        "No grouping",
        "Group by context",
        "Group by list",
        "Group by grouping rules",
        "Paste tasks from clipboard",
      ]);
      await h.chooseMenu("Next day");
      expect(text(h.$(".qx-day-card-title"))).toContain("Tomorrow");
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Back to today");

      await h.click(h.$(".qx-circle", h.row("a"))!);
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles().at(-1)).toBe('Undo: complete "a"');

      await h.click(h.railItem("My week"));
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean).slice(0, 4)).toEqual(["What now?", "Previous week", "Back to this week", "Next week"]);

      await h.click(h.railItem("My month"));
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean)).toEqual(expect.arrayContaining(["Previous month", "Back to this month", "Next month", "Completed only", "Copy monthly report"]));
      await h.chooseMenu("Completed only");
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.items.filter((i) => i.checked).map((i) => i.title)).toEqual(["Completed only", "No grouping"]);
    });
  });

  describe("touch gestures", () => {
    // @tg: verifies:: [[openspec:mobile#Touch gestures#Vertical scroll is not a swipe]]
    it("keeps the detail drawer open on a vertical scroll", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.row("a").querySelector(":scope > .qx-task-line")!);
      await h.touch(h.detail!, { x: 100, y: 100 }, { x: 140, y: 400 });
      expect(h.detail).not.toBeNull();
      await h.touch(h.detail!, { x: 100, y: 100 }, { x: 170, y: 105 }); // only 70 px but horizontal: closes
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Touch gestures#Swipe the sidebar drawer left]]
    it("closes the sidebar drawer after a 100 pixel swipe to the left", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.click(h.$(".qx-mobile-menu-btn")!);
      // a swipe to the right doesn't close it
      await h.touch(h.$(".qx-rail")!, { x: 100, y: 100 }, { x: 200, y: 110 });
      expect(isOpen(h)).toBe(true);
      await h.touch(h.$(".qx-rail")!, { x: 200, y: 100 }, { x: 100, y: 110 });
      expect(isOpen(h)).toBe(false);
      expect(text(h.$(".qx-header .qx-title"))).toBe("My day");
    });

    // @tg: verifies:: [[openspec:mobile#Touch gestures#Swipe the detail drawer right]]
    it("closes the detail drawer after a 100 pixel swipe to the right", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.click(taskLine(h, "a"));
      // a swipe to the left doesn't close it
      await h.touch(h.detail!, { x: 200, y: 100 }, { x: 100, y: 110 });
      expect(h.detail).not.toBeNull();
      await h.touch(h.detail!, { x: 100, y: 100 }, { x: 200, y: 110 });
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Touch gestures#Short swipe]]
    it("keeps the detail drawer open after a 40 pixel swipe to the right", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.click(taskLine(h, "a"));
      await h.touch(h.detail!, { x: 100, y: 100 }, { x: 140, y: 100 });
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Touch gestures#Long-press a task]]
    it("opens the task's menu on a long press", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.touch(taskLine(h, "a"), { x: 50, y: 50 }, { x: 50, y: 50 }, 600);
      expect(h.menu.titles()).toEqual(expect.arrayContaining(["Delete"]));
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Touch gestures#No dragging on touch]]
    it("doesn't drag a task to another list, day or quadrant on a touch device", async () => {
      const files = { Home: "- [ ] h", Work: "- [ ] w 📅 2026-12-05" };
      const list = await setup({ files, ...PHONE, settings: { defaultSection: "all" } });
      expect(list.row("w").draggable).toBe(false);
      await list.touch(taskLine(list, "w"), { x: 50, y: 50 }, { x: 50, y: 300 });
      await list.drag(list.row("w"), list.$(".qx-list-section[data-list='Home']")!);
      expect(list.lines("Home")).toEqual(["- [ ] h"]);
      expect(list.lines("Work")).toEqual(["- [ ] w 📅 2026-12-05"]);

      const day = await setup({ files, ...PHONE });
      const tomorrow = day.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes("Tomorrow"))!;
      expect(day.row("w").draggable).toBe(false);
      await day.drag(day.row("w"), tomorrow);
      expect(day.lines("Work")).toEqual(["- [ ] w 📅 2026-12-05"]);

      const matrix = await setup({ files, ...PHONE, settings: { defaultSection: "matrix" } });
      expect(matrix.row("w").draggable).toBe(false);
      await matrix.drag(matrix.row("w"), matrix.$(".qx-quad-card.q1")!);
      expect(matrix.lines("Work")).toEqual(["- [ ] w 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:mobile#Touch gestures#No dragging of sidebar entries on touch]]
    it("doesn't drag lists, contexts, kanban columns and memos on a touch device", async () => {
      const contexts = [{ name: "At work", tags: [{ tag: "work", includeSubtags: true }], color: "blue", icon: "layers" }];
      const h = await setup({ files: { Home: "- [ ] h", Work: "", "Projects/Memos/Note.md": "x" }, ...PHONE, settings: { defaultSection: "all", boardLayout: "kanban", contexts } });
      expect(h.railItem("Home").draggable).toBe(false);
      expect(h.railItem("At work").draggable).toBe(false);
      for (const head of h.$$<HTMLElement>(".qx-col[data-list] .qx-col-head")) expect(head.draggable).toBe(false);
      await h.click(h.railItem("Memos"));
      expect(h.$$<HTMLElement>(".qx-memo-item").map((m) => m.draggable)).toEqual([false]);
    });

    // @tg: verifies:: [[openspec:mobile#Touch gestures]]
    it("closes the sidebar drawer with a left swipe, opens the task menu on long press and disables dragging", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.$(".qx-mobile-menu-btn")!);
      await h.touch(h.$(".qx-rail")!, { x: 200, y: 100 }, { x: 60, y: 110 });
      expect(h.$(".qx-rail")!.classList).not.toContain("is-mobile-open");

      const line = h.row("a").querySelector(":scope > .qx-task-line")!;
      await h.touch(line, { x: 50, y: 50 }, { x: 50, y: 50 }, 400);
      expect(Menu.last).toBeNull();
      await h.touch(line, { x: 50, y: 50 }, { x: 50, y: 50 }, 500);
      expect(h.menu.titles()).toContain("Delete");
      expect(h.row("a").draggable).toBe(false);
    });
  });

  describe("detail drawer on phones", () => {
    // @tg: verifies:: [[openspec:mobile#Detail drawer on phones#Back button]]
    it("saves pending edits and closes with ‹ Back", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.row("a").querySelector(":scope > .qx-task-line")!);
      const back = h.$(".qx-mobile-back-btn", h.detail!)!;
      expect(text(back)).toBe("‹ Back");
      const note = h.$(".qx-detail-note", h.detail!) as HTMLTextAreaElement;
      note.value = "typed";
      note.dispatchEvent(new Event("input", { bubbles: true }));
      back.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await h.advance(0);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "  > typed"]);
    });

    // @tg: verifies:: [[openspec:mobile#Detail drawer on phones#Long subtask in a narrow drawer]]
    it("lets a long subtask title shrink to the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n  - [ ] a very long title of a subtask that does not fit" }, ...PHONE });
      await h.click(taskLine(h, "a"));
      expect(css(h.$(".qx-subtask input[type=text]", h.detail!)!).minWidth).toBe("0px");
    });

    // @tg: verifies:: [[openspec:mobile#Detail drawer on phones#Drawer below the header]]
    it("covers the board below the header, with ‹ Back at the top and the footer buttons above the mobile toolbar", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.click(taskLine(h, "a"));
      const d = css(h.detail!);
      expect(d.position).toBe("absolute");
      expect(d.inset).toBe("0px");
      expect(d.width).toBe("100%");
      expect(d.height).toBe("100%");
      // in the board's area, so the header stays in view
      expect(h.detail!.closest(".qx-body")).not.toBeNull();
      expect(shown(h.$(".qx-header"))).toBe(true);
      expect(h.$(".qx-header")!.closest(".qx-body")).toBeNull();
      // above the sidebar's backdrop layer and the board
      expect(Number(d.zIndex)).toBeGreaterThan(100);

      const back = h.$(".qx-mobile-back-btn", h.detail!)!;
      expect(shown(back)).toBe(true);
      expect(back.closest(".qx-detail-head")).toBe(h.detail!.firstElementChild);
      expect(text(back)).toBe("‹ Back");

      const btns = h.$(".qx-detail-btns", h.detail!)!;
      expect(shown(btns)).toBe(true);
      expect(h.detail!.lastElementChild).toBe(btns);
      // room at the bottom for Obsidian's mobile toolbar
      expect(parseFloat(css(btns).paddingBottom)).toBeGreaterThanOrEqual(60);
    });

    // @tg: verifies:: [[openspec:mobile#Detail drawer on phones]]
    it("keeps the footer buttons in the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.row("a").querySelector(":scope > .qx-task-line")!);
      expect(h.$$(".qx-detail-btns button", h.detail!).map(text)).toEqual(["Complete", "Failed", "Open file", "Delete"]);
    });
  });
});

describe("mobile: Recently deleted and Activity", () => {
  const PHONE_ = { coarse: true, width: 400 };
  async function withKept(titles: string[]) {
    const h = await setup({ ...PHONE_, open: false, files: { Home: "" } });
    h.vault.seedHidden(DEFAULT_DELETED, deletedFile(titles.map((t, i): [string, string, string[]] => [`2026-12-04 1${i}:00`, "Home", [`- [ ] ${t}`]])));
    await h.openView();
    await flush(h);
    return h;
  }

  // @tg: verifies:: [[openspec:mobile#Recently deleted on phones#Open from the drawer]]
  it("opens Recently deleted with the Activity button of the drawer and the ⋯ menu", async () => {
    const h = await withKept(["a"]);
    await h.click(h.$(".qx-mobile-menu-btn")!);
    await h.click(activityButton(h));
    await flush(h);
    expect(h.$(".qx-rail")!.classList).not.toContain("is-mobile-open");
    // The header's button row is hidden on phones
    await h.click(h.$(".qx-header .qx-mobile-more-btn")!);
    const views = () => Menu.last!.items.filter((i) => !i.isSeparator).slice(2, 4).map((i) => [i.title, i.checked]);
    expect(views()).toEqual([["Changes", true], ["Recently deleted", false]]);
    await h.chooseMenu("Recently deleted");
    await flush(h);
    await h.click(h.$(".qx-header .qx-mobile-more-btn")!);
    expect(views()).toEqual([["Changes", false], ["Recently deleted", true]]);
    expect(h.$$(".qx-deleted-row")).toHaveLength(1);
  });

  // @tg: verifies:: [[openspec:mobile#Recently deleted on phones#Menu in Recently deleted]]
  it("offers Empty recently deleted and undo in the ⋯ menu, and no sort, batch or groups entries", async () => {
    const h = await withKept(["a", "b"]);
    await openSection(h, "Recently deleted");
    await h.click(h.byText("button", "Restore", h.$$(".qx-deleted-row")[0]));
    await flush(h);
    await h.click(h.$(".qx-header .qx-mobile-more-btn")!);
    const titles = Menu.last!.items.filter((i) => !i.isSeparator).map((i) => i.title);
    expect(titles.slice(0, 5)).toEqual(["What now?", "View mode", "Changes", "Recently deleted", "Empty recently deleted"]);
    expect(Menu.last!.items.filter((i) => i.isLabel).map((i) => i.title)).toEqual(["View mode"]);
    expect(titles.some((t) => t.startsWith("Undo: "))).toBe(true);
    expect(titles.some((t) => /sort|batch|groups/i.test(t))).toBe(false);
  });

  // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Nothing in the menu]]
  it("offers only What now and the views in an empty Recently deleted with nothing to undo", async () => {
    const h = await withKept([]);
    await openSection(h, "Recently deleted");
    await h.click(h.$(".qx-header .qx-mobile-more-btn")!);
    expect(Menu.last!.items.filter((i) => !i.isSeparator).map((i) => i.title)).toEqual(["What now?", "View mode", "Changes", "Recently deleted"]);
  });

  // @tg: verifies:: [[openspec:mobile#Recently deleted on phones#Restore on a phone]]
  it("restores with the Restore button, which is shown without hovering", async () => {
    const h = await withKept(["a"]);
    await openSection(h, "Recently deleted");
    const btn = h.byText("button", "Restore", h.$$(".qx-deleted-row")[0]);
    expect(css(btn).display).not.toBe("none");
    expect(css(h.$(".qx-deleted-row .qx-history-actions")!).display).not.toBe("none");
    await h.click(btn);
    await flush(h);
    expect(h.lines("Home")).toEqual(["- [ ] a"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Activity button#Open Activity from the drawer]]
  it("closes the drawer and shows Activity", async () => {
    const h = await withKept([]);
    await h.click(h.$(".qx-mobile-menu-btn")!);
    await h.click(activityButton(h));
    await flush(h);
    expect(h.$(".qx-rail")!.classList).not.toContain("is-mobile-open");
    expect(text(h.$(".qx-title"))).toBe("Activity");
  });

  // @tg: verifies:: [[openspec:activity-log#Clearing the log#Clear on a phone]]
  it("offers Clear log in the ⋯ menu of Activity", async () => {
    const h = await setup({ ...PHONE_, open: false });
    h.vault.seedHidden(DEFAULT_LOG, '# Activity log\n\n## 2026-12-05\n\n- 09:00 add "a" [list:: Home]\n');
    await h.openView();
    await h.click(activityButton(h));
    await flush(h);
    await h.click(h.$(".qx-header .qx-mobile-more-btn")!);
    expect(Menu.last!.items.filter((i) => !i.isSeparator).map((i) => i.title)).toContain("Clear log");
  });
});

// Row swipes: the finger starts in the middle of the row's line (x = 200), away from the screen's edges
const X = 200;
const Y = 100;
const line = (h: Harness, title: string) => h.row(title).querySelector<HTMLElement>(":scope > .qx-task-line")!;
const swipeBy = (h: Harness, el: Element, dx: number, opts?: { holdMs?: number; lift?: boolean }) =>
  h.swipe(el, [{ x: X, y: Y }, { x: X + dx, y: Y }], opts);
const tray = (h: Harness, title: string) => h.row(title).querySelector<HTMLElement>(":scope > .qx-swipe-tray:not([hidden])");
const strip = (h: Harness, title: string) => h.row(title).querySelector<HTMLElement>(":scope > .qx-swipe-strip:not([hidden])");
const status = (h: Harness, title: string) => h.store.lists.flatMap((l) => l.tasks.flatMap((t) => [t, ...t.children])).find((t) => t.title === title)?.status;

describe("mobile: row swipes", () => {
  describe("swipe to complete", () => {
    // @tg: verifies:: [[openspec:mobile#Swipe to complete#Complete by swiping]]
    it("completes a task swiped 100 pixels to the right and keeps the detail drawer closed", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      const el = line(h, "a");
      await swipeBy(h, el, 100);
      await h.click(el); // the click a real swipe may cause
      expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-05 ✅ 2026-12-05"]);
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Swipe to complete#Strip while swiping]]
    it("uncovers a strip with Complete at 40 pixels that turns solid green past 72", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      const el = line(h, "a");
      await swipeBy(h, el, 40, { lift: false });
      expect(el.style.transform).toBe("translateX(40px)");
      expect(text(strip(h, "a"))).toBe("✓Complete");
      expect(strip(h, "a")!.classList).not.toContain("is-armed");
      // the finger moves on (a touch on a moved row continues from where the row is)
      await h.swipe(el, [{ x: X + 40, y: Y }, { x: X + 80, y: Y }], { lift: false });
      expect(el.style.transform).toBe("translateX(80px)");
      expect(strip(h, "a")!.classList).toContain("is-armed");
    });

    // @tg: verifies:: [[openspec:mobile#Swipe to complete#Short swipe to the right]]
    it("moves the row back after a 50 pixel swipe and leaves the task open", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await swipeBy(h, line(h, "a"), 50);
      expect(line(h, "a").style.transform).toBe("");
      expect(strip(h, "a")).toBeNull();
      expect(status(h, "a")).toBe(" ");
    });

    // @tg: verifies:: [[openspec:mobile#Swipe to complete#Swiping back before lifting]]
    it("leaves the task open when the row is moved to 100 pixels and back to 30 before lifting", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.swipe(line(h, "a"), [{ x: X, y: Y }, { x: X + 100, y: Y }, { x: X + 30, y: Y }]);
      expect(status(h, "a")).toBe(" ");
      expect(line(h, "a").style.transform).toBe("");
    });

    // @tg: verifies:: [[openspec:mobile#Swipe to complete#Reopen by swiping]]
    it("shows Reopen on a completed task and reopens it", async () => {
      const h = await setup({ files: { Home: "- [ ] z\n- [x] a 📅 2026-12-05 ✅ 2026-12-05" }, ...PHONE, settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: false, month: false } } });
      await h.click(h.$(".qx-done-head")!);
      const el = line(h, "a");
      await swipeBy(h, el, 100, { lift: false });
      expect(text(strip(h, "a"))).toBe("✓Reopen");
      await h.lift(el, { x: X + 100, y: Y });
      expect(h.lines("Home")).toEqual(["- [ ] z", "- [ ] a 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:mobile#Swipe to complete#Swipe a subtask]]
    it("completes a subtask swiped to the right and leaves its task open", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n  - [ ] b" }, ...PHONE });
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      await swipeBy(h, line(h, "b"), 100);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "  - [x] b ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:mobile#Swipe to complete]]
    it("completes like the circle, vibrating once when the strip turns green", async () => {
      const vibrate = vi.fn();
      Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await swipeBy(h, line(h, "a"), 120);
      expect(vibrate).toHaveBeenCalledTimes(1);
      expect(status(h, "a")).toBe("x");
      delete (navigator as { vibrate?: unknown }).vibrate;
    });
  });

  describe("swipe tray", () => {
    // @tg: verifies:: [[openspec:mobile#Swipe tray#Reveal the tray]]
    it("leaves the row moved left with a ⋯ button after an 80 pixel swipe to the left", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await swipeBy(h, line(h, "a"), -80);
      expect(line(h, "a").style.transform).toBe("translateX(-56px)");
      expect(tray(h, "a")!.querySelector(".qx-swipe-more")!.getAttribute("aria-label")).toBe("More options");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
      expect(Menu.last).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Swipe tray#Open the menu from the tray]]
    it("opens the task menu and closes the tray when ⋯ is tapped", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await swipeBy(h, line(h, "a"), -80);
      const more = tray(h, "a")!.querySelector(".qx-swipe-more")!;
      await h.touch(more, { x: 380, y: Y });
      await h.click(more);
      expect(h.menu.titles()).toEqual(expect.arrayContaining(["Mark complete", "Delete"]));
      expect(tray(h, "a")).toBeNull();
      expect(line(h, "a").style.transform).toBe("");
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Swipe tray#Short swipe to the left]]
    it("moves the row back and shows no tray after a 30 pixel swipe to the left", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await swipeBy(h, line(h, "a"), -30);
      expect(line(h, "a").style.transform).toBe("");
      expect(tray(h, "a")).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Swipe tray#Tap the row to close the tray]]
    it("closes the tray on a tap on the row without opening the detail drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await swipeBy(h, line(h, "a"), -80);
      await h.touch(line(h, "a"), { x: X, y: Y });
      await h.click(line(h, "a"));
      expect(tray(h, "a")).toBeNull();
      expect(line(h, "a").style.transform).toBe("");
      expect(h.detail).toBeNull();
      // the next tap opens it as usual
      await h.touch(line(h, "a"), { x: X, y: Y });
      await h.click(line(h, "a"));
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Swipe tray#Scrolling closes the tray]]
    it("closes the tray when the board scrolls", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await swipeBy(h, line(h, "a"), -80);
      h.board.dispatchEvent(new Event("scroll"));
      expect(tray(h, "a")).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Swipe tray#One tray at a time]]
    it("closes the tray of one row when another row is swiped to the left", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, ...PHONE });
      await swipeBy(h, line(h, "a"), -80);
      await swipeBy(h, line(h, "b"), -80);
      expect(tray(h, "a")).toBeNull();
      expect(line(h, "a").style.transform).toBe("");
      expect(tray(h, "b")).not.toBeNull();
      expect(h.$$(".qx-swipe-tray")).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:mobile#Swipe tray#Tray of a subtask]]
    it("opens the subtask's own menu from its tray", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n  - [ ] b" }, ...PHONE });
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      await swipeBy(h, line(h, "b"), -80);
      const more = tray(h, "b")!.querySelector(".qx-swipe-more")!;
      await h.touch(more, { x: 380, y: Y });
      await h.click(more);
      expect(h.menu.titles()).toContain("Move to new task");
    });

    // @tg: verifies:: [[openspec:mobile#Swipe tray]]
    it("closes the tray on a swipe back to the right, on a tap outside the board and when batch mode starts", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await swipeBy(h, line(h, "a"), -80);
      await swipeBy(h, line(h, "a"), 60);
      expect(tray(h, "a")).toBeNull();
      expect(line(h, "a").style.transform).toBe("");
      expect(status(h, "a")).toBe(" ");

      await swipeBy(h, line(h, "a"), -80);
      await h.touch(h.header, { x: X, y: 20 });
      expect(tray(h, "a")).toBeNull();

      await swipeBy(h, line(h, "a"), -80);
      h.ctx.batchMode = true;
      await settle();
      expect(h.$(".qx-swipe-tray")).toBeNull();
    });
  });

  describe("swipe recognition", () => {
    // @tg: verifies:: [[openspec:mobile#Swipe recognition#Vertical scroll over rows]]
    it("leaves a movement 100 down and 20 right to scrolling", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      const moves = await h.swipe(line(h, "a"), [{ x: X, y: Y }, { x: X + 20, y: Y + 100 }]);
      expect(moves.some((e) => e.defaultPrevented)).toBe(false);
      expect(line(h, "a").style.transform).toBe("");
      expect(status(h, "a")).toBe(" ");
    });

    // @tg: verifies:: [[openspec:mobile#Swipe recognition#Diagonal movement]]
    it("doesn't complete on a movement 100 right and 80 down", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.swipe(line(h, "a"), [{ x: X, y: Y }, { x: X + 100, y: Y + 80 }]);
      expect(status(h, "a")).toBe(" ");
    });

    // @tg: verifies:: [[openspec:mobile#Swipe recognition#Scroll that turns sideways]]
    it("doesn't turn a scroll into a swipe when the finger turns sideways", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.swipe(line(h, "a"), [{ x: X, y: Y }, { x: X, y: Y + 60 }, { x: X + 120, y: Y + 60 }]);
      expect(status(h, "a")).toBe(" ");
      await h.swipe(line(h, "a"), [{ x: X, y: Y }, { x: X, y: Y + 60 }, { x: X - 120, y: Y + 60 }]);
      expect(tray(h, "a")).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Swipe recognition#Touch at the screen edge]]
    it("ignores a swipe that starts 10 pixels from the left or right edge of the screen", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.swipe(line(h, "a"), [{ x: 10, y: Y }, { x: 130, y: Y }]);
      expect(line(h, "a").style.transform).toBe("");
      expect(status(h, "a")).toBe(" ");
      const right = window.innerWidth - 10;
      await h.swipe(line(h, "a"), [{ x: right, y: Y }, { x: right - 100, y: Y }]);
      expect(tray(h, "a")).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Swipe recognition#No long press during a swipe]]
    it("opens no task menu when a row is held 30 pixels to the right for a second", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      const el = line(h, "a");
      await swipeBy(h, el, 30, { holdMs: 1000 });
      expect(Menu.last).toBeNull();
      expect(status(h, "a")).toBe(" ");
    });

    // @tg: verifies:: [[openspec:mobile#Swipe recognition#Swipe starting on a tag chip]]
    it("completes a task swiped from its tag chip without setting a tag filter", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work 📅 2026-12-05" }, ...PHONE });
      const chip = h.$(".qx-task-tag", h.row("a"))!;
      await swipeBy(h, chip, 100);
      await h.click(chip); // the click a real swipe may cause
      expect(status(h, "a")).toBe("x");
      expect(h.ctx.filters ?? []).toEqual([]);
      expect(h.$(".qx-filter-pill, .qx-filterbar .qx-pill")).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Swipe recognition#Reduced motion]]
    it("puts the row back at once, without sliding, while reduced motion is asked for", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await swipeBy(h, line(h, "a"), 50);
      expect(line(h, "a").style.transform).toBe("");
      expect(line(h, "a").style.transition).toBe("");
      expect(strip(h, "a")).toBeNull();

      // without reduced motion the row slides back
      const m = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE, motion: true });
      await swipeBy(m, line(m, "a"), 50, { lift: false });
      await m.lift(line(m, "a"), { x: X + 50, y: Y });
      expect(line(m, "a").style.transition).toContain("transform");
      await m.advance(300);
      expect(line(m, "a").style.transition).toBe("");
    });

    // @tg: verifies:: [[openspec:mobile#Swipe recognition]]
    it("keeps the moves of a recognized swipe from scrolling the board and from Obsidian", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      const outside: Event[] = [];
      const listen = (ev: Event) => outside.push(ev);
      document.addEventListener("touchmove", listen);
      const moves = await swipeBy(h, line(h, "a"), -80);
      document.removeEventListener("touchmove", listen);
      // the first moves, below 10 pixels, are still undecided; every later one is kept
      expect(moves.slice(2).every((e) => e.defaultPrevented)).toBe(true);
      expect(outside).toHaveLength(1);
    });
  });

  describe("where swipes apply", () => {
    // @tg: verifies:: [[openspec:mobile#Where swipes apply#Mouse on a narrow window]]
    it("keeps dragging rows with a mouse in a narrow window, and touches there do nothing", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 400 });
      expect(h.row("a").draggable).toBe(true);
      expect(h.board.classList).not.toContain("qx-row-swipes");
      await swipeBy(h, line(h, "a"), 100);
      expect(status(h, "a")).toBe(" ");
    });

    // @tg: verifies:: [[openspec:mobile#Where swipes apply#Tablet in the wide layout]]
    it("completes a task swiped on a tablet in the wide layout", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true, width: 1000 });
      await swipeBy(h, line(h, "a"), 100);
      expect(status(h, "a")).toBe("x");
    });

    // @tg: verifies:: [[openspec:mobile#Where swipes apply#Board that scrolls sideways]]
    it("leaves a sideways movement to a board that scrolls sideways", async () => {
      const h = await setup({
        files: { A: "- [ ] a", B: "- [ ] b", C: "- [ ] c", D: "- [ ] d" },
        coarse: true,
        width: 1000,
        settings: { defaultSection: "all", boardLayout: "kanban" },
      });
      Object.defineProperty(h.board, "scrollWidth", { value: 1300, configurable: true });
      Object.defineProperty(h.board, "clientWidth", { value: 1000, configurable: true });
      const moves = await swipeBy(h, line(h, "a"), -100);
      expect(moves.some((e) => e.defaultPrevented)).toBe(false);
      expect(tray(h, "a")).toBeNull();
      // and the rows keep the board's sideways pan
      expect(css(line(h, "a")).touchAction).not.toBe("pan-y");
    });

    // @tg: verifies:: [[openspec:mobile#Where swipes apply#Batch mode]]
    it("neither completes nor shows a strip in batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      h.ctx.batchMode = true;
      await settle();
      await swipeBy(h, line(h, "a"), 100, { lift: false });
      expect(strip(h, "a")).toBeNull();
      await h.lift(line(h, "a"), { x: X + 100, y: Y });
      expect(status(h, "a")).toBe(" ");
    });

    // @tg: verifies:: [[openspec:mobile#Where swipes apply#Setting turned off]]
    it("does nothing on a swipe with Swipe actions on task rows off", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE, settings: { swipeActions: false } });
      await swipeBy(h, line(h, "a"), 100);
      await swipeBy(h, line(h, "a"), -100);
      expect(status(h, "a")).toBe(" ");
      expect(tray(h, "a")).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Where swipes apply#Month calendar]]
    it("does nothing on a sideways movement over a task in My month", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE, settings: { defaultSection: "month" } });
      await swipeBy(h, line(h, "a"), 100);
      await swipeBy(h, line(h, "a"), -100);
      expect(status(h, "a")).toBe(" ");
      expect(tray(h, "a")).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Where swipes apply#Long press still opens the menu]]
    it("still opens the task menu on a 500 ms press", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.touch(line(h, "a"), { x: X, y: Y }, { x: X, y: Y }, 500);
      expect(h.menu.titles()).toContain("Delete");
    });

    // @tg: verifies:: [[openspec:mobile#Where swipes apply]]
    it("gives the Today panel and timeline tasks no swipes", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.openPanel();
      const panelLine = h.row("a", h.panelRoot).querySelector(":scope > .qx-task-line")!;
      await swipeBy(h, panelLine, 100);
      expect(status(h, "a")).toBe(" ");
      expect(h.panelRoot.querySelector(".qx-swipe-strip")).toBeNull();
    });
  });
});
