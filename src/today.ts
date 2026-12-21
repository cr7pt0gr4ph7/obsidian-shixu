// Today's tasks as "My day" counts them, as plain functions over the store and the settings: used by the day boards,
// the Today panel and the status bar item, so that all three agree on what is on a day.
import { addDays, fmtDate, fmtMonthDay, parseDateOrToday, weekdayShort, diffDays } from "./parser/dates";
import { tr } from "./i18n";
import { matchesChoice, validChoice } from "./contexts";
import type { ShixuSettings, SortMode } from "./settings";
import { smartSort, sortByDayOrder, taskCoversDate, type ListInfo, type TaskNode } from "./store";

export interface DayRow {
  list: ListInfo;
  task: TaskNode;
}

/**
 * All top-level tasks covering a given day (today additionally includes overdue open tasks), unaffected by search and
 * "hide completed". With `skipShelved` (My day, My week, the Today panel), shelved tasks are left out.
 */
// @tg: implements:: [[openspec:planning-boards#Tasks on a day]]
export function rowsOnDay(lists: readonly ListInfo[], d: string, isToday: boolean, skipShelved = false): DayRow[] {
  const rows: DayRow[] = [];
  for (const l of lists) {
    for (const t of l.tasks) {
      if (skipShelved && t.shelved) continue;
      if (taskCoversDate(t, d)) rows.push({ list: l, task: t });
      else if (isToday && t.due && t.due < d && t.status === " ") rows.push({ list: l, task: t });
    }
  }
  return rows;
}

/** The sort mode the settings choose */
export function sortModeOf(settings: Pick<ShixuSettings, "sortMode">): SortMode {
  const m = settings.sortMode;
  return m === "time" || m === "manual" ? m : "smart";
}

/** The rows of a day card in display order: the shared day order in "Manual", otherwise the sort mode */
export function sortForDay<T extends { task: TaskNode }>(rows: T[], mode: SortMode): T[] {
  return mode === "manual" ? sortByDayOrder(rows) : smartSort(rows, mode);
}

/** Whether a top-level task passes the choice in "My contexts" the settings hold */
export function contextFilter(settings: Pick<ShixuSettings, "activeContext" | "contexts">): (t: TaskNode) => boolean {
  const contexts = settings.contexts || [];
  const choice = validChoice(settings.activeContext, contexts);
  return (t) => matchesChoice(t, choice, contexts);
}

export interface DayProgress {
  done: number;
  total: number;
  open: number;
  pct: number;
}

/** The counts of a day's progress bar: completed tasks out of all tasks of the day, failed ones in the total */
// @tg: implements:: [[openspec:planning-boards#Day progress]]
export function dayProgress(rows: readonly DayRow[]): DayProgress {
  const done = rows.filter((r) => r.task.status === "x").length;
  const open = rows.filter((r) => r.task.status === " ").length;
  const total = rows.length;
  return { done, total, open, pct: total ? Math.round((done / total) * 100) : 0 };
}

/** The title of a day card: "Today · 12/21 Mon", "Tomorrow · …", "In 2 days · …" or just the date */
export function dayTitle(d: string, todayStr: string): string {
  const dateObj = parseDateOrToday(d);
  const dist = diffDays(todayStr, d);
  const rel = dist === 0 ? tr("common.today") : dist === 1 ? tr("common.tomorrow") : dist === 2 ? tr("common.in2Days") : "";
  const dayDate = `${fmtMonthDay(dateObj)} ${weekdayShort(dateObj.getDay())}`;
  return rel ? `${rel} · ${dayDate}` : dayDate;
}

/** The tooltip of a day's progress bar */
export function progressTooltip(title: string, p: DayProgress): string {
  return `${title} · ${tr("common.tasksCompleted", { done: p.done, count: p.total, pct: p.pct })}`;
}

/** The dates of `span` days starting at `start` */
export function daysFrom(start: string, span: number): string[] {
  const base = parseDateOrToday(start);
  return Array.from({ length: span }, (_, i) => fmtDate(addDays(base, i)));
}

/** A title with its `[[links]]` shown as their text */
export function linkText(title: string): string {
  return title.replace(/\[\[([^\]|]*)(?:\|([^\]]*))?\]\]/g, (_, target: string, alias?: string) => alias ?? target.replace(/#.*$/, ""));
}

/** Cut a text to `max` characters with an ellipsis */
export function cut(text: string, max: number): string {
  const chars = [...text];
  return chars.length > max ? chars.slice(0, max).join("").trimEnd() + "…" : text;
}

export interface TodaySummary {
  progress: DayProgress;
  /** The next open timed task of today whose time has not passed: its time and its title with links as text */
  next: { time: string; title: string } | null;
  /** Open tasks dated before today */
  overdue: number;
  /** The tooltip of the progress bar of "My day" */
  tooltip: string;
}

/**
 * What the status bar item shows: today's progress, the next timed task and the overdue tasks, counted as "My day"
 * counts them and narrowed by the chosen context. `now` is the local time as `HH:MM`.
 */
// @tg: implements:: [[openspec:status-bar#Today's progress in the status bar]]
// @tg: implements:: [[openspec:status-bar#Next timed task in the status bar]]
// @tg: implements:: [[openspec:status-bar#Overdue tasks in the status bar]]
export function todaySummary(lists: readonly ListInfo[], settings: ShixuSettings, todayStr: string, now: string): TodaySummary {
  const inContext = contextFilter(settings);
  const rows = rowsOnDay(lists, todayStr, true, true).filter((r) => inContext(r.task));
  const progress = dayProgress(rows);
  const timed = sortForDay(
    rows.filter((r) => r.task.status === " " && r.task.time && r.task.time >= now),
    sortModeOf(settings)
  );
  let next: TodaySummary["next"] = null;
  for (const r of timed) if (!next || r.task.time! < next.time) next = { time: r.task.time!, title: linkText(r.task.title) };
  let overdue = 0;
  for (const l of lists) {
    for (const t of l.tasks) if (t.status === " " && !t.shelved && t.due && t.due < todayStr && inContext(t)) overdue++;
  }
  return { progress, next, overdue, tooltip: progressTooltip(dayTitle(todayStr, todayStr), progress) };
}

/** Longest title the status bar item names */
export const STATUS_TITLE_MAX = 24;

/** The text of the status bar item, or null when today has no tasks (the item is hidden) */
// @tg: implements:: [[openspec:status-bar#Today's progress in the status bar]]
export function statusBarText(s: TodaySummary): string | null {
  const { done, total, open } = s.progress;
  if (!total) return null;
  if (open === 0 && done > 0) return tr("statusBar.allDone", { done, total });
  let text = tr("statusBar.progress", { done, total });
  if (s.next) text += ` · ${s.next.time} ${cut(s.next.title, STATUS_TITLE_MAX)}`;
  if (s.overdue > 0) text += ` · ${tr("statusBar.overdue", { count: s.overdue })}`;
  return text;
}
