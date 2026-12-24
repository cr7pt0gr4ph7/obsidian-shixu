import { afterEach, describe, expect, it } from "vitest";
import { resolveLang, setLang, tr } from "#chrome-extension/i18n";
import en from "#chrome-extension/locales/en.json";
import zh from "#chrome-extension/locales/zh.json";

afterEach(() => setLang("en"));

const names = (text: string) => [...text.matchAll(/\{\{\w+\}\}/g)].map(String).sort();

describe("texts", () => {
  // @tg: verifies:: [[openspec:chrome-extension#Languages and appearance#Chinese browser]]
  it("are Chinese for a Chinese browser and English for any other", () => {
    expect(["zh-CN", "zh-TW", "zh", "de", "en-US"].map(resolveLang)).toEqual(["zh", "zh", "zh", "en", "en"]);
    setLang("zh");
    expect(tr("waiting", { count: 1 })).toBe("1 个新事项等待 Obsidian");
  });

  it("have one form for one and another for more", () => {
    expect([0, 1, 2].map((count) => tr("waiting", { count }))).toEqual(["0 new tasks wait for Obsidian", "1 new task waits for Obsidian", "2 new tasks wait for Obsidian"]);
  });

  it("exist in both languages with the same values", () => {
    // Chinese has no singular
    expect(Object.keys(zh)).toEqual(Object.keys(en).filter((k) => !k.endsWith("_one")));
    for (const [key, text] of Object.entries(zh)) expect([key, names(text)]).toEqual([key, names(en[key as keyof typeof en])]);
  });
});
