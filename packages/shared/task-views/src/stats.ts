// Statistics and reports: the figures of the statistics board (KPI cards and the quadrant card for the present; the
// period summary, the chart or year heatmap, the "Completed by" card and the completed log for a chosen period),
// shown by StatsBoard.svelte, plus the Markdown daily, weekly, monthly and year-in-review reports
import { addDays, diffDays, fmtDate, overdueDays, pad, parseDate, parseDateOrToday, today, startOfWeek, weekdayIndex } from "@quiet-tasks/utilities/dates";
import { fmtMonth, weekdayShort } from "./dateLabels";
import { tr } from "@quiet-tasks/i18n";
import type { StatsStore } from "./store";
import { deadlinePassed, isDayOffTask, planDate } from "@quiet-tasks/task-parser/taskDates";
import { tagKey } from "@quiet-tasks/task-parser/text/tags";
import { tagSpellings, tagsOfLists } from "@quiet-tasks/task-parser/tagSpellings";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { inContext, inNoContext, type ContextChoice } from "./contexts";
import { formatDuration, taskTime } from "@quiet-tasks/utilities/duration";
import { focusedMinutes, type FocusEntry } from "@quiet-tasks/task-store/focusLog";
import { isCompletedStatus, isFailedStatus, isOpenStatus, statusTypeOf } from "@quiet-tasks/task-parser/statuses";
import { isWaiting } from "@quiet-tasks/task-store/blockers/waiting";

/** ` | **Focused**: 1h10m` for a report period with focus sessions, empty without */
// @tg: implements:: [[openspec:statistics-and-reports#Focused time in reports]]
function focusedSuffix(store: StatsStore, from: string, to: string): string {
  const minutes = focusedMinutes(store.focusEntries, (d) => d >= from && d <= to);
  return minutes ? tr("stats.focusedSuffix", { time: formatDuration(minutes) }) : "";
}

/** ` (45m)` after a completed task with spent time (its own and its subtasks'), empty without */
function spentSuffix(t: TaskNode): string {
  const spent = taskTime(t).spent;
  return spent ? tr("stats.spentSuffix", { time: formatDuration(spent) }) : "";
}

// ---------- Completion day ----------

/**
 * The day a completed task counts on in every figure and report: its completion date, else its date. Null for
 * tasks that are not completed (failed tasks included) and for completed tasks with neither date
 */
// @tg: implements:: [[openspec:statistics-and-reports#Completion day]]
export function completionDay(t: TaskNode): string | null {
  return isCompletedStatus(t.status) ? t.completedAt || t.due || null : null;
}

/** The task's tags and those of all its subtasks as compared (see `tagKey`), each once */
function deepTags(t: TaskNode, into = new Set<string>()): Set<string> {
  for (const tag of t.tags || []) into.add(tagKey(tag));
  for (const c of t.children) deepTags(c, into);
  return into;
}

/** Counts by `tagKey` with each tag in the spelling the sidebar shows */
function spelled(store: Pick<StatsStore, "lists">, counts: Map<string, number>): [tag: string, count: number][] {
  const spellings = tagSpellings(tagsOfLists(store.lists));
  return [...counts].map(([key, n]) => [spellings.get(key) ?? key, n]);
}

/** Short name of a Monday-first weekday index */
export function weekdayName(i: number): string {
  return weekdayShort((i + 1) % 7);
}

const monthShortName = (monthIndex: number): string => tr("date.monthsShort", { returnObjects: true })[monthIndex];

// ---------- Periods ----------

export type PeriodKind = "week" | "month" | "quarter" | "year" | "custom";

/** A period of the statistics board: a calendar week (Monday to Sunday), month, quarter or year, or a custom range */
export interface StatsPeriod {
  kind: PeriodKind;
  /** First day, YYYY-MM-DD */
  start: string;
  /** Last day, YYYY-MM-DD */
  end: string;
}

const date = (s: string): Date => parseDateOrToday(s);

/** The week, month, quarter or year that contains `day` */
// @tg: implements:: [[openspec:statistics-and-reports#Statistics period]]
export function periodContaining(kind: Exclude<PeriodKind, "custom">, day: string): StatsPeriod {
  const d = date(day);
  const y = d.getFullYear();
  const m = d.getMonth();
  switch (kind) {
    case "week": {
      const s = startOfWeek(d);
      return { kind, start: fmtDate(s), end: fmtDate(addDays(s, 6)) };
    }
    case "month":
      return { kind, start: fmtDate(new Date(y, m, 1)), end: fmtDate(new Date(y, m + 1, 0)) };
    case "quarter": {
      const q = Math.floor(m / 3) * 3;
      return { kind, start: fmtDate(new Date(y, q, 1)), end: fmtDate(new Date(y, q + 3, 0)) };
    }
    case "year":
      return { kind, start: `${y}-01-01`, end: `${y}-12-31` };
  }
}

export function periodContains(p: StatsPeriod, day: string): boolean {
  return p.start <= day && day <= p.end;
}

/** Number of days of a period */
export function periodDays(p: { start: string; end: string }): number {
  return diffDays(p.start, p.end) + 1;
}

/** The period before (`dir` -1) or after (+1); a custom range moves by its own length */
export function shiftPeriod(p: StatsPeriod, dir: 1 | -1): StatsPeriod {
  if (p.kind === "custom") {
    const n = periodDays(p) * dir;
    return { kind: "custom", start: fmtDate(addDays(date(p.start), n)), end: fmtDate(addDays(date(p.end), n)) };
  }
  return periodContaining(p.kind, fmtDate(addDays(date(dir < 0 ? p.start : p.end), dir)));
}

/**
 * The period shown after choosing another kind: the one that contains today if the shown period does, otherwise the
 * one that contains its first day. "Custom" keeps the days of the shown period
 */
export function changePeriodKind(p: StatsPeriod, kind: PeriodKind, now = today()): StatsPeriod {
  if (kind === "custom") return { kind, start: p.start, end: p.end };
  return periodContaining(kind, periodContains(p, now) ? now : p.start);
}

/** A custom range from "From" and "To", the other way round if "From" is later */
export function customPeriod(from: string, to: string): StatsPeriod {
  return from <= to ? { kind: "custom", start: from, end: to } : { kind: "custom", start: to, end: from };
}

/** Label of a period: `<monday> ~ <sunday>`, the month, `Q4 2026`, the year, or `<from> ~ <to>` */
export function periodLabel(p: StatsPeriod): string {
  const d = date(p.start);
  switch (p.kind) {
    case "month":
      return fmtMonth(d.getFullYear(), d.getMonth());
    case "quarter":
      return tr("stats.quarterLabel", { q: Math.floor(d.getMonth() / 3) + 1, year: d.getFullYear() });
    case "year":
      return tr("stats.yearLabel", { year: d.getFullYear() });
    default:
      return `${p.start} ~ ${p.end}`;
  }
}

/**
 * What the period summary compares with: the whole period before for a period that has ended, the same number of
 * days from the start of the period before (at most that whole period) for one that contains today, and the same
 * number of days directly before for a custom range
 */
// @tg: implements:: [[openspec:statistics-and-reports#Period summary]]
export function comparisonRange(p: StatsPeriod, now = today()): { start: string; end: string; mode: "previous" | "sameDays" | "daysBefore"; days: number } {
  if (p.kind === "custom") {
    const days = periodDays(p);
    const s = date(p.start);
    return { start: fmtDate(addDays(s, -days)), end: fmtDate(addDays(s, -1)), mode: "daysBefore", days };
  }
  const prev = shiftPeriod(p, -1);
  if (!periodContains(p, now)) return { ...prev, mode: "previous", days: periodDays(prev) };
  const elapsed = diffDays(p.start, now) + 1;
  const end = fmtDate(addDays(date(prev.start), elapsed - 1));
  const capped = end < prev.end ? end : prev.end;
  return { start: prev.start, end: capped, mode: "sameDays", days: periodDays({ start: prev.start, end: capped }) };
}

// ---------- Ranges of the chart ----------

interface Range {
  start: string;
  end: string;
}

function dayRanges(start: string, end: string): Range[] {
  const out: Range[] = [];
  for (let d = date(start), s = fmtDate(d); s <= end; d = addDays(d, 1), s = fmtDate(d)) out.push({ start: s, end: s });
  return out;
}

/** Weeks from Monday to Sunday, cut at `start` and `end` */
function weekRanges(start: string, end: string): Range[] {
  const out: Range[] = [];
  let d = date(start);
  while (fmtDate(d) <= end) {
    const sunday = fmtDate(addDays(d, 6 - weekdayIndex(d)));
    out.push({ start: fmtDate(d), end: sunday < end ? sunday : end });
    d = addDays(date(sunday), 1);
  }
  return out;
}

/** Calendar months, cut at `start` and `end` */
function monthRanges(start: string, end: string): Range[] {
  const out: Range[] = [];
  let d = date(start);
  while (fmtDate(d) <= end) {
    const last = fmtDate(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    out.push({ start: fmtDate(d), end: last < end ? last : end });
    d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  }
  return out;
}

export type BarKind = "day" | "week" | "month";

/** What a bar of a period stands for: a day for a week or a month, a week for a quarter, and by length for a custom range */
export function barKindOf(p: StatsPeriod): BarKind | null {
  switch (p.kind) {
    case "week":
    case "month":
      return "day";
    case "quarter":
      return "week";
    case "year":
      return null;
    default: {
      const n = periodDays(p);
      return n <= 31 ? "day" : n <= 182 ? "week" : "month";
    }
  }
}

function rangesOf(kind: BarKind, start: string, end: string): Range[] {
  return kind === "day" ? dayRanges(start, end) : kind === "week" ? weekRanges(start, end) : monthRanges(start, end);
}

// ---------- Board data ----------

/** What the completed log is narrowed to by a click on a bar, a heatmap day or a weekday row */
export type LogSelection = { kind: BarKind; start: string; end: string } | { kind: "weekday"; day: number };

export function sameSelection(a: LogSelection | null, b: LogSelection | null): boolean {
  if (!a || !b) return a === b;
  if (a.kind === "weekday" || b.kind === "weekday") return a.kind === b.kind && (a as { day: number }).day === (b as { day: number }).day;
  return a.kind === b.kind && a.start === b.start && a.end === b.end;
}

/** Text of the log's pill for a selection: the day, `<first> ~ <last>`, the month or the weekday */
export function selectionLabel(sel: LogSelection): string {
  if (sel.kind === "weekday") return weekdayName(sel.day);
  if (sel.kind === "day") return sel.start;
  if (sel.kind === "week") return `${sel.start} ~ ${sel.end}`;
  const d = date(sel.start);
  return fmtMonth(d.getFullYear(), d.getMonth());
}

/**
 * Completions per day: how many top-level tasks `counted` accepts were completed on each day (see `completionDay`). Day-off tasks (see
 * `isDayOffTask`) are markers, not work, and are left out.
 */
// @tg: implements:: [[openspec:statistics-and-reports#Rest in the streak]]
export function completionsByDay(store: StatsStore, counted: (t: TaskNode, listName: string) => boolean = () => true, now = today()): Map<string, number> {
  const tag = store.dayOffTag();
  const out = new Map<string, number>();
  for (const l of store.lists) {
    for (const t of l.tasks) {
      if (!counted(t, l.name) || isDayOffTask(t, tag)) continue;
      const day = completionDay(t);
      // A day after today (a planned date without a completion date) only counts once it is reached
      if (!day || day > now) continue;
      out.set(day, (out.get(day) || 0) + 1);
    }
  }
  return out;
}

/** The rules a streak is counted by */
export interface StreakRules {
  /** Whether a day counts for the streak (e.g. it has a completion, or it reached the daily goal) */
  counts: (day: string) => boolean;
  /** Whether a day without counting is a rest day (a chosen weekday or a day off): it neither ends the streak nor is counted */
  isRest: (day: string) => boolean;
  /** One further day without counting per week (Monday to Sunday) is bridged */
  bridge: boolean;
  /** The earliest day that can count: the walk back stops there */
  earliest: string | null;
}

export interface StreakResult {
  /** Number of counting days */
  streak: number;
  /** A bridged day of the week of `from` lies within the streak (a counting day lies before it) */
  bridgedThisWeek: boolean;
  /** The bridge of the week of `from` was used on the walk back (so `from` itself could not be bridged) */
  bridgeUsedThisWeek: boolean;
}

/** Monday of the week of `d`, as `YYYY-MM-DD` */
function weekOf(d: Date): string {
  return fmtDate(startOfWeek(d));
}

/**
 * The streak that ends on `from`: walking back day by day, a counting day adds one; a day without counting is skipped
 * when it is `from` itself, a rest day, or the week's one bridged day (with `bridge`, the first one met in each week,
 * which is the one nearest to `from`); any other day ends the streak. The walk stops at `earliest`, so it ends even
 * when every day is a rest day, and has no limit in days.
 */
// @tg: implements:: [[openspec:statistics-and-reports#Rest in the streak]]
// @tg: implements:: [[openspec:statistics-and-reports#Streak and open tasks cards]]
export function streakFrom(from: string, rules: StreakRules): StreakResult {
  const result: StreakResult = { streak: 0, bridgedThisWeek: false, bridgeUsedThisWeek: false };
  const start = parseDate(from);
  if (!start || !rules.earliest) return result;
  const thisWeek = weekOf(start);
  const bridged = new Set<string>();
  let pendingBridgeThisWeek = false;
  for (let d = start; ; d = addDays(d, -1)) {
    const ds = fmtDate(d);
    if (ds < rules.earliest) break;
    if (rules.counts(ds)) {
      result.streak++;
      if (pendingBridgeThisWeek) result.bridgedThisWeek = true;
      continue;
    }
    if (ds === from || rules.isRest(ds)) continue;
    const week = weekOf(d);
    if (!rules.bridge || bridged.has(week)) break;
    bridged.add(week);
    if (week === thisWeek) {
      result.bridgeUsedThisWeek = true;
      pendingBridgeThisWeek = true;
    }
  }
  return result;
}

/**
 * The longest streak ever reached by `rules`, up to `now`: the longest streak that ends on a counting day whose next
 * day doesn't count (a streak ending on the day before it would be one longer), or on `now`.
 */
// @tg: implements:: [[openspec:statistics-and-reports#Personal records]]
export function longestStreak(days: Iterable<string>, now: string, rules: StreakRules): number {
  let best = streakFrom(now, rules).streak;
  for (const ds of days) {
    if (ds > now || !rules.counts(ds)) continue;
    const next = parseDate(ds);
    if (!next) continue;
    const nextDs = fmtDate(addDays(next, 1));
    if (nextDs <= now && rules.counts(nextDs)) continue;
    best = Math.max(best, streakFrom(ds, rules).streak);
  }
  return best;
}

/** The streak rules of the settings: rest weekdays, days off and the missed day a week, over the given counting days */
// @tg: implements:: [[openspec:statistics-and-reports#Rest in the streak]]
export function streakRules(store: StatsStore, counts: (day: string) => boolean, days: Iterable<string>): StreakRules {
  const s = store.getSettings();
  const restDays = new Set(s.restDays || []);
  const daysOff = store.dayOffDates();
  let earliest: string | null = null;
  for (const d of days) if (counts(d) && (earliest === null || d < earliest)) earliest = d;
  return {
    counts,
    isRest: (ds) => daysOff.has(ds) || restDays.has(parseDateOrToday(ds).getDay()),
    bridge: s.allowMissedDay === true,
    earliest,
  };
}

/** Whether `day` is a rest day by the settings: a chosen weekday or a day off */
export function isRestDay(store: StatsStore, day: string): boolean {
  return (store.getSettings().restDays || []).includes(parseDateOrToday(day).getDay()) || store.dayOffDates().has(day);
}

export interface StatsRecords {
  /** Longest streak ever, by the current settings */
  longest: number;
  /** Most tasks completed on one day */
  best: number;
}

export interface StatsKpi {
  label: string;
  value: string;
  sub: string;
  icon: string;
  tone: "green" | "purple" | "orange" | "blue";
}

export interface StatsBar {
  key: string;
  kind: BarKind;
  start: string;
  end: string;
  /** Axis label; empty between labels */
  label: string;
  count: number;
  /** "empty": a slot after today; "previous": a grayed bar of the period before */
  state: "bar" | "empty" | "previous";
  /** The bar of today, or of the week or month that contains it */
  current: boolean;
  /** Whether the count is printed above the bar */
  showValue: boolean;
  /** CSS height of the bar */
  height: string;
  tooltip: string;
}

export interface StatsHeatCell {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  today: boolean;
  future: boolean;
  tooltip: string;
}

export interface StatsYearHeatmap {
  year: number;
  /** "Months" layout: a row per month with a cell per day */
  months: { label: string; cells: StatsHeatCell[] }[];
  /** "Weeks" layout: a column per week (Monday first); days outside the year are null */
  weeks: { key: string; monthLabel: string; cells: (StatsHeatCell | null)[] }[];
  /** Column to scroll to in the "Weeks" layout: today's, or the last one of a past year */
  focusWeek: number;
}

export interface StatsQuadrant {
  name: string;
  count: number;
  color: string;
  /** Share of the open tasks, in percent */
  pct: number;
  /** Width in the stacked bar, in percent */
  width: number;
}

export interface StatsList {
  name: string;
  color: string;
  icon: string;
  open: number;
  /** Completed in total */
  done: number;
  /** Completed in the shown period (without repeating tasks while they are left out) */
  donePeriod: number;
  /** Tasks completed in the period out of those plus the open ones, in percent */
  pct: number;
}

export interface StatsCountRow {
  count: number;
  /** Bar width relative to the highest count, in percent */
  width: number;
}

/** A row of "Contexts": a context, or "Unassigned" for the tasks in none */
export interface StatsContextRow extends StatsCountRow {
  choice: ContextChoice;
  name: string;
  color: string;
  icon: string;
}

export interface StatsLogDay {
  date: string;
  /** "MM-DD weekday", or "YYYY-MM-DD weekday" for a year or a custom range */
  label: string;
  items: { id: string; title: string; color: string }[];
}

export interface StatsOptions {
  /** Today (YYYY-MM-DD) */
  now?: string;
  /** The shown period; the current month by default */
  period?: StatsPeriod;
  /** "Show previous period": fill a running week, month or quarter with the grayed bars of the period before */
  showPrevious?: boolean;
  /** "Include repeating tasks" of the "Completed by" card (default true) */
  includeRepeating?: boolean;
  /** Only count the top-level tasks it accepts: the chosen context and the tag and list filters */
  counted?: (t: TaskNode, listName: string) => boolean;
  /** Leave out the lists without a counted task (while filters are active) */
  hideEmptyLists?: boolean;
  /** What the completed log is narrowed to */
  selection?: LogSelection | null;
  /** Number of tasks the log shows (default 50) */
  logLimit?: number;
}

export interface StatsData {
  now: string;
  subtitle: string;
  kpis: StatsKpi[];
  quadrants: StatsQuadrant[];
  period: StatsPeriod;
  periodLabel: string;
  /** Whether the shown period contains today */
  current: boolean;
  /** Whether "Show previous period" can be used for the shown period */
  canShowPrevious: boolean;
  /** "40 done · +8 vs previous month" */
  summary: string;
  /** Days with a completion in the shown year; null for other periods */
  activeDays: number | null;
  /** Bars of the chart; empty for a year */
  bars: StatsBar[];
  /** Year heatmap; null for other periods */
  heatmap: StatsYearHeatmap | null;
  lists: StatsList[];
  /** Number of tasks completed in the period on the "Completed by" tabs */
  breakdownDone: number;
  tags: (StatsCountRow & { tag: string })[];
  /** Tags with completed tasks beyond the 8 shown */
  moreTags: number;
  /** The contexts with completed tasks, then "Unassigned"; null without contexts (no tab) */
  contexts: StatsContextRow[] | null;
  weekdays: (StatsCountRow & { day: number; label: string })[];
  log: StatsLogDay[];
  /** Tasks in the (narrowed) log, shown or not */
  logTotal: number;
  /** Personal records; null while no task was ever completed */
  records: StatsRecords | null;
}

const heatLevel = (n: number): StatsHeatCell["level"] => (n === 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : n <= 4 ? 3 : 4);

/**
 * The completed tasks per context, most first and by name on a tie, then those in no context. A task counts in each of
 * its contexts; rows without a task are left out. Null while there are no contexts
 */
function contextRows(store: StatsStore, done: TaskNode[]): StatsContextRow[] | null {
  const contexts = store.getSettings().contexts || [];
  if (!contexts.length) return null;
  const rows = contexts
    .map((c) => ({
      choice: { kind: "context", name: c.name } as ContextChoice,
      name: c.name,
      color: c.color,
      icon: c.icon,
      count: done.filter((t) => inContext(t, c)).length,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  rows.push({ choice: { kind: "unassigned" }, name: tr("view.unassigned"), color: "slate", icon: "inbox", count: done.filter((t) => inNoContext(t, contexts)).length });
  const max = Math.max(1, ...rows.map((r) => r.count));
  return rows.filter((r) => r.count > 0).map((r) => ({ ...r, width: Math.round((r.count / max) * 100) }));
}

/** Everything the statistics board shows, computed from the store */
// @tg: implements:: [[openspec:statistics-and-reports#KPI cards]] {reviewed: "fp:389f3dbc9344"}
// @tg: implements:: [[openspec:statistics-and-reports#Streak and open tasks cards]] {reviewed: "fp:389f3dbc9344"}
// @tg: implements:: [[openspec:statistics-and-reports#Trend chart]]
// @tg: implements:: [[openspec:statistics-and-reports#Quadrant distribution and list progress]]
// @tg: implements:: [[openspec:statistics-and-reports#Completed log]]
// @tg: implements:: [[openspec:statistics-and-reports#Previous period in the chart]]
// @tg: implements:: [[openspec:statistics-and-reports#Completed by tags and weekdays]]
// @tg: implements:: [[openspec:statistics-and-reports#Completed by contexts]]
// @tg: implements:: [[openspec:statistics-and-reports#Repeating tasks in the breakdowns]]
// @tg: implements:: [[openspec:statistics-and-reports#Statistics filters]]
// @tg: implements:: [[openspec:statistics-and-reports#Log selection]]
// @tg: implements:: [[openspec:contexts#Counts in a chosen context]]
// @tg: implements:: [[openspec:statistics-and-reports#Personal records]]
// @tg: implements:: [[openspec:statistics-and-reports#Goal streak]]
// @tg: implements:: [[openspec:task-operations#Overdue by deadline]]
// @tg: implements:: [[openspec:task-operations#Deadline-only tasks]]
export function computeStats(store: StatsStore, opts: StatsOptions = {}): StatsData {
  const now = opts.now ?? today();
  const period = opts.period ?? periodContaining("month", now);
  const counted = opts.counted ?? (() => true);
  const includeRepeating = opts.includeRepeating !== false;
  const nowDate = parseDateOrToday(now);
  const weekStartDate = startOfWeek(nowDate);
  const weekStart = fmtDate(weekStartDate);
  const lastWeekStart = fmtDate(addDays(weekStartDate, -7));
  const lastWeekEnd = fmtDate(addDays(weekStartDate, -1));
  const cutoff30 = fmtDate(addDays(nowDate, -29));
  const periodEnd = period.end < now ? period.end : now;

  let totalOpen = 0;
  let totalDone = 0;
  let doneToday = 0;
  let doneThisWeek = 0;
  let doneLastWeek = 0;
  let doneLast30 = 0;
  let openToday = 0;
  let overdueCount = 0;
  let firstDay: string | null = null;
  const doneByDay = new Map<string, number>();
  const periodDone: { list: string; task: TaskNode; day: string }[] = [];
  const quadCounts = [0, 0, 0, 0];
  const perList = new Map<string, { open: number; done: number; donePeriod: number }>();

  for (const l of store.lists) {
    const row = { open: 0, done: 0, donePeriod: 0 };
    perList.set(l.name, row);
    for (const t of l.tasks) {
      if (!counted(t, l.name)) continue;
      if (isOpenStatus(t.status)) {
        totalOpen++;
        row.open++;
        const plan = planDate(t);
        if (plan && plan <= now) openToday++;
        if (t.postponed > 0 || overdueDays(t.due, now) > 0 || deadlinePassed(t, now)) overdueCount++;
        if (t.important && t.urgent) quadCounts[0]++;
        else if (t.important) quadCounts[1]++;
        else if (t.urgent) quadCounts[2]++;
        else quadCounts[3]++;
      } else if (isCompletedStatus(t.status)) {
        totalDone++;
        row.done++;
        const day = completionDay(t);
        // A day after today (a planned date without a completion date) only counts once it is reached
        if (!day || day > now) continue;
        doneByDay.set(day, (doneByDay.get(day) || 0) + 1);
        if (!firstDay || day < firstDay) firstDay = day;
        if (day === now) doneToday++;
        if (day >= cutoff30) doneLast30++;
        if (day >= weekStart) doneThisWeek++;
        else if (day >= lastWeekStart && day <= lastWeekEnd) doneLastWeek++;
        if (day >= period.start && day <= periodEnd) {
          periodDone.push({ list: l.name, task: t, day });
          if (includeRepeating || !t.repeat) row.donePeriod++;
        }
      }
    }
  }

  // Days with completed tasks counted back from today, where today and rest days don't end the streak (see streakFrom)
  const completions = completionsByDay(store, counted, now);
  const rules = streakRules(store, (d) => (completions.get(d) || 0) > 0, completions.keys());
  const run = streakFrom(now, rules);
  const streak = run.streak;
  const goal = store.getSettings().dailyGoal || 0;
  let streakSub: string;
  if (goal > 0) {
    const goalRun = streakFrom(now, streakRules(store, (d) => (completions.get(d) || 0) >= goal, completions.keys())).streak;
    streakSub = goalRun > 0 ? tr("stats.goalStreak", { count: goalRun }) : tr("stats.goalNone", { count: goal });
  } else if (streak === 0) streakSub = tr("stats.streakEmpty");
  else if (!completions.get(now) && rules.isRest(now)) streakSub = tr("stats.restingToday");
  else if (run.bridgedThisWeek) streakSub = tr("stats.bridgedThisWeek");
  else streakSub = tr("stats.keepUpTheSteadyPace");
  const records: StatsRecords | null = completions.size
    ? { longest: longestStreak(completions.keys(), now, rules), best: Math.max(...completions.values()) }
    : null;

  const avg30 = (doneLast30 / 30).toFixed(1);
  const weekday = weekdayShort(nowDate.getDay());

  const todayTotal = doneToday + openToday;
  const todayRate = todayTotal ? Math.round((doneToday / todayTotal) * 100) : 0;
  const weekDiff = doneThisWeek - doneLastWeek;
  const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
  const weekSub =
    doneLastWeek === 0
      ? tr("stats.last30Summary", { doneLast30, avg30 })
      : weekDiff === 0
        ? tr("stats.weekSame", { doneLast30 })
        : tr("stats.weekDiff", { diff: signed(weekDiff), doneLast30 });

  const kpis: StatsKpi[] = [
    { label: tr("stats.doneToday"), value: `${doneToday}`, sub: tr("stats.todayProgress", { todayRate, openToday }), icon: "check-circle-2", tone: "green" },
    { label: tr("stats.doneThisWeek"), value: `${doneThisWeek}`, sub: weekSub, icon: "calendar-days", tone: "purple" },
    {
      label: tr("stats.streak"),
      value: tr("stats.streakDays", { count: streak }),
      sub: streakSub,
      icon: "flame",
      tone: "orange",
    },
    {
      label: tr("stats.openTasks"),
      value: `${totalOpen}`,
      sub: overdueCount > 0 ? tr("stats.postponedCount", { overdueCount }) : tr("stats.noBacklog"),
      icon: "inbox",
      tone: "blue",
    },
  ];

  const quadTotal = quadCounts.reduce((a, b) => a + b, 0) || 1;
  const quadrants = [
    { name: tr("stats.quadrant1"), count: quadCounts[0], color: "#e11d48" },
    { name: tr("stats.quadrant2"), count: quadCounts[1], color: "#d97706" },
    { name: tr("stats.quadrant3"), count: quadCounts[2], color: "#2563eb" },
    { name: tr("stats.quadrant4"), count: quadCounts[3], color: "#94a3b8" },
  ].map((q) => ({ ...q, pct: totalOpen ? Math.round((q.count / totalOpen) * 100) : 0, width: (q.count / quadTotal) * 100 }));

  const countIn = (r: Range) => {
    let n = 0;
    for (const [day, c] of doneByDay) if (day >= r.start && day <= r.end) n += c;
    return n;
  };

  // Period summary
  const current = periodContains(period, now);
  const parts = [tr("stats.periodDone", { count: periodDone.length })];
  if (firstDay && firstDay < period.start) {
    const cmp = comparisonRange(period, now);
    const diff = periodDone.length - countIn(cmp);
    const kind = period.kind as Exclude<PeriodKind, "custom">;
    if (cmp.mode === "daysBefore")
      parts.push(diff ? tr("stats.vsDaysBefore", { diff: signed(diff), count: cmp.days }) : tr("stats.sameAsDaysBefore", { count: cmp.days }));
    else if (cmp.mode === "sameDays") parts.push(tr(diff ? `stats.vsSameDays.${kind}` : `stats.sameAsSameDays.${kind}`, { diff: signed(diff) }));
    else parts.push(tr(diff ? `stats.vsPrevious.${kind}` : `stats.sameAsPrevious.${kind}`, { diff: signed(diff) }));
  }

  // Chart
  const barKind = barKindOf(period);
  const canShowPrevious = current && (period.kind === "week" || period.kind === "month" || period.kind === "quarter");
  const bars: StatsBar[] = [];
  if (barKind) {
    const whole = rangesOf(barKind, period.start, period.end);
    let shown: (Range & { previous?: boolean })[] = whole;
    if (opts.showPrevious && canShowPrevious) {
      const own = whole.filter((r) => r.start <= now);
      const need = whole.length - own.length;
      let before: Range[] = [];
      if (barKind === "day") before = need ? dayRanges(fmtDate(addDays(date(period.start), -need)), fmtDate(addDays(date(period.start), -1))) : [];
      else {
        for (let p = shiftPeriod(period, -1); before.length < need; p = shiftPeriod(p, -1)) before = [...rangesOf(barKind, p.start, p.end), ...before];
        before = before.slice(before.length - need);
      }
      shown = [...before.map((r) => ({ ...r, previous: true })), ...own];
    }
    const counts = shown.map((r) => (r.start > now ? 0 : countIn(r)));
    const max = Math.max(1, ...counts);
    const many = shown.length > 14;
    shown.forEach((r, i) => {
      const count = counts[i];
      const d = date(r.start);
      let label = "";
      if (barKind === "day") {
        if (period.kind === "week") label = weekdayShort(d.getDay());
        else if (d.getDate() === 1 || d.getDate() % 5 === 0 || i === shown.length - 1 || (period.kind === "custom" && i === 0)) label = String(d.getDate());
      } else if (barKind === "week") {
        if (!many || i % 4 === 0) label = `${d.getMonth() + 1}/${d.getDate()}`;
      } else label = monthShortName(d.getMonth());
      const tooltip =
        barKind === "day"
          ? tr("stats.trendBarTooltip", { date: r.start, count })
          : barKind === "week"
            ? tr("stats.trendBarTooltip", { date: `${r.start} ~ ${r.end}`, count })
            : tr("stats.trendBarTooltip", { date: fmtMonth(d.getFullYear(), d.getMonth()), count });
      bars.push({
        key: r.start,
        kind: barKind,
        start: r.start,
        end: r.end,
        label,
        count,
        state: r.previous ? "previous" : r.start > now ? "empty" : "bar",
        current: r.start <= now && now <= r.end,
        showValue: count > 0 && (!many || count >= max * 0.6),
        height: count > 0 ? `${Math.max(10, Math.round((count / max) * 100))}%` : "4px",
        tooltip,
      });
    });
  }

  // Year heatmap
  let heatmap: StatsYearHeatmap | null = null;
  let activeDays: number | null = null;
  if (period.kind === "year") {
    const year = date(period.start).getFullYear();
    const cellOf = (ds: string): StatsHeatCell => {
      const future = ds > now;
      const count = future ? 0 : doneByDay.get(ds) || 0;
      return { date: ds, count, level: heatLevel(count), today: ds === now, future, tooltip: tr("stats.trendBarTooltip", { date: ds, count }) };
    };
    const months = Array.from({ length: 12 }, (_, m) => ({
      label: monthShortName(m),
      cells: Array.from({ length: new Date(year, m + 1, 0).getDate() }, (_, i) => cellOf(`${year}-${pad(m + 1)}-${pad(i + 1)}`)),
    }));
    const weeks: StatsYearHeatmap["weeks"] = [];
    const first = date(period.start);
    let monday = startOfWeek(first);
    let focusWeek = -1;
    while (fmtDate(monday) <= period.end) {
      const cells: (StatsHeatCell | null)[] = [];
      let monthLabel = "";
      for (let i = 0; i < 7; i++) {
        const d = addDays(monday, i);
        const ds = fmtDate(d);
        if (d.getFullYear() !== year) {
          cells.push(null);
          continue;
        }
        if (d.getDate() === 1) monthLabel = monthShortName(d.getMonth());
        if (ds === now) focusWeek = weeks.length;
        cells.push(cellOf(ds));
      }
      weeks.push({ key: fmtDate(monday), monthLabel, cells });
      monday = addDays(monday, 7);
    }
    if (focusWeek < 0) focusWeek = weeks.length - 1;
    heatmap = { year, months, weeks, focusWeek };
    activeDays = [...doneByDay.keys()].filter((d) => d >= period.start && d <= period.end).length;
  }

  // "Completed by" card
  const breakdown = periodDone.filter((x) => includeRepeating || !x.task.repeat);
  const lists = store.lists
    .map((l) => {
      const row = perList.get(l.name)!;
      const total = row.open + row.donePeriod;
      const pct = total ? Math.round((row.donePeriod / total) * 100) : row.done > 0 ? 100 : 0;
      return { name: l.name, color: store.colorOf(l.name), icon: store.iconOf(l.name), open: row.open, done: row.done, donePeriod: row.donePeriod, pct };
    })
    .filter((l) => !opts.hideEmptyLists || l.open + l.done > 0);
  const tagCounts = new Map<string, number>();
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
  for (const x of breakdown) {
    for (const tag of deepTags(x.task)) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    weekdayCounts[weekdayIndex(date(x.day))]++;
  }
  const sortedTags = spelled(store, tagCounts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const tagMax = sortedTags[0]?.[1] || 1;
  const tags = sortedTags.slice(0, 8).map(([tag, count]) => ({ tag, count, width: Math.round((count / tagMax) * 100) }));
  const contexts = contextRows(store, breakdown.map((x) => x.task));
  const dayMax = Math.max(1, ...weekdayCounts);
  const weekdays = weekdayCounts.map((count, day) => ({ day, label: weekdayName(day), count, width: Math.round((count / dayMax) * 100) }));

  // Completed log
  const sel = opts.selection ?? null;
  const logged = periodDone
    .filter((x) => !sel || (sel.kind === "weekday" ? weekdayIndex(date(x.day)) === sel.day : x.day >= sel.start && x.day <= sel.end))
    .map((x, i) => ({ ...x, i }))
    .sort((a, b) => b.day.localeCompare(a.day) || a.i - b.i);
  const longLabels = period.kind === "year" || period.kind === "custom";
  const log: StatsLogDay[] = [];
  for (const x of logged.slice(0, opts.logLimit ?? 50)) {
    let day = log.at(-1);
    if (!day || day.date !== x.day) {
      const dObj = parseDate(x.day);
      day = { date: x.day, label: `${longLabels ? x.day : x.day.slice(5)} ${dObj ? weekdayShort(dObj.getDay()) : ""}`, items: [] };
      log.push(day);
    }
    day.items.push({ id: x.task.id, title: x.task.title, color: store.colorOf(x.list) });
  }

  return {
    now,
    subtitle: tr("stats.subtitle", { now, weekday, avg30, totalDone }),
    kpis,
    quadrants,
    period,
    periodLabel: periodLabel(period),
    current,
    canShowPrevious,
    summary: parts.join(" · "),
    activeDays,
    bars,
    heatmap,
    lists,
    breakdownDone: breakdown.length,
    tags,
    moreTags: Math.max(0, sortedTags.length - 8),
    contexts,
    weekdays,
    log,
    logTotal: logged.length,
    records,
  };
}

// ---------- Reports ----------

/**
 * "Working on" (open top-level tasks whose status has the type In progress) and "Waiting" (open top-level tasks with a
 * status of the type Waiting/Blocked or a waiting field) of the reports, each written with its box; a group without
 * tasks is left out. Returns the tasks listed, which the other open groups of the report leave out
 */
// @tg: implements:: [[openspec:statistics-and-reports#Working on and waiting in reports]]
function pushWorkingAndWaiting(store: StatsStore, lines: string[]): Set<TaskNode> {
  const working: { list: string; t: TaskNode }[] = [];
  const waiting: { list: string; t: TaskNode }[] = [];
  for (const l of store.lists) {
    for (const t of l.tasks) {
      if (!isOpenStatus(t.status)) continue;
      const type = statusTypeOf(t.status);
      if (type === "in-progress") working.push({ list: l.name, t });
      else if (type === "waiting" || isWaiting(t)) waiting.push({ list: l.name, t });
    }
  }
  const listed = new Set<TaskNode>();
  for (const [heading, items] of [
    [tr("stats.workingOnHeading"), working],
    [tr("stats.waitingHeading"), waiting],
  ] as const) {
    if (!items.length) continue;
    lines.push("", heading);
    for (const x of items) {
      lines.push(`- [${x.t.status}] [${x.list}] ${x.t.title}`);
      listed.add(x.t);
    }
  }
  return listed;
}

// @tg: implements:: [[openspec:statistics-and-reports#Daily report]]
// @tg: implements:: [[openspec:statistics-and-reports#Focused time in reports]] {confidence: partial}
export function buildDailyMarkdownReport(store: StatsStore): string {
  const now = today();
  const nowDate = parseDateOrToday(now);
  const tomorrow = fmtDate(addDays(nowDate, 1));
  const doneToday: { list: string; t: TaskNode }[] = [];
  const openToday: { list: string; t: TaskNode }[] = [];
  const nextTomorrow: { list: string; t: TaskNode }[] = [];

  for (const l of store.lists) {
    for (const t of l.tasks) {
      if (isCompletedStatus(t.status) && completionDay(t) === now) doneToday.push({ list: l.name, t });
      else if (isOpenStatus(t.status) && (planDate(t) ?? "9999") <= now) openToday.push({ list: l.name, t });
      else if (isOpenStatus(t.status) && planDate(t) === tomorrow) nextTomorrow.push({ list: l.name, t });
    }
  }

  const lines: string[] = [
    tr("stats.dailyReport", { now, weekday: weekdayShort(nowDate.getDay()) }),
    "",
    tr("stats.dailySummary", { done: doneToday.length, open: openToday.length }) + focusedSuffix(store, now, now),
    "",
    tr("stats.dailyDoneHeading"),
  ];
  if (!doneToday.length) lines.push(tr("stats.dailyNoneDone"));
  else for (const x of doneToday) lines.push(`- [x] [${x.list}] ${x.t.title}${spentSuffix(x.t)}`);

  const grouped = pushWorkingAndWaiting(store, lines);
  const rest = openToday.filter((x) => !grouped.has(x.t));
  lines.push("", tr("stats.dailyOpenHeading"));
  if (!rest.length) lines.push(tr("stats.dailyAllCleared"));
  else {
    for (const x of rest) {
      const flag = x.t.important && x.t.urgent ? tr("stats.flagImportantUrgent") : x.t.important ? tr("stats.flagImportant") : "";
      lines.push(`- [${x.t.status}] [${x.list}] ${x.t.title}${flag}`);
    }
  }

  lines.push("", tr("stats.dailyTomorrowHeading", { tomorrow }));
  if (!nextTomorrow.length) lines.push(tr("stats.nothingScheduled"));
  else for (const x of nextTomorrow) lines.push(`- [${x.t.status}] [${x.list}] ${x.t.title}${x.t.time ? ` ${x.t.time}` : ""}`);

  return lines.join("\n");
}

/** The report of the week that holds `day` (default: this week) */
// @tg: implements:: [[openspec:task-operations#Deadline-only tasks]]
// @tg: implements:: [[openspec:statistics-and-reports#Weekly report]]
// @tg: implements:: [[openspec:statistics-and-reports#Focused time in reports]] {confidence: partial}
export function buildWeeklyMarkdownReport(store: StatsStore, day?: string): string {
  const now = today();
  const dayDate = parseDateOrToday(day);
  const weekStartDate = startOfWeek(dayDate);
  const weekStart = fmtDate(weekStartDate);
  const weekEnd = fmtDate(addDays(weekStartDate, 6));
  const nextWeekEnd = fmtDate(addDays(weekStartDate, 13));

  const doneByList = new Map<string, { t: TaskNode; day: string }[]>();
  const nextWeekPlan: { list: string; t: TaskNode }[] = [];
  let totalDone = 0;

  for (const l of store.lists) {
    for (const t of l.tasks) {
      const day = completionDay(t);
      if (day && day >= weekStart && day <= weekEnd && day <= now) {
        if (!doneByList.has(l.name)) doneByList.set(l.name, []);
        doneByList.get(l.name)?.push({ t, day });
        totalDone++;
      } else if (isOpenStatus(t.status) && (planDate(t) ?? "") > weekEnd && (planDate(t) ?? "") <= nextWeekEnd) {
        nextWeekPlan.push({ list: l.name, t });
      }
    }
  }

  const lines: string[] = [
    tr("stats.weeklyReport", { weekStart, weekEnd }),
    "",
    tr("stats.weeklySummary", { totalDone, planned: nextWeekPlan.length }) + focusedSuffix(store, weekStart, weekEnd),
    "",
    tr("stats.weeklyDoneHeading"),
  ];
  if (!totalDone) {
    lines.push(tr("stats.weeklyNoneDone"));
  } else {
    for (const [listName, items] of doneByList.entries()) {
      lines.push(tr("stats.reportListHeading", { listName, n: items.length }));
      for (const x of items) lines.push(tr("stats.weeklyDoneItem", { title: x.t.title, completedAt: x.day }) + spentSuffix(x.t));
    }
  }

  const grouped = pushWorkingAndWaiting(store, lines);
  const plan = nextWeekPlan.filter((x) => !grouped.has(x.t));
  lines.push("", tr("stats.weeklyNextHeading"));
  if (!plan.length) lines.push(tr("stats.nothingScheduled"));
  else for (const x of plan) lines.push(tr("stats.nextWeekItem", { list: x.list, title: x.t.title, due: planDate(x.t) }));

  return lines.join("\n");
}

// @tg: implements:: [[openspec:statistics-and-reports#Monthly report]]
// @tg: implements:: [[openspec:statistics-and-reports#Focused time in reports]] {confidence: partial}
export function buildMonthlyMarkdownReport(store: StatsStore, year: number, monthIndex: number): string {
  const prefix = `${year}-${pad(monthIndex + 1)}-`;
  const doneByList = new Map<string, { t: TaskNode; day: string }[]>();
  const activeDates = new Set<string>();
  let totalDone = 0;

  for (const l of store.lists) {
    for (const t of l.tasks) {
      const day = completionDay(t);
      if (day && day.startsWith(prefix)) {
        if (!doneByList.has(l.name)) doneByList.set(l.name, []);
        doneByList.get(l.name)?.push({ t, day });
        activeDates.add(day);
        totalDone++;
      }
    }
  }

  const lines: string[] = [
    tr("stats.monthlyReport", { month: fmtMonth(year, monthIndex) }),
    "",
    tr("stats.monthlySummary", { totalDone, size: activeDates.size }) + focusedSuffix(store, `${prefix}01`, `${prefix}31`),
    "",
    tr("stats.monthlyDoneHeading"),
  ];

  if (!totalDone) {
    lines.push(tr("stats.monthlyNoneDone"));
  } else {
    for (const [listName, items] of doneByList.entries()) {
      items.sort((a, b) => a.day.localeCompare(b.day));
      lines.push(tr("stats.reportListHeading", { listName, n: items.length }));
      for (const x of items) lines.push(tr("stats.monthlyDoneItem", { title: x.t.title, d: x.day }) + spentSuffix(x.t));
    }
  }
  return lines.join("\n");
}

/** The "Focused time" card: today, this week against last week, and the last 30 days per list and per tag */
export interface FocusStats {
  today: string;
  thisWeek: string;
  lastWeek: string;
  /** Lists, longest first */
  lists: { name: string; time: string; minutes: number }[];
  /** Tags, longest first; `tag` null for sessions without tags ("No tag") */
  tags: { tag: string | null; time: string; minutes: number }[];
}

/**
 * The figures of the "Focused time" card from the focus log, as of `now`; null while the log holds no session. A tag
 * has the spelling of the tasks in `lists`, or its most used one in the log when no task has it
 */
// @tg: implements:: [[openspec:statistics-and-reports#Focused time in statistics]]
export function computeFocusStats(entries: readonly FocusEntry[], now = today(), lists: readonly { tasks: TaskNode[] }[] = []): FocusStats | null {
  if (!entries.length) return null;
  const nowDate = parseDateOrToday(now);
  const weekStartDate = startOfWeek(nowDate);
  const weekStart = fmtDate(weekStartDate);
  const lastWeekStart = fmtDate(addDays(weekStartDate, -7));
  const lastWeekEnd = fmtDate(addDays(weekStartDate, -1));
  const cutoff30 = fmtDate(addDays(nowDate, -29));
  const byList = new Map<string, number>();
  const byTag = new Map<string | null, number>();
  for (const e of entries) {
    if (e.date < cutoff30 || e.date > now) continue;
    byList.set(e.list, (byList.get(e.list) || 0) + e.minutes);
    for (const tag of e.tags.length ? new Set(e.tags.map(tagKey)) : [null]) byTag.set(tag, (byTag.get(tag) || 0) + e.minutes);
  }
  const ranked = <K>(m: Map<K, number>) =>
    [...m.entries()].sort((a, b) => b[1] - a[1] || String(a[0] ?? "").localeCompare(String(b[0] ?? ""), "zh"));
  const fmt = (m: number) => formatDuration(m);
  const inTasks = tagSpellings(tagsOfLists(lists));
  const inLog = tagSpellings(entries.flatMap((e) => e.tags));
  const shown = (key: string) => inTasks.get(key) ?? inLog.get(key) ?? key;
  return {
    today: fmt(focusedMinutes(entries, (d) => d === now)),
    thisWeek: fmt(focusedMinutes(entries, (d) => d >= weekStart && d <= now)),
    lastWeek: fmt(focusedMinutes(entries, (d) => d >= lastWeekStart && d <= lastWeekEnd)),
    lists: ranked(byList).map(([name, minutes]) => ({ name, minutes, time: fmt(minutes) })),
    tags: ranked(byTag).map(([key, minutes]) => ({ tag: key === null ? null : shown(key), minutes, time: fmt(minutes) })),
  };
}

/**
 * Markdown summary of a year: totals, active days, failed tasks, the longest streak, the best day and month, and the
 * completed tasks per month, list, tag and weekday. Lists no single tasks and always counts repeating tasks
 */
// @tg: implements:: [[openspec:statistics-and-reports#Year in review]]
export function buildYearReviewMarkdown(store: StatsStore, year: number, now = today()): string {
  const start = `${year}-01-01`;
  const end = `${year}-12-31` < now ? `${year}-12-31` : now;
  const byDay = new Map<string, number>();
  const byList = new Map<string, number>();
  const tagCounts = new Map<string, number>();
  const byMonth = Array<number>(12).fill(0);
  const byWeekday = Array<number>(7).fill(0);
  let done = 0;
  let failed = 0;

  for (const l of store.lists) {
    for (const t of l.tasks) {
      if (isFailedStatus(t.status)) {
        if (t.completedAt && t.completedAt >= start && t.completedAt <= end) failed++;
        continue;
      }
      const day = completionDay(t);
      if (!day || day < start || day > end) continue;
      done++;
      byDay.set(day, (byDay.get(day) || 0) + 1);
      byList.set(l.name, (byList.get(l.name) || 0) + 1);
      for (const tag of deepTags(t)) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      const d = date(day);
      byMonth[d.getMonth()]++;
      byWeekday[weekdayIndex(d)]++;
    }
  }

  const lines = [tr("stats.yearReview", { year }), "", tr("stats.yearSummary", { done, active: byDay.size, failed })];
  if (!done) {
    lines.push(tr("stats.yearNoneDone"));
    return lines.join("\n");
  }

  // Longest run of consecutive days, the earliest on a tie
  const days = [...byDay.keys()].sort();
  let best = { len: 0, from: "", to: "" };
  let run = { len: 0, from: "", to: "" };
  for (const d of days) {
    run = run.len && diffDays(run.to, d) === 1 ? { len: run.len + 1, from: run.from, to: d } : { len: 1, from: d, to: d };
    if (run.len > best.len) best = run;
  }
  let bestDay = days[0];
  for (const d of days) if (byDay.get(d)! > byDay.get(bestDay)!) bestDay = d;
  let bestMonth = 0;
  byMonth.forEach((n, m) => {
    if (n > byMonth[bestMonth]) bestMonth = m;
  });
  lines.push(
    tr("stats.yearStreak", { count: best.len, from: best.from, to: best.to }),
    tr("stats.yearBestDay", { day: bestDay, count: byDay.get(bestDay) }),
    tr("stats.yearBestMonth", { month: fmtMonth(year, bestMonth), count: byMonth[bestMonth] })
  );

  const nowDate = date(now);
  const lastMonth = year < nowDate.getFullYear() ? 11 : year > nowDate.getFullYear() ? -1 : nowDate.getMonth();
  lines.push("", tr("stats.yearByMonthHeading"));
  for (let m = 0; m <= lastMonth; m++) lines.push(`- ${fmtMonth(year, m)}: ${byMonth[m]}`);

  lines.push("", tr("stats.yearByListHeading"));
  const listOrder = store.lists.map((l) => l.name);
  for (const [name, n] of [...byList].sort((a, b) => b[1] - a[1] || listOrder.indexOf(a[0]) - listOrder.indexOf(b[0])))
    lines.push(tr("stats.yearListItem", { name, n }));

  lines.push("", tr("stats.yearTagsHeading"));
  const topTags = spelled(store, tagCounts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
  if (!topTags.length) lines.push(tr("stats.yearNoTags"));
  for (const [tag, n] of topTags) lines.push(`- #${tag}: ${n}`);

  lines.push("", tr("stats.yearByWeekdayHeading"));
  byWeekday.forEach((n, i) => lines.push(`- ${weekdayName(i)}: ${n}`));
  return lines.join("\n");
}
