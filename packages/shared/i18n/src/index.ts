// UI localization via i18next: by default Chinese for Chinese Obsidian locales, English for every other language.
// Obsidian requires a restart to change its language, so Obsidian's language is detected once at load. The plugin's
// "Language" setting can override it, and takes effect at once.
import i18next, { type i18n as I18n } from "i18next";
import en from "./locales/en.json";
import zh from "./locales/zh.json";

export type Lang = "zh" | "en";

/** The interface languages, in the order the "Language" setting offers them */
export const LANGS: readonly Lang[] = ["en", "zh"];

/** The "Language" setting: Obsidian's language, or one of the interface languages */
export type LanguageChoice = "obsidian" | Lang;

/** Each language's name in that language, as the "Language" setting shows it whatever the interface language */
export const LANG_NAMES: Record<Lang, string> = { en: "English", zh: "中文" };

/** A saved "Language" setting, or "obsidian" for anything else (unset or no longer supported) */
export function toLanguageChoice(value: unknown): LanguageChoice {
  return (LANGS as readonly unknown[]).includes(value) ? (value as Lang) : "obsidian";
}

// @tg: implements:: [[openspec:localization#Complete translations]]
export const resources = {
  en: { translation: en },
  zh: { translation: zh },
} as const;

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: (typeof resources)["en"];
  }
}

/** Map an Obsidian locale code (e.g. "zh", "zh-TW", "en", "de") to a supported UI language. */
// @tg: implements:: [[openspec:localization#Interface language]]
export function resolveLang(locale: string | null | undefined): Lang {
  return locale && /^zh\b/i.test(locale.trim()) ? "zh" : "en";
}

function detectLang(): Lang {
  try {
    // Obsidian stores the selected language in localStorage; it is unset when English is selected.
    const ls = typeof window !== "undefined" ? window.localStorage : undefined;
    return resolveLang(ls?.getItem("language"));
  } catch {
    return "en";
  }
}

/** The interface language that follows Obsidian's language, detected when the plugin loads */
let obsidianLanguage: Lang = detectLang();

// A private instance, so the plugin never touches a global i18next another bundle might use.
const i18n: I18n = i18next.createInstance();
void i18n.init({
  lng: obsidianLanguage,
  fallbackLng: "en",
  supportedLngs: ["en", "zh"],
  resources,
  initAsync: false, // resources are bundled, so initialize synchronously before any UI text is read
  interpolation: { escapeValue: false }, // texts go through setText / textContent, never innerHTML
});

const translate = i18n.t.bind(i18n) as unknown as (key: string, options?: Record<string, unknown>) => unknown;

/**
 * Translated strings by key and options. A board calls `tr` a few times for each of hundreds of task rows, and
 * i18next resolves every call anew; the resources are bundled, so a result only changes with the language.
 */
const cache = new Map<string, string>();

/** The keys of the texts that name Obsidian and have a second wording, while that is shown (see `setNeutralTexts`) */
let reworded: ReadonlySet<string> | null = null;

const NEUTRAL = "_neutral";

function keysWithNeutral(texts: object, prefix = ""): string[] {
  return Object.entries(texts).flatMap(([key, value]) =>
    typeof value === "object" ? keysWithNeutral(value as object, `${prefix}${key}.`) : key.endsWith(NEUTRAL) ? [prefix + key.slice(0, -NEUTRAL.length)] : []
  );
}

/**
 * Outside Obsidian: a text that names it has a second wording, whose key ends in `_neutral`, and that is shown instead.
 * For a host other than Obsidian, before it creates the plugin
 */
// @tg: implements:: [[openspec:localization#Texts outside Obsidian]]
// @tg: implements:: [[decisions#Second wording for texts that name Obsidian]]
export function setNeutralTexts(on: boolean) {
  reworded = on ? new Set(keysWithNeutral(en)) : null;
  refresh();
}

function cachedTranslate(key: string, options?: Record<string, unknown>): unknown {
  if (reworded?.has(key)) key += NEUTRAL;
  let id = key;
  if (options) {
    for (const k in options) {
      const v = options[k];
      // Objects (e.g. returnObjects results' options) aren't part of the cache key: translate them uncached
      if (v !== null && typeof v === "object") return translate(key, options);
      id += "\u0000" + k + "\u0000" + String(v);
    }
  }
  const hit = cache.get(id);
  if (hit !== undefined) return hit;
  const res = translate(key, options);
  // Only strings: `returnObjects` arrays and objects are handed out fresh, so callers may keep or change them
  if (typeof res === "string") {
    if (cache.size >= 5000) cache.clear();
    cache.set(id, res);
  }
  return res;
}

/** Translate a key (i18next `t`). Named `tr` because `t` is the usual local name for tasks in this codebase. */
export const tr = cachedTranslate as unknown as typeof i18n.t;

export function lang(): Lang {
  return i18n.language === "zh" ? "zh" : "en";
}

/** Refills of the tables made with `translatedTable`, and other listeners */
const tables: (() => void)[] = [];

/**
 * A table of texts that a module builds once, when it loads: filled with `build()` now and again after every change
 * of the interface language, so it is always in the current language.
 */
export function translatedTable<T>(build: () => T[]): T[] {
  const table: T[] = [];
  const fill = () => void table.splice(0, table.length, ...build());
  fill();
  tables.push(fill);
  return table;
}

function refresh() {
  cache.clear();
  for (const fill of tables) fill();
}

function changeLanguage(l: Lang) {
  void i18n.changeLanguage(l);
  refresh();
}

/** Calls `fn` after every change of the interface language, for texts outside the plugin's views */
export function onLanguageChange(fn: () => void) {
  tables.push(fn);
}

/** The interface language that "Same as Obsidian" stands for */
export function obsidianLang(): Lang {
  return obsidianLanguage;
}

/** Show the interface in the language the "Language" setting chooses; texts shown already keep their language */
// @tg: implements:: [[openspec:localization#Language setting]]
export function applyLanguage(choice: LanguageChoice) {
  const l = choice === "obsidian" ? obsidianLanguage : choice;
  if (l !== i18n.language) changeLanguage(l);
}

/**
 * Pretend Obsidian was loaded with language `l` and switch to it (used by tests; Obsidian itself restarts on a
 * language change).
 */
export function setLang(l: Lang) {
  obsidianLanguage = l;
  changeLanguage(l);
}
