// Data layer: Markdown ↔ task tree, stable runtime UIDs, lossless YAML frontmatter preservation, #tags, list icons and theme colors, manual drag-and-drop ordering, batch operations and undo stack
import { blockerKey, editedCopy, sharedBlockerCandidates, type BatchEdit } from "./batchEdit";
import { hintEvents } from "./features/hints/index";
import { App, Events, Notice, TFile, TFolder, Vault, normalizePath, parseYaml } from "obsidian";
import { addDays, diffDays, fmtDate, leadingRepeatRule, nextOccurrence, overdueDays, pad, parseDate, today } from "./parser/dates";
import { maskFields } from "./parser/fields";
import {
  copyPlaceholders, dropPlaceholders, isMaskedPlaceholder, MASKED_SRC, MASKED_VALUE_SRC, maskPlaceholders, NOT_CONTINUED_SRC, settlePlaceholders,
  type PlaceholderKey, type Placeholders,
} from "./parser/placeholders";
import { literalInput, parseSmartInput } from "./parser/quickAdd";
import { noFields, type QuickFields } from "./parser/quickFields";
import { findBlockerByTitle } from "./features/blockers/blockerByTitle";
import { tr, translatedTable } from "./i18n";
import { BUILTIN_FIELD_NAMES, DayEmoji, DEFAULT_SETTINGS, FieldNames, GOAL_PROPERTY_KEYS, LEGACY_FIELD_NAMES, NAMED_FIELDS, recognizedNames, QxSettings, SortMode, SubtaskIndent, type GoalNames } from "./settings";
import { setQueryFieldNames } from "./query/parse";
import { frontmatterGoalLinks, goalLinkPath, goalNameError, goalPropertyLines, goalPropertyNames, readGoalProperties, yamlText, type Goal, type GoalProps } from "./features/goals/goals";
import { extractTags, firstTagIndex } from "./parser/tags";
import { formatDefaultTags, ListDefaults, mergeTags, parseDefaultDate, parseDefaultTags, resolveDefaultDate } from "./listDefaults";
import { freePath, putBackListSettings, takeListSettings, type DeletedListSettings } from "./listUndo";
import { WriteActivity } from "./writeActivity";
import { DependencyIndex, isWaiting, parseLink } from "./features/blockers/dependencies";
import { formatDuration, parseDuration } from "./parser/duration";
import { appendFocusLogLine, formatFocusLogLine, parseFocusLog, type FocusEntry, type FocusLogRecord } from "./focus/log";
import { hideInLinks, linkFromText, linksIn, TASK_LINK_SRC } from "./parser/links";
import { taskItems } from "./features/links/taskLinks";
import { copyLinks, itemKey, setTaskItems } from "./features/links/taskLinks";
import { type TaskLink } from "./features/links/taskLinks";
import { ActivityLog, DeletedTasks } from "./features/history/stores";
import type { DeletedEntry } from "./features/history/deleted";
import { formatLogEntry, logRecords, type LogEntry } from "./features/history/log";
import { localStamp } from "./features/history/file";
import { entriesAfter, followRenames, isDeletionOf, type LogPlace } from "./features/history/renames";
import { phraseOf, revertKind, statusOfWord, statusWord } from "./features/history/describe";

export type TaskStatus = " " | "x" | "-";

export interface TaskNode {
  title: string;
  status: TaskStatus;
  createdAt: string | null;
  startDate: string | null;
  /** The date: the day the task is planned for (`📅` or `⏳`, by the date emoji setting) */
  due: string | null;
  /** The deadline (`🗓️`): the day the task must be done by; only editing it moves it */
  deadline: string | null;
  time: string | null;
  repeat: string | null;
  important: boolean;
  urgent: boolean;
  /** Set aside in the "Shelved tasks" card of My day (`📑` / `[shelved::yes]`), regardless of its date */
  shelved: boolean;
  /** The time was proposed by "Fit my day" (`[proposed::yes]`, only with a time): it belongs to its day and may be planned again */
  proposed: boolean;
  completedAt: string | null;
  postponed: number;
  /** Manual sort index in the day view (`[order::3]`); null for tasks that were never drag-sorted */
  order: number | null;
  /** Planned length in minutes (`[estimate::2h]`); 0 for none */
  estimate: number;
  /** Time spent in minutes (`[spent::1h30m]`); 0 for none */
  spent: number;
  tags: string[];
  note: string[];
  /** Links to the tasks this task is blocked by, as written without the brackets (`Work#^inv1`, `Lists/Work#^inv1|Send invoice`) */
  blockedBy: string[];
  /** The people this task waits for, each as written: a wikilink (`[[Alice]]`) or a plain name (`Bob`) */
  waiting: string[];
  /** The day since when the task waits (`[since::2026-12-10]`); only read next to a waiting field that names a person */
  since: string | null;
  /** Obsidian block id at the end of the task line (`^id`, stored without `^`), which links such as `[[List#^id]]` point to */
  blockId?: string;
  /** Goal links of the line, as the text inside each wikilink (`Ship v2`, `Goals/2027/Read 12 books|Books`), in their order */
  goals: string[];
  /** Links to notes and web pages, which stand among the subtasks (see `taskItems`) */
  links: TaskLink[];
  /** Attributes whose value is a template placeholder (`⏰ {{time+5m}}`): they count as not set, but are written back */
  placeholders?: Placeholders;
  children: TaskNode[];
  id: string;
}

export interface ListInfo {
  name: string;
  path: string;
  frontmatter: string;
  preamble: string;
  tasks: TaskNode[];
  /** Text of the task section that belongs to no task, kept in place when the list is saved */
  texts?: TextBlock[];
  /** The file's text as the store last read or wrote it; undo snapshots restore exactly this */
  source?: string;
  /** Text the store has queued for the file and not yet written (see `TaskStore#persist`) */
  pending?: string;
}

/** A save found the list file changed since the store last read or wrote it */
export class SaveConflictError extends Error {
  constructor(path: string) {
    super(`List file changed outside Quiet Tasks: ${path}`);
    this.name = "SaveConflictError";
  }
}

/** What a new list file starts with besides its heading, e.g. from a list template (see `TaskStore.addList`) */
export interface ListStarter {
  /** Frontmatter, with its `---` lines, or "" */
  frontmatter: string;
  /** The text after the heading for the list's cleaned-up name: preamble, tasks and other text */
  body: (name: string) => { text: string };
  /** A valid color and icon for the list, saved in the settings while list appearance is not kept in the frontmatter */
  color?: string | null;
  icon?: string | null;
}

/** What the list dialog changed: each value given is saved (see `TaskStore.saveListProperties`) */
export interface ListPropertyChanges {
  color?: string;
  icon?: string;
  /** A canonical default date (see `parseDefaultDate`), or null for none */
  defaultDate?: string | null;
  /** Default tags without `#`; empty for none */
  defaultTags?: string[];
}

/** A blocker to give a task: a task in the lists by its id, or a link as written (without the brackets) */
export type BlockerSpec = { id: string } | { link: string };

export interface AddTaskDefaults {
  startDate?: string | null;
  due?: string | null;
  deadline?: string | null;
  time?: string | null;
  repeat?: string | null;
  important?: boolean;
  urgent?: boolean;
  tags?: string[];
  note?: string[];
  status?: TaskStatus;
  completedAt?: string | null;
  /**
   * Subtasks created together with the task, each parsed with quick add like a subtask typed in the drawer; one with a
   * `node` (a subtask of a template, made ready with `useTemplateTask`) is added as that node, with its subtasks
   */
  subtasks?: { title: string; done?: boolean; node?: TaskNode }[];
  /** Fills in the text placeholders of a template in the parsed title and the note (see `fillPlaceholders`) */
  fill?: (text: string) => string;
  /** Goals the task is linked to */
  goals?: Goal[];
  /** Tasks the new task is blocked by */
  blockers?: BlockerSpec[];
  /** The caller already filled in the list's defaults for new tasks (the "New task" dialog): don't apply them again */
  listDefaultsApplied?: boolean;
  /** The task is added where tasks have no date ("Unscheduled"): the list's default date does not apply */
  noDate?: boolean;
  /** Links of the new task, in this order before its subtasks (e.g. the source link of a captured task) */
  links?: { type: TaskLink["type"]; target: string }[];
  /** Give the new task a block id (`^qx-…`, see `pin`), e.g. for "Replace selection with link" */
  withBlockId?: boolean;
  /** Attributes of a captured task line that the dialog has no field for, taken over as they are */
  extra?: Partial<Pick<TaskNode, "shelved" | "estimate" | "spent" | "waiting" | "since" | "blockedBy" | "goals" | "placeholders">>;
}

/** Where and how `TaskStore.pasteTasks` pastes (see there) */
export interface PasteSpec {
  /** Ids of the cut tasks to move, in the order of the clipboard */
  cutIds?: string[];
  /** New tasks to add (read from the clipboard), in the order of the clipboard */
  newTasks?: TaskNode[];
  /** The list of new tasks the target gives no list */
  fallbackList?: string | null;
  /** Per new task, the list it was copied from, which it goes to before `fallbackList` when the target gives no list */
  sourceLists?: (string | null | undefined)[];
  /** The name of the undo step, instead of "Paste …" (e.g. for tasks captured from a note) */
  undoLabel?: string;
  /** The new tasks were typed as text: a blocker without a block id names a task by its title (see `typedBlockers`) */
  typed?: boolean;
  /** A list target: the pasted tasks go into this list */
  list?: string | null;
  /** The selected task: the pasted tasks go right after it */
  afterId?: string | null;
  /** A day target: the date to give the pasted tasks */
  date?: string | null;
  /** An hour slot of "Schedule": the time to give the pasted tasks */
  time?: string | null;
  /** A matrix quadrant: the flags to give the pasted tasks */
  quad?: { important: boolean; urgent: boolean } | null;
  /** A day card in manual order: its open tasks in display order */
  dayIds?: string[] | null;
}

/** An undo step as the view sees it; steps are compared by identity */
export interface UndoStep {
  /** The change, written to follow "Undo: ", e.g. `complete "a"` */
  readonly label: string;
}

interface UndoEntry extends UndoStep {
  label: string;
  /** Files as they were before the step: list files, and goal notes (`name` empty) */
  snapshots: { path: string; name: string; content: string }[];
  /** Set for a step that the next change of the same group extends instead of adding a step (see `groupUndo`) */
  group?: string;
  /** Set for the deletion of a list, whose file is the one snapshot: what the settings held about it */
  deletedList?: DeletedListSettings;
  /** Run after the snapshots are restored, e.g. to take kept tasks out of "Recently deleted" again */
  onUndo?: (() => Promise<unknown>)[];
  /** The logged change, for the log entry of its undo */
  log?: LogDraft;
  /** The change last logged for the step: a run of changes (`group`) logs the same one only once */
  lastLog?: LogDraft;
}

/** An activity log entry before it gets its time */
export type LogDraft = Omit<LogEntry, "time">;

/** A task and its list */
type Hit = { list: ListInfo; task: TaskNode };

/** The text of a list file with its heading changed to the list name `name` */
function withHeading(text: string, name: string): string {
  const { frontmatter, body } = splitFrontmatter(text);
  return frontmatter + body.replace(/^#.*$/m, () => `# ${listTitle(name)}`);
}

/** A change about to be made to tasks, for `pushUndo` to log with their values before and after it */
interface Change {
  kind: string;
  hits: Hit[];
  /** Fields of the entry, besides those the tasks' changes give */
  fields?: Record<string, string>;
  /** The entry's sentence gives a number of tasks, not a title, even for one task: list the task under it */
  counted?: boolean;
  /** The tasks are new: they have no values before the change */
  added?: boolean;
}

/** A task completed in the file that the view still shows as open until its checking animation ends */
interface HeldCompletion {
  task: TaskNode;
  status: TaskStatus;
  completedAt: string | null;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * What the focus timer knows of its task: the in-memory id while Obsidian runs, and what finds the task again after
 * a restart or an outside edit (block id, else list, title, date and created date). The rest names it in the log.
 */
export interface TaskRef {
  id: string | null;
  list: string;
  title: string;
  due: string | null;
  createdAt: string | null;
  blockId?: string;
  /** The task's tags and those of its top-level task */
  tags: string[];
  /** The title of the top-level task, for a subtask */
  parentTitle: string | null;
  status: TaskStatus;
}

const BUILTIN_YES = ["是", "true", "yes", "1"];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];

let fieldNames: FieldNames = { ...LEGACY_FIELD_NAMES };
let fieldRe = { important: /$^/g, urgent: /$^/g, shelved: /$^/g, proposed: /$^/g, postponed: /$^/, order: /$^/, goal: /$^/g, blockedBy: /$^/g, waiting: /$^/, since: /$^/, estimate: /$^/g, spent: /$^/g, link: /$^/g, source: /$^/g };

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
const BLOCKER_EMOJI_RE = /\s*\u26D4\uFE0F?\s*\[\[([^[\]\n]+)\]\]/gu;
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

function buildFieldRegexes() {
  const yes = uniq([fieldNames.yes, ...BUILTIN_YES]).map(escapeRe).join("|");
  const names = (key: (typeof NAMED_FIELDS)[number]) => recognizedFieldNames(key).map(escapeRe).join("|");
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
  };
}
buildFieldRegexes();

/** `[name::{{…}}]` of the field `key` in masked text; the placeholder is captured */
function placeholderFieldSrc(key: (typeof NAMED_FIELDS)[number]): string {
  return `\\s*\\[(?:${recognizedFieldNames(key).map(escapeRe).join("|")})::\\s*(${MASKED_SRC})\\s*\\]`;
}

/** Emoji shorthand: ⏫ means important, 🔺 means urgent, 📑 means shelved (optionally with variation selector U+FE0F) */
export const EMOJI_IMPORTANT = "⏫";
export const EMOJI_URGENT = "🔺";
export const EMOJI_SHELVED = "📑";
/** Emoji shorthand of a goal link: `🎯[[Ship v2]]` */
export const EMOJI_GOAL = "🎯";
const EMOJI_GOAL_RE = /\u{1F3AF}\uFE0F?\s*\[\[([^[\]]+)\]\]/gu;
const EMOJI_RE = { important: /\s*\u23EB\uFE0F?/gu, urgent: /\s*\u{1F53A}\uFE0F?/gu, shelved: /\s*\u{1F4D1}\uFE0F?/gu };
let emojiShorthands = false;

/**
 * When enabled, "important", "urgent" and "shelved" are written as ⏫ / 🔺 / 📑, otherwise as fields. Both forms are always recognized when reading,
 * so existing files need not be rewritten after changing the setting. "Days postponed" is always written as a field.
 */
// @tg: implements:: [[openspec:task-file-format#Emoji shorthands for priority]]
// @tg: implements:: [[openspec:task-file-format#Shelved marker]]
export function setEmojiShorthands(on: boolean) {
  emojiShorthands = on;
}

export function getEmojiShorthands(): boolean {
  return emojiShorthands;
}

/** Set the field names used when writing files (parsing also recognizes the built-in Chinese and English field names, see `recognizedFieldNames`) */
// @tg: implements:: [[openspec:task-file-format#Configurable field names]] {reviewed: "fp:1709932338f0"}
export function setFieldNames(names: FieldNames) {
  // Names saved before a field existed: the built-in name of the set with the same word for "yes"
  const base = BUILTIN_FIELD_NAMES.find((f) => f.yes === names.yes) ?? BUILTIN_FIELD_NAMES[1];
  fieldNames = { ...base, ...Object.fromEntries(Object.entries(names).filter(([, v]) => typeof v === "string" && v)) };
  buildFieldRegexes();
  setQueryFieldNames(fieldNames);
}

export function getFieldNames(): FieldNames {
  return { ...fieldNames };
}

/** Date emojis that can be selected for writing (see `DayEmoji`) */
export const DAY_EMOJIS: DayEmoji[] = ["📅", "⏳"];

/** The deadline emoji, written with the variation selector (Dataview reads it with and without) */
export const EMOJI_DEADLINE = "\u{1F5D3}\uFE0F";
/** An emoji (a regex fragment) and its value in masked text: a date or, for `⏰`, a time, or a placeholder */
const emojiValueRe = (emoji: string, value = "\\d{4}-\\d{1,2}-\\d{1,2}") => new RegExp(`${emoji}\\s*(${value}${NOT_CONTINUED_SRC}|${MASKED_VALUE_SRC})`, "u");
const VALUE_RE = {
  created: emojiValueRe("➕"),
  start: emojiValueRe("🛫"),
  // With or without the variation selector
  deadline: emojiValueRe("\\u{1F5D3}\\uFE0F?"),
  "📅": emojiValueRe("📅"),
  "⏳": emojiValueRe("⏳"),
  time: emojiValueRe("⏰", "\\d{1,2}:\\d{2}"),
  completed: emojiValueRe("✅"),
  failed: emojiValueRe("❌"),
};
/** `YYYY-M-D` as `YYYY-MM-DD` */
const normDate = (d: string) => {
  const p = d.split("-");
  return `${p[0]}-${p[1].padStart(2, "0")}-${p[2].padStart(2, "0")}`;
};

let dayEmoji: DayEmoji = "📅";

/** Set the date emoji used when writing files (both are recognized when parsing; the selected one takes precedence) */
// @tg: implements:: [[openspec:task-file-format#Selectable date emoji]]
export function setDayEmoji(e: DayEmoji) {
  dayEmoji = DAY_EMOJIS.includes(e) ? e : "📅";
}

export function getDayEmoji(): DayEmoji {
  return dayEmoji;
}

/** Whether to put a space between the emoji and the date when writing dates (`📅 2026-12-05` / `📅2026-12-05`); both forms are always recognized when parsing */
let insertSpaceAfterDateEmoji = true;

// @tg: implements:: [[openspec:task-file-format#Space after date emojis]]
export function setInsertSpaceAfterDateEmoji(space: boolean) {
  insertSpaceAfterDateEmoji = space;
}

export function getInsertSpaceAfterDateEmoji(): boolean {
  return insertSpaceAfterDateEmoji;
}

/** Subtask indentations that can be selected for writing (see `SubtaskIndent`) */
export const SUBTASK_INDENTS: SubtaskIndent[] = ["obsidian", "2-spaces", "4-spaces", "tab"];

const INDENT_TEXT: Record<Exclude<SubtaskIndent, "obsidian">, string> = { "2-spaces": "  ", "4-spaces": "    ", tab: "\t" };

let subtaskIndent: SubtaskIndent = DEFAULT_SETTINGS.subtaskIndent;

/** Set the indentation written before each subtask level; any indentation is recognized when parsing */
// @tg: implements:: [[openspec:task-file-format#Subtask indentation]]
export function setSubtaskIndent(indent: SubtaskIndent) {
  subtaskIndent = SUBTASK_INDENTS.includes(indent) ? indent : DEFAULT_SETTINGS.subtaskIndent;
}

export function getSubtaskIndent(): SubtaskIndent {
  return subtaskIndent;
}

let editorUsesTabs: () => boolean = () => true;

/** Set how to look up Obsidian's "Indent using tabs", which "Like Obsidian" follows; it is asked at each write */
export function setEditorUsesTabs(read: () => boolean) {
  editorUsesTabs = read;
}

/**
 * Whether Obsidian's editor indents with tabs ("Indent using tabs" in its Editor settings) rather than four spaces.
 * The public API has no way to read this: if the vault's `getConfig` is missing or fails, it is Obsidian's default, tabs.
 */
// @tg: implements:: [[decisions#Subtask indentation follows the editor]]
export function readUseTab(app: App): boolean {
  try {
    return (app.vault as unknown as { getConfig?(key: string): unknown }).getConfig?.("useTab") !== false;
  } catch {
    return true;
  }
}

/** The text written before each subtask level */
// @tg: implements:: [[openspec:task-file-format#Subtask indentation]]
function indentText(): string {
  return INDENT_TEXT[subtaskIndent === "obsidian" ? (editorUsesTabs() ? "tab" : "4-spaces") : subtaskIndent];
}

let _uidSeq = 1;
export function nextUid(): string {
  return `qx_${_uidSeq++}`;
}

export function blankNode(): TaskNode {
  return {
    title: "",
    status: " ",
    createdAt: null,
    startDate: null,
    due: null,
    deadline: null,
    time: null,
    repeat: null,
    important: false,
    urgent: false,
    shelved: false,
    proposed: false,
    completedAt: null,
    postponed: 0,
    order: null,
    estimate: 0,
    spent: 0,
    tags: [],
    note: [],
    blockedBy: [],
    waiting: [],
    since: null,
    goals: [],
    links: [],
    children: [],
    id: nextUid(),
  };
}

/** Split YAML frontmatter and body from the top of the text */
export function splitFrontmatter(text: string): { frontmatter: string; body: string } {
  const m = /^(---\r?\n[\s\S]*?\r?\n---\r?\n?)/.exec(text);
  if (!m) return { frontmatter: "", body: text };
  return { frontmatter: m[1], body: text.slice(m[1].length) };
}

/** Parsed frontmatter blocks, keyed by their raw text (`colorOf` / `iconOf` run for every row on every render) */
const parsedFrontmatter = new Map<string, Record<string, unknown>>();

/** Top-level properties of a raw frontmatter block (`---` … `---`); an empty object if there is none or it is not valid YAML */
export function parseFrontmatter(frontmatter: string): Record<string, unknown> {
  if (!frontmatter) return {};
  let parsed = parsedFrontmatter.get(frontmatter);
  if (!parsed) {
    const inner = frontmatter.replace(/^---\r?\n/, "").replace(/\r?\n?---\r?\n?$/, "");
    try {
      const value: unknown = parseYaml(inner);
      parsed = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
    } catch {
      parsed = {};
    }
    if (parsedFrontmatter.size > 500) parsedFrontmatter.clear();
    parsedFrontmatter.set(frontmatter, parsed);
  }
  return parsed;
}

/**
 * Set top-level properties in a raw frontmatter block by editing lines: an existing `<name>:` line gets the new value,
 * a missing property is appended before the closing `---`, and a missing block is created. Other lines stay byte for byte.
 * Values are written as given (quote them with `yamlScalar` where needed); an empty value leaves nothing after the colon.
 */
// @tg: implements:: [[openspec:task-lists#Writing the list appearance]] {reviewed: "fp:ea8d4f4da0c2"}
export function setFrontmatterProps(frontmatter: string, props: [name: string, value: string][]): string {
  const line = (name: string, value: string) => (value ? `${name}: ${value}` : `${name}:`);
  if (!frontmatter) return `---\n${props.map(([k, v]) => line(k, v)).join("\n")}\n---\n`;
  const eol = frontmatter.includes("\r\n") ? "\r\n" : "\n";
  const lines = frontmatter.replace(/\r?\n$/, "").split(/\r?\n/);
  const close = lines.length - 1; // the closing `---`
  const added: string[] = [];
  for (const [name, value] of props) {
    const re = new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[ \\t]*:(?:[ \\t]|$)`);
    const i = lines.findIndex((l, idx) => idx > 0 && idx < close && re.test(l));
    if (i >= 0) lines[i] = line(name, value);
    else added.push(line(name, value));
  }
  lines.splice(close, 0, ...added);
  return lines.join(eol) + eol;
}

/**
 * Remove top-level properties from a raw frontmatter block by dropping their `<name>:` lines; other lines stay byte for
 * byte. Returns "" when no line is left between the `---` lines.
 */
// @tg: implements:: [[openspec:list-figures#Figures in all lists]]
export function removeFrontmatterProps(frontmatter: string, names: readonly string[]): string {
  if (!frontmatter) return frontmatter;
  const eol = frontmatter.includes("\r\n") ? "\r\n" : "\n";
  const lines = frontmatter.replace(/\r?\n$/, "").split(/\r?\n/);
  const close = lines.length - 1;
  const res = names.map((name) => new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[ \\t]*:(?:[ \\t]|$)`));
  const kept = lines.filter((l, idx) => idx === 0 || idx === close || !res.some((re) => re.test(l)));
  if (kept.length === lines.length) return frontmatter;
  if (kept.length <= 2) return "";
  return kept.join(eol) + eol;
}

/** Names of the list figures, in the order they are added to a frontmatter block */
export const LIST_FIGURE_NAMES = ["tasks-open", "tasks-done", "tasks-progress", "tasks-next-due", "tasks-last-done"] as const;

/**
 * The list figures of a list from its top-level tasks, as `[name, value]` pairs in the order of `LIST_FIGURE_NAMES`:
 * open and completed tasks (failed tasks and subtasks are not counted), progress in percent, the earliest date of an
 * open task that is not shelved (the deadline of a deadline-only task) and the latest completion date ("" for no date). They do not depend on today's date.
 */
// @tg: implements:: [[openspec:list-figures#List figures]]
export function listFigures(tasks: TaskNode[]): [name: string, value: string][] {
  let open = 0;
  let done = 0;
  let nextDue = "";
  let lastDone = "";
  for (const t of tasks) {
    if (t.status === " ") {
      open++;
      const day = t.shelved ? null : planDate(t);
      if (day && (!nextDue || day < nextDue)) nextDue = day;
    } else if (t.status === "x") {
      done++;
      const d = t.completedAt?.slice(0, 10) ?? "";
      if (d > lastDone) lastDone = d;
    }
  }
  const progress = open + done ? Math.round((done * 100) / (open + done)) : 0;
  const values = [String(open), String(done), String(progress), nextDue, lastDone];
  return LIST_FIGURE_NAMES.map((name, i) => [name, values[i]]);
}

/** Whether a frontmatter line is the top-level `<name>:` line of one of `names` */
function isPropLine(line: string, names: string[]): boolean {
  return names.some((n) => new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[ \\t]*:(?:[ \\t]|$)`).test(line));
}

/**
 * Replace a top-level property of a raw frontmatter block, found under any of `names`, by `lines` (null: remove it).
 * The property's indented or `- ` lines go with it; the new lines take the place of the first line found, or are
 * appended before the closing `---`. Other lines stay byte for byte; a block left empty is removed, a missing one created.
 */
export function replaceFrontmatterProp(frontmatter: string, names: string[], lines: string[] | null): string {
  if (!frontmatter) return lines ? `---\n${lines.join("\n")}\n---\n` : "";
  const eol = frontmatter.includes("\r\n") ? "\r\n" : "\n";
  const all = frontmatter.replace(/\r?\n$/, "").split(/\r?\n/);
  const inner = all.slice(1, -1);
  const out: string[] = [];
  let at = -1;
  for (let i = 0; i < inner.length; i++) {
    if (!isPropLine(inner[i], names)) {
      out.push(inner[i]);
      continue;
    }
    if (at < 0) at = out.length;
    while (i + 1 < inner.length && /^(?:[ \t]|-[ \t]|-$)/.test(inner[i + 1])) i++;
  }
  if (lines) out.splice(at < 0 ? out.length : at, 0, ...lines);
  if (!out.length) return "";
  return ["---", ...out, "---"].join(eol) + eol;
}

/** A YAML scalar for a list color or icon: hex colors in double quotes (an unquoted `#` starts a comment), other values as they are */
export function yamlScalar(value: string): string {
  return value.startsWith("#") ? `"${value}"` : value;
}

const TASK_LINE_RE = /^(\s*)-(?=\s|\[|$)\s?(?:\[([ xX-])\]\s?)?(.*)$/;
/** Markdown horizontal rules (`---`, `- - -`, `***`, `___` etc.), which must not be parsed as tasks */
const THEMATIC_BREAK_RE = /^\s*([-*_])(?:[ \t]*\1){2,}[ \t]*$/;

/** Whether the line is a task/list item (excluding horizontal rules) */
// @tg: implements:: [[openspec:task-file-format#Task lines]]
export function isTaskLine(line: string): boolean {
  return !THEMATIC_BREAK_RE.test(line) && TASK_LINE_RE.test(line);
}

/**
 * Split a list file into frontmatter, the descriptive text before the first task, and the task section;
 * taskLineOffset is the line number (0-based) of the task section's first line within the whole file.
 */
// @tg: implements:: [[openspec:task-file-format#List file layout]]
export function splitListFile(text: string): { frontmatter: string; preamble: string; taskText: string; taskLineOffset: number } {
  const { frontmatter, body: afterFm } = splitFrontmatter(text);
  const body = afterFm.replace(/^\s*#.*\r?\n?/, "");
  // Preserve plain descriptions/level-2 headings before the first task line, so plugin writes don't accidentally delete user notes
  const bodyLines = body.split(/\r?\n/);
  const firstTaskIdx = firstTaskLine(bodyLines);
  const preamble = firstTaskIdx > 0 ? bodyLines.slice(0, firstTaskIdx).join("\n").trim() : firstTaskIdx < 0 ? body.trim() : "";
  const taskText = firstTaskIdx >= 0 ? bodyLines.slice(firstTaskIdx).join("\n") : "";
  const bodyStartLine = (text.slice(0, text.length - body.length).match(/\n/g) || []).length;
  return { frontmatter, preamble, taskText, taskLineOffset: bodyStartLine + Math.max(firstTaskIdx, 0) };
}


/** Whether `field` (`[name::value]`) has a name the plugin knows and a value that field accepts */
// @tg: implements:: [[openspec:task-file-format#Unknown fields are kept whole]]
function isReadField(field: string): boolean {
  if (isMaskedPlaceholder(field.slice(field.indexOf("::") + 2, -1))) {
    return NAMED_FIELDS.some((k) => new RegExp(`^${placeholderFieldSrc(k)}$`, "iu").test(field));
  }
  const key = (Object.keys(fieldRe) as (keyof typeof fieldRe)[]).find((k) => field.replace(fieldRe[k], "") === "");
  if (!key) return false;
  if (key === "goal") return readGoalLinks(field).links.length > 0;
  if (key === "estimate" || key === "spent") return parseDuration(field.slice(field.indexOf("::") + 2, -1)) !== null;
  return true;
}

/** Parse `- [ ] title #tag 📅 2026-12-05 ⏰ 09:30 🔁 every month [重要::是] ✅ 2026-12-05` */
// @tg: implements:: [[openspec:task-file-format#Task lines]] {reviewed: "fp:4f1683a0964f"}
// @tg: implements:: [[openspec:task-file-format#Date attributes in a task line]] {reviewed: "fp:4f1683a0964f"}
// @tg: implements:: [[openspec:task-file-format#Status and field attributes]] {reviewed: "fp:4f1683a0964f"}
// @tg: implements:: [[openspec:task-file-format#Attribute value formats]] {reviewed: "fp:4f1683a0964f"}
// @tg: implements:: [[openspec:task-file-format#Repeat rule syntax]] {reviewed: "fp:4f1683a0964f"}
// @tg: implements:: [[openspec:task-file-format#Block ids at the end of task lines]]
// @tg: implements:: [[openspec:task-dependencies#Blocked-by links in a task line]] {reviewed: "fp:0ed15f9d74aa"}
// @tg: implements:: [[openspec:waiting-for#Waiting fields in a task line]] {reviewed: "fp:0ed15f9d74aa"}
// @tg: implements:: [[decisions#Blockers as Obsidian block links]] {reviewed: "fp:0ed15f9d74aa"}
// @tg: implements:: [[decisions#Two written forms of blockers]] {reviewed: "fp:0ed15f9d74aa"}
// @tg: implements:: [[decisions#Waiting is a field, not a status]] {reviewed: "fp:0ed15f9d74aa"}
// @tg: implements:: [[openspec:task-file-format#Time fields]] {confidence: partial}
// @tg: implements:: [[decisions#Time fields as inline fields]]
// @tg: implements:: [[openspec:task-file-format#Proposed time marker]]
// @tg: implements:: [[openspec:task-file-format#Deadline attribute]]
// @tg: implements:: [[openspec:task-file-format#Selectable date emoji]]
// @tg: implements:: [[decisions#Deadline as a second date with its own emoji]]
// @tg: implements:: [[decisions#Due emoji beside the scheduled emoji is the deadline]]
// @tg: implements:: [[openspec:task-file-format#Unknown fields are kept whole]]
// @tg: implements:: [[openspec:task-file-format#Links are kept whole]]
// @tg: implements:: [[openspec:task-file-format#Template placeholders]]
// @tg: implements:: [[decisions#Placeholders are kept beside the values]]
export function parseTaskLine(line: string): TaskNode | null {
  if (THEMATIC_BREAK_RE.test(line)) return null;
  const m = TASK_LINE_RE.exec(line);
  if (!m) return null;
  const node = blankNode();
  const placeholders: Placeholders = {};
  const st = m[2] || " ";
  node.status = st === "x" || st === "X" ? "x" : st === "-" ? "-" : " ";
  let rest = m[3];
  // A block id ends the line in Obsidian: take it off first, so no attribute (e.g. a custom repeat rule) takes it in
  const trailingBlock = /(?:^|\s)\^([A-Za-z0-9-]+)\s*$/.exec(rest);
  if (trailingBlock) {
    node.blockId = trailingBlock[1];
    rest = rest.slice(0, trailingBlock.index);
  }

  // Template placeholders before everything else: whatever `{{…}}` holds is no attribute, link or bracket
  const templates = maskPlaceholders(rest);
  rest = templates.masked;

  // Links keep their form, so they can still be values, but nothing is read from inside them
  const inLinks = hideInLinks(rest);
  rest = inLinks.masked;
  const unmask = (s: string) => templates.unmask(inLinks.unmask(s));

  // Fields that are not read below stay in the title as they are: hide them, so no attribute is read from inside them
  const fields = maskFields(rest, { visible: isReadField });
  rest = fields.masked;

  /** Take the first match of `re` with a placeholder as its first group out of the line, as the value of `key` */
  const takePlaceholder = (key: PlaceholderKey, re: RegExp) => {
    const found = placeholders[key] ? null : re.exec(rest);
    if (!found) return;
    placeholders[key] = templates.unmask(found[1] ?? found[2]);
    rest = rest.slice(0, found.index) + " " + rest.slice(found.index + found[0].length);
  };
  const takePlaceholderField = (key: PlaceholderKey, field: (typeof NAMED_FIELDS)[number], emoji?: string) => {
    if (!templates.masked.includes("{{")) return;
    takePlaceholder(key, new RegExp(placeholderFieldSrc(field) + (emoji ? `|${emoji}\\uFE0F?\\s*(${MASKED_VALUE_SRC})` : ""), "iu"));
  };
  // Attributes with several values: a placeholder can stand beside them, and a plain name would take it in
  takePlaceholderField("goals", "goal", "\\u{1F3AF}");
  takePlaceholderField("blockedBy", "blockedBy", "\\u26D4");
  takePlaceholderField("waiting", "waiting");
  takePlaceholderField("source", "source", "\\u21AA");
  takePlaceholderField("link", "link", EMOJI_LINK);

  // Goal links first: no other attribute (a custom repeat rule) takes them in, and text inside a link is never a tag
  const goals = readGoalLinks(rest, inLinks.unmask);
  node.goals = goals.links;
  rest = goals.rest;

  // Links next, for the same reasons; an address may also hold text that looks like a tag
  const links = readTaskLinks(rest);
  rest = links.rest;

  const stripped = (re: RegExp) => {
    const before = rest;
    rest = rest.replace(re, "");
    return rest !== before;
  };
  node.important = stripped(fieldRe.important);
  node.urgent = stripped(fieldRe.urgent);
  if (stripped(EMOJI_RE.important)) node.important = true;
  if (stripped(EMOJI_RE.urgent)) node.urgent = true;
  node.shelved = stripped(fieldRe.shelved);
  if (stripped(EMOJI_RE.shelved)) node.shelved = true;
  node.proposed = stripped(fieldRe.proposed);

  const pm = fieldRe.postponed.exec(rest);
  if (pm) {
    node.postponed = Number(pm[1]) || 0;
    rest = rest.replace(pm[0], "");
  }

  const om = fieldRe.order.exec(rest);
  if (om) {
    const n = Number(om[1]);
    node.order = Number.isFinite(n) ? n : null;
    rest = rest.replace(om[0], "");
  }

  // Time fields: the first field whose value is a duration; a field with any other value stays in the title
  for (const key of ["estimate", "spent"] as const) {
    const time = readTimeField(rest, key);
    if (!time) continue;
    node[key] = time.minutes;
    rest = time.rest;
  }

  /** Take an emoji's value out of the line, for `key`: a date or time, or a placeholder. Whether there was one */
  const takeValue = (key: "createdAt" | "startDate" | "deadline" | "due" | "time" | "completedAt", re: RegExp): boolean => {
    const found = re.exec(rest);
    if (!found) return false;
    if (isMaskedPlaceholder(found[1])) placeholders[key] = templates.unmask(found[1]);
    else node[key] = key === "time" ? found[1].padStart(5, "0") : normDate(found[1]);
    rest = rest.replace(found[0], "");
    return true;
  };
  takeValue("createdAt", VALUE_RE.created);
  takeValue("startDate", VALUE_RE.start);
  // The deadline: the first `🗓️` date (with or without the variation selector); a second one stays in the title
  const hasDeadline = takeValue("deadline", VALUE_RE.deadline);

  // Prefer the selected date emoji, falling back to the other; if both appear, the other is kept verbatim in the title so it isn't lost on write-back
  const selected = takeValue("due", VALUE_RE[dayEmoji]);
  if (!selected) takeValue("due", VALUE_RE[DAY_EMOJIS.find((e) => e !== dayEmoji)!]);
  // With `⏳` selected, a `📅` beside the `⏳` date is the deadline the Tasks plugin wrote in place of `🗓️`
  if (selected && dayEmoji === "⏳" && !hasDeadline) takeValue("deadline", VALUE_RE["📅"]);

  takeValue("time", VALUE_RE.time);
  // The proposed marker only means something with a time
  if (!node.time && !placeholders.time) node.proposed = false;

  // Fields with one value: a placeholder beside a real value stays in the title
  for (const key of ["important", "urgent", "shelved", "proposed", "postponed", "order", "estimate", "spent"] as const) {
    if (key === "order" ? node.order === null : !node[key]) takePlaceholderField(key, key);
  }

  // A standard rule takes in the continuations the Tasks plugin knows (`on the 15th`, `when done`); other words after it are title text
  let standard = false;
  for (const mark of rest.matchAll(/🔁\s*/gu)) {
    const ruleAt = mark.index + mark[0].length;
    const rule = leadingRepeatRule(rest.slice(ruleAt), line);
    if (!rule) continue;
    node.repeat = rule.text;
    rest = rest.slice(0, mark.index) + rest.slice(ruleAt + rule.text.length);
    standard = true;
    break;
  }
  if (!standard) {
    // A custom rule runs up to the next attribute marker or tag; the tag stays in the line to be read as a tag
    const rmFallback = /🔁\s*([^📅⏳🗓🛫⏰✅❌⛔[]+)/u.exec(rest);
    if (rmFallback) {
      const tagAt = firstTagIndex(rmFallback[1]);
      const rule = tagAt < 0 ? rmFallback[1] : rmFallback[1].slice(0, tagAt);
      const tail = tagAt < 0 ? "" : rmFallback[1].slice(tagAt);
      if (isMaskedPlaceholder(rule)) placeholders.repeat = templates.unmask(rule.trim());
      else node.repeat = unmask(rule.trim());
      rest = rest.slice(0, rmFallback.index) + " " + tail + rest.slice(rmFallback.index + rmFallback[0].length);
    }
  }

  const blockers = readBlockers(rest);
  node.blockedBy = blockers.links;
  rest = blockers.rest;

  const waiting = readWaiting(blockers.rest);
  if (waiting.people.length) {
    node.waiting = waiting.people;
    if (waiting.since) node.since = waiting.since;
    rest = waiting.rest;
  }

  if (!node.since && (node.waiting.length || placeholders.waiting)) takePlaceholderField("since", "since");

  takeValue("completedAt", VALUE_RE.completed);
  takeValue("completedAt", VALUE_RE.failed);

  // Parse native Obsidian #tags (triggered by a space or line start; doesn't affect [[note#section]])
  const tags: string[] = [];
  rest = extractTags(rest, tags);
  node.tags = tags;

  node.title = rest.replace(/\s+/g, " ").trim();
  // A line whose attributes were written after the block id (by earlier versions) has it at the end of the title:
  // read it the same way, so the next save moves it back to the end of the line
  const block = node.blockId ? null : /(?:^|\s)\^([A-Za-z0-9-]+)$/.exec(node.title);
  if (block) {
    node.blockId = block[1];
    node.title = node.title.slice(0, block.index).trim();
  }
  node.title = fields.unmask(node.title);
  // A task that has nothing but links is titled with them, so it never shows without a title
  if (!node.title && links.text) node.title = links.text;
  else node.links = links.links;

  node.title = unmask(node.title);
  node.goals = node.goals.map(templates.unmask);
  node.blockedBy = node.blockedBy.map(unmask);
  node.waiting = node.waiting.map(unmask);
  for (const l of node.links) l.target = unmask(l.target);
  if (Object.keys(placeholders).length) node.placeholders = placeholders;
  return node;
}

/** The first `[estimate::…]` or `[spent::…]` field whose value is a duration, and the text without it; null for none */
function readTimeField(text: string, key: "estimate" | "spent"): { minutes: number; rest: string } | null {
  for (const m of text.matchAll(fieldRe[key])) {
    const minutes = parseDuration(m[1]);
    if (minutes !== null) return { minutes, rest: text.slice(0, m.index) + text.slice(m.index + m[0].length) };
  }
  return null;
}

/**
 * Blockers: `[blockedBy::[[a]], [[b]]]` fields and `⛔[[a]]` links, in both forms on one line; a link named twice counts
 * once. A `⛔` not followed by a link (the Tasks plugin's `⛔ abc123`) stays in the title
 */
function readBlockers(text: string): { links: string[]; rest: string } {
  const links: string[] = [];
  const rest = text
    .replace(fieldRe.blockedBy, (_all, value: string) => {
      for (const part of splitFieldList(value)) {
        const inner = wikilinkInner(part);
        if (inner) links.push(inner);
      }
      return "";
    })
    .replace(BLOCKER_EMOJI_RE, (_all, inner: string) => {
      links.push(inner);
      return "";
    });
  return { links: uniq(links), rest };
}

/**
 * Waiting: a field naming at least one person; the since date only next to it, so fields of the user's own with these
 * names stay
 */
function readWaiting(text: string): { people: string[]; since: string | null; rest: string } {
  const wm = fieldRe.waiting.exec(text);
  const people = wm ? splitFieldList(wm[1]) : [];
  if (!wm || !people.length) return { people: [], since: null, rest: text };
  const rest = text.replace(wm[0], "");
  const sm = fieldRe.since.exec(rest);
  return {
    people: uniq(people.map((p) => (wikilinkInner(p) !== null ? `[[${wikilinkInner(p)}]]` : p))),
    since: sm ? normDate(sm[1]) : null,
    rest: sm ? rest.replace(sm[0], "") : rest,
  };
}

/**
 * The estimate, people, blockers and links written in a text as in a task line, and the text without them (for quick
 * add). The text has its template placeholders masked, and so have the values
 */
// @tg: implements:: [[openspec:quick-add-parsing#Estimate, people, blockers and links]]
export function takeWrittenFields(text: string): { fields: QuickFields; rest: string } {
  // Nothing is read from inside the other fields; a placeholder alone is read as a value from the written line only
  const { masked, unmask } = hideInLinks(text);
  const others = maskFields(masked, { visible: (f) => isReadField(f) && !isMaskedPlaceholder(f.slice(f.indexOf("::") + 2, -1)) });
  const { links, rest: a } = readTaskLinks(others.masked);
  const estimate = readTimeField(a, "estimate");
  const blockers = readBlockers(estimate?.rest ?? a);
  const waiting = readWaiting(blockers.rest);
  return {
    fields: {
      ...noFields(),
      estimate: estimate?.minutes ?? 0,
      waiting: waiting.people.map(unmask),
      since: waiting.since,
      blockedBy: blockers.links.map(unmask),
      links: links.map(({ type, target }) => ({ type, target: unmask(target) })),
    },
    rest: unmask(others.unmask(waiting.rest)),
  };
}

/** Give a new task what quick add recognized in its text besides dates, priority and tags */
// @tg: implements:: [[openspec:quick-add-parsing#Estimate, people, blockers and links]]
export function applyQuickFields(t: TaskNode, f: QuickFields) {
  if (f.estimate) t.estimate = f.estimate;
  if (f.waiting.length) {
    t.waiting = uniq([...(t.waiting ?? []), ...f.waiting]);
    t.since = f.since ?? t.since ?? today();
  }
  if (f.blockedBy.length) t.blockedBy = uniq([...(t.blockedBy ?? []), ...f.blockedBy]);
  for (const { type, target } of f.links) if (!t.links.some((l) => l.target === target)) t.links.push({ type, target, after: [] });
}

/**
 * Take the links (`[link::[[A]], https://…]` and `🔗[[A]]`) and the source links (`[source::[[A]]]` and `↪️[[A]]`) out
 * of a task line, source links first; a link written twice counts once, also as both types (then as a source link)
 */
// @tg: implements:: [[openspec:task-links#Links in a task line]]
function readTaskLinks(text: string): { links: TaskLink[]; rest: string; text: string } {
  const links: TaskLink[] = [];
  const seen = new Set<string>();
  let taken = "";
  let rest = text;
  for (const type of ["source", "link"] as const) {
    rest = rest.replace(fieldRe[type], (all, list: string | undefined, single: string | undefined) => {
      for (const target of linksIn(list ?? single ?? "")) {
        if (seen.has(target)) continue;
        seen.add(target);
        links.push({ type, target, after: [] });
      }
      taken += all;
      return " ";
    });
  }
  return { links, rest, text: taken.trim() };
}

/** The links of a line that is a list item without a checkbox and with nothing but links; null for other lines */
// @tg: implements:: [[openspec:task-links#Links among subtasks]] {reviewed: "fp:3d417199cb1f"}
function parseLinkLine(line: string): TaskLink[] | null {
  const m = /^\s*-\s+(?!\[[ xX-]\](?:\s|$))(.*)$/.exec(line);
  if (!m) return null;
  const { masked, unmask } = maskPlaceholders(m[1]);
  const { links, rest } = readTaskLinks(masked);
  return links.length && !rest.trim() ? links.map((l) => ({ ...l, target: unmask(l.target) })) : null;
}

/**
 * The written form of these links: per type, source links first, one field, or one `↪️` or `🔗` per link with emoji
 * shorthands
 */
// @tg: implements:: [[openspec:task-links#Links in a task line]]
function linkText(links: TaskLink[]): string {
  const parts: string[] = [];
  for (const type of ["source", "link"] as const) {
    const own = links.filter((l) => l.type === type);
    if (!own.length) continue;
    const emoji = type === "source" ? EMOJI_SOURCE : EMOJI_LINK;
    parts.push(emojiShorthands ? own.map((l) => `${emoji}${l.target}`).join(" ") : `[${fieldNames[type]}::${own.map((l) => l.target).join(", ")}]`);
  }
  return parts.join(" ");
}

/**
 * Take the goal links out of the rest of a task line: goal fields (`[goal::[[Ship v2]]]`, several links separated by
 * commas, or a plain name) and emoji shorthands (`🎯[[Ship v2]]`), in the order they appear. A second link to the same
 * note is dropped; a field without a value stays in the line.
 */
// @tg: implements:: [[openspec:task-file-format#Goal field]]
// @tg: implements:: [[openspec:task-file-format#Goal emoji shorthand]]
function readGoalLinks(text: string, unmask: (s: string) => string = (s) => s): { links: string[]; rest: string } {
  const found: { index: number; length: number; links: string[] }[] = [];
  for (const m of text.matchAll(fieldRe.goal)) {
    const value = m[1];
    // A second placeholder of the line: no name of a goal
    if (isMaskedPlaceholder(value)) continue;
    let links: string[];
    if (value.includes("[[")) {
      if (value.replace(/\[\[[^[\]]*\]\]/g, "").replace(/[\s,，]/g, "")) continue;
      links = [...value.matchAll(/\[\[([^[\]]*)\]\]/g)].map((x) => x[1].trim()).filter(Boolean);
    } else {
      links = value.trim() ? [value.trim()] : [];
    }
    if (links.length) found.push({ index: m.index!, length: m[0].length, links });
  }
  for (const m of text.matchAll(EMOJI_GOAL_RE)) {
    if (found.some((f) => m.index! >= f.index && m.index! < f.index + f.length)) continue;
    if (m[1].trim()) found.push({ index: m.index!, length: m[0].length, links: [m[1].trim()] });
  }
  if (!found.length) return { links: [], rest: text };
  found.sort((a, b) => a.index - b.index);
  const links: string[] = [];
  const seen = new Set<string>();
  for (const f of found) {
    for (const l of f.links.map((x) => unmask(x).trim())) {
      const key = goalLinkPath(l).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      links.push(l);
    }
  }
  let rest = text;
  for (const f of [...found].reverse()) rest = rest.slice(0, f.index) + " " + rest.slice(f.index + f.length);
  return { links, rest };
}

/**
 * Write a task's note lines as `> ` lines with the given indentation. An empty note line is written as an empty line,
 * so the blocks around it stay apart, except inside code, where it is written as `>`. A callout that follows other
 * note text starts a new quote, so it stays a callout.
 */
// @tg: implements:: [[openspec:task-file-format#Subtasks and note lines]]
function noteLines(note: string[], indent: string): string[] {
  const out: string[] = [];
  let fence: Fence | null = null;
  note.forEach((n, i) => {
    if (fence) {
      out.push(n ? `${indent}> ${n}` : `${indent}>`);
      if (fenceCloses(n, fence)) fence = null;
      return;
    }
    if (!n) {
      const prev = note[i - 1];
      const next = note.slice(i + 1).find((x) => x);
      const inIndentedCode = !!prev && !!next && indentWidth(prev) >= 4 && indentWidth(next) >= 4;
      out.push(inIndentedCode ? `${indent}>` : "");
      return;
    }
    if (i > 0 && note[i - 1] && CALLOUT_RE.test(n)) out.push("");
    out.push(`${indent}> ${n}`);
    fence = fenceOpen(n);
  });
  return out;
}

// @tg: implements:: [[openspec:task-file-format#Writing task lines]] {reviewed: "fp:8aeab2ca4022"}
// @tg: implements:: [[openspec:task-file-format#Goal field]]
// @tg: implements:: [[openspec:task-file-format#Goal emoji shorthand]]
// @tg: implements:: [[openspec:task-file-format#Block ids at the end of task lines]]
// @tg: implements:: [[openspec:task-file-format#Subtask indentation]]
// @tg: implements:: [[openspec:task-dependencies#Writing blocked-by links]] {reviewed: "fp:6277ba992c08"}
// @tg: implements:: [[openspec:waiting-for#Waiting fields in a task line]] {reviewed: "fp:6277ba992c08"}
// @tg: implements:: [[openspec:task-file-format#Proposed time marker]]
// @tg: implements:: [[openspec:task-links#Links among subtasks]]
// @tg: implements:: [[openspec:task-file-format#Deadline attribute]]
// @tg: implements:: [[decisions#The date follows the date emoji next to a deadline]]
export function serializeTask(t: TaskNode, indent = 0): string {
  const unit = indentText();
  const pad = unit.repeat(indent);
  // Links before all subtasks fit on the task line; as soon as one follows a subtask, each is a line of its own
  const items = taskItems(t);
  const firstSub = items.findIndex((it) => it.sub);
  const mixed = firstSub >= 0 && items.slice(firstSub).some((it) => it.link);
  let s = `${pad}- [${t.status}] ${t.title}`;
  if (t.tags && t.tags.length) {
    for (const tag of t.tags) s += ` #${tag}`;
  }
  const date = (emoji: string, value: string) => ` ${emoji}${insertSpaceAfterDateEmoji ? " " : ""}${value}`;
  const ph = t.placeholders ?? {};
  /** A placeholder as the value of a field, unless the attribute has a value; `emoji` instead of a name with shorthands on */
  const field = (key: PlaceholderKey, name: string, isSet = false, emoji?: string) => {
    if (ph[key] && !isSet) s += emoji && emojiShorthands ? ` ${emoji}${ph[key]}` : ` [${name}::${ph[key]}]`;
  };
  const dateOf = (key: "createdAt" | "startDate" | "due" | "deadline" | "time" | "completedAt", emoji: string) => {
    const value = t[key] || ph[key];
    if (value) s += date(emoji, value);
  };
  dateOf("createdAt", "➕");
  dateOf("startDate", "🛫");
  dateOf("due", dayEmoji);
  dateOf("deadline", EMOJI_DEADLINE);
  dateOf("time", "⏰");
  if (t.repeat || ph.repeat) s += ` 🔁 ${t.repeat || ph.repeat}`;
  if (t.important) s += emojiShorthands ? ` ${EMOJI_IMPORTANT}` : ` [${fieldNames.important}::${fieldNames.yes}]`;
  field("important", fieldNames.important, t.important);
  if (t.urgent) s += emojiShorthands ? ` ${EMOJI_URGENT}` : ` [${fieldNames.urgent}::${fieldNames.yes}]`;
  field("urgent", fieldNames.urgent, t.urgent);
  if (t.shelved) s += emojiShorthands ? ` ${EMOJI_SHELVED}` : ` [${fieldNames.shelved}::${fieldNames.yes}]`;
  field("shelved", fieldNames.shelved, t.shelved);
  // No emoji form: always a field, and only with a time
  if (t.proposed && (t.time || ph.time)) s += ` [${fieldNames.proposed}::${fieldNames.yes}]`;
  field("proposed", fieldNames.proposed, t.proposed);
  if (t.postponed > 0) s += ` [${fieldNames.postponed}::${t.postponed}]`;
  field("postponed", fieldNames.postponed, t.postponed > 0);
  if (t.order !== null && t.order !== undefined) s += ` [${fieldNames.order}::${t.order}]`;
  field("order", fieldNames.order, t.order !== null && t.order !== undefined);
  for (const g of t.goals || []) s += emojiShorthands ? ` ${EMOJI_GOAL}[[${g}]]` : ` [${fieldNames.goal}::[[${g}]]]`;
  field("goals", fieldNames.goal, false, EMOJI_GOAL);
  if (t.blockedBy?.length) {
    s += emojiShorthands ? t.blockedBy.map((l) => ` ${EMOJI_BLOCKED_BY}[[${l}]]`).join("") : ` [${fieldNames.blockedBy}::${t.blockedBy.map((l) => `[[${l}]]`).join(", ")}]`;
  }
  field("blockedBy", fieldNames.blockedBy, false, EMOJI_BLOCKED_BY);
  field("waiting", fieldNames.waiting);
  if (t.waiting?.length) {
    s += ` [${fieldNames.waiting}::${t.waiting.join(", ")}]`;
    if (t.since) s += ` [${fieldNames.since}::${t.since}]`;
  }
  if (t.waiting?.length || ph.waiting) field("since", fieldNames.since, !!t.since);
  if (t.estimate > 0) s += ` [${fieldNames.estimate}::${formatDuration(t.estimate)}]`;
  field("estimate", fieldNames.estimate, t.estimate > 0);
  if (t.spent > 0) s += ` [${fieldNames.spent}::${formatDuration(t.spent)}]`;
  field("spent", fieldNames.spent, t.spent > 0);
  field("source", fieldNames.source, false, EMOJI_SOURCE);
  field("link", fieldNames.link, false, EMOJI_LINK);
  if (t.links?.length && !mixed) s += ` ${linkText(items.flatMap((it) => it.link ?? []))}`;
  dateOf("completedAt", t.status === "-" ? "❌" : "✅");
  if (t.blockId) s += ` ^${t.blockId}`;
  const lines = [s];
  lines.push(...noteLines(t.note, `${pad}  `));
  for (const it of items) {
    if (it.sub) lines.push(serializeTask(it.sub, indent + 1));
    else if (mixed) lines.push(`${pad}${unit}- ${linkText([it.link])}`);
  }
  return lines.join("\n");
}

/**
 * A copy of a task and its subtasks without what belongs to the original's identity and history: the block id, the
 * postponed counter, the manual order and the created date. New ids are given to the copies.
 */
// @tg: implements:: [[openspec:task-clipboard#Clipboard text of tasks]]
export function copyForClipboard(t: TaskNode): TaskNode {
  const children = t.children.map(copyForClipboard);
  const copy = { ...t };
  dropPlaceholders(copy, ["postponed", "order", "createdAt"]);
  return {
    ...t,
    id: nextUid(),
    blockId: undefined,
    postponed: 0,
    order: null,
    createdAt: null,
    placeholders: copy.placeholders,
    tags: [...t.tags],
    note: [...t.note],
    links: copyLinks(t, children),
    children,
  };
}

/**
 * The copy "Duplicate" makes of a task and its subtasks: what the user planned stays (title, tags, note, dates, time,
 * repeat rule, flags, shelf mark, day order, estimate, blockers, people waited for, goals and links), what records the
 * original's history goes (status, completion date, postponed counter, time spent, created date and block id). New ids
 * are given to the copies; the created date is set by the caller, as for a new task.
 */
// @tg: implements:: [[openspec:task-operations#Duplicating tasks]]
export function copyForDuplicate(t: TaskNode): TaskNode {
  const children = t.children.map(copyForDuplicate);
  const copy = { ...t };
  dropPlaceholders(copy, ["postponed", "createdAt", "completedAt", "spent"]);
  return {
    ...t,
    id: nextUid(),
    blockId: undefined,
    status: " ",
    completedAt: null,
    postponed: 0,
    spent: 0,
    createdAt: null,
    placeholders: copy.placeholders,
    tags: [...t.tags],
    note: [...t.note],
    blockedBy: [...t.blockedBy],
    waiting: [...t.waiting],
    goals: [...(t.goals ?? [])],
    links: copyLinks(t, children),
    children,
  };
}

/**
 * The text the plugin puts on the clipboard for these tasks: each as the lines of a list file, with its note lines and
 * subtasks, the tasks themselves not indented, without block ids, postponed counters, manual orders and created dates
 */
// @tg: implements:: [[openspec:task-clipboard#Clipboard text of tasks]]
export function clipboardText(tasks: TaskNode[]): string {
  return tasks.map((t) => serializeTask(copyForClipboard(t))).join("\n");
}

/** A line of the clipboard that starts a task: a list item with a checkbox */
const CHECKBOX_LINE_RE = /^[-*+] \[[ xX-]\](?:\s|$)/;

/**
 * The tasks in clipboard text, or null when it holds no task lines: every line that is not indented and not empty must
 * be a task line with a checkbox. Indented lines are the subtasks and note lines of the task above them, as in a list
 * file. Block ids are dropped, so a pasted task never takes the id of another one.
 */
// @tg: implements:: [[openspec:task-clipboard#Pasting task lines from outside]]
export function parseClipboardTasks(text: string): TaskNode[] | null {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const top = lines.filter((l) => l.trim() && !/^[\t ]/.test(l));
  if (!top.length || !top.every((l) => CHECKBOX_LINE_RE.test(l))) return null;
  const { tasks } = parseTaskSection(lines.join("\n"));
  if (!tasks.length) return null;
  walkTasks(tasks, (t) => {
    t.blockId = undefined;
  });
  return tasks;
}

// ---------- Markdown block structure (CommonMark list items, code blocks, blank lines) ----------

/** Width of a line's leading whitespace; tabs count as two spaces */
function indentWidth(line: string): number {
  const m = /^[\t ]*/.exec(line);
  return m ? m[0].replace(/\t/g, "  ").length : 0;
}

/** Remove up to `cols` columns of leading whitespace (tabs count as two spaces), keeping deeper indentation */
function dedent(line: string, cols: number): string {
  const ws = /^[\t ]*/.exec(line)![0];
  const width = ws.replace(/\t/g, "  ").length;
  return " ".repeat(Math.max(0, width - cols)) + line.slice(ws.length);
}

const isBlank = (line: string) => !line.trim();

interface Fence {
  char: string;
  len: number;
}

/** The opening line of a fenced code block (up to three spaces of indentation) */
function fenceOpen(line: string): Fence | null {
  const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
  if (!m || (m[1][0] === "`" && m[2].includes("`"))) return null;
  return { char: m[1][0], len: m[1].length };
}

function fenceCloses(line: string, f: Fence): boolean {
  const m = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
  return !!m && m[1][0] === f.char && m[1].length >= f.len;
}

const ATX_HEADING_RE = /^ {0,3}#{1,6}(?:[ \t]|$)/;
/** The start of a CommonMark HTML block that can interrupt a paragraph (kinds 1 to 6) */
const HTML_BLOCK_START_RE =
  /^ {0,3}(?:<(?:script|pre|style|textarea)(?:[\s>]|$)|<!--|<\?|<![A-Za-z]|<!\[CDATA\[|<\/?(?:address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul)(?:[\s/>]|$))/i;
/** The first line of an Obsidian callout, e.g. `[!TIP]` or `[!warning]- Title` (inside a quote) */
const CALLOUT_RE = /^\[![^\]\s]+\][+-]?(?:\s|$)/;
const LIST_MARKER_RE = /^\s*(?:[-+*]|\d{1,9}[.)])(?:[ \t]|$)/;

/** Whether a line can continue the paragraph above it lazily (a CommonMark lazy continuation line) */
function canContinueLazily(line: string): boolean {
  return (
    !THEMATIC_BREAK_RE.test(line) &&
    !ATX_HEADING_RE.test(line) &&
    !fenceOpen(line.trimStart()) &&
    !/^\s*>/.test(line) &&
    !LIST_MARKER_RE.test(line) &&
    !HTML_BLOCK_START_RE.test(line.trimStart())
  );
}

/** Whether a line is paragraph text that a lazy continuation line can continue */
function isParagraphText(line: string): boolean {
  return !isBlank(line) && !THEMATIC_BREAK_RE.test(line) && !ATX_HEADING_RE.test(line) && !fenceOpen(line);
}

/**
 * Collapse each run of empty lines into one, except inside fenced code blocks and between two lines of an
 * indented code block (indented by four or more spaces).
 */
// @tg: implements:: [[openspec:task-file-format#Repeated empty lines are collapsed]]
export function collapseBlankLines(lines: string[]): string[] {
  const out: string[] = [];
  let fence: Fence | null = null;
  const nextNonBlank = (i: number) => {
    for (let j = i + 1; j < lines.length; j++) if (!isBlank(lines[j])) return lines[j];
    return null;
  };
  let prevNonBlank: string | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (fence) {
      out.push(line);
      if (fenceCloses(line, fence)) fence = null;
      continue;
    }
    if (isBlank(line)) {
      if (out.length && isBlank(out[out.length - 1])) {
        const next = nextNonBlank(i);
        const inIndentedCode = prevNonBlank !== null && next !== null && indentWidth(prevNonBlank) >= 4 && indentWidth(next) >= 4;
        if (!inIndentedCode) continue;
      }
      out.push(line);
      continue;
    }
    fence = fenceOpen(line);
    prevNonBlank = line;
    out.push(line);
  }
  return out;
}

/**
 * A note's lines as they are stored: each run of empty lines kept as one empty line (outside code), none at
 * either end, and lines of only whitespace outside code made empty
 */
// @tg: implements:: [[openspec:task-file-format#Subtasks and note lines]]
export function normalizeNoteLines(lines: string[]): string[] {
  let fence: Fence | null = null;
  const plain = lines.map((line) => {
    if (fence) {
      if (fenceCloses(line, fence)) fence = null;
      return line;
    }
    fence = fenceOpen(line);
    return isBlank(line) ? "" : line;
  });
  return trimBlankLines(collapseBlankLines(plain));
}

/**
 * Add what the user wrote on completing or failing a task: a single line goes to the end of the title
 * (`Call Anna -> no answer`), several lines become a paragraph of their own at the end of the task's note, starting with
 * `✅`, or with `❌` if the task failed
 */
// @tg: implements:: [[openspec:task-operations#Completing with a note]]
export function addCompletionNote(t: Pick<TaskNode, "title" | "note" | "status">, text: string) {
  const lines = normalizeNoteLines(text.split(/\r\n|\r|\n/));
  if (!lines.length) return;
  if (lines.length === 1) t.title = `${t.title} -> ${lines[0].trim()}`;
  else t.note = normalizeNoteLines([...t.note, "", `${t.status === "-" ? "❌" : "✅"} ${lines[0].trimStart()}`, ...lines.slice(1)]);
}

/** Remove empty lines at both ends */
function trimBlankLines(lines: string[]): string[] {
  let a = 0;
  let b = lines.length;
  while (a < b && isBlank(lines[a])) a++;
  while (b > a && isBlank(lines[b - 1])) b--;
  return lines.slice(a, b);
}

/** Index of the first task line, skipping fenced code blocks; -1 if there is none */
export function firstTaskLine(lines: string[]): number {
  let fence: Fence | null = null;
  for (let i = 0; i < lines.length; i++) {
    if (fence) {
      if (fenceCloses(lines[i], fence)) fence = null;
      continue;
    }
    if (isTaskLine(lines[i])) return i;
    fence = fenceOpen(lines[i]);
  }
  return -1;
}

/**
 * Text of a list's task section that belongs to no task, kept verbatim (e.g. a paragraph, a heading or a
 * horizontal rule between two tasks, or empty lines between tasks).
 */
export interface TextBlock {
  /** Its place among the list's top-level tasks: before the top-level task with this index; Infinity: after the last task */
  at: number;
  lines: string[];
}

/** An open list item while reading the task section */
interface OpenItem {
  node: TaskNode;
  /** Indentation of the task line */
  indent: number;
  /** Column where the item's content starts (CommonMark): lines indented at least this far belong to it */
  col: number;
}

/** Content column of a task line: its indentation, the dash, and 1 to 4 following spaces (1 if there are none or more) */
function contentColumn(line: string, indent: number): number {
  const m = /^[\t ]*-([ \t]*)/.exec(line)!;
  const spaces = m[1].replace(/\t/g, "  ").length;
  return indent + 1 + (spaces >= 1 && spaces <= 4 ? spaces : 1);
}

/**
 * Read a list's task section. The lines that a CommonMark parser would put into a task's list item (lines indented
 * to its content column, lazy continuation lines of its paragraph, and empty lines inside it) become note lines of
 * that task, unless they are task lines themselves. All other lines are kept verbatim as text blocks.
 */
// @tg: implements:: [[openspec:task-file-format#Reading the task section]] {reviewed: "fp:8c0be1f2d7a8"}
// @tg: implements:: [[openspec:task-file-format#Subtasks and note lines]]
// @tg: implements:: [[openspec:task-file-format#Text outside tasks is kept]]
// @tg: implements:: [[openspec:task-lists#Stable task identity across reloads]] {reviewed: "fp:8c0be1f2d7a8"}
export function parseTaskSection(
  text: string,
  idPrefix?: string,
  onTask?: (node: TaskNode, lineIdx: number) => void
): { tasks: TaskNode[]; texts: TextBlock[] } {
  const roots: TaskNode[] = [];
  const texts: TextBlock[] = [];
  let stack: OpenItem[] = [];
  /** The item whose paragraph a lazy continuation line would continue */
  let para: OpenItem | null = null;
  /** An open fenced code block: in a task's content (`owner`), possibly inside its `>` note lines, or at the top level */
  let fence: (Fence & { owner: OpenItem | null; quoted: boolean }) | null = null;
  let blanks: string[] = [];
  let block: TextBlock | null = null;
  const notes = new Set<TaskNode>();

  const addText = (line: string) => {
    if (!block) texts.push((block = { at: roots.length, lines: [] }));
    block.lines.push(line);
  };
  const addNote = (item: OpenItem, line: string) => {
    item.node.note.push(line);
    notes.add(item.node);
  };
  /**
   * A line of an item's content, relative to its content column; a `>` note line loses its `>`. Deeper indentation
   * is kept only where it means something: in code, in an indented code block and under a list item of the note.
   */
  const noteText = (item: OpenItem, line: string, quoted: boolean, code = false) => {
    const rel = indentWidth(line) - item.col;
    if (quoted && /^\s*>/.test(line) && rel <= 3) return line.replace(/^\s*>\s?/, "");
    if (code || rel >= 4) return dedent(line, item.col);
    const underListItem = item.node.note.some((n) => LIST_MARKER_RE.test(n) && indentWidth(n) < rel);
    return underListItem ? dedent(line, item.col) : line.trimStart();
  };

  const lines = text.split(/\r?\n/);
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    const indent = indentWidth(line);

    if (fence) {
      if (!fence.owner) {
        addText(line);
        if (fenceCloses(line, fence)) fence = null;
        continue;
      }
      // A non-empty line indented less than the item's content ends the item, and the code block with it
      if (isBlank(line) || indent >= fence.owner.col) {
        const content = noteText(fence.owner, line, fence.quoted, true);
        addNote(fence.owner, content);
        if (fenceCloses(content, fence)) fence = null;
        continue;
      }
      fence = null;
    }

    if (isBlank(line)) {
      blanks.push(line);
      para = null;
      continue;
    }

    // A list item under a task that holds only links: links of that task, at this place among its subtasks
    const links = isTaskLine(line) ? parseLinkLine(line) : null;
    const linkOwner = links && [...stack].reverse().find((it) => it.indent < indent);
    if (links && linkOwner) {
      while (stack[stack.length - 1] !== linkOwner) stack.pop();
      const owner = linkOwner.node;
      for (const { type, target } of links) {
        if (!owner.links.some((l) => l.target === target)) owner.links.push({ type, target, after: [...owner.children] });
      }
      blanks = [];
      block = null;
      para = null;
      continue;
    }

    const node = isTaskLine(line) ? parseTaskLine(line) : null;
    if (node) {
      while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
      const parent = stack[stack.length - 1];
      if (parent) parent.node.children.push(node);
      else {
        // Empty lines between top-level tasks belong to no task and are kept
        blanks.forEach(addText);
        roots.push(node);
      }
      blanks = [];
      block = null;
      const item: OpenItem = { node, indent, col: contentColumn(line, indent) };
      stack.push(item);
      para = isBlank(line.slice(contentColumn(line, indent))) && !node.title ? null : item;
      onTask?.(node, lineIdx);
      continue;
    }

    // Lines of other kinds: content of an open item, or text that belongs to no task
    let owner: OpenItem | null = null;
    if (!blanks.length && para && canContinueLazily(line)) owner = para;
    else {
      while (stack.length && stack[stack.length - 1].col > indent) stack.pop();
      owner = stack[stack.length - 1] ?? null;
    }

    if (owner) {
      blanks.forEach(() => addNote(owner!, ""));
      blanks = [];
      const quoted = /^\s*>/.test(line) && indent - owner.col <= 3;
      const content: string = owner === para && indent < owner.col ? line.trimStart() : noteText(owner, line, true);
      addNote(owner, content);
      const f = fenceOpen(content);
      if (f) fence = { ...f, owner, quoted };
      const indentedCode: boolean = !para && indent - owner.col >= 4;
      para = !f && !indentedCode && isParagraphText(content) ? owner : null;
    } else {
      // The list ends here: this line and everything up to the next task line belong to no task
      stack = [];
      blanks.forEach(addText);
      blanks = [];
      addText(line);
      const f = fenceOpen(line);
      if (f) fence = { ...f, owner: null, quoted: false };
      para = null;
    }
  }

  for (const n of notes) n.note = normalizeNoteLines(n.note);
  for (const b of texts) {
    b.lines = collapseBlankLines(b.lines);
    // Text after the last task stays at the end of the list
    if (b.at === roots.length) b.at = Infinity;
  }

  if (idPrefix !== undefined) {
    let i = 0;
    const walk = (n: TaskNode) => {
      n.id = idPrefix + i++;
      n.children.forEach(walk);
    };
    roots.forEach(walk);
  }
  return { tasks: roots, texts };
}

/** Read the tasks of a list's task section (see parseTaskSection) */
export function parseMarkdown(text: string, idPrefix?: string, onTask?: (node: TaskNode, lineIdx: number) => void): TaskNode[] {
  return parseTaskSection(text, idPrefix, onTask).tasks;
}

export function serializeTasks(tasks: TaskNode[]): string {
  if (!tasks.length) return "";
  return tasks.map((t) => serializeTask(t)).join("\n") + "\n";
}

/**
 * Write a list's task section: its top-level tasks, with each text block before the task it was read before (or at
 * the end), and each run of empty lines collapsed into one.
 */
// @tg: implements:: [[openspec:task-file-format#Text outside tasks is kept]]
export function serializeTaskSection(tasks: TaskNode[], texts: TextBlock[] = []): string {
  const out: string[] = [];
  let ti = 0;
  tasks.forEach((t, i) => {
    while (ti < texts.length && texts[ti].at <= i) out.push(...texts[ti++].lines);
    out.push(...serializeTask(t).split("\n"));
  });
  while (ti < texts.length) out.push(...texts[ti++].lines);
  const lines = trimBlankLines(collapseBlankLines(out));
  return lines.length ? lines.join("\n") + "\n" : "";
}

export function walkTasks(tasks: TaskNode[], fn: (t: TaskNode, parent: TaskNode | null) => void, parent: TaskNode | null = null) {
  for (const t of tasks) {
    fn(t, parent);
    walkTasks(t.children, fn, t);
  }
}

export function findTask(tasks: TaskNode[], id: string): TaskNode | null {
  let found: TaskNode | null = null;
  walkTasks(tasks, (t) => {
    if (t.id === id) found = t;
  });
  return found;
}

/** Ids of the tasks and of all their subtasks */
export function subtreeIdSet(tasks: TaskNode[]): Set<string> {
  const ids = new Set<string>();
  walkTasks(tasks, (t) => ids.add(t.id));
  return ids;
}

export function removeTask(tasks: TaskNode[], id: string): boolean {
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id === id) {
      tasks.splice(i, 1);
      return true;
    }
    if (removeTask(tasks[i].children, id)) return true;
  }
  return false;
}

export function detachTask(tasks: TaskNode[], id: string): TaskNode | null {
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id === id) {
      return tasks.splice(i, 1)[0];
    }
    const sub = detachTask(tasks[i].children, id);
    if (sub) return sub;
  }
  return null;
}

export function findSiblingsOf(tasks: TaskNode[], target: TaskNode): TaskNode[] | null {
  for (const t of tasks) {
    if (t === target) return tasks;
    const r = findSiblingsOf(t.children, target);
    if (r) return r;
  }
  return null;
}

/** The vault root is written as "/" in settings (the path of the root folder in Obsidian) */
export const ROOT_FOLDER = "/";

export function isRootFolder(folder: string): boolean {
  return folder === ROOT_FOLDER || folder === "";
}

/** Whether a path lies within (or is) the given folder; the root contains everything */
export function isInFolder(path: string, folder: string): boolean {
  return isRootFolder(folder) || path === folder || path.startsWith(folder + "/");
}

/** Get a folder by path; the root uses getRoot(); returns null if it doesn't exist */
export function getFolder(vault: Vault, folder: string): TFolder | null {
  if (isRootFolder(folder)) return vault.getRoot();
  const f = vault.getAbstractFileByPath(folder);
  return f instanceof TFolder ? f : null;
}

/** Level-1 heading in a list file: the last segment of the list name (without the subfolder path) */
/** A typed list or template name made fit for a file path: `/` separates folders, other characters files can't have become `_` */
// @tg: [[constraints#Portable file names]]
export function cleanListName(input: string): string | null {
  const clean = (seg: string) => seg.trim().replace(/[\\/:*?"<>|]/g, "_");
  const segments = input.split("/").map(clean).filter((seg) => seg && seg !== "." && seg !== "..");
  return segments.length ? segments.join("/") : null;
}

/** A list's name without its folders: the heading of its file */
export function listTitle(name: string): string {
  return name.slice(name.lastIndexOf("/") + 1);
}

interface ListFile {
  file: TFile;
  name: string;
}

/** Whether a task has a deadline but neither a date nor a start date: it is placed by its deadline */
// @tg: implements:: [[openspec:task-operations#Deadline-only tasks]]
export function isDeadlineOnly(t: TaskNode): boolean {
  return !t.due && !t.startDate && !!t.deadline;
}

/**
 * The day a task is planned by, for placing, sorting, filtering and counting it: its date, else the deadline of a
 * deadline-only task. The deadline of a task with a date or a start date never counts here.
 */
// @tg: implements:: [[openspec:task-operations#Deadline-only tasks]]
// @tg: implements:: [[decisions#Deadline-only tasks sit on their deadline]]
export function planDate(t: TaskNode): string | null {
  return t.due || (t.startDate ? null : t.deadline || null);
}

/** Whether an open task's deadline is before `now`: it is overdue whatever its date is */
// @tg: implements:: [[openspec:task-operations#Overdue by deadline]]
export function deadlinePassed(t: TaskNode, now = today()): boolean {
  return t.status === " " && !!t.deadline && t.deadline < now;
}

/** Whether a task is overdue: open, with its date or its deadline before `now` */
// @tg: implements:: [[openspec:task-operations#Overdue by deadline]]
export function isOverdue(t: TaskNode, now = today()): boolean {
  return (t.status === " " && !!t.due && t.due < now) || deadlinePassed(t, now);
}

/** Whether a task covers the given date (supports single-day tasks and multi-day tasks from 🛫 start to 📅 end) */
// @tg: implements:: [[openspec:planning-boards#Tasks on a day]]
export function taskCoversDate(t: TaskNode, dateStr: string): boolean {
  if (t.startDate && t.due && t.startDate <= t.due) {
    return dateStr >= t.startDate && dateStr <= t.due;
  }
  if (t.due) return t.due === dateStr;
  if (t.startDate) return t.startDate === dateStr;
  if (t.deadline) return t.deadline === dateStr;
  return false;
}

/**
 * Whether a top-level task is a day-off task: it has exactly the day-off tag (compared like Obsidian compares tags, without
 * case; sub-tags don't match), is open or completed and has a date. Without a tag (`""`), no task is one.
 */
// @tg: implements:: [[openspec:planning-boards#Days off]]
export function isDayOffTask(t: TaskNode, dayOffTag: string): boolean {
  if (!dayOffTag || t.status === "-" || (!t.due && !t.startDate)) return false;
  const tag = dayOffTag.toLowerCase();
  return (t.tags || []).some((x) => x.toLowerCase() === tag);
}

/** The days the day-off tasks among `tasks` (top-level tasks) appear on, by their dates as in "Tasks on a day" */
// @tg: implements:: [[openspec:planning-boards#Days off]]
export function dayOffDates(tasks: Iterable<TaskNode>, dayOffTag: string): Set<string> {
  const out = new Set<string>();
  if (!dayOffTag) return out;
  for (const t of tasks) {
    if (!isDayOffTask(t, dayOffTag)) continue;
    if (t.startDate && t.due && t.startDate <= t.due) {
      const end = parseDate(t.due);
      for (let d = parseDate(t.startDate); d && end && d <= end; d = addDays(d, 1)) out.add(fmtDate(d));
    } else {
      const d = t.due || t.startDate;
      if (d) out.add(d);
    }
  }
  return out;
}

/** Days from `from` up to the day before `now` that are not in `daysOff`: how many days an overdue task slipped */
// @tg: implements:: [[openspec:task-operations#Automatic postponing of overdue tasks]]
export function postponedDays(from: string, now: string, daysOff: Set<string>): number {
  const n = overdueDays(from, now);
  if (!daysOff.size) return n;
  const start = parseDate(from);
  if (!start) return n;
  let count = 0;
  for (let i = 0; i < n; i++) if (!daysOff.has(fmtDate(addDays(start, i)))) count++;
  return count;
}

/** Whether a task is unscheduled: it has neither a date (📅/⏳), a start date (🛫) nor a deadline (🗓️) */
// @tg: implements:: [[openspec:unscheduled-board#Unscheduled board]]
// @tg: implements:: [[openspec:matrix-board#Dated and undated filter]]
// @tg: implements:: [[openspec:sidebar#Section counts]]
export function isUnscheduled(t: TaskNode): boolean {
  return !t.due && !t.startDate && !t.deadline;
}

export function priorityOf(t: TaskNode): number {
  return (t.important ? 2 : 0) + (t.urgent ? 1 : 0);
}

// @tg: implements:: [[openspec:task-operations#Deadline-only tasks]]
export function smartSort<T extends { task: TaskNode }>(rows: T[], mode: SortMode = "smart"): T[] {
  if (mode === "manual") {
    return [...rows].sort((a, b) => {
      const sa = a.task.status === " " ? 0 : 1;
      const sb = b.task.status === " " ? 0 : 1;
      return sa - sb;
    });
  }
  return [...rows].sort((a, b) => {
    const ta = a.task, tb = b.task;
    const sa = ta.status === " " ? 0 : 1, sb = tb.status === " " ? 0 : 1;
    if (sa !== sb) return sa - sb;
    const da = planDate(ta) || "9999-12-31", db = planDate(tb) || "9999-12-31";
    const pa = priorityOf(ta), pb = priorityOf(tb);
    if (mode === "time") {
      if (da !== db) return da.localeCompare(db);
      if (pa !== pb) return pb - pa;
    } else {
      if (pa !== pb) return pb - pa;
      if (da !== db) return da.localeCompare(db);
    }
    return (ta.time || "99:99").localeCompare(tb.time || "99:99");
  });
}

/**
 * Manual sort for the day view: incomplete first; among them, tasks with `[order::n]` are ordered by index,
 * tasks without an index come after them in their original order (list order and order within the file).
 */
export function sortByDayOrder<T extends { task: TaskNode }>(rows: T[]): T[] {
  const key = (t: TaskNode) => (t.order === null || t.order === undefined ? Infinity : t.order);
  return rows
    .map((r, i) => ({ r, i }))
    .sort((a, b) => {
      const sa = a.r.task.status === " " ? 0 : 1, sb = b.r.task.status === " " ? 0 : 1;
      if (sa !== sb) return sa - sb;
      const oa = key(a.r.task), ob = key(b.r.task);
      if (oa !== ob) return oa < ob ? -1 : 1;
      return a.i - b.i;
    })
    .map((x) => x.r);
}

/** Refined 12-color list theme palette (Shiguangxu-style) */
export const PALETTE = ["blue", "green", "purple", "orange", "teal", "rose", "indigo", "amber", "pink", "sky", "emerald", "slate"];

const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Whether a list color is a custom hex color (`#rgb` / `#rrggbb`) rather than a theme color name */
export function isHexColor(color: string): boolean {
  return HEX_COLOR_RE.test(color);
}

/** A hex color (`#rgb` / `#rrggbb`, the `#` optional, any case) as lowercase `#rrggbb`, e.g. a picked one or one to compare; null if it is not one */
// @tg: implements:: [[openspec:task-lists#Custom color in the list appearance dialog]]
export function normalizeHexColor(value: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!m) return null;
  const hex = m[1].toLowerCase();
  return "#" + (hex.length === 3 ? [...hex].map((d) => d + d).join("") : hex);
}

/** A list color as read from a file: a theme color name (lowercased) or a hex color (as written); null for anything else */
// @tg: implements:: [[openspec:task-lists#List appearance in the frontmatter]]
export function listColorValue(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (PALETTE.includes(v.toLowerCase())) return v.toLowerCase();
  return isHexColor(v) ? v : null;
}

/** Class that shows a list color: `c-<name>` for a theme color; none for a hex color, which `listColorVar` sets inline */
// @tg: implements:: [[openspec:task-lists#List color and icon]]
export function listColorClass(color: string): string {
  return isHexColor(color) ? "" : `c-${color}`;
}

/** Inline value of `--qx-c` for a hex list color (use with `style:--qx-c`); undefined for a theme color, which `listColorClass` sets */
export function listColorVar(color: string): string | undefined {
  return isHexColor(color) ? color : undefined;
}

/** 16 curated list icons (Shiguangxu-style category icons) */
export const LIST_ICONS = translatedTable<{ id: string; label: string }>(() => [
  { id: "folder", label: tr("icon.folder") },
  { id: "briefcase", label: tr("icon.briefcase") },
  { id: "rocket", label: tr("icon.rocket") },
  { id: "target", label: tr("icon.target") },
  { id: "book-open", label: tr("icon.bookOpen") },
  { id: "home", label: tr("icon.home") },
  { id: "trending-up", label: tr("icon.trendingUp") },
  { id: "flame", label: tr("icon.flame") },
  { id: "heart", label: tr("icon.heart") },
  { id: "star", label: tr("icon.star") },
  { id: "compass", label: tr("icon.compass") },
  { id: "zap", label: tr("icon.zap") },
  { id: "coffee", label: tr("icon.coffee") },
  { id: "globe", label: tr("icon.globe") },
  { id: "award", label: tr("icon.award") },
  { id: "layers", label: tr("icon.layers") },
]);

/**
 * A proposed time belongs to its day: when the task's date changes to `newDue`, the time is removed with its marker.
 * A time the user chose stays.
 */
// @tg: implements:: [[openspec:task-operations#Proposed times belong to their day]]
export function dropProposedTime(t: TaskNode, newDue: string | null) {
  if (t.proposed && newDue !== t.due) {
    t.time = null;
    t.proposed = false;
    dropPlaceholders(t, ["time"]);
  }
}

const FAKE_REPEAT_NAMES = new Set(["每天", "工作日", "每个工作日", "每周", "每月", "每年", "自定义"]);

/**
 * Give a task the date `dateStr` (a drop on a day, a quick date, "Today"/"Tomorrow"): later dates add to its postponed
 * counter, today, an earlier date or a first date reset it, and a shelved task comes off the shelf
 */
export function rescheduleTask(t: TaskNode, dateStr: string) {
  const now = today();
  dropProposedTime(t, dateStr);
  if (t.shelved && t.due === dateStr) {
    t.shelved = false;
  } else if (t.due && dateStr > t.due) {
    t.postponed = (t.postponed || 0) + Math.max(0, diffDays(t.due, dateStr));
  } else if (!t.due || dateStr <= now || (t.due && dateStr <= t.due)) {
    t.postponed = 0;
  }
  t.due = dateStr;
  t.shelved = false;
}

/**
 * What a drop on the day `dateStr` does to a task. An open one is rescheduled. A completed or failed one has no plan
 * left to move: it gets the day as its completion date, and as its date too (a multi-day task keeps its length) so that
 * the boards that list tasks on their planned day show it there. `byCompletion`: the board lists completed tasks on
 * their completion date ("My month"), so their date stays. Nothing changes on the day the task is on already; returns
 * false when it can't go there: no task was completed after today
 */
// @tg: implements:: [[openspec:task-operations#Dropping a completed task on a day]]
function dropOnDate(t: TaskNode, dateStr: string, byCompletion = false): void | false {
  if (t.status === " ") {
    if (t.due !== dateStr || t.shelved) rescheduleTask(t, dateStr);
    return;
  }
  const completionOnly = byCompletion && t.status === "x";
  if (completionOnly ? t.completedAt === dateStr : taskCoversDate(t, dateStr) && !t.shelved) return;
  if (dateStr > today()) return false;
  if (!completionOnly) {
    if (t.startDate && t.due) t.startDate = shiftDay(t.startDate, diffDays(t.due, dateStr));
    else if (t.startDate) t.startDate = dateStr;
    if (t.due || !t.startDate) t.due = dateStr;
    t.shelved = false;
  }
  t.completedAt = dateStr;
}

const shiftDay = (d: string, n: number) => fmtDate(addDays(parseDate(d) ?? new Date(), n));

/**
 * What a drop at the hour `hour` of the day `dateStr` does to a task, see `TaskStore.dropInTimeline`. Returns false
 * when it can't go there: a completed task on a later day
 */
function dropAtHour(t: TaskNode, dateStr: string, hour: number | null | "keep", fromDay: string | null): void | false {
  let due = dateStr;
  let start = t.startDate;
  if (t.startDate && t.due && t.startDate < t.due) {
    const inRange = !!fromDay && fromDay >= t.startDate && fromDay <= t.due;
    const n = inRange ? diffDays(fromDay!, dateStr) : diffDays(t.due, dateStr);
    due = shiftDay(t.due, n);
    start = shiftDay(t.startDate, n);
  }
  const closed = t.status !== " ";
  // A new time on the same day is no new date: it leaves the postponed count and the completion date alone
  if (due !== t.due || t.shelved) {
    if (!closed) rescheduleTask(t, due);
    else {
      if (due !== t.due) {
        if (dateStr > today()) return false;
        t.completedAt = dateStr;
      }
      t.due = due;
      t.shelved = false;
    }
  }
  t.startDate = start;
  if (hour === "keep") return;
  t.time = hour === null ? null : t.time && Number(t.time.split(":")[0]) === hour ? t.time : `${pad(hour)}:00`;
  t.proposed = false;
}

/** The labels of the undo step of a drop, for one task and for several, by the kind of its log entry */
const DROP_LABELS = {
  edit: ["undo.edit", "undo.editTasks"],
  reschedule: ["undo.reschedule", "undo.rescheduleTasks"],
  shelve: ["undo.shelve", "undo.shelveTasks"],
  waiting: ["undo.waiting", "undo.editTasks"],
} as const;

/**
 * Follow the postponed counter's rules when a task's date changes to `due`: later dates add the days moved, removing the
 * date or moving it to today or earlier resets the counter
 */
// @tg: implements:: [[openspec:task-operations#Postponed counter on rescheduling]]
// @tg: implements:: [[openspec:task-operations#Planning a deadline-only task]]
function countPostponed(t: TaskNode, due: string | null) {
  if (due === t.due) return;
  if (!due) {
    t.postponed = 0;
  } else if (t.due && due > t.due) {
    t.postponed = (t.postponed || 0) + Math.max(0, diffDays(t.due, due));
  } else if (due <= today()) {
    t.postponed = 0;
  }
}

/**
 * Apply an edit to a task: a new date counts as postponed by the days it moves the task later; an empty title is
 * ignored. A time set by hand is the user's (the proposed marker goes); a date change without a time drops a proposed time
 */
// @tg: implements:: [[openspec:task-operations#Proposed times belong to their day]]
export function applyPatch(t: TaskNode, patch: Partial<TaskNode>) {
  if (patch.time !== undefined) {
    if (patch.proposed === undefined) patch = { ...patch, proposed: false };
  } else if (patch.due !== undefined) {
    dropProposedTime(t, patch.due);
  }
  if (patch.due !== undefined) countPostponed(t, patch.due);
  if (patch.title !== undefined && !patch.title.trim()) {
    delete patch.title;
  }
  dropPlaceholders(t, Object.keys(patch));
  Object.assign(t, patch);
}

export class TaskStore extends Events {
  /** The list of the previous new task, the default list of the next one in every view (not saved) */
  lastAddList: string | null = null;
  lists: ListInfo[] = [];
  /** The goals: the notes in the goal folder, by name */
  goals: Goal[] = [];
  /** Goals that goal links resolved to, by source path and link text (cleared whenever lists or goals are read) */
  private goalLinkCache = new Map<string, Goal | null>();
  saveSettings: () => Promise<void> = async () => {};
  private undoStack: UndoEntry[] = [];
  /** Counts the changes made through the plugin (undo steps started): not undos, and not changes read from the files */
  changes = 0;
  private selfWriteTimestamps = new Map<string, number>();
  /** Writes to Markdown files in progress; triggers `"writing"` with `true` once they take long, `false` when done */
  readonly writes = new WriteActivity((busy) => this.trigger("writing", busy));
  /** The running background save of each list file, by path */
  private writers = new Map<string, Promise<void>>();
  /** The list whose text is queued to be written, by path */
  private queued = new Map<string, ListInfo>();
  /** Per list path, the undo steps whose change to that file is not saved yet */
  private unsavedUndo = new Map<string, UndoEntry[]>();
  /** Completed tasks still shown as open, by id */
  private held = new Map<string, HeldCompletion>();
  /** Blocked tasks and their blockers, recomputed after every update */
  readonly deps: DependencyIndex = new DependencyIndex(this);
  /**
   * Counts changes of the tasks and lists: every save of a list and every read that found the files changed. Listeners
   * of `"update"` compare it to tell changes of the tasks from redraws (see the plugin API's change event)
   */
  revision = 0;
  /** The sessions of the focus log, as last read or appended */
  focusEntries: FocusEntry[] = [];
  /**
   * Called when an open task is completed or failed, before the list is saved: the minutes of a focus session on it,
   * which are added to its spent time in the same step (the focus timer ends its session there)
   */
  onClose: ((task: TaskNode) => number) | null = null;
  /** Called with the ids of the tasks about to be deleted (with their subtasks), before they are removed */
  onRemove: ((ids: Set<string>) => void) | null = null;

  /** "Recently deleted": the deleted tasks file */
  readonly deleted: DeletedTasks;
  /** The activity log */
  readonly activity: ActivityLog;

  constructor(
    public app: App,
    public getSettings: () => QxSettings,
    /** The plugin's own folder, which holds the deleted tasks file and the activity log by default */
    public pluginDir = ".obsidian/plugins/quiet-tasks"
  ) {
    super();
    this.deleted = new DeletedTasks(this);
    this.activity = new ActivityLog(this);
  }

  /** Every update may change which tasks are blocked */
  trigger(name: string, ...data: unknown[]): void {
    if (name === "update") this.deps.invalidate();
    super.trigger(name, ...data);
  }

  /**
   * Run an action that completes, fails or deletes tasks, then tell (`"unblocked"` with their titles) which open tasks
   * it unblocked: tasks blocked before that are open and no longer blocked after
   */
  // @tg: implements:: [[openspec:task-dependencies#Notice when a task is unblocked]]
  private async reportUnblocked<T>(action: () => Promise<T>): Promise<T> {
    this.deps.invalidate();
    const before = this.deps.blockedIds();
    const result = await action();
    this.deps.invalidate();
    const after = this.deps.blockedIds();
    const titles: string[] = [];
    for (const id of before) {
      if (after.has(id)) continue;
      const hit = this.find(id);
      if (hit && hit.task.status === " ") titles.push(hit.task.title);
    }
    if (titles.length) this.trigger("unblocked", titles);
    return result;
  }

  /**
   * Links in the lists to the block ids of `subtrees` (tasks with their subtasks) in `from`: the lists that hold them,
   * and a function that removes them (`to` null, the tasks are deleted) or points them at the list `to` (the tasks
   * move there). Collect before the change, so the undo step can take in every list it touches.
   */
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  private blockerLinksTo(subtrees: TaskNode[], from: ListInfo, to: ListInfo | null): { lists: ListInfo[]; apply: () => void } {
    const ids = new Set<string>();
    walkTasks(subtrees, (t) => {
      if (t.blockId) ids.add(t.blockId.toLowerCase());
    });
    const fixes: { list: ListInfo; task: TaskNode }[] = [];
    if (ids.size) {
      for (const l of this.lists) {
        walkTasks(l.tasks, (t) => {
          if (t.blockedBy?.some((link) => this.linksInto(link, l, from, ids))) fixes.push({ list: l, task: t });
        });
      }
    }
    return {
      lists: [...new Set(fixes.map((f) => f.list))],
      apply: () => {
        for (const { list, task } of fixes) {
          const next: string[] = [];
          for (const link of task.blockedBy) {
            if (!this.linksInto(link, list, from, ids)) next.push(link);
            else if (to) {
              const p = parseLink(link);
              next.push(`${this.deps.linkText(to.path, list.path)}#^${p.block}${p.alias ? `|${p.alias}` : ""}`);
            }
          }
          task.blockedBy = [...new Set(next)];
        }
      },
    };
  }

  /** Whether a blocker link written in `source` leads to one of the block ids `ids` in the list `target` */
  private linksInto(link: string, source: ListInfo, target: ListInfo, ids: Set<string>): boolean {
    const p = parseLink(link);
    return !!p.block && ids.has(p.block.toLowerCase()) && this.deps.resolvePath(p.path, source.path) === target.path;
  }

  /** Whether a task is blocked or waiting, which keeps it out of automatic postponing and of "Fit my day" */
  onHold(t: TaskNode): boolean {
    return isWaiting(t) || this.deps.isBlocked(t);
  }

  /** Group of the change being started, see `groupUndo` */
  private undoGroup: string | null = null;

  /**
   * Run a change (`fn`) as part of the run of changes `group`: when the last undo step belongs to the same group,
   * the change extends that step instead of adding one, so one undo takes back the whole run (e.g. a task moved with
   * the keyboard several times). Every operation records its undo step before its first `await`, so the group is
   * only set while `fn` runs synchronously.
   */
  groupUndo<T>(group: string, fn: () => Promise<T>): Promise<T> {
    this.undoGroup = group;
    try {
      return fn();
    } finally {
      this.undoGroup = null;
    }
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  /** The latest undo step (compared by identity: a change that made a step leaves another one here) */
  get lastUndoStep(): object | undefined {
    return this.undoStack[this.undoStack.length - 1];
  }

  get lastUndoLabel(): string {
    return this.undoStack.length ? this.undoStack[this.undoStack.length - 1].label : "";
  }

  /** The latest undo steps, newest first, at most `limit` */
  // @tg: implements:: [[openspec:task-operations#List of recent actions at the Undo button]] {confidence: partial}
  recentUndoSteps(limit: number): UndoStep[] {
    return this.undoStack.slice(-limit).reverse();
  }

  /**
   * Undo the newest steps down to and including `step` (from `recentUndoSteps`), one after the other. Returns the labels
   * of the undone steps: none if `step` is gone by now, fewer than asked for if a file cannot be written. A step made
   * while this runs is never undone with them.
   */
  // @tg: implements:: [[openspec:task-operations#List of recent actions at the Undo button]] {confidence: partial}
  // @tg: implements:: [[decisions#Choosing an older action undoes the newer ones too]]
  async undoThrough(step: UndoStep): Promise<string[]> {
    const from = this.undoStack.findIndex((s) => s === step);
    if (from < 0) return [];
    const labels: string[] = [];
    for (const next of this.undoStack.slice(from).reverse()) {
      // As in `undo()`: a failed save may still take back steps, also the one to undo next
      this.releaseHolds();
      await this.whenSaved();
      if (!this.undoStack.includes(next as UndoEntry)) continue;
      if (this.lastUndoStep !== next) break;
      const label = await this.undo();
      if (label === null) break;
      labels.push(label);
    }
    return labels;
  }

  /**
   * Every tag of every task, with the number of open tasks and subtasks that have it, most used first.
   * `counted`: only count inside the top-level tasks it accepts (the chosen context); every tag is still listed
   */
  // @tg: implements:: [[openspec:contexts#Counts in a chosen context]]
  allTags(counted?: (t: TaskNode) => boolean): { tag: string; count: number }[] {
    const openMap = new Map<string, number>();
    const allSet = new Set<string>();
    for (const l of this.lists) {
      for (const top of l.tasks) {
        const count = !counted || counted(top);
        walkTasks([top], (t) => {
          for (const tag of t.tags || []) {
            allSet.add(tag);
            if (count && t.status === " ") openMap.set(tag, (openMap.get(tag) || 0) + 1);
          }
        });
      }
    }
    return [...allSet]
      .map((tag) => ({ tag, count: openMap.get(tag) || 0 }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "zh"));
  }

  /**
   * The open tasks and subtasks that have each tag, for counts that must not count a task twice (a tag group of the
   * tree in "Tags"). `counted` as for `allTags`
   */
  // @tg: implements:: [[openspec:sidebar#List and tag sort order]]
  openTasksByTag(counted?: (t: TaskNode) => boolean): Map<string, TaskNode[]> {
    const byTag = new Map<string, TaskNode[]>();
    for (const l of this.lists) {
      for (const top of l.tasks) {
        if (counted && !counted(top)) continue;
        walkTasks([top], (t) => {
          if (t.status !== " ") return;
          for (const tag of new Set(t.tags || [])) {
            const tasks = byTag.get(tag);
            if (tasks) tasks.push(t);
            else byTag.set(tag, [t]);
          }
        });
      }
    }
    return byTag;
  }

  // @tg: implements:: [[openspec:task-lists#Sync with external changes]]
  isSelfWrite(path: string): boolean {
    const ts = this.selfWriteTimestamps.get(normalizePath(path));
    if (!ts) return false;
    if (Date.now() - ts < 1200) return true;
    this.selfWriteTimestamps.delete(normalizePath(path));
    return false;
  }

  markSelfWrite(path: string) {
    this.selfWriteTimestamps.set(normalizePath(path), Date.now());
  }

  private formatListFile(list: ListInfo): string {
    const pre = list.preamble ? collapseBlankLines(list.preamble.trimEnd().split("\n")).join("\n") + "\n\n" : "";
    return `${list.frontmatter}# ${listTitle(list.name)}\n\n${pre}` + serializeTaskSection(list.tasks, list.texts);
  }

  // @tg: implements:: [[openspec:task-operations#Undo]]
  // @tg: implements:: [[openspec:task-operations#Undo of keyboard moves]]
  // @tg: implements:: [[openspec:activity-log#Logging changes]]
  private pushUndo(label: string, lists: ListInfo[], change?: Change | LogDraft): UndoEntry {
    this.changes++;
    const draft = change && ("hits" in change ? this.draftAfter(change) : () => change);
    const logged = (undo: UndoEntry) => {
      // Operations change the tasks right after this call and before their first `await`, so then the change is made
      if (draft) void Promise.resolve().then(() => this.log(draft(), undo));
      return undo;
    };
    const unique = [...new Set(lists)];
    const group = this.undoGroup;
    const top = this.undoStack[this.undoStack.length - 1];
    if (group && top?.group === group) {
      // The same run of changes: the step keeps the snapshots taken before its first change and gains the files
      // the later changes touch
      const fresh = unique.filter((l) => !top.snapshots.some((s) => s.path === l.path));
      top.snapshots.push(...fresh.map((l) => ({ path: l.path, name: l.name, content: l.pending ?? l.source ?? this.formatListFile(l) })));
      for (const l of fresh) this.unsavedUndo.set(l.path, [...(this.unsavedUndo.get(l.path) ?? []), top]);
      return logged(top);
    }
    const snapshots = unique.map((l) => ({
      path: l.path,
      name: l.name,
      // The file as it is, not as the plugin would write it, so text edited by hand comes back unchanged;
      // with a save still queued, the text that save writes
      content: l.pending ?? l.source ?? this.formatListFile(l),
    }));
    const entry: UndoEntry = group ? { label, snapshots, group } : { label, snapshots };
    this.addUndoStep(entry);
    for (const l of unique) this.unsavedUndo.set(l.path, [...(this.unsavedUndo.get(l.path) ?? []), entry]);
    return logged(entry);
  }

  private addUndoStep(entry: UndoEntry) {
    this.undoStack.push(entry);
    if (this.undoStack.length > 30) this.undoStack.shift();
  }

  /** Remember the tasks as they are now; the function returned describes the change made to them since */
  private draftAfter({ kind, hits, fields = {}, counted = false, added = false }: Change): () => LogDraft {
    const before = hits.map((h) => ({ ...h.task }));
    return () => {
      const lists = hits.map((h) => this.find(h.task.id)?.list ?? h.list);
      let rows = hits.map((h, i) => ({ from: added ? lists[i] : h.list, to: lists[i], before: added ? h.task : before[i], task: h.task }));
      // Tasks of a selection that were in the target list already only changed their place
      if (kind === "move" && rows.some((x) => x.from !== x.to)) rows = rows.filter((x) => x.from !== x.to);
      const single = rows.length === 1 && !counted;
      const tasks = rows.map((x) => ({ title: x.task.title, fields: changedFields(kind, x.from, x.to, x.before, x.task, single) }));
      if (single) return { kind, title: tasks[0].title, count: null, fields: { ...tasks[0].fields, ...fields }, tasks: [] };
      // The list or date all of them went to stands in the entry
      const to = tasks[0]?.fields.to;
      for (const t of tasks) delete t.fields.to;
      return { kind, title: null, count: tasks.length, fields: to === undefined ? fields : { to, ...fields }, tasks };
    };
  }

  /** Take back the undo step just recorded for a change that turned out to change nothing */
  private discardUndo(entry: UndoEntry) {
    if (this.undoStack[this.undoStack.length - 1] === entry) this.undoStack.pop();
    for (const [path, entries] of this.unsavedUndo) {
      const rest = entries.filter((e) => e !== entry);
      if (rest.length) this.unsavedUndo.set(path, rest);
      else this.unsavedUndo.delete(path);
    }
  }

  /**
   * Add an entry to the activity log for a change just made (and remember it in the change's undo step). The change
   * never waits for the log or fails with it; a failed write is reported once per session (`"log-failed"`).
   * Every `pushUndo` needs this call or a `change`; `test/features/history/history.test.ts` checks that none has neither
   */
  // @tg: implements:: [[openspec:activity-log#Logging changes]]
  private log(draft: LogDraft, undo?: UndoEntry) {
    if (undo) {
      if (JSON.stringify(undo.lastLog) === JSON.stringify(draft)) return;
      undo.log ??= draft;
      undo.lastLog = draft;
    }
    void this.activity.append(draft).catch(() => {
      if (this.activity.failureReported) return;
      this.activity.failureReported = true;
      this.trigger("log-failed");
    });
  }

  /** Resolves once the writes to the activity log and the deleted tasks file started so far are done */
  async whenHistorySaved(): Promise<void> {
    await this.activity.file.settled();
    await this.deleted.file.settled();
  }

  /** A batch entry for `hits`: `fields` for the entry, `taskFields` for each task */
  private batchDraft(kind: string, hits: Hit[], fields: Record<string, string>, taskFields: (h: Hit) => Record<string, string>): LogDraft {
    return { kind, title: null, count: hits.length, fields, tasks: hits.map((h) => ({ title: h.task.title, fields: taskFields(h) })) };
  }

  // @tg: implements:: [[openspec:task-operations#Undo]] {reviewed: "fp:56cf56eaf362"}
  async undo(): Promise<string | null> {
    this.releaseHolds();
    // A failed save may still take back steps
    await this.whenSaved();
    const entry = this.undoStack.pop();
    if (!entry) return null;
    // A change after the undo starts a step of its own, even when it continues the run of the step before
    const below = this.undoStack[this.undoStack.length - 1];
    if (below) delete below.group;
    /** The name a deleted list came back under, if it had to be another one */
    let renamed: string | null = null;
    try {
      await this.writes.track(async () => {
        if (entry.deletedList) renamed = await this.bringBackList(entry, entry.deletedList);
        else
          for (const snap of entry.snapshots) {
            this.markSelfWrite(snap.path);
            const file = this.app.vault.getAbstractFileByPath(snap.path);
            if (file instanceof TFile) await this.app.vault.modify(file, snap.content);
            else await this.createFile(snap.path, snap.content);
          }
        await this.readLists();
      });
    } catch {
      // The step holds what could not be written: keep it, so it can be tried again
      this.undoStack.push(entry);
      await this.readLists();
      this.trigger("update");
      this.trigger("undo-failed", entry.label);
      return null;
    }
    hintEvents.trigger("undo.done", {});
    for (const hook of entry.onUndo ?? []) await hook().catch(() => {});
    if (entry.log) {
      const { kind, title, count, fields } = entry.log;
      const kept = renamed === null ? pickFields(fields, ["list", "to", "parent", "goal"]) : { list: renamed };
      this.log({ kind: "undo", title, count, fields: { of: kind, ...kept }, tasks: [] });
      if (renamed !== null) entry.label = phraseOf(kind, title, count, kept);
    }
    this.trigger("update");
    return entry.label;
  }

  /**
   * Undo the deletion of a list: write its file again and put its color, icon, place in the order and pin back into the
   * settings. If another file has its path by now, it gets a free name (`Old 2`) and that file is left alone; the
   * earlier undo steps of the list then follow it there. Returns that name, or null if the list kept its own.
   */
  // @tg: implements:: [[openspec:task-lists#Undoing a list deletion]]
  private async bringBackList(entry: UndoEntry, taken: DeletedListSettings): Promise<string | null> {
    const { path: oldPath, name, content } = entry.snapshots[0];
    const path = freePath(oldPath, this.app.vault.getMarkdownFiles().map((f) => f.path));
    const as = path.slice(oldPath.length - `${name}.md`.length, -".md".length);
    const renamed = path !== oldPath;
    this.markSelfWrite(path);
    await this.createFile(path, renamed ? withHeading(content, as) : content);
    if (renamed) {
      for (const step of [...this.undoStack].reverse()) {
        // Below this step another list had the path
        if (step.deletedList && step.snapshots[0].path === oldPath) break;
        for (const snap of step.snapshots) if (snap.path === oldPath) Object.assign(snap, { path, name: as, content: withHeading(snap.content, as) });
      }
    }
    putBackListSettings(this.getSettings(), name, taken, as);
    // The file is back: a failure here must not bring it back a second time. The settings are saved with the next change
    await this.saveSettings().catch(() => {});
    return renamed ? as : null;
  }

  /** Names of the frontmatter properties that hold a list's icon, color, default date and default tags */
  // @tg: implements:: [[openspec:settings#List property names]]
  listPropertyNames(): { icon: string; color: string; defaultDate: string; defaultTags: string } {
    const s = this.getSettings();
    return {
      icon: s.listIconField || DEFAULT_SETTINGS.listIconField,
      color: s.listColorField || DEFAULT_SETTINGS.listColorField,
      defaultDate: s.listDefaultDateField || DEFAULT_SETTINGS.listDefaultDateField,
      defaultTags: s.listDefaultTagsField || DEFAULT_SETTINGS.listDefaultTagsField,
    };
  }

  /** A list's defaults for new tasks, read from its file's frontmatter whatever "Store list appearance in frontmatter" says */
  // @tg: implements:: [[openspec:task-lists#List defaults in the frontmatter]]
  // @tg: implements:: [[openspec:settings#Storing the list appearance]]
  listDefaults(name: string): ListDefaults {
    const list = this.lists.find((l) => l.name === name);
    if (!list) return { date: null, tags: [] };
    const props = parseFrontmatter(list.frontmatter);
    const keys = this.listPropertyNames();
    return { date: parseDefaultDate(props[keys.defaultDate]), tags: parseDefaultTags(props[keys.defaultTags]) };
  }

  /** Whether list colors and icons are read from and written to the list files' frontmatter (setting "Store list appearance in frontmatter") */
  // @tg: implements:: [[openspec:settings#Storing the list appearance]]
  appearanceInFrontmatter(): boolean {
    return this.getSettings().storeListAppearanceInFrontmatter === true;
  }

  /** Whether saves of a list file set its list figures (setting "Write list figures to frontmatter") */
  listFiguresOn(): boolean {
    return this.getSettings().listFiguresInFrontmatter === true;
  }

  /** The lists that have a file (not the placeholder inbox) */
  listsWithFiles(): ListInfo[] {
    return this.lists.filter((l) => l.source !== undefined);
  }

  /** How many list files have at least one list figure in their frontmatter */
  countListsWithFigures(): number {
    return this.listsWithFiles().filter((l) => LIST_FIGURE_NAMES.some((name) => name in parseFrontmatter(l.frontmatter))).length;
  }

  /** Set the current list figures in every list file; returns the number of files written (see `rewriteFrontmatters`) */
  // @tg: implements:: [[openspec:list-figures#Figures in all lists]]
  async updateAllListFigures(): Promise<number> {
    return this.rewriteFrontmatters((l, fm) => setFrontmatterProps(fm, listFigures(l.tasks)));
  }

  /** Remove the list figures from every list file, and a frontmatter block left empty; returns the number of files written */
  // @tg: implements:: [[openspec:list-figures#Figures in all lists]]
  async removeAllListFigures(): Promise<number> {
    return this.rewriteFrontmatters((_l, fm) => removeFrontmatterProps(fm, LIST_FIGURE_NAMES));
  }

  /**
   * Change the frontmatter of every list file as `edit` returns it, in the file's text as last read or written: the rest
   * of the file stays byte for byte, also task lines a save would write differently. Unchanged files are not written.
   * Outside the undo history. Returns the number of files written.
   */
  private async rewriteFrontmatters(edit: (list: ListInfo, frontmatter: string) => string): Promise<number> {
    this.releaseHolds();
    await this.whenSaved();
    let count = 0;
    await this.writes.track(async () => {
      for (const list of this.listsWithFiles()) {
        const source = list.source!;
        const { frontmatter, body } = splitFrontmatter(source);
        const next = edit(list, frontmatter);
        if (next === frontmatter) continue;
        const text = next + body;
        const file = this.app.vault.getAbstractFileByPath(list.path);
        if (!(file instanceof TFile)) continue;
        let changed = false;
        this.markSelfWrite(list.path);
        await this.app.vault.process(file, (data) => {
          if (data !== source) {
            changed = true;
            return data;
          }
          return text;
        });
        // Changed outside the plugin and not read yet: left alone, the re-read that follows picks it up
        if (changed) continue;
        list.frontmatter = next;
        list.source = text;
        count++;
      }
    });
    return count;
  }

  /** A top-level frontmatter property of a list file; undefined while the appearance is kept in the settings only */
  private listProperty(name: string, key: string): unknown {
    if (!this.appearanceInFrontmatter()) return undefined;
    const list = this.lists.find((l) => l.name === name);
    return list ? parseFrontmatter(list.frontmatter)[key] : undefined;
  }

  /** A list's color: from its file's frontmatter, then the settings; a list with neither gets the first unused theme color, saved in the settings */
  // @tg: implements:: [[openspec:task-lists#List color and icon]]
  // @tg: implements:: [[openspec:task-lists#List appearance in the frontmatter]]
  colorOf(name: string): string {
    const fromFile = listColorValue(this.listProperty(name, this.listPropertyNames().color));
    if (fromFile) return fromFile;
    const s = this.getSettings();
    if (!s.listColors) s.listColors = {};
    if (!s.listColors[name]) {
      const key = this.listPropertyNames().color;
      const used = new Set(Object.values(s.listColors));
      for (const l of this.appearanceInFrontmatter() ? this.lists : []) {
        const c = listColorValue(parseFrontmatter(l.frontmatter)[key]);
        if (c) used.add(c);
      }
      s.listColors[name] = PALETTE.find((c) => !used.has(c)) || PALETTE[Object.keys(s.listColors).length % PALETTE.length];
      void this.saveSettings();
    }
    return s.listColors[name];
  }

  // @tg: implements:: [[openspec:task-lists#List color and icon]]
  // @tg: implements:: [[openspec:task-lists#List appearance in the frontmatter]]
  // @tg: implements:: [[openspec:task-lists#Default list icon]] {reviewed: "fp:a7d948dc10d4"}
  iconOf(name: string): string {
    const fromFile = this.listProperty(name, this.listPropertyNames().icon);
    if (typeof fromFile === "string") {
      const id = fromFile.trim().toLowerCase();
      if (LIST_ICONS.some((ic) => ic.id === id)) return id;
    }
    const s = this.getSettings();
    if (s.listIcons && s.listIcons[name]) return s.listIcons[name];
    // Pick a natural default icon from common Chinese/English list names
    if (/项目|工程|调试|project/i.test(name)) return "rocket";
    if (/事业|工作|办公|work|job|career|office/i.test(name)) return "briefcase";
    if (/学习|精进|阅读|书|study|learn|read|book/i.test(name)) return "book-open";
    if (/家庭|生活|家|home|family|life/i.test(name)) return "home";
    if (/投资|理财|财务|股|invest|financ|money|stock/i.test(name)) return "trending-up";
    if (/passion|热爱|兴趣|hobby|hobbies/i.test(name)) return "flame";
    if (/健康|运动|健身|health|fitness|sport|workout/i.test(name)) return "heart";
    return "folder";
  }

  /**
   * Save what was changed in the list dialog; a value left out is not written. A color or icon goes into the list
   * file's frontmatter, dropping the list's entry for it from the settings, or, with "Store list appearance in
   * frontmatter" off, into the settings only. Defaults for new tasks always go into the file; null or no tags remove
   * the property, with the lines of a block-style list.
   */
  // @tg: implements:: [[openspec:task-lists#Writing the list appearance]]
  // @tg: implements:: [[openspec:task-lists#Writing the list defaults]]
  // @tg: implements:: [[openspec:settings#Storing the list appearance]]
  async saveListProperties(name: string, changes: ListPropertyChanges) {
    this.releaseHolds();
    const list = this.list(name);
    if (!list) return;
    const keys = this.listPropertyNames();
    const s = this.getSettings();
    const props: [string, string][] = [];
    let settingsChanged = false;
    if (this.appearanceInFrontmatter()) {
      if (changes.icon !== undefined) {
        props.push([keys.icon, yamlScalar(changes.icon)]);
        if (s.listIcons?.[name]) {
          delete s.listIcons[name];
          settingsChanged = true;
        }
      }
      if (changes.color !== undefined) {
        props.push([keys.color, yamlScalar(changes.color)]);
        if (s.listColors?.[name]) {
          delete s.listColors[name];
          settingsChanged = true;
        }
      }
    } else {
      if (changes.color !== undefined) {
        s.listColors = { ...(s.listColors || {}), [name]: changes.color };
        settingsChanged = true;
      }
      if (changes.icon !== undefined) {
        s.listIcons = { ...(s.listIcons || {}), [name]: changes.icon };
        settingsChanged = true;
      }
    }
    if (settingsChanged) await this.saveSettings();
    let frontmatter = props.length ? setFrontmatterProps(list.frontmatter, props) : list.frontmatter;
    // A default is replaced or removed together with the lines of a block-style list
    const setDefault = (key: string, value: string | null) => (frontmatter = replaceFrontmatterProp(frontmatter, [key], value === null ? null : [`${key}: ${value}`]));
    if (changes.defaultDate !== undefined) setDefault(keys.defaultDate, parseDefaultDate(changes.defaultDate));
    if (changes.defaultTags !== undefined) {
      const tags = mergeTags([], changes.defaultTags);
      setDefault(keys.defaultTags, tags.length ? formatDefaultTags(tags) : null);
    }
    if (frontmatter !== list.frontmatter) {
      list.frontmatter = frontmatter;
      await this.persist(list);
    } else if (settingsChanged) {
      this.trigger("update");
    }
  }

  isListPinned(name: string): boolean {
    return (this.getSettings().pinnedLists || []).includes(name);
  }

  isTagPinned(tag: string): boolean {
    return (this.getSettings().pinnedTags || []).includes(tag);
  }

  /** Number of entries actually shown in "My favorites": pinned lists that still exist and pinned tags still in use */
  favoritesCount(): number {
    const s = this.getSettings();
    const tags = new Set(this.allTags().map((t) => t.tag));
    return (
      (s.pinnedLists || []).filter((n) => this.lists.some((l) => l.name === n)).length +
      (s.pinnedTags || []).filter((t) => tags.has(t)).length
    );
  }

  /** When pinning the first entry, automatically expand "My favorites" if it is collapsed and empty, so the newly pinned entry is visible */
  private expandEmptyFavorites() {
    const s = this.getSettings();
    if (!s.collapsedRailGroups?.favorites || this.favoritesCount() > 0) return;
    s.collapsedRailGroups = { ...DEFAULT_SETTINGS.collapsedRailGroups, ...s.collapsedRailGroups, favorites: false };
  }

  /** Pin / unpin a list to the sidebar's "My favorites" */
  // @tg: implements:: [[openspec:task-lists#Pinning to favorites]]
  async setListPinned(name: string, pinned: boolean) {
    const s = this.getSettings();
    if (pinned) this.expandEmptyFavorites();
    const rest = (s.pinnedLists || []).filter((n) => n !== name);
    s.pinnedLists = pinned ? [...rest, name] : rest;
    hintEvents.trigger("favorites.pinned", { kind: "list", name, pinned });
    await this.saveSettings();
    this.trigger("update");
  }

  /** Pin / unpin a tag to the sidebar's "My favorites" */
  // @tg: implements:: [[openspec:task-lists#Pinning to favorites]]
  async setTagPinned(tag: string, pinned: boolean) {
    const s = this.getSettings();
    if (pinned) this.expandEmptyFavorites();
    const rest = (s.pinnedTags || []).filter((t) => t !== tag);
    s.pinnedTags = pinned ? [...rest, tag] : rest;
    hintEvents.trigger("favorites.pinned", { kind: "tag", name: tag, pinned });
    await this.saveSettings();
    this.trigger("update");
  }

  /** Put a list or tag of "My favorites" in the place of another one of its kind: after it when moved down, before it when moved up */
  // @tg: implements:: [[openspec:sidebar#Reordering favorites]]
  async reorderFavorite(kind: "list" | "tag", from: string, to: string) {
    const s = this.getSettings();
    const key = kind === "list" ? "pinnedLists" : "pinnedTags";
    const names = [...(s[key] || [])];
    const fromIdx = names.indexOf(from);
    const toIdx = names.indexOf(to);
    if (from === to || fromIdx < 0 || toIdx < 0) return;
    names.splice(fromIdx, 1);
    names.splice(toIdx, 0, from);
    s[key] = names;
    await this.saveSettings();
    this.trigger("update");
  }

  // @tg: implements:: [[openspec:task-lists#List order]]
  private sortLists(entries: ListFile[]): ListFile[] {
    const order = this.getSettings().listOrder || [];
    const idx = (n: string) => {
      const i = order.indexOf(n);
      return i < 0 ? 1000 : i;
    };
    return [...entries].sort((a, b) => idx(a.name) - idx(b.name) || a.name.localeCompare(b.name, "zh"));
  }

  /**
   * List files: Markdown files under the list folder; with recursion enabled this includes all subfolders (but skips memo folders nested inside).
   * The list name is the path relative to the list folder (without .md), so lists in subfolders carry the path, e.g. "Work/Projects".
   */
  // @tg: implements:: [[openspec:task-lists#List discovery]]
  // @tg: implements:: [[openspec:task-lists#Focus log file is not a list]]
  // @tg: implements:: [[openspec:task-lists#Template files are not lists]]
  private listFiles(): ListFile[] {
    const folder = this.folder;
    const memo = this.memoFolder;
    const goal = this.goalFolder;
    const template = this.templateFolder;
    const skipMemo = memo !== folder && isInFolder(memo, folder);
    const skipGoal = goal !== folder && isInFolder(goal, folder);
    const skipTemplate = template !== folder && isInFolder(template, folder);
    const focusLog = this.focusLogPath;
    const history = this.historyPaths();
    const files = this.app.vault.getMarkdownFiles().filter((f) => {
      return (
        isInFolder(f.path, folder) &&
        !(skipMemo && isInFolder(f.path, memo)) &&
        !(skipGoal && isInFolder(f.path, goal)) &&
        !(skipTemplate && isInFolder(f.path, template)) &&
        f.path !== focusLog &&
        !history.has(f.path)
      );
    });
    const prefix = isRootFolder(folder) ? "" : folder + "/";
    return files.map((file) => ({ file, name: file.path.slice(prefix.length).replace(/\.md$/i, "") }));
  }

  /**
   * Normalize a user-entered list name into a valid list name and its file path.
   * With recursion enabled, "/" can specify subfolders (e.g. "Work/Projects"); otherwise "/" is replaced with "_" like other illegal characters.
   */
  private listTarget(input: string): { name: string; path: string } | null {
    const name = cleanListName(input);
    return name ? { name, path: normalizePath(`${this.folder}/${name}.md`) } : null;
  }

  /** Memo files: Markdown files under the memo folder (at any depth), skipping list folders nested inside */
  // @tg: implements:: [[openspec:memos#Memo files and categories]]
  // @tg: implements:: [[openspec:memos#Goal notes are not memos]]
  // @tg: implements:: [[openspec:task-lists#Template files are not lists]]
  memoFiles(): TFile[] {
    const memo = this.memoFolder;
    const skip = [this.folder, this.goalFolder, this.templateFolder].filter((f) => f !== memo && isInFolder(f, memo));
    const history = this.historyPaths();
    return this.app.vault.getMarkdownFiles().filter((f) => isInFolder(f.path, memo) && !skip.some((x) => isInFolder(f.path, x)) && !history.has(f.path));
  }

  /** The deleted tasks file and the activity log, which are neither lists nor memos wherever they are */
  // @tg: implements:: [[openspec:recently-deleted#Deleted tasks file]]
  // @tg: implements:: [[openspec:activity-log#Activity log file]]
  historyPaths(): Set<string> {
    return new Set([normalizePath(this.deleted.path), normalizePath(this.activity.path)]);
  }

  /** Goal notes: Markdown files under the goal folder (at any depth), skipping task and memo folders nested inside */
  // @tg: implements:: [[openspec:goals#Goal notes]]
  // @tg: implements:: [[openspec:task-lists#Goal notes are not lists]]
  // @tg: implements:: [[openspec:task-lists#Template files are not lists]]
  goalFiles(): TFile[] {
    const goal = this.goalFolder;
    const skip = [this.folder, this.memoFolder, this.templateFolder].filter((f) => f !== goal && isInFolder(f, goal));
    return this.app.vault.getMarkdownFiles().filter((f) => isInFolder(f.path, goal) && !skip.some((x) => isInFolder(f.path, x)));
  }

  /**
   * The files of one kind of template: the Markdown files in its subfolder of the template folder (at any depth),
   * skipping the task, memo and goal folders when they lie inside it; with each its name, the path relative to the
   * subfolder without `.md`. Sorted by name; read from the vault on every call.
   */
  // @tg: implements:: [[openspec:templates#Template files]]
  // @tg: implements:: [[openspec:task-lists#Template files are not lists]]
  templateFiles(kind: "task" | "list"): { name: string; file: TFile }[] {
    const sub = this.templateSubfolder(kind);
    const template = this.templateFolder;
    const skip = [this.folder, this.memoFolder, this.goalFolder].filter((f) => f !== template && isInFolder(f, template));
    const prefix = isRootFolder(sub) ? "" : sub + "/";
    return this.app.vault
      .getMarkdownFiles()
      .filter((f) => isInFolder(f.path, sub) && !skip.some((x) => isInFolder(f.path, x)))
      .map((file) => ({ name: file.path.slice(prefix.length).replace(/\.md$/i, ""), file }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /** The folder of task templates or of list templates */
  templateSubfolder(kind: "task" | "list"): string {
    const s = this.getSettings();
    const name = kind === "task" ? s.templateTaskFolderName || DEFAULT_SETTINGS.templateTaskFolderName : s.templateListFolderName || DEFAULT_SETTINGS.templateListFolderName;
    return normalizePath(isRootFolder(this.templateFolder) ? name : `${this.templateFolder}/${name}`);
  }

  /**
   * Create the template `name` (cleaned like a list name) of `kind` with this content, and its folders. Returns its
   * name, "exists" if a template of that name exists (nothing is written), or null for a name that is empty once cleaned
   */
  // @tg: implements:: [[openspec:templates#Saving a task as a template]]
  // @tg: implements:: [[openspec:templates#Saving a list as a template]]
  // @tg: implements:: [[openspec:settings#Template folder setting]]
  async createTemplate(kind: "task" | "list", name: string, content: (name: string) => string): Promise<string | "exists" | null> {
    const clean = cleanListName(name);
    if (!clean) return null;
    const path = normalizePath(`${this.templateSubfolder(kind)}/${clean}.md`);
    if (this.app.vault.getAbstractFileByPath(path)) return "exists";
    // Inside the task folder the new file is no list: nothing needs to be read again
    this.markSelfWrite(path);
    await this.createFile(path, content(clean));
    return clean;
  }

  // @tg: implements:: [[openspec:task-lists#List order]]
  async moveList(name: string, delta: number) {
    const s = this.getSettings();
    const names = this.sortLists(this.listFiles()).map((e) => e.name);
    const orig = names.indexOf(name);
    if (orig < 0) return;
    const target = Math.max(0, Math.min(names.length - 1, orig + delta));
    if (target === orig) return;
    names.splice(orig, 1);
    names.splice(target, 0, name);
    s.listOrder = names;
    await this.saveSettings();
    await this.load();
    this.trigger("update");
  }

  // @tg: implements:: [[openspec:task-lists#List order]]
  async reorderList(fromName: string, toName: string) {
    if (fromName === toName) return;
    const s = this.getSettings();
    const names = this.sortLists(this.listFiles()).map((e) => e.name);
    const fromIdx = names.indexOf(fromName);
    const toIdx = names.indexOf(toName);
    if (fromIdx < 0 || toIdx < 0) return;
    names.splice(fromIdx, 1);
    names.splice(toIdx, 0, fromName);
    s.listOrder = names;
    await this.saveSettings();
    await this.load();
    this.trigger("update");
  }

  get folder(): string {
    const path = normalizePath(this.getSettings().folder || DEFAULT_SETTINGS.folder);
    return isRootFolder(path) ? ROOT_FOLDER : path;
  }

  get memoFolder(): string {
    const path = normalizePath(this.getSettings().memoFolder || DEFAULT_SETTINGS.memoFolder);
    return isRootFolder(path) ? ROOT_FOLDER : path;
  }

  // @tg: implements:: [[openspec:settings#Goal folder setting]]
  get goalFolder(): string {
    const path = normalizePath(this.getSettings().goalFolder || DEFAULT_SETTINGS.goalFolder);
    return isRootFolder(path) ? ROOT_FOLDER : path;
  }

  // @tg: implements:: [[openspec:settings#Template folder setting]]
  get templateFolder(): string {
    const path = normalizePath(this.getSettings().templateFolder || DEFAULT_SETTINGS.templateFolder);
    return isRootFolder(path) ? ROOT_FOLDER : path;
  }

  /** The names of the goal properties and state words, as configured (defaults for any missing) */
  goalNames(): GoalNames {
    const saved: Partial<GoalNames> = this.getSettings().goalNames || {};
    const out = { ...DEFAULT_SETTINGS.goalNames };
    for (const k of Object.keys(out) as (keyof GoalNames)[]) if (saved[k]) out[k] = saved[k];
    return out;
  }

  /** Create the file's folder (e.g. the list folder) if missing, so folders only appear once content is actually written */
  private async ensureParentFolder(path: string) {
    const slash = path.lastIndexOf("/");
    const dir = slash < 0 ? "" : path.slice(0, slash);
    if (dir && !this.app.vault.getAbstractFileByPath(dir)) {
      await this.app.vault.createFolder(dir).catch(() => {});
    }
  }

  private async createFile(path: string, content: string): Promise<TFile> {
    return this.writes.track(async () => {
      await this.ensureParentFolder(path);
      return this.app.vault.create(path, content);
    });
  }

  // @tg: implements:: [[openspec:localization#Language-dependent defaults]] {reviewed: "fp:d905558d59df"}
  // @tg: implements:: [[openspec:task-lists#Placeholder inbox]] {reviewed: "fp:d905558d59df"}
  async load() {
    this.releaseHolds();
    // Queued saves first: reading before them would drop their changes from memory
    await this.whenSaved();
    await this.readLists();
    await this.readFocusLog();
  }

  // ---------- Focus log and spent time ----------

  /** Vault path of the focus log (the setting, with `.md`) */
  get focusLogPath(): string {
    return normalizePath(this.getSettings().focusLogFile || DEFAULT_SETTINGS.focusLogFile);
  }

  /** Read the sessions of the focus log; none if the file does not exist */
  // @tg: implements:: [[openspec:focus-timer#Focus log]] {confidence: partial}
  async readFocusLog() {
    const file = this.app.vault.getAbstractFileByPath(this.focusLogPath);
    let text = "";
    if (file instanceof TFile) {
      try {
        text = await this.app.vault.read(file);
      } catch {
        text = "";
      }
    }
    this.focusEntries = parseFocusLog(text);
  }

  /** Append the line of a session to the focus log, creating the file with its heading if needed */
  // @tg: implements:: [[openspec:focus-timer#Focus log]] {confidence: partial}
  async appendFocusLog(record: FocusLogRecord) {
    const line = formatFocusLogLine(record);
    const path = this.focusLogPath;
    await this.writes.track(async () => {
      this.markSelfWrite(path);
      const file = this.app.vault.getAbstractFileByPath(path);
      if (file instanceof TFile) {
        await this.app.vault.process(file, (data) => appendFocusLogLine(data, line, tr("focus.logHeading")));
      } else {
        await this.createFile(path, appendFocusLogLine(null, line, tr("focus.logHeading")));
      }
    });
    await this.readFocusLog();
    this.trigger("update");
  }

  /** The top-level task of a task in a list (the task itself if it is one) */
  topLevelOf(list: ListInfo, task: TaskNode): TaskNode {
    return list.tasks.find((top) => top === task || !!findTask(top.children, task.id)) ?? task;
  }

  /** A reference to a task for the focus timer */
  refOf(list: ListInfo, task: TaskNode): TaskRef {
    const top = this.topLevelOf(list, task);
    return {
      id: task.id,
      list: list.name,
      title: task.title,
      due: task.due,
      createdAt: task.createdAt,
      blockId: task.blockId,
      tags: uniq([...(top.tags || []), ...(task.tags || [])]),
      parentTitle: top === task ? null : top.title,
      status: task.status,
    };
  }

  /**
   * Find the task of a reference: by its in-memory id, else by its block id, else by its list, title, date and
   * created date. Null if none matches.
   */
  // @tg: implements:: [[openspec:focus-timer#Finding the focused task]]
  // @tg: implements:: [[decisions#Timer finds its task by content]]
  findByRef(ref: TaskRef): { list: ListInfo; task: TaskNode } | null {
    if (ref.id) {
      const hit = this.find(ref.id);
      if (hit) return hit;
    }
    if (ref.blockId) {
      for (const l of this.lists) {
        let found: TaskNode | null = null;
        walkTasks(l.tasks, (t) => {
          if (!found && t.blockId === ref.blockId) found = t;
        });
        if (found) return { list: l, task: found };
      }
    }
    const list = this.list(ref.list);
    if (!list) return null;
    let found: TaskNode | null = null;
    walkTasks(list.tasks, (t) => {
      if (!found && t.title === ref.title && (t.due || null) === ref.due && (t.createdAt || null) === ref.createdAt) found = t;
    });
    return found ? { list, task: found } : null;
  }

  /**
   * Add focused minutes to a task's spent time: read the lists again first (another device may have changed the file
   * since it was read), find the task and save, as one undo step. Returns the task, or null if it was not found.
   */
  // @tg: implements:: [[openspec:focus-timer#Recording spent time]]
  // @tg: implements:: [[decisions#Spent time written once, after a fresh read]]
  async addSpent(ref: TaskRef, minutes: number): Promise<{ list: ListInfo; task: TaskNode } | null> {
    this.releaseHolds();
    await this.whenSaved();
    await this.readLists();
    const hit = this.findByRef(ref);
    if (!hit) {
      this.trigger("update");
      return null;
    }
    this.pushUndo(tr("undo.recordFocus", { title: hit.task.title }), [hit.list], { kind: "record-focus", hits: [hit], fields: { time: formatDuration(minutes) } });
    hit.task.spent = (hit.task.spent || 0) + minutes;
    await this.persist(hit.list);
    return hit;
  }

  /** Read every list file into memory, keeping the ids of tasks that are still there */
  private async readLists() {
    this.releaseHolds();
    const files = this.sortLists(this.listFiles());
    const oldIdBySig = new Map<string, string>();
    for (const l of this.lists) {
      walkTasks(l.tasks, (t) => {
        const sig = `${l.name}|${t.title}|${t.due || ""}|${t.status}`;
        if (!oldIdBySig.has(sig)) oldIdBySig.set(sig, t.id);
      });
    }

    const lists: ListInfo[] = [];
    for (const { file: f, name } of files) {
      let text = "";
      try {
        text = await this.app.vault.read(f);
      } catch {
        continue;
      }
      const { frontmatter, preamble, taskText } = splitListFile(text);
      const { tasks, texts } = parseTaskSection(taskText);
      walkTasks(tasks, (t) => {
        const sig = `${name}|${t.title}|${t.due || ""}|${t.status}`;
        const prev = oldIdBySig.get(sig);
        if (prev) {
          t.id = prev;
          oldIdBySig.delete(sig);
        }
      });
      lists.push({ name, path: f.path, frontmatter, preamble, tasks, texts, source: text });
    }
    if (lists.length === 0) {
      // No lists yet: offer an "Inbox" not yet written to disk; the file (and list folder) is created when the first task is added
      const inboxName = tr("common.inbox");
      lists.push({ name: inboxName, path: normalizePath(`${this.folder}/${inboxName}.md`), frontmatter: "", preamble: "", tasks: [] });
    }
    // A change saved while the files were read is not in what was read: read again once it is written
    if (this.writers.size) {
      await this.whenSaved();
      return this.readLists();
    }
    const signature = (ls: ListInfo[]) => JSON.stringify(ls.map((l) => [l.name, l.path, l.source ?? null]));
    if (signature(lists) !== signature(this.lists)) this.revision++;
    this.lists = lists;
    // The dependency index knows the tasks by their objects, and these are new
    this.deps.invalidate();
    await this.readGoals();

    const realNames = new Set(lists.map((l) => l.name));
    const s = this.getSettings();
    if (s.listColors) {
      let cleaned = false;
      for (const k of Object.keys(s.listColors)) {
        if (FAKE_REPEAT_NAMES.has(k) && !realNames.has(k)) {
          delete s.listColors[k];
          cleaned = true;
        }
      }
      if (cleaned) void this.saveSettings();
    }

  }

  /** The day-off tag of the settings (without `#`), or `""` when none is set */
  dayOffTag(): string {
    return this.getSettings().dayOffTag || "";
  }

  /** Whether a top-level task is a day-off task by the current settings */
  isDayOffTask(t: TaskNode): boolean {
    return isDayOffTask(t, this.dayOffTag());
  }

  /** The days off: every day a day-off task of any list appears on */
  // @tg: implements:: [[openspec:planning-boards#Days off]]
  dayOffDates(): Set<string> {
    return dayOffDates(this.lists.flatMap((l) => l.tasks), this.dayOffTag());
  }

  // @tg: implements:: [[openspec:task-operations#Automatic postponing of overdue tasks]]
  // @tg: implements:: [[decisions#Blocked and waiting tasks keep their date]]
  // @tg: implements:: [[openspec:task-operations#Proposed times belong to their day]]
  // @tg: implements:: [[openspec:task-operations#Deadlines are never moved by rescheduling]]
  async applyAutoPostpone(): Promise<number> {
    this.releaseHolds();
    const now = today();
    const tag = this.dayOffTag();
    const daysOff = this.dayOffDates();
    let totalCount = 0;
    this.deps.invalidate();
    const tasks: LogDraft["tasks"] = [];
    for (const l of this.lists) {
      let changed = false;
      walkTasks(l.tasks, (t, parent) => {
        if (t.status === " " && !t.shelved && t.due && t.due < now && !this.onHold(t) && !(parent === null && isDayOffTask(t, tag))) {
          const days = postponedDays(t.due, now, daysOff);
          const before = t.postponed || 0;
          tasks.push({ title: t.title, fields: { list: l.name, from: t.due, postponed: `${before} → ${before + days}` } });
          t.postponed = before + days;
          dropProposedTime(t, now);
          t.due = now;
          changed = true;
          totalCount++;
        }
      });
      if (changed) await this.persist(l, false);
    }
    if (totalCount > 0) {
      this.log({ kind: "autopostpone", title: null, count: totalCount, fields: { to: now }, tasks });
      this.trigger("update");
    }
    return totalCount;
  }

  // @tg: implements:: [[openspec:task-operations#Automatic postponing of overdue tasks]]
  async postponeAllOverdue(): Promise<number> {
    this.releaseHolds();
    const now = today();
    const tag = this.dayOffTag();
    // Day-off tasks are markers of free days, not work: they keep their dates
    const overdue = (t: TaskNode, parent: TaskNode | null) => t.status === " " && !t.shelved && !!t.due && t.due < now && !(parent === null && isDayOffTask(t, tag));
    const affected: ListInfo[] = [];
    for (const l of this.lists) {
      let has = false;
      walkTasks(l.tasks, (t, parent) => {
        if (overdue(t, parent)) has = true;
      });
      if (has) affected.push(l);
    }
    if (!affected.length) return 0;
    const undo = this.pushUndo(tr("undo.postponeOverdue"), affected);
    let count = 0;
    const tasks: LogDraft["tasks"] = [];
    for (const l of affected) {
      walkTasks(l.tasks, (t, parent) => {
        if (overdue(t, parent) && t.due) {
          const days = overdueDays(t.due, now);
          const before = t.postponed || 0;
          tasks.push({ title: t.title, fields: { list: l.name, from: t.due, postponed: `${before} → ${before + days}` } });
          t.postponed = before + days;
          dropProposedTime(t, now);
          t.due = now;
          count++;
        }
      });
      await this.persist(l, false);
    }
    this.log({ kind: "postpone-overdue", title: null, count, fields: { to: now }, tasks }, undo);
    this.trigger("update");
    return count;
  }

  list(name: string): ListInfo | undefined {
    return this.lists.find((l) => l.name === name);
  }

  find(id: string): { list: ListInfo; task: TaskNode } | null {
    for (const l of this.lists) {
      const t = findTask(l.tasks, id);
      if (t) return { list: l, task: t };
    }
    return null;
  }

  /**
   * Locate a task's line number (0-based) in its list file.
   * Maps the task's pre-order position in the tree to the re-parsed file content; if the file was changed externally and no longer matches,
   * falls back to matching by title, returning null if still not found.
   */
  // @tg: implements:: [[openspec:task-operations#Locating a task in its file]]
  async locateTask(id: string): Promise<{ path: string; line: number | null } | null> {
    // The file has to hold the task where the store has it
    await this.whenSaved();
    const hit = this.find(id);
    if (!hit) return null;
    const { list, task } = hit;
    let index = -1;
    let i = 0;
    walkTasks(list.tasks, (t) => {
      if (t === task) index = i;
      i++;
    });
    const file = this.app.vault.getAbstractFileByPath(list.path);
    if (!(file instanceof TFile)) return { path: list.path, line: null };
    let text = "";
    try {
      text = await this.app.vault.read(file);
    } catch {
      return { path: list.path, line: null };
    }
    const { taskText, taskLineOffset } = splitListFile(text);
    const parsed: { node: TaskNode; line: number }[] = [];
    parseMarkdown(taskText, undefined, (node, lineIdx) => parsed.push({ node, line: taskLineOffset + lineIdx }));
    const atIndex = parsed[index];
    if (atIndex && atIndex.node.title === task.title) return { path: list.path, line: atIndex.line };
    const byTitle = parsed.find((p) => p.node.title === task.title);
    return { path: list.path, line: byTitle ? byTitle.line : null };
  }

  /**
   * Change of field names or emoji shorthand setting: don't rewrite existing files, just re-read lists with the new settings.
   * Files only use the new form the next time the plugin saves that list.
   */
  // @tg: implements:: [[openspec:task-file-format#Field values and renaming]]
  async applyFieldFormat(next: { names?: FieldNames; emoji?: boolean }) {
    if (next.names) setFieldNames(next.names);
    if (next.emoji !== undefined) setEmojiShorthands(next.emoji);
    await this.load();
    this.trigger("update");
  }

  /** Re-parse lists after switching the date emoji (files are written with the new emoji on their next save) */
  // @tg: implements:: [[openspec:task-file-format#Selectable date emoji]]
  async applyDayEmoji(next: DayEmoji) {
    setDayEmoji(next);
    await this.load();
    this.trigger("update");
  }

  /**
   * Save a changed list. The view is updated at once and the file is written in the background: the text is queued
   * and the list's writer writes the newest queued text, one write at a time. A write that fails, or that finds the
   * file changed since the store last read or wrote it, rolls the list back to the file (see `rollBack`).
   * Resolves as soon as the save is queued; `whenSaved()` waits for the writes.
   */
  // @tg: implements:: [[openspec:task-lists#Saving in the background]] {reviewed: "fp:119947c24387"}
  // @tg: implements:: [[openspec:list-figures#Writing the list figures]]
  private async persist(list: ListInfo, emit = true) {
    // A held task is completed in the file: never write it back as open
    for (const [id, h] of this.held) if (findTask(list.tasks, id)) this.releaseHold(h.task.id);
    walkTasks(list.tasks, settlePlaceholders);
    if (this.listFiguresOn()) list.frontmatter = setFrontmatterProps(list.frontmatter, listFigures(list.tasks));
    list.pending = this.formatListFile(list);
    this.revision++;
    this.queued.set(list.path, list);
    if (!this.writers.has(list.path)) {
      const path = list.path;
      const run: Promise<void> = this.writeQueued(path).finally(() => {
        if (this.writers.get(path) === run) this.writers.delete(path);
      });
      this.writers.set(path, run);
    }
    if (emit) this.trigger("update");
  }

  /** Write the queued text of the list at `path` until none is left; on failure, roll the list back */
  private async writeQueued(path: string) {
    // Let the operation that queued the save finish first, so its other lists are queued too
    await Promise.resolve();
    let list: ListInfo | undefined;
    try {
      await this.writes.track(async () => {
        while ((list = this.queued.get(path)) && list.pending !== undefined) {
          const text = list.pending;
          // The undo steps recorded so far changed the list to `text` or earlier
          const covered = this.unsavedUndo.get(path)?.length ?? 0;
          if (text !== list.source) await this.writeListFile(list, text);
          list.source = text;
          if (list.pending === text) {
            list.pending = undefined;
            if (this.queued.get(path) === list) this.queued.delete(path);
          }
          const unsaved = this.unsavedUndo.get(path);
          if (unsaved) {
            unsaved.splice(0, covered);
            if (!unsaved.length) this.unsavedUndo.delete(path);
          }
        }
        // Done: a save queued from now on starts a writer of its own
        this.queued.delete(path);
        this.writers.delete(path);
      });
    } catch (err) {
      this.queued.delete(path);
      if (list) await this.rollBack(list, err);
    }
  }

  /** Write `text` to the list's file, unless the file no longer holds the text the store last read or wrote */
  private async writeListFile(list: ListInfo, text: string) {
    const file = this.app.vault.getAbstractFileByPath(list.path);
    this.markSelfWrite(list.path);
    if (file instanceof TFile) {
      let changed = false;
      await this.app.vault.process(file, (data) => {
        if (list.source !== undefined && data !== list.source) {
          changed = true;
          return data;
        }
        return text;
      });
      if (changed) throw new SaveConflictError(list.path);
    } else if (list.source !== undefined) {
      // Read or written before, and gone now
      throw new SaveConflictError(list.path);
    } else {
      await this.createFile(list.path, text);
    }
  }

  /**
   * Undo the unsaved changes to a list after its save failed: read the list back from its file, drop those changes
   * from the undo steps and tell the plugin (`"save-failed"` with the list's name and whether the file was changed
   * outside the plugin)
   */
  // @tg: implements:: [[openspec:task-lists#Failed saves]]
  private async rollBack(list: ListInfo, err: unknown) {
    list.pending = undefined;
    const unsaved = this.unsavedUndo.get(list.path) ?? [];
    this.unsavedUndo.delete(list.path);
    for (const entry of unsaved) {
      entry.snapshots = entry.snapshots.filter((s) => s.path !== list.path);
      if (!entry.snapshots.length) this.undoStack = this.undoStack.filter((e) => e !== entry);
    }
    for (const [id, h] of this.held) {
      if (findTask(list.tasks, id)) {
        clearTimeout(h.timer);
        this.held.delete(id);
      }
    }
    await this.rereadList(list);
    this.trigger("update");
    this.trigger("save-failed", list.name, err instanceof SaveConflictError);
  }

  /** Read one list back from its file, keeping the ids of its tasks (also of tasks whose status differs) */
  private async rereadList(list: ListInfo) {
    const file = this.app.vault.getAbstractFileByPath(list.path);
    let text: string | null = null;
    if (file instanceof TFile) {
      try {
        text = await this.app.vault.read(file);
      } catch {
        text = null;
      }
    }
    if (text === null) {
      if (list.source === undefined) {
        // Never written (the placeholder inbox): back to empty
        list.tasks = [];
        list.texts = undefined;
      } else {
        this.lists = this.lists.filter((l) => l !== list);
      }
      return;
    }
    const { frontmatter, preamble, taskText } = splitListFile(text);
    const { tasks, texts } = parseTaskSection(taskText);
    const strict = new Map<string, string>();
    const loose = new Map<string, string>();
    walkTasks(list.tasks, (t) => {
      const sig = `${t.title}|${t.due || ""}`;
      if (!strict.has(`${sig}|${t.status}`)) strict.set(`${sig}|${t.status}`, t.id);
      if (!loose.has(sig)) loose.set(sig, t.id);
    });
    const used = new Set<string>();
    walkTasks(tasks, (t) => {
      const sig = `${t.title}|${t.due || ""}`;
      const prev = strict.get(`${sig}|${t.status}`) ?? loose.get(sig);
      if (prev && !used.has(prev)) {
        t.id = prev;
        used.add(prev);
      }
    });
    Object.assign(list, { frontmatter, preamble, tasks, texts, source: text, pending: undefined });
    this.revision++;
  }

  /** Resolves once every queued save has been written (or rolled back) */
  async whenSaved(): Promise<void> {
    while (this.writers.size) await Promise.all([...this.writers.values()]);
  }

  /** Whether the task was completed by `toggle` with `holdOpenMs` and is still shown as open */
  isCompletionHeld(id: string): boolean {
    return this.held.has(id);
  }

  /** Show a held completion: the task now appears completed in the view */
  // @tg: implements:: [[openspec:task-rows#Checking animation]]
  releaseHold(id: string) {
    const h = this.held.get(id);
    if (!h) return;
    clearTimeout(h.timer);
    this.held.delete(id);
    h.task.status = h.status;
    h.task.completedAt = h.completedAt;
    this.trigger("update");
  }

  /** Show every held completion; every operation that reads or changes tasks starts with this */
  private releaseHolds() {
    if (!this.held.size) return;
    for (const h of this.held.values()) {
      clearTimeout(h.timer);
      h.task.status = h.status;
      h.task.completedAt = h.completedAt;
    }
    this.held.clear();
    this.trigger("update");
  }

  /** Creates a list file; returns the list's name (cleaned up for the file system), or null if none was created */
  // @tg: implements:: [[openspec:task-lists#Creating lists]] {reviewed: "fp:9727972a1153"}
  // @tg: implements:: [[openspec:task-lists#Duplicate and new list files]]
  // @tg: implements:: [[openspec:templates#New list from a template]]
  async addList(name: string, starter?: ListStarter): Promise<string | null> {
    const target = this.listTarget(name);
    if (!target) return null;
    const { name: safe, path } = target;
    if (this.app.vault.getAbstractFileByPath(path)) return null;
    this.markSelfWrite(path);
    const body = starter ? starter.body(safe) : null;
    let frontmatter = starter?.frontmatter ?? "";
    if (this.listFiguresOn()) frontmatter = setFrontmatterProps(frontmatter, listFigures(body ? parseTaskSection(splitListFile(`# x\n\n${body.text}`).taskText).tasks : []));
    await this.createFile(path, `${frontmatter}# ${listTitle(safe)}\n\n${body?.text ?? ""}`);
    const s = this.getSettings();
    // The appearance of a template: in the file's frontmatter already, or into the settings while it is kept there
    if (starter && !this.appearanceInFrontmatter()) {
      if (starter.color) s.listColors = { ...(s.listColors || {}), [safe]: starter.color };
      if (starter.icon) s.listIcons = { ...(s.listIcons || {}), [safe]: starter.icon };
    }
    this.colorOf(safe);
    // The whole order, not just the new name: lists missing from it are shown after those in it
    s.listOrder = [...this.sortLists(this.listFiles()).map((e) => e.name).filter((n) => n !== safe), safe];
    await this.saveSettings();
    await this.load();
    this.log({ kind: "add-list", title: safe, count: null, fields: {}, tasks: [] });
    this.trigger("update");
    return safe;
  }

  /** Contexts with the default list `from` keep it under its new name `to` */
  // @tg: implements:: [[openspec:contexts#Default list of a context]]
  private followDefaultListOfContexts(from: string, to: string) {
    for (const c of this.getSettings().contexts || []) if (c.defaultList === from) c.defaultList = to;
  }

  /**
   * Delete a list: its file goes to the trash as Obsidian is set up, its color, icon, order entry and pin leave the
   * settings. One undo step, which holds the file's text, so undoing needs nothing from the trash
   */
  // @tg: implements:: [[openspec:task-lists#Deleting lists]]
  // @tg: implements:: [[openspec:task-lists#Undoing a list deletion]]
  async deleteList(name: string): Promise<boolean> {
    this.releaseHolds();
    // A save queued under the old path would recreate the file
    await this.whenSaved();
    const list = this.list(name);
    if (!list) return false;
    const taskCount = list.tasks.length;
    const file = this.app.vault.getAbstractFileByPath(list.path);
    let step: UndoEntry | undefined;
    await this.writes.track(async () => {
      if (file) {
        // The file as it is now, also with an edit from outside that was not read yet
        const content = file instanceof TFile ? await this.app.vault.read(file) : (list.source ?? this.formatListFile(list));
        this.markSelfWrite(list.path);
        await this.app.fileManager.trashFile(file);
        step = { label: tr("undo.deleteList", { title: name }), snapshots: [{ path: list.path, name, content }] };
        this.addUndoStep(step);
      }
      const taken = takeListSettings(this.getSettings(), name);
      if (step) step.deletedList = taken;
      await this.saveSettings();
      await this.load();
    });
    this.log({ kind: "delete-list", title: name, count: null, fields: { tasks: String(taskCount) }, tasks: [] }, step);
    this.trigger("update");
    return true;
  }

  // @tg: implements:: [[openspec:task-lists#Renaming lists]] {reviewed: "fp:7e59fb9f00fe"}
  async renameList(oldName: string, newName: string): Promise<boolean> {
    this.releaseHolds();
    // A save queued under the old path would recreate the file
    await this.whenSaved();
    const target = this.listTarget(newName);
    if (!target || target.name === oldName) return false;
    const { name: safe, path: targetPath } = target;
    const list = this.list(oldName);
    if (!list) return false;
    const file = this.app.vault.getAbstractFileByPath(list.path);
    if (!file) return false;
    if (this.app.vault.getAbstractFileByPath(targetPath)) return false;
    const s = this.getSettings();
    if (s.listColors?.[oldName]) {
      s.listColors[safe] = s.listColors[oldName];
      delete s.listColors[oldName];
    }
    if (s.listIcons?.[oldName]) {
      s.listIcons[safe] = s.listIcons[oldName];
      delete s.listIcons[oldName];
    }
    s.listOrder = (s.listOrder || []).map((n) => (n === oldName ? safe : n));
    s.pinnedLists = (s.pinnedLists || []).map((n) => (n === oldName ? safe : n));
    this.followDefaultListOfContexts(oldName, safe);
    if (this.lastAddList === oldName) this.lastAddList = safe;
    await this.writes.track(async () => {
      await this.saveSettings();
      this.markSelfWrite(list.path);
      this.markSelfWrite(targetPath);
      await this.ensureParentFolder(targetPath);
      await this.app.fileManager.renameFile(file, targetPath);
      const f = this.app.vault.getAbstractFileByPath(targetPath);
      if (f instanceof TFile) {
        const content = await this.app.vault.read(f);
        await this.app.vault.modify(f, content.replace(/^#.*$/m, `# ${listTitle(safe)}`));
      }
      await this.load();
    });
    this.log({ kind: "rename-list", title: safe, count: null, fields: { from: oldName }, tasks: [] });
    this.trigger("update");
    return true;
  }

  /**
   * Add a task parsed from `input`: values typed in it win over `defaults` (the dialog's fields or the context), and
   * tags from both are combined. A top-level task also gets the list's defaults for new tasks, unless the caller
   * applied them already: the default date if nothing else gives a date, and the default tags.
   */
  // @tg: implements:: [[openspec:task-operations#Adding a task]] {reviewed: "fp:95814fe8b8a5"}
  // @tg: implements:: [[openspec:task-operations#List defaults apply to new top-level tasks only]] {reviewed: "fp:95814fe8b8a5"}
  async addTask(listName: string, input: string, parentId?: string, defaults?: AddTaskDefaults, literal = false): Promise<string | null> {
    this.releaseHolds();
    const list = this.list(listName);
    if (!list || !input.trim()) return null;
    // literal: the title as given, without quick-add parsing (the plugin API's `addTask(fields)`)
    const p = literal ? { ...literalInput(input) } : parseSmartInput(input);
    let mergedTags = mergeTags(defaults?.tags || [], p.tags);
    let dueVal = p.due ?? defaults?.due ?? null;
    if (!parentId && !defaults?.listDefaultsApplied) {
      const fromList = this.listDefaults(listName);
      mergedTags = mergeTags(mergedTags, fromList.tags);
      if (!dueVal && !defaults?.noDate && !defaults?.startDate && !defaults?.extra?.placeholders?.due && fromList.date) dueVal = resolveDefaultDate(fromList.date, today()) || null;
    }
    const startVal = defaults?.startDate || null;
    const finalStart = startVal && dueVal && startVal > dueVal ? dueVal : startVal;
    const finalDue = startVal && dueVal && startVal > dueVal ? startVal : dueVal;
    const stVal: TaskStatus = defaults?.status || " ";
    const node: TaskNode = {
      ...blankNode(),
      title: p.title,
      status: stVal,
      createdAt: this.createdDate(),
      startDate: finalStart,
      due: finalDue,
      deadline: p.deadline ?? defaults?.deadline ?? null,
      time: p.time ?? defaults?.time ?? null,
      repeat: p.repeat ?? defaults?.repeat ?? null,
      important: p.important || !!defaults?.important,
      urgent: p.urgent || !!defaults?.urgent,
      completedAt: stVal !== " " ? (defaults?.completedAt || finalDue || today()) : null,
      tags: mergedTags,
      note: defaults?.note ? [...defaults.note] : [],
      goals: (defaults?.goals || []).map((g) => this.goalLinkText(g, list.path)),
    };
    const extra = defaults?.extra;
    if (extra) {
      if (extra.shelved) node.shelved = true;
      if (extra.estimate) node.estimate = extra.estimate;
      if (extra.spent) node.spent = extra.spent;
      if (extra.waiting?.length) node.waiting = [...extra.waiting];
      if (extra.since) node.since = extra.since;
      if (extra.placeholders) node.placeholders = { ...extra.placeholders };
      if (extra.blockedBy?.length) node.blockedBy = [...extra.blockedBy];
      for (const g of extra.goals ?? []) if (!node.goals.includes(g)) node.goals.push(g);
    }
    const planned = defaults?.blockers ? this.planBlockers(defaults.blockers, null, list) : null;
    if (planned) node.blockedBy = planned.links;
    applyQuickFields(node, { ...noFields(), links: defaults?.links ?? [] });
    applyQuickFields(node, p);
    // @tg: implements:: [[openspec:task-file-format#Block ids written on request]] {reviewed: "fp:1ee7128a56bc"}
    if (defaults?.withBlockId) node.blockId = this.freshBlockId(list);
    if (defaults?.fill) {
      node.title = defaults.fill(node.title);
      node.note = node.note.map(defaults.fill);
    }
    for (const sub of defaults?.subtasks || []) {
      if (sub.node) {
        node.children.push(sub.node);
        continue;
      }
      if (!sub.title.trim()) continue;
      const sp = literal ? literalInput(sub.title) : parseSmartInput(sub.title);
      const child: TaskNode = {
        ...blankNode(),
        title: sp.title,
        status: sub.done ? "x" : " ",
        createdAt: node.createdAt,
        due: sp.due,
        deadline: sp.deadline ?? null,
        time: sp.time,
        repeat: sp.repeat,
        important: sp.important,
        urgent: sp.urgent,
        completedAt: sub.done ? today() : null,
        tags: sp.tags,
      };
      applyQuickFields(child, sp);
      node.children.push(child);
    }
    const typed = this.typedBlockers(literal ? [] : [{ task: node, list }], parentId, planned?.links);
    const blockerLists = [...new Set([...(planned?.lists ?? []), ...typed.lists])].filter((l) => l !== list);
    const undo = this.pushUndo(tr("undo.add", { title: node.title }), [list, ...blockerLists]);
    planned?.assign();
    typed.apply();
    if (parentId) {
      const parent = findTask(list.tasks, parentId);
      if (parent) parent.children.push(node);
      else list.tasks.push(node);
    } else {
      list.tasks.push(node);
    }
    this.log({ kind: "add", title: node.title, count: null, fields: { list: list.name }, tasks: [] }, undo);
    for (const l of blockerLists) await this.persist(l, false);
    await this.persist(list);
    return node.id;
  }

  /**
   * Add a task made from a template (see `useTemplateTask`) with its subtasks to the end of a list, as one undo step.
   * Where the task sets no value of its own, `tags` and the list's defaults for new tasks apply as to a typed task.
   */
  // @tg: implements:: [[openspec:inline-add-row#Templates in the field]]
  // @tg: implements:: [[openspec:templates#Tasks made from a template]]
  async addTemplateTask(listName: string, node: TaskNode, tags: string[] = []): Promise<string | null> {
    this.releaseHolds();
    const list = this.list(listName);
    if (!list) return null;
    const fromList = this.listDefaults(listName);
    node.tags = mergeTags(mergeTags(node.tags, tags), fromList.tags);
    if (!node.due && !node.startDate && !node.placeholders?.due && fromList.date) node.due = resolveDefaultDate(fromList.date, today()) || null;
    const undo = this.pushUndo(tr("undo.add", { title: node.title }), [list]);
    list.tasks.push(node);
    this.log({ kind: "add", title: node.title, count: null, fields: { list: list.name }, tasks: [] }, undo);
    await this.persist(list);
    return node.id;
  }

  // @tg: implements:: [[openspec:task-operations#Editing a task]]
  // @tg: implements:: [[openspec:task-operations#Postponed counter on rescheduling]]
  // @tg: implements:: [[openspec:task-operations#Proposed times belong to their day]]
  // @tg: implements:: [[openspec:task-operations#Deadlines are never moved by rescheduling]]
  async update(id: string, patch: Partial<TaskNode>, emit = true) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit) return;
    const t = hit.task;
    const undo = this.pushUndo(tr("undo.edit", { title: t.title }), [hit.list]);
    this.log({ kind: "edit", title: patch.title?.trim() || t.title, count: null, fields: { list: hit.list.name }, tasks: [] }, undo);
    applyPatch(t, patch);
    await this.persist(hit.list, emit);
  }

  /**
   * Change the fields in `patch` and, with `targetList`, move the task to the end of that list, as one undo step:
   * like `update` followed by `moveTask`; with `blockers`, these replace the tasks it is blocked by. Fields that already
   * have the given value are left out; returns whether anything changed (nothing is written or recorded otherwise)
   */
  // @tg: implements:: [[openspec:task-operations#Editing a task]]
  // @tg: implements:: [[openspec:task-operations#Postponed counter on rescheduling]]
  // @tg: implements:: [[openspec:task-operations#Proposed times belong to their day]]
  async edit(id: string, patch: Partial<TaskNode>, targetList?: string, blockers?: BlockerSpec[]): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit) return false;
    const t = hit.task;
    const target = targetList !== undefined ? this.list(targetList) : hit.list;
    if (!target) return false;
    const plan = blockers ? this.planBlockers(blockers, t, target) : null;
    if (plan) patch = { ...patch, blockedBy: plan.links };
    const changed = (Object.keys(patch) as (keyof TaskNode)[]).filter((k) => JSON.stringify(patch[k]) !== JSON.stringify(t[k]) || (!patch[k] && k in (t.placeholders ?? {})));
    const moves = target !== hit.list;
    if (!changed.length && !moves) return false;
    const label = moves && !changed.length ? tr("undo.move", { title: t.title, targetName: target.name }) : tr("undo.edit", { title: t.title });
    const kind = !changed.length ? "move" : changed.every((k) => k === "due") && !moves ? "reschedule" : "edit";
    const blockerLists = plan?.lists.filter((l) => l !== hit.list && l !== target) ?? [];
    this.pushUndo(label, [...(moves ? [hit.list, target] : [hit.list]), ...blockerLists], { kind, hits: [hit] });
    plan?.assign();
    if (changed.includes("due")) countPostponed(t, patch.due ?? null);
    // As in the view: a time set is the user's, a new date without one drops a proposed time
    if (changed.includes("time")) {
      if (!changed.includes("proposed")) t.proposed = false;
    } else if (changed.includes("due")) {
      dropProposedTime(t, patch.due ?? null);
    }
    dropPlaceholders(t, changed);
    for (const k of changed) (t as unknown as Record<string, unknown>)[k] = patch[k];
    if (moves) {
      const detached = detachTask(hit.list.tasks, id);
      if (detached) target.tasks.push(detached);
      await this.persist(hit.list, false);
    }
    for (const l of blockerLists) await this.persist(l, false);
    await this.persist(target);
    return true;
  }

  /**
   * Set a task's status (open, completed or failed) as one undo step, as `toggle` would: a completed repeating task
   * spawns its next occurrence. Returns false, without writing, if the task already has that status
   */
  // @tg: implements:: [[openspec:task-operations#Completing, failing and reopening]]
  // @tg: implements:: [[openspec:focus-timer#Closing or deleting the focused task]] {confidence: partial}
  async setStatus(id: string, status: TaskStatus, completedAt?: string): Promise<boolean> {
    return this.reportUnblocked(async () => {
      if (this.held.has(id)) this.releaseHold(id);
      this.releaseHolds();
      const hit = this.find(id);
      if (!hit || hit.task.status === status) return false;
      this.changeStatus(hit, status, completedAt);
      await this.persist(hit.list);
      return true;
    });
  }

  /** Give a task another status (with a completion note, if closed), as one logged undo step; the caller saves its list */
  private changeStatus({ list, task: t }: Hit, status: TaskStatus, completedAt?: string, completionNote = "") {
    const kind = status === " " ? "reopen" : status === "-" ? "fail" : "complete";
    const undo = this.pushUndo(phraseOf(kind, t.title, null, {}), [list]);
    const fields: Record<string, string> = { list: list.name, from: statusWord(t.status) };
    if (t.status !== " " && t.completedAt) fields.completed = t.completedAt;
    fields.to = statusWord(status);
    // A focus session on the task ends here: its time is recorded with the status change
    const focused = t.status === " " ? (this.onClose?.(t) ?? 0) : 0;
    if (focused > 0) t.spent = (t.spent || 0) + focused;
    t.status = status;
    t.completedAt = status === " " ? null : completedAt || today();
    const next = status === "x" && t.repeat ? this.spawnNextRepeatIfNeeded(list, t) : null;
    if (next) fields.next = next;
    // After the next occurrence was copied from the task, which must not carry this note
    if (status !== " ") addCompletionNote(t, completionNote);
    this.log({ kind, title: t.title, count: null, fields, tasks: [] }, undo);
  }

  /**
   * Give a task a block id (`qx-` and six lower-case letters or digits that no block of its file uses), written last on
   * its line, as one undo step. Returns the task's block id; a task that has one keeps it and nothing is written
   */
  // @tg: implements:: [[openspec:task-file-format#Block ids written on request]] {reviewed: "fp:ff931ddbdcd0"}
  async pin(id: string): Promise<string | null> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit) return null;
    if (hit.task.blockId) return hit.task.blockId;
    const blockId = this.freshBlockId(hit.list);
    this.pushUndo(tr("undo.pin", { title: hit.task.title }), [hit.list], { kind: "pin", hits: [hit] });
    hit.task.blockId = blockId;
    await this.persist(hit.list);
    return blockId;
  }

  /**
   * A block id for a task of `list` written on request (`pin`, "Replace selection with link"): `qx-` and six lower-case
   * letters or digits that no block of the file and no id in `taken` uses
   */
  // @tg: implements:: [[openspec:task-file-format#Block ids written on request]]
  freshBlockId(list: ListInfo, taken: Iterable<string> = []): string {
    const used = new Set<string>([...taken].map((x) => x.toLowerCase()));
    const text = list.pending ?? list.source ?? "";
    for (const m of text.matchAll(/(?:^|\s)\^([A-Za-z0-9-]+)[ \t]*$/gm)) used.add(m[1].toLowerCase());
    walkTasks(list.tasks, (t) => t.blockId && used.add(t.blockId.toLowerCase()));
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let blockId = "";
    do {
      blockId = "qx-";
      for (let i = 0; i < 6; i++) blockId += chars[Math.floor(Math.random() * chars.length)];
    } while (used.has(blockId));
    return blockId;
  }

  /**
   * Complete (or with `fail`, fail) an open task, or reopen a closed one; `completedAt` dates the completion on another
   * day than today. With `holdOpenMs`, a completed task is saved at once but shown as open until `releaseHold`.
   */
  // @tg: implements:: [[openspec:task-operations#Completing, failing and reopening]]
  // @tg: implements:: [[openspec:focus-timer#Closing or deleting the focused task]] {confidence: partial}
  async toggle(id: string, fail = false, completedAt?: string, holdOpenMs?: number) {
    return this.reportUnblocked(() => this.toggleTask(id, fail, completedAt, holdOpenMs));
  }

  /**
   * Complete (or with `fail`, fail) an open task with a completion note (see `addCompletionNote`), as one undo step; a
   * repeating task's next occurrence is made without the note. An empty note just closes the task. A task that isn't open
   * is left alone.
   */
  // @tg: implements:: [[openspec:task-operations#Completing with a note]]
  // @tg: implements:: [[decisions#Completion note in the title or the note]]
  async completeWithNote(id: string, note: string, completedAt?: string, fail = false) {
    this.releaseHolds();
    if (this.find(id)?.task.status !== " ") return;
    return this.reportUnblocked(() => this.toggleTask(id, fail, completedAt, undefined, note));
  }

  private async toggleTask(id: string, fail: boolean, completedAt?: string, holdOpenMs?: number, completionNote = "") {
    // A held task is completed already, though shown as open: toggling it (e.g. from its menu) only shows that
    if (this.held.has(id)) {
      this.releaseHold(id);
      return;
    }
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit) return;
    const t = hit.task;
    this.changeStatus(hit, t.status !== " " ? " " : fail ? "-" : "x", completedAt, completionNote);
    const hold = holdOpenMs !== undefined && t.status !== " ";
    const saved = this.persist(hit.list, !hold);
    if (hold) {
      // Saved as completed, shown as open until the view's animation ends (`releaseHold`), at the latest after `holdOpenMs`
      this.held.set(id, { task: t, status: t.status, completedAt: t.completedAt ?? null, timer: setTimeout(() => this.releaseHold(id), holdOpenMs) });
      t.status = " ";
      t.completedAt = null;
      this.trigger("update");
    }
    await saved;
  }

  // @tg: implements:: [[openspec:task-operations#Deleting tasks]]
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  // @tg: implements:: [[openspec:recently-deleted#Keeping deleted tasks]]
  async remove(id: string) {
    this.releaseHolds();
    const first = this.find(id);
    if (!first) return;
    const kept = await this.keepDeleted([first]);
    // The task may have changed while it was kept
    const hit = this.find(id);
    if (!hit) return;
    await this.reportUnblocked(async () => {
      const links = this.blockerLinksTo([hit.task], hit.list, null);
      const undo = this.pushUndo(tr("undo.delete", { title: hit.task.title }), [hit.list, ...links.lists]);
      this.forgetOnUndo(undo, kept);
      this.onRemove?.(subtreeIdSet([hit.task]));
      removeTask(hit.list.tasks, id);
      links.apply();
      this.log({ kind: "delete", title: hit.task.title, count: null, fields: { list: hit.list.name }, tasks: [] }, undo);
      for (const l of links.lists) if (l !== hit.list) await this.persist(l, false);
      await this.persist(hit.list);
    });
  }

  /** The entry of the deleted tasks file for a task about to be deleted */
  private deletedEntry(h: Hit): DeletedEntry {
    const { day, time } = localStamp();
    const parent = h.list.tasks.includes(h.task) ? null : this.parentOf(h.task.id);
    return { time: `${day} ${time}`, list: h.list.name, parent: parent?.title ?? null, lines: serializeTask(h.task).split("\n") };
  }

  /**
   * Keep tasks about to be deleted in the deleted tasks file, unless keeping is off. Returns the entries written; if
   * the file cannot be written, none, after telling the plugin (`"keep-failed"`)
   */
  // @tg: implements:: [[openspec:recently-deleted#Keeping deleted tasks]]
  private async keepDeleted(hits: Hit[]): Promise<DeletedEntry[]> {
    if (this.deleted.retention === "off" || !hits.length) return [];
    const entries = hits.map((h) => this.deletedEntry(h));
    try {
      await this.deleted.add(entries);
      return entries;
    } catch {
      this.trigger("keep-failed");
      return [];
    }
  }

  /**
   * For names of lists in an entry of the log or the deleted tasks file: the list each means today, following the
   * renames logged after the entry, else a list that has the name itself
   */
  // @tg: implements:: [[openspec:activity-log#Lists renamed since]]
  private async loggedLists(at: LogPlace): Promise<(name: string | undefined) => { name: string; list: ListInfo | undefined }> {
    await this.activity.file.settled();
    const later = entriesAfter(await this.activity.days(), at);
    return (name = "") => {
      const now = followRenames(later, name);
      const list = this.list(now) ?? this.list(name);
      return { name: list?.name ?? now, list };
    };
  }

  /** Undoing the deletion takes its entries out of the deleted tasks file again, if they are still there */
  // @tg: implements:: [[openspec:recently-deleted#Undoing deletions and restores]]
  private forgetOnUndo(undo: UndoEntry, kept: DeletedEntry[]) {
    if (kept.length) undo.onUndo = [...(undo.onUndo ?? []), () => this.deleted.remove(kept)];
  }

  /**
   * Restore a kept task: append it with its subtasks and note to the list it was deleted from (under the name it has
   * now, created again if it is gone) or to `listName`; a subtask deleted on its own goes under the first task titled like its parent. Removes its
   * entry from the deleted tasks file. Returns the list and whether it was created, or null if nothing was restored
   */
  // @tg: implements:: [[openspec:recently-deleted#Restoring a deleted task]]
  async restoreDeleted(entry: DeletedEntry, listName?: string): Promise<{ list: string; created: boolean } | null> {
    this.releaseHolds();
    const nodes = parseMarkdown(entry.lines.join("\n"));
    if (!nodes.length) return null;
    const [day, time] = entry.time.split(" ");
    let { name, list } = listName
      ? { name: listName, list: this.list(listName) }
      : (await this.loggedLists({ day, time, is: isDeletionOf(nodes[0].title, entry.list) }))(entry.list);
    let created = false;
    if (!list) {
      const made = await this.addList(name);
      list = made ? this.list(made) : undefined;
      if (!list || !made) return null;
      name = made;
      created = true;
    }
    const undo = this.pushUndo(tr("undo.restore", { title: nodes[0].title }), [list]);
    let parent: TaskNode | null = null;
    if (!listName && entry.parent) {
      walkTasks(list.tasks, (t) => {
        if (!parent && t.title === entry.parent) parent = t;
      });
    }
    if (parent) (parent as TaskNode).children.push(...nodes);
    else list.tasks.push(...nodes);
    await this.persist(list);
    await this.deleted.remove([entry]).catch(() => 0);
    // @tg: implements:: [[openspec:recently-deleted#Undoing deletions and restores]] {reviewed: "fp:1ee7128a56bc"}
    undo.onUndo = [() => this.deleted.putBack([entry])];
    this.log({ kind: "restore", title: nodes[0].title, count: null, fields: { list: name }, tasks: [] }, undo);
    return { list: name, created };
  }

  /** Remove kept tasks from the deleted tasks file for good (not undoable); null: all of them ("Empty") */
  // @tg: implements:: [[openspec:recently-deleted#Removing deleted tasks for good]]
  async purgeDeleted(entries: DeletedEntry[] | null): Promise<number> {
    let count: number;
    if (entries) {
      count = await this.deleted.remove(entries);
    } else {
      count = (await this.deleted.entries()).length;
      await this.deleted.empty();
    }
    if (count) this.log({ kind: "purge", title: null, count, fields: {}, tasks: [] });
    this.trigger("update");
    return count;
  }

  /**
   * "Revert" of a log entry: set the date (with the postponed count), the status or the list of each of its tasks back
   * to the value before the change, if the task is found by list and title and still has the value the change gave it.
   * One undo step, logged. Returns how many tasks were reverted and how many were not found or changed since.
   * `day`: the entry's day, from which its lists are followed to the names they have now
   */
  // @tg: implements:: [[openspec:activity-log#Reverting a logged change]]
  async revertEntry(e: LogEntry, day: string): Promise<{ reverted: number; missed: number }> {
    this.releaseHolds();
    const kind = revertKind(e);
    const records = logRecords(e);
    if (!kind) return { reverted: 0, missed: records.length };
    const line = formatLogEntry(e).join("\n");
    const listOf = await this.loggedLists({ day, time: e.time, is: (x) => formatLogEntry(x).join("\n") === line });
    const plans: { rec: (typeof records)[number]; hit: Hit; target?: ListInfo }[] = [];
    const claimed = new Set<TaskNode>();
    for (const rec of records) {
      const f = rec.fields;
      if (f.next) continue;
      const list = listOf(kind === "list" ? f.to : f.list).list;
      if (!list) continue;
      let found: TaskNode | null = null;
      const matches = (t: TaskNode) =>
        !claimed.has(t) &&
        t.title === rec.title &&
        (kind === "date" ? (t.due ?? "none") === f.to : kind === "status" ? statusWord(t.status) === f.to : true);
      if (kind === "list") found = list.tasks.find(matches) ?? null;
      else
        walkTasks(list.tasks, (t) => {
          if (!found && matches(t)) found = t;
        });
      if (!found) continue;
      const target = kind === "list" ? listOf(f.from).list : undefined;
      if (kind === "list" && (!target || target === list)) continue;
      claimed.add(found);
      plans.push({ rec, hit: { list, task: found }, target });
    }
    const missed = records.length - plans.length;
    if (!plans.length) return { reverted: 0, missed };
    const affected = [...new Set(plans.flatMap((p) => (p.target ? [p.hit.list, p.target] : [p.hit.list])))];
    const label = phraseOf(e.kind, e.title, e.count, e.fields);
    const undo = this.pushUndo(tr("undo.revert", { label }), affected);
    for (const { rec, hit, target } of plans) {
      const f = rec.fields;
      const t = hit.task;
      if (kind === "date") {
        t.due = f.from === "none" ? null : f.from;
        const before = f.postponed?.split("→")[0]?.trim();
        if (before !== undefined && /^\d+$/.test(before)) t.postponed = Number(before);
        // A multi-day task moved with its start date goes back as a whole
        const [startBefore, startAfter] = f.start?.split("→").map((x) => x.trim()) ?? [];
        if (startAfter !== undefined && (t.startDate ?? "none") === startAfter) t.startDate = startBefore === "none" ? null : startBefore;
      } else if (kind === "status") {
        t.status = statusOfWord(f.from);
        t.completedAt = t.status === " " ? null : f.completed || today();
      } else if (target) {
        const d = detachTask(hit.list.tasks, t.id);
        if (d) target.tasks.push(d);
      }
    }
    for (const l of affected) await this.persist(l, false);
    this.log({ kind: "revert", title: e.title, count: e.count, fields: { of: e.kind, ...pickFields(e.fields, ["list", "to", "parent"]) }, tasks: [] }, undo);
    this.trigger("update");
    return { reverted: plans.length, missed };
  }

  /** Move a task to a day; a shelved task is taken off the shelf (and keeps its postponed count when moved to its own date) */
  // @tg: implements:: [[openspec:task-operations#Postponed counter]]
  // @tg: implements:: [[openspec:task-operations#Shelving tasks]] {reviewed: "fp:c7f913b780e5"}
  async postpone(id: string, dateStr: string) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit) return;
    const t = hit.task;
    // Moving a task to the day it has already, off the shelf and without a count to reset, changes nothing: no undo
    // step and no write (so touch devices show no undo notice for it)
    const was = JSON.stringify({ ...t, children: undefined });
    const undo = this.pushUndo(tr("undo.reschedule", { title: t.title }), [hit.list]);
    const before = { due: t.due, postponed: t.postponed || 0 };
    rescheduleTask(t, dateStr);
    if (JSON.stringify({ ...t, children: undefined }) === was) {
      this.discardUndo(undo);
      return;
    }
    this.log(rescheduleDraft(hit.list, t, before), undo);
    await this.persist(hit.list);
  }

  /**
   * Tasks dropped in the timeline or in "Schedule" on the day `dateStr`: on its hour `hour` (keeping the minutes when a
   * task's time is already in that hour), with `hour` null on the day's "All day" strip or area (removing the time), or
   * with "keep" on its heading (the time stays). A multi-day task keeps its length: dragged from a day of its range
   * (`fromDay`) it moves by the days between `fromDay` and `dateStr`, otherwise its date becomes `dateStr` and its
   * start date moves along. The postponed count follows `postpone`, a shelved task is taken off the shelf, a subtask
   * becomes a top-level task; a completed task moved to another day gets that day as its completion date. One undo
   * step; nothing is written when nothing changes. Returns how many tasks changed
   */
  // @tg: implements:: [[openspec:planning-boards#Timeline drops]]
  // @tg: implements:: [[openspec:planning-boards#Dropping a multi-day task in the timeline]]
  // @tg: implements:: [[openspec:planning-boards#Shelf in the board layout]]
  // @tg: implements:: [[openspec:planning-boards#Schedule interactions]]
  async dropInTimeline(ids: string | string[], dateStr: string, hour: number | null | "keep", fromDay: string | null = null): Promise<number> {
    return this.applyDrop([ids].flat(), "reschedule", (t) => dropAtHour(t, dateStr, hour, fromDay), { toTopLevel: true });
  }

  /** Tasks dropped on the day `dateStr` as a whole (see `dropOnDate`); subtasks become top-level tasks. One undo step; returns how many changed */
  // @tg: implements:: [[openspec:task-operations#Dropping a completed task on a day]]
  async dropOnDay(ids: string[], dateStr: string, byCompletion = false): Promise<number> {
    const anyOpen = ids.some((id) => this.find(id)?.task.status === " ");
    return this.applyDrop(ids, anyOpen ? "reschedule" : "edit", (t) => dropOnDate(t, dateStr, byCompletion), { toTopLevel: true });
  }

  /**
   * Drag and drop onto something that stands for a property (a quadrant, a repeat rule, a person, the shelf, a tag, a
   * day): `change` gives it to each of the tasks among `ids` that are not inside another of them, or returns false to
   * leave the task as it is. It replaces values, never edits them in place: it is tried on a copy first. With
   * `toTopLevel`, subtasks become top-level tasks right after the top-level task they belong to. One undo step; nothing
   * is written when nothing changes. Returns how many tasks changed
   */
  // @tg: implements:: [[openspec:task-operations#Drops that set what a card stands for]]
  // @tg: implements:: [[openspec:task-operations#Dragging a batch selection]]
  async applyDrop(
    ids: string[],
    kind: keyof typeof DROP_LABELS,
    change: (t: TaskNode, list: ListInfo) => void | false,
    { toTopLevel = false }: { toTopLevel?: boolean } = {}
  ): Promise<number> {
    this.releaseHolds();
    const hits = this.outermostHits(ids).filter((h) => {
      const copy = { ...h.task, children: [] };
      const was = JSON.stringify(copy);
      if (change(copy, h.list) === false) return false;
      return (toTopLevel && !h.list.tasks.includes(h.task)) || JSON.stringify(copy) !== was;
    });
    if (!hits.length) return 0;
    const affected = [...new Set(hits.map((h) => h.list))];
    const [one, many] = DROP_LABELS[kind];
    this.pushUndo(hits.length === 1 ? tr(one, { title: hits[0].task.title }) : tr(many, { count: hits.length }), affected, { kind, hits });
    // Backwards, so subtasks lifted after the same top-level task keep their order
    if (toTopLevel) for (const h of [...hits].reverse()) this.liftToTopLevel(h.list, h.task);
    for (const h of hits) change(h.task, h.list);
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  /**
   * Move a task to the target list.
   * - beforeTaskId: insert before that task;
   * - toEnd: move to the end even within the same list (used for dragging to the end of a list).
   */
  // @tg: implements:: [[openspec:task-operations#Moving tasks between lists]]
  // @tg: implements:: [[openspec:task-operations#Manual order within lists]]
  async moveTask(id: string, targetName: string, beforeTaskId?: string | null, toEnd = false): Promise<string | null> {
    this.releaseHolds();
    if (beforeTaskId === id) return id;
    const hit = this.find(id);
    if (hit && beforeTaskId && findTask(hit.task.children, beforeTaskId)) return id;
    const target = this.list(targetName);
    if (!hit || !target) return null;
    if (target === hit.list && !beforeTaskId) {
      if (!toEnd) return id;
      // No move needed if it is already the last top-level task
      const last = target.tasks[target.tasks.length - 1];
      if (last && last.id === id) return id;
    }

    const links = target === hit.list ? { lists: [], apply: () => {} } : this.blockerLinksTo([hit.task], hit.list, target);
    const undo = this.pushUndo(
      target === hit.list
        ? tr("undo.reorder", { title: hit.task.title })
        : tr("undo.move", { title: hit.task.title, targetName }),
      [hit.list, target, ...links.lists]
    );
    const detached = detachTask(hit.list.tasks, id);
    if (!detached) return null;
    links.apply();
    for (const l of links.lists) if (l !== hit.list && l !== target) await this.persist(l, false);
    this.log(
      target === hit.list
        ? { kind: "reorder", title: detached.title, count: null, fields: { list: target.name }, tasks: [] }
        : { kind: "move", title: detached.title, count: null, fields: { from: hit.list.name, to: target.name }, tasks: [] },
      undo
    );

    if (beforeTaskId) {
      const idx = target.tasks.findIndex((x) => x.id === beforeTaskId);
      if (idx >= 0) target.tasks.splice(idx, 0, detached);
      else target.tasks.push(detached);
    } else {
      target.tasks.push(detached);
    }

    if (hit.list !== target) await this.persist(hit.list, false);
    await this.persist(target, true);
    return detached.id;
  }

  /** The parent task of a subtask, or null for a top-level task (or an unknown id) */
  parentOf(id: string): TaskNode | null {
    for (const l of this.lists) {
      let parent: TaskNode | null = null;
      walkTasks(l.tasks, (t, p) => {
        if (t.id === id) parent = p;
      });
      if (parent) return parent;
    }
    return null;
  }

  /**
   * Move the task `id` under the task `parentId`, before its subtask `beforeId` (at the end of its subtasks if
   * `beforeId` is empty). The parent can be in the same task, another task or another list; the task keeps its
   * own subtasks and note. A top-level task becomes a subtask this way (a drop among the subtasks of a task). Refused
   * when the parent is the task itself or lies inside it.
   */
  // @tg: implements:: [[openspec:task-operations#Manual order of subtasks]]
  async moveSubtask(id: string, parentId: string, beforeId: string | null): Promise<boolean> {
    this.releaseHolds();
    if (id === beforeId || id === parentId) return false;
    const hit = this.find(id);
    const target = this.find(parentId);
    const from = this.parentOf(id);
    if (!hit || !target) return false;
    if (findTask(hit.task.children, parentId)) return false;
    const siblings = target.task.children;
    if (beforeId && !siblings.some((c) => c.id === beforeId)) return false;
    // Already in place: the same parent, and right before `beforeId` (or last)
    if (from === target.task) {
      const i = siblings.indexOf(hit.task);
      const next = siblings[i + 1];
      if (beforeId ? next?.id === beforeId : i === siblings.length - 1) return false;
    }

    const links = hit.list === target.list ? { lists: [], apply: () => {} } : this.blockerLinksTo([hit.task], hit.list, target.list);
    const undo = this.pushUndo(
      from === target.task ? tr("undo.reorder", { title: hit.task.title }) : tr("undo.moveSubtask", { title: hit.task.title, parent: target.task.title }),
      [hit.list, target.list, ...links.lists]
    );
    this.log(
      from === target.task
        ? { kind: "reorder", title: hit.task.title, count: null, fields: { list: hit.list.name }, tasks: [] }
        : { kind: "move-subtask", title: hit.task.title, count: null, fields: { list: target.list.name, parent: target.task.title }, tasks: [] },
      undo
    );
    const detached = detachTask(hit.list.tasks, id);
    if (!detached) return false;
    links.apply();
    for (const l of links.lists) if (l !== hit.list && l !== target.list) await this.persist(l, false);
    const at = beforeId ? siblings.findIndex((c) => c.id === beforeId) : -1;
    if (at >= 0) siblings.splice(at, 0, detached);
    else siblings.push(detached);

    if (hit.list !== target.list) await this.persist(hit.list, false);
    await this.persist(target.list, true);
    return true;
  }

  /** Undo entries of "Move to new task" operations that can still be cancelled, by the id of the new task */
  private newTaskMoves = new Map<string, { entry: UndoEntry; subId: string; parentId: string; index: number }>();

  /**
   * "Move to new task": move the subtask `id` into a new top-level task, inserted right after the top-level task it
   * belongs to. The new task copies its title and other fields from the subtask's parent (not its id, block id,
   * created date, subtasks, estimate, spent time, links, blockers or waiting for). Returns the new task's id, or null for a top-level task. Until
   * `endMoveToNewTask(newId)`, `cancelMoveToNewTask(newId)` puts everything back.
   */
  // @tg: implements:: [[openspec:task-operations#Moving a subtask to a new task]]
  async moveToNewTask(id: string): Promise<string | null> {
    this.releaseHolds();
    const hit = this.find(id);
    const parent = this.parentOf(id);
    if (!hit || !parent) return null;
    const top = hit.list.tasks.find((t) => t === parent || !!findTask(t.children, parent.id));
    if (!top) return null;
    const index = parent.children.indexOf(hit.task);
    const entry = this.pushUndo(tr("undo.moveToNewTask", { title: hit.task.title }), [hit.list]);
    this.log({ kind: "move-to-new-task", title: hit.task.title, count: null, fields: { list: hit.list.name }, tasks: [] }, entry);
    const detached = detachTask(hit.list.tasks, id);
    if (!detached) return null;
    const node: TaskNode = {
      ...blankNode(),
      title: parent.title,
      status: parent.status,
      createdAt: this.createdDate(),
      startDate: parent.startDate,
      due: parent.due,
      deadline: parent.deadline,
      time: parent.time,
      repeat: parent.repeat,
      important: parent.important,
      urgent: parent.urgent,
      shelved: parent.shelved,
      proposed: parent.proposed,
      completedAt: parent.completedAt,
      postponed: parent.postponed,
      order: parent.order,
      tags: [...parent.tags],
      note: [...parent.note],
      goals: [...(parent.goals || [])],
      ...copyPlaceholders(parent, ["startDate", "due", "deadline", "time", "repeat", "important", "urgent", "shelved", "proposed", "completedAt", "postponed", "order", "goals"]),
      children: [detached],
    };
    hit.list.tasks.splice(hit.list.tasks.indexOf(top) + 1, 0, node);
    this.newTaskMoves.set(node.id, { entry, subId: id, parentId: parent.id, index });
    await this.persist(hit.list);
    return node.id;
  }

  /** Keep the task created by `moveToNewTask`: it can no longer be cancelled (undo still works) */
  endMoveToNewTask(newId: string) {
    this.newTaskMoves.delete(newId);
  }

  /**
   * Cancel `moveToNewTask`: the subtask goes back to its parent and position, and the new task is removed. Restores
   * the file exactly as it was when nothing else changed it in between; otherwise puts the subtask back by hand.
   */
  // @tg: implements:: [[openspec:task-operations#Moving a subtask to a new task]]
  async cancelMoveToNewTask(newId: string): Promise<boolean> {
    this.releaseHolds();
    const move = this.newTaskMoves.get(newId);
    if (!move) return false;
    this.newTaskMoves.delete(newId);
    if (this.undoStack[this.undoStack.length - 1] === move.entry) {
      await this.undo();
      return true;
    }
    const hit = this.find(newId);
    const parent = this.find(move.parentId);
    const sub = this.find(move.subId);
    if (!hit || !parent || !sub || parent.list !== hit.list || sub.list !== hit.list || findTask(sub.task.children, move.parentId)) return false;
    const undo = this.pushUndo(tr("undo.moveSubtask", { title: sub.task.title, parent: parent.task.title }), [hit.list]);
    this.log({ kind: "move-subtask", title: sub.task.title, count: null, fields: { list: hit.list.name, parent: parent.task.title }, tasks: [] }, undo);
    const detached = detachTask(hit.list.tasks, move.subId);
    if (!detached) return false;
    parent.task.children.splice(Math.min(move.index, parent.task.children.length), 0, detached);
    // The new task goes too, unless something else was added under it in the meantime
    if (!hit.task.children.length) removeTask(hit.list.tasks, newId);
    await this.persist(hit.list);
    return true;
  }

  /**
   * Move the task `id` right before or after its sibling `targetId` (e.g. a subtask among the other subtasks of its parent),
   * keeping its note and subtasks. Returns false if they aren't siblings or the order didn't change.
   */
  // @tg: implements:: [[openspec:task-detail#Reordering subtasks]]
  async reorderSibling(id: string, targetId: string, after: boolean): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || id === targetId) return false;
    const siblings = findSiblingsOf(hit.list.tasks, hit.task);
    if (!siblings || !siblings.some((x) => x.id === targetId)) return false;
    const from = siblings.indexOf(hit.task);
    const rest = siblings.filter((x) => x !== hit.task);
    const to = rest.findIndex((x) => x.id === targetId) + (after ? 1 : 0);
    if (to === from) return false;
    const undo = this.pushUndo(tr("undo.reorder", { title: hit.task.title }), [hit.list]);
    this.log({ kind: "reorder", title: hit.task.title, count: null, fields: { list: hit.list.name }, tasks: [] }, undo);
    siblings.splice(from, 1);
    siblings.splice(to, 0, hit.task);
    await this.persist(hit.list, true);
    return true;
  }

  /**
   * Day view manual sort: move `id` before `beforeId` (to the end if `beforeId` is empty),
   * then number the tasks in `dayIds` 1..n in the new order, writing the `[order::n]` field.
   * Only lists containing tasks whose index changed are rewritten; the whole operation can be undone in one step.
   */
  // @tg: implements:: [[openspec:task-operations#Manual order within a day]] {reviewed: "fp:01609bedf642"}
  /**
   * Reschedule a task to `dateStr` as `postpone` does, and place it in that day's manual order before `beforeId`
   * (`dayIds`: the day's open tasks in display order, without the task). With `toTopLevel` a subtask first becomes a
   * top-level task right after the top-level task it belongs to. Undoable in one step
   */
  // @tg: implements:: [[openspec:task-operations#Manual order within a day]]
  async rescheduleIntoDay(id: string, dateStr: string, dayIds: string[], beforeId: string | null, { toTopLevel = false }: { toTopLevel?: boolean } = {}): Promise<boolean> {
    const hit = this.find(id);
    if (!hit || id === beforeId) return false;
    const ids = dayIds.filter((x) => x !== id);
    const at = beforeId ? ids.indexOf(beforeId) : -1;
    if (at >= 0) ids.splice(at, 0, id);
    else ids.push(id);

    const changes: { list: ListInfo; task: TaskNode; order: number }[] = [];
    ids.forEach((tid, i) => {
      const h = tid === id ? hit : this.find(tid);
      if (h && h.task.order !== i + 1) changes.push({ ...h, order: i + 1 });
    });
    const affected = [...new Set([hit.list, ...changes.map((c) => c.list)])];
    const undo = this.pushUndo(tr("undo.reschedule", { title: hit.task.title }), affected);
    const before = { due: hit.task.due, postponed: hit.task.postponed || 0 };
    if (toTopLevel) this.liftToTopLevel(hit.list, hit.task);
    rescheduleTask(hit.task, dateStr);
    this.log(rescheduleDraft(hit.list, hit.task, before), undo);
    for (const c of changes) c.task.order = c.order;
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return true;
  }

  async reorderDay(dayIds: string[], id: string, beforeId: string | null): Promise<boolean> {
    this.releaseHolds();
    if (id === beforeId || !dayIds.includes(id)) return false;
    const ids = dayIds.filter((x) => x !== id);
    const at = beforeId ? ids.indexOf(beforeId) : -1;
    if (at >= 0) ids.splice(at, 0, id);
    else ids.push(id);

    const changes: { list: ListInfo; task: TaskNode; order: number }[] = [];
    ids.forEach((tid, i) => {
      const hit = this.find(tid);
      if (hit && hit.task.order !== i + 1) changes.push({ ...hit, order: i + 1 });
    });
    if (!changes.length) return false;
    const moved = this.find(id);
    const affected = [...new Set(changes.map((c) => c.list))];
    const undo = this.pushUndo(tr("undo.reorder", { title: moved ? moved.task.title : "" }), affected);
    if (moved) this.log({ kind: "reorder", title: moved.task.title, count: null, fields: { list: moved.list.name }, tasks: [] }, undo);
    for (const c of changes) c.task.order = c.order;
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return true;
  }

  /** Remove the `[order::n]` field from these tasks (resetting the day view's manual sort); undoable in one step */
  // @tg: implements:: [[openspec:task-operations#Shared day order and reset]]
  async clearOrder(ids: string[]): Promise<number> {
    this.releaseHolds();
    const hits = ids
      .map((id) => this.find(id))
      .filter((x): x is { list: ListInfo; task: TaskNode } => !!x && x.task.order !== null && x.task.order !== undefined);
    if (!hits.length) return 0;
    const affected = [...new Set(hits.map((h) => h.list))];
    const undo = this.pushUndo(tr("undo.resetOrder", { count: hits.length }), affected);
    this.log(this.batchDraft("reset-order", hits, {}, (h) => ({ list: h.list.name })), undo);
    for (const h of hits) h.task.order = null;
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  /**
   * Move the top-level tasks `ids` (in this order, from one or more lists) as a block into the list `targetName`: right
   * before its top-level task `ref.before`, right after `ref.after`, or at the end of the list. Returns false when
   * nothing changed. Undoable in one step.
   */
  // @tg: implements:: [[openspec:task-operations#Moving tasks with the keyboard]]
  // @tg: implements:: [[openspec:task-operations#Keyboard moves of a batch selection]]
  // @tg: implements:: [[openspec:task-operations#Keyboard moves across cards]]
  async moveBlock(ids: string[], targetName: string, ref: { before?: string | null; after?: string | null } = {}): Promise<boolean> {
    this.releaseHolds();
    const target = this.list(targetName);
    if (!target) return false;
    const hits = ids
      .map((id) => this.find(id))
      .filter((h): h is { list: ListInfo; task: TaskNode } => !!h && h.list.tasks.includes(h.task));
    if (!hits.length) return false;
    const block = hits.map((h) => h.task);
    const rest = target.tasks.filter((t) => !block.includes(t));
    const refId = ref.before ?? ref.after ?? null;
    let at = rest.length;
    if (refId) {
      const i = rest.findIndex((t) => t.id === refId);
      if (i < 0) return false;
      at = ref.before ? i : i + 1;
    }
    const next = [...rest.slice(0, at), ...block, ...rest.slice(at)];
    if (hits.every((h) => h.list === target) && next.every((t, i) => t === target.tasks[i])) return false;
    const sources = [...new Set(hits.map((h) => h.list))];
    const label =
      hits.length > 1
        ? sources.length === 1 && sources[0] === target
          ? tr("undo.reorderTasks", { count: hits.length })
          : tr("undo.moveTasks", { count: hits.length, targetName })
        : hits[0].list === target
          ? tr("undo.reorder", { title: hits[0].task.title })
          : tr("undo.move", { title: hits[0].task.title, targetName });
    this.pushUndo(label, [...sources, target], { kind: hits.some((h) => h.list !== target) ? "move" : "reorder", hits });
    for (const h of hits) if (h.list !== target) h.list.tasks.splice(h.list.tasks.indexOf(h.task), 1);
    target.tasks.splice(0, target.tasks.length, ...next);
    for (const l of sources) if (l !== target) await this.persist(l, false);
    await this.persist(target, true);
    return true;
  }

  /**
   * Day view manual sort for a block: place the tasks `ids` of the day (`dayIds`: its open tasks in display order)
   * together, in display order, right before `ref.before`, right after `ref.after` or at the end, then number the
   * day's tasks 1..n. Returns false when no number changed. Undoable in one step.
   */
  // @tg: implements:: [[openspec:task-operations#Manual order within a day]]
  // @tg: implements:: [[openspec:task-operations#Keyboard moves of a batch selection]]
  async reorderDayBlock(dayIds: string[], ids: string[], ref: { before?: string | null; after?: string | null } = {}): Promise<boolean> {
    this.releaseHolds();
    const block = dayIds.filter((id) => ids.includes(id));
    if (!block.length) return false;
    const rest = dayIds.filter((id) => !block.includes(id));
    const refId = ref.before ?? ref.after ?? null;
    let at = rest.length;
    if (refId) {
      const i = rest.indexOf(refId);
      if (i < 0) return false;
      at = ref.before ? i : i + 1;
    }
    const order = [...rest.slice(0, at), ...block, ...rest.slice(at)];
    const changes: { list: ListInfo; task: TaskNode; order: number }[] = [];
    order.forEach((tid, i) => {
      const hit = this.find(tid);
      if (hit && hit.task.order !== i + 1) changes.push({ ...hit, order: i + 1 });
    });
    if (!changes.length) return false;
    const hits = block.map((id) => this.find(id)).filter((h): h is Hit => !!h);
    const first = hits[0];
    const affected = [...new Set(changes.map((c) => c.list))];
    this.pushUndo(block.length > 1 ? tr("undo.reorderTasks", { count: block.length }) : tr("undo.reorder", { title: first ? first.task.title : "" }), affected, { kind: "reorder", hits });
    for (const c of changes) c.task.order = c.order;
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return true;
  }

  /**
   * Set the important and urgent flags of each task among `ids` to what `flags` returns for it (null: leave it as it
   * is). Returns the number of tasks changed. Undoable in one step.
   */
  // @tg: implements:: [[openspec:matrix-board#Changing priority with the keyboard]]
  async batchSetPriority(ids: string[], flags: (t: TaskNode) => { important: boolean; urgent: boolean } | null): Promise<number> {
    this.releaseHolds();
    const changes = ids
      .map((id) => this.find(id))
      .filter((h): h is { list: ListInfo; task: TaskNode } => !!h)
      .map((h) => ({ ...h, flags: flags(h.task) }))
      .filter((c) => c.flags && (c.flags.important !== c.task.important || c.flags.urgent !== c.task.urgent));
    if (!changes.length) return 0;
    const affected = [...new Set(changes.map((c) => c.list))];
    this.pushUndo(changes.length > 1 ? tr("undo.editTasks", { count: changes.length }) : tr("undo.edit", { title: changes[0].task.title }), affected, { kind: "edit", hits: changes });
    for (const c of changes) Object.assign(c.task, c.flags);
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return changes.length;
  }

  /**
   * Paste tasks: move the cut tasks `spec.cutIds`, or add the new tasks `spec.newTasks`, at a paste target, in one undo
   * step. Returns the ids of the pasted tasks (empty when nothing changed).
   *
   * - Position: right after the task `spec.afterId`; as subtasks of its parent when it is a subtask. Otherwise in the
   *   list `spec.list` (after `afterId` when that is one of its top-level tasks, else at the end); without a list, cut
   *   top-level tasks stay where they are in their files and new tasks go to `spec.fallbackList`.
   * - What the target sets on the pasted top-level tasks: the date `spec.date` (as a drop on that day does), the time
   *   `spec.time`, the flags `spec.quad`. With `spec.dayIds` (a day card in manual order: its open tasks in display
   *   order) the day is numbered again with the pasted tasks right after `afterId`, or at the end.
   * - A cut task is not pasted after itself or into its own subtasks. New tasks without a created date get today's
   *   when "Set created date" is on.
   */
  // @tg: implements:: [[openspec:task-clipboard#Pasting cut tasks]] {reviewed: "fp:7cbafe7e44a7"}
  // @tg: implements:: [[openspec:task-clipboard#Pasting copied tasks]] {reviewed: "fp:7cbafe7e44a7"}
  // @tg: implements:: [[openspec:task-clipboard#Paste target]] {reviewed: "fp:7cbafe7e44a7"}
  // @tg: implements:: [[openspec:task-clipboard#Paste position]] {reviewed: "fp:7cbafe7e44a7"}
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]] {reviewed: "fp:7cbafe7e44a7"}
  async pasteTasks(spec: PasteSpec): Promise<string[]> {
    this.releaseHolds();
    const anchor = spec.afterId ? this.find(spec.afterId) : null;
    const parent = anchor ? this.parentOf(anchor.task.id) : null;
    const listTarget = spec.list ? (this.list(spec.list) ?? null) : null;
    let moving = spec.cutIds ? this.outermostHits(spec.cutIds) : [];
    if (anchor) moving = moving.filter((h) => h.task !== anchor.task && !findTask(h.task.children, anchor.task.id));
    const fresh = spec.newTasks ?? [];
    const named = (name: string | null | undefined) => (name ? this.list(name) : undefined);
    const newListOf = (i: number): ListInfo | undefined =>
      parent ? anchor!.list : (listTarget ?? named(spec.sourceLists?.[i]) ?? named(spec.fallbackList) ?? anchor?.list ?? this.lists[0]);
    const newLists = fresh.map((_, i) => newListOf(i));
    if (!moving.length && (!fresh.length || newLists.some((l) => !l))) return [];

    /** Where a placed task goes: under the anchor's parent, into a list (after the anchor if it is there), or nowhere (stays) */
    const destOf = (h: { list: ListInfo; task: TaskNode }): ListInfo | null => {
      if (parent) return anchor!.list;
      if (listTarget) return listTarget;
      // A cut subtask becomes a top-level task of its own list; a cut top-level task stays in its place
      return h.list.tasks.includes(h.task) ? null : h.list;
    };
    const placedIds = moving.length ? moving.map((h) => h.task.id) : fresh.map((t) => t.id);
    const topLevel = !parent;

    // The day's new numbering, known before anything changes, so that its lists are part of the undo step
    const orderChanges: { id: string; order: number }[] = [];
    if (topLevel && spec.dayIds) {
      const ids = spec.dayIds.filter((id) => !placedIds.includes(id));
      const i = spec.afterId ? ids.indexOf(spec.afterId) : -1;
      ids.splice(i >= 0 ? i + 1 : ids.length, 0, ...placedIds);
      ids.forEach((id, n) => orderChanges.push({ id, order: n + 1 }));
    }
    const affected = new Set<ListInfo>();
    // Cut blockers pasted into another list keep the links to them working
    const links: { apply: () => void }[] = [];
    for (const h of moving) {
      affected.add(h.list);
      const d = destOf(h);
      if (d) affected.add(d);
      if (d && d !== h.list) {
        const x = this.blockerLinksTo([h.task], h.list, d);
        for (const l of x.lists) affected.add(l);
        links.push(x);
      }
    }
    for (const l of newLists) affected.add(l!);
    for (const c of orderChanges) {
      const hit = this.find(c.id);
      if (hit && hit.task.order !== c.order) affected.add(hit.list);
    }
    const typed = this.typedBlockers(spec.typed ? fresh.map((task, i) => ({ task, list: newLists[i]! })) : [], parent?.id);
    for (const l of typed.lists) affected.add(l);
    const count = moving.length || fresh.length;
    this.pushUndo(
      spec.undoLabel ?? (count === 1 ? tr("undo.paste", { title: (moving[0]?.task ?? fresh[0]).title }) : tr("undo.pasteTasks", { count })),
      [...affected],
      moving.length ? { kind: "paste", hits: moving } : { kind: "paste", hits: fresh.map((task, i) => ({ task, list: newLists[i]! })), added: true }
    );
    typed.apply();

    const placed: TaskNode[] = [];
    /** Tasks inserted right after the anchor so far: the next ones go after them, keeping the clipboard's order */
    let insertedAfterAnchor = 0;
    const insert = (dest: ListInfo, nodes: TaskNode[]) => {
      if (!nodes.length) return;
      const siblings = parent ? parent.children : dest.tasks;
      const i = anchor ? siblings.indexOf(anchor.task) : -1;
      siblings.splice(i >= 0 ? i + 1 + insertedAfterAnchor : siblings.length, 0, ...nodes);
      if (i >= 0) insertedAfterAnchor += nodes.length;
    };
    if (moving.length) {
      for (const h of moving) {
        const dest = destOf(h);
        if (dest) {
          const d = detachTask(h.list.tasks, h.task.id);
          if (d) insert(dest, [d]);
        }
        placed.push(h.task);
      }
      for (const x of links) x.apply();
    } else {
      const created = this.createdDate();
      if (created) {
        walkTasks(fresh, (t) => {
          if (!t.createdAt && !t.placeholders?.createdAt) t.createdAt = created;
        });
      }
      fresh.forEach((t, i) => insert(newLists[i]!, [t]));
      placed.push(...fresh);
    }

    if (topLevel) {
      for (const t of placed) {
        if (spec.date) rescheduleTask(t, spec.date);
        if (spec.time) t.time = spec.time;
        if (spec.quad) {
          t.important = spec.quad.important;
          t.urgent = spec.quad.urgent;
        }
      }
      for (const c of orderChanges) {
        const t = placed.find((p) => p.id === c.id) ?? this.find(c.id)?.task;
        if (t) t.order = c.order;
      }
    }
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return placed.map((t) => t.id);
  }

  /**
   * "Duplicate": each task among `ids` that is not inside another of them gets an open copy (see `copyForDuplicate`)
   * right after it, among the top-level tasks of its list or under the same parent. Copies get today's created date when
   * "Set created date" is on. One undo step over all affected lists; returns the ids of the copies, in the order of `ids`.
   */
  // @tg: implements:: [[openspec:task-operations#Duplicating tasks]]
  // @tg: implements:: [[openspec:task-operations#Batch actions on subtasks]]
  async duplicateTasks(ids: string[]): Promise<string[]> {
    this.releaseHolds();
    const hits = this.outermostHits(ids);
    if (!hits.length) return [];
    const copies = hits.map((h) => ({ list: h.list, task: copyForDuplicate(h.task) }));
    const one = copies.length === 1;
    const label = one ? tr("undo.duplicate", { title: hits[0].task.title }) : tr("undo.duplicateTasks", { count: copies.length });
    const lists = [...new Set(hits.map((h) => h.list))];
    this.pushUndo(label, lists, { kind: "duplicate", hits: copies, added: true });
    const created = this.createdDate();
    hits.forEach((h, i) => {
      const copy = copies[i].task;
      if (created) {
        walkTasks([copy], (t) => {
          if (!t.placeholders?.createdAt) t.createdAt = created;
        });
      }
      const siblings = this.parentOf(h.task.id)?.children ?? h.list.tasks;
      siblings.splice(siblings.indexOf(h.task) + 1, 0, copy);
    });
    for (const l of lists) await this.persist(l, false);
    this.trigger("update");
    return copies.map((c) => c.task.id);
  }

  /** Returns today when "Set created date" is enabled, otherwise null */
  // @tg: implements:: [[openspec:task-file-format#Created date]]
  createdDate(): string | null {
    return this.getSettings().setCreatedDate ? today() : null;
  }

  /** Generate the next instance of a completed repeating task (with a built-in duplicate check, so reopening and completing again doesn't create duplicates) */
  // @tg: implements:: [[openspec:task-operations#Next occurrence of repeating tasks]]
  // @tg: implements:: [[openspec:task-operations#Next occurrence keeps goals]]
  // @tg: implements:: [[openspec:task-operations#Time fields when tasks are copied or moved]]
  // @tg: implements:: [[openspec:task-operations#Deadline of the next occurrence]]
  // @tg: implements:: [[decisions#Repeats keep the distance to the deadline]]
  private spawnNextRepeatIfNeeded(list: ListInfo, t: TaskNode): string | null {
    if (!t.repeat) return null;
    // A deadline-only task repeats from its deadline and stays deadline-only; otherwise the deadline keeps its distance
    const deadlineOnly = isDeadlineOnly(t);
    const baseDate = deadlineOnly ? t.deadline! : t.due || today();
    const next = nextOccurrence(t.repeat, baseDate);
    if (!next) return null;
    const nextDue = deadlineOnly ? null : next;
    // A multi-day task keeps its length: the start date moves by as many days as the date
    const nextStart = t.startDate && t.due ? fmtDate(addDays(parseDate(next)!, diffDays(t.due, t.startDate))) : null;
    const nextDeadline = deadlineOnly ? next : t.deadline ? fmtDate(addDays(parseDate(next)!, diffDays(baseDate, t.deadline))) : null;
    const siblings = findSiblingsOf(list.tasks, t) || list.tasks;
    const alreadyExists = siblings.some(
      (x) =>
        x !== t &&
        x.status === " " &&
        // A reopened task keeps its completion note, which the next occurrence never had
        (x.title === t.title || t.title.startsWith(`${x.title} -> `)) &&
        x.repeat === t.repeat &&
        (deadlineOnly ? !x.due && x.deadline === next : x.due === next)
    );
    if (alreadyExists) return null;
    const createdAt = this.createdDate();
    const cloneSub = (c: TaskNode): TaskNode => {
      const children = c.children.map(cloneSub);
      return {
        ...blankNode(),
        createdAt,
        title: c.title,
        important: c.important,
        urgent: c.urgent,
        estimate: c.estimate,
        tags: [...(c.tags || [])],
        note: [...c.note],
        goals: [...(c.goals || [])],
        links: copyLinks(c, children),
        ...copyPlaceholders(c, ["important", "urgent", "estimate", "goals", "source", "link"]),
        children,
      };
    };
    const children = t.children.map(cloneSub);
    const copy: TaskNode = {
      ...blankNode(),
      createdAt,
      title: t.title,
      startDate: nextStart,
      due: nextDue,
      deadline: nextDeadline,
      // A proposed time belongs to its day
      time: t.proposed ? null : t.time,
      repeat: t.repeat,
      important: t.important,
      urgent: t.urgent,
      shelved: t.shelved,
      order: t.order,
      // The estimate is planned for every occurrence; the time spent stays with the completed one
      estimate: t.estimate,
      tags: [...(t.tags || [])],
      note: [...t.note],
      goals: [...(t.goals || [])],
      ...copyPlaceholders(t, ["startDate", "deadline", ...(t.proposed ? [] : ["time" as const]), "important", "urgent", "shelved", "order", "estimate", "goals", "source", "link"]),
      links: copyLinks(t, children),
      children,
    };
    const idx = siblings.indexOf(t);
    if (idx >= 0) siblings.splice(idx + 1, 0, copy);
    else siblings.push(copy);
    return next;
  }

  // ---------- Blockers and waiting ----------

  /** A new block id for a task in `list`: six lowercase letters or digits, used by no block in the file */
  // @tg: implements:: [[decisions#Block ids only on blockers]]
  private newBlockId(list: ListInfo): string {
    const taken = new Set<string>();
    walkTasks(list.tasks, (t) => {
      if (t.blockId) taken.add(t.blockId.toLowerCase());
    });
    const text = (list.pending ?? list.source ?? "").toLowerCase();
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    for (;;) {
      let id = "";
      for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
      if (!taken.has(id) && !text.includes(`^${id}`)) return id;
    }
  }

  /**
   * The open top-level tasks that can be chosen as blockers of the task `id`: not the task itself, its parent, a blocker
   * it already has, or a task it blocks directly or through other tasks. The tasks of its own list come first.
   */
  // @tg: implements:: [[openspec:task-dependencies#Choosing blockers]]
  // @tg: implements:: [[decisions#Only top-level tasks are offered as blockers]]
  blockerCandidates(id: string): { list: ListInfo; task: TaskNode }[] {
    const hit = this.find(id);
    if (!hit) return [];
    const parent = this.parentOf(id);
    const current = new Set(this.deps.blockers(hit.task).flatMap((b) => (b.target?.kind === "task" ? [b.target.task] : [])));
    const out: { list: ListInfo; task: TaskNode }[] = [];
    const lists = [hit.list, ...this.lists.filter((l) => l !== hit.list)];
    for (const l of lists) {
      for (const t of l.tasks) {
        if (t.status !== " " || t === hit.task || t === parent || current.has(t)) continue;
        if (this.deps.dependsOn(t, hit.task)) continue;
        out.push({ list: l, task: t });
      }
    }
    return out;
  }

  /** The link to a task as a blocker of a task in `from`; the blocker gets a block id if it has none */
  private blockerLink(blocker: { list: ListInfo; task: TaskNode }, from: ListInfo): string {
    if (!blocker.task.blockId) blocker.task.blockId = this.newBlockId(blocker.list);
    return `${this.deps.linkText(blocker.list.path, from.path)}#^${blocker.task.blockId}`;
  }

  /** The task that a blocker typed in quick add names by its title, for a task in the list `listName`; null for none */
  // @tg: implements:: [[openspec:quick-add-parsing#Blockers by title]]
  blockerByTitle(link: string, listName: string | null, parentId?: string): { list: ListInfo; task: TaskNode } | null {
    const own = listName ? this.list(listName) : undefined;
    const lists = own ? [own, ...this.lists.filter((l) => l !== own)] : this.lists;
    return findBlockerByTitle(lists, link, (t) => !!parentId && !!findTask([t], parentId));
  }

  /**
   * The blockers of new tasks (and their subtasks) that name a task by its title: `lists` are the lists of those tasks,
   * and `apply` replaces each such link with one to the task, which gets a block id if it has none. The links `given` by
   * a script stay as they are.
   */
  private typedBlockers(added: { task: TaskNode; list: ListInfo }[], parentId?: string, given: readonly string[] = []): { lists: ListInfo[]; apply: () => void } {
    const found: { task: TaskNode; list: ListInfo; link: string; blocker: { list: ListInfo; task: TaskNode } }[] = [];
    for (const { task: top, list } of added) {
      walkTasks([top], (task) => {
        for (const link of task.blockedBy ?? []) {
          const blocker = given.includes(link) ? null : this.blockerByTitle(link, list.name, parentId);
          if (blocker) found.push({ task, list, link, blocker });
        }
      });
    }
    return {
      lists: [...new Set(found.map((f) => f.blocker.list))],
      apply: () => {
        for (const f of found) f.task.blockedBy = uniq(f.task.blockedBy!.map((l) => (l === f.link ? this.blockerLink(f.blocker, f.list) : l)));
      },
    };
  }

  /**
   * Add the task `blockerId` as a blocker of the task `id`: the blocker gets a block id if it has none, and the task a
   * link to it with the shortest link text that leads to the blocker's file. One undo step, also across two lists.
   */
  // @tg: implements:: [[openspec:task-dependencies#Choosing blockers]]
  async addBlocker(id: string, blockerId: string): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    const blocker = this.find(blockerId);
    if (!hit || !blocker || hit.task === blocker.task) return false;
    this.pushUndo(tr("undo.addBlocker", { title: hit.task.title }), [hit.list, blocker.list], { kind: "add-blocker", hits: [hit] });
    const link = this.blockerLink(blocker, hit.list);
    hit.task.blockedBy = [...new Set([...(hit.task.blockedBy || []), link])];
    if (blocker.list !== hit.list) await this.persist(blocker.list, false);
    await this.persist(hit.list);
    return true;
  }

  /**
   * The links that make `blockers` the blockers of `task` (null: a new task) in `target`: a blocker the task has keeps
   * its link as written. `lists` are the lists with a blocker that needs a block id first, which `assign` gives (call it
   * once these lists are in the undo step, and save them)
   */
  // @tg: implements:: [[openspec:plugin-api#Deadline, times and links from a script]] {confidence: partial}
  private planBlockers(blockers: BlockerSpec[], task: TaskNode | null, target: ListInfo): { links: string[]; lists: ListInfo[]; assign: () => void } {
    const current = task ? this.deps.blockers(task) : [];
    const ids = new Map<TaskNode, string>();
    const lists = new Set<ListInfo>();
    const links = new Set<string>();
    for (const spec of blockers) {
      if ("link" in spec) {
        links.add(spec.link);
        continue;
      }
      const hit = this.find(spec.id);
      if (!hit) continue;
      const own = current.find((b) => b.target?.kind === "task" && b.target.task === hit.task);
      if (own) {
        links.add(own.link);
        continue;
      }
      if (!hit.task.blockId && !ids.has(hit.task)) {
        ids.set(hit.task, this.newBlockId(hit.list));
        lists.add(hit.list);
      }
      links.add(`${this.deps.linkText(hit.list.path, target.path)}#^${hit.task.blockId ?? ids.get(hit.task)}`);
    }
    return {
      links: [...links],
      lists: [...lists],
      assign: () => {
        for (const [t, blockId] of ids) t.blockId = blockId;
      },
    };
  }

  /** Remove the blocker link `link` (as written) from the task `id`; the blocker keeps its block id */
  // @tg: implements:: [[openspec:task-dependencies#Blockers in the detail drawer]]
  async removeBlocker(id: string, link: string) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !hit.task.blockedBy?.includes(link)) return;
    this.pushUndo(tr("undo.removeBlocker", { title: hit.task.title }), [hit.list], { kind: "remove-blocker", hits: [hit] });
    hit.task.blockedBy = hit.task.blockedBy.filter((l) => l !== link);
    await this.persist(hit.list);
  }

  /**
   * Let the task `id` wait for a person (`entry`: a wikilink or a plain name). The first person sets the since date to
   * today; a person the task already waits for is not added again (returns false)
   */
  // @tg: implements:: [[openspec:waiting-for#Marking a task as waiting]]
  async addWaiting(id: string, entry: string, samePerson: (a: string, b: string) => boolean = (a, b) => a.toLowerCase() === b.toLowerCase()): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    const value = entry.trim();
    if (!hit || !value) return false;
    const t = hit.task;
    if ((t.waiting || []).some((w) => samePerson(w, value))) return false;
    this.pushUndo(tr("undo.waiting", { title: t.title }), [hit.list], { kind: "waiting", hits: [hit] });
    if (!t.waiting?.length) t.since = today();
    t.waiting = [...(t.waiting || []), value];
    await this.persist(hit.list);
    return true;
  }

  /** Stop waiting for one person; without people left the since date goes too */
  // @tg: implements:: [[openspec:waiting-for#Waiting in the detail drawer]]
  async removeWaiting(id: string, entry: string) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !hit.task.waiting?.includes(entry)) return;
    const t = hit.task;
    this.pushUndo(tr("undo.edit", { title: t.title }), [hit.list], { kind: "edit", hits: [hit] });
    t.waiting = t.waiting.filter((w) => w !== entry);
    if (!t.waiting.length) t.since = null;
    await this.persist(hit.list);
  }

  /** Change the since date of a waiting task */
  // @tg: implements:: [[openspec:waiting-for#Waiting in the detail drawer]]
  async setWaitingSince(id: string, date: string | null) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !hit.task.waiting?.length || (hit.task.since ?? null) === date) return;
    this.pushUndo(tr("undo.edit", { title: hit.task.title }), [hit.list], { kind: "edit", hits: [hit] });
    hit.task.since = date;
    await this.persist(hit.list);
  }

  /** "Answer received": the task no longer waits; the waiting and since fields are removed */
  // @tg: implements:: [[openspec:waiting-for#Follow up and answer received]]
  async answerReceived(id: string) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !hit.task.waiting?.length) return;
    this.pushUndo(tr("undo.answerReceived", { title: hit.task.title }), [hit.list], { kind: "answer-received", hits: [hit] });
    hit.task.waiting = [];
    hit.task.since = null;
    await this.persist(hit.list);
  }

  /** "Follow up": give the task the date `dateStr` and nothing else (the people, the since date and the postponed count stay) */
  // @tg: implements:: [[openspec:waiting-for#Follow up and answer received]]
  // @tg: implements:: [[decisions#Follow up sets a date and nothing else]]
  async followUp(id: string, dateStr: string) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit) return;
    this.pushUndo(tr("undo.followUp", { title: hit.task.title }), [hit.list], { kind: "follow-up", hits: [hit] });
    hit.task.due = dateStr;
    await this.persist(hit.list);
  }

  // ---------- Links ----------

  /** Add a link (as written) after the subtasks and links of the task `id`; false if the task already has it */
  // @tg: implements:: [[openspec:task-links#Adding links in the drawer]]
  async addLink(id: string, target: string): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || hit.task.links.some((l) => l.target === target)) return false;
    this.pushUndo(tr("undo.addLink", { title: hit.task.title }), [hit.list], { kind: "add-link", hits: [hit] });
    hit.task.links.push({ type: "link", target, after: [...hit.task.children] });
    await this.persist(hit.list);
    return true;
  }

  /** Remove a link (as written) from the task `id` */
  // @tg: implements:: [[openspec:task-links#Links in the drawer]]
  async removeLink(id: string, target: string) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !hit.task.links.some((l) => l.target === target)) return;
    this.pushUndo(tr("undo.removeLink", { title: hit.task.title }), [hit.list], { kind: "remove-link", hits: [hit] });
    hit.task.links = hit.task.links.filter((l) => l.target !== target);
    await this.persist(hit.list);
  }

  /**
   * Move a subtask or link of the task `id` right before or after another one (keys: see `itemKey`). Returns false if
   * the order didn't change
   */
  // @tg: implements:: [[openspec:task-detail#Reordering subtasks]]
  // @tg: implements:: [[openspec:task-links#Links among subtasks]]
  async reorderItem(id: string, key: string, targetKey: string, after: boolean): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || key === targetKey) return false;
    const items = taskItems(hit.task);
    const from = items.findIndex((it) => itemKey(it) === key);
    if (from < 0) return false;
    const [item] = items.splice(from, 1);
    const target = items.findIndex((it) => itemKey(it) === targetKey);
    const to = target + (after ? 1 : 0);
    if (target < 0 || to === from) return false;
    items.splice(to, 0, item);
    const title = item.sub ? item.sub.title : item.link.target;
    this.pushUndo(tr("undo.reorder", { title }), [hit.list], { kind: "reorder", title, count: null, fields: { list: hit.list.name }, tasks: [] });
    setTaskItems(hit.task, items);
    await this.persist(hit.list);
    return true;
  }

  /**
   * The link the subtask `id` can be converted to, or null: for a top-level task, a title no link can be made of, and a
   * subtask with a note, links or subtasks of its own, which a link can't hold
   */
  // @tg: implements:: [[openspec:task-links#Converting between subtasks and links]]
  linkForSubtask(id: string): string | null {
    const hit = this.find(id);
    if (!hit || !this.parentOf(id)) return null;
    const t = hit.task;
    return t.children.length || t.note.length || t.links.length ? null : linkFromText(t.title);
  }

  /** Replace the subtask `id` by a link at its place; false if it can't be converted or its task has the link already */
  // @tg: implements:: [[openspec:task-links#Converting between subtasks and links]]
  async convertToLink(id: string): Promise<boolean> {
    this.releaseHolds();
    const target = this.linkForSubtask(id);
    const hit = this.find(id);
    const parent = this.parentOf(id);
    if (!target || !hit || !parent || parent.links.some((l) => l.target === target)) return false;
    await this.reportUnblocked(async () => {
      const blockerLinks = this.blockerLinksTo([hit.task], hit.list, null);
      this.pushUndo(tr("undo.convertToLink", { title: hit.task.title }), [hit.list, ...blockerLinks.lists], { kind: "convert-to-link", hits: [hit] });
      setTaskItems(
        parent,
        taskItems(parent).map((it) => (it.sub === hit.task ? { link: { type: "link", target, after: [] } } : it))
      );
      blockerLinks.apply();
      for (const l of blockerLinks.lists) if (l !== hit.list) await this.persist(l, false);
      await this.persist(hit.list);
    });
    return true;
  }

  /** Replace a link of the task `id` by an open subtask at its place, titled with the link as written */
  // @tg: implements:: [[openspec:task-links#Converting between subtasks and links]]
  async convertToSubtask(id: string, target: string): Promise<string | null> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !hit.task.links.some((l) => l.target === target)) return null;
    this.pushUndo(tr("undo.convertToSubtask", { title: hit.task.title }), [hit.list], { kind: "convert-to-subtask", hits: [hit] });
    const sub: TaskNode = { ...blankNode(), title: target, createdAt: this.createdDate() };
    setTaskItems(
      hit.task,
      taskItems(hit.task).map((it) => (it.link?.target === target ? { sub } : it))
    );
    await this.persist(hit.list);
    return sub.id;
  }

  // ---------- Goals ----------

  /** Read the goal notes into `goals` */
  // @tg: implements:: [[openspec:goals#Goal notes]]
  // @tg: implements:: [[openspec:goals#Goal notes change outside the plugin]]
  private async readGoals() {
    const names = this.goalNames();
    const goals: Goal[] = [];
    for (const f of this.goalFiles()) {
      let text = "";
      try {
        text = await this.app.vault.read(f);
      } catch {
        continue;
      }
      const fm = parseFrontmatter(splitFrontmatter(text).frontmatter);
      goals.push({ name: f.basename, path: f.path, ...readGoalProperties(fm, names), created: f.stat?.ctime ?? 0, source: text });
    }
    this.goals = goals.sort((a, b) => a.name.localeCompare(b.name, "zh") || a.path.localeCompare(b.path));
    this.goalLinkCache.clear();
  }

  /** Re-read the goal notes, e.g. after the goal folder or the goal property names changed */
  async reloadGoals() {
    await this.readGoals();
    this.trigger("update");
  }

  /** The goal with this name (ignoring case) */
  goalByName(name: string): Goal | undefined {
    const n = name.toLowerCase();
    return this.goals.find((g) => g.name.toLowerCase() === n);
  }

  /** The active goals, by name */
  activeGoals(): Goal[] {
    return this.goals.filter((g) => g.state === "active");
  }

  /**
   * The goal whose note a goal link's text points to, resolved the way Obsidian resolves links from `sourcePath`;
   * null for an unknown goal (no note, or a note outside the goal folder)
   */
  // @tg: implements:: [[openspec:goals#Goal links of a task]]
  resolveGoal(link: string, sourcePath = ""): Goal | null {
    const key = `${sourcePath}\u0000${link}`;
    const cached = this.goalLinkCache.get(key);
    if (cached !== undefined) return cached;
    const path = goalLinkPath(link);
    let goal: Goal | null = null;
    const cache = (this.app as unknown as { metadataCache?: { getFirstLinkpathDest?(p: string, s: string): TFile | null } }).metadataCache;
    if (cache?.getFirstLinkpathDest) {
      const file = cache.getFirstLinkpathDest(path, sourcePath);
      goal = file ? (this.goals.find((g) => g.path === file.path) ?? null) : null;
    } else {
      // Without Obsidian's link resolution: a path from the vault root, else a note of that name
      const p = path.replace(/\.md$/i, "").toLowerCase();
      goal =
        this.goals.find((g) => g.path.replace(/\.md$/i, "").toLowerCase() === p) ??
        (p.includes("/") ? this.goals.find((g) => g.path.replace(/\.md$/i, "").toLowerCase().endsWith("/" + p)) : this.goals.find((g) => g.name.toLowerCase() === p)) ??
        null;
    }
    this.goalLinkCache.set(key, goal);
    return goal;
  }

  /** The goal links of a task line, each with the goal it belongs to (null for an unknown goal) and the name it shows */
  goalLinks(t: TaskNode, list: ListInfo): { link: string; name: string; goal: Goal | null }[] {
    return (t.goals || []).map((link) => {
      const goal = this.resolveGoal(link, list.path);
      const path = goalLinkPath(link);
      return { link, goal, name: goal?.name ?? path.slice(path.lastIndexOf("/") + 1).replace(/\.md$/i, "") };
    });
  }

  /** The goals a task names in its own line (unknown goals left out) */
  goalsOf(t: TaskNode, list: ListInfo): Goal[] {
    const out: Goal[] = [];
    for (const link of t.goals || []) {
      const g = this.resolveGoal(link, list.path);
      if (g && !out.includes(g)) out.push(g);
    }
    return out;
  }

  /** The link text for a new link to a goal from `sourcePath`: the text Obsidian generates for the note */
  goalLinkText(goal: Goal, sourcePath = ""): string {
    const file = this.app.vault.getAbstractFileByPath(goal.path);
    const cache = (this.app as unknown as { metadataCache?: { fileToLinktext?(f: TFile, s: string, omitMd?: boolean): string } }).metadataCache;
    if (file instanceof TFile && cache?.fileToLinktext) return cache.fileToLinktext(file, sourcePath, true);
    return goal.name;
  }

  /** The goals a list is linked to in its frontmatter (unknown goals left out) */
  // @tg: implements:: [[openspec:task-lists#Goals of a list]]
  listGoals(name: string): Goal[] {
    const list = this.list(name);
    if (!list || !list.frontmatter) return [];
    const out: Goal[] = [];
    for (const link of frontmatterGoalLinks(parseFrontmatter(list.frontmatter)[this.listGoalField()])) {
      const g = this.resolveGoal(link, list.path);
      if (g && !out.includes(g)) out.push(g);
    }
    return out;
  }

  /** Name of the list frontmatter property that holds a list's goals */
  // @tg: implements:: [[openspec:settings#List goal property name]]
  listGoalField(): string {
    return this.getSettings().listGoalField || DEFAULT_SETTINGS.listGoalField;
  }

  /**
   * Link a list to these goals in its frontmatter (one link, a YAML list, or no property for none), keeping links to
   * unknown goals; one undo step
   */
  // @tg: implements:: [[openspec:task-lists#Goals in the list dialog]]
  async setListGoals(name: string, goals: Goal[]) {
    this.releaseHolds();
    const list = this.list(name);
    if (!list) return;
    const key = this.listGoalField();
    const unknown = frontmatterGoalLinks(parseFrontmatter(list.frontmatter)[key]).filter((l) => !this.resolveGoal(l, list.path));
    const links = [...goals.map((g) => this.goalLinkText(g, list.path)), ...unknown].map((l) => JSON.stringify(`[[${l}]]`));
    const lines = !links.length ? null : links.length === 1 ? [`${key}: ${links[0]}`] : [`${key}:`, ...links.map((l) => `  - ${l}`)];
    const next = replaceFrontmatterProp(list.frontmatter, [key], lines);
    if (next === list.frontmatter) return;
    this.pushUndo(tr("undo.linkListGoals", { list: name }), [list], { kind: "link-list-goals", title: name, count: null, fields: {}, tasks: [] });
    list.frontmatter = next;
    await this.persist(list);
  }

  /** Show a notice for a goal name that cannot be used; returns whether it can */
  private checkGoalName(name: string, except?: Goal): boolean {
    const err = goalNameError(
      name,
      this.goals.filter((g) => g !== except).map((g) => g.name)
    );
    if (err === "chars") new Notice(tr("goals.invalidName"));
    else if (err === "exists") new Notice(tr("goals.nameExists", { name: name.trim() }));
    return !err;
  }

  /** Create a goal note named `name` directly in the goal folder, with these properties; null if the name is rejected */
  // @tg: implements:: [[openspec:goals#Goal names]]
  async createGoal(name: string, props: GoalProps = {}): Promise<Goal | null> {
    if (!this.checkGoalName(name)) return null;
    const clean = name.trim();
    const path = normalizePath(`${this.goalFolder}/${clean}.md`);
    if (this.app.vault.getAbstractFileByPath(path)) {
      new Notice(tr("goals.nameExists", { name: clean }));
      return null;
    }
    const lines = goalPropertyLines(props, this.goalNames());
    this.markSelfWrite(path);
    await this.createFile(path, lines.length ? `---\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}\n---\n` : "");
    await this.readGoals();
    this.trigger("update");
    return this.goals.find((g) => g.path === path) ?? null;
  }

  /**
   * Write changed goal properties into the goal note's frontmatter: only the lines of those properties change (a
   * property under a built-in name gets the configured one; null removes it). One undo step.
   */
  // @tg: implements:: [[openspec:goals#Writing goal properties]]
  // @tg: implements:: [[openspec:task-operations#Undo of goal changes]]
  async setGoalProps(goal: Goal, props: GoalProps) {
    const file = this.app.vault.getAbstractFileByPath(goal.path);
    if (!(file instanceof TFile)) return;
    const names = this.goalNames();
    await this.writes.track(async () => {
      const text = await this.app.vault.read(file);
      const { frontmatter, body } = splitFrontmatter(text);
      let fm = frontmatter;
      for (const key of GOAL_PROPERTY_KEYS) {
        if (!(key in props)) continue;
        const v = props[key];
        const line = v === undefined || v === null || v === "" ? null : [`${names[key]}: ${key === "state" ? yamlText(names[v as keyof GoalNames]) : yamlText(String(v))}`];
        fm = replaceFrontmatterProp(fm, goalPropertyNames(names, key), line);
      }
      const next = fm + body;
      if (next === text) return;
      this.undoStack.push({ label: tr("undo.editGoal", { name: goal.name }), snapshots: [{ path: goal.path, name: "", content: text }] });
      if (this.undoStack.length > 30) this.undoStack.shift();
      this.markSelfWrite(goal.path);
      await this.app.vault.modify(file, next);
      await this.readGoals();
    });
    this.trigger("update");
  }

  /**
   * Rename a goal note in its folder; afterwards every goal link to it names the new note, also where Obsidian did not
   * update the links. Not an undo step.
   */
  // @tg: implements:: [[openspec:goals#Renaming a goal]]
  async renameGoal(goal: Goal, newName: string): Promise<boolean> {
    if (!this.checkGoalName(newName, goal)) return false;
    const clean = newName.trim();
    if (clean === goal.name) return false;
    const file = this.app.vault.getAbstractFileByPath(goal.path);
    if (!(file instanceof TFile)) return false;
    const folder = goal.path.slice(0, Math.max(0, goal.path.lastIndexOf("/")));
    const target = normalizePath(folder ? `${folder}/${clean}.md` : `${clean}.md`);
    const oldKeys = new Set([goal.name.toLowerCase(), goal.path.replace(/\.md$/i, "").toLowerCase()]);
    this.releaseHolds();
    await this.whenSaved();
    await this.writes.track(async () => {
      this.markSelfWrite(goal.path);
      this.markSelfWrite(target);
      await this.app.fileManager.renameFile(file, target);
      await this.readLists();
      const renamed = this.goals.find((g) => g.path === target);
      if (!renamed) return;
      // Links Obsidian left pointing at the old name
      const fix = (link: string, list: ListInfo) => {
        if (this.resolveGoal(link, list.path) || !oldKeys.has(goalLinkPath(link).replace(/\.md$/i, "").toLowerCase())) return link;
        const rest = link.slice(goalLinkPath(link).length);
        return this.goalLinkText(renamed, list.path) + rest;
      };
      for (const list of this.lists) {
        let changed = false;
        walkTasks(list.tasks, (t) => {
          if (!t.goals?.length) return;
          const next = t.goals.map((l) => fix(l, list));
          if (next.some((l, i) => l !== t.goals[i])) {
            t.goals = next;
            changed = true;
          }
        });
        const key = this.listGoalField();
        const fmLinks = frontmatterGoalLinks(parseFrontmatter(list.frontmatter)[key]);
        const fixed = fmLinks.map((l) => fix(l, list));
        if (fixed.some((l, i) => l !== fmLinks[i])) {
          const links = fixed.map((l) => JSON.stringify(`[[${l}]]`));
          list.frontmatter = replaceFrontmatterProp(list.frontmatter, [key], links.length === 1 ? [`${key}: ${links[0]}`] : [`${key}:`, ...links.map((l) => `  - ${l}`)]);
          changed = true;
        }
        if (changed) await this.persist(list, false);
      }
      this.goalLinkCache.clear();
    });
    await this.whenSaved();
    this.trigger("update");
    return true;
  }

  /** Delete a goal note the way Obsidian deletes files; links to it stay and become unknown goals */
  // @tg: implements:: [[openspec:goals#Deleting a goal]]
  async deleteGoal(goal: Goal) {
    const file = this.app.vault.getAbstractFileByPath(goal.path);
    if (!file) return;
    await this.writes.track(async () => {
      this.markSelfWrite(goal.path);
      await this.app.fileManager.trashFile(file);
      await this.readGoals();
    });
    this.trigger("update");
  }

  /** Link the tasks among `ids` to a goal, skipping those that name it already; one undo step. Returns how many changed */
  // @tg: implements:: [[openspec:task-operations#Batch goal action]]
  async batchAddGoal(ids: string[], goal: Goal): Promise<number> {
    this.releaseHolds();
    const hits = ids
      .map((id) => this.find(id))
      .filter((x): x is { list: ListInfo; task: TaskNode } => !!x && !this.goalsOf(x.task, x.list).includes(goal));
    if (!hits.length) return 0;
    const affected = [...new Set(hits.map((h) => h.list))];
    this.pushUndo(tr("undo.linkGoalTasks", { count: hits.length, name: goal.name }), affected, { kind: "link-goal", hits, fields: { goal: goal.name }, counted: true });
    for (const h of hits) h.task.goals = [...(h.task.goals || []), this.goalLinkText(goal, h.list.path)];
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  /** Link a task to a goal; saved at once as one undo step */
  // @tg: implements:: [[openspec:goals#Goals in the drawer]]
  async addTaskGoal(id: string, goal: Goal) {
    const hit = this.find(id);
    if (!hit) return;
    if (this.goalsOf(hit.task, hit.list).includes(goal)) return;
    await this.update(id, { goals: [...(hit.task.goals || []), this.goalLinkText(goal, hit.list.path)] });
  }

  /** Remove one goal link of a task by its text (e.g. a link to an unknown goal) */
  async removeGoalLink(id: string, link: string) {
    const hit = this.find(id);
    if (!hit || !(hit.task.goals || []).includes(link)) return;
    await this.update(id, { goals: hit.task.goals.filter((l) => l !== link) });
  }

  // ---------- Batch operations (all undoable in one step) ----------

  // @tg: implements:: [[openspec:task-operations#Batch actions]]
  async batchComplete(ids: string[]) {
    return this.reportUnblocked(() => this.completeTasks(ids));
  }

  private async completeTasks(ids: string[]) {
    this.releaseHolds();
    const hits = ids.map((id) => this.find(id)).filter((x): x is { list: ListInfo; task: TaskNode } => !!x && x.task.status === " ");
    if (!hits.length) return 0;
    const affected = [...new Set(hits.map((h) => h.list))];
    const undo = this.pushUndo(tr("undo.completeTasks", { count: hits.length }), affected);
    const now = today();
    const nexts = new Map<TaskNode, string>();
    for (const h of hits) {
      const focused = this.onClose?.(h.task) ?? 0;
      if (focused > 0) h.task.spent = (h.task.spent || 0) + focused;
      h.task.status = "x";
      h.task.completedAt = now;
      const next = h.task.repeat ? this.spawnNextRepeatIfNeeded(h.list, h.task) : null;
      if (next) nexts.set(h.task, next);
    }
    this.log(
      this.batchDraft("complete", hits, { to: "done" }, (h) => {
        const next = nexts.get(h.task);
        return next ? { list: h.list.name, from: "open", next } : { list: h.list.name, from: "open" };
      }),
      undo
    );
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  /** Mark the open tasks among `ids` as failed (repeating tasks spawn no next occurrence, as with a single task) */
  // @tg: implements:: [[openspec:task-rows#Task menu of a batch selection]]
  async batchFail(ids: string[]) {
    return this.reportUnblocked(() => this.failTasks(ids));
  }

  private async failTasks(ids: string[]) {
    this.releaseHolds();
    const hits = ids.map((id) => this.find(id)).filter((x): x is { list: ListInfo; task: TaskNode } => !!x && x.task.status === " ");
    if (!hits.length) return 0;
    const affected = [...new Set(hits.map((h) => h.list))];
    const undo = this.pushUndo(tr("undo.failTasks", { count: hits.length }), affected);
    this.log(this.batchDraft("fail", hits, { to: "failed" }, (h) => ({ list: h.list.name, from: "open" })), undo);
    const now = today();
    for (const h of hits) {
      const focused = this.onClose?.(h.task) ?? 0;
      if (focused > 0) h.task.spent = (h.task.spent || 0) + focused;
      h.task.status = "-";
      h.task.completedAt = now;
    }
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  /** Reopen the completed and failed tasks among `ids` */
  // @tg: implements:: [[openspec:task-rows#Task menu of a batch selection]]
  async batchReopen(ids: string[]) {
    this.releaseHolds();
    const hits = ids.map((id) => this.find(id)).filter((x): x is { list: ListInfo; task: TaskNode } => !!x && x.task.status !== " ");
    if (!hits.length) return 0;
    const affected = [...new Set(hits.map((h) => h.list))];
    const undo = this.pushUndo(tr("undo.reopenTasks", { count: hits.length }), affected);
    this.log(
      this.batchDraft("reopen", hits, { to: "open" }, (h) => ({
        list: h.list.name,
        from: statusWord(h.task.status),
        ...(h.task.completedAt ? { completed: h.task.completedAt } : {}),
      })),
      undo
    );
    for (const h of hits) {
      h.task.status = " ";
      h.task.completedAt = null;
    }
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  /** Set a completed or failed task's completion date, as one undo step; nothing is written when it has that date */
  // @tg: implements:: [[openspec:task-rows#Completion date from the task menu]]
  async setCompletionDate(id: string, dateStr: string) {
    const t = this.find(id)?.task;
    if (!t || t.status === " " || t.completedAt === dateStr) return;
    await this.update(id, { completedAt: dateStr });
  }

  /**
   * Move tasks to a day as one undo step; returns how many changed. With `completion`, completed and failed tasks keep
   * their date and get `dateStr` as their completion date instead; no task was completed after today, so a later day
   * leaves them alone
   */
  // @tg: implements:: [[openspec:task-operations#Batch actions]]
  // @tg: implements:: [[openspec:task-rows#Completion date from the task menu]]
  async batchPostpone(ids: string[], dateStr: string, { completion = false }: { completion?: boolean } = {}) {
    this.releaseHolds();
    const now = today();
    const all = ids.map((id) => this.find(id)).filter((x): x is { list: ListInfo; task: TaskNode } => !!x);
    const hits = completion ? all.filter((h) => h.task.status === " ") : all;
    const closed = completion && dateStr <= now ? all.filter((h) => h.task.status !== " " && h.task.completedAt !== dateStr) : [];
    const count = hits.length + closed.length;
    if (!count) return 0;
    const affected = [...new Set([...hits, ...closed].map((h) => h.list))];
    const undo = this.pushUndo(tr(hits.length ? "undo.rescheduleTasks" : "undo.editTasks", { count }), affected);
    const tasks: LogDraft["tasks"] = [];
    for (const h of hits) {
      const t = h.task;
      const before = { due: t.due ?? "none", postponed: t.postponed || 0 };
      if (t.shelved && t.due === dateStr) {
        t.shelved = false;
      } else {
        t.shelved = false;
        dropProposedTime(t, dateStr);
        if (t.due && dateStr > t.due) t.postponed = (t.postponed || 0) + Math.max(0, diffDays(t.due, dateStr));
        else if (!t.due || dateStr <= now || (t.due && dateStr <= t.due)) t.postponed = 0;
        t.due = dateStr;
      }
      tasks.push({ title: t.title, fields: { list: h.list.name, from: before.due, postponed: `${before.postponed} → ${t.postponed || 0}` } });
    }
    if (hits.length) this.log({ kind: "reschedule", title: null, count: hits.length, fields: { to: dateStr }, tasks }, undo);
    if (closed.length) {
      for (const h of closed) h.task.completedAt = dateStr;
      this.log(this.batchDraft("edit", closed, {}, (h) => ({ list: h.list.name })), undo);
    }
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return count;
  }

  /**
   * Apply a timetable preview: each task in `times` gets that time (`HH:MM`) marked as proposed, each task in `clear`
   * loses its proposed time. Dates, postponed counts and manual order stay. One undo step; returns how many tasks got
   * a time
   */
  // @tg: implements:: [[openspec:task-operations#Applying a proposed timetable]]
  async applyTimetable(times: Map<string, string>, clear: string[]): Promise<number> {
    this.releaseHolds();
    const timed = [...times].map(([id, time]) => ({ hit: this.find(id), time })).filter((x) => !!x.hit && x.hit.task.status === " ");
    const cleared = clear
      .filter((id) => !times.has(id))
      .map((id) => this.find(id))
      .filter((x): x is { list: ListInfo; task: TaskNode } => !!x && x.task.proposed);
    const hits = [...timed.map((x) => x.hit!), ...cleared];
    if (!hits.length) return 0;
    const affected = [...new Set(hits.map((h) => h.list))];
    this.pushUndo(tr("undo.fitMyDay", { count: timed.length }), affected, { kind: "fit-my-day", hits, counted: true });
    for (const { hit, time } of timed) {
      hit!.task.time = time;
      hit!.task.proposed = true;
    }
    for (const h of cleared) {
      h.task.time = null;
      h.task.proposed = false;
    }
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return timed.length;
  }

  /** Put top-level tasks on the shelf of My day or take them off it; every other attribute, the date included, stays as it is */
  // @tg: implements:: [[openspec:task-operations#Shelving tasks]]
  async setShelved(ids: string[], shelved: boolean) {
    this.releaseHolds();
    const hits = ids
      .map((id) => this.find(id))
      .filter((x): x is { list: ListInfo; task: TaskNode } => !!x && x.list.tasks.includes(x.task) && x.task.shelved !== shelved);
    if (!hits.length) return 0;
    const affected = [...new Set(hits.map((h) => h.list))];
    const label =
      hits.length === 1
        ? tr(shelved ? "undo.shelve" : "undo.unshelve", { title: hits[0].task.title })
        : tr(shelved ? "undo.shelveTasks" : "undo.unshelveTasks", { count: hits.length });
    const undo = this.pushUndo(label, affected);
    const kind = shelved ? "shelve" : "unshelve";
    this.log(
      hits.length === 1
        ? { kind, title: hits[0].task.title, count: null, fields: { list: hits[0].list.name }, tasks: [] }
        : this.batchDraft(kind, hits, {}, (h) => ({ list: h.list.name })),
      undo
    );
    for (const h of hits) h.task.shelved = shelved;
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  /**
   * The tasks among `ids` that are not inside another task among `ids`: a selected subtask of a selected task travels
   * with it when the selection is moved or deleted
   */
  // @tg: implements:: [[openspec:task-operations#Batch actions on subtasks]]
  private outermostHits(ids: string[]): { list: ListInfo; task: TaskNode }[] {
    const hits = ids.map((id) => this.find(id)).filter((x): x is { list: ListInfo; task: TaskNode } => !!x);
    const inner = new Set<string>();
    const walk = (t: TaskNode) => {
      for (const c of t.children) {
        inner.add(c.id);
        walk(c);
      }
    };
    for (const h of hits) walk(h.task);
    return hits.filter((h, i) => !inner.has(h.task.id) && hits.findIndex((o) => o.task === h.task) === i);
  }

  /** The tasks among `ids` that are not inside another task among `ids`, in the order of `ids` */
  // @tg: implements:: [[openspec:task-operations#Batch actions on subtasks]]
  outermostIds(ids: string[]): string[] {
    return this.outermostHits(ids).map((h) => h.task.id);
  }

  /**
   * Place `moving` among `siblings` before `beforeId`, or at the end when it is empty. When `beforeId` is one of the
   * moving tasks, they go before the first sibling after it that does not move. Returns false if nothing would change.
   * Does not detach the moving tasks from where they are now: `apply()` does that, then inserts them
   */
  private groupPlacement(siblings: TaskNode[], moving: TaskNode[], beforeId: string | null) {
    const set = new Set(moving);
    const i = beforeId ? siblings.findIndex((t) => t.id === beforeId) : -1;
    const anchor = i >= 0 ? (siblings.slice(i).find((t) => !set.has(t)) ?? null) : null;
    const rest = siblings.filter((t) => !set.has(t));
    const at = anchor ? rest.indexOf(anchor) : rest.length;
    const next = [...rest.slice(0, at), ...moving, ...rest.slice(at)];
    const same = next.length === siblings.length && next.every((t, k) => t === siblings[k]);
    return { same, anchor };
  }

  /**
   * Drag and drop of a batch selection into the list `targetName`: the tasks among `ids` that are not inside another
   * of them (in the order of `ids`) move before its top-level task `beforeId`, or to its end when that is empty, keeping
   * their subtasks and notes. Selected subtasks become top-level tasks. With `keepInList`, top-level tasks that already
   * are in that list stay where they are (a drop on the list as a whole). One undo step; returns how many tasks moved
   */
  // @tg: implements:: [[openspec:task-operations#Dragging a batch selection]]
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  async batchMoveTo(ids: string[], targetName: string, beforeId: string | null, keepInList = false): Promise<number> {
    this.releaseHolds();
    const target = this.list(targetName);
    if (!target) return 0;
    let hits = this.outermostHits(ids);
    if (keepInList) hits = hits.filter((h) => !target.tasks.includes(h.task));
    if (!hits.length) return 0;
    const moving = hits.map((h) => h.task);
    const { same, anchor } = this.groupPlacement(target.tasks, moving, beforeId);
    const reorder = hits.every((h) => target.tasks.includes(h.task));
    if (reorder && same) return 0;
    const links = hits.filter((h) => h.list !== target).map((h) => this.blockerLinksTo([h.task], h.list, target));
    const affected = [...new Set([...hits.map((h) => h.list), target, ...links.flatMap((x) => x.lists)])];
    this.pushUndo(reorder ? tr("undo.reorderTasks", { count: hits.length }) : tr("undo.moveTasks", { count: hits.length, targetName }), affected, { kind: reorder ? "reorder" : "move", hits });
    for (const h of hits) detachTask(h.list.tasks, h.task.id);
    const at = anchor ? target.tasks.indexOf(anchor) : -1;
    target.tasks.splice(at >= 0 ? at : target.tasks.length, 0, ...moving);
    for (const x of links) x.apply();
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  /**
   * Drag and drop of a batch selection among the subtasks of a task: the tasks among `ids` that are not inside another
   * of them (in the order of `ids`, top-level tasks too) move under the task `parentId`, before its subtask `beforeId`
   * (at the end when empty). Refused (0) when the parent is one of them or inside one. One undo step
   */
  // @tg: implements:: [[openspec:task-operations#Dragging a batch selection]] {reviewed: "fp:dee7edbdb580"}
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]] {reviewed: "fp:dee7edbdb580"}
  async batchMoveSubtasks(ids: string[], parentId: string, beforeId: string | null): Promise<number> {
    this.releaseHolds();
    const target = this.find(parentId);
    const hits = this.outermostHits(ids);
    if (!target || !hits.length) return 0;
    if (hits.some((h) => h.task === target.task || findTask(h.task.children, parentId))) return 0;
    const siblings = target.task.children;
    if (beforeId && !siblings.some((c) => c.id === beforeId)) return 0;
    const moving = hits.map((h) => h.task);
    const { same, anchor } = this.groupPlacement(siblings, moving, beforeId);
    if (same && moving.every((t) => siblings.includes(t))) return 0;
    const links = hits.filter((h) => h.list !== target.list).map((h) => this.blockerLinksTo([h.task], h.list, target.list));
    const affected = [...new Set([...hits.map((h) => h.list), target.list, ...links.flatMap((x) => x.lists)])];
    this.pushUndo(tr("undo.moveSubtasks", { count: hits.length, parent: target.task.title }), affected, { kind: "move-subtask", hits, fields: { parent: target.task.title } });
    for (const h of hits) detachTask(h.list.tasks, h.task.id);
    const at = anchor ? siblings.indexOf(anchor) : -1;
    siblings.splice(at >= 0 ? at : siblings.length, 0, ...moving);
    for (const x of links) x.apply();
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  /**
   * Drag and drop onto the right half of a top-level task's line: the tasks among `ids` that are not inside another of
   * them (top-level tasks and subtasks, in the order of `ids`) become the last subtasks of the top-level task
   * `parentId`, also from another list, with their own subtasks, notes and attributes. Refused (0) when `parentId` is
   * not a top-level task or is one of them. One undo step; returns how many tasks moved
   */
  // @tg: implements:: [[openspec:task-operations#Making a task a subtask by drag and drop]]
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  async nestTasks(ids: string[], parentId: string): Promise<number> {
    this.releaseHolds();
    const target = this.find(parentId);
    const hits = this.outermostHits(ids);
    if (!target || !hits.length || this.parentOf(parentId)) return 0;
    if (hits.some((h) => h.task === target.task)) return 0;
    const siblings = target.task.children;
    const moving = hits.map((h) => h.task);
    // Already the last subtasks, in this order
    if (siblings.length >= moving.length && siblings.slice(siblings.length - moving.length).every((t, i) => t === moving[i])) return 0;
    // A blocker nested into a task of another list keeps its links working
    const links = hits.filter((h) => h.list !== target.list).map((h) => this.blockerLinksTo([h.task], h.list, target.list));
    const affected = [...new Set([...hits.map((h) => h.list), target.list, ...links.flatMap((x) => x.lists)])];
    const title = target.task.title;
    this.pushUndo(
      hits.length === 1 ? tr("undo.moveSubtask", { title: moving[0].title, parent: title }) : tr("undo.moveSubtasks", { count: hits.length, parent: title }),
      affected,
      { kind: "move-subtask", hits, fields: { parent: title } }
    );
    for (const h of hits) detachTask(h.list.tasks, h.task.id);
    siblings.push(...moving);
    for (const x of links) x.apply();
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  /** Make the subtask `task` of `list` a top-level task, right after the top-level task it belongs to (no undo step) */
  private liftToTopLevel(list: ListInfo, task: TaskNode) {
    const top = list.tasks.find((t) => t === task || !!findTask(t.children, task.id));
    if (!top || top === task) return;
    detachTask(list.tasks, task.id);
    list.tasks.splice(list.tasks.indexOf(top) + 1, 0, task);
  }

  /**
   * Drag and drop of a batch selection onto a day card: the tasks among `ids` that are not inside another of them get
   * the date `dateStr` as `postpone` gives it, except those already in `dayIds` (the day's open tasks in display order).
   * Those and the other open top-level tasks among them are then placed in the day's manual order before `beforeId`
   * (null: at the end), in the order of `ids`. With `toTopLevel` the subtasks among them first become top-level tasks
   * right after the top-level tasks they belong to. One undo step; returns how many tasks were rescheduled, or -1 when
   * only the order changed (0: nothing changed)
   */
  // @tg: implements:: [[openspec:task-operations#Dragging a batch selection]] {reviewed: "fp:224b6e78f8be"}
  async batchRescheduleIntoDay(
    ids: string[],
    dateStr: string,
    dayIds: string[],
    beforeId: string | null,
    { toTopLevel = false }: { toTopLevel?: boolean } = {}
  ): Promise<number> {
    this.releaseHolds();
    const hits = this.outermostHits(ids);
    if (!hits.length) return 0;
    // A completed task can't go to a later day, and one that is on the day already stays as it is (see dropOnDate)
    const goes = (h: Hit) => h.task.status === " " || (dateStr <= today() && (!taskCoversDate(h.task, dateStr) || h.task.shelved || !h.list.tasks.includes(h.task)));
    const resched = hits.filter((h) => !dayIds.includes(h.task.id) && goes(h));
    // With `toTopLevel` subtasks are top-level tasks of the day afterwards, so they get a place in its order too
    const topLevel = (h: { list: ListInfo; task: TaskNode }) => toTopLevel || h.list.tasks.includes(h.task);
    const ordered = hits.filter((h) => dayIds.includes(h.task.id) || (h.task.status === " " && topLevel(h))).map((h) => h.task.id);
    const set = new Set(ordered);
    const i = beforeId ? dayIds.indexOf(beforeId) : -1;
    const anchor = i >= 0 ? (dayIds.slice(i).find((x) => !set.has(x)) ?? null) : null;
    const rest = dayIds.filter((x) => !set.has(x));
    const at = anchor ? rest.indexOf(anchor) : rest.length;
    const next = [...rest.slice(0, at), ...ordered, ...rest.slice(at)];

    const changes: { list: ListInfo; task: TaskNode; order: number }[] = [];
    next.forEach((tid, k) => {
      const h = this.find(tid);
      if (h && h.task.order !== k + 1) changes.push({ ...h, order: k + 1 });
    });
    if (!resched.length && !changes.length) return 0;
    const affected = [...new Set([...resched.map((h) => h.list), ...changes.map((c) => c.list)])];
    this.pushUndo(resched.length ? tr("undo.rescheduleTasks", { count: resched.length }) : tr("undo.reorderTasks", { count: ordered.length }), affected, resched.length ? { kind: "reschedule", hits: resched } : { kind: "reorder", hits: hits.filter((h) => ordered.includes(h.task.id)) });
    // Backwards, so subtasks lifted after the same top-level task keep their order
    if (toTopLevel) for (const h of [...resched].reverse()) this.liftToTopLevel(h.list, h.task);
    for (const h of resched) dropOnDate(h.task, dateStr);
    for (const c of changes) c.task.order = c.order;
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return resched.length || -1;
  }

  /**
   * Change the fields of `edit` on every task among `ids`, each as an edit of that one task in its details would, and
   * move them to `edit.list` as `batchMove` does. One undo step and one log entry; returns how many tasks changed
   */
  // @tg: implements:: [[openspec:task-operations#Editing several tasks at once]]
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  async batchEdit(ids: string[], edit: BatchEdit): Promise<number> {
    this.releaseHolds();
    const target = edit.list !== undefined ? this.list(edit.list) : undefined;
    const hits = ids.map((id) => this.find(id)).filter((h) => !!h);
    const moving = target ? this.outermostHits(ids).filter((h) => h.list !== target) : [];
    const candidates = edit.blockers?.add.length ? new Set(sharedBlockerCandidates(this, hits.filter((h) => h.task.status === " ")).map((c) => c.task.id)) : null;
    const fields = (t: TaskNode) => JSON.stringify({ ...t, children: undefined });
    const changes = hits
      .map((h) => {
        const list = target ?? h.list;
        const own = h.task.status === " " && edit.blockers ? this.deps.blockers(h.task).map((b) => ({ link: b.link, key: blockerKey(b) })) : [];
        const removed = own.filter((b) => edit.blockers!.remove.includes(b.key)).map((b) => b.link);
        const added = h.task.status !== " " ? [] : (edit.blockers?.add ?? []).filter((id) => candidates!.has(id) && !own.some((b) => b.key === id)).map((id) => this.find(id)!);
        return { ...h, target: list, next: editedCopy(this, h, edit, list), removed, added };
      })
      .filter((c) => c.removed.length || c.added.length || fields(c.next) !== fields(c.task) || moving.some((m) => m.task === c.task));
    if (!changes.length) return 0;
    const links = moving.map((h) => this.blockerLinksTo([h.task], h.list, target!));
    const affected = [...new Set([...changes.flatMap((c) => [c.list, ...c.added.filter((b) => !b.task.blockId).map((b) => b.list)]), ...(moving.length ? [target!] : []), ...links.flatMap((x) => x.lists)])];
    const count = changes.length;
    const only = (key: keyof BatchEdit) => Object.keys(edit).every((k) => k === key || (key === "due" && k === "quickDate"));
    const kind = only("list") ? "move" : only("due") && edit.due ? "reschedule" : "edit";
    const title = changes[0].task.title;
    const label =
      kind === "move"
        ? count === 1 ? tr("undo.move", { title, targetName: target!.name }) : tr("undo.moveTasks", { count, targetName: target!.name })
        : kind === "reschedule"
          ? count === 1 ? tr("undo.reschedule", { title }) : tr("undo.rescheduleTasks", { count })
          : count === 1 ? tr("undo.edit", { title }) : tr("undo.editTasks", { count });
    this.pushUndo(label, affected, { kind, hits: changes });
    for (const c of changes) Object.assign(c.task, c.next, { blockedBy: c.task.blockedBy.filter((l) => !c.removed.includes(l)) });
    for (const h of moving) {
      const d = detachTask(h.list.tasks, h.task.id);
      if (d) target!.tasks.push(d);
    }
    for (const x of links) x.apply();
    for (const c of changes) if (c.added.length) c.task.blockedBy = uniq([...c.task.blockedBy, ...c.added.map((b) => this.blockerLink(b, c.target))]);
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return count;
  }

  // @tg: implements:: [[openspec:task-operations#Batch actions]]
  async batchMove(ids: string[], targetName: string) {
    this.releaseHolds();
    const target = this.list(targetName);
    if (!target) return 0;
    const hits = this.outermostHits(ids).filter((x) => x.list !== target);
    if (!hits.length) return 0;
    const links = hits.map((h) => this.blockerLinksTo([h.task], h.list, target));
    const affected = [...new Set([...hits.map((h) => h.list), target, ...links.flatMap((x) => x.lists)])];
    const undo = this.pushUndo(tr("undo.moveTasks", { count: hits.length, targetName }), affected);
    this.log(this.batchDraft("move", hits, { to: target.name }, (h) => ({ from: h.list.name })), undo);
    for (const h of hits) {
      const d = detachTask(h.list.tasks, h.task.id);
      if (d) target.tasks.push(d);
    }
    for (const x of links) x.apply();
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  // @tg: implements:: [[openspec:task-operations#Batch actions]]
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  // @tg: implements:: [[openspec:recently-deleted#Keeping deleted tasks]]
  async batchDelete(ids: string[]) {
    this.releaseHolds();
    const kept = await this.keepDeleted(this.outermostHits(ids));
    // The tasks may have changed while they were kept
    const hits = this.outermostHits(ids);
    if (!hits.length) return 0;
    return this.reportUnblocked(async () => {
      const links = hits.map((h) => this.blockerLinksTo([h.task], h.list, null));
      const affected = [...new Set([...hits.map((h) => h.list), ...links.flatMap((x) => x.lists)])];
      const undo = this.pushUndo(tr("undo.deleteTasks", { count: hits.length }), affected);
      this.forgetOnUndo(undo, kept);
      this.log(this.batchDraft("delete", hits, {}, (h) => ({ list: h.list.name })), undo);
      this.onRemove?.(subtreeIdSet(hits.map((h) => h.task)));
      for (const h of hits) removeTask(h.list.tasks, h.task.id);
      for (const x of links) x.apply();
      for (const l of affected) await this.persist(l, false);
      this.trigger("update");
      return hits.length;
    });
  }
}

/** The fields among `keys` that `fields` has */
function pickFields(fields: Record<string, string>, keys: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of keys) if (fields[k] !== undefined) out[k] = fields[k];
  return out;
}

/** The log entry of a rescheduled task: its date and postponed count before and after */
function rescheduleDraft(list: ListInfo, t: TaskNode, before: { due: string | null; postponed: number }): LogDraft {
  return {
    kind: "reschedule",
    title: t.title,
    count: null,
    fields: { list: list.name, from: before.due ?? "none", to: t.due ?? "none", postponed: `${before.postponed} → ${t.postponed || 0}` },
    tasks: [],
  };
}

/** The log fields of one changed task: its list, and what changed of its list, date, start date and postponed count */
function changedFields(kind: string, from: ListInfo, to: ListInfo, before: TaskNode, t: TaskNode, single: boolean): Record<string, string> {
  if (kind === "move") return from === to ? { to: to.name } : { from: from.name, to: to.name };
  const out: Record<string, string> = { list: to.name };
  const [due, newDue] = [before.due ?? "none", t.due ?? "none"];
  const postponed = `${before.postponed || 0} → ${t.postponed || 0}`;
  if (kind === "reschedule") {
    // Only the time changed (a drop on another hour of the day): there is no date to revert
    if (single && due === newDue) return out;
    Object.assign(out, { from: due, to: newDue, postponed });
    if (before.startDate !== t.startDate) out.start = `${before.startDate ?? "none"} → ${t.startDate ?? "none"}`;
    return out;
  }
  if (from !== to) out.from = from.name;
  if (due !== newDue) Object.assign(out, { date: `${due} → ${newDue}`, postponed });
  return out;
}
