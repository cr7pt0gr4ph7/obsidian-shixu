// @vitest-environment jsdom
// UI tests for the menus of the header's icon buttons (openspec/specs/main-view/spec.md, "Header button menus")
import { describe, expect, it } from "vitest";
import type { Harness, SetupOptions } from "./harness";
import { setup, text } from "./harness";
import { openNativePage, openSettings } from "./settings-page";

const ALL: SetupOptions = { files: { Home: "- [ ] a #x\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "all", sortMode: "manual" } };

const btn = (h: Harness, sel: string) => h.$(sel, h.header)!;
const byLabel = (h: Harness, label: string) => h.$$("button", h.header).find((b) => text(b) === label)!;

/** The entries of the open menu and those ticked */
const menuChoices = (h: Harness) => {
  const items = h.menu.items.filter((i) => !i.isSeparator);
  return { titles: items.map((i) => i.title), checked: items.filter((i) => i.checked).map((i) => i.title) };
};

describe("menus of the header buttons", () => {
  // @tg: verifies:: [[openspec:main-view#Header button menus#Menu of a show/hide button]]
  it("offers both states of the tags button, the current one ticked", async () => {
    const h = await setup(ALL);
    await h.contextmenu(btn(h, ".qx-row-tags-btn"));
    expect(menuChoices(h)).toEqual({ titles: ["Show tags", "Hide tags"], checked: ["Show tags"] });
    expect(btn(h, ".qx-row-tags-btn").getAttribute("aria-pressed")).toBe("true");
    await h.chooseMenu("Hide tags");
    expect(h.saved.showRowTags).toBe(false);
    await h.contextmenu(btn(h, ".qx-row-tags-btn"));
    expect(menuChoices(h).checked).toEqual(["Hide tags"]);
  });

  // @tg: verifies:: [[openspec:main-view#Header button menus#Choosing the current state]]
  it("changes nothing when the ticked state is chosen", async () => {
    const h = await setup(ALL);
    await h.contextmenu(btn(h, ".qx-row-tags-btn"));
    await h.chooseMenu("Show tags");
    expect(btn(h, ".qx-row-tags-btn").getAttribute("aria-pressed")).toBe("true");
  });

  it.each([
    ["all", ".qx-hide-done-btn", "Show completed", "Hide completed"],
    ["all", ".qx-row-dates-btn", "Show dates", "Hide dates"],
    ["day", ".qx-row-lists-btn", "Show lists", "Hide lists"],
    ["day", ".qx-events-btn", "Show events", "Hide events"],
    ["unscheduled", ".qx-deadline-only-btn", "Show deadline-only tasks", "Hide deadline-only tasks"],
  ] as const)("switches in %s with the menu of %s", async (section, sel, show, hide) => {
    const feed = { id: "w", name: "Work", source: "Calendars/Work.ics", color: "#ef4444", enabled: true };
    const h = await setup({ ...ALL, settings: { ...ALL.settings, defaultSection: section, calendarFeeds: [feed] } as SetupOptions["settings"] });
    await h.contextmenu(btn(h, sel));
    const { titles, checked } = menuChoices(h);
    expect(titles).toEqual([show, hide]);
    expect(checked).toHaveLength(1);
    const other = checked[0] === show ? hide : show;
    await h.chooseMenu(other);
    await h.contextmenu(btn(h, sel));
    expect(menuChoices(h).checked).toEqual([other]);
  });

  // @tg: verifies:: [[openspec:main-view#Header mode menus#Hold the Groups button]]
  it("offers the groupings of the Groups button, each with its own icon", async () => {
    const h = await setup(ALL);
    await h.contextmenu(btn(h, ".qx-groups-btn"));
    expect(menuChoices(h)).toEqual({ titles: ["No grouping", "Group by context", "Group by list", "Group by grouping rules", "Edit rules"], checked: ["No grouping"] });
    expect(h.menu.layout()).toEqual(["No grouping", "---", "Group by context", "Group by list", "Group by grouping rules", "---", "Edit rules"]);
    expect(new Set(h.menu.items.filter((i) => !i.isSeparator).map((i) => i.icon)).size).toBe(5);
    await h.chooseMenu("Group by list");
    expect(h.saved.groupTasks).toBe("list");
    await h.contextmenu(btn(h, ".qx-groups-btn"));
    expect(menuChoices(h).checked).toEqual(["Group by list"]);
  });

  describe("Edit rules in the menu of the Groups button", () => {
    // @tg: verifies:: [[openspec:main-view#Header mode menus#Edit the grouping rules]]
    it("opens the settings page Task groups", async () => {
      const h = await setup(ALL);
      const opened: [string, string[]][] = [];
      h.app.setting.openPagePath = (id, path) => void opened.push([id, path]);
      await h.contextmenu(btn(h, ".qx-groups-btn"));
      await h.chooseMenu("Edit rules");
      expect(h.app.setting.opened).toBe(true);
      expect(opened).toEqual([["quiet-tasks", ["task-groups"]]]);
      // The id leads to the page
      expect(text(openNativePage(h, "task-groups"))).toContain("Add group");
      expect(btn(h, ".qx-groups-btn").classList.contains("is-active-btn")).toBe(false);
    });

    it("shows the page in the tab before Obsidian 1.13", async () => {
      const h = await setup(ALL);
      const el = openSettings(h);
      await h.contextmenu(btn(h, ".qx-groups-btn"));
      await h.chooseMenu("Edit rules");
      expect(h.app.setting.tabId).toBe("quiet-tasks");
      expect(text(el.querySelector(".qx-settings-page-header .setting-item-name"))).toBe("Task groups");
    });
  });

  it("opens the menu on a hold, without the button's click", async () => {
    const h = await setup(ALL);
    const el = btn(h, ".qx-hide-done-btn");
    const before = el.getAttribute("aria-pressed");
    el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
    await h.advance(600);
    el.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button: 0 }));
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    await h.advance(0);
    expect(menuChoices(h).titles).toEqual(["Show completed", "Hide completed"]);
    expect(btn(h, ".qx-hide-done-btn").getAttribute("aria-pressed")).toBe(before);
  });

  // @tg: verifies:: [[openspec:main-view#Header button menus#Another report]]
  it("copies the report of the shown week, and the other reports for the current period", async () => {
    const h = await setup({
      now: "2026-12-16T10:00",
      files: { Home: "- [ ] this week 📅 2026-12-16\n- [ ] next week 📅 2026-12-23" },
      settings: { defaultSection: "week" },
    });
    await h.click(byLabel(h, "›"));
    await h.contextmenu(byLabel(h, "Report"));
    expect(menuChoices(h).titles).toEqual(["Copy daily report", "Copy weekly report", "Copy monthly report"]);
    await h.chooseMenu("Copy weekly report");
    expect(h.clipboard.text.split("\n")[0]).toBe("## Weekly report · 2026-12-21 ~ 2026-12-27");
    await h.contextmenu(byLabel(h, "Report"));
    await h.chooseMenu("Copy monthly report");
    expect(h.notices.at(-1)).toBe("Report for Dec 2026 copied to clipboard");
    await h.contextmenu(byLabel(h, "Report"));
    await h.chooseMenu("Copy daily report");
    expect(h.clipboard.text.split("\n")[0]).toBe("## Daily report · 2026-12-16 Wed");
  });

  // @tg: verifies:: [[openspec:main-view#Header button menus#Select all from the Batch button]]
  it("selects all shown tasks from the Batch button", async () => {
    const h = await setup(ALL);
    await h.contextmenu(byLabel(h, "Batch"));
    expect(menuChoices(h).titles).toEqual(["Batch edit", "Select all"]);
    await h.chooseMenu("Select all");
    expect(h.ctx.batchMode).toBe(true);
    expect(h.ctx.batchIds.size).toBe(3);
    await h.contextmenu(byLabel(h, "Exit batch"));
    expect(menuChoices(h).titles).toEqual(["Exit batch mode", "Deselect all"]);
    await h.chooseMenu("Exit batch mode");
    expect(h.ctx.batchMode).toBe(false);
  });

  // @tg: verifies:: [[openspec:main-view#Header button menus#What now with a time hint]]
  it("opens What now? with a time hint", async () => {
    const h = await setup(ALL);
    await h.contextmenu(btn(h, ".qx-whatnow-btn"));
    expect(menuChoices(h).titles).toEqual(["What now?", "15 min", "1 hour", "An afternoon"]);
    await h.chooseMenu("15 min");
    expect(h.$$(".qx-wn-hint.is-on").map((c) => text(c))).toEqual(["15 min"]);
  });

  // @tg: verifies:: [[openspec:main-view#Header button menus#Right-click on Undo]]
  it("opens the list of recent actions on a right-click on Undo", async () => {
    const h = await setup(ALL);
    await h.click(h.$(".qx-circle", h.row("b"))!);
    await h.contextmenu(btn(h, ".qx-undo-btn"));
    expect(h.$$(".qx-undo-item").map((b) => text(b))).toEqual(['Complete "b"']);
    expect(h.lines("Home")[1]).toMatch(/^- \[x\] b/);
  });
});
