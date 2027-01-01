// @vitest-environment jsdom
// UI tests for openspec/specs/settings/spec.md
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiVersion, Platform } from "obsidian";
import type { Harness } from "./harness";
import { BASE_SETTINGS, TASKS, settle, setup, text } from "./harness";
import { Temporal } from "@quiet-tasks/expression-parser";
import { evaluateTemplateExpression } from "@quiet-tasks/task-templates/expressions";
import { setStableSuggestPopups, stableSuggestPopups } from "@quiet-tasks/ui-obsidian/suggest/placement";
import { openNativePage, openSettings, settingButton, settingRow } from "./settings-page";
import { EMOJIS } from "../emojiFields";
import { DEFAULT_DELETED, DEFAULT_LOG, flush, historyFile } from "./history";

const EN_DEPS = { blockedBy: "blockedBy", waiting: "waiting", since: "since", link: "link", source: "source" };
const ZH_DEPS = { blockedBy: "受阻于", waiting: "等待", since: "始于", link: "链接", source: "来源" };
const EN_TIME = { estimate: "estimate", spent: "spent" };
const ZH_TIME = { estimate: "预计", spent: "耗时" };
/** The same in English and Chinese */
const DATE_FIELDS = { created: "created", start: "start", scheduled: "scheduled", due: "due", time: "time", repeat: "repeat", completion: "completion", cancelled: "cancelled" };
const EN_FIELDS = { important: "important", urgent: "urgent", shelved: "shelved", proposed: "proposed", postponed: "postponed", order: "order", goal: "goal", ...EN_DEPS, ...EN_TIME, ...DATE_FIELDS, yes: "yes" };
const ZH_FIELDS = { important: "重要", urgent: "紧急", shelved: "搁置", proposed: "建议", postponed: "顺延", order: "排序", goal: "目标", ...ZH_DEPS, ...ZH_TIME, ...DATE_FIELDS, yes: "是" };

/** Open the plugin's settings tab, attached to the document; with `path`, on that page of it (e.g. "Folders & files", "Field names") */
function settingsTab(h: Harness, ...path: string[]) {
  const el = openSettings(h, ...path);
  const setting = (name: string) => settingRow(el, name);
  return {
    el,
    setting,
    select: (name: string) => setting(name).querySelector("select") as HTMLSelectElement,
    input: (name: string) => setting(name).querySelector("input:not([type=checkbox])") as HTMLInputElement,
    toggle: (name: string) => setting(name).querySelector("input[type=checkbox]") as HTMLInputElement,
    button: (name: string) => setting(name).querySelector("button") as HTMLButtonElement,
    headings: () => [...el.querySelectorAll(".setting-item-heading .setting-item-name")].map(text),
  };
}

/** Names of the settings (not headings) from the heading `heading` up to the next heading */
function section(el: HTMLElement, heading: string): string[] {
  const out: string[] = [];
  let item = [...el.querySelectorAll(".setting-item-heading")].find((x) => text(x.querySelector(".setting-item-name")) === heading)?.nextElementSibling;
  while (item && !item.classList.contains("setting-item-heading")) {
    if (item.classList.contains("setting-item")) out.push(text(item.querySelector(".setting-item-name")));
    item = item.nextElementSibling;
  }
  return out;
}

/**
 * Boot the plugin with Obsidian set to Chinese. The defaults of the interface language are fixed when the settings
 * module loads, so the plugin is loaded anew.
 */
async function withChinese(opts: import("./harness").SetupOptions, check: (h: Harness) => void | Promise<void>) {
  localStorage.setItem("language", "zh");
  vi.resetModules();
  try {
    const fresh: typeof import("./harness") = await import("./harness");
    const h = await fresh.setup({ lang: "zh", open: false, ...opts });
    try {
      await check(h);
    } finally {
      for (const leaf of [...h.app.workspace.leaves]) await leaf.detach();
      h.plugin.onunload();
    }
  } finally {
    localStorage.removeItem("language");
    vi.resetModules();
  }
}

/** Press Enter in an input; like a browser, this commits a changed value with a "change" event */
async function pressEnter(h: Harness, inp: HTMLInputElement) {
  await h.press("Enter", {}, inp);
  inp.dispatchEvent(new Event("change", { bubbles: true }));
  await h.blur(inp);
}

/** Entries of "My favorites" (between its heading and the "My lists" heading) */
function favorites(h: Harness): string[] {
  const out: string[] = [];
  let el = h.byText(".qx-rail-group-row", "My favorites").nextElementSibling as HTMLElement | null;
  while (el && !el.classList.contains("qx-rail-group-row")) {
    if (el.classList.contains("qx-rail-item")) out.push(text(el.querySelector(".qx-rail-label")));
    el = el.nextElementSibling as HTMLElement | null;
  }
  return out;
}

describe("settings", () => {
  describe("general", () => {
    // @tg: verifies:: [[openspec:settings#General settings#Change the default view]]
    it("shows My week after setting Default view and reopening the view", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h);
      await h.change(t.select("Default view"), "week");
      expect(h.saved.defaultSection).toBe("week");
      await h.closeView();
      await h.openView();
      expect(text(h.$(".qx-title"))).toContain("My week");
    });

    // @tg: verifies:: [[openspec:settings#General settings#General section]]
    it("offers the general settings under General", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h);
      expect(t.headings()[0]).toBe("General");
      expect(section(t.el, "General")).toEqual([
        "Language",
        "Quick add languages",
        "Default view",
        "Week starts on",
        "Move overdue tasks to today",
        "One-time questions",
        "Usage hints",
      ]);
    });

    // @tg: verifies:: [[openspec:settings#General settings#Toggle defaults]]
    it("has Auto-postpone and swipe actions on in a new installation", async () => {
      const h = await setup({ files: {}, rawData: undefined });
      const t = settingsTab(h);
      expect(t.toggle("Move overdue tasks to today").checked).toBe(true);
      expect(settingsTab(h, "Adding & editing tasks").toggle("Swipe actions").checked).toBe(true);
    });

    // @tg: verifies:: [[openspec:settings#Working with tasks#Swipe setting from an earlier version]]
    it("has swipe actions on with settings saved before the setting existed", async () => {
      const h = await setup({ files: { Home: "" }, rawData: { folder: "Projects/Tasks", memoFolder: "Projects/Memos", autoPostpone: false } });
      const t = settingsTab(h, "Adding & editing tasks");
      expect(t.toggle("Swipe actions").checked).toBe(true);
      expect(h.settings.swipeActions).toBe(true);
    });

    // @tg: verifies:: [[openspec:settings#Working with tasks#Swipe setting updates the open view]]
    it("stops row swipes in the open view when swipe actions are turned off", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, coarse: true });
      const swipe = (title: string) => h.swipe(h.row(title).querySelector(":scope > .qx-task-line")!, [{ x: 200, y: 100 }, { x: 300, y: 100 }]);
      await h.toggle(settingsTab(h, "Adding & editing tasks").toggle("Swipe actions"));
      expect(h.saved.swipeActions).toBe(false);
      await swipe("a");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-05"]);
      // and back on
      await h.toggle(settingsTab(h, "Adding & editing tasks").toggle("Swipe actions"));
      await swipe("b");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [x] b 📅 2026-12-05 ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:settings#General settings#Saved immediately]]
    it("keeps Auto-postpone off after an immediate restart", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h);
      t.toggle("Move overdue tasks to today").click(); // no waiting before the restart
      await h.restart();
      expect(h.settings.autoPostpone).toBe(false);
      expect(settingsTab(h).toggle("Move overdue tasks to today").checked).toBe(false);
    });

    // @tg: verifies:: [[openspec:settings#General settings]]
    it("has auto-postpone on by default and leaves the sort order to the header", async () => {
      const h = await setup({ files: { Home: "" }, rawData: { folder: "Projects/Tasks", memoFolder: "Projects/Memos" } });
      const t = settingsTab(h);
      expect(t.headings()[0]).toBe("General");
      expect(t.toggle("Move overdue tasks to today").checked).toBe(true);
      await h.toggle(t.toggle("Move overdue tasks to today"));
      expect(h.saved.autoPostpone).toBe(false);
    });
  });

  describe("week start setting", () => {
    const WEEK = "Week starts on";

    // @tg: verifies:: [[openspec:settings#Week start setting#Monday by default]]
    it("offers the weekdays from Monday to Sunday, with Monday chosen", async () => {
      const h = await setup({ files: { Home: "" }, rawData: { ...BASE_SETTINGS } });
      const t = settingsTab(h);
      const select = t.select(WEEK);
      expect([...select.options].map((o) => o.text)).toEqual(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);
      expect(select.value).toBe("monday");
      expect(text(t.setting(WEEK).querySelector(".setting-item-description"))).toContain("Boards and statistics always start the week on Monday");
    });

    // @tg: verifies:: [[openspec:settings#Week start setting#Week starts on Sunday]]
    it("applies the chosen day to template expressions and keeps it after a restart", async () => {
      const h = await setup({ files: { Home: "" } });
      const start = () => String(evaluateTemplateExpression("startofweek(date)", [["date", Temporal.PlainDate.from("2026-12-24")]], h.settings));
      expect(start()).toBe("2026-12-21");
      await h.change(settingsTab(h).select(WEEK), "sunday");
      expect(start()).toBe("2026-12-20");
      expect(h.saved.weekStartsOn).toBe("sunday");
      await h.restart();
      expect(settingsTab(h).select(WEEK).value).toBe("sunday");
      expect(start()).toBe("2026-12-20");
    });

    // @tg: verifies:: [[openspec:settings#Week start setting#Unreadable week start]]
    it.each(["someday", 7])("reads the saved value %s as Monday", async (weekStartsOn) => {
      const h = await setup({ files: { Home: "" }, rawData: { ...BASE_SETTINGS, weekStartsOn } });
      expect(settingsTab(h).select(WEEK).value).toBe("monday");
    });
  });

  describe("section names in saved settings", () => {
    // @tg: verifies:: [[openspec:settings#Section names in saved settings#New name is saved]]
    it("saves Matrix as matrix", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h);
      expect([...t.select("Default view").options].map((o) => o.value)).toEqual([
        "day",
        "all",
        "matrix",
        "schedule",
        "week",
        "month",
        "unscheduled",
        "recurring",
        "waiting",
        "memos",
        "goals",
        "stats",
      ]);
      expect([...t.select("Default view").options].map((o) => o.text)).toEqual([
        "My day",
        "All",
        "Matrix",
        "Schedule",
        "My week",
        "My month",
        "Unscheduled",
        "Recurring",
        "Waiting for",
        "Memos",
        "Goals",
        "Statistics",
      ]);
      await h.change(t.select("Default view"), "matrix");
      expect(h.saved.defaultSection).toBe("matrix");
      await h.closeView();
      await h.openView();
      expect(text(h.$(".qx-title"))).toContain("Matrix");
    });

    // @tg: verifies:: [[openspec:settings#Section names in saved settings#Waiting for as the default view]]
    it("opens Waiting for once it is the default view", async () => {
      const h = await setup({ files: { Home: "" }, open: false });
      await h.change(settingsTab(h).select("Default view"), "waiting");
      await h.openView();
      expect(text(h.$(".qx-title"))).toBe("Waiting for");
    });

    // @tg: verifies:: [[openspec:settings#Section names in saved settings#Old name is still understood]]
    it("opens Matrix for the old name quadrant and shows Matrix as Default view, without saving on load", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "quadrant" }, open: false });
      expect(h.data.saves).toBe(0);
      expect(h.saved.defaultSection).toBe("quadrant");
      await h.openView();
      expect(text(h.$(".qx-title"))).toContain("Matrix");
      const t = settingsTab(h);
      expect(t.select("Default view").value).toBe("matrix");
    });

    // @tg: verifies:: [[openspec:settings#Section names in saved settings#Old name is replaced on the next save]]
    it("writes unscheduled for the old name undated when any setting is changed", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "undated" } });
      expect(text(h.$(".qx-title"))).toContain("Unscheduled");
      const t = settingsTab(h);
      await h.toggle(t.toggle("Move overdue tasks to today"));
      expect(h.saved.defaultSection).toBe("unscheduled");
      expect(h.saved.autoPostpone).toBe(false);
    });

    // @tg: verifies:: [[openspec:settings#Section names in saved settings#Old name of All]]
    it("opens All for the old name list", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "list" } });
      expect(text(h.$(".qx-title"))).toContain("All");
      expect(h.$(".qx-rail-item.is-active")?.textContent).toContain("All");
    });

    // @tg: verifies:: [[openspec:settings#Section names in saved settings]]
    it.each([
      ["repeat", "Recurring", "recurring"],
      ["memo", "Memos", "memos"],
    ])("opens the section for the old name %s", async (old, title, name) => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: old } });
      expect(text(h.$(".qx-title"))).toContain(title);
      expect(settingsTab(h).select("Default view").value).toBe(name);
    });

    // @tg: verifies:: [[openspec:settings#Section names in saved settings#Unknown name]]
    it("opens My day for an unknown name", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "kanban" } });
      expect(text(h.$(".qx-title"))).toContain("My day");
      expect(settingsTab(h).select("Default view").value).toBe("day");
    });
  });

  describe("folders", () => {
    // @tg: verifies:: [[openspec:settings#Folder settings#Folders on their page]]
    it("offers the folders first on the page Folders & files", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files");
      expect(t.headings().slice(0, 2)).toEqual(["Folders & files", "Folders"]);
      expect(section(t.el, "Folders")).toEqual(["Task folder", "Memo folder", "Goal folder", "Template folder"]);
      expect(t.input("Task folder").value).toBe("Projects/Tasks");
      expect(t.input("Memo folder").value).toBe("Projects/Memos");
    });

    // @tg: verifies:: [[openspec:settings#Folder settings#Folders on the link]]
    it("shows the four folders on the link, also after one was changed on the page", async () => {
      const h = await setup({ files: { Home: "" } });
      const value = (t: ReturnType<typeof settingsTab>) => t.setting("Folders & files").querySelector(".qx-settings-page-value")!.textContent;
      expect(value(settingsTab(h))).toBe("Projects/Tasks\nProjects/Memos\nProjects/Goals\nProjects/Templates");
      const t = settingsTab(h, "Folders & files");
      await h.change(t.input("Memo folder"), "Notes");
      await h.click(t.el.querySelector("button[aria-label='Back']")!);
      expect(value(t)).toBe("Projects/Tasks\nNotes\nProjects/Goals\nProjects/Templates");
    });

    // @tg: verifies:: [[openspec:settings#Folder settings#Move the task folder]]
    it("reads the lists from Areas/Tasks after leaving the field, without creating it", async () => {
      const h = await setup({ files: { Home: "- [ ] old" }, settings: { defaultSection: "all" } });
      const t = settingsTab(h, "Folders & files");
      const inp = t.input("Task folder");
      inp.focus();
      for (const partial of ["A", "Are", "Areas/", "Areas/Tasks"]) await h.type(inp, partial);
      expect(h.saved.folder).toBe("Projects/Tasks");
      await h.blur(inp);
      expect(h.saved.folder).toBe("Areas/Tasks");
      expect(h.vault.has("Areas/Tasks")).toBe(false);
      expect(h.vault.createdFolders).toEqual([]);
      expect(h.queryRow("old")).toBeNull();
      expect(h.store.lists.map((l) => l.name)).toEqual(["Inbox"]);
    });

    // @tg: verifies:: [[openspec:settings#Folder settings#Folder suggestions]]
    it("suggests Areas and Areas/Tasks for Area and saves a picked suggestion", async () => {
      const h = await setup({ files: { Home: "", "Areas/Tasks/Work.md": "# Work\n\n- [ ] w\n" }, folders: ["Areas"] });
      const t = settingsTab(h, "Folders & files");
      await h.type(t.input("Task folder"), "Area");
      const items = [...document.querySelectorAll(".suggestion-container .suggestion-item")];
      expect(items.map(text)).toEqual(["Areas", "Areas/Tasks"]);
      await h.click(items[1]);
      expect(h.saved.folder).toBe("Areas/Tasks");
      expect(h.store.lists.map((l) => l.name)).toEqual(["Work"]);
    });

    // @tg: verifies:: [[openspec:settings#Folder settings#Half-typed folder is not used]]
    it("keeps reading the previous folder while Proj is being typed", async () => {
      const h = await setup({ files: { Home: "- [ ] old" }, settings: { defaultSection: "all" } });
      const t = settingsTab(h, "Folders & files");
      await h.type(t.input("Task folder"), "Area");
      expect(h.saved.folder).toBe(TASKS);
      expect(h.store.lists.map((l) => l.name)).toEqual(["Home"]);
      expect(h.queryRow("old")).not.toBeNull();
      expect(h.vault.createdFolders).toEqual([]);
    });

    // @tg: verifies:: [[openspec:settings#Folder settings#Save with Enter]]
    it("reads the lists from Areas/Tasks after pressing Enter", async () => {
      const h = await setup({ files: { Home: "- [ ] old", "Areas/Tasks/Work.md": "# Work\n\n- [ ] w\n" }, settings: { defaultSection: "all" } });
      const t = settingsTab(h, "Folders & files");
      const inp = t.input("Task folder");
      await h.type(inp, "Areas/Tasks");
      await h.press("Escape", {}, inp); // close the suggestions, so Enter doesn't pick one
      await pressEnter(h, inp);
      expect(h.saved.folder).toBe("Areas/Tasks");
      expect(h.store.lists.map((l) => l.name)).toEqual(["Work"]);
      expect(h.titles()).toEqual(["w"]);
    });

    // @tg: verifies:: [[openspec:settings#Folder settings#Empty means the default]]
    it("reads the memos from Projects/Memos after clearing Memo folder", async () => {
      const h = await setup({ files: { Home: "", "Notes/n.md": "", "Projects/Memos/idea.md": "" }, settings: { memoFolder: "Notes" } });
      const t = settingsTab(h, "Folders & files");
      const inp = t.input("Memo folder");
      expect(inp.value).toBe("Notes");
      await h.type(inp, "");
      await h.blur(inp);
      inp.dispatchEvent(new Event("change", { bubbles: true }));
      await h.blur(inp);
      expect(h.saved.memoFolder).toBe("Projects/Memos");
      await h.click(h.railItem("Memos"));
      expect(h.$$(".qx-memo-item .qx-memo-title").map(text)).toEqual(["idea"]);
    });

    // @tg: verifies:: [[openspec:settings#Folder settings#Vault root]]
    it("uses the Markdown files of the whole vault as memos after entering /", async () => {
      const h = await setup({ files: { Home: "- [ ] a", "Root.md": "", "Sub/note.md": "" } });
      const t = settingsTab(h, "Folders & files");
      await h.change(t.input("Memo folder"), "/");
      expect(h.saved.memoFolder).toBe("/");
      await h.click(h.railItem("Memos"));
      expect(h.$$(".qx-memo-item .qx-memo-title").map(text).sort()).toEqual(["Root", "note"]);
    });

    // @tg: verifies:: [[openspec:settings#Folder settings#Folder created on write]]
    it("creates Areas/Tasks with the new list file when a list is created", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files");
      await h.change(t.input("Task folder"), "Areas/Tasks");
      expect(h.vault.has("Areas/Tasks")).toBe(false);
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, "Work");
      await h.click(h.button("OK", h.modal.contentEl));
      expect(h.vault.createdFolders).toEqual(["Areas/Tasks"]);
      expect(h.vault.text("Areas/Tasks/Work.md")).toMatch(/^# Work\n*$/);
    });

    // @tg: verifies:: [[openspec:settings#Folder settings]]
    it("suggests existing folders, saves a picked suggestion or Enter, and uses the default for an empty input and / for the root", async () => {
      const h = await setup({ files: { Home: "", "Areas/Work/Plan.md": "# Plan\n\n- [ ] p\n", "Root.md": "# Root\n\n- [ ] r\n" } });
      const t = settingsTab(h, "Folders & files");
      const inp = t.input("Task folder");
      await h.type(inp, "wor");
      const items = [...document.querySelectorAll(".suggestion-container .suggestion-item")];
      expect(items.map(text)).toEqual(["Areas/Work"]);
      await h.click(items[0]);
      expect(h.saved.folder).toBe("Areas/Work");
      expect(h.store.lists.map((l) => l.name)).toEqual(["Plan"]);

      await h.change(t.input("Task folder"), "");
      expect(h.saved.folder).toBe("Projects/Tasks");
      await h.change(t.input("Task folder"), "/");
      expect(h.saved.folder).toBe("/");
      expect(h.store.lists.map((l) => l.name)).toContain("Root");
    });
  });

  describe("day planning", () => {
    // @tg: verifies:: [[openspec:settings#Day planning settings#Day planning section]]
    it("starts Planning, focus & motivation with the working hours, the task length and the break", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Planning, focus & motivation");
      expect(t.headings()).toEqual(["Planning, focus & motivation", "Reminders", "Day planning", "What now?", "Focus timer", "Goals", "Streak", "Status bar"]);
      expect(section(t.el, "Day planning")).toEqual(["Working hours", "Default task length in minutes", "Break duration between tasks in minutes"]);
      expect(t.input("Working hours").value).toBe("09:00-12:30, 14:00-18:00");
      expect(t.input("Default task length in minutes").value).toBe("30");
      expect(t.input("Break duration between tasks in minutes").value).toBe("10");
    });

    // @tg: verifies:: [[openspec:settings#Day planning settings#Change the working hours]]
    it("saves working hours in the normal form when the input is left", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.input("Working hours"), "8:00-16:00");
      expect(h.saved.workingHours).toBe("08:00-16:00");
      expect(t.input("Working hours").value).toBe("08:00-16:00");
    });

    // @tg: verifies:: [[openspec:settings#Day planning settings#Invalid working hours]]
    it.each(["9-25", "14:00-12:00", "09:00-13:00, 12:00-18:00"])("rejects %j with a notice and keeps the previous value", async (value) => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.input("Working hours"), value);
      expect(h.notices.at(-1)).toMatch(/^Working hours are periods like 09:00-12:30/);
      expect(t.input("Working hours").value).toBe("09:00-12:30, 14:00-18:00");
      expect(h.settings.workingHours).toBe("09:00-12:30, 14:00-18:00");
    });

    // @tg: verifies:: [[openspec:settings#Day planning settings#Empty means default]]
    it("restores the default working hours when the input is cleared", async () => {
      const h = await setup({ files: { Home: "" }, settings: { workingHours: "08:00-16:00" } });
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.input("Working hours"), "");
      expect(h.saved.workingHours).toBe("09:00-12:30, 14:00-18:00");
      expect(t.input("Working hours").value).toBe("09:00-12:30, 14:00-18:00");
    });

    // @tg: verifies:: [[openspec:settings#Day planning settings#Description of the default length]]
    it("says that the default length is for tasks without an estimate or duration tag", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Planning, focus & motivation");
      expect(section(t.el, "Day planning")).toContain("Default task length in minutes");
      expect(t.el.textContent).toContain("Minutes planned for a task without an estimate or duration tag (5 to 240 minutes).");
    });

    // @tg: verifies:: [[openspec:settings#Day planning settings#Length out of range]]
    it("rejects a task length out of range with a notice naming the range", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.input("Default task length in minutes"), "0");
      expect(h.notices.at(-1)).toBe("Enter whole minutes from 5 to 240");
      expect(t.input("Default task length in minutes").value).toBe("30");
      expect(h.settings.defaultTaskMinutes).toBe(30);
      await h.change(t.input("Default task length in minutes"), "45");
      expect(h.saved.defaultTaskMinutes).toBe(45);
      await h.change(t.input("Break duration between tasks in minutes"), "61");
      expect(h.notices.at(-1)).toBe("Enter whole minutes from 0 to 60");
      await h.change(t.input("Break duration between tasks in minutes"), "0");
      expect(h.saved.breakMinutes).toBe(0);
    });

    // @tg: verifies:: [[openspec:settings#Day planning settings#Settings do not touch files]]
    it("does not change list files", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]" }, settings: { autoPostpone: false } });
      const before = h.file("Home");
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.input("Working hours"), "13:00-17:00");
      await h.change(t.input("Default task length in minutes"), "60");
      expect(h.saved.workingHours).toBe("13:00-17:00");
      expect(h.file("Home")).toBe(before);
    });
  });

  describe("Folders & files", () => {
    // @tg: verifies:: [[openspec:settings#Markdown field settings#Reset field names]]
    it("restores the field names of the interface language after confirmation", async () => {
      const h = await setup({ files: { Home: "- [ ] a [prio::ja]" }, settings: { fieldNames: { important: "prio", urgent: "eilig", shelved: "beiseite", proposed: "vorschlag", postponed: "verschoben", order: "reihe", yes: "ja" } } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.click(t.button("Reset field names to defaults"));
      expect(h.modal.contentEl.textContent).toContain(
        "(created, start, scheduled, due, time, repeat, important, urgent, shelved, proposed, postponed, order, blockedBy, waiting, since, estimate, spent, link, source, completion, cancelled, yes, goal, period, end, state, active, reached, dropped, target, unit, icon, color, default-date, default-tags, layout, list-group-by, board-group-by)"
      );
      await h.click(h.button("Reset to defaults", h.modal.contentEl));
      expect(h.saved.fieldNames).toEqual(EN_FIELDS);
      expect(t.input("Important field").value).toBe("important");
    });

    // @tg: verifies:: [[openspec:settings#Markdown field settings#Reset field names]]
    it("also restores the list property names icon, color, default-date and default-tags", async () => {
      const settings = { listIconField: "qx-icon", listColorField: "qx-color", listDefaultDateField: "d", listDefaultTagsField: "t" };
      const h = await setup({ files: { Home: "" }, settings });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.click(t.button("Reset field names to defaults"));
      expect(h.modal.contentEl.textContent).toContain("icon");
      expect(h.modal.contentEl.textContent).toContain("default-tags");
      await h.click(h.button("Reset to defaults", h.modal.contentEl));
      expect(h.saved).toMatchObject({ listIconField: "icon", listColorField: "color", listDefaultDateField: "default-date", listDefaultTagsField: "default-tags" });
      expect(t.input("List icon property").value).toBe("icon");
      expect(t.input("List color property").value).toBe("color");
      expect(t.input("List default date property").value).toBe("default-date");
      expect(t.input("List default tags property").value).toBe("default-tags");
    });

    // @tg: verifies:: [[openspec:settings#Markdown field settings#List property inputs]]
    it("has inputs for the list icon, color, default date and default tags properties, each describing its default", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      expect(section(t.el, "List properties")).toEqual([
        "List icon property",
        "List color property",
        "List goal property",
        "List default date property",
        "List default tags property",
        "List layout property",
        "List grouping property",
        "Board grouping property",
      ]);
      expect(t.input("List default date property").value).toBe("default-date");
      expect(t.input("List default tags property").value).toBe("default-tags");
      const codes = [...t.setting("List default date property").querySelectorAll(".setting-item-description code")].map((c) => c.textContent);
      expect(codes).toEqual(expect.arrayContaining(["today", "tomorrow", "in N days", "monday", "default-date"]));
      expect(text(t.setting("List default tags property").querySelector(".setting-item-description"))).toContain("Default: default-tags.");
      expect(t.input("List icon property").value).toBe("icon");
      expect(t.input("List color property").value).toBe("color");
      expect(text(t.setting("List icon property").querySelector(".setting-item-description"))).toContain("Default: icon.");
      expect(text(t.setting("List color property").querySelector(".setting-item-description"))).toContain("Default: color.");
    });

    it("shows field syntax and defaults in the descriptions as code", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      const codes = (name: string) => [...t.setting(name).querySelectorAll(".setting-item-description code")].map((c) => c.textContent);
      expect(codes("Important field")).toEqual(["[name::yes]", "important", "重要"]);
      expect(codes("List icon property")).toEqual(["icon: star", "icon"]);
    });

    // @tg: verifies:: [[openspec:settings#Markdown field settings#Field names link]]
    it("links to the field names from Folders & files instead of listing them, showing Default", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files");
      expect(section(t.el, "Markdown format")).toEqual(["Task statuses", "Field names"]);
      expect(text(t.setting("Field names").querySelector(".qx-settings-page-value"))).toBe("Default");
      expect(t.headings()).toEqual(["Folders & files", "Folders", "Special files", "Markdown format", "Task lines", "List files"]);
    });

    // @tg: verifies:: [[openspec:settings#Markdown field settings#Custom names on the link]]
    it("counts the custom field and property names on the link", async () => {
      const h = await setup({ files: { Home: "" }, settings: { fieldNames: { ...EN_FIELDS, important: "prio" }, listColorField: "qx-color" } });
      const t = settingsTab(h, "Folders & files");
      expect(text(t.setting("Field names").querySelector(".qx-settings-page-value"))).toBe("2 custom names");
    });

    // @tg: verifies:: [[openspec:settings#Markdown field settings#Open and leave the field names]]
    it("shows only the field names after opening them, and the other settings again after Back", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files");
      await h.click(t.setting("Field names"));
      expect(t.headings()).toEqual(["Field names", "Task fields", "Goals", "List properties"]);
      expect(section(t.el, "Task fields")).toEqual(["Use emoji shorthands", "Created field", "Start date field", "Date field", "Deadline field", "Time field", "Repeat field", "Important field", "Urgent field", "Shelved field", "Proposed time field", "Postponed days field", "Order field", "Blocked-by field", "Waiting field", "Waiting since field", "Estimate field", "Spent time field", "Link field", "Source field", "Completed field", "Failed field", "Word for yes"]);
      await h.change(t.input("Important field"), "prio");
      await h.click(t.el.querySelector("button[aria-label='Back']")!);
      expect(t.headings()).toEqual(["Folders & files", "Folders", "Special files", "Markdown format", "Task lines", "List files"]);
      expect(text(t.setting("Field names").querySelector(".qx-settings-page-value"))).toBe("1 custom name");
    });

    // @tg: verifies:: [[openspec:settings#Markdown field settings#Field inputs]]
    it("has an input per field and for yes, each describing its English and Chinese default", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      const desc = (name: string) => text(t.setting(name).querySelector(".setting-item-description"));
      const fields: [string, string, string][] = [
        ["Important field", "important", "重要"],
        ["Urgent field", "urgent", "紧急"],
        ["Shelved field", "shelved", "搁置"],
        ["Proposed time field", "proposed", "建议"],
        ["Postponed days field", "postponed", "顺延"],
        ["Order field", "order", "排序"],
        ["Word for yes", "yes", "是"],
      ];
      for (const [name, en, zh] of fields) {
        expect(t.input(name).value).toBe(en);
        expect(desc(name)).toContain(`Default: ${en} (English), ${zh} (Chinese).`);
      }
    });

    // @tg: verifies:: [[openspec:settings#Markdown field settings#Rename a field]]
    it("writes [prio::yes] the next time the list is saved after renaming the important field", async () => {
      const h = await setup({ files: { Home: "- [ ] a [important::yes]\n- [ ] b" }, settings: { defaultSection: "all" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("Important field"), "prio");
      expect(h.saved.fieldNames.important).toBe("prio");
      expect(h.lines("Home")).toEqual(["- [ ] a [important::yes]", "- [ ] b"]);
      await h.click(h.$(".qx-circle", h.row("b"))!);
      expect(h.lines("Home")).toEqual(["- [ ] a [prio::yes]", "- [x] b ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:settings#Markdown field settings#Cancel the reset]]
    it("keeps prio when the reset is cancelled", async () => {
      const h = await setup({ files: { Home: "" }, settings: { fieldNames: { ...EN_FIELDS, important: "prio" } } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.click(t.button("Reset field names to defaults"));
      await h.click(h.button("Cancel", h.modal.contentEl));
      expect(h.modals).toHaveLength(0);
      expect(h.saved.fieldNames.important).toBe("prio");
      expect(t.input("Important field").value).toBe("prio");
    });

    // @tg: verifies:: [[openspec:settings#Markdown field settings]]
    it("lists the English and Chinese defaults in each description", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      expect(t.headings()).toEqual(["Field names", "Task fields", "Goals", "List properties"]);
      expect(text(t.setting("Urgent field").querySelector(".setting-item-description"))).toContain("urgent");
      expect(text(t.setting("Urgent field").querySelector(".setting-item-description"))).toContain("紧急");
      expect(t.input("Order field").value).toBe("order");
      expect(t.input("Word for yes").value).toBe("yes");
    });
  });

  describe("emoji choice per field", () => {
    const boot = (text: string) => setup({ files: { Home: `${text}\n- [ ] b` }, settings: { defaultSection: "all", emojiFields: EMOJIS } });
    const save = async (h: Harness) => {
      await h.click(h.$(".qx-circle", h.row("b"))!);
      return h.lines("Home")[0];
    };
    const buttonNamed = (row: HTMLElement, name: string) => [...row.querySelectorAll("button")].find((b) => text(b) === name)!;

    // @tg: verifies:: [[openspec:settings#Emoji choice per field#Toggles of the fields]]
    it("has a toggle with the emoji for each field that has one, on at first", async () => {
      const h = await setup({ files: { Home: "" }, rawData: undefined });
      const t = settingsTab(h, "Folders & files", "Field names");
      const emojis = Object.fromEntries([...section(t.el, "Task fields"), "Goal field"].filter((n) => t.toggle(n)).map((n) => [n, text(t.setting(n).querySelector(".qx-field-emoji"))]));
      expect(emojis).toEqual({
        "Created field": "➕", "Start date field": "🛫", "Date field": "📅", "Deadline field": "🗓️", "Time field": "⏰", "Repeat field": "🔁",
        "Important field": "⏫", "Urgent field": "🔺", "Shelved field": "📑", "Goal field": "🎯", "Blocked-by field": "⛔", "Link field": "🔗", "Source field": "↪️",
        "Completed field": "✅", "Failed field": "❌",
      });
      expect(Object.keys(emojis).every((n) => t.toggle(n).checked)).toBe(true);
    });

    // @tg: verifies:: [[openspec:settings#Emoji choice per field#Turn off one field]]
    it("writes only the field whose toggle is off with its name, once the list is saved", async () => {
      const line = "- [ ] a 📅 2026-12-05 🗓️ 2026-12-09 ⏫";
      const h = await boot(line);
      const t = settingsTab(h, "Folders & files", "Field names");
      const writes = h.vault.writes.length;
      await h.toggle(t.toggle("Deadline field"));
      expect(h.saved.emojiFields).toEqual({ ...EMOJIS, due: false });
      expect(h.vault.writes.length).toBe(writes);
      expect(h.lines("Home")[0]).toBe(line);
      expect(await save(h)).toBe("- [ ] a 📅 2026-12-05 [due::2026-12-09] ⏫");
    });

    // @tg: verifies:: [[openspec:settings#Emoji choice per field#Disable and enable for all]]
    it("switches every toggle, the goal field's too, with Disable for all and Enable for all", async () => {
      const h = await boot("- [ ] a 📅 2026-12-05 ⏫");
      const t = settingsTab(h, "Folders & files", "Field names");
      const on = () => [...t.el.querySelectorAll<HTMLInputElement>("input[type=checkbox]")].map((x) => x.checked);
      await h.click(buttonNamed(t.setting("Use emoji shorthands"), "Disable for all"));
      expect(new Set(on())).toEqual(new Set([false]));
      expect(t.toggle("Goal field").checked).toBe(false);
      expect(new Set(Object.values(h.saved.emojiFields))).toEqual(new Set([false]));
      await h.click(buttonNamed(t.setting("Use emoji shorthands"), "Enable for all"));
      expect(new Set(on())).toEqual(new Set([true]));
      expect(h.saved.emojiFields).toEqual(EMOJIS);
      await h.click(buttonNamed(t.setting("Use emoji shorthands"), "Disable for all"));
      expect(await save(h)).toBe("- [ ] a [scheduled::2026-12-05] [important::yes]");
    });

    it("names the default of a date field once, as it is the same in both languages", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      expect(text(t.setting("Deadline field").querySelector(".setting-item-description"))).toBe("The day a task must be done by: [name::2026-12-11]. Default: due.");
    });

    // @tg: verifies:: [[openspec:settings#Emoji choice per field#Emoji of the date field]]
    it("shows the selected date emoji beside the date field", async () => {
      const h = await setup({ files: { Home: "" }, settings: { dayEmoji: "⏳" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      expect(text(t.setting("Date field").querySelector(".qx-field-emoji"))).toBe("⏳");
    });
  });

  describe("list property names", () => {
    const INVALID = "Property names must not be empty, must differ from each other, must not contain : and must not start with # or -";

    // @tg: verifies:: [[openspec:settings#List property names#Rename the color property]]
    it("stops reading color: teal after renaming the color property to qx-color, without changing the file", async () => {
      const content = "---\ncolor: teal\n---\n# Work\n\n- [ ] a\n";
      const h = await setup({ files: { [`${TASKS}/Work.md`]: content }, settings: { defaultSection: "all", storeListAppearanceInFrontmatter: true } });
      const ic = () => h.$('.qx-rail-lists [data-rail-key="lists:list:Work"] .qx-list-ic')!;
      expect(ic().classList).toContain("c-teal");
      const writes = h.vault.writes.length;
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("List color property"), "qx-color");
      expect(h.saved.listColorField).toBe("qx-color");
      expect(ic().classList).not.toContain("c-teal");
      expect(h.file("Work")).toBe(content);
      expect(h.vault.writes.length).toBe(writes);
    });

    // @tg: verifies:: [[openspec:settings#List property names#Name used by the other property]]
    it("rejects Icon as the color property name with a notice and keeps color", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("List color property"), "Icon");
      expect(h.notices.at(-1)).toBe(INVALID);
      expect(t.input("List color property").value).toBe("color");
      expect(h.settings.listColorField).toBe("color");
    });

    // @tg: verifies:: [[openspec:settings#List property names#Rename the default tags property]]
    it("stops reading default-tags: [out] after renaming the default tags property to task-tags, without changing the file", async () => {
      const content = "---\ndefault-tags: [out]\n---\n# Errands\n";
      const h = await setup({ files: { [`${TASKS}/Errands.md`]: content }, settings: { defaultSection: "list" } });
      expect(h.store.listDefaults("Errands").tags).toEqual(["out"]);
      const writes = h.vault.writes.length;
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("List default tags property"), "task-tags");
      expect(h.saved.listDefaultTagsField).toBe("task-tags");
      await h.click(h.$(".qx-list-section[data-list='Errands'] .qx-sec-add-btn")!);
      expect((h.modal.contentEl.querySelector(".qx-add-tag-inp") as HTMLInputElement).value).toBe("");
      expect(h.file("Errands")).toBe(content);
      expect(h.vault.writes.length).toBe(writes);
    });

    // @tg: verifies:: [[openspec:settings#List property names#Default date name used by another property]]
    it("rejects color as the default date property name with a notice and keeps default-date", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("List default date property"), "color");
      expect(h.notices.at(-1)).toBe(INVALID);
      expect(t.input("List default date property").value).toBe("default-date");
      expect(h.settings.listDefaultDateField).toBe("default-date");
      await h.change(t.input("List default tags property"), "Default-Date");
      expect(h.notices.at(-1)).toBe(INVALID);
      expect(h.settings.listDefaultTagsField).toBe("default-tags");
    });

    // @tg: verifies:: [[openspec:settings#List property names]]
    it.each(["a:b", "#icon", "-icon"])("rejects the icon property name %s with a notice and restores the previous value", async (bad) => {
      const h = await setup({ files: { Home: "" }, settings: { listIconField: "qx-icon" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("List icon property"), bad);
      expect(h.notices.at(-1)).toBe(INVALID);
      expect(t.input("List icon property").value).toBe("qx-icon");
      expect(h.saved.listIconField).toBe("qx-icon");
    });

    // @tg: verifies:: [[openspec:settings#List property names]]
    it("reads the renamed property, uses the default for an empty name and commits only when the input is left", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: "---\nicon: star\nsymbol: rocket\n---\n# Work\n" }, settings: { defaultSection: "all", storeListAppearanceInFrontmatter: true } });
      const ic = () => h.$('.qx-rail-lists [data-rail-key="lists:list:Work"] .qx-list-ic')!;
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.type(t.input("List icon property"), "symbol");
      expect(h.settings.listIconField).toBe("icon");
      await h.change(t.input("List icon property"), "symbol");
      expect(ic().getAttribute("data-icon")).toBe("rocket");
      await h.change(t.input("List icon property"), "");
      expect(h.saved.listIconField).toBe("icon");
      expect(t.input("List icon property").value).toBe("icon");
      expect(ic().getAttribute("data-icon")).toBe("star");
    });

    // @tg: verifies:: [[openspec:settings#List property names]]
    it("defaults to icon and color in every interface language and for settings saved without them", async () => {
      await withChinese({ files: { Home: "" }, rawData: undefined }, (h) => {
        expect(h.settings).toMatchObject({ listIconField: "icon", listColorField: "color" });
      });
      const h = await setup({ files: { Home: "" }, rawData: { folder: TASKS, listColors: { Home: "rose" } } });
      expect(h.settings).toMatchObject({ listIconField: "icon", listColorField: "color", listDefaultDateField: "default-date", listDefaultTagsField: "default-tags" });
    });
  });

  describe("storing the list appearance", () => {
    const TOGGLE = "Store list appearance in frontmatter";
    const ic = (h: Harness, name: string) => h.$(`.qx-rail-lists [data-rail-key="lists:list:${name}"] .qx-list-ic`)!;
    async function apply(h: Harness, name: string) {
      await h.click(ic(h, name));
      await h.click(h.modal.contentEl.querySelector(".qx-appear-swatch.c-teal")!);
      await h.click(h.modal.contentEl.querySelector(".qx-appear-icon-btn[data-icon='star']")!);
      await h.click(h.button("Apply", h.modal.contentEl));
    }

    // @tg: verifies:: [[openspec:settings#Storing the list appearance#Off by default]]
    it("keeps teal and the star icon applied to Home in the settings on a new installation and leaves Home.md unchanged", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, rawData: undefined });
      const t = settingsTab(h, "Folders & files");
      expect(t.toggle(TOGGLE).checked).toBe(false);
      const before = h.file("Home");
      await apply(h, "Home");
      expect(h.saved).toMatchObject({ listColors: { Home: "teal" }, listIcons: { Home: "star" } });
      expect(h.file("Home")).toBe(before);
      expect(ic(h, "Home").classList).toContain("c-teal");
      expect(ic(h, "Home").getAttribute("data-icon")).toBe("star");
    });

    // @tg: verifies:: [[openspec:settings#Storing the list appearance#Description names the layout]]
    it("says in the toggle's description that a list's color, icon, layout and grouping are kept in its file", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files");
      expect(text(t.setting(TOGGLE).querySelector(".setting-item-description"))).toContain("Color, icon, layout and grouping stay with a list's file");
    });

    // @tg: verifies:: [[openspec:settings#Storing the list appearance#Defaults are not covered]]
    it("reads default-date: today from Work.md while the toggle is off", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: "---\ndefault-date: today\n---\n# Work\n" }, settings: { defaultSection: "list" } });
      const t = settingsTab(h, "Folders & files");
      expect(t.toggle(TOGGLE).checked).toBe(false);
      await h.click(h.$(".qx-list-section[data-list='Work'] .qx-sec-add-btn")!);
      expect(h.modal.contentEl.querySelectorAll<HTMLInputElement>("input[type=date]")[1].value).toBe("2026-12-05");
    });

    // @tg: verifies:: [[openspec:settings#Storing the list appearance#Frontmatter ignored while off]]
    it("shows Work green from the settings although Work.md has color: teal", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: "---\ncolor: teal\nicon: rocket\n---\n# Work\n" }, settings: { listColors: { Work: "green" } } });
      expect(ic(h, "Work").classList).toContain("c-green");
      expect(ic(h, "Work").getAttribute("data-icon")).toBe("briefcase");
    });

    // @tg: verifies:: [[openspec:settings#Storing the list appearance#Turn it on]]
    it("shows Work teal after the toggle is turned on, without changing any file", async () => {
      const content = "---\ncolor: teal\n---\n# Work\n";
      const h = await setup({ files: { [`${TASKS}/Work.md`]: content }, settings: { listColors: { Work: "green" } } });
      const writes = h.vault.writes.length;
      const t = settingsTab(h, "Folders & files");
      await h.toggle(t.toggle(TOGGLE));
      expect(h.saved.storeListAppearanceInFrontmatter).toBe(true);
      expect(ic(h, "Work").classList).toContain("c-teal");
      expect(h.file("Work")).toBe(content);
      expect(h.vault.writes.length).toBe(writes);
      expect(h.saved.listColors.Work).toBe("green");
    });

    // @tg: verifies:: [[openspec:settings#Storing the list appearance]]
    it("comes right before the list figures under Folders & files and describes both modes", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files");
      expect(section(t.el, "List files")).toEqual([TOGGLE, "Write list figures to frontmatter", "List figures in all lists"]);
      const desc = text(t.setting(TOGGLE).querySelector(".setting-item-description"));
      expect(desc).toContain("list's file");
      expect(desc).toContain("When off, they are kept in the plugin's settings");
    });

    // @tg: verifies:: [[openspec:settings#Storing the list appearance]]
    it("leaves values where they are when switching: settings stay after turning it on, file lines stay after turning it off", async () => {
      const content = "---\ncolor: teal\n---\n# Work\n";
      const h = await setup({ files: { [`${TASKS}/Work.md`]: content, Home: "" }, settings: { storeListAppearanceInFrontmatter: true, listColors: { Home: "rose" } } });
      await apply(h, "Home");
      expect(h.file("Home")!.startsWith("---\nicon: star\ncolor: teal\n---\n")).toBe(true);
      const t = settingsTab(h, "Folders & files");
      await h.toggle(t.toggle(TOGGLE));
      expect(h.saved.storeListAppearanceInFrontmatter).toBe(false);
      expect(h.file("Work")).toBe(content);
      expect(h.file("Home")!.startsWith("---\nicon: star\ncolor: teal\n---\n")).toBe(true);
      // Home's color was removed from the settings when it was written to the file, so it now gets an automatic one
      expect(ic(h, "Home").classList).not.toContain("c-teal");
      expect(ic(h, "Work").classList).not.toContain("c-teal");
    });
  });

  describe("list figures setting", () => {
    const TOGGLE = "Write list figures to frontmatter";
    const buttons = (t: ReturnType<typeof settingsTab>) =>
      Object.fromEntries([...t.setting("List figures in all lists").querySelectorAll("button")].map((b) => [text(b), b.disabled]));

    // @tg: verifies:: [[openspec:settings#List figures setting#Off by default]]
    it("is off in a new installation, so adding a task writes no tasks- property", async () => {
      const h = await setup({ files: { Home: "" }, rawData: undefined });
      expect(settingsTab(h, "Folders & files").toggle(TOGGLE).checked).toBe(false);
      await h.store.addTask("Home", "a");
      await h.store.whenSaved();
      expect(h.file("Home")).toContain("- [ ] a");
      expect(h.file("Home")).not.toContain("tasks-");
    });

    // @tg: verifies:: [[openspec:settings#List figures setting#Buttons while off]]
    it("disables Update all lists and Create list dashboard while off, but not Remove from all lists", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files");
      expect(buttons(t)).toEqual({ "Update all lists": true, "Create list dashboard": true, "Remove from all lists": false });
      await h.toggle(t.toggle(TOGGLE));
      await h.click(h.button("Later", h.modal.contentEl));
      expect(buttons(settingsTab(h, "Folders & files"))).toEqual({ "Update all lists": false, "Create list dashboard": false, "Remove from all lists": false });
    });

    // @tg: verifies:: [[openspec:settings#List figures setting#Independent of the appearance toggle]]
    it("writes the figures without icon or color while the appearance stays in the settings", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "list", listFiguresInFrontmatter: true, storeListAppearanceInFrontmatter: false } });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      await h.advance(2000);
      const content = h.file("Home")!;
      expect(content).toMatch(/^---\ntasks-open: 1\ntasks-done: 1\ntasks-progress: 50\ntasks-next-due:\ntasks-last-done: 2026-12-05\n---\n# Home\n/);
      expect(content).not.toMatch(/^(icon|color):/m);
    });

    // @tg: verifies:: [[openspec:settings#List figures setting#Turning on asks before writing]]
    it("asks Write figures to all N lists now? and changes no file before the answer", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "" } });
      const writes = h.vault.writes.length;
      const t = settingsTab(h, "Folders & files");
      await h.toggle(t.toggle(TOGGLE));
      expect(h.modal.titleEl.textContent).toBe("Update list figures");
      expect(text(h.modal.contentEl.querySelector(".qx-modal-msg"))).toBe("Write figures to all 2 lists now?");
      expect([...h.modal.contentEl.querySelectorAll("button")].map(text)).toEqual(["Later", "Write now"]);
      expect(h.vault.writes.length).toBe(writes);
    });

    // @tg: verifies:: [[openspec:settings#List figures setting]]
    it("comes right after the list appearance with its description, and Reset to defaults leaves it on", async () => {
      const h = await setup({ files: { Home: "" }, settings: { listFiguresInFrontmatter: true } });
      const t = settingsTab(h, "Folders & files");
      const desc = text(t.setting(TOGGLE).querySelector(".setting-item-description"));
      expect(desc).toContain("tasks-…");
      expect(desc).toContain("values you change by hand are overwritten");
      const page = settingsTab(h, "Folders & files", "Field names");
      await h.click(page.button("Reset field names to defaults"));
      await h.click(h.button("Reset to defaults", h.modal.contentEl));
      await settle();
      expect(h.saved.listFiguresInFrontmatter).toBe(true);
    });
  });

  describe("validating field names", () => {
    // @tg: verifies:: [[openspec:settings#Validating field names#Duplicate field name]]
    it("rejects a duplicate name with a notice and restores the previous value", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("Urgent field"), "Important");
      expect(h.notices.at(-1)).toBe("Field names must not be empty, must differ from each other and must not contain [, ] or ::");
      expect(t.input("Urgent field").value).toBe("urgent");
      expect(h.saved.fieldNames.urgent).toBe("urgent");
    });

    // @tg: verifies:: [[openspec:settings#Validating field names#Another field's built-in name]]
    it("accepts 重要, the important field's built-in Chinese name, as the urgent field name", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      expect(h.saved.fieldNames.important).toBe("important");
      const notices = h.notices.length;
      await h.change(t.input("Urgent field"), "重要");
      expect(h.notices.length).toBe(notices);
      expect(t.input("Urgent field").value).toBe("重要");
      expect(h.saved.fieldNames.urgent).toBe("重要");
    });

    // @tg: verifies:: [[openspec:settings#Validating field names#Empty means the default name]]
    it("uses important after clearing the important field name", async () => {
      const h = await setup({ files: { Home: "" }, settings: { fieldNames: { ...EN_FIELDS, important: "prio" } } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("Important field"), "");
      expect(h.saved.fieldNames.important).toBe("important");
      expect(t.input("Important field").value).toBe("important");
    });

    // @tg: verifies:: [[openspec:settings#Validating field names#Invalid characters]]
    // An input element drops line breaks from its value, so a name with a line break cannot be entered here; the
    // check itself is covered by isValidFieldName in test/settings/index.test.ts.
    it.each(["pos]", "a::b", "[pos"])("rejects the order field name %s with a notice and restores order", async (bad) => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("Order field"), bad);
      expect(h.notices.at(-1)).toBe("Field names must not be empty, must differ from each other and must not contain [, ] or ::");
      expect(t.input("Order field").value).toBe("order");
      expect(h.saved.fieldNames.order).toBe("order");
    });

    // @tg: verifies:: [[openspec:settings#Validating field names#Committed when leaving the input]]
    it("leaves the important field name unchanged while prio is being typed", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.type(t.input("Important field"), "prio");
      expect(h.saved.fieldNames.important).toBe("important");
      expect(h.settings.fieldNames.important).toBe("important");
    });

    // @tg: verifies:: [[openspec:settings#Validating field names]]
    it("commits a valid name when the input is left, uses the default for an empty one and rejects brackets and ::", async () => {
      const h = await setup({ files: { Home: "- [ ] a [important::yes]" }, settings: { defaultSection: "all" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      const inp = t.input("Important field");
      inp.focus();
      await h.type(inp, "prio");
      expect(h.saved.fieldNames.important).toBe("important");
      await h.blur(inp);
      expect(h.saved.fieldNames.important).toBe("prio");
      for (const bad of ["a[b", "a]b", "a::b"]) {
        await h.change(t.input("Important field"), bad);
        expect(t.input("Important field").value).toBe("prio");
      }
      await h.change(t.input("Important field"), "");
      expect(h.saved.fieldNames.important).toBe("important");
    });
  });

  describe("Markdown format", () => {
    // @tg: verifies:: [[openspec:settings#Markdown format settings#Switch the date emoji]]
    it("shows tasks unchanged and writes ⏳ the next time a list is saved", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09\n- [ ] b" }, settings: { defaultSection: "all" } });
      const t = settingsTab(h, "Folders & files");
      const writes = h.vault.writes.length;
      await h.change(t.select("Date emoji"), "⏳");
      expect(h.vault.writes.length).toBe(writes);
      expect(text(h.row("a").querySelector(".qx-meta-due"))).toBe("Wed");
      await h.click(h.$(".qx-circle", h.row("b"))!);
      expect(h.lines("Home")).toEqual(["- [ ] a ⏳ 2026-12-09", "- [x] b ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:settings#Markdown format settings#Format settings offered]]
    it("offers the format settings under Folders & files", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files");
      expect(section(t.el, "Task lines")).toEqual(["Date emoji", "Space after date emojis", "Subtask indentation", "Add creation date to new tasks"]);
      expect([...t.select("Date emoji").options].map((o) => o.text)).toEqual(["📅 Date", "⏳ Scheduled date"]);
      expect([...t.select("Subtask indentation").options].map((o) => o.text)).toEqual(["Like Obsidian", "2 spaces", "4 spaces", "1 tab"]);
    });

    // @tg: verifies:: [[openspec:settings#Markdown format settings#Creation date setting off by default]]
    it("ends Task lines with Add creation date to new tasks, off in a new installation", async () => {
      const h = await setup({ files: {}, rawData: undefined });
      const t = settingsTab(h, "Folders & files");
      expect(section(t.el, "Task lines").at(-1)).toBe("Add creation date to new tasks");
      expect(t.toggle("Add creation date to new tasks").checked).toBe(false);
      await h.toggle(t.toggle("Add creation date to new tasks"));
      expect(h.saved.setCreatedDate).toBe(true);
    });

    // @tg: verifies:: [[openspec:settings#Markdown format settings#Indentation setting does not rewrite files]]
    it("leaves the file unchanged after changing the subtask indentation until the list is saved again", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] c\n- [ ] b" }, settings: { defaultSection: "list", subtaskIndent: "2-spaces" } });
      const t = settingsTab(h, "Folders & files");
      const writes = h.vault.writes.length;
      await h.change(t.select("Subtask indentation"), "4-spaces");
      expect(h.saved.subtaskIndent).toBe("4-spaces");
      expect(h.vault.writes.length).toBe(writes);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] c", "- [ ] b"]);
      await h.click(h.$(".qx-circle", h.row("b"))!);
      expect(h.lines("Home").slice(0, 2)).toEqual(["- [ ] p", "    - [ ] c"]);
    });

    // @tg: verifies:: [[openspec:settings#Markdown format settings#Space setting does not rewrite files]]
    it("leaves the file unchanged after turning off the space after date emojis until the list is saved again", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b" }, settings: { defaultSection: "all" } });
      const t = settingsTab(h, "Folders & files");
      const writes = h.vault.writes.length;
      await h.toggle(t.toggle("Space after date emojis"));
      expect(h.saved.insertSpaceAfterDateEmoji).toBe(false);
      expect(h.vault.writes.length).toBe(writes);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b"]);
      await h.click(h.$(".qx-circle", h.row("b"))!);
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅2026-12-05");
    });

    // @tg: verifies:: [[openspec:settings#Markdown format settings]]
    it("offers the space after date emojis and both date emojis", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files");
      expect(t.toggle("Space after date emojis")).not.toBeNull();
      expect([...t.select("Date emoji").options].map((o) => o.text)).toEqual(["📅 Date", "⏳ Scheduled date"]);
    });
  });

  describe("quick add and help", () => {
    // @tg: verifies:: [[openspec:settings#Quick add settings and help#Turn off Chinese]]
    it("stops recognizing Chinese keywords after turning Chinese off", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "all" } });
      const t = settingsTab(h, "Quick add languages");
      await h.toggle(t.toggle("Chinese (中文)"));
      expect(h.saved.quickAddLanguages).toEqual(["en"]);
      await h.click(h.$(".qx-header-add")!);
      await h.type(h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement, "开会 明天");
      await h.click(h.button("Create task", h.modal.contentEl));
      expect(h.lines("Home")).toEqual(["- [ ] 开会 明天"]);
    });

    // @tg: verifies:: [[openspec:settings#Quick add settings and help#Language toggles]]
    it("has a toggle for Chinese, English and German on the page Quick add languages, each describing its keywords", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Quick add languages");
      expect(t.headings()).toEqual(["Quick add languages"]);
      for (const name of ["Chinese (中文)", "English", "German (Deutsch)"]) expect(t.toggle(name)).toBeTruthy();
      const desc = (name: string) => text(t.setting(name).querySelector(".setting-item-description"));
      expect(desc("Chinese (中文)")).toContain("明天");
      expect(desc("English")).toContain("tomorrow");
      expect(desc("German (Deutsch)")).toContain("morgen");
    });

    // @tg: verifies:: [[openspec:settings#Quick add settings and help#Languages on the link]]
    it("names the languages turned on on the link to Quick add languages", async () => {
      const h = await setup({ files: { Home: "" }, settings: { quickAddLanguages: ["zh", "en"] } });
      const value = () => settingsTab(h).setting("Quick add languages").querySelector(".qx-settings-page-value")!.textContent;
      expect(value()).toBe("Chinese (中文), English\n1 more available");
      const page = settingsTab(h, "Quick add languages");
      await h.toggle(page.toggle("Chinese (中文)"));
      await h.toggle(page.toggle("English"));
      expect(value()).toBe("None\n3 more available");
      const all = settingsTab(h, "Quick add languages");
      for (const name of ["Chinese (中文)", "English", "German (Deutsch)"]) await h.toggle(all.toggle(name));
      expect(value()).toBe("Chinese (中文), English, German (Deutsch)");
    });

    // @tg: verifies:: [[openspec:settings#Quick add settings and help#Help section]]
    it("ends with Help & quick syntax explaining quick syntax, tag filters, search, mouse, touch and shortcuts", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h);
      expect(t.headings().at(-1)).toBe("Help & quick syntax");
      const help = text(t.el.querySelector(".qx-help-box"));
      for (const topic of ["New tasks and quick syntax", "Tag filters", "search", "Right-click", "long-press", "N new task", "Space complete"]) {
        expect(help).toContain(topic);
      }
    });

    // @tg: verifies:: [[openspec:settings#Quick add settings and help]]
    it("has one toggle per language and a help section", async () => {
      const h = await setup({ files: { Home: "" } });
      const page = settingsTab(h, "Quick add languages");
      expect(page.toggle("Chinese (中文)").checked).toBe(true);
      expect(page.toggle("English").checked).toBe(true);
      const t = settingsTab(h);
      expect(t.headings().at(-1)).toBe("Help & quick syntax");
      expect([...t.el.querySelectorAll(".qx-help-box .qx-help-title")].map(text)).toEqual([
        "1. New tasks and quick syntax",
        "2. Tag filters and search",
        "3. Mouse and touch",
        "4. Keyboard shortcuts",
      ]);
    });
  });

  describe("quirks and workarounds", () => {
    const NAME = "Keep suggestion popups in place";

    // @tg: verifies:: [[openspec:settings#Quirks and workarounds#Quirks section]]
    it("has a described Quirks & workarounds section before the help, with stable popups on everywhere", async () => {
      const { stableSuggestPopups: _, ...settings } = BASE_SETTINGS;
      const h = await setup({ files: { Home: "" }, rawData: settings });
      const t = settingsTab(h);
      const headings = t.headings();
      expect(headings).toContain("Quirks & workarounds");
      expect(headings.at(-1)).toBe("Help & quick syntax");
      const heading = [...t.el.querySelectorAll(".setting-item-heading")].find((x) => text(x.querySelector(".setting-item-name")) === "Quirks & workarounds")!;
      expect(text(heading.querySelector(".setting-item-description"))).not.toBe("");
      expect(section(t.el, "Quirks & workarounds")).toEqual([NAME]);
      expect(text(t.setting(NAME).querySelector(".setting-item-description"))).toContain("Suggestions");
      const select = t.select(NAME);
      expect([...select.options].map((o) => o.value)).toEqual(["on", "desktop", "mobile", "off"]);
      expect(select.value).toBe("on");
      expect(h.settings.stableSuggestPopups).toBe("on");
      expect(stableSuggestPopups()).toBe(true);
    });

    // @tg: verifies:: [[openspec:settings#Quirks and workarounds#Turning off stable suggestion popups]]
    it("turns the stable popup placement off at once and keeps it off after a restart", async () => {
      const h = await setup({ files: { Home: "" } });
      await h.change(settingsTab(h).select(NAME), "off");
      expect(h.saved.stableSuggestPopups).toBe("off");
      expect(stableSuggestPopups()).toBe(false);
      setStableSuggestPopups("on");
      await h.restart();
      expect(stableSuggestPopups()).toBe(false);
      expect(settingsTab(h).select(NAME).value).toBe("off");
      await h.change(settingsTab(h).select(NAME), "on");
      expect(stableSuggestPopups()).toBe(true);
    });

    // @tg: verifies:: [[openspec:settings#Quirks and workarounds#Stable suggestion popups per device]]
    it.each([
      ["desktop", false, true],
      ["desktop", true, false],
      ["mobile", false, false],
      ["mobile", true, true],
      ["on", true, true],
      ["off", false, false],
    ] as const)("with %s, on a mobile device: %s, popups keep their place: %s", async (choice, mobile, stable) => {
      const was = Platform.isMobile;
      Platform.isMobile = mobile;
      try {
        await setup({ files: { Home: "" }, settings: { stableSuggestPopups: choice } });
        expect(stableSuggestPopups()).toBe(stable);
      } finally {
        Platform.isMobile = was;
      }
    });

    it.each([
      [true, "on"],
      [false, "off"],
      ["sometimes", "on"],
    ] as const)("reads a saved %s as %s", async (saved, choice) => {
      const h = await setup({ files: { Home: "" }, rawData: { ...BASE_SETTINGS, stableSuggestPopups: saved } });
      expect(h.settings.stableSuggestPopups).toBe(choice);
    });
  });

  describe("working with tasks", () => {
    const NAME = "Click selects a single task in batch mode";
    const SCOPE = "Batch selection";
    const ANIMATION = "Animate completing a task";
    const ASK = "Ask before subtasks become top-level tasks";
    const NEST = "Drop on the right half to make a subtask";
    const EDIT = "Edit task titles by double-click";
    const TAB = "Tab and Shift+Tab indent tasks";
    const OPEN = "Open task details by double-click";

    // @tg: verifies:: [[openspec:settings#Accessibility page#Description on the page]]
    it("starts the page Accessibility with its description", async () => {
      const h = await setup({ files: { Home: "" } });
      const rows = [...settingsTab(h, "Accessibility").el.querySelectorAll(".setting-item")];
      expect(text(rows[1].querySelector(".setting-item-description"))).toBe(
        "Settings that can get in the way of screen readers or of using the keyboard alone. Each is also on the page of its area."
      );
      expect(text(rows[2].querySelector(".setting-item-name"))).toBe("Keyboard");
    });

    // @tg: verifies:: [[openspec:settings#Accessibility page#Same settings on both pages]]
    it("shows the settings that affect accessibility on a page of their own too, with a note each", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Accessibility");
      expect(section(t.el, "Keyboard")).toEqual([TAB]);
      expect(section(t.el, "Motion")).toEqual([ANIMATION]);
      expect(section(t.el, "Touch and mouse")).toEqual(["Swipe actions", OPEN, EDIT, NAME]);
      const note = (page: ReturnType<typeof settingsTab>, name: string) => text(page.setting(name).querySelector(".qx-setting-note"));
      expect(note(t, ANIMATION)).toBe("Motion; the row slides away after completing.");
      const notes = [TAB, ANIMATION, "Swipe actions", OPEN, EDIT, NAME].map((name) => [name, note(t, name)] as const);
      await h.change(t.select(TAB), "on");
      expect(h.saved.tabIndents).toBe("on");
      await h.change(t.select(ANIMATION), "off");
      const tasks = settingsTab(h, "Adding & editing tasks");
      expect(tasks.select(TAB).value).toBe("on");
      expect(tasks.select(ANIMATION).value).toBe("off");
      for (const [name, value] of notes) {
        expect(value).not.toBe("");
        expect(note(tasks, name)).toBe(value);
      }
    });

    // @tg: verifies:: [[openspec:settings#Working with tasks#Groups for working with tasks]]
    it("groups how the view reacts to input on the page 'Adding & editing tasks', with the batch click on the desktop only by default", async () => {
      const { batchClickSelectsOnly: _, ...settings } = BASE_SETTINGS;
      const h = await setup({ files: { Home: "" }, rawData: settings });
      const t = settingsTab(h, "Adding & editing tasks");
      expect(section(t.el, "Task rows")).toEqual(["Swipe actions", OPEN, EDIT, TAB, ANIMATION]);
      expect(t.select(OPEN).value).toBe("off");
      expect(t.select(TAB).value).toBe("off");
      expect([...t.select(TAB).options].map((o) => o.value)).toEqual(["on", "desktop", "mobile", "off"]);
      expect(section(t.el, "Task rows: Drag and drop")).toEqual([NEST, ASK]);
      expect(section(t.el, "Task rows: Batch mode")).toEqual([NAME, SCOPE]);
      expect(section(t.el, "Date chips")).toEqual(['Date chips in "New task"', "Date chips in the task details"]);
      expect([...t.select(SCOPE).options].map((o) => [o.value, o.text])).toEqual([
        ["view", "Per view"],
        ["global", "All views"],
      ]);
      expect(t.select(SCOPE).value).toBe("view");
      expect(text(t.setting(SCOPE).querySelector(".setting-item-description"))).not.toBe("");
      expect(t.toggle(ASK).checked).toBe(true);
      expect(t.select(NEST).value).toBe("on");
      expect([...t.select(NEST).options].map((o) => o.value)).toEqual(["on", "desktop", "mobile", "off"]);
      expect(text(t.setting(NEST).querySelector(".setting-item-description"))).not.toBe("");
      expect(t.select(EDIT).value).toBe("on");
      expect([...t.select(EDIT).options].map((o) => o.value)).toEqual(["on", "desktop", "mobile", "off"]);
      expect(text(t.setting(EDIT).querySelector(".setting-item-description"))).not.toBe("");
      expect(text(t.setting(ASK).querySelector(".setting-item-description"))).not.toBe("");
      expect(text(t.setting(NAME).querySelector(".setting-item-description"))).toContain("Ctrl/Cmd+click");
      const select = t.select(NAME);
      expect([...select.options].map((o) => [o.value, o.text])).toEqual([
        ["on", "On"],
        ["desktop", "Desktop only"],
        ["mobile", "Mobile only"],
        ["off", "Off"],
      ]);
      expect(select.value).toBe("desktop");
      expect(h.settings.batchClickSelectsOnly).toBe("desktop");
    });

    // @tg: verifies:: [[openspec:task-rows#Global batch selection#Changing the setting clears the selection]]
    it("clears the batch selection when the selection scope changes, and keeps the choice after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      const line = (x: string) => h.row(x).querySelector<HTMLElement>(":scope > .qx-task-line")!;
      await h.click(h.button("Batch"));
      await h.click(line("a"));
      expect(text(h.$(".qx-batch-count"))).toBe("1 selected");
      await h.change(settingsTab(h, "Adding & editing tasks").select(SCOPE), "global");
      expect(h.saved.batchSelectionScope).toBe("global");
      expect(h.ctx.batchMode).toBe(true);
      expect(text(h.$(".qx-batch-count"))).toBe("0 selected");
      await h.click(line("b"));
      expect(text(h.$(".qx-header-batch-chip"))).toBe("1 task selected");
      await h.change(settingsTab(h, "Adding & editing tasks").select(SCOPE), "view");
      expect(text(h.$(".qx-batch-count"))).toBe("0 selected");
      expect((h.$(".qx-batch-chk", h.row("b")) as HTMLInputElement).checked).toBe(false);
      expect(h.$(".qx-header-batch-chip")).toBeNull();
      await h.change(settingsTab(h, "Adding & editing tasks").select(SCOPE), "global");
      await h.restart();
      expect(settingsTab(h, "Adding & editing tasks").select(SCOPE).value).toBe("global");
      expect(h.ctx.globalBatchSelection).toBe(true);
    });

    // @tg: verifies:: [[openspec:settings#Working with tasks#Nesting by drop on some devices]]
    it.each([
      ["mobile", false, false],
      ["mobile", true, true],
      ["desktop", false, true],
      ["desktop", true, false],
    ] as const)("with %s, on a mobile device: %s, a drop on the right half nests: %s", async (choice, mobile, nests) => {
      const was = Platform.isMobile;
      Platform.isMobile = mobile;
      try {
        const h = await setup({ files: { Home: "- [ ] p\n- [ ] q" }, settings: { defaultSection: "all" } });
        await h.change(settingsTab(h, "Adding & editing tasks").select(NEST), choice);
        expect(h.saved.dropRightHalfNests).toBe(choice);
        await h.drag(h.row("q"), h.row("p").querySelector(":scope > .qx-task-line")!, { x: 100 });
        expect(h.lines("Home")).toEqual(nests ? ["- [ ] p", "  - [ ] q"] : ["- [ ] q", "- [ ] p"]);
        await h.restart();
        expect(settingsTab(h, "Adding & editing tasks").select(NEST).value).toBe(choice);
      } finally {
        Platform.isMobile = was;
      }
    });

    // @tg: verifies:: [[openspec:settings#Working with tasks#Title editing on some devices]]
    it("edits titles by double-click only on the chosen devices, also after a restart", async () => {
      const was = Platform.isMobile;
      try {
        const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
        await h.change(settingsTab(h, "Adding & editing tasks").select(EDIT), "mobile");
        await h.restart();
        expect(settingsTab(h, "Adding & editing tasks").select(EDIT).value).toBe("mobile");
        await h.pointerDblclick(h.$(".qx-title-text", h.row("a"))!);
        expect(h.detail).not.toBeNull();
        expect(h.$(".qx-inline-edit")).toBeNull();
        Platform.isMobile = true;
        await h.pointerDblclick(h.$(".qx-title-text", h.row("a"))!);
        expect(h.$(".qx-inline-edit")).not.toBeNull();
      } finally {
        Platform.isMobile = was;
      }
    });

    // @tg: verifies:: [[openspec:settings#Working with tasks#Turning on single selection by click]]
    it("makes a click select only one task in the open view and keeps the setting after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "all" } });
      const line = (x: string) => h.row(x).querySelector<HTMLElement>(":scope > .qx-task-line")!;
      await h.click(h.button("Batch"));
      await h.click(line("a"));
      await h.click(line("b"));
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
      const t = settingsTab(h, "Adding & editing tasks");
      await h.change(t.select(NAME), "on");
      await h.click(line("c"));
      expect(text(h.$(".qx-batch-count"))).toBe("1 selected");
      expect((h.$(".qx-batch-chk", h.row("c")) as HTMLInputElement).checked).toBe(true);
      await h.restart();
      expect(h.settings.batchClickSelectsOnly).toBe("on");
      expect(settingsTab(h, "Adding & editing tasks").select(NAME).value).toBe("on");
    });

    // @tg: verifies:: [[openspec:settings#Working with tasks#Single selection by click on some devices]]
    it.each([
      ["desktop", false, true],
      ["desktop", true, false],
      ["mobile", false, false],
      ["mobile", true, true],
      ["on", true, true],
      ["off", false, false],
    ] as const)("with %s, on a mobile device: %s, a click selects only one task: %s", async (choice, mobile, only) => {
      const was = Platform.isMobile;
      Platform.isMobile = mobile;
      try {
        const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all", batchClickSelectsOnly: choice } });
        const line = (x: string) => h.row(x).querySelector<HTMLElement>(":scope > .qx-task-line")!;
        await h.click(h.button("Batch"));
        await h.click(line("a"));
        await h.click(line("b"));
        expect(text(h.$(".qx-batch-count"))).toBe(only ? "1 selected" : "2 selected");
      } finally {
        Platform.isMobile = was;
      }
    });

    // @tg: verifies:: [[openspec:settings#Working with tasks#Saved value of the former toggle]]
    it.each([
      [true, "on"],
      [false, "off"],
    ] as const)("reads the former toggle's saved %s as %s", async (saved, choice) => {
      const h = await setup({ files: { Home: "" }, rawData: { ...BASE_SETTINGS, batchClickSelectsOnly: saved, tabIndents: saved } });
      expect(h.settings.batchClickSelectsOnly).toBe(choice);
      expect(h.settings.tabIndents).toBe(choice);
      expect(settingsTab(h, "Adding & editing tasks").select(NAME).value).toBe(choice);
    });

    // @tg: verifies:: [[openspec:settings#Working with tasks#Checking animation on by default]]
    it("has the described checking animation selector set to On in a new installation", async () => {
      const h = await setup({ files: {}, rawData: undefined });
      const t = settingsTab(h, "Adding & editing tasks");
      const select = t.select(ANIMATION);
      expect([...select.options].map((o) => [o.value, o.text])).toEqual([
        ["on", "On"],
        ["desktop", "Desktop only"],
        ["mobile", "Mobile only"],
        ["off", "Off"],
      ]);
      expect(select.value).toBe("on");
      expect(text(t.setting(ANIMATION).querySelector(".setting-item-description"))).toContain("reduced motion");
      expect(h.settings.checkingAnimation).toBe("on");
    });

    // @tg: verifies:: [[openspec:settings#Working with tasks#Turning off the checking animation]]
    it("completes a checked task at once in the open view after setting the animation to Off, also after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "all" }, motion: true });
      const circle = (x: string) => h.$(".qx-circle", h.row(x))!;
      await h.click(circle("a"));
      expect(circle("a").classList).toContain("is-popping"); // still animating, already saved
      expect(h.lines("Home")[0]).toBe("- [x] a ✅ 2026-12-05");
      await h.advance(1000);
      expect(h.titles()).toEqual(["b", "c"]);

      await h.change(settingsTab(h, "Adding & editing tasks").select(ANIMATION), "off");
      expect(h.settings.checkingAnimation).toBe("off");
      await h.click(circle("b"));
      expect(h.lines("Home")[1]).toBe("- [x] b ✅ 2026-12-05");
      expect(h.titles()).toEqual(["c"]); // hidden at once, without the animation

      await h.restart();
      expect(settingsTab(h, "Adding & editing tasks").select(ANIMATION).value).toBe("off");
      await h.click(h.$(".qx-circle", h.row("c"))!);
      expect(h.lines("Home")[2]).toBe("- [x] c ✅ 2026-12-05");
    });

    // @tg: verifies:: [[openspec:settings#Working with tasks#Checking animation on some devices]]
    it.each([
      ["desktop", false, true],
      ["desktop", true, false],
      ["mobile", false, false],
      ["mobile", true, true],
      ["on", true, true],
      ["off", false, false],
    ] as const)("with %s, on a mobile device: %s, checking a task animates: %s", async (choice, mobile, animates) => {
      const was = Platform.isMobile;
      Platform.isMobile = mobile;
      try {
        const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all", checkingAnimation: choice }, motion: true });
        await h.click(h.$(".qx-circle", h.row("a"))!);
        expect(h.lines("Home")[0]).toBe("- [x] a ✅ 2026-12-05");
        expect(h.titles()).toEqual(animates ? ["a", "b"] : ["b"]);
        await h.advance(1000);
        expect(h.titles()).toEqual(["b"]);
      } finally {
        Platform.isMobile = was;
      }
    });
  });

  describe("view preferences", () => {
    // @tg: verifies:: [[openspec:settings#View preferences#Preferences survive a restart]]
    it("keeps Tags collapsed and 7 days in My day after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x" } });
      await h.click(h.byText(".qx-rail-group-toggle", "Tags"));
      await h.click(h.byText(".qx-seg-btn", "7 days"));
      await h.restart();
      expect(h.$(".qx-rail-tags")).toBeNull();
      expect(h.$$(".qx-day-card")).toHaveLength(7);
    });

    // @tg: verifies:: [[openspec:settings#View preferences#Board preferences survive a restart]]
    it("keeps the kanban layout of All, the sort mode Manual and completed tasks in My day after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [x] done 📅 2026-12-05 ✅ 2026-12-05", Work: "" } });
      expect(h.queryRow("done")).toBeNull();
      await h.click(h.$(".qx-header .qx-hide-done-btn")!);
      expect(h.queryRow("done")).not.toBeNull();
      await h.click(h.railItem("All"));
      await h.click(h.button("List", h.header));
      while (text(h.$(".qx-sort")) !== "Manual") await h.click(h.$(".qx-sort")!);

      await h.restart();
      expect(h.queryRow("done")).not.toBeNull();
      expect(text(h.$(".qx-sort"))).toBe("Manual");
      await h.click(h.railItem("All"));
      expect(h.$(".qx-col.qx-col-all")).not.toBeNull();
      expect(h.$(".qx-list-section")).toBeNull();
    });

    // @tg: verifies:: [[openspec:settings#View preferences#Planning board layouts survive a restart]]
    it("keeps the board layout of My week and the list layout of My day after a restart", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "week" } });
      expect(h.settings.dayLayout).toBe("list");
      expect(h.settings.weekLayout).toBe("list");
      await h.click(h.button("List", h.header));
      await h.restart();
      expect(h.$(".qx-tlb")).not.toBeNull();
      await h.click(h.railItem("My day"));
      expect(h.$(".qx-tlb")).toBeNull();
      expect(h.$$(".qx-day-card")).toHaveLength(3);
    });

    // @tg: verifies:: [[openspec:settings#View preferences#Sidebar preferences survive a restart]]
    it("keeps the sidebar width, tree display, list order, the appearance of Work and favorites after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a #urgent", Work: "", "Area/Plan": "" } });
      // resize
      const rail = h.$(".qx-rail")!;
      rail.getBoundingClientRect = () => ({ width: 196, height: 600, top: 0, left: 0, right: 196, bottom: 600, x: 0, y: 0, toJSON() {} }) as DOMRect;
      const handle = h.$(".qx-rail-resizer")!;
      for (const [type, clientX] of [["pointerdown", 196], ["pointermove", 260], ["pointerup", 260]] as const) {
        const ev = new MouseEvent(type, { clientX, button: 0, bubbles: true, cancelable: true });
        Object.defineProperty(ev, "pointerId", { value: 1 });
        handle.dispatchEvent(ev);
      }
      await h.advance(1000);
      // tree display, order, appearance and pins
      await h.click(h.$(".qx-rail-tree-toggle")!);
      await h.drag(h.railItem("Work"), h.railItem("Home"));
      await h.click(h.railItem("Work").querySelector(".qx-list-ic")!);
      await h.click(h.modal.contentEl.querySelector(".qx-appear-swatch.c-teal")!);
      await h.click(h.modal.contentEl.querySelector(".qx-appear-icon-btn[data-icon='star']")!);
      await h.click(h.button("Apply", h.modal.contentEl));
      await h.click(h.railItem("Work").querySelector(".qx-rail-pin")!);
      await h.click(h.railItem("urgent").querySelector(".qx-rail-pin")!);
      const before = h.railLabels(".qx-rail-lists .qx-rail-item");
      expect(before).toEqual(["Work", "Home", "Area", "Plan"]);

      await h.restart();
      expect(h.$(".qx-rail")!.style.getPropertyValue("--qx-rail-width")).toBe("260px");
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(before);
      expect(h.$(".qx-rail-folder-item")).not.toBeNull();
      const ic = h.railItem("Work").querySelector(".qx-list-ic")!;
      expect(ic.classList).toContain("c-teal");
      expect(ic.getAttribute("data-icon")).toBe("star");
      expect(favorites(h)).toEqual(["Work", "urgent"]);
    });

    // @tg: verifies:: [[openspec:settings#View preferences]]
    it("saves sort mode, Hide completed per group, the All layout, list order and pins", async () => {
      const h = await setup({ files: { A: "", B: "" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-sort")!);
      await h.click(h.$(".qx-header .qx-hide-done-btn")!);
      await h.click(h.button("List", h.header));
      await h.click(h.railItem("A").querySelector(".qx-rail-pin")!);
      expect(h.saved.sortMode).toBe("time");
      expect(h.saved.hideDoneByView.tasks).toBe(false);
      expect(h.saved.boardLayout).toBe("kanban");
      expect(h.saved.pinnedLists).toEqual(["A"]);
    });
  });

  describe("initial values", () => {
    // @tg: verifies:: [[openspec:settings#Initial values of unsaved settings#New English vault]]
    it("saves Quiet Tasks folders, English field names and both languages in a new English vault", async () => {
      const h = await setup({ files: {}, rawData: null });
      expect(h.saved.folder).toBe("Projects/Tasks");
      expect(h.saved.memoFolder).toBe("Projects/Memos");
      expect(h.saved.fieldNames).toEqual(EN_FIELDS);
      expect(h.saved.quickAddLanguages).toEqual(["zh", "en"]);
    });

    // @tg: verifies:: [[openspec:settings#Initial values of unsaved settings#Unreadable settings file]]
    it("saves Quiet Tasks folders, English field names and both languages when the settings file cannot be read", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        const h = await setup({ files: {}, unreadableData: true });
        expect(h.saved.folder).toBe("Projects/Tasks");
        expect(h.saved.memoFolder).toBe("Projects/Memos");
        expect(h.saved.fieldNames).toEqual(EN_FIELDS);
        expect(h.saved.quickAddLanguages).toEqual(["zh", "en"]);
      } finally {
        err.mockRestore();
      }
    });

    // @tg: verifies:: [[openspec:settings#Initial values of unsaved settings#Saved values are kept]]
    it("changes none of the saved folders, field names and quick-add languages", async () => {
      const saved = {
        folder: "Work/Tasks",
        memoFolder: "Work/Notes",
        goalFolder: "Work/Goals",
        templateFolder: "Work/Templates",
        templateTaskFolderName: "Tasks",
        templateListFolderName: "Lists",
        fieldNames: { important: "prio", urgent: "rush", shelved: "aside", proposed: "auto", postponed: "delay", order: "pos", goal: "aim", blockedBy: "after", waiting: "ask", since: "from", estimate: "plan", spent: "used", link: "ref", source: "from-note", created: "made", start: "from-day", scheduled: "on", due: "by", time: "at", repeat: "again", completion: "finished", cancelled: "failed", yes: "y" },
        goalNames: { period: "p", start: "s", end: "e", state: "st", target: "t", unit: "u", active: "a", reached: "r", dropped: "d" },
        quickAddLanguages: ["en"],
        focusLogFile: "Work/Focus.md",
        incomingTaskList: "Work/In",
      };
      const h = await setup({ files: {}, folders: ["时序/事项"], rawData: saved, open: false });
      expect(h.data.saves).toBe(0);
      expect(h.settings).toMatchObject(saved);
    });

    // @tg: verifies:: [[openspec:settings#Initial values of unsaved settings#Language change does not change saved values]]
    it("keeps Projects/Tasks after switching Obsidian to Chinese and restarting", async () => {
      const en = await setup({ files: {}, rawData: undefined, open: false });
      expect(en.saved.folder).toBe("Projects/Tasks");
      const saved = en.saved;
      await withChinese({ rawData: saved }, (h) => {
        expect(h.saved.folder).toBe("Projects/Tasks");
        expect(h.settings.folder).toBe("Projects/Tasks");
        expect(h.settings.fieldNames).toEqual(EN_FIELDS);
      });
    });

    // @tg: verifies:: [[openspec:settings#Initial values of unsaved settings]]
    it("keeps saved values when Obsidian's language changes", async () => {
      const h = await setup({ files: {}, rawData: null });
      const saved = h.saved;
      expect(saved.fieldNames).toEqual(EN_FIELDS);
      const zh = await setup({ files: {}, rawData: saved, lang: "zh" });
      expect(zh.saved.folder).toBe("Projects/Tasks");
      expect(zh.saved.memoFolder).toBe("Projects/Memos");
      expect(zh.saved.fieldNames).toEqual(EN_FIELDS);
    });

  });

  describe("initial folders", () => {
    // @tg: verifies:: [[openspec:settings#Initial folders#Existing Chinese task folder]]
    it("saves 时序/事项 and the Chinese field names when that folder exists", async () => {
      const h = await setup({ files: {}, folders: ["时序/事项"], rawData: null });
      expect(h.saved.folder).toBe("时序/事项");
      expect(h.saved.fieldNames).toEqual(ZH_FIELDS);
    });

    // @tg: verifies:: [[openspec:settings#Initial folders#Saved folder is kept]]
    it("keeps the saved task folder and saves the English memo folder", async () => {
      const h = await setup({ files: {}, rawData: { folder: "Work/Tasks" } });
      expect(h.saved.folder).toBe("Work/Tasks");
      expect(h.saved.memoFolder).toBe("Projects/Memos");
    });

    // @tg: verifies:: [[openspec:settings#Initial folders#New Chinese vault]]
    it("saves 项目/事项 and 项目/备忘录 in a new Chinese vault", async () => {
      await withChinese({ files: {}, rawData: undefined }, (h) => {
        expect(h.saved.folder).toBe("项目/事项");
        expect(h.saved.memoFolder).toBe("项目/备忘录");
      });
    });

    // @tg: verifies:: [[openspec:settings#Initial folders#Existing Chinese memo folder in an English vault]]
    it("saves 时序/备忘录 as the memo folder and Projects/Tasks as the task folder", async () => {
      const h = await setup({ files: {}, folders: ["时序/备忘录"], rawData: undefined });
      expect(h.saved.memoFolder).toBe("时序/备忘录");
      expect(h.saved.folder).toBe("Projects/Tasks");
    });

    // @tg: verifies:: [[openspec:settings#Initial folders]]
    // The defaults of a Chinese interface cannot be tested here: they are fixed when the settings module loads.
    it("uses 时序/备忘录 when it exists", async () => {
      const h = await setup({ files: {}, folders: ["时序/备忘录"], rawData: null });
      expect(h.saved.memoFolder).toBe("时序/备忘录");
      expect(h.saved.folder).toBe("Projects/Tasks");
    });
  });

  describe("initial field names", () => {
    // @tg: verifies:: [[openspec:settings#Initial field names#Settings saved before field names existed]]
    it("saves the Chinese field names when other settings exist", async () => {
      const h = await setup({ files: {}, rawData: { folder: "Projects/Tasks", sortMode: "time" } });
      expect(h.saved.fieldNames).toEqual(ZH_FIELDS);
    });

    // @tg: verifies:: [[openspec:settings#Initial field names#New vault uses the interface language]]
    it("saves the English field names in a new English vault", async () => {
      const h = await setup({ files: {}, rawData: undefined });
      expect(h.saved.fieldNames).toEqual(EN_FIELDS);
    });

    // @tg: verifies:: [[openspec:settings#Initial field names#Older installation detected by folder]]
    it("saves the Chinese field names in an English vault with 时序/事项", async () => {
      const h = await setup({ files: {}, folders: ["时序/事项"], rawData: undefined });
      expect(h.saved.fieldNames).toEqual(ZH_FIELDS);
    });

    // @tg: verifies:: [[openspec:settings#Initial field names#Invalid saved name counts as unsaved]]
    it("saves order for an invalid saved order name and keeps the other names", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { ...EN_FIELDS, order: "po[s" } } });
      expect(h.saved.fieldNames).toEqual(EN_FIELDS);
    });

    // @tg: verifies:: [[openspec:settings#Initial field names]]
    it("treats invalid saved names as unsaved and fills them from the built-in set", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { important: "a::b", urgent: "urgent", shelved: "shelved", proposed: "proposed", postponed: "postponed", order: "order", yes: "yes" } } });
      expect(h.saved.fieldNames).toEqual(EN_FIELDS);
    });
  });

  describe("completing partly saved field names", () => {
    // @tg: verifies:: [[openspec:settings#Completing partly saved field names#Settings saved before the order field]]
    it("adds 排序 and keeps the other names", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { important: "重要", urgent: "紧急", postponed: "顺延", yes: "是" } } });
      expect(h.saved.fieldNames).toEqual(ZH_FIELDS);
    });

    // @tg: verifies:: [[openspec:settings#Completing partly saved field names#Settings saved before the shelved field]]
    it("adds shelved and keeps the other names", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { important: "important", urgent: "urgent", postponed: "postponed", order: "order", yes: "yes" } } });
      expect(h.saved.fieldNames).toEqual(EN_FIELDS);
    });

    // @tg: verifies:: [[openspec:settings#Completing partly saved field names#English names completed]]
    it("adds order to saved English names", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { important: "important", urgent: "urgent", postponed: "postponed", yes: "yes" } } });
      expect(h.saved.fieldNames).toEqual(EN_FIELDS);
    });

    // @tg: verifies:: [[openspec:settings#Completing partly saved field names#Custom word for yes]]
    it("adds order in an English interface when the word for yes is custom", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { important: "prio", urgent: "rush", postponed: "delay", yes: "y" } } });
      expect(h.saved.fieldNames).toEqual({ important: "prio", urgent: "rush", shelved: "shelved", proposed: "proposed", postponed: "delay", order: "order", goal: "goal", ...EN_DEPS, ...EN_TIME, ...DATE_FIELDS, yes: "y" });
    });

    // @tg: verifies:: [[openspec:settings#Completing partly saved field names#Filled-in name already taken]]
    it("adds 排序 when order is already the important field name", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { important: "order", urgent: "rush", postponed: "delay", yes: "y" } } });
      expect(h.saved.fieldNames).toEqual({ important: "order", urgent: "rush", shelved: "shelved", proposed: "proposed", postponed: "delay", order: "排序", goal: "goal", ...EN_DEPS, ...EN_TIME, ...DATE_FIELDS, yes: "y" });
    });

    // @tg: verifies:: [[openspec:settings#Completing partly saved field names#Date name already taken]]
    it("puts task- before the name of a date field that a custom name has taken", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { ...EN_FIELDS, spent: "time", time: undefined } } });
      expect(h.saved.fieldNames).toEqual({ ...EN_FIELDS, spent: "time", time: "task-time" });
    });

    // @tg: verifies:: [[openspec:settings#Completing partly saved field names#Settings saved before the proposed field]]
    it("adds 建议 and keeps the other names", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { important: "重要", urgent: "紧急", shelved: "搁置", postponed: "顺延", order: "排序", yes: "是" } } });
      expect(h.saved.fieldNames).toEqual(ZH_FIELDS);
    });

    // @tg: verifies:: [[openspec:settings#Completing partly saved field names]]
    it("uses the interface language for a custom yes word and the other set for a clashing name", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { important: "wichtig", yes: "ja" } } });
      expect(h.saved.fieldNames).toEqual({ important: "wichtig", urgent: "urgent", shelved: "shelved", proposed: "proposed", postponed: "postponed", order: "order", goal: "goal", ...EN_DEPS, ...EN_TIME, ...DATE_FIELDS, yes: "ja" });
      const c = await setup({ files: {}, rawData: { fieldNames: { important: "order", yes: "yes" } } });
      expect(c.saved.fieldNames).toEqual({ important: "order", urgent: "urgent", shelved: "shelved", proposed: "proposed", postponed: "postponed", order: "排序", goal: "goal", ...EN_DEPS, ...EN_TIME, ...DATE_FIELDS, yes: "yes" });
    });
  });

  describe("quick-add languages", () => {
    // @tg: verifies:: [[openspec:settings#Initial and saved quick-add languages#All languages turned off]]
    it("keeps both languages off after a restart", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Quick add languages");
      await h.toggle(t.toggle("Chinese (中文)"));
      await h.toggle(t.toggle("English"));
      expect(h.saved.quickAddLanguages).toEqual([]);
      await h.restart();
      expect(h.saved.quickAddLanguages).toEqual([]);
      expect(settingsTab(h, "Quick add languages").toggle("Chinese (中文)").checked).toBe(false);
    });

    // @tg: verifies:: [[openspec:settings#Initial and saved quick-add languages#Unsupported value dropped]]
    it("saves English only when English and fr were saved", async () => {
      const h = await setup({ files: {}, rawData: { quickAddLanguages: ["en", "fr"] } });
      expect(h.saved.quickAddLanguages).toEqual(["en"]);
    });

    // @tg: verifies:: [[openspec:settings#Initial and saved quick-add languages#No saved languages]]
    it("saves Chinese and English when other settings but no languages were saved", async () => {
      const h = await setup({ files: {}, rawData: { folder: "Projects/Tasks", sortMode: "time" } });
      expect(h.saved.quickAddLanguages).toEqual(["zh", "en"]);
    });

    // @tg: verifies:: [[openspec:settings#Initial and saved quick-add languages]]
    it("starts with German turned off and saves it when turned on", async () => {
      const h = await setup({ files: { Home: "" }, rawData: {} });
      const t = settingsTab(h, "Quick add languages");
      expect(t.toggle("German (Deutsch)").checked).toBe(false);
      await h.toggle(t.toggle("German (Deutsch)"));
      expect(h.saved.quickAddLanguages).toEqual(["zh", "en", "de"]);
    });

    // @tg: verifies:: [[openspec:settings#Initial and saved quick-add languages]]
    it("drops unsupported saved languages", async () => {
      const h = await setup({ files: {}, rawData: { quickAddLanguages: ["de", "en", "fr"] } });
      expect(h.saved.quickAddLanguages).toEqual(["en", "de"]);
    });
  });

  describe("What now", () => {
    // @tg: verifies:: [[openspec:settings#What now settings#Initial values]]
    it("shows the manual order choice and the initial duration tags", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Planning, focus & motivation");
      const order = t.select("Manual order");
      expect(order.value).toBe("tie");
      expect(text(order.selectedOptions[0])).toBe("Only as a tie-breaker");
      expect([...order.options].map(text)).toEqual(["Only as a tie-breaker", "Always first"]);
      const rows = [...t.el.querySelectorAll<HTMLElement>(".qx-duration-tag")].map((row) => [
        (row.querySelector(".qx-duration-tag-input") as HTMLInputElement).value,
        (row.querySelector(".qx-duration-minutes-input") as HTMLInputElement).value,
      ]);
      expect(rows).toEqual([
        ["5min", "5"],
        ["15min", "15"],
        ["30min", "30"],
        ["1h", "60"],
      ]);
    });

    // In Obsidian 1.13 and later, the rows of an open page are not in the tab's `containerEl`
    // @tg: verifies:: [[openspec:settings#Settings pages#Page stays open]]
    it.each(["1.12.0", "1.13.0"])("adds a duration tag on the open page of Obsidian %s, focuses it and marks it while repeated", async (version) => {
      apiVersion.current = version;
      try {
        const h = await setup({ files: { Home: "" } });
        const el = version === "1.13.0" ? openNativePage(h, "planning") : openSettings(h, "Planning, focus & motivation");
        await h.click(settingButton(el, "Add duration tag"));
        const inputs = [...el.querySelectorAll<HTMLInputElement>(".qx-duration-tag-input")];
        expect(inputs).toHaveLength(5);
        expect(document.activeElement).toBe(inputs[4]);
        await h.type(inputs[4], "5min");
        expect(inputs.map((x) => x.classList.contains("is-invalid"))).toEqual([false, false, false, false, true]);
        await h.type(inputs[0], "10min");
        expect(inputs.map((x) => x.classList.contains("is-invalid"))).toEqual([false, false, false, false, false]);
        expect(h.saved.durationTags!.map((x) => x.tag)).toEqual(["10min", "15min", "30min", "1h", "5min"]);
      } finally {
        apiVersion.current = "1.12.0";
      }
    });
  });

  describe("task groups", () => {
    /** The rows of the grouping rules: header and match inputs, Enabled toggle and buttons */
    const ruleRows = (el: HTMLElement) =>
      [...el.querySelectorAll<HTMLElement>(".qx-group-rule")].map((row) => ({
        row,
        header: row.querySelector(".qx-group-header-input") as HTMLInputElement,
        match: row.querySelector(".qx-group-match-input") as HTMLInputElement,
        enabled: row.querySelector("input[type=checkbox]") as HTMLInputElement,
        button: (label: string) => row.querySelector(`button[aria-label='${label}']`) as HTMLButtonElement,
      }));

    it("says what a rule does while there are none", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Task groups");
      // The page starts with a description and "Add group". Without rules, the list says below it what a rule does
      expect(section(t.el, "Task groups")).toEqual(["", ""]);
      expect(settingButton(t.el, "Add group")).toBeTruthy();
      expect(t.el.textContent).toContain("Add a header with the tasks it groups.");
    });

    // @tg: verifies:: [[openspec:settings#Grouping rule settings#Add a rule]]
    it("adds a rule that an open view with groups on uses right away", async () => {
      const h = await setup({ files: { Home: "- [ ] w #Work\n- [ ] x" }, settings: { defaultSection: "all", groupTasks: "rules" } });
      expect(h.$(".qx-task-group-head")).toBeNull();
      const t = settingsTab(h, "Task groups");
      await h.click(settingButton(t.el, "Add group"));
      const [r] = ruleRows(t.el);
      // Rules have no visible name, only an accessible one
      expect(section(t.el, "Task groups")).toEqual(["", ""]);
      expect(r.row.getAttribute("aria-label")).toBe("Group 1");
      await h.type(r.header, "Work");
      await h.type(r.match, "#Work");
      expect(h.saved.groupingRules).toEqual([{ enabled: true, header: "Work", match: "#Work" }]);
      expect(h.$$(".qx-task-group-head").map(text)).toEqual(["Work", "Other"]);
    });

    // @tg: verifies:: [[openspec:settings#Grouping rule settings#Reorder, disable and delete rules]]
    it("moves, disables and deletes rules", async () => {
      const h = await setup({
        files: { Home: "" },
        settings: {
          groupingRules: [
            { enabled: true, header: "A", match: "#a" },
            { enabled: true, header: "B", match: "#b" },
          ],
        },
      });
      const t = settingsTab(h, "Task groups");
      let rows = ruleRows(t.el);
      expect(rows.map((r) => r.header.value)).toEqual(["A", "B"]);
      expect(rows[0].button("Move up").disabled).toBe(true);
      expect(rows[1].button("Move down").disabled).toBe(true);
      await h.click(rows[1].button("Move up"));
      rows = ruleRows(t.el);
      expect(rows.map((r) => r.header.value)).toEqual(["B", "A"]);
      await h.toggle(rows[0].enabled);
      await h.click(rows[1].button("Delete"));
      expect(ruleRows(t.el).map((r) => r.header.value)).toEqual(["B"]);
      expect(h.saved.groupingRules).toEqual([{ enabled: false, header: "B", match: "#b" }]);
    });

    // @tg: verifies:: [[openspec:settings#Grouping rule settings#Number of task groups on the link]]
    it("says on the link how many task groups there are", async () => {
      const h = await setup({
        files: { Home: "" },
        settings: {
          groupingRules: [
            { enabled: true, header: "A", match: "#a" },
            { enabled: false, header: "B", match: "#b" },
          ],
        },
      });
      const value = () => text(settingsTab(h).setting("Task groups").querySelector(".qx-settings-page-value"));
      expect(value()).toBe("2 task groups");
      await h.click(ruleRows(settingsTab(h, "Task groups").el)[0].button("Delete"));
      expect(value()).toBe("1 task group");
      await h.click(ruleRows(settingsTab(h, "Task groups").el)[0].button("Delete"));
      expect(value()).toBe("0 task groups");
    });

    // @tg: verifies:: [[openspec:settings#Grouping rule settings#Tag suggestions for the match]]
    it("suggests the tasks' tags and their parents in the match field and fills in the picked one", async () => {
      const h = await setup({
        files: { Home: "- [ ] a #work\n- [ ] b #Projects/External" },
        settings: { groupingRules: [{ enabled: true, header: "P", match: "" }] },
      });
      const t = settingsTab(h, "Task groups");
      const [r] = ruleRows(t.el);
      const suggestions = () => [...document.querySelectorAll(".suggestion-container .suggestion-item")].map((e) => text(e));
      await h.type(r.match, "#");
      expect(suggestions().sort()).toEqual(["#Projects", "#Projects/External", "#work"]);
      await h.type(r.match, "#pro");
      expect(suggestions()).toEqual(["#Projects", "#Projects/External"]);
      await h.click([...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")].find((e) => text(e) === "#Projects")!);
      expect(r.match.value).toBe("#Projects");
      expect(h.saved.groupingRules).toEqual([{ enabled: true, header: "P", match: "#Projects" }]);
      expect(r.match.classList.contains("is-invalid")).toBe(false);
    });

    // @tg: verifies:: [[openspec:settings#Grouping rule settings#Unsupported match]]
    it("marks a match that is not a tag", async () => {
      const h = await setup({ files: { Home: "" }, settings: { groupingRules: [{ enabled: true, header: "W", match: "#Work" }] } });
      const t = settingsTab(h, "Task groups");
      const [r] = ruleRows(t.el);
      const hint = "Match a tag, such as #Work or #Projects/External.";
      const hintEl = r.row.querySelector(".qx-group-hint")!;
      // The hint is always there, so marking the match doesn't change the row's layout. The row itself is never marked:
      // Obsidian's `.setting-item.is-invalid` style would rewrap its controls.
      expect(text(hintEl)).toBe(hint);
      expect(r.match.classList.contains("is-invalid")).toBe(false);
      expect(hintEl.classList.contains("is-invalid")).toBe(false);
      await h.type(r.match, "Work");
      expect(r.match.classList.contains("is-invalid")).toBe(true);
      expect(hintEl.classList.contains("is-invalid")).toBe(true);
      expect(r.row.classList.contains("is-invalid")).toBe(false);
      expect(text(hintEl)).toBe(hint);
      await h.type(r.match, "#Work");
      expect(r.match.classList.contains("is-invalid")).toBe(false);
      expect(hintEl.classList.contains("is-invalid")).toBe(false);
    });

    it("keeps only well-formed saved rules", async () => {
      const h = await setup({ files: { Home: "" }, settings: { groupingRules: [{ header: "W", match: "#Work" }, null, "x"] as never } });
      expect(h.settings.groupingRules).toEqual([{ enabled: true, header: "W", match: "#Work" }]);
      expect(h.settings.groupTasks).toBe("none");
    });
  });

  describe("hidden tags", () => {
    const hiddenRows = (el: HTMLElement) =>
      [...el.querySelectorAll<HTMLElement>(".qx-hidden-tag")].map((row) => ({
        row,
        tag: row.querySelector(".qx-hidden-tag-input") as HTMLInputElement,
        subtags: row.querySelector("input[type=checkbox]") as HTMLInputElement,
        hint: row.querySelector(".qx-group-hint") as HTMLElement,
        button: (label: string) => [...row.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === label || text(b) === label) as HTMLButtonElement,
      }));
    const railTags = (h: Harness) => h.$$(".qx-rail-tags .qx-rail-label").map(text).sort();

    // @tg: verifies:: [[openspec:settings#Hidden tag settings#Hide a tag]]
    it("adds a tag that an open view hides right away, and deletes it again", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work #work/calls #home" }, settings: { defaultSection: "all" } });
      const t = settingsTab(h, "Hidden tags");
      expect(t.el.textContent).toContain("Add a tag to hide it.");
      await h.click(settingButton(t.el, "Add tag"));
      const [r] = hiddenRows(t.el);
      expect(r.row.getAttribute("aria-label")).toBe("Hidden tag 1");
      expect(document.activeElement).toBe(r.tag);
      expect(r.subtags.checked).toBe(true);
      await h.type(r.tag, "#work");
      expect(h.saved.hiddenTags).toEqual([{ tag: "work", includeSubtags: true }]);
      expect(railTags(h)).toEqual(["home"]);
      expect(h.$$(".qx-task-tag", h.row("a")).map(text)).toEqual(["#home"]);
      await h.toggle(r.subtags);
      expect(h.saved.hiddenTags).toEqual([{ tag: "work", includeSubtags: false }]);
      expect(railTags(h)).toEqual(["home", "work/calls"]);
      await h.click(r.button("Delete"));
      expect(h.saved.hiddenTags).toEqual([]);
      expect(railTags(h)).toEqual(["home", "work", "work/calls"]);
    });

    // @tg: verifies:: [[openspec:settings#Hidden tag settings#Number on the link]]
    it.each([
      [[], "0 hidden tags"],
      [["a"], "1 hidden tag"],
      [["a", "b"], "2 hidden tags"],
      [["a", "A", "", "1"], "1 hidden tag"],
    ])("shows for %j on the link: %s", async (tags, value) => {
      const h = await setup({ files: { Home: "" }, settings: { hiddenTags: tags.map((tag) => ({ tag, includeSubtags: true })) } });
      expect(text(settingsTab(h).setting("Hidden tags").querySelector(".qx-settings-page-value"))).toBe(value);
    });

    // @tg: verifies:: [[openspec:settings#Hidden tag settings#Invalid or repeated tag]]
    it("marks invalid and repeated tags, but not an empty row", async () => {
      const row = (tag: string) => ({ tag, includeSubtags: true });
      const h = await setup({ files: { Home: "" }, settings: { hiddenTags: [row("work"), row("Work"), row("")] } });
      const t = settingsTab(h, "Hidden tags");
      const marks = () => hiddenRows(t.el).map((r) => [r.tag.classList.contains("is-invalid"), text(r.hint)]);
      await vi.waitFor(() => expect(marks()[1][0]).toBe(true));
      expect(marks()).toEqual([[false, ""], [true, "This tag is already in an earlier row: this row is ignored"], [false, ""]]);
      await h.type(hiddenRows(t.el)[0].tag, "#123");
      expect(marks()).toEqual([[true, "Not a valid tag: this row is ignored"], [false, ""], [false, ""]]);
    });

    it("keeps only well-formed saved rows", async () => {
      const h = await setup({ files: { Home: "" }, settings: { hiddenTags: [{ tag: "#a" }, { tag: 1 }, null, "x"] as never } });
      expect(h.settings.hiddenTags).toEqual([{ tag: "a", includeSubtags: true }]);
    });
  });

  // Obsidian 1.13 and later render getSettingDefinitions() themselves; the tests above go through the compatibility
  // display(), which renders the same definitions with `new Setting(...)`.
  // @tg: verifies:: [[openspec:settings#Settings pages#Links to the pages]]
  describe("settings pages", () => {
    it("links to each page from More settings, with what is on it", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h);
      expect(section(t.el, "More settings")).toEqual(["Accessibility", "Folders & files", "History & backups", "Adding & editing tasks", "Planning, focus & motivation", "Task groups", "Hidden tags", "External calendars"]);
      for (const name of section(t.el, "More settings")) expect(text(t.setting(name).querySelector(".setting-item-description"))).not.toBe("");
    });

    // @tg: verifies:: [[openspec:settings#Settings pages#Link to History & backups]]
    it("shows on the link to History & backups what is kept", async () => {
      const h = await setup({ files: { Home: "" }, settings: { keepDeletedTasks: "forever", keepActivityLog: "30", settingsBackups: 2 } });
      const value = () => settingsTab(h).setting("History & backups").querySelector(".qx-settings-page-value")!.textContent!.split("\n");
      expect(value()).toEqual(["Keep deleted tasks forever", "Keep activity log for 30 days", "Keep 2 backups of settings file"]);
      const page = settingsTab(h, "History & backups");
      await h.change(page.select("Keep deleted tasks"), "7");
      await h.change(page.select("Keep activity log"), "forever");
      await h.change(page.select("Backups of the settings file"), "1");
      expect(value()).toEqual(["Keep deleted tasks for 7 days", "Keep activity log forever", "Keep 1 backup of settings file"]);
      const again = settingsTab(h, "History & backups");
      await h.change(again.select("Keep deleted tasks"), "off");
      await h.change(again.select("Keep activity log"), "off");
      await h.change(again.select("Backups of the settings file"), "0");
      expect(value()).toEqual(["Do not keep deleted tasks", "Do not keep an activity log", "Do not backup the settings file"]);
    });

    // @tg: verifies:: [[openspec:settings#Settings pages#Back through nested pages]]
    it("leads from a page within a page back one page at a time, to the link of the page left", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Task statuses");
      const back = () => t.el.querySelector<HTMLElement>("button[aria-label='Back']")!;
      expect(t.headings()[0]).toBe("Task statuses");
      expect(document.activeElement).toBe(back());
      await h.click(back());
      expect(t.headings()).toEqual(["Folders & files", "Folders", "Special files", "Markdown format", "Task lines", "List files"]);
      expect(document.activeElement).toBe(t.button("Task statuses"));
      await h.click(back());
      expect(t.headings()[0]).toBe("General");
      expect(document.activeElement).toBe(t.button("Folders & files"));
    });
  });

  describe("setting definitions", () => {
    type Item = { type?: string; heading?: string; id?: string; name?: string; render?: unknown; control?: { key: string }; action?: unknown; items?: Item[] };
    const definitions = (h: Harness) => h.app.__settingTabs[0].getSettingDefinitions() as Item[];
    const page = (h: Harness, id: string) => definitions(h)[1].items!.find((d) => d.id === id)!;
    const list = (h: Harness) => page(h, "task-groups").items!.find((d) => d.type === "list" && (d as { id?: string }).id === "grouping-rules") as Item & {
      onReorder(from: number, to: number): void;
      onDelete(i: number): void;
    };

    afterEach(() => {
      apiVersion.current = "1.12.0";
    });

    it("has groups in the order of the tab, each item one that Obsidian renders, with ids unique per group", async () => {
      const h = await setup({ files: { Home: "" }, settings: { groupingRules: [{ enabled: true, header: "A", match: "#a" }, { enabled: true, header: "B", match: "#b" }] } });
      const defs = definitions(h);
      expect(defs.map((d) => `${d.type}:${d.heading ?? ""}`)).toEqual([
        "group:General",
        "group:More settings",
        "group:Quirks & workarounds",
        "group:Help & quick syntax",
      ]);
      const check = (groups: Item[]) => {
        for (const group of groups) {
          // Obsidian skips definitions that have neither a name nor a control, render or action
          for (const item of group.items ?? []) expect(item.name || item.render || item.control || item.action).toBeTruthy();
          const ids = (group.items ?? []).map((item) => item.id ?? item.control?.key ?? item.name);
          expect(new Set(ids).size).toBe(ids.length);
          for (const item of group.items ?? []) if (item.type === "page") check(item.items!);
        }
      };
      check(defs);
      expect(list(h).items).toHaveLength(2);
      const adding = page(h, "tasks");
      expect(adding.items!.map((d) => d.heading)).toEqual(["Adding tasks from the outside", "Date chips", "Task rows", "Task rows: Drag and drop", "Task rows: Batch mode"]);
      const languages = defs[0].items!.find((d) => d.id === "quick-add-languages")!;
      expect(languages.items![0].items!.map((d) => d.control?.key)).toEqual([undefined, "quickAddLang.zh", "quickAddLang.en", "quickAddLang.de"]);
    });

    it("reads and saves control values through the tab, with the side effects of each setting", async () => {
      const h = await setup({ files: { Home: "" }, settings: { quickAddLanguages: ["zh", "en"] } });
      const tab = h.app.__settingTabs[0];
      expect(tab.getControlValue("autoPostpone")).toBe(true);
      expect(tab.getControlValue("quickAddLang.en")).toBe(true);
      await tab.setControlValue("quickAddLang.zh", false);
      expect(h.saved.quickAddLanguages).toEqual(["en"]);
      expect(tab.getControlValue("quickAddLang.zh")).toBe(false);
      await tab.setControlValue("defaultSection", "week");
      expect(h.saved.defaultSection).toBe("week");
    });

    // @tg: verifies:: [[openspec:settings#Grouping rule settings#Reorder, disable and delete rules]]
    it("moves and deletes rules through the list and renders the tab again with update()", async () => {
      apiVersion.current = "1.13.0";
      const h = await setup({
        files: { Home: "" },
        settings: {
          groupingRules: [
            { enabled: true, header: "A", match: "#a" },
            { enabled: true, header: "B", match: "#b" },
          ],
        },
      });
      const tab = h.app.__settingTabs[0];
      const update = vi.spyOn(tab, "update");
      const display = vi.spyOn(tab, "display");
      list(h).onReorder(1, 0);
      expect(h.settings.groupingRules.map((r) => r.header)).toEqual(["B", "A"]);
      list(h).onDelete(1);
      expect(h.settings.groupingRules.map((r) => r.header)).toEqual(["B"]);
      await h.advance(0);
      expect(h.saved.groupingRules).toEqual([{ enabled: true, header: "B", match: "#b" }]);
      expect(update).toHaveBeenCalledTimes(2);
      expect(display).not.toHaveBeenCalled();
    });

    // The rows of an open page are not in the tab's `containerEl`
    // @tg: verifies:: [[openspec:settings#Settings pages#Page stays open]]
    it("adds a rule on the open page and focuses its header", async () => {
      apiVersion.current = "1.13.0";
      const h = await setup({ files: { Home: "" }, settings: { groupingRules: [{ enabled: true, header: "A", match: "#a" }] } });
      const el = openNativePage(h, "task-groups");
      await h.click(settingButton(el, "Add group"));
      const inputs = [...el.querySelectorAll<HTMLInputElement>(".qx-group-header-input")];
      expect(inputs.map((x) => x.value)).toEqual(["A", ""]);
      expect(document.activeElement).toBe(inputs[1]);
    });
  });
  describe("settings changed outside the plugin", () => {
    afterEach(() => {
      apiVersion.current = "1.12.0";
    });

    /** Replace data.json as a sync service would (not through the plugin) and tell the plugin, as Obsidian does */
    async function changeExternally(h: Harness, changes: Record<string, unknown>) {
      h.data.value = { ...(h.data.value as Record<string, unknown>), ...changes };
      await h.plugin.onExternalSettingsChange();
      await settle();
    }

    // @tg: verifies:: [[openspec:settings#Settings changed outside the plugin#Synced sort order]]
    it("sorts the open All board by date when the synced settings say Date first", async () => {
      const h = await setup({
        files: { Home: "- [ ] late 📅 2026-12-09 [important::yes]\n- [ ] soon 📅 2026-12-06" },
        settings: { defaultSection: "all", sortMode: "smart" },
      });
      expect(h.titles()).toEqual(["late", "soon"]);
      const saves = h.data.saves;
      await changeExternally(h, { sortMode: "time" });
      expect(text(h.$(".qx-sort"))).toBe("Date first");
      expect(h.titles()).toEqual(["soon", "late"]);
      expect(h.data.saves).toBe(saves);
    });

    // @tg: verifies:: [[openspec:settings#Settings changed outside the plugin#Synced task folder]]
    it("shows the lists of Areas when the synced task folder changes to it", async () => {
      const h = await setup({ files: { Home: "- [ ] old", "Areas/Work.md": "# Work\n\n- [ ] new\n" }, settings: { defaultSection: "all" } });
      expect(h.railLabels()).toContain("Home");
      await changeExternally(h, { folder: "Areas" });
      expect(h.railLabels()).toContain("Work");
      expect(h.railLabels()).not.toContain("Home");
      expect(h.titles()).toEqual(["new"]);
    });

    // @tg: verifies:: [[openspec:settings#Settings changed outside the plugin#Synced field names]]
    it("reads [wichtig:: ja] as important after the synced field names change to German words", async () => {
      const h = await setup({ files: { Home: "- [ ] a [wichtig:: ja]" }, settings: { defaultSection: "all" } });
      const task = () => h.store.lists.find((l) => l.name === "Home")!.tasks[0];
      expect(task().important).toBeFalsy();
      await changeExternally(h, { fieldNames: { ...EN_FIELDS, important: "wichtig", yes: "ja" } });
      expect(task().title).toBe("a");
      expect(task().important).toBe(true);
    });

    // @tg: verifies:: [[openspec:settings#Settings changed outside the plugin#Synced interface language]]
    it("shows the open view and the commands in Chinese when the synced language changes to 中文", async () => {
      const h = await setup({ files: { Home: "" } });
      expect(text(h.$(".qx-title"))).toBe("My day");
      await changeExternally(h, { language: "zh" });
      expect(text(h.$(".qx-title"))).toBe("我的一天");
      expect(h.command("open").name).toBe("打开任务面板");
      expect(h.app.__commands.filter((c) => c.id === "open")).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:settings#Settings changed outside the plugin#Open settings tab]]
    it("shows the synced default view in the open settings tab", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "day" } });
      const t = settingsTab(h);
      expect(t.select("Default view").value).toBe("day");
      await changeExternally(h, { defaultSection: "week" });
      expect(t.select("Default view").value).toBe("week");
    });

    // @tg: verifies:: [[openspec:settings#Settings changed outside the plugin#Open settings page]]
    it("shows a synced setting on the open page Folders & files, before and since Obsidian 1.13", async () => {
      const h = await setup({ files: { Home: "" }, settings: { subtaskIndent: "tab" } });
      const t = settingsTab(h, "Folders & files");
      await changeExternally(h, { subtaskIndent: "2-spaces" });
      expect(t.headings()).toEqual(["Folders & files", "Folders", "Special files", "Markdown format", "Task lines", "List files"]);
      expect(t.select("Subtask indentation").value).toBe("2-spaces");
      apiVersion.current = "1.13.0";
      const el = openNativePage(h, "files");
      await changeExternally(h, { subtaskIndent: "4-spaces" });
      expect(settingRow(el, "Subtask indentation").querySelector("select")!.value).toBe("4-spaces");
    });

    // @tg: verifies:: [[openspec:settings#Settings changed outside the plugin#Unreadable change]]
    it.each([
      // Obsidian logs an empty or half-written file and returns undefined; without the file it returns null
      ["Obsidian reads nothing from it", async () => undefined],
      ["Obsidian finds no file", async () => null],
      ["it holds something else than settings", async () => "x"],
      [
        "reading it fails",
        async () => {
          throw new SyntaxError("Unexpected end of JSON input");
        },
      ],
    ])("keeps the settings and saves nothing when the settings file changes and %s", async (_, load) => {
      const h = await setup({ files: { Home: "" }, settings: { sortMode: "time", autoPostpone: false, dailyGoal: 7 } });
      const saves = h.data.saves;
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      h.app.__pluginData.load = load;
      await h.plugin.onExternalSettingsChange();
      await settle();
      error.mockRestore();
      expect(h.settings).toMatchObject({ sortMode: "time", autoPostpone: false, dailyGoal: 7 });
      expect(h.data.saves).toBe(saves);
    });

    it("still starts with the defaults, and saves them, when there is no settings file", async () => {
      const h = await setup({ files: { Home: "" }, rawData: undefined });
      expect(h.settings).toMatchObject({ autoPostpone: true, dailyGoal: 0 });
      expect(h.saved.folder).toBe(h.settings.folder);
    });

    // @tg: verifies:: [[openspec:settings#Settings changed outside the plugin#Save after an unreadable change]]
    it("writes the kept settings with the next save after an unreadable change", async () => {
      const h = await setup({ files: { Home: "" }, settings: { autoPostpone: false, dailyGoal: 7 } });
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      h.data.value = undefined;
      await h.plugin.onExternalSettingsChange();
      error.mockRestore();
      await h.plugin.saveSettings();
      expect(h.saved).toMatchObject({ autoPostpone: false, dailyGoal: 7 });
    });

    // @tg: verifies:: [[openspec:settings#Settings changed outside the plugin#Complete again]]
    it("takes over the changed settings once the file is complete again", async () => {
      const h = await setup({ files: { Home: "" }, settings: { dailyGoal: 7 } });
      const complete = h.data.value as Record<string, unknown>;
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      h.data.value = undefined;
      await h.plugin.onExternalSettingsChange();
      error.mockRestore();
      h.data.value = complete;
      await changeExternally(h, { dailyGoal: 3 });
      expect(h.settings.dailyGoal).toBe(3);
    });
  });

  describe("goal settings", () => {
    const GOAL_EN = { period: "period", start: "start", end: "end", state: "state", target: "target", unit: "unit", active: "active", reached: "reached", dropped: "dropped" };
    const GOAL_ZH = { period: "周期", start: "开始", end: "结束", state: "状态", target: "目标值", unit: "单位", active: "进行中", reached: "已达成", dropped: "已放弃" };
    const goalNames = (h: Harness) => h.store.goals.map((g) => g.name);

    // @tg: verifies:: [[openspec:settings#Goal folder setting#Move the goal folder]]
    it("reads the goals from a new goal folder without creating it", async () => {
      const h = await setup({ files: { Home: "", "Projects/Goals/Old.md": "" } });
      const t = settingsTab(h, "Folders & files");
      await h.change(t.input("Goal folder"), "Planning/Goals");
      expect(h.saved.goalFolder).toBe("Planning/Goals");
      expect(goalNames(h)).toEqual([]);
      expect(h.vault.has("Planning/Goals")).toBe(false);
    });

    // @tg: verifies:: [[openspec:settings#Goal folder setting#Empty means the default]]
    it("reads the goals from Projects/Goals after clearing the goal folder", async () => {
      const h = await setup({ files: { Home: "", "Projects/Goals/Ship v2.md": "", "Planning/Other.md": "" }, settings: { goalFolder: "Planning" } });
      expect(goalNames(h)).toEqual(["Other"]);
      const t = settingsTab(h, "Folders & files");
      await h.change(t.input("Goal folder"), "");
      expect(h.saved.goalFolder).toBe("Projects/Goals");
      expect(goalNames(h)).toEqual(["Ship v2"]);
    });

    // @tg: verifies:: [[openspec:settings#Goal folder setting#Same folder as the tasks]]
    it("rejects the task folder as the goal folder", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files");
      await h.change(t.input("Goal folder"), TASKS);
      expect(h.notices.at(-1)).toBe("The goal folder must differ from the task and memo folders");
      expect(h.saved.goalFolder).toBe("Projects/Goals");
      expect(t.input("Goal folder").value).toBe("Projects/Goals");
    });

    // @tg: verifies:: [[openspec:settings#Goal folder setting#Links after moving the folder]]
    it("keeps the list file and shows the link as an unknown goal after moving the folder", async () => {
      const h = await setup({ files: { Home: "- [ ] a [goal::[[Ship v2]]]", "Projects/Goals/Ship v2.md": "" }, settings: { defaultSection: "list" } });
      const before = h.file("Home");
      const t = settingsTab(h, "Folders & files");
      await h.change(t.input("Goal folder"), "Planning/Goals");
      expect(h.file("Home")).toBe(before);
      expect(h.$(".qx-task-goal", h.row("a"))!.getAttribute("aria-label")).toBe("No goal note 'Ship v2'");
    });

    // @tg: verifies:: [[openspec:settings#Goal field and property name settings#Inputs]]
    // @tg: verifies:: [[openspec:settings#Goal field and property name settings#State words under the state property]]
    it("offers the goal field, the property names and the state words, with their defaults", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      expect(section(t.el, "Task fields").slice(-8)).toEqual(["Waiting since field", "Estimate field", "Spent time field", "Link field", "Source field", "Completed field", "Failed field", "Word for yes"]);
      expect(section(t.el, "Goals")).toEqual([
        "Goal field",
        "Period property",
        "Start date property",
        "End date property",
        "State property",
        "Word for active",
        "Word for reached",
        "Word for dropped",
        "Target property",
        "Unit property",
      ]);
      expect(text(t.setting("Goal field").querySelector(".setting-item-description"))).toContain("Default: goal (English), 目标 (Chinese).");
      expect(t.input("Word for reached").value).toBe("reached");
    });

    // @tg: verifies:: [[openspec:settings#Goal field and property name settings#Rename the goal field]]
    it("renames the goal field without rewriting files", async () => {
      const h = await setup({ files: { Home: "- [ ] a [goal::[[Ship v2]]]\n- [ ] zz", "Projects/Goals/Ship v2.md": "" }, settings: { defaultSection: "list" } });
      const before = h.file("Home");
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("Goal field"), "aim");
      expect(h.file("Home")).toBe(before);
      const list = h.store.list("Home")!;
      expect(h.store.goalsOf(list.tasks[0], list).map((g) => g.name)).toEqual(["Ship v2"]);
      await h.click(h.$(".qx-circle", h.row("zz"))!);
      expect(h.lines("Home")[0]).toBe("- [ ] a [aim::[[Ship v2]]]");
    });

    // @tg: verifies:: [[openspec:settings#Goal field and property name settings#Goal field name taken]]
    it("rejects a goal field name used by another field", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("Goal field"), "Important");
      expect(h.notices.at(-1)).toBe("Field names must not be empty, must differ from each other and must not contain [, ] or ::");
      expect(t.input("Goal field").value).toBe("goal");
      expect(h.saved.fieldNames.goal).toBe("goal");
    });

    // @tg: verifies:: [[openspec:settings#Goal field and property name settings#Duplicate property name]]
    it("rejects a property name used by another goal property", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("End date property"), "Start");
      expect(h.notices.at(-1)).toMatch(/^Goal property names must not be empty/);
      expect(t.input("End date property").value).toBe("end");
      expect(h.saved.goalNames.end).toBe("end");
    });

    // @tg: verifies:: [[openspec:settings#Goal field and property name settings#Rename a property]]
    it("reads the period under a renamed property without changing the note", async () => {
      const note = "---\nowner-period: 2027-Q1\nperiod: 2027-Q2\n---\n";
      const h = await setup({ files: { Home: "", "Projects/Goals/G.md": note } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("Period property"), "owner-period");
      expect(h.store.goals[0].period?.key).toBe("2027-Q1");
      expect(h.vault.text("Projects/Goals/G.md")).toBe(note);
    });

    // @tg: verifies:: [[openspec:settings#Goal field and property name settings#Duplicate state word]]
    it("rejects a state word used for another state", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("Word for dropped"), "Reached");
      expect(h.notices.at(-1)).toMatch(/^The words for active, reached and dropped/);
      expect(t.input("Word for dropped").value).toBe("dropped");
    });

    // @tg: verifies:: [[openspec:settings#Goal field and property name settings#Reset]]
    it("restores the goal field and the state words with Reset to defaults", async () => {
      const h = await setup({ files: { Home: "" }, settings: { fieldNames: { ...EN_FIELDS, goal: "aim" }, goalNames: { ...GOAL_EN, reached: "done" } } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.click(t.button("Reset field names to defaults"));
      await h.click(h.button("Reset to defaults", h.modal.contentEl));
      expect(h.saved.fieldNames.goal).toBe("goal");
      expect(h.saved.goalNames.reached).toBe("reached");
    });

    // @tg: verifies:: [[openspec:settings#Initial goal settings#New English vault]]
    it("saves the English goal settings in a new English vault", async () => {
      const h = await setup({ files: {}, rawData: undefined, open: false });
      expect(h.saved.goalFolder).toBe("Projects/Goals");
      expect(h.saved.fieldNames.goal).toBe("goal");
      expect(h.saved.goalNames).toEqual(GOAL_EN);
    });

    // @tg: verifies:: [[openspec:settings#Initial goal settings#New Chinese vault]]
    it("saves the Chinese goal settings in a new Chinese vault", async () => {
      await withChinese({ files: {}, rawData: undefined }, (h) => {
        expect(h.saved.goalFolder).toBe("项目/目标");
        expect(h.saved.fieldNames.goal).toBe("目标");
        expect(h.saved.goalNames).toEqual(GOAL_ZH);
      });
    });

    // @tg: verifies:: [[openspec:settings#Initial goal settings#Existing vault with Chinese field names]]
    it("saves the Chinese goal settings after an update with Chinese field names", async () => {
      const h = await setup({
        files: {},
        folders: ["时序/事项"],
        rawData: { fieldNames: { important: "重要", urgent: "紧急", shelved: "搁置", postponed: "顺延", order: "排序", yes: "是" } },
        open: false,
      });
      expect(h.saved.goalFolder).toBe("时序/目标");
      expect(h.saved.fieldNames.goal).toBe("目标");
      expect(h.saved.goalNames).toEqual(GOAL_ZH);
    });

    // @tg: verifies:: [[openspec:settings#Initial goal settings#Existing vault with English field names]]
    it("saves the English goal settings after an update with English field names", async () => {
      await withChinese({ files: {}, rawData: { folder: "Projects/Tasks", fieldNames: { important: "important", urgent: "urgent", shelved: "shelved", postponed: "postponed", order: "order", yes: "yes" } } }, (h) => {
        expect(h.saved.fieldNames.goal).toBe("goal");
        expect(h.saved.goalNames).toEqual(GOAL_EN);
      });
    });

    // @tg: verifies:: [[openspec:settings#Initial goal settings#Saved values are kept]]
    it("keeps the saved goal field and goal folder when the language changes", async () => {
      const en = await setup({ files: {}, rawData: { fieldNames: { ...EN_FIELDS, goal: "aim" }, goalFolder: "Planning/Goals" }, open: false });
      const saved = en.saved;
      await withChinese({ rawData: saved }, (h) => {
        expect(h.settings.fieldNames.goal).toBe("aim");
        expect(h.settings.goalFolder).toBe("Planning/Goals");
      });
    });
  });

  describe("neglected goals setting", () => {
    const neglected = (h: Harness) => h.$(".qx-goal-card .qx-goal-neglected");

    // @tg: verifies:: [[openspec:settings#Neglected goals setting#Default]]
    it("is 14 in a new installation", async () => {
      const h = await setup({ files: {}, rawData: undefined, open: false });
      const t = settingsTab(h, "Planning, focus & motivation");
      expect(t.input("Mark goals as neglected after N days").value).toBe("14");
    });

    // @tg: verifies:: [[openspec:settings#Neglected goals setting#Change the number]]
    it("marks a goal at once after lowering the number", async () => {
      const h = await setup({ now: "2026-12-15T10:00", files: { Home: "- [x] a [goal::[[G]]] ✅ 2026-12-05\n- [ ] b [goal::[[G]]]", "Projects/Goals/G.md": "" } });
      await h.click(h.railItem("Goals"));
      expect(neglected(h)).toBeNull();
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.input("Mark goals as neglected after N days"), "7");
      expect(h.saved.goalNeglectDays).toBe(7);
      expect(text(neglected(h))).toBe("Nothing completed for 10 days");
    });

    // @tg: verifies:: [[openspec:settings#Neglected goals setting#Turn off]]
    it("marks no goal at 0", async () => {
      const h = await setup({ files: { Home: "", "Projects/Goals/G.md": "" } });
      await h.click(h.railItem("Goals"));
      expect(text(neglected(h))).toBe("No open task");
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.input("Mark goals as neglected after N days"), "0");
      expect(neglected(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:settings#Neglected goals setting#Invalid value]]
    it("rejects a value that is not a whole number of days", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.input("Mark goals as neglected after N days"), "-3");
      expect(h.notices.at(-1)).toBe("Enter a whole number of days from 0 to 365");
      expect(t.input("Mark goals as neglected after N days").value).toBe("14");
    });
  });

  describe("list goal property name", () => {
    // @tg: verifies:: [[openspec:settings#List goal property name#Rename the property]]
    it("reads only the configured name and rewrites no file", async () => {
      const content = '---\ngoal: "[[Ship v2]]"\n---\n# Website\n\n- [ ] a\n';
      const h = await setup({ files: { [`${TASKS}/Website.md`]: content, "Projects/Goals/Ship v2.md": "" } });
      expect(h.store.listGoals("Website").map((g) => g.name)).toEqual(["Ship v2"]);
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("List goal property"), "qx-goal");
      expect(h.saved.listGoalField).toBe("qx-goal");
      expect(h.store.listGoals("Website")).toEqual([]);
      expect(h.file("Website")).toBe(content);
    });

    // @tg: verifies:: [[openspec:settings#List goal property name#Name used by another property]]
    it("rejects the name of the color property", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h, "Folders & files", "Field names");
      await h.change(t.input("List goal property"), "Color");
      expect(h.notices.at(-1)).toMatch(/^Property names must not be empty/);
      expect(t.input("List goal property").value).toBe("goal");
    });
  });
  describe("status bar", () => {
    // @tg: verifies:: [[openspec:settings#Status bar settings#Group on the page]]
    it("offers the status bar toggle, on, and the click action, Today panel or My day", async () => {
      const h = await setup({ files: { Home: "" }, rawData: { folder: "Projects/Tasks", memoFolder: "Projects/Memos" } });
      const t = settingsTab(h, "Planning, focus & motivation");
      expect(section(t.el, "Status bar")).toEqual(["Show today's progress", "Clicking the status bar item opens"]);
      expect(t.toggle("Show today's progress").checked).toBe(true);
      const select = t.select("Clicking the status bar item opens");
      expect(select.value).toBe("panel");
      expect([...select.options].map((o) => [o.value, o.text])).toEqual([
        ["panel", "Today panel"],
        ["day", "My day"],
      ]);
      await h.change(select, "day");
      expect(h.saved.statusBarClick).toBe("day");
    });

    it("falls back to the defaults for invalid saved values", async () => {
      const h = await setup({ files: { Home: "" }, settings: { statusBarClick: "nope", todayPanelDaySpan: 5, statusBarProgress: "x" } as never });
      expect(h.settings.statusBarClick).toBe("panel");
      expect(h.settings.todayPanelDaySpan).toBe(1);
      expect(h.settings.statusBarProgress).toBe(true);
    });

    // @tg: verifies:: [[openspec:settings#Status bar settings#Phones]]
    it("disables both settings on phones and says that phones have no status bar", async () => {
      Platform.isMobile = true;
      try {
        const h = await setup({ files: { Home: "" } });
        const t = settingsTab(h, "Planning, focus & motivation");
        expect(t.el.textContent).toContain("Phones and tablets have no status bar");
        expect(t.toggle("Show today's progress").disabled).toBe(true);
        expect(t.select("Clicking the status bar item opens").disabled).toBe(true);
      } finally {
        Platform.isMobile = false;
      }
    });
  });
});

describe("settings: motivation", () => {
  const SHOW = 'Show "Day complete" line';
  const REST = "Rest days";
  const MISSED = "Allow one missed day a week";
  const TAG = "Day-off tag";
  const REMIND = "Evening streak reminder";
  const GOAL = "Show daily goal";
  const MON = "2026-12-21T10:00";
  const PAGE = "Planning, focus & motivation";
  const restToggles = (h: Harness) => [...settingsTab(h, PAGE, REST).el.querySelectorAll<HTMLInputElement>(".setting-item input[type=checkbox]")];
  const restDays = (h: Harness) => text(settingsTab(h, PAGE).setting(REST).querySelector(".qx-settings-page-value"));
  const streakVal = (h: Harness) => text(h.$$(".qx-kpi-card")[2].querySelector(".qx-kpi-val"));

  describe("motivation settings", () => {
    // @tg: verifies:: [[openspec:settings#Motivation settings#Goals group]]
    it("has a described Goals group, with the toggle on", async () => {
      const h = await setup({ files: { Home: "" }, rawData: { ...BASE_SETTINGS } });
      const t = settingsTab(h, "Planning, focus & motivation");
      for (const [heading, desc] of [
        ["What now?", "Suggests one task to do now"],
        ["Focus timer", "Work on one task at a time with a timer"],
        ["Goals", "Optional encouragement, worked out from your task lists."],
        ["Streak", "How many days in a row you completed a task"],
      ]) {
        const row = [...t.el.querySelectorAll(".setting-item-heading")].find((el) => text(el.querySelector(".setting-item-name")) === heading);
        expect(text(row!.querySelector(".setting-item-description"))).toContain(desc);
      }
      expect(section(t.el, "Goals")).toEqual([GOAL, SHOW, "Mark goals as neglected after N days"]);
      expect(section(t.el, "Streak")).toEqual([REST, TAG, MISSED, REMIND]);
      expect(text(t.setting(SHOW).querySelector(".setting-item-description"))).not.toBe("");
      expect(t.toggle(SHOW).checked).toBe(true);
    });

    // @tg: verifies:: [[openspec:settings#Motivation settings#Turning the line off]]
    it("hides the line in an open view and keeps the toggle off after a restart", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-21 ✅ 2026-12-21\n- [x] b 📅 2026-12-21 ✅ 2026-12-21" }, now: MON });
      expect(text(h.$(".qx-day-complete"))).toBe("Day complete · 2 done");
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.toggle(t.toggle(SHOW));
      expect(h.$(".qx-day-complete")).toBeNull();
      expect(h.saved.showDayComplete).toBe(false);
      await h.restart();
      expect(settingsTab(h, "Planning, focus & motivation").toggle(SHOW).checked).toBe(false);
      expect(h.$(".qx-day-complete")).toBeNull();
    });

    // @tg: verifies:: [[openspec:settings#Motivation settings#Chinese interface]]
    it("names the page 规划、专注与激励 and the toggle 显示「今日已完成」一行 in Chinese", async () => {
      await withChinese({ files: { Home: "" } }, (h) => {
        const t = settingsTab(h, "规划、专注与激励");
        expect(t.headings()).toContain("规划、专注与激励");
        expect(t.toggle("显示「今日已完成」一行")).not.toBeNull();
      });
    });
  });

  describe("streak settings", () => {
    // @tg: verifies:: [[openspec:settings#Streak settings#Defaults]]
    it("offers the streak settings with their defaults", async () => {
      const h = await setup({ files: { Home: "" }, rawData: { ...BASE_SETTINGS } });
      expect(restDays(h)).toBe("None");
      const page = settingsTab(h, PAGE, REST);
      expect(page.el.textContent).toContain("Also applies to past days.");
      const days = restToggles(h);
      expect(days.map((d) => text(d.closest(".setting-item")!.querySelector(".setting-item-name")))).toEqual(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);
      expect(days.map((d) => d.checked)).toEqual([false, false, false, false, false, false, false]);
      const t = settingsTab(h, "Planning, focus & motivation");
      expect(t.toggle(MISSED).checked).toBe(false);
      expect(t.input(TAG).value).toBe("");
      expect(t.toggle(REMIND).checked).toBe(true);
      for (const name of [REST, MISSED, TAG, REMIND]) expect(text(t.setting(name).querySelector(".setting-item-description"))).not.toBe("");
      expect(text(t.setting(REST).querySelector(".setting-item-description"))).toContain("applies to past days");
      expect(h.settings).toMatchObject({ restDays: [], allowMissedDay: false, dayOffTag: "", streakReminder: true });
    });

    // @tg: verifies:: [[openspec:settings#Streak settings#Choose the weekend]]
    it("updates an open Statistics board when the weekend is chosen, and keeps it after a restart", async () => {
      const md = ["17", "18", "21"].map((d) => `- [x] t${d} ✅ 2026-12-${d}`).join("\n");
      const h = await setup({ files: { Home: md }, now: MON, settings: { defaultSection: "stats" } });
      expect(streakVal(h)).toBe("1 day");
      await h.toggle(restToggles(h)[5]);
      await h.toggle(restToggles(h)[6]);
      expect(streakVal(h)).toBe("3 days");
      expect(h.saved.restDays).toEqual([0, 6]);
      expect(restDays(h)).toBe("Saturday, Sunday");
      await h.restart();
      expect(restToggles(h).map((d) => d.checked)).toEqual([false, false, false, false, false, true, true]);
      expect(streakVal(h)).toBe("3 days");
    });

    // @tg: verifies:: [[openspec:settings#Streak settings#Set the day-off tag]]
    it("saves #off as off and makes the tagged task's day a day off", async () => {
      const h = await setup({ files: { Home: "- [ ] Sick #off 📅 2026-12-16" } });
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.input(TAG), "#off");
      expect(h.saved.dayOffTag).toBe("off");
      expect(t.input(TAG).value).toBe("off");
      expect([...h.store.dayOffDates()]).toEqual(["2026-12-16"]);
    });

    // @tg: verifies:: [[openspec:settings#Streak settings#Invalid tag]]
    it("refuses a value that is not a tag", async () => {
      const h = await setup({ files: { Home: "" }, settings: { dayOffTag: "off" } });
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.input(TAG), "day off!");
      expect(h.notices.at(-1)).toBe("This is not a tag: use letters, digits, _, - or /, without spaces");
      expect(t.input(TAG).value).toBe("off");
      expect(h.settings.dayOffTag).toBe("off");
    });

    // @tg: verifies:: [[openspec:settings#Streak settings#Clear the tag]]
    it("has no days off once the tag is cleared, and leaves the file unchanged", async () => {
      const h = await setup({ files: { Home: "- [ ] Sick #off 📅 2026-12-16" }, settings: { dayOffTag: "off" } });
      const before = h.file("Home");
      expect([...h.store.dayOffDates()]).toEqual(["2026-12-16"]);
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.input(TAG), "");
      expect(h.saved.dayOffTag).toBe("");
      expect([...h.store.dayOffDates()]).toEqual([]);
      expect(h.file("Home")).toBe(before);
    });

    // @tg: verifies:: [[openspec:settings#Streak settings#Tag suggestions]]
    it("suggests the tags of the tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a #off\n- [ ] b #work" } });
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.type(t.input(TAG), "o");
      const items = [...document.querySelectorAll(".suggestion-container .suggestion-item")].map(text);
      expect(items[0]).toBe("#off");
    });

    // @tg: verifies:: [[openspec:settings#Streak settings#Chinese interface]]
    it("names the streak settings in Chinese", async () => {
      await withChinese({ files: { Home: "" } }, (h) => {
        const t = settingsTab(h, "规划、专注与激励");
        for (const name of ["休息日", "每周允许中断一天", "休息日标签", "傍晚提醒延续连续记录"]) expect(t.setting(name)).not.toBeNull();
      });
    });
  });

  describe("daily goal setting", () => {
    // @tg: verifies:: [[openspec:settings#Daily goal setting#Off by default]]
    it("is off by default, with a description", async () => {
      const h = await setup({ files: { Home: "" }, rawData: { ...BASE_SETTINGS } });
      const t = settingsTab(h, "Planning, focus & motivation");
      const select = t.select(GOAL);
      expect(select.value).toBe("0");
      expect([...select.options].map((o) => o.text)).toEqual(["Off", "1 task a day", ...Array.from({ length: 9 }, (_, i) => `${i + 2} tasks a day`)]);
      expect(text(t.setting(GOAL).querySelector(".setting-item-description"))).toContain("past days follow the current goal");
      expect(h.settings.dailyGoal).toBe(0);
    });

    // @tg: verifies:: [[openspec:settings#Daily goal setting#Set a goal]]
    it("shows the ring in an open view and keeps the goal after a restart", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-21" }, now: MON });
      expect(h.$(".qx-goal-ring")).toBeNull();
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.select(GOAL), "3");
      expect(h.$(".qx-goal-ring")!.getAttribute("aria-label")).toBe("Daily goal: 1 of 3 done");
      expect(h.saved.dailyGoal).toBe(3);
      await h.restart();
      expect(settingsTab(h, "Planning, focus & motivation").select(GOAL).value).toBe("3");
      expect(h.$(".qx-goal-ring")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:settings#Daily goal setting#Turn the goal off]]
    it("removes the ring, the heatmap markers and the goal streak line when set to Off", async () => {
      const md = Array.from({ length: 3 }, (_, i) => `- [x] t${i} ✅ 2026-12-21`).join("\n");
      const h = await setup({ files: { Home: md }, now: MON, settings: { dailyGoal: 3 } });
      expect(h.$(".qx-goal-ring")).not.toBeNull();
      const t = settingsTab(h, "Planning, focus & motivation");
      await h.change(t.select(GOAL), "0");
      expect(h.settings.dailyGoal).toBe(0);
      expect(h.$(".qx-goal-ring")).toBeNull();
      await h.click(h.railItem("My month"));
      expect(h.$(".qx-hm-goal-dot")).toBeNull();
      await h.click(h.railItem("Statistics"));
      expect(text(h.$$(".qx-kpi-card")[2].querySelector(".qx-kpi-sub"))).toBe("Keep up the steady pace");
    });

    // @tg: verifies:: [[openspec:settings#Daily goal setting#Unreadable saved value]]
    it.each([50, "many", 2.5])("reads the saved value %s as Off", async (value) => {
      const h = await setup({ files: { Home: "" }, rawData: { ...BASE_SETTINGS, dailyGoal: value } });
      expect(h.settings.dailyGoal).toBe(0);
      expect(settingsTab(h, "Planning, focus & motivation").select(GOAL).value).toBe("0");
    });

    // @tg: verifies:: [[openspec:settings#Daily goal setting#Chinese interface]]
    it("names the setting and its choices in Chinese", async () => {
      await withChinese({ files: { Home: "" } }, (h) => {
        const options = [...settingsTab(h, "规划、专注与激励").select("显示每日目标").options].map((o) => o.text);
        expect(options[0]).toBe("关闭");
        expect(options[1]).toBe("每天完成 1 项");
        expect(options.at(-1)).toBe("每天完成 10 项");
      });
    });
  });
});

describe("history settings", () => {
  const RETENTION = ["7 days", "30 days", "90 days", "∞", "Off"];
  const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .qx-task-line")!;
  async function deleteTask(h: Harness, title: string) {
    await h.contextmenu(line(h.row(title)));
    await h.chooseMenu("Delete");
    await flush(h);
  }

  // @tg: verifies:: [[openspec:settings#History settings#History section]]
  it("offers both retention dropdowns and both files under History", async () => {
    const h = await setup();
    const t = settingsTab(h, "History & backups");
    expect(section(t.el, "History")).toEqual(["Keep deleted tasks", "Deleted tasks file", "Keep activity log", "Activity log file"]);
    expect([...t.select("Keep deleted tasks").options].map((o) => o.text)).toEqual(RETENTION);
    expect([...t.select("Keep activity log").options].map((o) => o.text)).toEqual(RETENTION);
    expect(text(t.el)).toMatch(/by default in the plugin's folder\. Uninstalling the plugin deletes that folder and not every sync tool syncs it/);
  });

  // @tg: verifies:: [[openspec:settings#Special files#Special files section]]
  // @tg: verifies:: [[openspec:settings#Special files#Path of the focus log in the tooltip]]
  it("offers the files the plugin writes under Special files, the focus log first", async () => {
    const h = await setup({ settings: { focusLogFile: "Projects/Focus log.md" } });
    const t = settingsTab(h, "Folders & files");
    expect(section(t.el, "Special files")).toEqual(["Focus log file", "Activity log file", "Deleted tasks file"]);
    expect(text(t.el)).toContain("The plugin's folder is deleted when you uninstall the plugin, and not every sync tool syncs it.");
    expect(t.input("Focus log file").getAttribute("aria-label")).toBe("Projects/Focus log.md");
  });

  // @tg: verifies:: [[openspec:settings#Special files#Same setting in both places]]
  it("shows the paths of Special files also under Focus timer and History", async () => {
    const h = await setup();
    await h.change(settingsTab(h, "Folders & files").input("Activity log file"), "Projects/Log");
    expect(settingsTab(h, "History & backups").input("Activity log file").value).toBe("Projects/Log.md");
    await h.change(settingsTab(h, "Planning, focus & motivation").input("Focus log file"), "Journal/Focus");
    expect(settingsTab(h, "Folders & files").input("Focus log file").value).toBe("Journal/Focus.md");
  });

  // @tg: verifies:: [[openspec:settings#History settings#Defaults]]
  it("keeps 30 days with empty paths and the default paths as placeholders in a new installation", async () => {
    const h = await setup({ rawData: undefined });
    const t = settingsTab(h, "History & backups");
    expect(t.select("Keep deleted tasks").value).toBe("30");
    expect(t.select("Keep activity log").value).toBe("30");
    const files = settingsTab(h, "Folders & files");
    expect(files.input("Deleted tasks file").value).toBe("");
    expect(files.input("Deleted tasks file").placeholder).toBe(DEFAULT_DELETED);
    expect(files.input("Activity log file").value).toBe("");
    expect(files.input("Activity log file").placeholder).toBe(DEFAULT_LOG);
  });

  // @tg: verifies:: [[openspec:settings#History settings#Chinese label for forever]]
  it("shows 永久 for ∞ in a Chinese interface", async () => {
    await withChinese({}, (h) => {
      const selects = [...openSettings(h, "历史与备份").querySelectorAll("select")].filter((s) => [...s.options].some((o) => o.value === "forever"));
      expect(selects).toHaveLength(2);
      for (const s of selects) expect([...s.options].find((o) => o.value === "forever")!.text).toBe("永久");
    });
  });

  // @tg: verifies:: [[openspec:settings#History settings#Path without extension]]
  it("appends .md to a path without it", async () => {
    const h = await setup();
    const t = settingsTab(h, "Folders & files");
    await h.change(t.input("Deleted tasks file"), "Projects/Deleted");
    expect(h.saved.deletedTasksFile).toBe("Projects/Deleted.md");
    expect(t.input("Deleted tasks file").value).toBe("Projects/Deleted.md");
  });

  // @tg: verifies:: [[openspec:settings#History settings#Path in the tooltip]]
  it("shows the whole path or the default path in the tooltip of each path input", async () => {
    const h = await setup({ settings: { activityLogFile: "Projects/Log.md" } });
    const t = settingsTab(h, "Folders & files");
    const deleted = t.input("Deleted tasks file");
    // Obsidian's tooltips come from aria-label
    expect(deleted.getAttribute("aria-label")).toBe(DEFAULT_DELETED);
    expect(t.input("Activity log file").getAttribute("aria-label")).toBe("Projects/Log.md");
    expect(text(document.getElementById(deleted.getAttribute("aria-labelledby")!))).toBe("Deleted tasks file");
    await h.type(deleted, "Projects/Archive/Deleted");
    expect(deleted.getAttribute("aria-label")).toBe("Projects/Archive/Deleted");
    await h.change(deleted, "Projects/Archive/Deleted");
    expect(deleted.getAttribute("aria-label")).toBe("Projects/Archive/Deleted.md");
    await h.change(deleted, "");
    expect(deleted.getAttribute("aria-label")).toBe(DEFAULT_DELETED);
  });

  // @tg: verifies:: [[openspec:settings#History settings#Half-typed path is not used]]
  it("keeps using the previous file while a path is being typed", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
    const t = settingsTab(h, "Folders & files");
    await h.type(t.input("Deleted tasks file"), "Projects/Del");
    await deleteTask(h, "a");
    expect(h.settings.deletedTasksFile).toBe("");
    expect(historyFile(h, DEFAULT_DELETED)).toContain("- [ ] a");
    expect(h.vault.has("Projects/Del.md")).toBe(false);
  });

  // @tg: verifies:: [[openspec:settings#History settings#Empty means the default]]
  it("uses the default file again after clearing the path", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list", deletedTasksFile: "Projects/Deleted.md" } });
    const t = settingsTab(h, "Folders & files");
    await h.change(t.input("Deleted tasks file"), "");
    expect(h.saved.deletedTasksFile).toBe("");
    await deleteTask(h, "a");
    expect(h.vault.hiddenText(DEFAULT_DELETED)).toContain("- [ ] a");
  });

  // @tg: verifies:: [[openspec:settings#History settings#Older installation]]
  it("keeps 30 days with empty paths for settings saved without them", async () => {
    const h = await setup({ rawData: { ...BASE_SETTINGS } });
    expect(h.settings.keepDeletedTasks).toBe("30");
    expect(h.settings.deletedTasksFile).toBe("");
    expect(h.settings.keepActivityLog).toBe("30");
    expect(h.settings.activityLogFile).toBe("");
  });

  // @tg: verifies:: [[openspec:settings#History settings#Log file in the vault]]
  it("saves Projects/Log as Projects/Log.md and logs there", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
    const t = settingsTab(h, "Folders & files");
    await h.change(t.input("Activity log file"), "Projects/Log");
    expect(h.saved.activityLogFile).toBe("Projects/Log.md");
    await h.store.toggle(h.store.lists[0].tasks[0].id);
    await flush(h);
    expect(h.vault.text("Projects/Log.md")).toContain('complete "a"');
  });
});

describe("deadline settings", () => {
  // @tg: verifies:: [[openspec:settings#Deadline warning setting#Default]]
  it("warns 2 days before a deadline in a new installation", async () => {
    const h = await setup({ files: {}, rawData: undefined, open: false });
    const t = settingsTab(h, "Planning, focus & motivation");
    expect(t.input("Warn N days before deadline").value).toBe("2");
    expect(section(t.el, "Reminders")).toEqual(["Warn N days before deadline"]);
  });

  // @tg: verifies:: [[openspec:settings#Deadline warning setting#Change the warning]]
  it("highlights a deadline in the open view after the warning is raised", async () => {
    const h = await setup({ files: { Home: "- [ ] Report 📅 2026-12-05 🗓️ 2026-12-10" }, settings: { defaultSection: "all" } });
    const mark = () => h.$(".qx-meta-deadline", h.row("Report"))!;
    expect(mark().classList).not.toContain("is-warn");
    const t = settingsTab(h, "Planning, focus & motivation");
    await h.change(t.input("Warn N days before deadline"), "5");
    expect(h.saved.deadlineWarnDays).toBe(5);
    expect(mark().classList).toContain("is-warn");
  });

  // @tg: verifies:: [[openspec:settings#Deadline warning setting#Invalid input]]
  it("resets input that is not a whole number from 0 to 30 with a notice", async () => {
    const h = await setup({ files: { Home: "" } });
    const t = settingsTab(h, "Planning, focus & motivation");
    for (const v of ["-1", "abc", "31", "1.5"]) {
      await h.change(t.input("Warn N days before deadline"), v);
      expect(t.input("Warn N days before deadline").value).toBe("2");
      expect(h.notices.at(-1)).toBe("Enter a whole number of days from 0 to 30");
      h.notices.length = 0;
    }
    expect(h.saved.deadlineWarnDays ?? 2).toBe(2);
  });

  // @tg: verifies:: [[openspec:settings#Date emoji hint for deadlines#Hint shown]]
  it("names 🗓️ and recommends ⏳ for the Tasks plugin in the Date emoji description", async () => {
    const h = await setup({ files: { Home: "" } });
    const t = settingsTab(h, "Folders & files");
    const desc = text(t.setting("Date emoji").querySelector(".setting-item-description"));
    expect(desc).toContain("🗓️");
    expect(desc).toContain("⏳ Scheduled date if you also use the Tasks plugin");
  });
});

describe("capture settings", () => {
  // @tg: verifies:: [[openspec:settings#Capture settings#Capture group]]
  it("offers the default list and Replace selection with link under Adding tasks from the outside in a new installation", async () => {
    const h = await setup({ files: {}, rawData: undefined });
    const t = settingsTab(h, "Adding & editing tasks");
    expect(section(t.el, "Adding tasks from the outside")).toEqual(["Default list for incoming tasks", "Replace selection with link"]);
    expect(t.input("Default list for incoming tasks").value).toBe("Inbox");
    expect(t.toggle("Replace selection with link").checked).toBe(false);
  });

  // @tg: verifies:: [[openspec:settings#Capture settings#Choose the list for tasks from outside]]
  // @tg: verifies:: [[openspec:settings#Capture settings#Clear the list for tasks from outside]]
  it("saves the list for tasks from outside, and Inbox when it is cleared", async () => {
    const h = await setup({ open: false, files: { Work: "" } });
    const input = settingsTab(h, "Adding & editing tasks").input("Default list for incoming tasks");
    await h.advance(30);
    await h.change(input, "work");
    expect([input.value, h.saved.incomingTaskList]).toEqual(["Work", "Work"]);
    await h.change(input, "Nowhere");
    expect([input.value, h.saved.incomingTaskList]).toEqual(["Work", "Work"]);
    await h.change(input, "");
    expect([input.value, h.saved.incomingTaskList]).toEqual(["Inbox", "Inbox"]);
    expect(h.file("Inbox")).toBeUndefined();
  });

  // @tg: verifies:: [[openspec:task-lists#Default list for incoming tasks#List renamed]]
  it("keeps the list for tasks from outside when it is renamed", async () => {
    const h = await setup({ files: { Inbox: "", Work: "" } });
    await h.store.renameList("Work", "Job");
    expect(h.saved.incomingTaskList).toBe("Inbox");
    await h.store.renameList("Inbox", "Unsorted");
    expect(h.saved.incomingTaskList).toBe("Unsorted");
  });

  // @tg: verifies:: [[openspec:settings#Capture settings#Dialog toggle changes the setting]]
  it("turns Replace selection with link on when the dialog's checkbox was checked", async () => {
    const h = await setup({ open: false, files: { Work: "" } });
    await h.openNote("Meeting notes.md", "Send the slides\n", { select: "Send the slides" });
    await h.runCommand("Add to Quiet Tasks");
    const m = h.modal.contentEl;
    await h.change(m.querySelector(".qx-field-list") as HTMLInputElement, "Work");
    await h.click(m.querySelector<HTMLInputElement>(".qx-add-replace-inp")!);
    await h.click(h.button("Create task", m));
    expect(h.plugin.settings.replaceSelectionWithLink).toBe(true);
    expect(settingsTab(h, "Adding & editing tasks").toggle("Replace selection with link").checked).toBe(true);
  });
});

describe("one-time questions page", () => {
  const value = (t: ReturnType<typeof settingsTab>) => text(t.setting("One-time questions").querySelector(".qx-settings-page-value"));
  const ANSWERED = { dialogs: { addingFromLinks: "add" as const } };
  const FROM_LINKS = "Adding from links";
  const QUESTION = "Add tasks from links without asking?";
  const BUY_MILK = "obsidian://quiet-tasks?add=Buy%20milk&list=Inbox";

  // @tg: verifies:: [[openspec:settings#One-time questions page#Dialogs entry]]
  it("lists One-time questions right before Usage hints, with None yet", async () => {
    const h = await setup({ files: {}, rawData: undefined });
    const t = settingsTab(h);
    const general = section(t.el, "General");
    expect(general.slice(-2)).toEqual(["One-time questions", "Usage hints"]);
    expect(value(t)).toBe("None yet");
  });

  // @tg: verifies:: [[openspec:settings#One-time questions page#Answered dialog listed]]
  it("lists an answered dialog with its answer, the other choices and who can open links", async () => {
    const h = await setup({ files: {}, settings: ANSWERED });
    expect(value(settingsTab(h))).toBe("1 answered");
    const t = settingsTab(h, "One-time questions");
    expect([...t.select(FROM_LINKS).options].map((o) => o.text)).toEqual(["Decide next time", "Always ask", "Add without asking"]);
    expect(t.select(FROM_LINKS).selectedOptions[0].text).toBe("Add without asking");
    expect(text(t.setting(FROM_LINKS).querySelector(".setting-item-description"))).toContain("Any app or web page can open such links.");
  });

  // @tg: verifies:: [[openspec:settings#One-time questions page#Changing an answer]]
  it("follows an answer changed in the settings, also after a restart", async () => {
    const h = await setup({ open: false, files: { Inbox: "" }, settings: ANSWERED });
    await h.change(settingsTab(h, "One-time questions").select(FROM_LINKS), "ask");
    expect(h.saved.dialogs).toEqual({ addingFromLinks: "ask" });
    await h.restart();
    await h.openLink(BUY_MILK);
    expect(h.modal.titleEl.textContent).toBe("New task");
    h.modal.close();
    await h.change(settingsTab(h, "One-time questions").select(FROM_LINKS), "add");
    await h.openLink(BUY_MILK);
    expect(h.modals).toHaveLength(0);
    expect(h.lines("Inbox")).toEqual(["- [ ] Buy milk"]);
  });

  // @tg: verifies:: [[openspec:settings#One-time questions page#Taking an answer back]]
  it("shows the question again and adds nothing after choosing Decide next time", async () => {
    const h = await setup({ open: false, files: { Inbox: "" }, settings: ANSWERED });
    await h.change(settingsTab(h, "One-time questions").select(FROM_LINKS), "unanswered");
    expect(h.saved.dialogs).toEqual({});
    expect(value(settingsTab(h))).toBe("None yet");
    await h.openLink(BUY_MILK);
    expect(h.modal.titleEl.textContent).toBe(QUESTION);
    expect(h.lines("Inbox")).toEqual([]);
  });

  // @tg: verifies:: [[openspec:settings#One-time questions page#Reset all]]
  it("shows every dialog as unanswered after Reset all, and the question at the next link", async () => {
    const h = await setup({ open: false, files: { Inbox: "" }, settings: ANSWERED });
    await h.click(settingsTab(h, "One-time questions").button("Ask everything again"));
    await h.click(h.button("Reset all", h.modal.contentEl));
    await h.advance(30);
    expect(settingsTab(h, "One-time questions").select(FROM_LINKS).selectedOptions[0].text).toBe("Decide next time");
    await h.openLink(BUY_MILK);
    expect(h.modal.titleEl.textContent).toBe(QUESTION);
    expect(h.lines("Inbox")).toEqual([]);
  });

  // The setting "Add tasks from links without asking" of earlier versions, saved next to the answer. `undefined`: not saved
  const MIGRATION = [
    ["add", true, "add"],
    ["add", false, "ask"],
    ["add", undefined, "add"],
    ["ask", true, "add"],
    ["ask", false, "ask"],
    ["ask", undefined, "ask"],
    [undefined, true, undefined],
    [undefined, false, undefined],
    ["whatever", true, undefined],
  ] as const;
  const saved = (answer: string | undefined, old: boolean | undefined) => ({
    dialogs: answer === undefined ? {} : { addingFromLinks: answer },
    ...(old === undefined ? {} : { addFromLinksWithoutAsking: old }),
  });
  /** What a link that adds a task does: "add" adds it silently, "ask" opens "New task", undefined shows the question */
  const effect = async (h: Harness) => {
    await h.openLink(BUY_MILK);
    if (!h.modals.length) return h.lines("Inbox").length === 1 ? "add" : "nothing";
    expect(h.lines("Inbox")).toEqual([]);
    return h.modal.titleEl.textContent === "New task" ? "ask" : h.modal.titleEl.textContent === QUESTION ? undefined : "other";
  };

  // @tg: verifies:: [[openspec:settings#One-time questions page#Setting of an earlier version]]
  it.each(MIGRATION)("reads the answer %s with the old setting %s as %s", async (answer, old, effective) => {
    const h = await setup({ open: false, files: { Inbox: "" }, settings: saved(answer, old) as never });
    expect(h.settings.dialogs.addingFromLinks).toBe(effective);
    expect(await effect(h)).toBe(effective);
  });

  // @tg: verifies:: [[openspec:settings#One-time questions page#Synced from an earlier version]]
  it.each(MIGRATION)("reads a synced answer %s with the old setting %s as %s", async (answer, old, effective) => {
    const h = await setup({ open: false, files: { Inbox: "" }, settings: { dialogs: { addingFromLinks: effective === "add" ? "ask" : "add" } } });
    h.data.value = { ...(h.data.value as object), ...saved(answer, old) };
    await h.plugin.onExternalSettingsChange();
    await settle();
    expect(h.settings.dialogs.addingFromLinks).toBe(effective);
    expect(await effect(h)).toBe(effective);
  });

  it("keeps a later choice after a restart: the old setting is no longer saved", async () => {
    const h = await setup({ open: false, files: { Inbox: "" }, settings: saved("add", true) as never });
    await h.change(settingsTab(h, "One-time questions").select(FROM_LINKS), "ask");
    expect(h.saved).not.toHaveProperty("addFromLinksWithoutAsking");
    await h.restart();
    expect(h.settings.dialogs.addingFromLinks).toBe("ask");
    expect(await effect(h)).toBe("ask");
  });
});

describe("template folder", () => {
  /** The names of the task templates, as "Open template…" lists them */
  async function templateNames(h: Harness): Promise<string[]> {
    await h.runCommand("Open template…");
    if (!h.modals.length) return [];
    const names = (h.modal as unknown as { shownTexts: string[] }).shownTexts;
    h.modal.close();
    return names;
  }

  // @tg: verifies:: [[openspec:settings#Template folder setting#Move the template folder]]
  it("reads the templates from the subfolders of a new template folder without creating it", async () => {
    const h = await setup({ files: { Home: "", "Projects/Templates/Tasks/Old.md": "- [ ] old\n", "Meta/Templates/Tasks/Tasks/New.md": "- [ ] new\n" } });
    const t = settingsTab(h, "Folders & files");
    expect(t.input("Template folder")).toBeDefined();
    await h.change(t.input("Template folder"), "Meta/Templates/Tasks");
    expect(h.saved.templateFolder).toBe("Meta/Templates/Tasks");
    expect(await templateNames(h)).toEqual(["New"]);
    expect(h.vault.has("Meta/Templates/Tasks/Lists")).toBe(false);
  });

  // @tg: verifies:: [[openspec:settings#Template folder setting#Empty template folder means the default]]
  it("reads the templates from Projects/Templates after clearing the template folder", async () => {
    const h = await setup({ files: { Home: "", "Projects/Templates/Tasks/Trip.md": "- [ ] trip\n" }, settings: { templateFolder: "Other" } });
    expect(await templateNames(h)).toEqual([]);
    const t = settingsTab(h, "Folders & files");
    await h.change(t.input("Template folder"), "");
    expect(h.saved.templateFolder).toBe("Projects/Templates");
    expect(await templateNames(h)).toEqual(["Trip"]);
  });

  // @tg: verifies:: [[openspec:settings#Template folder setting#Same folder as the tasks is rejected]]
  it("rejects the task folder as the template folder", async () => {
    const h = await setup({ files: { Home: "" } });
    const t = settingsTab(h, "Folders & files");
    await h.change(t.input("Template folder"), TASKS);
    expect(h.notices.at(-1)).toBe("The template folder must differ from the task, memo and goal folders");
    expect(h.saved.templateFolder).toBe("Projects/Templates");
    expect(t.input("Template folder").value).toBe("Projects/Templates");
  });

  // @tg: verifies:: [[openspec:settings#Template folder setting#Template folders created on first save]]
  it("creates the template folder and its subfolder when the first template is saved", async () => {
    const h = await setup({ files: { Home: "- [ ] Trip" }, settings: { defaultSection: "all" } });
    expect(h.vault.has("Projects/Templates")).toBe(false);
    await h.contextmenu(h.$(".qx-task-line", h.row("Trip"))!);
    await h.chooseMenu("Save as template…");
    await h.click(h.button("OK", h.modal.contentEl));
    expect(h.vault.has("Projects/Templates/Tasks")).toBe(true);
    expect(h.file("Projects/Templates/Tasks/Trip.md")).toBe("# Trip\n\n- [ ] Trip\n");
  });

  // @tg: verifies:: [[openspec:settings#Initial template folder#New English vault gets the template folder]]
  it("saves the English template folder in a new English vault", async () => {
    const h = await setup({ files: {}, rawData: undefined, open: false });
    expect(h.saved.templateFolder).toBe("Projects/Templates");
    expect(h.saved.templateTaskFolderName).toBe("Tasks");
    expect(h.saved.templateListFolderName).toBe("Lists");
  });

  // @tg: verifies:: [[openspec:settings#Initial template folder#Existing Chinese vault gets the template folder]]
  it("saves the template folder next to the Chinese folders of an existing vault", async () => {
    const h = await setup({ files: {}, folders: ["时序/事项"], rawData: { folder: "时序/事项" }, open: false });
    expect(h.saved.templateFolder).toBe("时序/模板");
    expect(h.saved.templateTaskFolderName).toBe("事项");
    expect(h.saved.templateListFolderName).toBe("清单");
  });

  // @tg: verifies:: [[openspec:settings#Initial template folder#Subfolder names survive a language change]]
  it("keeps reading the saved subfolder after switching to Chinese", async () => {
    await withChinese({ files: { "Projects/Templates/Tasks/Trip.md": "- [ ] trip\n" }, settings: { templateFolder: "Projects/Templates", templateTaskFolderName: "Tasks", templateListFolderName: "Lists" } }, async (h) => {
      expect(h.saved.templateTaskFolderName).toBe("Tasks");
      expect(h.plugin.store.templateFiles("task").map((f) => f.name)).toEqual(["Trip"]);
    });
  });

  // @tg: verifies:: [[openspec:settings#Folder settings#Folders on their page]]
  it("offers Template folder after Goal folder", async () => {
    const h = await setup({ files: { Home: "" } });
    const names = section(settingsTab(h, "Folders & files").el, "Folders");
    expect(names[names.indexOf("Goal folder") + 1]).toBe("Template folder");
  });
});
