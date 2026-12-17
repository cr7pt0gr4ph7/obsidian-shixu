// Data layer: Markdown ↔ task tree, stable runtime UIDs, lossless YAML frontmatter preservation, #tags, list icons and theme colors, manual drag-and-drop ordering, batch operations and undo stack
import { App, Events, TFile, TFolder, Vault, normalizePath } from "obsidian";
import { QUICK_ADD_LANGS, QuickAddLang, diffDays, nextOccurrence, overdueDays, parseSmartInput, today } from "./dates";
import { tr } from "./i18n";
import { extractTags } from "./tags";

export type TaskStatus = " " | "x" | "-";
export type SortMode = "smart" | "time" | "manual";
export type BoardLayout = "list" | "kanban";

export interface TaskNode {
  title: string;
  status: TaskStatus;
  createdAt: string | null;
  startDate: string | null;
  due: string | null;
  time: string | null;
  repeat: string | null;
  important: boolean;
  urgent: boolean;
  completedAt: string | null;
  postponed: number;
  /** Manual sort index in the day view (`[order::3]`); null for tasks that were never drag-sorted */
  order: number | null;
  tags: string[];
  note: string[];
  children: TaskNode[];
  id: string;
}

export interface ListInfo {
  name: string;
  path: string;
  frontmatter: string;
  preamble: string;
  tasks: TaskNode[];
}

export interface AddTaskDefaults {
  startDate?: string | null;
  due?: string | null;
  time?: string | null;
  repeat?: string | null;
  important?: boolean;
  urgent?: boolean;
  tags?: string[];
  note?: string[];
  status?: TaskStatus;
  completedAt?: string | null;
}

interface UndoEntry {
  label: string;
  snapshots: { path: string; name: string; content: string }[];
}

/** Names of the Markdown inline fields and the form of "yes", e.g. `[重要::是]` / `[important::yes]` */
export interface FieldNames {
  important: string;
  urgent: string;
  postponed: string;
  order: string;
  yes: string;
}

/** Chinese field names hard-coded by older versions */
export const LEGACY_FIELD_NAMES: FieldNames = { important: "重要", urgent: "紧急", postponed: "顺延", order: "排序", yes: "是" };
/** Built-in English field names */
export const ENGLISH_FIELD_NAMES: FieldNames = { important: "important", urgent: "urgent", postponed: "postponed", order: "order", yes: "yes" };
/** Fields that name task attributes (excluding the "yes" form); names must not duplicate each other */
export const NAMED_FIELDS = ["important", "urgent", "postponed", "order"] as const;
/** Built-in Chinese and English field names: always recognized when parsing regardless of the current setting, so existing markers aren't lost after renaming or switching language */
const BUILTIN_FIELD_NAMES: FieldNames[] = [LEGACY_FIELD_NAMES, ENGLISH_FIELD_NAMES];
const BUILTIN_YES = ["是", "true", "yes", "1"];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];

let fieldNames: FieldNames = { ...LEGACY_FIELD_NAMES };
let fieldRe = { important: /$^/g, urgent: /$^/g, postponed: /$^/, order: /$^/ };

function buildFieldRegexes() {
  const yes = uniq([fieldNames.yes, ...BUILTIN_YES]).map(escapeRe).join("|");
  const names = (key: keyof FieldNames) => uniq([fieldNames[key], ...BUILTIN_FIELD_NAMES.map((f) => f[key])]).map(escapeRe).join("|");
  fieldRe = {
    important: new RegExp(`\\[(?:${names("important")})::\\s*(?:${yes})\\s*\\]`, "gi"),
    urgent: new RegExp(`\\[(?:${names("urgent")})::\\s*(?:${yes})\\s*\\]`, "gi"),
    postponed: new RegExp(`\\[(?:${names("postponed")})::\\s*(\\d+)\\s*\\]`, "i"),
    order: new RegExp(`\\[(?:${names("order")})::\\s*(-?\\d+(?:\\.\\d+)?)\\s*\\]`, "i"),
  };
}
buildFieldRegexes();

/** Emoji shorthand: ⏫ means important, 🔺 means urgent (optionally with variation selector U+FE0F) */
export const EMOJI_IMPORTANT = "⏫";
export const EMOJI_URGENT = "🔺";
const EMOJI_RE = { important: /\s*\u23EB\uFE0F?/gu, urgent: /\s*\u{1F53A}\uFE0F?/gu };
let emojiShorthands = false;

/**
 * When enabled, "important" and "urgent" are written as ⏫ / 🔺, otherwise as fields. Both forms are always recognized when reading,
 * so existing files need not be rewritten after changing the setting. "Days postponed" is always written as a field.
 */
export function setEmojiShorthands(on: boolean) {
  emojiShorthands = on;
}

export function getEmojiShorthands(): boolean {
  return emojiShorthands;
}

/** Set the field names used when writing files (parsing also recognizes the built-in Chinese and English field names) */
export function setFieldNames(names: FieldNames) {
  fieldNames = { ...names };
  buildFieldRegexes();
}

export function getFieldNames(): FieldNames {
  return { ...fieldNames };
}

/** Field names must not be empty and must not contain characters that would break the `[name::value]` syntax */
export function isValidFieldName(name: string): boolean {
  return !!name.trim() && !/[[\]\n\r]|::/.test(name);
}

/** Emoji used when writing a task's date: 📅 (default) or ⏳ in the style of the Tasks plugin's "scheduled date" */
export type DayEmoji = "📅" | "⏳";
export const DAY_EMOJIS: DayEmoji[] = ["📅", "⏳"];

let dayEmoji: DayEmoji = "📅";

/** Set the date emoji used when writing files (both are recognized when parsing; the selected one takes precedence) */
export function setDayEmoji(e: DayEmoji) {
  dayEmoji = DAY_EMOJIS.includes(e) ? e : "📅";
}

export function getDayEmoji(): DayEmoji {
  return dayEmoji;
}

/** Whether to put a space between the emoji and the date when writing dates (`📅 2026-12-05` / `📅2026-12-05`); both forms are always recognized when parsing */
let insertSpaceAfterDateEmoji = true;

export function setInsertSpaceAfterDateEmoji(space: boolean) {
  insertSpaceAfterDateEmoji = space;
}

export function getInsertSpaceAfterDateEmoji(): boolean {
  return insertSpaceAfterDateEmoji;
}

let _uidSeq = 1;
export function nextUid(): string {
  return `sx_${_uidSeq++}`;
}

export function blankNode(): TaskNode {
  return {
    title: "",
    status: " ",
    createdAt: null,
    startDate: null,
    due: null,
    time: null,
    repeat: null,
    important: false,
    urgent: false,
    completedAt: null,
    postponed: 0,
    order: null,
    tags: [],
    note: [],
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

const TASK_LINE_RE = /^(\s*)-(?=\s|\[|$)\s?(?:\[([ xX-])\]\s?)?(.*)$/;
/** Markdown horizontal rules (`---`, `- - -`, `***`, `___` etc.), which must not be parsed as tasks */
const THEMATIC_BREAK_RE = /^\s*([-*_])(?:[ \t]*\1){2,}[ \t]*$/;

/** Whether the line is a task/list item (excluding horizontal rules) */
export function isTaskLine(line: string): boolean {
  return !THEMATIC_BREAK_RE.test(line) && TASK_LINE_RE.test(line);
}

/**
 * Split a list file into frontmatter, the descriptive text before the first task, and the task section;
 * taskLineOffset is the line number (0-based) of the task section's first line within the whole file.
 */
export function splitListFile(text: string): { frontmatter: string; preamble: string; taskText: string; taskLineOffset: number } {
  const { frontmatter, body: afterFm } = splitFrontmatter(text);
  const body = afterFm.replace(/^\s*#.*\r?\n?/, "");
  // Preserve plain descriptions/level-2 headings before the first task line, so plugin writes don't accidentally delete user notes
  const bodyLines = body.split(/\r?\n/);
  const firstTaskIdx = bodyLines.findIndex(isTaskLine);
  const preamble = firstTaskIdx > 0 ? bodyLines.slice(0, firstTaskIdx).join("\n").trim() : firstTaskIdx < 0 ? body.trim() : "";
  const taskText = firstTaskIdx >= 0 ? bodyLines.slice(firstTaskIdx).join("\n") : "";
  const bodyStartLine = (text.slice(0, text.length - body.length).match(/\n/g) || []).length;
  return { frontmatter, preamble, taskText, taskLineOffset: bodyStartLine + Math.max(firstTaskIdx, 0) };
}


/** Parse `- [ ] title #tag 📅 2026-12-05 ⏰ 09:30 🔁 every month [重要::是] ✅ 2026-12-05` */
export function parseTaskLine(line: string): TaskNode | null {
  if (THEMATIC_BREAK_RE.test(line)) return null;
  const m = TASK_LINE_RE.exec(line);
  if (!m) return null;
  const node = blankNode();
  const st = m[2] || " ";
  node.status = st === "x" || st === "X" ? "x" : st === "-" ? "-" : " ";
  let rest = m[3];

  const stripped = (re: RegExp) => {
    const before = rest;
    rest = rest.replace(re, "");
    return rest !== before;
  };
  node.important = stripped(fieldRe.important);
  node.urgent = stripped(fieldRe.urgent);
  if (stripped(EMOJI_RE.important)) node.important = true;
  if (stripped(EMOJI_RE.urgent)) node.urgent = true;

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

  const crm = /➕\s*(\d{4}-\d{1,2}-\d{1,2})/.exec(rest);
  if (crm) {
    const p = crm[1].split("-");
    node.createdAt = `${p[0]}-${p[1].padStart(2, "0")}-${p[2].padStart(2, "0")}`;
    rest = rest.replace(crm[0], "");
  }

  const sm = /🛫\s*(\d{4}-\d{1,2}-\d{1,2})/.exec(rest);
  if (sm) {
    const p = sm[1].split("-");
    node.startDate = `${p[0]}-${p[1].padStart(2, "0")}-${p[2].padStart(2, "0")}`;
    rest = rest.replace(sm[0], "");
  }

  // Prefer the selected date emoji, falling back to the other; if both appear, the other is kept verbatim in the title so it isn't lost on write-back
  const dateRe = (e: string) => new RegExp(`${e}\\s*(\\d{4}-\\d{1,2}-\\d{1,2})`, "u");
  const otherEmoji = DAY_EMOJIS.find((e) => e !== dayEmoji)!;
  const dm = dateRe(dayEmoji).exec(rest) || dateRe(otherEmoji).exec(rest);
  if (dm) {
    const p = dm[1].split("-");
    node.due = `${p[0]}-${p[1].padStart(2, "0")}-${p[2].padStart(2, "0")}`;
    rest = rest.replace(dm[0], "");
  }

  const tm = /⏰\s*(\d{1,2}:\d{2})/.exec(rest);
  if (tm) {
    node.time = tm[1].padStart(5, "0");
    rest = rest.replace(tm[0], "");
  }

  const rmStd = /🔁\s*(every\s+(?:\d+\s+)?(?:day|weekday|week|month|year)s?)\b/i.exec(rest);
  if (rmStd) {
    node.repeat = rmStd[1].trim().toLowerCase();
    rest = rest.replace(rmStd[0], "");
  } else {
    const rmFallback = /🔁\s*([^📅⏳🛫⏰✅❌[]+)/u.exec(rest);
    if (rmFallback) {
      node.repeat = rmFallback[1].trim();
      rest = rest.replace(rmFallback[0], "");
    }
  }

  const cm = /✅\s*(\d{4}-\d{1,2}-\d{1,2})/.exec(rest);
  if (cm) {
    const p = cm[1].split("-");
    node.completedAt = `${p[0]}-${p[1].padStart(2, "0")}-${p[2].padStart(2, "0")}`;
    rest = rest.replace(cm[0], "");
  }

  const fm2 = /❌\s*(\d{4}-\d{1,2}-\d{1,2})/.exec(rest);
  if (fm2) {
    const p = fm2[1].split("-");
    node.completedAt = `${p[0]}-${p[1].padStart(2, "0")}-${p[2].padStart(2, "0")}`;
    rest = rest.replace(fm2[0], "");
  }

  // Parse native Obsidian #tags (triggered by a space or line start; doesn't affect [[note#section]])
  const tags: string[] = [];
  rest = extractTags(rest, tags);
  node.tags = tags;

  node.title = rest.replace(/\s+/g, " ").trim();
  return node;
}

export function serializeTask(t: TaskNode, indent = 0): string {
  const pad = "  ".repeat(indent);
  let s = `${pad}- [${t.status}] ${t.title}`;
  if (t.tags && t.tags.length) {
    for (const tag of t.tags) s += ` #${tag}`;
  }
  const date = (emoji: string, value: string) => ` ${emoji}${insertSpaceAfterDateEmoji ? " " : ""}${value}`;
  if (t.createdAt) s += date("➕", t.createdAt);
  if (t.startDate) s += date("🛫", t.startDate);
  if (t.due) s += date(dayEmoji, t.due);
  if (t.time) s += date("⏰", t.time);
  if (t.repeat) s += ` 🔁 ${t.repeat}`;
  if (t.important) s += emojiShorthands ? ` ${EMOJI_IMPORTANT}` : ` [${fieldNames.important}::${fieldNames.yes}]`;
  if (t.urgent) s += emojiShorthands ? ` ${EMOJI_URGENT}` : ` [${fieldNames.urgent}::${fieldNames.yes}]`;
  if (t.postponed > 0) s += ` [${fieldNames.postponed}::${t.postponed}]`;
  if (t.order !== null && t.order !== undefined) s += ` [${fieldNames.order}::${t.order}]`;
  if (t.completedAt) s += date(t.status === "-" ? "❌" : "✅", t.completedAt);
  const lines = [s];
  for (const n of t.note) lines.push(`${pad}  > ${n}`);
  for (const c of t.children) lines.push(serializeTask(c, indent + 1));
  return lines.join("\n");
}

export function parseMarkdown(text: string, idPrefix?: string, onTask?: (node: TaskNode, lineIdx: number) => void): TaskNode[] {
  const roots: TaskNode[] = [];
  const stack: { node: TaskNode; indent: number }[] = [];
  let last: { node: TaskNode; indent: number } | null = null;

  const lines = text.split(/\r?\n/);
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const rawLine = lines[lineIdx];
    if (!rawLine.trim()) {
      last = null;
      continue;
    }
    const leadingMatch = /^[\t ]*/.exec(rawLine);
    const indent = (leadingMatch ? leadingMatch[0] : "").replace(/\t/g, "  ").length;
    if (/^\s*>\s?/.test(rawLine)) {
      if (last) last.node.note.push(rawLine.replace(/^\s*>\s?/, ""));
      continue;
    }
    const node = parseTaskLine(rawLine);
    if (!node) {
      last = null;
      continue;
    }
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    if (stack.length) stack[stack.length - 1].node.children.push(node);
    else roots.push(node);
    stack.push({ node, indent });
    last = { node, indent };
    onTask?.(node, lineIdx);
  }

  if (idPrefix !== undefined) {
    let i = 0;
    const walk = (n: TaskNode) => {
      n.id = idPrefix + i++;
      n.children.forEach(walk);
    };
    roots.forEach(walk);
  }
  return roots;
}

export function serializeTasks(tasks: TaskNode[]): string {
  if (!tasks.length) return "";
  return tasks.map((t) => serializeTask(t)).join("\n") + "\n";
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
function listTitle(name: string): string {
  return name.slice(name.lastIndexOf("/") + 1);
}

interface ListFile {
  file: TFile;
  name: string;
}

export interface ShixuSettings {
  folder: string;
  memoFolder: string;
  defaultSection: string;
  hideDone: boolean;
  hideDoneByView: { tasks: boolean; plan: boolean; month: boolean };
  sortMode: SortMode;
  autoPostpone: boolean;
  listOrder: string[];
  listColors: Record<string, string>;
  listIcons: Record<string, string>;
  boardLayout: BoardLayout;
  listTreeView: boolean;
  tagTreeView: boolean;
  daySpan: 1 | 3 | 7;
  railWidth: number;
  fieldNames: FieldNames;
  emojiShorthands: boolean;
  setCreatedDate: boolean;
  insertSpaceAfterDateEmoji: boolean;
  quickAddLanguages: QuickAddLang[];
  dayEmoji: DayEmoji;
  collapsedRailGroups: Record<RailGroupKey, boolean>;
  pinnedLists: string[];
  pinnedTags: string[];
}

export type RailGroupKey = "favorites" | "lists" | "tags";

export const DEFAULT_LIST_ORDER = ["项目", "事业", "passion项目", "精进", "desert", "free", "投资计划", "家庭生活"];
/** Default folders, field names and quick-add parsing languages are localized to the current UI language; written to settings and saved on first launch, and not changed by later language switches */
export const DEFAULT_SETTINGS: ShixuSettings = {
  folder: tr("defaults.taskFolder"),
  memoFolder: tr("defaults.memoFolder"),
  fieldNames: {
    important: tr("defaults.fields.important"),
    urgent: tr("defaults.fields.urgent"),
    postponed: tr("defaults.fields.postponed"),
    order: tr("defaults.fields.order"),
    yes: tr("defaults.fields.yes"),
  },
  emojiShorthands: false,
  setCreatedDate: false,
  insertSpaceAfterDateEmoji: true,
  quickAddLanguages: [...QUICK_ADD_LANGS],
  dayEmoji: "📅",
  defaultSection: "day",
  hideDone: false,
  hideDoneByView: { tasks: true, plan: true, month: false },
  sortMode: "smart",
  autoPostpone: true,
  listOrder: DEFAULT_LIST_ORDER,
  listColors: {},
  listIcons: {},
  boardLayout: "list",
  listTreeView: false,
  tagTreeView: false,
  daySpan: 3,
  railWidth: 196,
  collapsedRailGroups: { favorites: false, lists: false, tags: false },
  pinnedLists: [],
  pinnedTags: [],
};

/** Whether a task covers the given date (supports single-day tasks and multi-day tasks from 🛫 start to 📅 end) */
export function taskCoversDate(t: TaskNode, dateStr: string): boolean {
  if (t.startDate && t.due && t.startDate <= t.due) {
    return dateStr >= t.startDate && dateStr <= t.due;
  }
  if (t.due) return t.due === dateStr;
  if (t.startDate) return t.startDate === dateStr;
  return false;
}

export function priorityOf(t: TaskNode): number {
  return (t.important ? 2 : 0) + (t.urgent ? 1 : 0);
}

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
    const da = ta.due || "9999-12-31", db = tb.due || "9999-12-31";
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

/** 16 curated list icons (Shiguangxu-style category icons) */
export const LIST_ICONS: { id: string; label: string }[] = [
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
];

const FAKE_REPEAT_NAMES = new Set(["每天", "工作日", "每个工作日", "每周", "每月", "每年", "自定义"]);

/** Chinese default folders hard-coded by older versions: existing users who never saved settings but already have these folders in their vault keep using them */
export const LEGACY_DEFAULT_FOLDERS = { folder: "时序/事项", memoFolder: "时序/备忘录" } as const;

type InitialSettings = Pick<ShixuSettings, "folder" | "memoFolder" | "fieldNames" | "quickAddLanguages">;

/**
 * Determine initial values for settings not yet saved (called on first launch; the result is saved right away):
 * - Folders: keep the legacy Chinese default folders if they exist in the vault, otherwise use the current language's default folders
 * - Field names: keep Chinese if legacy data exists (data.json or legacy folders), otherwise use the current language
 * - Quick-add parsing languages: Chinese and English both enabled by default
 * Returns the fields that need filling in (fields already fully saved are not returned).
 */
export async function resolveInitialSettings(
  saved: Partial<ShixuSettings>,
  exists: (path: string) => Promise<boolean>
): Promise<Partial<InitialSettings>> {
  const out: Partial<InitialSettings> = {};
  let legacyFolderFound = false;
  for (const key of ["folder", "memoFolder"] as const) {
    const legacy = await exists(LEGACY_DEFAULT_FOLDERS[key]);
    legacyFolderFound = legacyFolderFound || legacy;
    if (saved[key]) continue;
    out[key] = legacy ? LEGACY_DEFAULT_FOLDERS[key] : DEFAULT_SETTINGS[key];
  }
  const existingInstall = Object.keys(saved).length > 0 || legacyFolderFound;
  const savedNames: Partial<FieldNames> = saved.fieldNames || {};
  const complete = ([...NAMED_FIELDS, "yes"] as const).every((k) => savedNames[k] && isValidFieldName(savedNames[k]));
  if (!complete) {
    // Field names already saved (e.g. by versions before the order field was added): pick the built-in Chinese or English name for missing fields based on the saved "yes" form
    const savedBuiltin = BUILTIN_FIELD_NAMES.find((f) => savedNames.yes === f.yes);
    const base = savedBuiltin
      ? savedBuiltin
      : Object.keys(savedNames).length || !existingInstall
        ? DEFAULT_SETTINGS.fieldNames
        : LEGACY_FIELD_NAMES;
    const merged = { ...base };
    for (const k of Object.keys(base) as (keyof FieldNames)[]) {
      const v = savedNames[k];
      if (v && isValidFieldName(v)) merged[k] = v;
    }
    // If a filled-in name duplicates a saved name, fall back to the other built-in set
    for (const k of NAMED_FIELDS) {
      if (savedNames[k]) continue;
      const taken = NAMED_FIELDS.filter((o) => o !== k).map((o) => merged[o].toLowerCase());
      if (taken.includes(merged[k].toLowerCase())) {
        const alt = BUILTIN_FIELD_NAMES.map((f) => f[k]).find((n) => !taken.includes(n.toLowerCase()));
        if (alt) merged[k] = alt;
      }
    }
    out.fieldNames = merged;
  }
  // Quick-add parsing languages: keep if saved (including an empty list with all disabled), only filtering out unsupported values
  if (Array.isArray(saved.quickAddLanguages)) {
    const valid = QUICK_ADD_LANGS.filter((l) => saved.quickAddLanguages!.includes(l));
    if (valid.length !== saved.quickAddLanguages.length) out.quickAddLanguages = valid;
  } else {
    out.quickAddLanguages = [...DEFAULT_SETTINGS.quickAddLanguages];
  }
  return out;
}

export class TaskStore extends Events {
  lists: ListInfo[] = [];
  saveSettings: () => Promise<void> = async () => {};
  private undoStack: UndoEntry[] = [];
  private selfWriteTimestamps = new Map<string, number>();

  constructor(public app: App, public getSettings: () => ShixuSettings) {
    super();
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get lastUndoLabel(): string {
    return this.undoStack.length ? this.undoStack[this.undoStack.length - 1].label : "";
  }

  allTags(): { tag: string; count: number }[] {
    const openMap = new Map<string, number>();
    const allSet = new Set<string>();
    for (const l of this.lists) {
      walkTasks(l.tasks, (t) => {
        for (const tag of t.tags || []) {
          allSet.add(tag);
          if (t.status === " ") openMap.set(tag, (openMap.get(tag) || 0) + 1);
        }
      });
    }
    return [...allSet]
      .map((tag) => ({ tag, count: openMap.get(tag) || 0 }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "zh"));
  }

  isSelfWrite(path: string): boolean {
    const ts = this.selfWriteTimestamps.get(normalizePath(path));
    if (!ts) return false;
    if (Date.now() - ts < 1200) return true;
    this.selfWriteTimestamps.delete(normalizePath(path));
    return false;
  }

  private markSelfWrite(path: string) {
    this.selfWriteTimestamps.set(normalizePath(path), Date.now());
  }

  private formatListFile(list: ListInfo): string {
    const pre = list.preamble ? list.preamble.trimEnd() + "\n\n" : "";
    return `${list.frontmatter}# ${listTitle(list.name)}\n\n${pre}` + serializeTasks(list.tasks);
  }

  private pushUndo(label: string, lists: ListInfo[]) {
    const unique = [...new Set(lists)];
    const snapshots = unique.map((l) => ({
      path: l.path,
      name: l.name,
      content: this.formatListFile(l),
    }));
    this.undoStack.push({ label, snapshots });
    if (this.undoStack.length > 30) this.undoStack.shift();
  }

  async undo(): Promise<string | null> {
    const entry = this.undoStack.pop();
    if (!entry) return null;
    for (const snap of entry.snapshots) {
      this.markSelfWrite(snap.path);
      const file = this.app.vault.getAbstractFileByPath(snap.path);
      if (file instanceof TFile) await this.app.vault.modify(file, snap.content);
      else await this.createFile(snap.path, snap.content);
    }
    await this.load(false);
    this.trigger("update");
    return entry.label;
  }

  colorOf(name: string): string {
    const s = this.getSettings();
    if (!s.listColors) s.listColors = {};
    if (!s.listColors[name]) {
      const used = new Set(Object.values(s.listColors));
      s.listColors[name] = PALETTE.find((c) => !used.has(c)) || PALETTE[Object.keys(s.listColors).length % PALETTE.length];
      void this.saveSettings();
    }
    return s.listColors[name];
  }

  iconOf(name: string): string {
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

  async setListAppearance(name: string, color: string, icon: string) {
    const s = this.getSettings();
    if (!s.listColors) s.listColors = {};
    if (!s.listIcons) s.listIcons = {};
    s.listColors[name] = color;
    s.listIcons[name] = icon;
    await this.saveSettings();
    this.trigger("update");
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
  async setListPinned(name: string, pinned: boolean) {
    const s = this.getSettings();
    if (pinned) this.expandEmptyFavorites();
    const rest = (s.pinnedLists || []).filter((n) => n !== name);
    s.pinnedLists = pinned ? [...rest, name] : rest;
    await this.saveSettings();
    this.trigger("update");
  }

  /** Pin / unpin a tag to the sidebar's "My favorites" */
  async setTagPinned(tag: string, pinned: boolean) {
    const s = this.getSettings();
    if (pinned) this.expandEmptyFavorites();
    const rest = (s.pinnedTags || []).filter((t) => t !== tag);
    s.pinnedTags = pinned ? [...rest, tag] : rest;
    await this.saveSettings();
    this.trigger("update");
  }

  async setListColor(name: string, color: string) {
    const s = this.getSettings();
    if (!s.listColors) s.listColors = {};
    s.listColors[name] = color;
    await this.saveSettings();
    this.trigger("update");
  }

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
  private listFiles(): ListFile[] {
    const folder = this.folder;
    const memo = this.memoFolder;
    const skipMemo = memo !== folder && isInFolder(memo, folder);
    const files = this.app.vault.getMarkdownFiles().filter((f) => {
      return isInFolder(f.path, folder) && !(skipMemo && isInFolder(f.path, memo));
    });
    const prefix = isRootFolder(folder) ? "" : folder + "/";
    return files.map((file) => ({ file, name: file.path.slice(prefix.length).replace(/\.md$/i, "") }));
  }

  /**
   * Normalize a user-entered list name into a valid list name and its file path.
   * With recursion enabled, "/" can specify subfolders (e.g. "Work/Projects"); otherwise "/" is replaced with "_" like other illegal characters.
   */
  private listTarget(input: string): { name: string; path: string } | null {
    const clean = (seg: string) => seg.trim().replace(/[\\/:*?"<>|]/g, "_");
    const segments = input.split("/").map(clean).filter((seg) => seg && seg !== "." && seg !== "..")
    if (!segments.length) return null;
    const name = segments.join("/");
    return { name, path: normalizePath(`${this.folder}/${name}.md`) };
  }

  /** Memo files: Markdown files under the memo folder (at any depth), skipping list folders nested inside */
  memoFiles(): TFile[] {
    const memo = this.memoFolder;
    const tasks = this.folder;
    const skipTasks = tasks !== memo && isInFolder(tasks, memo);
    return this.app.vault.getMarkdownFiles().filter((f) => isInFolder(f.path, memo) && !(skipTasks && isInFolder(f.path, tasks)));
  }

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
    await this.load(false);
    this.trigger("update");
  }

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
    await this.load(false);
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

  /** Create the file's folder (e.g. the list folder) if missing, so folders only appear once content is actually written */
  private async ensureParentFolder(path: string) {
    const slash = path.lastIndexOf("/");
    const dir = slash < 0 ? "" : path.slice(0, slash);
    if (dir && !this.app.vault.getAbstractFileByPath(dir)) {
      await this.app.vault.createFolder(dir).catch(() => {});
    }
  }

  private async createFile(path: string, content: string): Promise<TFile> {
    await this.ensureParentFolder(path);
    return this.app.vault.create(path, content);
  }

  async load(runAutoPostpone = true) {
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
      const tasks = parseMarkdown(taskText);
      walkTasks(tasks, (t) => {
        const sig = `${name}|${t.title}|${t.due || ""}|${t.status}`;
        const prev = oldIdBySig.get(sig);
        if (prev) {
          t.id = prev;
          oldIdBySig.delete(sig);
        }
      });
      lists.push({ name, path: f.path, frontmatter, preamble, tasks });
    }
    if (lists.length === 0) {
      // No lists yet: offer an "Inbox" not yet written to disk; the file (and list folder) is created when the first task is added
      const inboxName = tr("common.inbox");
      lists.push({ name: inboxName, path: normalizePath(`${this.folder}/${inboxName}.md`), frontmatter: "", preamble: "", tasks: [] });
    }
    this.lists = lists;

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

    if (runAutoPostpone && this.getSettings().autoPostpone !== false) {
      await this.applyAutoPostpone();
    }
  }

  async applyAutoPostpone(): Promise<number> {
    const now = today();
    let totalCount = 0;
    for (const l of this.lists) {
      let changed = false;
      walkTasks(l.tasks, (t) => {
        if (t.status === " " && t.due && t.due < now) {
          const days = overdueDays(t.due, now);
          t.postponed = (t.postponed || 0) + days;
          t.due = now;
          changed = true;
          totalCount++;
        }
      });
      if (changed) await this.persist(l, false);
    }
    if (totalCount > 0) this.trigger("update");
    return totalCount;
  }

  async postponeAllOverdue(): Promise<number> {
    const now = today();
    const affected: ListInfo[] = [];
    for (const l of this.lists) {
      let has = false;
      walkTasks(l.tasks, (t) => {
        if (t.status === " " && t.due && t.due < now) has = true;
      });
      if (has) affected.push(l);
    }
    if (!affected.length) return 0;
    this.pushUndo(tr("undo.postponeOverdue"), affected);
    let count = 0;
    for (const l of affected) {
      walkTasks(l.tasks, (t) => {
        if (t.status === " " && t.due && t.due < now) {
          const days = overdueDays(t.due, now);
          t.postponed = (t.postponed || 0) + days;
          t.due = now;
          count++;
        }
      });
      await this.persist(l, false);
    }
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
  async locateTask(id: string): Promise<{ path: string; line: number | null } | null> {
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
  async applyFieldFormat(next: { names?: FieldNames; emoji?: boolean }) {
    if (next.names) setFieldNames(next.names);
    if (next.emoji !== undefined) setEmojiShorthands(next.emoji);
    await this.load(false);
    this.trigger("update");
  }

  /** Re-parse lists after switching the date emoji (files are written with the new emoji on their next save) */
  async applyDayEmoji(next: DayEmoji) {
    setDayEmoji(next);
    await this.load(false);
    this.trigger("update");
  }

  private async persist(list: ListInfo, emit = true) {
    const text = this.formatListFile(list);
    this.markSelfWrite(list.path);
    const file = this.app.vault.getAbstractFileByPath(list.path);
    if (file instanceof TFile) await this.app.vault.modify(file, text);
    else await this.createFile(list.path, text);
    if (emit) this.trigger("update");
  }

  async addList(name: string): Promise<boolean> {
    const target = this.listTarget(name);
    if (!target) return false;
    const { name: safe, path } = target;
    if (this.app.vault.getAbstractFileByPath(path)) return false;
    this.markSelfWrite(path);
    await this.createFile(path, `# ${listTitle(safe)}\n\n`);
    this.colorOf(safe);
    const s = this.getSettings();
    s.listOrder = [...(s.listOrder || []).filter((n) => n !== safe), safe];
    await this.saveSettings();
    await this.load(false);
    this.trigger("update");
    return true;
  }

  async deleteList(name: string): Promise<boolean> {
    const list = this.list(name);
    if (!list) return false;
    const file = this.app.vault.getAbstractFileByPath(list.path);
    if (file) {
      this.markSelfWrite(list.path);
      await this.app.fileManager.trashFile(file);
    }
    const s = this.getSettings();
    s.listOrder = (s.listOrder || []).filter((n) => n !== name);
    s.pinnedLists = (s.pinnedLists || []).filter((n) => n !== name);
    if (s.listColors?.[name]) delete s.listColors[name];
    if (s.listIcons?.[name]) delete s.listIcons[name];
    await this.saveSettings();
    await this.load(false);
    this.trigger("update");
    return true;
  }

  async renameList(oldName: string, newName: string): Promise<boolean> {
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
    await this.load(false);
    this.trigger("update");
    return true;
  }

  async addTask(listName: string, input: string, parentId?: string, defaults?: AddTaskDefaults): Promise<string | null> {
    const list = this.list(listName);
    if (!list || !input.trim()) return null;
    const p = parseSmartInput(input);
    const mergedTags = [...new Set([...(defaults?.tags || []), ...p.tags])];
    const dueVal = p.due ?? defaults?.due ?? null;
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
      time: p.time ?? defaults?.time ?? null,
      repeat: p.repeat ?? defaults?.repeat ?? null,
      important: p.important || !!defaults?.important,
      urgent: p.urgent || !!defaults?.urgent,
      completedAt: stVal !== " " ? (defaults?.completedAt || finalDue || today()) : null,
      tags: mergedTags,
      note: defaults?.note ? [...defaults.note] : [],
    };
    this.pushUndo(tr("undo.add", { title: node.title }), [list]);
    if (parentId) {
      const parent = findTask(list.tasks, parentId);
      if (parent) parent.children.push(node);
      else list.tasks.push(node);
    } else {
      list.tasks.push(node);
    }
    await this.persist(list);
    return node.id;
  }

  async update(id: string, patch: Partial<TaskNode>, emit = true) {
    const hit = this.find(id);
    if (!hit) return;
    const t = hit.task;
    this.pushUndo(tr("undo.edit", { title: t.title }), [hit.list]);
    if (patch.due !== undefined && patch.due !== t.due) {
      const now = today();
      if (!patch.due) {
        t.postponed = 0;
      } else if (t.due && patch.due > t.due) {
        t.postponed = (t.postponed || 0) + Math.max(0, diffDays(t.due, patch.due));
      } else if (patch.due <= now) {
        t.postponed = 0;
      }
    }
    if (patch.title !== undefined && !patch.title.trim()) {
      delete patch.title;
    }
    Object.assign(t, patch);
    await this.persist(hit.list, emit);
  }

  async toggle(id: string, fail = false) {
    const hit = this.find(id);
    if (!hit) return;
    const t = hit.task;
    const actionName =
      t.status !== " "
        ? tr("undo.reopen", { title: t.title })
        : fail
          ? tr("undo.markFailed", { title: t.title })
          : tr("undo.complete", { title: t.title });
    this.pushUndo(actionName, [hit.list]);
    if (t.status !== " ") {
      t.status = " ";
      t.completedAt = null;
    } else {
      t.status = fail ? "-" : "x";
      t.completedAt = today();
      if (!fail && t.repeat) {
        this.spawnNextRepeatIfNeeded(hit.list, t);
      }
    }
    await this.persist(hit.list);
  }

  async remove(id: string) {
    const hit = this.find(id);
    if (!hit) return;
    this.pushUndo(tr("undo.delete", { title: hit.task.title }), [hit.list]);
    removeTask(hit.list.tasks, id);
    await this.persist(hit.list);
  }

  async postpone(id: string, dateStr: string) {
    const hit = this.find(id);
    if (!hit) return;
    const t = hit.task;
    this.pushUndo(tr("undo.reschedule", { title: t.title }), [hit.list]);
    const now = today();
    if (t.due && dateStr > t.due) {
      t.postponed = (t.postponed || 0) + Math.max(0, diffDays(t.due, dateStr));
    } else if (!t.due || dateStr <= now || (t.due && dateStr <= t.due)) {
      t.postponed = 0;
    }
    t.due = dateStr;
    await this.persist(hit.list);
  }

  /**
   * Move a task to the target list.
   * - beforeTaskId: insert before that task;
   * - toEnd: move to the end even within the same list (used for dragging to the end of a list).
   */
  async moveTask(id: string, targetName: string, beforeTaskId?: string | null, toEnd = false): Promise<string | null> {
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

    this.pushUndo(
      target === hit.list
        ? tr("undo.reorder", { title: hit.task.title })
        : tr("undo.move", { title: hit.task.title, targetName }),
      [hit.list, target]
    );
    const detached = detachTask(hit.list.tasks, id);
    if (!detached) return null;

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

  /**
   * Day view manual sort: move `id` before `beforeId` (to the end if `beforeId` is empty),
   * then number the tasks in `dayIds` 1..n in the new order, writing the `[order::n]` field.
   * Only lists containing tasks whose index changed are rewritten; the whole operation can be undone in one step.
   */
  async reorderDay(dayIds: string[], id: string, beforeId: string | null): Promise<boolean> {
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
    this.pushUndo(tr("undo.reorder", { title: moved ? moved.task.title : "" }), affected);
    for (const c of changes) c.task.order = c.order;
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return true;
  }

  /** Remove the `[order::n]` field from these tasks (resetting the day view's manual sort); undoable in one step */
  async clearOrder(ids: string[]): Promise<number> {
    const hits = ids
      .map((id) => this.find(id))
      .filter((x): x is { list: ListInfo; task: TaskNode } => !!x && x.task.order !== null && x.task.order !== undefined);
    if (!hits.length) return 0;
    const affected = [...new Set(hits.map((h) => h.list))];
    this.pushUndo(tr("undo.resetOrder", { count: hits.length }), affected);
    for (const h of hits) h.task.order = null;
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  /** Returns today when "Set created date" is enabled, otherwise null */
  private createdDate(): string | null {
    return this.getSettings().setCreatedDate ? today() : null;
  }

  /** Generate the next instance of a completed repeating task (with a built-in duplicate check, so reopening and completing again doesn't create duplicates) */
  private spawnNextRepeatIfNeeded(list: ListInfo, t: TaskNode) {
    if (!t.repeat) return;
    const baseDate = t.due || today();
    const next = nextOccurrence(t.repeat, baseDate);
    if (!next) return;
    const siblings = findSiblingsOf(list.tasks, t) || list.tasks;
    const alreadyExists = siblings.some(
      (x) => x !== t && x.status === " " && x.title === t.title && x.due === next && x.repeat === t.repeat
    );
    if (alreadyExists) return;
    const createdAt = this.createdDate();
    const cloneSub = (c: TaskNode): TaskNode => ({
      ...blankNode(),
      createdAt,
      title: c.title,
      tags: [...(c.tags || [])],
      note: [...c.note],
      children: c.children.map(cloneSub),
    });
    const copy: TaskNode = {
      ...blankNode(),
      createdAt,
      title: t.title,
      due: next,
      time: t.time,
      repeat: t.repeat,
      important: t.important,
      urgent: t.urgent,
      order: t.order,
      tags: [...(t.tags || [])],
      note: [...t.note],
      children: t.children.map(cloneSub),
    };
    const idx = siblings.indexOf(t);
    if (idx >= 0) siblings.splice(idx + 1, 0, copy);
    else siblings.push(copy);
  }

  // ---------- Batch operations (all undoable in one step) ----------

  async batchComplete(ids: string[]) {
    const hits = ids.map((id) => this.find(id)).filter((x): x is { list: ListInfo; task: TaskNode } => !!x && x.task.status === " ");
    if (!hits.length) return 0;
    const affected = [...new Set(hits.map((h) => h.list))];
    this.pushUndo(tr("undo.completeTasks", { count: hits.length }), affected);
    const now = today();
    for (const h of hits) {
      h.task.status = "x";
      h.task.completedAt = now;
      if (h.task.repeat) this.spawnNextRepeatIfNeeded(h.list, h.task);
    }
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  async batchPostpone(ids: string[], dateStr: string) {
    const hits = ids.map((id) => this.find(id)).filter((x): x is { list: ListInfo; task: TaskNode } => !!x);
    if (!hits.length) return 0;
    const affected = [...new Set(hits.map((h) => h.list))];
    this.pushUndo(tr("undo.rescheduleTasks", { count: hits.length }), affected);
    const now = today();
    for (const h of hits) {
      const t = h.task;
      if (t.due && dateStr > t.due) t.postponed = (t.postponed || 0) + Math.max(0, diffDays(t.due, dateStr));
      else if (!t.due || dateStr <= now || (t.due && dateStr <= t.due)) t.postponed = 0;
      t.due = dateStr;
    }
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  async batchMove(ids: string[], targetName: string) {
    const target = this.list(targetName);
    if (!target) return 0;
    const hits = ids.map((id) => this.find(id)).filter((x): x is { list: ListInfo; task: TaskNode } => !!x && x.list !== target);
    if (!hits.length) return 0;
    const affected = [...new Set([...hits.map((h) => h.list), target])];
    this.pushUndo(tr("undo.moveTasks", { count: hits.length, targetName }), affected);
    for (const h of hits) {
      const d = detachTask(h.list.tasks, h.task.id);
      if (d) target.tasks.push(d);
    }
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }

  async batchDelete(ids: string[]) {
    const hits = ids.map((id) => this.find(id)).filter((x): x is { list: ListInfo; task: TaskNode } => !!x);
    if (!hits.length) return 0;
    const affected = [...new Set(hits.map((h) => h.list))];
    this.pushUndo(tr("undo.deleteTasks", { count: hits.length }), affected);
    for (const h of hits) removeTask(h.list.tasks, h.task.id);
    for (const l of affected) await this.persist(l, false);
    this.trigger("update");
    return hits.length;
  }
}
