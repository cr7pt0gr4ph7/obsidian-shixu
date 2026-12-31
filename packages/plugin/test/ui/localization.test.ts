// @vitest-environment jsdom
// UI tests for openspec/specs/localization/spec.md
import { FIELDS } from "../emojiFields";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Harness } from "./harness";
import { MEMOS, TASKS, setup, text } from "./harness";

/** Load a fresh copy of the i18n module with Obsidian's language set as in localStorage */
async function loadI18nWith(language: string | null) {
  if (language === null) localStorage.removeItem("language");
  else localStorage.setItem("language", language);
  vi.resetModules();
  return import("@quiet-tasks/i18n");
}

/**
 * Load fresh copies of all modules, as Obsidian does when it starts with the given language, and return that copy
 * of the harness. Values computed when a module loads (like DEFAULT_SETTINGS) then follow that language.
 */
async function startObsidianWith(language: string | null): Promise<typeof import("./harness")> {
  if (language === null) localStorage.removeItem("language");
  else localStorage.setItem("language", language);
  vi.resetModules();
  return import("./harness");
}

/** Create a task in the new task dialog, optionally choosing a priority pill */
async function addTask(h: Harness, title: string, create: string, priority?: string) {
  await h.click(h.$(".qx-header-add")!);
  await h.advance(30);
  const m = h.modal.contentEl;
  await h.type(m.querySelector(".qx-add-title-inp") as HTMLInputElement, title);
  if (priority) await h.click(h.byText(".qx-pri-pill", priority, m));
  await h.click(h.button(create, m));
}

/** Open the plugin's settings tab (attached to the document) and find its "Language" dropdown */
function languageSetting(h: Harness) {
  const tab = h.app.__settingTabs[0];
  document.body.appendChild(tab.containerEl);
  tab.display();
  const el = tab.containerEl;
  const select = () => {
    const item = [...el.querySelectorAll<HTMLElement>(".setting-item")].find((x) => ["Language", "语言"].includes(text(x.querySelector(".setting-item-name"))));
    return item!.querySelector("select") as HTMLSelectElement;
  };
  return {
    select,
    options: () => [...select().options].map((o) => o.text),
    firstHeading: () => text(el.querySelector(".setting-item-heading .setting-item-name")),
  };
}

/** Dotted translation keys of a locale (plural suffixes removed) */
function translationKeys(o: unknown, p = ""): string[] {
  return typeof o === "object" && o !== null && !Array.isArray(o)
    ? Object.entries(o).flatMap(([k, v]) => translationKeys(v, p ? `${p}.${k}` : k))
    : [p.replace(/_(one|other|zero|two|few|many)$/, "")];
}

describe("localization", () => {
  describe("interface language", () => {
    afterEach(() => localStorage.removeItem("language"));

    // @tg: verifies:: [[openspec:localization#Interface language#German Obsidian]]
    it("uses English for a German Obsidian", async () => {
      const i18n = await loadI18nWith("de");
      expect(i18n.lang()).toBe("en");
      expect(i18n.tr("common.myDay")).toBe("My day");
    });

    // @tg: verifies:: [[openspec:localization#Interface language#Chinese Obsidian]]
    it.each(["zh", "zh-CN", "zh-TW"])("uses Chinese for a Chinese Obsidian (%s)", async (locale) => {
      const i18n = await loadI18nWith(locale);
      expect(i18n.lang()).toBe("zh");
      expect(i18n.tr("common.myDay")).toBe("我的一天");
    });

    // @tg: verifies:: [[openspec:localization#Interface language#English Obsidian]]
    it("uses English for an English Obsidian", async () => {
      const i18n = await loadI18nWith("en");
      expect(i18n.lang()).toBe("en");
      expect(i18n.tr("common.myDay")).toBe("My day");
    });

    // @tg: verifies:: [[openspec:localization#Interface language#Traditional Chinese Obsidian]]
    it("shows the interface in Chinese for a Traditional Chinese Obsidian", async () => {
      const harness = await startObsidianWith("zh-TW");
      const i18n = await import("@quiet-tasks/i18n");
      expect(i18n.lang()).toBe("zh");
      // The harness sets the language it is given (English by default), so pass the detected one
      const h = await harness.setup({ files: { Home: "" }, lang: i18n.lang() });
      expect(harness.text(h.$(".qx-title"))).toBe("我的一天");
      expect(h.railLabels()).toContain("我的一天");
      await h.closeView();
    });

    // @tg: verifies:: [[openspec:localization#Interface language#Language change needs a restart]]
    it("stays English after switching Obsidian to Chinese until Obsidian is restarted", async () => {
      const harness = await startObsidianWith("en");
      const i18n = await import("@quiet-tasks/i18n");
      const h = await harness.setup({ files: { Home: "" }, lang: i18n.lang() });
      expect(harness.text(h.$(".qx-title"))).toBe("My day");

      // Switching Obsidian's language changes neither the open view, a reopened view nor a reloaded plugin
      localStorage.setItem("language", "zh");
      await h.closeView();
      await h.openView();
      expect(harness.text(h.$(".qx-title"))).toBe("My day");
      await h.restart();
      expect(i18n.lang()).toBe("en");
      expect(harness.text(h.$(".qx-title"))).toBe("My day");
      await h.closeView();

      // Restarting Obsidian loads the modules again
      const restarted = await startObsidianWith("zh");
      const i18n2 = await import("@quiet-tasks/i18n");
      const h2 = await restarted.setup({ files: { Home: "" }, lang: i18n2.lang() });
      expect(restarted.text(h2.$(".qx-title"))).toBe("我的一天");
      await h2.closeView();
    });

    // @tg: verifies:: [[openspec:localization#Interface language]]
    it("uses English when unset and keeps the language until reloaded", async () => {
      const en = await loadI18nWith(null);
      expect(en.lang()).toBe("en");
      localStorage.setItem("language", "zh");
      expect(en.lang()).toBe("en");
      expect((await loadI18nWith("zh")).lang()).toBe("zh");
    });
  });

  describe("language setting", () => {
    // @tg: verifies:: [[openspec:localization#Language setting#Language options]]
    it("offers Same as Obsidian with its language, English and 中文, Same as Obsidian by default", async () => {
      const h = await setup({ rawData: undefined });
      const t = languageSetting(h);
      expect(t.options()).toEqual(["Same as Obsidian (English)", "English", "中文"]);
      expect(t.select().value).toBe("obsidian");
    });

    // @tg: verifies:: [[openspec:localization#Language setting#Choose Chinese]]
    it("shows the open view, the settings tab and the commands in Chinese right after choosing 中文", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09" } });
      expect(text(h.$(".qx-title"))).toBe("My day");
      const t = languageSetting(h);
      await h.change(t.select(), "zh");
      expect(h.saved.language).toBe("zh");
      expect(text(h.$(".qx-title"))).toBe("我的一天");
      expect(h.railLabels()).toContain("我的一周");
      expect(h.root.textContent).toContain("12月6日 周日");
      expect(t.firstHeading()).toBe("基础设置");
      expect(t.options()).toEqual(["跟随 Obsidian（English）", "English", "中文"]);
      expect(h.command("open").name).toBe("打开任务面板");
      expect(h.app.__commands.filter((c) => c.id === "open")).toHaveLength(1);
      // Still a working view: a new task can be added in Chinese
      await addTask(h, "b", "创建事项");
      expect(h.vault.text(`${TASKS}/Home.md`)).toMatch(/^- \[ \] b/m);
    });

    // @tg: verifies:: [[openspec:localization#Language setting#Pane titles]]
    it("changes the title in the pane's header with the language", async () => {
      const h = await setup({ files: { Home: "" } });
      const t = languageSetting(h);
      await h.change(t.select(), "zh");
      expect((h.view as unknown as { titleEl: HTMLElement }).titleEl.textContent).toBe("Quiet Tasks");
    });

    // @tg: verifies:: [[openspec:localization#Language setting#Chosen language after a restart]]
    it("starts in the chosen language", async () => {
      const h = await setup({ files: { Home: "" }, settings: { language: "zh" } });
      expect(text(h.$(".qx-title"))).toBe("我的一天");
      expect(h.command("open").name).toBe("打开任务面板");
      await h.restart();
      expect(text(h.$(".qx-title"))).toBe("我的一天");
    });

    // @tg: verifies:: [[openspec:localization#Language setting#Choose English in a Chinese Obsidian]]
    it("shows the interface in English after choosing English in a Chinese Obsidian", async () => {
      const h = await setup({ files: { Home: "" }, lang: "zh" });
      expect(text(h.$(".qx-title"))).toBe("我的一天");
      const t = languageSetting(h);
      expect(t.options()[0]).toBe("跟随 Obsidian（中文）");
      await h.change(t.select(), "en");
      expect(text(h.$(".qx-title"))).toBe("My day");
      expect(t.firstHeading()).toBe("General");
    });

    // @tg: verifies:: [[openspec:localization#Language setting#Back to Obsidian's language]]
    it("goes back to Obsidian's language with Same as Obsidian", async () => {
      const h = await setup({ files: { Home: "" }, settings: { language: "zh" } });
      const t = languageSetting(h);
      expect(t.options()[0]).toBe("跟随 Obsidian（English）");
      await h.change(t.select(), "obsidian");
      expect(h.saved.language).toBe("obsidian");
      expect(text(h.$(".qx-title"))).toBe("My day");
      expect(h.command("open").name).toBe("Open task panel");
    });

    // @tg: verifies:: [[openspec:localization#Language setting#Saved settings unchanged]]
    it("keeps the folders, field names and quick-add languages when the language changes", async () => {
      const h = await setup({ files: { Home: "" } });
      const before = JSON.parse(JSON.stringify(h.saved));
      await h.change(languageSetting(h).select(), "zh");
      expect(h.saved).toMatchObject({ folder: before.folder, memoFolder: before.memoFolder, fieldNames: before.fieldNames, quickAddLanguages: before.quickAddLanguages });
      await addTask(h, "a", "创建事项", "重要");
      expect(h.vault.text(`${TASKS}/Home.md`)).toMatch(/^- \[ \] a .*\[important::yes\]$/m);
    });

    it("ignores a saved language that is not supported", async () => {
      const h = await setup({ files: { Home: "" }, settings: { language: "fr" as never } });
      expect(text(h.$(".qx-title"))).toBe("My day");
      expect(languageSetting(h).select().value).toBe("obsidian");
    });
  });

  describe("complete translations", () => {
    // @tg: verifies:: [[openspec:localization#Complete translations#English plural]]
    it("shows 1 task and 2 tasks in English", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c" }, settings: { defaultSection: "matrix" } });
      await h.change(h.$(".qx-quad-date-input") as HTMLInputElement, "2026-12-05");
      expect(text(h.$(".qx-quad-match-cnt"))).toBe("2 tasks");
      await h.click(h.byText(".qx-filter-pill", "No date"));
      expect(text(h.$(".qx-quad-match-cnt"))).toBe("1 task");
    });

    // @tg: verifies:: [[openspec:localization#Complete translations#Chinese count]]
    it("shows 共 1 项 and 共 2 项 in Chinese", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c" }, settings: { defaultSection: "matrix" }, lang: "zh" });
      await h.change(h.$(".qx-quad-date-input") as HTMLInputElement, "2026-12-05");
      expect(text(h.$(".qx-quad-match-cnt"))).toBe("共 2 项");
      await h.click(h.byText(".qx-filter-pill", "无日期"));
      expect(text(h.$(".qx-quad-match-cnt"))).toBe("共 1 项");
    });

    // @tg: verifies:: [[openspec:localization#Complete translations]]
    it("has every English text in Chinese and the other way round, with interpolated values as plain text", async () => {
      const { resources } = await import("@quiet-tasks/i18n");
      const en = new Set(translationKeys(resources.en.translation));
      const zh = new Set(translationKeys(resources.zh.translation));
      expect([...en].filter((k) => !zh.has(k))).toEqual([]);
      expect([...zh].filter((k) => !en.has(k))).toEqual([]);

      const h = await setup({ files: { "<b>x</b>": "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.contextmenu(h.$(".qx-list-sec-head")!);
      await h.chooseMenu("Delete list");
      expect(h.modal.contentEl.textContent).toContain('Delete the list "<b>x</b>" and its 1 task?');
      expect(h.modal.contentEl.querySelector("b")).toBeNull();
    });

    // @tg: verifies:: [[openspec:localization#Complete translations#Interpolated values as plain text]]
    it("shows a list name with angle brackets as text in the Added to notice", async () => {
      const h = await setup({ files: { "<b>Home</b>": "" }, settings: { defaultSection: "all" } });
      await addTask(h, "a", "Create task");
      expect(h.lines("<b>Home</b>")).toEqual(["- [ ] a"]);
      expect(h.notices.at(-1)).toBe('Added to "<b>Home</b>"');
    });

    // @tg: verifies:: [[openspec:localization#Complete translations#Both languages complete]]
    it.each(["en", "zh"] as const)("shows no translation key on any board or in the task detail (%s)", async (lang) => {
      const { resources } = await import("@quiet-tasks/i18n");
      const keys = translationKeys(resources.en.translation);
      const files = {
        Home: "- [ ] a 📅 2026-12-05 [important::yes] #tag\n- [ ] b 🔁 every day 📅 2026-12-06\n- [x] c ✅ 2026-12-04\n- [ ] d",
        [`${MEMOS}/m.md`]: "memo",
      };
      for (const section of ["day", "plan", "month", "list", "quadrant", "memo", "stats", "recurring", "unscheduled"]) {
        const h = await setup({ files, settings: { defaultSection: section }, lang });
        const row = h.queryRow("a");
        if (row) await h.click(row.querySelector(".qx-title-text")!);
        const shown = h.root.textContent ?? "";
        expect(keys.filter((k) => shown.includes(k)), `section ${section}`).toEqual([]);
      }
    });
  });

  describe("language-dependent defaults", () => {
    // @tg: verifies:: [[openspec:localization#Language-dependent defaults#Chinese month title]]
    it("titles My month for December 2026 2026年12月 in Chinese", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "month" }, lang: "zh" });
      expect(text(h.$(".qx-title"))).toBe("2026年12月");
    });

    // @tg: verifies:: [[openspec:localization#Language-dependent defaults#English month title]]
    it("titles My month for December 2026 Dec 2026 in English", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "month" } });
      expect(text(h.$(".qx-title"))).toBe("Dec 2026");
    });

    // @tg: verifies:: [[openspec:localization#Language-dependent defaults#English defaults]]
    it("uses Projects/Tasks, Projects/Memos, [important::yes] and Inbox in a new English vault", async () => {
      const harness = await startObsidianWith(null);
      const h = await harness.setup({ rawData: undefined });
      expect(h.saved).toMatchObject({ folder: "Projects/Tasks", memoFolder: "Projects/Memos" });
      expect(h.store.lists.map((l) => l.name)).toEqual(["Inbox"]);
      await h.store.applyFieldFormat({ emoji: FIELDS });
      await addTask(h, "a", "Create task", "Important");
      expect(h.vault.text("Projects/Tasks/Inbox.md")).toMatch(/^- \[ \] a .*\[important::yes\]$/m);
      await h.closeView();
    });

    // @tg: verifies:: [[openspec:localization#Language-dependent defaults#Chinese defaults]]
    it("uses 项目/事项, 项目/备忘录, [重要::是] and 收件箱 in a new Chinese vault", async () => {
      const harness = await startObsidianWith("zh-CN");
      const h = await harness.setup({ rawData: undefined, lang: "zh" });
      expect(h.saved).toMatchObject({ folder: "项目/事项", memoFolder: "项目/备忘录" });
      expect(h.store.lists.map((l) => l.name)).toEqual(["收件箱"]);
      await h.store.applyFieldFormat({ emoji: FIELDS });
      await addTask(h, "a", "创建事项", "重要");
      expect(h.vault.text("项目/事项/收件箱.md")).toMatch(/^- \[ \] a .*\[重要::是\]$/m);
      await h.closeView();
    });

    // @tg: verifies:: [[openspec:localization#Language-dependent defaults#Dates and weekdays]]
    it.each([
      ["en", "Dec 9 Wed"],
      ["zh", "12月9日 周三"],
    ] as const)("shows December 9, 2026 in My day (%s) as %s", async (lang, title) => {
      // Weekday names are computed when the modules load, so start Obsidian in that language
      const harness = await startObsidianWith(lang);
      const h = await harness.setup({ files: { Home: "" }, settings: { daySpan: 7 }, lang });
      expect(h.$$(".qx-day-card-title").map(harness.text)[4]).toBe(title);
      await h.closeView();
    });

    // @tg: verifies:: [[openspec:localization#Language-dependent defaults]]
    it("formats dates in the interface language and names the placeholder inbox", async () => {
      const en = await setup({ files: { Home: "" }, settings: { daySpan: 7 } });
      expect(en.$$(".qx-day-card-title").map(text)[4]).toBe("Dec 9 Wed");
      const zh = await setup({ files: {}, settings: { daySpan: 7 }, lang: "zh" });
      expect(zh.$$(".qx-day-card-title").map(text)[4]).toMatch(/^12月9日/);
      expect(zh.store.lists.map((l) => l.name)).toEqual(["收件箱"]);
      const en2 = await setup({ files: {} });
      expect(en2.store.lists.map((l) => l.name)).toEqual(["Inbox"]);
      expect(en2.saved.folder).toBe("Projects/Tasks");
    });
  });

  describe("text measures", () => {
    // @tg: verifies:: [[openspec:localization#Language-aware text measures#English word count]]
    it("counts Buy milk today as 3 words in English", async () => {
      const h = await setup({ files: { Home: "", [`${MEMOS}/m.md`]: "Buy milk today" }, settings: { defaultSection: "memos" } });
      expect(text(h.$(".qx-memo-status"))).toBe("3 words · Synced");
    });

    // @tg: verifies:: [[openspec:localization#Language-aware text measures#Chinese character count]]
    it("counts 买 牛奶 今天 as 5 characters in Chinese", async () => {
      const h = await setup({ files: { Home: "", [`${MEMOS}/m.md`]: "买 牛奶 今天" }, settings: { defaultSection: "memos" }, lang: "zh" });
      expect(text(h.$(".qx-memo-status"))).toBe("5 字 · 已同步");
    });

    // @tg: verifies:: [[openspec:localization#Language-aware text measures]]
    it("ignores line breaks when counting Chinese characters", async () => {
      const h = await setup({ files: { Home: "", [`${MEMOS}/m.md`]: "买 牛奶\n今天" }, settings: { defaultSection: "memos" }, lang: "zh" });
      expect(text(h.$(".qx-memo-status"))).toBe("5 字 · 已同步");
    });
  });
});
