// @vitest-environment jsdom
// UI tests for openspec/specs/mobile/spec.md
// The phone layout itself (single-row header, sidebar as a drawer, full-screen detail drawer) is CSS
// (`@media (max-width: 760px)`); these tests cover the behavior the view implements in code.
import { describe, expect, it } from "vitest";
import { Menu } from "obsidian";
import { setup, text } from "./harness";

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

  describe("overflow menu", () => {
    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#Daily report on a phone]]
    it("copies the daily report from ⋯ in My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.$(".sx-mobile-more-btn")!);
      await h.chooseMenu("Copy daily report");
      expect(h.clipboard.text).toContain("## Daily report · 2026-12-05 Sat");
      expect(h.notices.at(-1)).toBe("Daily report copied");
    });

    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu]]
    it("offers navigation, day span, Completed only, report, Hide completed, sort, batch and undo per section", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean)).toEqual([
        "Previous day",
        "Back to today",
        "Next day",
        "Today only",
        "✓ 3 days",
        "7 days",
        "Copy daily report",
        "Show completed",
        "Change sort (current: Priority first)",
        "Batch edit",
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
      expect(h.menu.titles().slice(0, 3)).toEqual(["Previous week", "Back to this week", "Next week"]);

      await h.click(h.railItem("My month"));
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean)).toEqual(expect.arrayContaining(["Previous month", "Back to this month", "Next month", "Completed only", "Copy monthly report"]));
      await h.chooseMenu("Completed only");
      await h.click(h.$(".sx-mobile-more-btn")!);
      expect(h.menu.titles()).toContain("✓ Completed only");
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

    // @tg: verifies:: [[openspec:mobile#Detail drawer on phones]]
    it("keeps the footer buttons in the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
      await h.click(h.row("a").querySelector(":scope > .sx-task-line")!);
      expect(h.$$(".sx-detail-btns button", h.detail!).map(text)).toEqual(["Complete", "Failed", "Open file", "Delete"]);
    });
  });
});
