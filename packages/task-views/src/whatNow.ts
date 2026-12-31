// "What now?": the tasks that can be suggested now, the order of the suggestions, the reasons that explain the first
// one, the length of a task for the time hint, and the skips of "Not now" and "Later today". Plain functions over
// the task lists and a few options, so the screen, the tests and later callers agree on what is suggested.
import { addDays, diffDays, fmtDate, parseDate } from "@quiet-tasks/utilities/dates";
import { humanRepeat } from "./dateLabels";
import { tr } from "@quiet-tasks/i18n";
import { taskTime } from "@quiet-tasks/utilities/duration";
import { isValidTag } from "@quiet-tasks/task-parser/text/tags";
import { isDayOffTask, isUnscheduled, planDate, taskCoversDate } from "@quiet-tasks/task-parser/taskDates";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import { priorityOf } from "./order";
import { isOpenStatus } from "@quiet-tasks/task-parser/statuses";

/** Where "Manual order" puts the day's manual order among the rules: before all of them, or only to break ties */
export type ManualOrderChoice = "tie" | "first";

export const MANUAL_ORDER_CHOICES: readonly ManualOrderChoice[] = ["tie", "first"];

/** A tag that stands for a length (`#5min` for 5 minutes), for tasks without an estimate */
export interface DurationTag {
  /** Without `#`, as entered */
  tag: string;
  minutes: number;
}

/** The duration tags of a new installation */
export const DEFAULT_DURATION_TAGS: readonly DurationTag[] = [
  { tag: "5min", minutes: 5 },
  { tag: "15min", minutes: 15 },
  { tag: "30min", minutes: 30 },
  { tag: "1h", minutes: 60 },
];

/** The range of a duration tag's minutes */
export const DURATION_TAG_MINUTES = { min: 1, max: 480 } as const;

/** The time hint chips, in minutes: "15 min", "1 hour", "An afternoon" */
export const TIME_HINTS = [15, 60, 240] as const;
export type TimeHint = (typeof TIME_HINTS)[number];

/** How long "Later today" keeps a task out of the suggestions */
export const LATER_TODAY_MS = 2 * 60 * 60 * 1000;

/** A time this many minutes ahead already counts as due (rule 4) */
export const DUE_TIME_AHEAD = 30;

/** The shortest length a task with an estimate has, however much of it is spent */
export const MIN_REMAINING = 5;

/** A task skipped with "Not now" (`until` null: for the rest of the day) or "Later today" (`until`: when it ends, in ms) */
export interface WhatNowSkip {
  list: string;
  title: string;
  due: string | null;
  createdAt: string | null;
  blockId?: string;
  until: number | null;
}

/** The skips saved in the settings: the day they were made on, and the skips */
export interface WhatNowSkips {
  day: string;
  skips: WhatNowSkip[];
}

/** A task as the screen deals with it: its list, the task, and its place in the order of the lists and files */
export interface WhatNowRow {
  list: ListInfo;
  task: TaskNode;
  /** Position among all top-level tasks, list by list in the sidebar's order (rule 11) */
  index: number;
}

/** What the candidates and the order depend on besides the lists */
export interface WhatNowOptions {
  /** Today (YYYY-MM-DD) */
  today: string;
  /** Minutes since midnight */
  minutes: number;
  /** The top-level task of the running or paused focus session */
  focusTaskId: string | null;
  manualOrder: ManualOrderChoice;
  /** The chosen time hint in minutes, or null */
  hint: number | null;
  /** Valid duration tags (see `validDurationTags`) */
  durationTags: readonly DurationTag[];
  dayOffTag: string;
  /** Whether a top-level task passes the chosen context */
  inContext(t: TaskNode): boolean;
  /** Whether an open task is neither blocked nor waiting */
  actionable(t: TaskNode): boolean;
  /** Whether a task is skipped now */
  skipped(list: ListInfo, t: TaskNode): boolean;
}

/** The filters of the candidates that an empty state can name as the reason (see `emptyReason`) */
export type CandidateFilter = "hint" | "context" | "skip" | "actionable";

/** Every top-level task of every list, with its position (rule 11) */
export function allRows(lists: readonly ListInfo[]): WhatNowRow[] {
  const rows: WhatNowRow[] = [];
  let index = 0;
  for (const list of lists) for (const task of list.tasks) rows.push({ list, task, index: index++ });
  return rows;
}

/**
 * Whether an open top-level task is on today: dated today, overdue, a multi-day task that spans today, a deadline-only
 * task due today or earlier, or any task whose deadline is today or earlier
 */
function onToday(t: TaskNode, d: string): boolean {
  if (taskCoversDate(t, d)) return true;
  if ((planDate(t) ?? d) < d) return true;
  return !!t.deadline && t.deadline <= d;
}

/**
 * The candidates for a suggestion: today's open top-level tasks (see `onToday`) that are not shelved, not day-off
 * tasks, actionable, in the chosen context, not skipped and within the time hint. `ignore` leaves filters out, for the
 * empty states. The search and the board's filters play no part.
 */
// @tg: implements:: [[openspec:what-now#Candidate tasks]]
export function candidates(lists: readonly ListInfo[], o: WhatNowOptions, ignore: ReadonlySet<CandidateFilter> = new Set()): WhatNowRow[] {
  return allRows(lists).filter(({ list, task: t }) => {
    if (!isOpenStatus(t.status) || t.shelved || isDayOffTask(t, o.dayOffTag) || !onToday(t, o.today)) return false;
    return passes(list, t, o, ignore);
  });
}

/** The filters every suggestion passes, today's or an unscheduled one */
function passes(list: ListInfo, t: TaskNode, o: WhatNowOptions, ignore: ReadonlySet<CandidateFilter>): boolean {
  if (!ignore.has("actionable") && !o.actionable(t)) return false;
  if (!ignore.has("context") && !o.inContext(t)) return false;
  if (!ignore.has("skip") && o.skipped(list, t)) return false;
  if (!ignore.has("hint") && o.hint !== null) {
    const len = taskLength(t, o.durationTags);
    if (len !== null && len > o.hint) return false;
  }
  return true;
}

/**
 * The length a task still needs, for the time hint and "Fit my day": its estimate as on its row less the time spent, at
 * least `MIN_REMAINING`; without an estimate the minutes of its shortest duration tag; otherwise null (unknown)
 */
// @tg: implements:: [[openspec:what-now#Time hint]]
// @tg: implements:: [[openspec:planning-boards#Timetable placement rule]]
export function taskLength(t: TaskNode, durationTags: readonly DurationTag[]): number | null {
  const time = taskTime(t);
  return time.estimate > 0 ? Math.max(MIN_REMAINING, time.estimate - time.spent) : plannedLength(t, durationTags);
}

/** The whole planned length of a task, whatever was spent: its estimate, else its shortest duration tag, else null */
// @tg: implements:: [[openspec:planning-boards#Timetable placement rule]]
export function plannedLength(t: TaskNode, durationTags: readonly DurationTag[]): number | null {
  const { estimate } = taskTime(t);
  if (estimate > 0) return estimate;
  const tags = new Set((t.tags || []).map((x) => x.toLowerCase()));
  let best: number | null = null;
  for (const d of durationTags) if (tags.has(d.tag.toLowerCase()) && (best === null || d.minutes < best)) best = d.minutes;
  return best;
}

/** Minutes since midnight of `HH:MM`, or null */
function clockMinutes(time: string | null): number | null {
  const m = time ? /^(\d{1,2}):(\d{2})$/.exec(time) : null;
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Whether a task's time is at most `DUE_TIME_AHEAD` minutes ahead or has passed (rule 4) */
function timeDue(t: TaskNode, minutes: number): boolean {
  const m = clockMinutes(t.time);
  return m !== null && m - minutes <= DUE_TIME_AHEAD;
}

/** The day after `d` */
function nextDay(d: string): string {
  const p = parseDate(d);
  return p ? fmtDate(addDays(p, 1)) : d;
}

/** Whether a task's deadline is tomorrow or earlier (rule 5) */
function nearDeadline(t: TaskNode, d: string): boolean {
  return !!t.deadline && t.deadline <= nextDay(d);
}

/** A multi-day task's place on `d`: 0 on its last day, 2 with days left, 1 for any other task (rule 8) */
function multiDayRank(t: TaskNode, d: string): number {
  if (!t.startDate || !t.due || t.startDate >= t.due) return 1;
  return t.due === d ? 0 : t.due > d ? 2 : 1;
}

/** Rule numbers, as in the spec's list */
type Rule = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

/** The order number of a task for rules 2 and 9: without one, after all that have one */
const orderKey = (t: TaskNode) => (t.order === null || t.order === undefined ? Infinity : t.order);

/** Compare by one rule: negative when `a` comes first */
function byRule(rule: Rule, a: WhatNowRow, b: WhatNowRow, o: WhatNowOptions): number {
  const ta = a.task, tb = b.task;
  switch (rule) {
    case 1:
      return Number(tb.id === o.focusTaskId) - Number(ta.id === o.focusTaskId);
    case 2:
    case 9: {
      if ((rule === 2) !== (o.manualOrder === "first")) return 0;
      const oa = orderKey(ta), ob = orderKey(tb);
      return oa === ob ? 0 : oa < ob ? -1 : 1;
    }
    case 3: {
      if (o.hint === null) return 0;
      return Number(taskLength(ta, o.durationTags) === null) - Number(taskLength(tb, o.durationTags) === null);
    }
    case 4: {
      const da = timeDue(ta, o.minutes), db = timeDue(tb, o.minutes);
      if (da !== db) return da ? -1 : 1;
      return da ? clockMinutes(ta.time)! - clockMinutes(tb.time)! : 0;
    }
    case 5: {
      const na = nearDeadline(ta, o.today), nb = nearDeadline(tb, o.today);
      if (na !== nb) return na ? -1 : 1;
      return na ? ta.deadline!.localeCompare(tb.deadline!) : 0;
    }
    case 6:
      return priorityOf(tb) - priorityOf(ta);
    case 7:
      return (tb.postponed || 0) - (ta.postponed || 0);
    case 8:
      return multiDayRank(ta, o.today) - multiDayRank(tb, o.today);
    case 10: {
      const ma = clockMinutes(ta.time) ?? Infinity, mb = clockMinutes(tb.time) ?? Infinity;
      return ma === mb ? 0 : ma < mb ? -1 : 1;
    }
    case 11:
      return a.index - b.index;
  }
}

const RULES: readonly Rule[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

/** The first rule that tells `a` and `b` apart, and how; null for the same task */
function decide(a: WhatNowRow, b: WhatNowRow, o: WhatNowOptions): { rule: Rule; cmp: number } | null {
  for (const rule of RULES) {
    const cmp = byRule(rule, a, b, o);
    if (cmp) return { rule, cmp };
  }
  return null;
}

/**
 * The candidates in the order of suggestions: each rule decides only between tasks the rules before it leave equal.
 * No weights or scores; the sort mode of the boards plays no part.
 */
// @tg: implements:: [[openspec:what-now#Suggested task]]
// @tg: implements:: [[decisions#Suggestions ordered by rules, not scores]]
export function orderSuggestions(rows: readonly WhatNowRow[], o: WhatNowOptions): WhatNowRow[] {
  return [...rows].sort((a, b) => decide(a, b, o)?.cmp ?? 0);
}

/** A reason of the why line, by its kind; `text` is what the screen shows */
export interface Reason {
  kind: "unscheduled" | "focus" | "order" | "time" | "deadline" | "priority" | "overdue" | "postponed" | "multiday" | "fits" | "repeats" | "planned";
  text: string;
}

/** The label of a time hint ("15 min", "1 hour", "An afternoon") */
export function hintLabel(minutes: number): string {
  if (minutes === 15) return tr("whatNow.hint15");
  if (minutes === 60) return tr("whatNow.hint60");
  if (minutes === 240) return tr("whatNow.hint240");
  return tr("whatNow.hintMinutes", { count: minutes });
}

/** The range of a multi-day task as in its badge ("12/20~12/22") */
function rangeText(t: TaskNode): string {
  const s = parseDate(t.startDate), e = parseDate(t.due);
  return s && e ? `${s.getMonth() + 1}/${s.getDate()}~${e.getMonth() + 1}/${e.getDate()}` : `${t.startDate}~${t.due}`;
}

/** At most this many reasons are shown */
export const MAX_REASONS = 3;

/**
 * Why `row` is suggested, in order of precedence and at most `MAX_REASONS`: the focus session, the manual order (when
 * it decided against the next candidate and the task has the lowest order number), the time, the deadline, the
 * priority, overdue days, postponed days, the multi-day range, the fit to the hint and the repeat rule. A task with
 * none reads "Planned for today". `unscheduled`: a suggestion from "Unscheduled", whose line starts with that.
 */
// @tg: implements:: [[openspec:what-now#Why line]]
export function reasons(row: WhatNowRow, ordered: readonly WhatNowRow[], o: WhatNowOptions, unscheduled = false): Reason[] {
  const t = row.task;
  const out: Reason[] = [];
  const add = (kind: Reason["kind"], text: string) => out.push({ kind, text });
  if (unscheduled) add("unscheduled", tr("whatNow.whyUnscheduled"));
  if (t.id === o.focusTaskId) add("focus", tr("whatNow.whyFocus"));
  if (t.order !== null && t.order !== undefined) {
    const lowest = Math.min(...ordered.map((r) => orderKey(r.task)));
    const next = ordered.find((r) => r !== row);
    const rule = next ? decide(row, next, o)?.rule : o.manualOrder === "first" ? 2 : 9;
    if (t.order === lowest && (rule === 2 || rule === 9)) add("order", tr("whatNow.whyOrder"));
  }
  if (!unscheduled && timeDue(t, o.minutes)) {
    const passed = clockMinutes(t.time)! <= o.minutes;
    add("time", tr(passed ? "whatNow.whyPlannedAt" : "whatNow.whyStartsAt", { time: t.time }));
  }
  if (t.deadline && nearDeadline(t, o.today)) {
    const left = diffDays(o.today, t.deadline);
    add("deadline", left === 0 ? tr("whatNow.whyDueToday") : left === 1 ? tr("whatNow.whyDueTomorrow") : tr("whatNow.whyPastDeadline", { count: -left }));
  }
  if (t.important || t.urgent) {
    add("priority", t.important && t.urgent ? tr("whatNow.whyImportantUrgent") : t.important ? tr("whatNow.whyImportant") : tr("whatNow.whyUrgent"));
  }
  const plan = planDate(t);
  if (plan && plan < o.today && !(t.startDate && t.due && t.startDate <= t.due && t.due >= o.today)) {
    add("overdue", tr("whatNow.whyOverdue", { count: diffDays(plan, o.today) }));
  }
  if (t.postponed > 0) add("postponed", tr("whatNow.whyPostponed", { count: t.postponed }));
  if (t.startDate && t.due && t.startDate < t.due && taskCoversDate(t, o.today)) {
    if (t.due === o.today) add("multiday", tr("whatNow.whyLastDay", { range: rangeText(t) }));
    else add("multiday", tr("whatNow.whyDayOf", { day: diffDays(t.startDate, o.today) + 1, days: diffDays(t.startDate, t.due) + 1 }));
  }
  if (o.hint !== null && taskLength(t, o.durationTags) !== null) add("fits", tr("whatNow.whyFits", { hint: hintLabel(o.hint) }));
  if (t.repeat) add("repeats", tr("whatNow.whyRepeats", { rule: humanRepeat(t.repeat) }));
  if (!out.length) add("planned", tr("whatNow.whyPlanned"));
  return out.slice(0, MAX_REASONS);
}

/** The why line: the reasons joined by " · " */
export function whyLine(rs: readonly Reason[]): string {
  return rs.map((r) => r.text).join(" · ");
}

/** Why nothing is suggested, by the first that applies (see `emptyReason`) */
export type EmptyReason = "hint" | "context" | "skipped" | "blocked" | "nothing";

/**
 * Why there is no candidate: tasks left out only for their length, only for the chosen context, only because they
 * were skipped, only because they are blocked or waiting; otherwise nothing is left
 */
// @tg: implements:: [[openspec:what-now#Nothing to suggest]]
export function emptyReason(lists: readonly ListInfo[], o: WhatNowOptions, contextChosen: boolean): EmptyReason {
  const any = (...ignore: CandidateFilter[]) => candidates(lists, o, new Set(ignore)).length > 0;
  if (o.hint !== null && any("hint")) return "hint";
  if (contextChosen && any("context")) return "context";
  if (any("skip")) return "skipped";
  if (any("actionable")) return "blocked";
  return "nothing";
}

/**
 * The tasks "Pull something from Unscheduled" suggests: open, actionable top-level unscheduled tasks that are not
 * shelved, in the chosen context, within the time hint and not skipped; by priority, then the lists' order and the
 * position in the file
 */
// @tg: implements:: [[openspec:what-now#Suggestions from Unscheduled]]
export function unscheduledSuggestions(lists: readonly ListInfo[], o: WhatNowOptions): WhatNowRow[] {
  return allRows(lists)
    .filter(({ list, task: t }) => isOpenStatus(t.status) && !t.shelved && isUnscheduled(t) && passes(list, t, o, new Set()))
    .sort((a, b) => priorityOf(b.task) - priorityOf(a.task) || a.index - b.index);
}

// ---------- Skips ----------

/** Whether `skip` names the task: by block id if the task has one, otherwise by list, title, date and created date */
// @tg: implements:: [[openspec:what-now#Skips are remembered]]
// @tg: implements:: [[decisions#Skipped tasks found by content]]
export function skipMatches(skip: WhatNowSkip, list: ListInfo, t: TaskNode): boolean {
  if (t.blockId) return skip.blockId === t.blockId;
  return !skip.blockId && skip.list === list.name && skip.title === t.title && skip.due === (t.due || null) && skip.createdAt === (t.createdAt || null);
}

/** Whether a task is skipped at `now` (ms) by one of `skips` */
export function isSkipped(skips: readonly WhatNowSkip[], list: ListInfo, t: TaskNode, now: number): boolean {
  return skips.some((s) => (s.until === null || s.until > now) && skipMatches(s, list, t));
}

/** A skip of a task, for the rest of the day (`until` null) or until a time */
export function skipOf(list: ListInfo, t: TaskNode, until: number | null): WhatNowSkip {
  const s: WhatNowSkip = { list: list.name, title: t.title, due: t.due || null, createdAt: t.createdAt || null, until };
  if (t.blockId) s.blockId = t.blockId;
  return s;
}

/** Saved skips read from the settings: those of `day` only (a new day forgets them all), with invalid entries left out */
// @tg: implements:: [[openspec:what-now#Skips are remembered]]
export function validSkips(raw: unknown, day: string): WhatNowSkips {
  const r = raw as Partial<WhatNowSkips> | null | undefined;
  if (!r || typeof r !== "object" || r.day !== day || !Array.isArray(r.skips)) return { day, skips: [] };
  const str = (v: unknown) => (typeof v === "string" ? v : null);
  const skips: WhatNowSkip[] = [];
  for (const s of r.skips as Partial<WhatNowSkip>[]) {
    if (!s || typeof s !== "object" || typeof s.list !== "string" || typeof s.title !== "string") continue;
    const skip: WhatNowSkip = { list: s.list, title: s.title, due: str(s.due), createdAt: str(s.createdAt), until: typeof s.until === "number" ? s.until : null };
    if (typeof s.blockId === "string" && s.blockId) skip.blockId = s.blockId;
    skips.push(skip);
  }
  return { day, skips };
}

// ---------- Settings ----------

/** A tag as a duration tag compares it: without a leading `#`, trimmed */
export function cleanDurationTag(tag: string): string {
  return tag.trim().replace(/^#/, "");
}

/**
 * What is wrong with row `i` of the duration tags, if anything: an invalid tag, a tag repeated from an earlier row
 * (compared without case), or minutes outside the range
 */
// @tg: implements:: [[openspec:settings#What now settings]]
export function durationTagProblem(rows: readonly DurationTag[], i: number): "tag" | "repeated" | "minutes" | null {
  const tag = cleanDurationTag(rows[i].tag);
  if (!isValidTag(tag)) return "tag";
  if (rows.slice(0, i).some((r) => cleanDurationTag(r.tag).toLowerCase() === tag.toLowerCase())) return "repeated";
  const m = rows[i].minutes;
  if (!Number.isInteger(m) || m < DURATION_TAG_MINUTES.min || m > DURATION_TAG_MINUTES.max) return "minutes";
  return null;
}

/** The duration tags that apply: rows without a problem, with their tag cleaned */
export function validDurationTags(rows: readonly DurationTag[] | undefined): DurationTag[] {
  if (!Array.isArray(rows)) return [];
  return rows.filter((_, i) => durationTagProblem(rows, i) === null).map((r) => ({ tag: cleanDurationTag(r.tag), minutes: r.minutes }));
}

/** Saved duration tags: rows with a string tag and a number, kept even when invalid so the settings tab can mark them */
export function toDurationTags(raw: unknown): DurationTag[] {
  if (!Array.isArray(raw)) return DEFAULT_DURATION_TAGS.map((d) => ({ ...d }));
  return raw
    .filter((r): r is DurationTag => !!r && typeof r === "object" && typeof (r as DurationTag).tag === "string" && typeof (r as DurationTag).minutes === "number")
    .map((r) => ({ tag: r.tag, minutes: r.minutes }));
}

/** A saved "Manual order" */
export function toManualOrder(raw: unknown): ManualOrderChoice {
  return raw === "first" ? "first" : "tie";
}
