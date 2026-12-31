import { describe, expect, it } from "vitest";
import { resolveLang, setLang, setNeutralTexts, tr } from "#i18n/index";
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

// UI outside Obsidian: openspec/specs/localization/spec.md
describe("neutral texts", () => {
  /** Texts of features that only Obsidian has: calendar feeds, the secret storage and connected apps */
  const ONLY_IN_OBSIDIAN = /^(?:calendar|externalApps)\.|^settings\.calendar/;
  const naming = (o: object, pre = ""): string[] =>
    Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? naming(v, `${pre}${k}.`) : /Obsidian/.test(v) ? [`${pre}${k}`] : []));
  const text = (o: object, key: string) => key.split(".").reduce<any>((at, k) => at?.[k], o);

  // @tg: verifies:: [[openspec:localization#Texts outside Obsidian#Every text that names Obsidian]]
  it.each([["en", en], ["zh", zh]])("%s has one for every text that names Obsidian", (_, locale) => {
    const keys = naming(locale).filter((key) => !ONLY_IN_OBSIDIAN.test(key));
    expect(keys.length).toBeGreaterThan(0);
    for (const key of keys) expect(text(locale, `${key}_neutral`), key).toEqual(expect.not.stringContaining("Obsidian"));
  });

  // @tg: verifies:: [[openspec:localization#Texts outside Obsidian#Language setting]]
  it("shows them only outside Obsidian", () => {
    setLang("en");
    const label = () => tr("settings.languageObsidian", { language: "English" });
    expect(label()).toBe("Same as Obsidian (English)");
    setNeutralTexts(true);
    expect(label()).toBe("Default (English)");
    setNeutralTexts(false);
    expect(label()).toBe("Same as Obsidian (English)");
  });
});
