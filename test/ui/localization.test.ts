// @vitest-environment jsdom
// UI tests for openspec/specs/localization/spec.md
import { afterEach, describe, expect, it, vi } from "vitest";
import { MEMOS, setup, text } from "./harness";

/** Load a fresh copy of the i18n module with Obsidian's language set as in localStorage */
async function loadI18nWith(language: string | null) {
  if (language === null) localStorage.removeItem("language");
  else localStorage.setItem("language", language);
  vi.resetModules();
  return import("../../src/i18n");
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

    // @tg: verifies:: [[openspec:localization#Interface language]]
    it("uses English when unset and keeps the language until reloaded", async () => {
      const en = await loadI18nWith(null);
      expect(en.lang()).toBe("en");
      localStorage.setItem("language", "zh");
      expect(en.lang()).toBe("en");
      expect((await loadI18nWith("zh")).lang()).toBe("zh");
    });
  });

  describe("complete translations", () => {
    // @tg: verifies:: [[openspec:localization#Complete translations#English plural]]
    it("shows 1 task and 2 tasks in English", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c" }, settings: { defaultSection: "quadrant" } });
      await h.change(h.$(".sx-quad-date-input") as HTMLInputElement, "2026-12-05");
      expect(text(h.$(".sx-quad-match-cnt"))).toBe("2 tasks");
      await h.click(h.byText(".sx-filter-pill", "No date"));
      expect(text(h.$(".sx-quad-match-cnt"))).toBe("1 task");
    });

    // @tg: verifies:: [[openspec:localization#Complete translations#Chinese count]]
    it("shows 共 1 项 and 共 2 项 in Chinese", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c" }, settings: { defaultSection: "quadrant" }, lang: "zh" });
      await h.change(h.$(".sx-quad-date-input") as HTMLInputElement, "2026-12-05");
      expect(text(h.$(".sx-quad-match-cnt"))).toBe("共 2 项");
      await h.click(h.byText(".sx-filter-pill", "无日期"));
      expect(text(h.$(".sx-quad-match-cnt"))).toBe("共 1 项");
    });

    // @tg: verifies:: [[openspec:localization#Complete translations]]
    it("has every English text in Chinese and the other way round, with interpolated values as plain text", async () => {
      const { resources } = await import("../../src/i18n");
      const keys = (o: unknown, p = ""): string[] =>
        typeof o === "object" && o !== null && !Array.isArray(o)
          ? Object.entries(o).flatMap(([k, v]) => keys(v, p ? `${p}.${k}` : k))
          : [p.replace(/_(one|other|zero|two|few|many)$/, "")];
      const en = new Set(keys(resources.en.translation));
      const zh = new Set(keys(resources.zh.translation));
      expect([...en].filter((k) => !zh.has(k))).toEqual([]);
      expect([...zh].filter((k) => !en.has(k))).toEqual([]);

      const h = await setup({ files: { "<b>x</b>": "- [ ] a" }, settings: { defaultSection: "list" } });
      await h.contextmenu(h.$(".sx-list-sec-head")!);
      await h.chooseMenu("Delete list");
      expect(h.modal.contentEl.textContent).toContain('Delete the list "<b>x</b>" and its 1 task?');
      expect(h.modal.contentEl.querySelector("b")).toBeNull();
    });
  });

  describe("language-dependent defaults", () => {
    // @tg: verifies:: [[openspec:localization#Language-dependent defaults#Chinese month title]]
    it("titles My month for December 2026 2026年12月 in Chinese", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "month" }, lang: "zh" });
      expect(text(h.$(".sx-title"))).toBe("2026年12月");
    });

    // @tg: verifies:: [[openspec:localization#Language-dependent defaults#English month title]]
    it("titles My month for December 2026 Dec 2026 in English", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "month" } });
      expect(text(h.$(".sx-title"))).toBe("Dec 2026");
    });

    // @tg: verifies:: [[openspec:localization#Language-dependent defaults]]
    it("formats dates in the interface language and names the placeholder inbox", async () => {
      const en = await setup({ files: { Home: "" }, settings: { daySpan: 7 } });
      expect(en.$$(".sx-day-card-title").map(text)[4]).toBe("Dec 9 Wed");
      const zh = await setup({ files: {}, settings: { daySpan: 7 }, lang: "zh" });
      expect(zh.$$(".sx-day-card-title").map(text)[4]).toMatch(/^12月9日/);
      expect(zh.store.lists.map((l) => l.name)).toEqual(["收件箱"]);
      const en2 = await setup({ files: {} });
      expect(en2.store.lists.map((l) => l.name)).toEqual(["Inbox"]);
      expect(en2.saved.folder).toBe("Shixu/Tasks");
    });
  });

  describe("text measures", () => {
    // @tg: verifies:: [[openspec:localization#Language-aware text measures#English word count]]
    it("counts Buy milk today as 3 words in English", async () => {
      const h = await setup({ files: { Home: "", [`${MEMOS}/m.md`]: "Buy milk today" }, settings: { defaultSection: "memo" } });
      expect(text(h.$(".sx-memo-status"))).toBe("3 words · Synced");
    });

    // @tg: verifies:: [[openspec:localization#Language-aware text measures#Chinese character count]]
    it("counts 买 牛奶 今天 as 5 characters in Chinese", async () => {
      const h = await setup({ files: { Home: "", [`${MEMOS}/m.md`]: "买 牛奶 今天" }, settings: { defaultSection: "memo" }, lang: "zh" });
      expect(text(h.$(".sx-memo-status"))).toBe("5 字 · 已同步");
    });

    // @tg: verifies:: [[openspec:localization#Language-aware text measures]]
    it("ignores line breaks when counting Chinese characters", async () => {
      const h = await setup({ files: { Home: "", [`${MEMOS}/m.md`]: "买 牛奶\n今天" }, settings: { defaultSection: "memo" }, lang: "zh" });
      expect(text(h.$(".sx-memo-status"))).toBe("5 字 · 已同步");
    });
  });
});
