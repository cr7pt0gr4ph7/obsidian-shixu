// @vitest-environment jsdom
// UI tests for openspec/specs/settings/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const EN_FIELDS = { important: "important", urgent: "urgent", postponed: "postponed", order: "order", yes: "yes" };
const ZH_FIELDS = { important: "重要", urgent: "紧急", postponed: "顺延", order: "排序", yes: "是" };

/** Open the plugin's settings tab, attached to the document */
function settingsTab(h: Harness) {
  const tab = h.app.__settingTabs[0];
  document.body.appendChild(tab.containerEl);
  tab.display();
  const el = tab.containerEl;
  const setting = (name: string) => {
    const s = [...el.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === name);
    if (!s) throw new Error(`No setting "${name}"`);
    return s;
  };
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
      expect(text(h.$(".sx-title"))).toContain("My week");
    });

    // @tg: verifies:: [[openspec:settings#General settings]]
    it("offers folders, sort order (updating the open view), auto-postpone on and creation date off by default", async () => {
      const h = await setup({ files: { Home: "" }, rawData: { folder: "Shixu/Tasks", memoFolder: "Shixu/Memos" } });
      const t = settingsTab(h);
      expect(t.headings()[0]).toBe("General");
      expect(t.input("Task folder").value).toBe("Shixu/Tasks");
      expect(t.input("Memo folder").value).toBe("Shixu/Memos");
      expect([...t.select("Default sort order").options].map((o) => o.text)).toEqual(["Priority first", "Date first", "Manual"]);
      expect(t.toggle("Auto-postpone overdue tasks").checked).toBe(true);
      expect(t.toggle("Set creation date on new tasks").checked).toBe(false);

      await h.change(t.select("Default sort order"), "manual");
      expect(h.saved.sortMode).toBe("manual");
      expect(text(h.$(".sx-sort"))).toBe("Manual");
      await h.toggle(t.toggle("Set creation date on new tasks"));
      expect(h.saved.setCreatedDate).toBe(true);
    });
  });

  describe("folders", () => {
    // @tg: verifies:: [[openspec:settings#Folder settings#Move the task folder]]
    it("reads the lists from Projects/Tasks after leaving the field, without creating it", async () => {
      const h = await setup({ files: { Home: "- [ ] old" }, settings: { defaultSection: "list" } });
      const t = settingsTab(h);
      const inp = t.input("Task folder");
      inp.focus();
      for (const partial of ["P", "Pro", "Projects/", "Projects/Tasks"]) await h.type(inp, partial);
      expect(h.saved.folder).toBe("Shixu/Tasks");
      await h.blur(inp);
      expect(h.saved.folder).toBe("Projects/Tasks");
      expect(h.vault.has("Projects/Tasks")).toBe(false);
      expect(h.vault.createdFolders).toEqual([]);
      expect(h.queryRow("old")).toBeNull();
      expect(h.store.lists.map((l) => l.name)).toEqual(["Inbox"]);
    });

    // @tg: verifies:: [[openspec:settings#Folder settings]]
    it("suggests existing folders, saves a picked suggestion or Enter, and uses the default for an empty input and / for the root", async () => {
      const h = await setup({ files: { Home: "", "Areas/Work/Plan.md": "# Plan\n\n- [ ] p\n", "Root.md": "# Root\n\n- [ ] r\n" } });
      const t = settingsTab(h);
      const inp = t.input("Task folder");
      await h.type(inp, "wor");
      const items = [...document.querySelectorAll(".suggestion-container .suggestion-item")];
      expect(items.map(text)).toEqual(["Areas/Work"]);
      await h.click(items[0]);
      expect(h.saved.folder).toBe("Areas/Work");
      expect(h.store.lists.map((l) => l.name)).toEqual(["Plan"]);

      await h.change(t.input("Task folder"), "");
      expect(h.saved.folder).toBe("Shixu/Tasks");
      await h.change(t.input("Task folder"), "/");
      expect(h.saved.folder).toBe("/");
      expect(h.store.lists.map((l) => l.name)).toContain("Root");
    });
  });

  describe("Markdown fields", () => {
    // @tg: verifies:: [[openspec:settings#Markdown field settings#Reset field names]]
    it("restores the field names of the interface language after confirmation", async () => {
      const h = await setup({ files: { Home: "- [ ] a [prio::ja]" }, settings: { fieldNames: { important: "prio", urgent: "eilig", postponed: "verschoben", order: "reihe", yes: "ja" } } });
      const t = settingsTab(h);
      await h.click(t.button("Reset field names to defaults"));
      expect(h.modal.contentEl.textContent).toContain("important");
      await h.click(h.button("Reset to defaults", h.modal.contentEl));
      expect(h.saved.fieldNames).toEqual(EN_FIELDS);
      expect(t.input("Important field").value).toBe("important");
    });

    // @tg: verifies:: [[openspec:settings#Markdown field settings]]
    it("lists the English and Chinese defaults in each description", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h);
      expect(t.headings()).toContain("Markdown fields");
      expect(text(t.setting("Urgent field").querySelector(".setting-item-description"))).toContain("urgent");
      expect(text(t.setting("Urgent field").querySelector(".setting-item-description"))).toContain("紧急");
      expect(t.input("Order field").value).toBe("order");
      expect(t.input("Value for yes").value).toBe("yes");
    });
  });

  describe("validating field names", () => {
    // @tg: verifies:: [[openspec:settings#Validating field names#Duplicate field name]]
    it("rejects a duplicate name with a notice and restores the previous value", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h);
      await h.change(t.input("Urgent field"), "Important");
      expect(h.notices.at(-1)).toBe("Field names must not be empty, must differ from each other and must not contain [, ] or ::");
      expect(t.input("Urgent field").value).toBe("urgent");
      expect(h.saved.fieldNames.urgent).toBe("urgent");
    });

    // @tg: verifies:: [[openspec:settings#Validating field names]]
    it("commits a valid name when the input is left, uses the default for an empty one and rejects brackets and ::", async () => {
      const h = await setup({ files: { Home: "- [ ] a [important::yes]" }, settings: { defaultSection: "list" } });
      const t = settingsTab(h);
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
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09\n- [ ] b" }, settings: { defaultSection: "list" } });
      const t = settingsTab(h);
      const writes = h.vault.writes.length;
      await h.change(t.select("Date emoji"), "⏳");
      expect(h.vault.writes.length).toBe(writes);
      expect(text(h.row("a").querySelector(".sx-meta-due"))).toBe("Wed");
      await h.click(h.$(".sx-circle", h.row("b"))!);
      expect(h.lines("Home")).toEqual(["- [ ] a ⏳ 2026-12-09", "- [x] b ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:settings#Markdown format settings]]
    it("offers emoji shorthands, the space after date emojis and both date emojis", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h);
      expect(t.toggle("Use emoji shorthands")).not.toBeNull();
      expect(t.toggle("Space after date emojis")).not.toBeNull();
      expect([...t.select("Date emoji").options].map((o) => o.text)).toEqual(["📅 Due date", "⏳ Scheduled date"]);
    });
  });

  describe("quick add and help", () => {
    // @tg: verifies:: [[openspec:settings#Quick add settings and help#Turn off Chinese]]
    it("stops recognizing Chinese keywords after turning Chinese off", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "list" } });
      const t = settingsTab(h);
      await h.toggle(t.toggle("Chinese (中文)"));
      expect(h.saved.quickAddLanguages).toEqual(["en"]);
      await h.click(h.$(".sx-header-add")!);
      await h.type(h.modal.contentEl.querySelector(".sx-add-title-inp") as HTMLInputElement, "开会 明天");
      await h.click(h.button("Create task", h.modal.contentEl));
      expect(h.lines("Home")).toEqual(["- [ ] 开会 明天"]);
    });

    // @tg: verifies:: [[openspec:settings#Quick add settings and help]]
    it("has one toggle per language and a help section", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h);
      expect(t.toggle("Chinese (中文)").checked).toBe(true);
      expect(t.toggle("English").checked).toBe(true);
      expect(t.headings().at(-1)).toBe("Help & quick syntax");
      expect([...t.el.querySelectorAll(".sx-help-box .sx-help-title")].map(text)).toEqual([
        "1. New tasks and quick syntax",
        "2. Tag filters and full-history search",
        "3. Mouse, touch and shortcuts",
      ]);
    });
  });

  describe("view preferences", () => {
    // @tg: verifies:: [[openspec:settings#View preferences#Preferences survive a restart]]
    it("keeps Tags collapsed and 7 days in My day after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x" } });
      await h.click(h.byText(".sx-rail-group-toggle", "Tags"));
      await h.click(h.byText(".sx-seg-btn", "7 days"));
      await h.restart();
      expect(h.$(".sx-rail-tags")).toBeNull();
      expect(h.$$(".sx-day-card")).toHaveLength(7);
    });

    // @tg: verifies:: [[openspec:settings#View preferences]]
    it("saves sort mode, Hide completed per group, the All layout, list order and pins", async () => {
      const h = await setup({ files: { A: "", B: "" }, settings: { defaultSection: "list" } });
      await h.click(h.$(".sx-sort")!);
      await h.change(h.$(".sx-header .sx-toggle input") as HTMLInputElement, false);
      await h.click(h.button("Board"));
      await h.click(h.railItem("A").querySelector(".sx-rail-pin")!);
      expect(h.saved.sortMode).toBe("time");
      expect(h.saved.hideDoneByView.tasks).toBe(false);
      expect(h.saved.boardLayout).toBe("kanban");
      expect(h.saved.pinnedLists).toEqual(["A"]);
    });
  });

  describe("initial values", () => {
    // @tg: verifies:: [[openspec:settings#Initial values of unsaved settings#New English vault]]
    it("saves Shixu folders, English field names and both languages in a new English vault", async () => {
      const h = await setup({ files: {}, rawData: null });
      expect(h.saved.folder).toBe("Shixu/Tasks");
      expect(h.saved.memoFolder).toBe("Shixu/Memos");
      expect(h.saved.fieldNames).toEqual(EN_FIELDS);
      expect(h.saved.quickAddLanguages).toEqual(["zh", "en"]);
    });

    // @tg: verifies:: [[openspec:settings#Initial values of unsaved settings]]
    it("keeps saved values when Obsidian's language changes", async () => {
      const h = await setup({ files: {}, rawData: null });
      const saved = h.saved;
      expect(saved.fieldNames).toEqual(EN_FIELDS);
      const zh = await setup({ files: {}, rawData: saved, lang: "zh" });
      expect(zh.saved.folder).toBe("Shixu/Tasks");
      expect(zh.saved.memoFolder).toBe("Shixu/Memos");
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
      const h = await setup({ files: {}, rawData: { folder: "Projects/Tasks" } });
      expect(h.saved.folder).toBe("Projects/Tasks");
      expect(h.saved.memoFolder).toBe("Shixu/Memos");
    });

    // @tg: verifies:: [[openspec:settings#Initial folders]]
    // The defaults of a Chinese interface cannot be tested here: they are fixed when the settings module loads.
    it("uses 时序/备忘录 when it exists", async () => {
      const h = await setup({ files: {}, folders: ["时序/备忘录"], rawData: null });
      expect(h.saved.memoFolder).toBe("时序/备忘录");
      expect(h.saved.folder).toBe("Shixu/Tasks");
    });
  });

  describe("initial field names", () => {
    // @tg: verifies:: [[openspec:settings#Initial field names#Settings saved before field names existed]]
    it("saves the Chinese field names when other settings exist", async () => {
      const h = await setup({ files: {}, rawData: { folder: "Shixu/Tasks", sortMode: "time" } });
      expect(h.saved.fieldNames).toEqual(ZH_FIELDS);
    });

    // @tg: verifies:: [[openspec:settings#Initial field names]]
    it("treats invalid saved names as unsaved and fills them from the built-in set", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { important: "a::b", urgent: "urgent", postponed: "postponed", order: "order", yes: "yes" } } });
      expect(h.saved.fieldNames).toEqual(EN_FIELDS);
    });
  });

  describe("completing partly saved field names", () => {
    // @tg: verifies:: [[openspec:settings#Completing partly saved field names#Settings saved before the order field]]
    it("adds 排序 and keeps the other names", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { important: "重要", urgent: "紧急", postponed: "顺延", yes: "是" } } });
      expect(h.saved.fieldNames).toEqual(ZH_FIELDS);
    });

    // @tg: verifies:: [[openspec:settings#Completing partly saved field names]]
    it("uses the interface language for a custom yes word and the other set for a clashing name", async () => {
      const h = await setup({ files: {}, rawData: { fieldNames: { important: "wichtig", yes: "ja" } } });
      expect(h.saved.fieldNames).toEqual({ important: "wichtig", urgent: "urgent", postponed: "postponed", order: "order", yes: "ja" });
      const c = await setup({ files: {}, rawData: { fieldNames: { important: "order", yes: "yes" } } });
      expect(c.saved.fieldNames).toEqual({ important: "order", urgent: "urgent", postponed: "postponed", order: "排序", yes: "yes" });
    });
  });

  describe("quick-add languages", () => {
    // @tg: verifies:: [[openspec:settings#Initial and saved quick-add languages#All languages turned off]]
    it("keeps both languages off after a restart", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = settingsTab(h);
      await h.toggle(t.toggle("Chinese (中文)"));
      await h.toggle(t.toggle("English"));
      expect(h.saved.quickAddLanguages).toEqual([]);
      await h.restart();
      expect(h.saved.quickAddLanguages).toEqual([]);
      expect(settingsTab(h).toggle("Chinese (中文)").checked).toBe(false);
    });

    // @tg: verifies:: [[openspec:settings#Initial and saved quick-add languages]]
    it("drops unsupported saved languages", async () => {
      const h = await setup({ files: {}, rawData: { quickAddLanguages: ["de", "en", "fr"] } });
      expect(h.saved.quickAddLanguages).toEqual(["en"]);
    });
  });
});
