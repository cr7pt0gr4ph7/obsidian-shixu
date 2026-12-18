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

    // @tg: verifies:: [[openspec:localization#Interface language]]
    it("uses Chinese for any zh locale, English when unset, and keeps the language until reloaded", async () => {
      for (const l of ["zh", "zh-TW", "zh-CN"]) expect((await loadI18nWith(l)).lang()).toBe("zh");
      const en = await loadI18nWith(null);
      expect(en.lang()).toBe("en");
      localStorage.setItem("language", "zh");
      expect(en.lang()).toBe("en");
      const zh = await loadI18nWith("zh");
      expect(zh.tr("common.myDay")).toBe("我的一天");
    });
  });

  describe("complete translations", () => {
    // @tg: verifies:: [[openspec:localization#Complete translations#Plural]]
    it("shows 1 task and 2 tasks in English", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c" }, settings: { defaultSection: "quadrant" } });
      await h.change(h.$(".sx-quad-date-input") as HTMLInputElement, "2026-12-05");
      expect(text(h.$(".sx-quad-match-cnt"))).toBe("2 tasks");
      await h.click(h.byText(".sx-filter-pill", "No date"));
      expect(text(h.$(".sx-quad-match-cnt"))).toBe("1 task");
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

    // @tg: verifies:: [[openspec:localization#Language-aware text measures]]
    it("counts characters without whitespace in Chinese", async () => {
      const h = await setup({ files: { Home: "", [`${MEMOS}/m.md`]: "买 牛奶\n今天" }, settings: { defaultSection: "memo" }, lang: "zh" });
      expect(text(h.$(".sx-memo-status"))).toMatch(/^5/);
    });
  });
});
