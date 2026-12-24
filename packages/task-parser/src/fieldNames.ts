// Names of the inline fields in task lines (`[important::yes]`), built-in and configured

/** Names of the Markdown inline fields and the form of "yes", e.g. `[重要::是]` / `[important::yes]` */
export interface FieldNames {
  important: string;
  urgent: string;
  shelved: string;
  /** Marks a time proposed by "Fit my day" (`[proposed::yes]`) */
  proposed: string;
  postponed: string;
  order: string;
  /** The inline field that links a task to a goal, `[goal::[[Ship v2]]]` */
  goal: string;
  /** The tasks a task is blocked by (`[blockedBy::[[List#^id]]]`) */
  blockedBy: string;
  /** The people a task waits for (`[waiting::[[Alice]], Bob]`) */
  waiting: string;
  /** The day since when a task waits (`[since::2026-12-10]`) */
  since: string;
  /** Planned length of a task (`[estimate::2h]`) */
  estimate: string;
  /** Time spent on a task (`[spent::1h30m]`) */
  spent: string;
  /** Links to notes and web pages (`[link::[[Note]], https://…]`) */
  link: string;
  /** The note a task was captured from (`[source::[[Meeting notes#Agenda]]]`) */
  source: string;
  yes: string;
}

/** Chinese field names hard-coded by older versions */
export const LEGACY_FIELD_NAMES: FieldNames = {
  important: "重要",
  urgent: "紧急",
  shelved: "搁置",
  proposed: "建议",
  postponed: "顺延",
  order: "排序",
  goal: "目标",
  blockedBy: "受阻于",
  waiting: "等待",
  since: "始于",
  estimate: "预计",
  spent: "耗时",
  link: "链接",
  source: "来源",
  yes: "是",
};
/** Built-in English field names */
// @tg: implements:: [[openspec:task-dependencies#Blocked-by field name]] {reviewed: "fp:24fb4178406b"}
// @tg: implements:: [[openspec:waiting-for#Waiting field names]] {reviewed: "fp:24fb4178406b"}
export const ENGLISH_FIELD_NAMES: FieldNames = {
  important: "important",
  urgent: "urgent",
  shelved: "shelved",
  proposed: "proposed",
  postponed: "postponed",
  order: "order",
  goal: "goal",
  blockedBy: "blockedBy",
  waiting: "waiting",
  since: "since",
  estimate: "estimate",
  spent: "spent",
  link: "link",
  source: "source",
  yes: "yes",
};
/** Fields that name task attributes (excluding the "yes" form); names must not duplicate each other */
export const NAMED_FIELDS = ["important", "urgent", "shelved", "proposed", "postponed", "order", "goal", "blockedBy", "waiting", "since", "estimate", "spent", "link", "source"] as const;
/** Built-in Chinese and English field names: always recognized when parsing regardless of the current setting, so existing markers aren't lost after renaming or switching language */
export const BUILTIN_FIELD_NAMES: FieldNames[] = [LEGACY_FIELD_NAMES, ENGLISH_FIELD_NAMES];

/**
 * The names recognized for a field with the field names `names`: its configured name and its built-in names, except
 * built-in names that are configured for another field
 */
// @tg: implements:: [[decisions#Configured field names shadow built-in names]]
export function recognizedNames(names: FieldNames, key: (typeof NAMED_FIELDS)[number]): string[] {
  const taken = new Set(NAMED_FIELDS.filter((k) => k !== key).map((k) => names[k].toLowerCase()));
  const builtins = BUILTIN_FIELD_NAMES.map((f) => f[key]).filter((n) => !taken.has(n.toLowerCase()));
  return [...new Set([names[key], ...builtins].filter(Boolean))];
}

/** Field names must not be empty and must not contain characters that would break the `[name::value]` syntax */
// @tg: implements:: [[openspec:settings#Validating field names]]
export function isValidFieldName(name: string): boolean {
  return !!name.trim() && !/[[\]\n\r]|::/.test(name);
}
