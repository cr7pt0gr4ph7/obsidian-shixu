// Texts in English and Chinese, in the format of the plugin's: `{{name}}` for values, `_one` and `_other` for numbers.
// Chinese for a Chinese browser, English for any other, as the plugin does with Obsidian's language.
import en from "./locales/en.json";
import zh from "./locales/zh.json";

export type Lang = "en" | "zh";
type Key = keyof typeof en;
export type TextKey = Key extends infer K ? (K extends `${infer Base}_one` | `${infer Base}_other` ? Base : K) : never;

let texts: Record<string, string> = en;
let current: Lang = "en";

export function setLang(l: Lang) {
  current = l;
  texts = l === "zh" ? zh : en;
}

export const lang = () => current;

// @tg: implements:: [[openspec:chrome-extension#Languages and appearance]]
export const resolveLang = (locale: string): Lang => (/^zh\b/i.test(locale) ? "zh" : "en");

if (typeof chrome !== "undefined" && chrome.i18n) setLang(resolveLang(chrome.i18n.getUILanguage()));

export function tr(key: TextKey, values: Record<string, string | number> = {}): string {
  const text = texts[key] ?? (values.count === 1 ? texts[`${key}_one`] : undefined) ?? texts[`${key}_other`] ?? key;
  return text.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(values[name] ?? ""));
}
