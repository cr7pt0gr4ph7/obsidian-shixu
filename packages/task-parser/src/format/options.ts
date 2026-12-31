// How task attributes are written in list files: field names, emojis and indentation. The current choices are module
// state set from the settings; reading recognizes every form
import { MASKED_SRC, MASKED_VALUE_SRC, NOT_CONTINUED_SRC } from "#task-parser/text/placeholders";
import { allEmojis, BUILTIN_FIELD_NAMES, EMOJI_FIELDS, type EmojiChoices, type FieldNames, LEGACY_FIELD_NAMES, NAMED_FIELDS, recognizedNames } from "#task-parser/fieldNames";
import { TASK_LINK_SRC } from "#task-parser/text/links";
import { escapeRe, uniq } from "@quiet-tasks/utilities/text";

const BUILTIN_YES = ["是", "true", "yes", "1"];

export let fieldNames: FieldNames = { ...LEGACY_FIELD_NAMES };
export let fieldRe = { important: /$^/g, urgent: /$^/g, shelved: /$^/g, proposed: /$^/g, postponed: /$^/, order: /$^/, goal: /$^/g, blockedBy: /$^/g, waiting: /$^/, since: /$^/, estimate: /$^/g, spent: /$^/g, link: /$^/g, source: /$^/g, created: /$^/, start: /$^/, scheduled: /$^/, due: /$^/, time: /$^/, repeat: /$^/, completion: /$^/, cancelled: /$^/ };

/**
 * The names recognized for a field: its configured name and its built-in names, except built-in names that are configured
 * for another field. A configured name is thus only ever read as its own field, so every line read back means what was written.
 */
// @tg: implements:: [[decisions#Configured field names shadow built-in names]] {reviewed: "fp:46de5c5dac29"}
// @tg: implements:: [[openspec:task-dependencies#Blocked-by field name]] {reviewed: "fp:46de5c5dac29"}
// @tg: implements:: [[openspec:waiting-for#Waiting field names]] {reviewed: "fp:46de5c5dac29"}
export function recognizedFieldNames(key: (typeof NAMED_FIELDS)[number]): string[] {
  return recognizedNames(fieldNames, key);
}

/** A wikilink `[[target|alias]]` in a field value or after `⛔` */
const WIKILINK_SRC = "\\[\\[[^\\[\\]\\n]+\\]\\]";

/** `⛔` (with or without the variation selector) followed by a link, once per blocker */
export const BLOCKER_EMOJI_RE = /\s*\u26D4\uFE0F?\s*\[\[([^[\]\n]+)\]\]/gu;
export const EMOJI_BLOCKED_BY = "⛔";
/** Emoji shorthand of a link: `🔗[[Note]]` */
export const EMOJI_LINK = "🔗";
/** Emoji shorthand of a source link: `↪️[[Meeting notes#Agenda]]`, also read without the variation selector */
export const EMOJI_SOURCE = "↪️";

/**
 * The comma-separated parts of a field value, ignoring commas inside wikilinks (an alias may contain one), each trimmed;
 * empty parts are dropped
 */
export function splitFieldList(value: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (let i = 0; i < value.length; i++) {
    const two = value.slice(i, i + 2);
    if (two === "[[") {
      depth++;
      cur += two;
      i++;
    } else if (two === "]]" && depth > 0) {
      depth--;
      cur += two;
      i++;
    } else if (value[i] === "," && depth === 0) {
      out.push(cur);
      cur = "";
    } else {
      cur += value[i];
    }
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

/** The inner text of a wikilink (`[[a|b]]` → `a|b`), or null for text that is not a single wikilink */
export function wikilinkInner(text: string): string | null {
  const m = /^\[\[([^[\]\n]+)\]\]$/.exec(text.trim());
  return m ? m[1] : null;
}

const DATE_SRC = "\\d{4}-\\d{1,2}-\\d{1,2}";
const TIME_SRC = "\\d{1,2}:\\d{2}";
/** A repeat rule as a field value: any text without what would be read on its own after `🔁` (brackets, tags, emojis) */
const REPEAT_FIELD_SRC = "[^\\s[\\]#\\p{Extended_Pictographic}](?:[^[\\]#\\n\\p{Extended_Pictographic}]*[^\\s[\\]#\\p{Extended_Pictographic}])?";
const REPEAT_FIELD_RE = new RegExp(`^${REPEAT_FIELD_SRC}$`, "u");
/** Whether a repeat rule can be written as a field and read back the same */
export const isRepeatFieldValue = (rule: string) => REPEAT_FIELD_RE.test(rule);

function buildFieldRegexes() {
  const yes = uniq([fieldNames.yes, ...BUILTIN_YES]).map(escapeRe).join("|");
  const names = (key: (typeof NAMED_FIELDS)[number]) => recognizedFieldNames(key).map(escapeRe).join("|");
  const single = (key: (typeof NAMED_FIELDS)[number], value: string) => new RegExp(`\\s*\\[(?:${names(key)})::\\s*(${value})\\s*\\]`, "iu");
  fieldRe = {
    important: new RegExp(`\\[(?:${names("important")})::\\s*(?:${yes})\\s*\\]`, "gi"),
    urgent: new RegExp(`\\[(?:${names("urgent")})::\\s*(?:${yes})\\s*\\]`, "gi"),
    shelved: new RegExp(`\\[(?:${names("shelved")})::\\s*(?:${yes})\\s*\\]`, "gi"),
    proposed: new RegExp(`\\[(?:${names("proposed")})::\\s*(?:${yes})\\s*\\]`, "gi"),
    postponed: new RegExp(`\\[(?:${names("postponed")})::\\s*(\\d+)\\s*\\]`, "i"),
    order: new RegExp(`\\[(?:${names("order")})::\\s*(-?\\d+(?:\\.\\d+)?)\\s*\\]`, "i"),
    // The value: text without brackets and wikilinks, e.g. `[[Ship v2]]`, `[[A]], [[B]]` or `Ship v2`
    goal: new RegExp(`\\[(?:${names("goal")})::((?:[^\\[\\]]|\\[\\[[^\\[\\]]*\\]\\])*)\\]`, "gi"),
    // One field with one or more links, separated by commas
    blockedBy: new RegExp(`\\s*\\[(?:${names("blockedBy")})::\\s*(${WIKILINK_SRC}(?:\\s*,\\s*${WIKILINK_SRC})*)\\s*,?\\s*\\]`, "giu"),
    // Plain text and wikilinks (whose alias may hold `]`-free text), up to the field's closing bracket
    waiting: new RegExp(`\\s*\\[(?:${names("waiting")})::((?:[^\\[\\]]|${WIKILINK_SRC})*)\\]`, "iu"),
    since: new RegExp(`\\s*\\[(?:${names("since")})::\\s*(\\d{4}-\\d{1,2}-\\d{1,2})\\s*\\]`, "i"),
    estimate: new RegExp(`\\[(?:${names("estimate")})::([^\\]\\n]*)\\]`, "gi"),
    spent: new RegExp(`\\[(?:${names("spent")})::([^\\]\\n]*)\\]`, "gi"),
    // One field with one or more links, separated by commas, or `🔗` followed by one link
    link: new RegExp(`\\s*(?:\\[(?:${names("link")})::\\s*(${TASK_LINK_SRC}(?:\\s*,\\s*${TASK_LINK_SRC})*)\\s*,?\\s*\\]|${EMOJI_LINK}\\uFE0F?\\s*(${TASK_LINK_SRC}))`, "giu"),
    // The same for source links: `[source::[[Note]]]`, or `↪️` (U+21AA, with or without the variation selector) and one link
    source: new RegExp(`\\s*(?:\\[(?:${names("source")})::\\s*(${TASK_LINK_SRC}(?:\\s*,\\s*${TASK_LINK_SRC})*)\\s*,?\\s*\\]|\\u21AA\\uFE0F?\\s*(${TASK_LINK_SRC}))`, "giu"),
    created: single("created", DATE_SRC),
    start: single("start", DATE_SRC),
    scheduled: single("scheduled", DATE_SRC),
    due: single("due", DATE_SRC),
    time: single("time", TIME_SRC),
    repeat: single("repeat", REPEAT_FIELD_SRC),
    completion: single("completion", DATE_SRC),
    cancelled: single("cancelled", DATE_SRC),
  };
}
buildFieldRegexes();

/** `[name::{{…}}]` of the field `key` in masked text; the placeholder is captured */
export function placeholderFieldSrc(key: (typeof NAMED_FIELDS)[number]): string {
  return `\\s*\\[(?:${recognizedFieldNames(key).map(escapeRe).join("|")})::\\s*(${MASKED_SRC})\\s*\\]`;
}

/** Emoji shorthand: ⏫ means important, 🔺 means urgent, 📑 means shelved (optionally with variation selector U+FE0F) */
export const EMOJI_IMPORTANT = "⏫";
export const EMOJI_URGENT = "🔺";
export const EMOJI_SHELVED = "📑";
/** Emoji shorthand of a goal link: `🎯[[Ship v2]]` */
export const EMOJI_GOAL = "🎯";
export const EMOJI_GOAL_RE = /\u{1F3AF}\uFE0F?\s*\[\[([^[\]]+)\]\]/gu;
export const EMOJI_RE = { important: /\s*\u23EB\uFE0F?/gu, urgent: /\s*\u{1F53A}\uFE0F?/gu, shelved: /\s*\u{1F4D1}\uFE0F?/gu };
/** Which fields are written as their emoji (`⏫`, `📅 2026-12-10`), the others as `[name::value]` */
export let emojiFields: EmojiChoices = allEmojis(true);

/**
 * Choose per field with an emoji whether it is written as the emoji or as a field; one left out is written as its emoji.
 * Both forms are always recognized when reading, so existing files need not be rewritten after a change. Fields without
 * an emoji, such as the days postponed, are always written as fields.
 */
// @tg: implements:: [[openspec:task-file-format#Emoji or field per attribute]]
// @tg: implements:: [[openspec:task-file-format#Shelved marker]]
// @tg: implements:: [[decisions#Emoji or field is chosen per field]]
export function setEmojiFields(choices: Partial<EmojiChoices>) {
  emojiFields = Object.fromEntries(EMOJI_FIELDS.map((k) => [k, choices[k] !== false])) as EmojiChoices;
}

/** Set the field names used when writing files (parsing also recognizes the built-in Chinese and English field names, see `recognizedFieldNames`) */
// @tg: implements:: [[openspec:task-file-format#Configurable field names]] {reviewed: "fp:1709932338f0"}
export function setFieldNames(names: Partial<FieldNames>) {
  // Names saved before a field existed: the built-in name of the set with the same word for "yes"
  const base = BUILTIN_FIELD_NAMES.find((f) => f.yes === names.yes) ?? BUILTIN_FIELD_NAMES[1];
  fieldNames = { ...base, ...Object.fromEntries(Object.entries(names).filter(([, v]) => typeof v === "string" && v)) };
  buildFieldRegexes();
}

export function getFieldNames(): FieldNames {
  return { ...fieldNames };
}

/** Emoji used when writing a task's date: 📅 (default) or ⏳ in the style of the Tasks plugin's "scheduled date" */
export type DayEmoji = "📅" | "⏳";

/** Date emojis that can be selected for writing (see `DayEmoji`) */
export const DAY_EMOJIS: DayEmoji[] = ["📅", "⏳"];

/** The deadline emoji, written with the variation selector (Dataview reads it with and without) */
export const EMOJI_DEADLINE = "\u{1F5D3}\uFE0F";
/** An emoji (a regex fragment) and its value in masked text: a date or, for `⏰`, a time, or a placeholder */
const emojiValueRe = (emoji: string, value = DATE_SRC) => new RegExp(`${emoji}\\s*(${value}${NOT_CONTINUED_SRC}|${MASKED_VALUE_SRC})`, "u");
export const VALUE_RE = {
  created: emojiValueRe("➕"),
  start: emojiValueRe("🛫"),
  // With or without the variation selector
  deadline: emojiValueRe("\\u{1F5D3}\\uFE0F?"),
  "📅": emojiValueRe("📅"),
  "⏳": emojiValueRe("⏳"),
  time: emojiValueRe("⏰", TIME_SRC),
  completed: emojiValueRe("✅"),
  failed: emojiValueRe("❌"),
};
export let dayEmoji: DayEmoji = "📅";

/** Set the date emoji used when writing files (both are recognized when parsing; the selected one takes precedence) */
// @tg: implements:: [[openspec:task-file-format#Selectable date emoji]]
export function setDayEmoji(e: DayEmoji) {
  dayEmoji = DAY_EMOJIS.includes(e) ? e : "📅";
}

export function getDayEmoji(): DayEmoji {
  return dayEmoji;
}

/** Whether to put a space between the emoji and the date when writing dates (`📅 2026-12-05` / `📅2026-12-05`); both forms are always recognized when parsing */
export let insertSpaceAfterDateEmoji = true;

// @tg: implements:: [[openspec:task-file-format#Space after date emojis]]
export function setInsertSpaceAfterDateEmoji(space: boolean) {
  insertSpaceAfterDateEmoji = space;
}

export function getInsertSpaceAfterDateEmoji(): boolean {
  return insertSpaceAfterDateEmoji;
}

/** Indentation of each subtask level in written list files: what Obsidian's editor uses (one tab or four spaces), two spaces, four spaces or one tab */
export type SubtaskIndent = "obsidian" | "2-spaces" | "4-spaces" | "tab";
export const DEFAULT_SUBTASK_INDENT: SubtaskIndent = "obsidian";

/** Subtask indentations that can be selected for writing (see `SubtaskIndent`) */
export const SUBTASK_INDENTS: SubtaskIndent[] = ["obsidian", "2-spaces", "4-spaces", "tab"];

const INDENT_TEXT: Record<Exclude<SubtaskIndent, "obsidian">, string> = { "2-spaces": "  ", "4-spaces": "    ", tab: "\t" };

let subtaskIndent: SubtaskIndent = DEFAULT_SUBTASK_INDENT;

/** Set the indentation written before each subtask level; any indentation is recognized when parsing */
// @tg: implements:: [[openspec:task-file-format#Subtask indentation]]
export function setSubtaskIndent(indent: SubtaskIndent) {
  subtaskIndent = SUBTASK_INDENTS.includes(indent) ? indent : DEFAULT_SUBTASK_INDENT;
}

export function getSubtaskIndent(): SubtaskIndent {
  return subtaskIndent;
}

let editorUsesTabs: () => boolean = () => true;

/** Set how to look up Obsidian's "Indent using tabs", which "Like Obsidian" follows; it is asked at each write */
export function setEditorUsesTabs(read: () => boolean) {
  editorUsesTabs = read;
}

/** The text written before each subtask level */
// @tg: implements:: [[openspec:task-file-format#Subtask indentation]]
export function indentText(): string {
  return INDENT_TEXT[subtaskIndent === "obsidian" ? (editorUsesTabs() ? "tab" : "4-spaces") : subtaskIndent];
}
