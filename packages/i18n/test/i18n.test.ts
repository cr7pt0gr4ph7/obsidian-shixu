import { describe, expect, it } from "vitest";
import { resolveLang, setLang, tr } from "#i18n/index";
import en from "#i18n/locales/en.json";
import zh from "#i18n/locales/zh.json";

describe("resolveLang: Chinese UI only for zh*, everything else falls back to English", () => {
  it.each([
    ["zh", "zh"],
    ["zh-TW", "zh"],
    [null, "en"],
    ["en", "en"],
    ["de", "en"],
    ["ja", "en"],
    ["fr", "en"],
  ] as const)("%s → %s", (locale, lang) => {
    expect(resolveLang(locale)).toBe(lang);
  });
});

describe("i18next resources", () => {
  const flatKeys = (o: object, pre = ""): string[] =>
    Object.entries(o).flatMap(([k, v]) =>
      v && typeof v === "object" && !Array.isArray(v) ? flatKeys(v, `${pre}${k}.`) : [`${pre}${k}`.replace(/_(one|other)$/, "")]
    );

  it("Chinese and English locales have the same keys", () => {
    expect([...new Set(flatKeys(zh))].sort()).toEqual([...new Set(flatKeys(en))].sort());
  });

  it("uses only <code>, <b>, <p> and <br> as markup, only in settings descriptions, in the same keys of both locales", () => {
    const strings = (o: object, pre = ""): [string, string][] =>
      Object.entries(o).flatMap(([k, v]): [string, string][] =>
        typeof v === "string" ? [[`${pre}${k}`, v]] : v && typeof v === "object" ? strings(v, `${pre}${k}.`) : []
      );
    const marked = (o: object) => strings(o).filter(([, v]) => /[<>]/.test(v));
    for (const [key, value] of [...marked(en), ...marked(zh)]) {
      expect(key).toMatch(/^settings\./);
      expect(value.replace(/<\/?(?:code|b|p)>|<br>/g, "")).not.toMatch(/[<>]/);
    }
    expect(marked(zh).map(([k]) => k)).toEqual(marked(en).map(([k]) => k));
  });

  it("pluralizes in English", () => {
    setLang("en");
    expect(tr("view.matchedTasks", { count: 1 })).toBe("1 task");
    expect(tr("view.matchedTasks", { count: 3 })).toBe("3 tasks");
  });

  it("does not HTML-escape interpolated values", () => {
    setLang("en");
    expect(tr("common.newTaskIn", { name: "<Inbox>" })).toBe('New task in "<Inbox>"');
  });

  it("interpolates counts in Chinese", () => {
    setLang("zh");
    expect(tr("view.matchedTasks", { count: 3 })).toBe("共 3 项");
  });
});
