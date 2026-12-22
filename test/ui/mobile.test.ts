// @vitest-environment jsdom
// UI tests for openspec/specs/mobile/spec.md
// The phone layout itself (single-row header, sidebar as a drawer, full-screen detail drawer) is CSS
// (`@media (max-width: 760px)`, and in wider windows the classes fitLayout() sets); tests of it use the harness's `width` option, which loads the stylesheet for that
// width, and read computed styles.
import { describe, expect, it } from "vitest";
import { Menu } from "obsidian";
import { css, Harness, MEMOS, setup, text } from "./harness";
import { DEFAULT_DELETED, DEFAULT_LOG, deletedFile, flush } from "./history";

/** A phone: a touch device with a view 400 pixels wide */
const PHONE = { coarse: true, width: 400 };
const cards = (h: Harness) => h.$$(".sx-day-card:not(.sx-shelf-card)");
const isOpen = (h: Harness) => h.$(".sx-rail")!.classList.contains("is-mobile-open");
const shown = (el: Element | null) => !!el && css(el).display !== "none";
const taskLine = (h: Harness, title: string) => h.row(title).querySelector(":scope > .sx-task-line")!;

describe("mobile", () => {
  describe("phone layout", () => {
    // @tg: verifies:: [[openspec:mobile#Phone layout#Open a list on a phone]]
    it("closes the sidebar drawer and shows the list after tapping the menu button and a list", async () => {
      const h = await setup({ files: { Home: "- [ ] dishes", Work: "- [ ] report" }, coarse: true });
      expect(h.$(".sx-rail")!.classList).not.toContain("is-mobile-open");
      await h.click(h.$(".sx-mobile-menu-btn")!);
      expect(h.$(".sx-rail")!.classList).toContain("is-mobile-open");
      await h.click(h.railItem("Home"));
      expect(h.$(".sx-rail")!.classList).not.toContain("is-mobile-open");
      expect(h.$(".sx-mobile-backdrop")).toBeNull();
      expect(h.titles(h.board)).toEqual(["dishes"]);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Phone header]]
    it("shows a single-row header with menu button, title, search and ⋯ buttons, and hides the sidebar", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      expect(css(h.header).flexWrap).toBe("nowrap");
      const menu = h.$(".sx-mobile-menu-btn", h.header)!;
      const title = h.$(".sx-title", h.header)!;
      const search = h.$(".sx-mobile-search-btn", h.header)!;
      const more = h.$(".sx-mobile-more-btn", h.header)!;
      for (const el of [menu, title, search, more]) expect(shown(el)).toBe(true);
      expect(text(title)).toBe("My day");
      // in this order from left to right
      const all = h.$$("*", h.header);
      const pos = [menu, title, search, more].map((el) => all.indexOf(el));
      expect(pos).toEqual([...pos].sort((a, b) => a - b));
      // the desktop controls are tucked away
      expect(shown(h.$(".sx-search-wrap", h.header))).toBe(false);
      expect(shown(h.$(".sx-view-toggles", h.header))).toBe(false);
      // the sidebar is a closed drawer, moved out of view
      expect(isOpen(h)).toBe(false);
      expect(css(h.$(".sx-rail")!).position).toBe("absolute");
      expect(css(h.$(".sx-rail")!).transform).toBe("translateX(-105%)");
      expect(h.$(".sx-mobile-backdrop")).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Search button in Memos]]
    it("shows the search box of Memos after tapping its search button", async () => {
      const h = await setup({ files: { Home: "", [`${MEMOS}/Plan.md`]: "x", [`${MEMOS}/Trip.md`]: "y" }, settings: { defaultSection: "memos" }, ...PHONE });
      expect(shown(h.$(".sx-search-wrap", h.header))).toBe(false);
      await h.click(h.$(".sx-mobile-search-btn", h.header)!);
      expect(shown(h.$(".sx-search-wrap", h.header))).toBe(true);
      await h.type(h.$<HTMLInputElement>(".sx-search", h.header)!, "trip");
      expect(h.$$(".sx-memo-title").map(text)).toEqual(["Trip"]);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Search button]]
    it("shows and focuses the search box after tapping the search button", async () => {
      const h = await setup({ files: { Home: "- [ ] dishes 📅 2026-12-05\n- [ ] report 📅 2026-12-05" }, ...PHONE });
      await h.click(h.$(".sx-mobile-search-btn")!);
      const wrap = h.$(".sx-search-wrap")!;
      expect(wrap.classList).toContain("is-mobile-open");
      expect(shown(wrap)).toBe(true);
      expect(h.$(".sx-mobile-search-btn")!.classList).toContain("is-on");
      // Over the board: the header is a stacking context (backdrop filter), so it needs a z-index itself
      const header = css(h.$(".sx-header")!);
      expect(header.position).toBe("relative");
      expect(Number(header.zIndex)).toBeGreaterThan(480);
      expect(Number(header.zIndex)).toBeLessThan(490);
      const input = h.$(".sx-search", wrap) as HTMLInputElement;
      expect(document.activeElement).toBe(input);
      await h.type(input, "dish");
      expect(h.titles(h.board)).toEqual(["dishes"]);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Backdrop closes the drawer]]
    it("closes the drawer and keeps the section when the backdrop is tapped", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE, settings: { defaultSection: "week" } });
      expect(text(h.$(".sx-header .sx-title"))).toBe("My week");
      await h.click(h.$(".sx-mobile-menu-btn")!);
      expect(isOpen(h)).toBe(true);
      expect(css(h.$(".sx-rail")!).transform).toBe("translateX(0px)");
      const backdrop = h.$(".sx-mobile-backdrop")!;
      expect(shown(backdrop)).toBe(true);
      await h.click(backdrop);
      expect(isOpen(h)).toBe(false);
      expect(h.$(".sx-mobile-backdrop")).toBeNull();
      expect(text(h.$(".sx-header .sx-title"))).toBe("My week");
      expect(h.ctx.section).toBe("week");
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Choose a section or tag in the drawer]]
    it("closes the drawer and shows the matrix or the tag filter after tapping Matrix or a tag", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work [important::yes] [urgent::yes] 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, ...PHONE });
      await h.click(h.$(".sx-mobile-menu-btn")!);
      await h.click(h.railItem("Matrix"));
      expect(isOpen(h)).toBe(false);
      expect(text(h.$(".sx-header .sx-title"))).toBe("Matrix");
      expect(h.titles(h.$(".sx-quad-card.q1")!)).toEqual(["a"]);

      await h.click(h.$(".sx-mobile-menu-btn")!);
      await h.click(h.railItem("work"));
      expect(isOpen(h)).toBe(false);
      expect(h.ctx.activeTag).toBe("work");
      expect(h.titles()).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Desktop layout above 760 pixels]]
    it("shows the sidebar beside the board and the desktop header controls in a view 1000 pixels wide", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1000 });
      const rail = h.$(".sx-rail")!;
      expect(css(rail).position).not.toBe("absolute");
      expect(css(rail).transform).toBe("none");
      expect(shown(rail)).toBe(true);
      expect(shown(h.$(".sx-rail-resizer"))).toBe(true);
      expect(rail.nextElementSibling?.nextElementSibling).toBe(h.$(".sx-main"));
      expect(h.$(".sx-board", h.$(".sx-main")!)).not.toBeNull();
      // desktop controls: search box and "Hide completed"; no phone buttons
      expect(shown(h.$(".sx-search-wrap", h.header))).toBe(true);
      expect(shown(h.$(".sx-view-toggles", h.header))).toBe(true);
      expect(h.$$("button", h.$(".sx-view-toggles", h.header)!).map((b) => b.getAttribute("aria-label"))).toEqual(["Show completed", "Hide tags", "Hide lists"]);
      for (const sel of [".sx-mobile-menu-btn", ".sx-mobile-search-btn", ".sx-mobile-more-btn"]) expect(shown(h.$(sel))).toBe(false);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Narrow view in a wide window]]
    it("shows the phone header and the drawer in a wide window when the header and sidebar are switched", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1000 });
      // what fitLayout() sets for a narrow view (jsdom has no layout to measure)
      h.header.classList.add("sx-cmp-btns", "sx-cmp-span", "sx-cmp-more", "sx-cmp-phone");
      h.ctx.contentEl.classList.add("sx-rail-drawer");
      expect(css(h.header).flexWrap).toBe("nowrap");
      for (const sel of [".sx-mobile-menu-btn", ".sx-mobile-search-btn", ".sx-mobile-more-btn"]) expect(shown(h.$(sel, h.header))).toBe(true);
      expect(shown(h.$(".sx-search-wrap", h.header))).toBe(false);
      expect(shown(h.$(".sx-nav", h.header))).toBe(false);
      expect(css(h.$(".sx-rail")!).position).toBe("absolute");
      expect(css(h.$(".sx-rail")!).transform).toBe("translateX(-105%)");
      expect(shown(h.$(".sx-rail-resizer"))).toBe(false);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Phone header beside the sidebar]]
    it("keeps the sidebar and hides the menu button when only the header is switched", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1000 });
      h.header.classList.add("sx-cmp-btns", "sx-cmp-span", "sx-cmp-more", "sx-cmp-phone");
      expect(shown(h.$(".sx-mobile-search-btn", h.header))).toBe(true);
      expect(shown(h.$(".sx-mobile-menu-btn", h.header))).toBe(false);
      expect(css(h.$(".sx-rail")!).position).not.toBe("absolute");
      expect(shown(h.$(".sx-rail-resizer"))).toBe(true);
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout]]
    it("has menu, search and ⋯ buttons, closes the drawer with its backdrop and when choosing a section or tag", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x" }, coarse: true });
      expect(h.$(".sx-mobile-menu-btn")).not.toBeNull();
      expect(h.$(".sx-mobile-search-btn")).not.toBeNull();
      expect(h.$(".sx-mobile-more-btn")).not.toBeNull();

      await h.click(h.$(".sx-mobile-menu-btn")!);
      await h.click(h.$(".sx-mobile-backdrop")!);
      expect(h.$(".sx-rail")!.classList).not.toContain("is-mobile-open");

      await h.click(h.$(".sx-mobile-menu-btn")!);
      await h.click(h.railItem("My week"));
      expect(h.$(".sx-rail")!.classList).not.toContain("is-mobile-open");
      expect(h.$(".sx-header .sx-title")!.textContent).toContain("My week");

      await h.click(h.$(".sx-mobile-menu-btn")!);
      await h.click(h.railItem("x"));
      expect(h.$(".sx-rail")!.classList).not.toContain("is-mobile-open");

      await h.click(h.$(".sx-mobile-search-btn")!);
      expect(h.$(".sx-search-wrap")!.classList).toContain("is-mobile-open");
    });
  });

  describe("narrow view in a wide window", () => {
    /** What fitLayout() sets for a view 320 pixels wide (jsdom has no layout to measure) */
    function narrow(h: Harness) {
      h.header.classList.add("sx-cmp-btns", "sx-cmp-span", "sx-cmp-more", "sx-cmp-phone");
      h.ctx.contentEl.classList.add("sx-rail-drawer");
      h.ctx.contentEl.parentElement!.classList.add("sx-narrow-view");
    }

    // @tg: verifies:: [[openspec:mobile#Phone layout#Boards in a narrow view]]
    it("lays out the day cards as on a phone", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1400 });
      const card = h.$(".sx-day-card")!;
      const desktop = css(card.querySelector(".sx-day-card-head")!).padding;
      narrow(h);
      expect(css(card).borderRadius).toBe("14px");
      expect(css(card.querySelector(".sx-day-card-head")!).padding).not.toBe(desktop);
      expect(css(card.querySelector(".sx-day-card-head")!).padding).toBe("11px 12px 8px");
      expect(css(h.$(".sx-rail")!).position).toBe("absolute");
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Filter bar in a narrow view]]
    it("keeps the filter bar on one line that scrolls sideways", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" }, width: 1400 });
      const bar = h.$(".sx-filterbar")!;
      expect(css(bar).flexWrap).toBe("wrap");
      narrow(h);
      expect(css(bar).flexWrap).toBe("nowrap");
      expect(css(bar).overflowX).toBe("auto");
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Detail drawer in a narrow view]]
    it("lets the detail drawer cover the view with a Back button", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1400 });
      narrow(h);
      await h.click(taskLine(h, "a"));
      const detail = h.detail!;
      expect(css(detail).position).toBe("absolute");
      expect(css(detail).width).toBe("100%");
      expect(shown(detail.querySelector(".sx-mobile-back-btn"))).toBe(true);
      expect(css(h.root).position).toBe("relative");
    });

    // @tg: verifies:: [[openspec:mobile#Phone layout#Dialogs follow the window]]
    it("keeps the desktop layout of dialogs", async () => {
      const h = await setup({ files: { Home: "" }, width: 1400 });
      narrow(h);
      await h.runCommand("quick-add");
      const btns = h.modal.contentEl.querySelector(".sx-modal-btns");
      if (btns) expect(css(btns).display).toBe("flex");
      expect(h.modal.contentEl.closest(".sx-narrow-view")).toBeNull();
    });

    it("keeps the desktop layout without the class", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, width: 1400 });
      expect(css(h.$(".sx-day-card-head")!).padding).toBe("13px 16px 10px");
    });
  });

  describe("overflow menu", () => {
    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Daily report on a phone]]
    it("copies the daily report from ⋯ in My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.$(".sx-mobile-more-btn")!);
      await h.chooseMenu("Copy daily report");
      expect(h.clipboard.text).toContain("## Daily report · 2026-12-05 Sat");
      expect(h.notices.at(-1)).toBe("Daily report copied");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Menu in My day]]
    it("offers day navigation, day spans, report, Hide/Show completed, sort, batch edit and undo in My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, ...PHONE });
      const open = () => h.click(h.$(".sx-mobile-more-btn")!);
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
        "Show groups",
        "Paste",
      ]);
      await h.chooseMenu("Show completed");
      await open();
      expect(h.menu.titles()).toContain("Hide completed");
      expect(h.menu.titles()).not.toContain("Show completed");
      expect(h.menu.titles().some((t) => t.startsWith("Undo"))).toBe(false);

      await h.click(h.$(".sx-circle", h.row("a"))!);
      await open();
      expect(h.menu.titles().filter(Boolean).at(-1)).toBe('Undo: complete "a"');
      await h.chooseMenu('Undo: complete "a"');
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Deadline-only tasks from the menu]]
    it("shows and hides the deadline-only tasks of Unscheduled", async () => {
      const h = await setup({ files: { Home: "- [ ] a 🗓️ 2026-12-31" }, ...PHONE, settings: { defaultSection: "unscheduled" } });
      expect(h.queryByText(".sx-task-title", "a")).toBeNull();
      await h.click(h.$(".sx-mobile-more-btn")!);
      await h.chooseMenu("Show deadline-only tasks");
      expect(h.row("a")).not.toBeNull();
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("Hide deadline-only tasks");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Menu in My week]]
    it("offers week navigation in My week", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE, settings: { defaultSection: "week" } });
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean).slice(0, 4)).toEqual(["What now?", "Previous week", "Back to this week", "Next week"]);
      await h.chooseMenu("Next week");
      expect(h.ctx.planOffset).not.toBe(0);
      await h.click(h.$(".sx-mobile-more-btn")!);
      await h.chooseMenu("Back to this week");
      expect(h.ctx.planOffset).toBe(0);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Menu in My week]]
    it("offers Board layout after the week navigation in My week", async () => {
      const h = await setup({ files: { Home: "" }, ...PHONE, settings: { defaultSection: "week" } });
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean).slice(0, 5)).toEqual(["What now?", "Previous week", "Back to this week", "Next week", "Board layout"]);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Board layout from the menu]]
    it("shows the timeline after Board layout, then offers List layout and neither batch nor groups", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE, settings: { defaultSection: "week" } });
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("Batch edit");
      await h.chooseMenu("Board layout");
      expect(h.$(".sx-tlb")).not.toBeNull();
      expect(h.saved.weekLayout).toBe("board");
      await h.click(h.$(".sx-mobile-more-btn")!);
      const titles = h.menu.titles();
      expect(titles).toContain("List layout");
      expect(titles).not.toContain("Board layout");
      expect(titles).not.toContain("Batch edit");
      expect(titles).not.toContain("Show groups");
      expect(titles).not.toContain("Hide groups");
      await h.chooseMenu("List layout");
      expect(h.$(".sx-tlb")).toBeNull();
      expect(cards(h)).toHaveLength(7);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Menu in My month]]
    it("offers month navigation, Completed only and the monthly report in My month", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-05 ✅ 2026-12-05" }, ...PHONE, settings: { defaultSection: "month" } });
      await h.click(h.$(".sx-mobile-more-btn")!);
      const titles = h.menu.titles().filter(Boolean);
      expect(titles.slice(0, 4)).toEqual(["What now?", "Previous month", "Back to this month", "Next month"]);
      expect(titles).toEqual(expect.arrayContaining(["Completed only", "Copy monthly report"]));
      await h.chooseMenu("Copy monthly report");
      expect(h.clipboard.text).toContain("2026-12");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Batch mode from the menu]]
    it("starts batch mode from ⋯ in All and then offers Exit batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, ...PHONE });
      await h.click(h.railItem("All"));
      await h.click(h.$(".sx-mobile-more-btn")!);
      await h.chooseMenu("Batch edit");
      expect(h.ctx.batchMode).toBe(true);
      expect(h.$(".sx-batchbar")).not.toBeNull();
      expect(h.$$(".sx-batch-chk")).toHaveLength(2);

      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("Exit batch mode");
      expect(h.menu.titles()).not.toContain("Batch edit");
      await h.chooseMenu("Exit batch mode");
      expect(h.ctx.batchMode).toBe(false);
      expect(h.$(".sx-batchbar")).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Board layout of All from the menu]]
    it("switches the layout of All from the menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" }, ...PHONE });
      await h.click(h.$(".sx-mobile-more-btn")!);
      await h.chooseMenu("Board layout");
      expect(h.$(".sx-col")).not.toBeNull();
      expect(h.saved.boardLayout).toBe("kanban");
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("List layout");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Fit my day from the menu]]
    it("opens the timetable preview from ⋯ in Schedule", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-21" }, ...PHONE, now: "2026-12-21T08:00", settings: { defaultSection: "schedule" } });
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean).slice(0, 5)).toEqual(["What now?", "Previous day", "Back to today", "Next day", "Fit my day"]);
      await h.chooseMenu("Fit my day");
      expect(h.$(".sx-fit-bar")).not.toBeNull();
      expect(h.$$(".sx-tl-block").map((b) => text(b.querySelector(".sx-tl-time")))).toEqual(["09:00–09:30"]);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Fit my day unavailable]]
    it("disables Fit my day in ⋯ on a day before today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-20" }, ...PHONE, now: "2026-12-21T08:00", settings: { defaultSection: "schedule", autoPostpone: false } });
      await h.click(h.$(".sx-mobile-more-btn")!);
      await h.chooseMenu("Previous day");
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menuItem("Fit my day").disabled).toBe(true);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu]]
    it("names Re-fit from now in ⋯ like the board's button", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]" }, ...PHONE, now: "2026-12-21T08:00", settings: { defaultSection: "schedule" } });
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("Re-fit from now");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Chosen entry in the menu]]
    it("marks the chosen day span with the menu's check mark", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      const checked = async () => {
        await h.click(h.$(".sx-mobile-more-btn")!);
        return h.menu.items.filter((i) => i.checked).map((i) => i.title);
      };
      expect(await checked()).toEqual(["3 days"]);
      await h.chooseMenu("7 days");
      expect(await checked()).toEqual(["7 days"]);
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Menu in My month]]
    it("offers the sort in My month", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: { defaultSection: "month" }, ...PHONE });
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("Change sort (current: Priority first)");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu]]
    it("offers navigation, day span, Completed only, report, Hide completed, sort, batch and undo per section", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.$(".sx-mobile-more-btn")!);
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
        "Show groups",
        "Paste",
      ]);
      await h.chooseMenu("Next day");
      expect(text(h.$(".sx-day-card-title"))).toContain("Tomorrow");
      await h.click(h.$(".sx-mobile-more-btn")!);
      await h.chooseMenu("Back to today");

      await h.click(h.$(".sx-circle", h.row("a"))!);
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles().at(-1)).toBe('Undo: complete "a"');

      await h.click(h.railItem("My week"));
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean).slice(0, 4)).toEqual(["What now?", "Previous week", "Back to this week", "Next week"]);

      await h.click(h.railItem("My month"));
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean)).toEqual(expect.arrayContaining(["Previous month", "Back to this month", "Next month", "Completed only", "Copy monthly report"]));
      await h.chooseMenu("Completed only");
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.items.filter((i) => i.checked).map((i) => i.title)).toEqual(["Completed only"]);
    });
  });

  describe("touch gestures", () => {
    // @tg: verifies:: [[openspec:mobile#Touch gestures#Vertical scroll is not a swipe]]
    it("keeps the detail drawer open on a vertical scroll", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.row("a").querySelector(":scope > .sx-task-line")!);
      await h.touch(h.detail!, { x: 100, y: 100 }, { x: 140, y: 400 });
      expect(h.detail).not.toBeNull();
      await h.touch(h.detail!, { x: 100, y: 100 }, { x: 170, y: 105 }); // only 70 px but horizontal: closes
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:mobile#Touch gestures#Swipe the sidebar drawer left]]
    it("closes the sidebar drawer after a 100 pixel swipe to the left", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.click(h.$(".sx-mobile-menu-btn")!);
      // a swipe to the right doesn't close it
      await h.touch(h.$(".sx-rail")!, { x: 100, y: 100 }, { x: 200, y: 110 });
      expect(isOpen(h)).toBe(true);
      await h.touch(h.$(".sx-rail")!, { x: 200, y: 100 }, { x: 100, y: 110 });
      expect(isOpen(h)).toBe(false);
      expect(text(h.$(".sx-header .sx-title"))).toBe("My day");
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
      await list.drag(list.row("w"), list.$(".sx-list-section[data-list='Home']")!);
      expect(list.lines("Home")).toEqual(["- [ ] h"]);
      expect(list.lines("Work")).toEqual(["- [ ] w 📅 2026-12-05"]);

      const day = await setup({ files, ...PHONE });
      const tomorrow = day.$$(".sx-day-card").find((c) => text(c.querySelector(".sx-day-card-title")).includes("Tomorrow"))!;
      expect(day.row("w").draggable).toBe(false);
      await day.drag(day.row("w"), tomorrow);
      expect(day.lines("Work")).toEqual(["- [ ] w 📅 2026-12-05"]);

      const matrix = await setup({ files, ...PHONE, settings: { defaultSection: "matrix" } });
      expect(matrix.row("w").draggable).toBe(false);
      await matrix.drag(matrix.row("w"), matrix.$(".sx-quad-card.q1")!);
      expect(matrix.lines("Work")).toEqual(["- [ ] w 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:mobile#Touch gestures#No dragging of sidebar entries on touch]]
    it("doesn't drag lists, contexts, kanban columns and memos on a touch device", async () => {
      const contexts = [{ name: "At work", tags: [{ tag: "work", includeSubtags: true }], color: "blue", icon: "layers" }];
      const h = await setup({ files: { Home: "- [ ] h", Work: "", "Shixu/Memos/Note.md": "x" }, ...PHONE, settings: { defaultSection: "all", boardLayout: "kanban", contexts } });
      expect(h.railItem("Home").draggable).toBe(false);
      expect(h.railItem("At work").draggable).toBe(false);
      for (const head of h.$$<HTMLElement>(".sx-col[data-list] .sx-col-head")) expect(head.draggable).toBe(false);
      await h.click(h.railItem("Memos"));
      expect(h.$$<HTMLElement>(".sx-memo-item").map((m) => m.draggable)).toEqual([false]);
    });

    // @tg: verifies:: [[openspec:mobile#Touch gestures]]
    it("closes the sidebar drawer with a left swipe, opens the task menu on long press and disables dragging", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.$(".sx-mobile-menu-btn")!);
      await h.touch(h.$(".sx-rail")!, { x: 200, y: 100 }, { x: 60, y: 110 });
      expect(h.$(".sx-rail")!.classList).not.toContain("is-mobile-open");

      const line = h.row("a").querySelector(":scope > .sx-task-line")!;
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
      await h.click(h.row("a").querySelector(":scope > .sx-task-line")!);
      const back = h.$(".sx-mobile-back-btn", h.detail!)!;
      expect(text(back)).toBe("‹ Back");
      const note = h.$(".sx-detail-note", h.detail!) as HTMLTextAreaElement;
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
      expect(css(h.$(".sx-subtask input[type=text]", h.detail!)!).minWidth).toBe("0px");
    });

    // @tg: verifies:: [[openspec:mobile#Detail drawer on phones#Full screen drawer]]
    it("covers the whole view, with ‹ Back at the top and the footer buttons above the mobile toolbar", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, ...PHONE });
      await h.click(taskLine(h, "a"));
      const d = css(h.detail!);
      expect(d.position).toBe("absolute");
      expect(d.inset).toBe("0px");
      expect(d.width).toBe("100%");
      expect(d.height).toBe("100%");
      // above the sidebar's backdrop layer and the board
      expect(Number(d.zIndex)).toBeGreaterThan(100);

      const back = h.$(".sx-mobile-back-btn", h.detail!)!;
      expect(shown(back)).toBe(true);
      expect(back.closest(".sx-detail-head")).toBe(h.detail!.firstElementChild);
      expect(text(back)).toBe("‹ Back");

      const btns = h.$(".sx-detail-btns", h.detail!)!;
      expect(shown(btns)).toBe(true);
      expect(h.detail!.lastElementChild).toBe(btns);
      // room at the bottom for Obsidian's mobile toolbar
      expect(parseFloat(css(btns).paddingBottom)).toBeGreaterThanOrEqual(60);
    });

    // @tg: verifies:: [[openspec:mobile#Detail drawer on phones]]
    it("keeps the footer buttons in the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.row("a").querySelector(":scope > .sx-task-line")!);
      expect(h.$$(".sx-detail-btns button", h.detail!).map(text)).toEqual(["Complete", "Failed", "Open file", "Delete"]);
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
  it("closes the drawer and shows Recently deleted", async () => {
    const h = await withKept(["a"]);
    await h.click(h.$(".sx-mobile-menu-btn")!);
    await h.click(h.railItem("Recently deleted"));
    await flush(h);
    expect(h.$(".sx-rail")!.classList).not.toContain("is-mobile-open");
    expect(text(h.$(".sx-title"))).toBe("Recently deleted");
  });

  // @tg: verifies:: [[openspec:mobile#Recently deleted on phones#Menu in Recently deleted]]
  it("offers Empty recently deleted and undo in the ⋯ menu, and no sort, batch or groups entries", async () => {
    const h = await withKept(["a", "b"]);
    await h.click(h.railItem("Recently deleted"));
    await flush(h);
    await h.click(h.byText("button", "Restore", h.$$(".sx-deleted-row")[0]));
    await flush(h);
    await h.click(h.$(".sx-header .sx-mobile-more-btn")!);
    const titles = Menu.last!.items.filter((i) => !i.isSeparator).map((i) => i.title);
    expect(titles.slice(0, 2)).toEqual(["What now?", "Empty recently deleted"]);
    expect(titles.some((t) => t.startsWith("Undo: "))).toBe(true);
    expect(titles.some((t) => /sort|batch|groups/i.test(t))).toBe(false);
  });

  // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Nothing in the menu]]
  it("offers only What now in an empty Recently deleted with nothing to undo", async () => {
    const h = await withKept([]);
    await h.click(h.railItem("Recently deleted"));
    await flush(h);
    await h.click(h.$(".sx-header .sx-mobile-more-btn")!);
    expect(Menu.last!.items.filter((i) => !i.isSeparator).map((i) => i.title)).toEqual(["What now?"]);
  });

  // @tg: verifies:: [[openspec:mobile#Recently deleted on phones#Restore on a phone]]
  it("restores with the Restore button, which is shown without hovering", async () => {
    const h = await withKept(["a"]);
    await h.click(h.railItem("Recently deleted"));
    await flush(h);
    const btn = h.byText("button", "Restore", h.$$(".sx-deleted-row")[0]);
    expect(css(btn).display).not.toBe("none");
    expect(css(h.$(".sx-deleted-row .sx-history-actions")!).display).not.toBe("none");
    await h.click(btn);
    await flush(h);
    expect(h.lines("Home")).toEqual(["- [ ] a"]);
  });

  // @tg: verifies:: [[openspec:activity-log#Clearing the log#Clear on a phone]]
  it("offers Clear log in the ⋯ menu of Activity", async () => {
    const h = await setup({ ...PHONE_, open: false });
    h.vault.seedHidden(DEFAULT_LOG, '# Activity log\n\n## 2026-12-05\n\n- 09:00 add "a" [list:: Home]\n');
    await h.openView();
    await h.click(h.railItem("Activity"));
    await flush(h);
    await h.click(h.$(".sx-header .sx-mobile-more-btn")!);
    expect(Menu.last!.items.filter((i) => !i.isSeparator).map((i) => i.title)).toContain("Clear log");
  });
});
