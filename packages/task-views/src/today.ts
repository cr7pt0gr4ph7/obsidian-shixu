// Today's tasks as "My day" counts them, as plain functions over the store and the settings: used by the day boards,
// the Today panel and the status bar item, so that all three agree on what is on a day.
import { addDays, fmtDate, parseDate, parseDateOrToday, diffDays } from "@quiet-tasks/utilities/dates";
import { fmtMonthDay, weekdayShort } from "./dateLabels";
import { tr } from "@quiet-tasks/i18n";
import { matchesChoice, validChoice, type ContextSettings } from "./contexts";
import type { TaskViewSettings } from "./settings";
import { closedOnDate, isDayOffTask, isOnDate, lastPlannedDay, planDate } from "@quiet-tasks/task-parser/taskDates";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import { smartSort, sortByDayOrder, type SortMode } from "./order";
import { isCompletedStatus, isDueStatus, isFailedStatus, isOpenStatus } from "@quiet-tasks/task-parser/statuses";

export interface DayRow {
  list: ListInfo;
  task: TaskNode;
}

/**
 * All top-level tasks of a given day: those planned for it and those completed or failed on it (today additionally includes overdue open tasks, except day-off tasks of
 * `dayOffTag`), unaffected by search and "hide completed". With `skipShelved` (My day, My week, the Today panel),
 * shelved tasks are left out.
 */
// @tg: implements:: [[openspec:planning-boards#Tasks on a day]]
export function rowsOnDay(lists: readonly ListInfo[], d: string, isToday: boolean, skipShelved = false, dayOffTag = ""): DayRow[] {
  const rows: DayRow[] = [];
  for (const l of lists) {
    for (const t of l.tasks) {
      if (skipShelved && t.shelved) continue;
      if (isOnDate(t, d)) rows.push({ list: l, task: t });
      else if (isToday && (planDate(t) ?? d) < d && isDueStatus(t.status) && !isDayOffTask(t, dayOffTag)) rows.push({ list: l, task: t });
    }
  }
  return rows;
}

/**
 * Where a day's completed and failed tasks are listed in its card: `earlier` was planned before the day and closed on
 * it, `day` was closed on the day it was planned for or ahead of its plan, `other` was planned for the day and closed
 * on another one
 */
export type DoneArea = "earlier" | "day" | "other";

/** The area of day `d` a task on that day belongs to; null for an open task */
// @tg: implements:: [[openspec:planning-boards#Completed tasks of a day]]
export function doneArea(t: TaskNode, d: string): DoneArea | null {
  if (isOpenStatus(t.status)) return null;
  if (!closedOnDate(t, d)) return t.completedAt ? "other" : "day";
  return (lastPlannedDay(t) ?? d) < d ? "earlier" : "day";
}

/**
 * The completed and failed tasks among the rows of day `d` in their areas, each in the given order. Areas without tasks
 * are left out; `titled` tells whether the areas need headings: not while every task is in `day`
 */
// @tg: implements:: [[openspec:planning-boards#Completed tasks of a day]]
export function doneAreas<T extends { task: TaskNode }>(rows: readonly T[], d: string): { titled: boolean; areas: { area: DoneArea; rows: T[] }[] } {
  const areas = (["earlier", "day", "other"] as const).map((area) => ({ area, rows: rows.filter((r) => doneArea(r.task, d) === area) })).filter((a) => a.rows.length);
  return { titled: areas.some((a) => a.area !== "day"), areas };
}

/** The heading of an area of completed tasks */
export function doneAreaTitle(area: DoneArea): string {
  return area === "earlier" ? tr("common.doneEarlierPlan") : area === "day" ? tr("common.doneThisDay") : tr("common.doneOtherDay");
}

/** What the tooltip of an area's heading says about the tasks in it */
export function doneAreaHint(area: DoneArea): string {
  return area === "earlier" ? tr("common.doneEarlierPlanHint") : area === "day" ? tr("common.doneThisDayHint") : tr("common.doneOtherDayHint");
}

/**
 * The tooltip of a closed task's icon on day `d`: the day it was planned for in the area `earlier`, the day it was
 * closed in the others; null for an open task and for one without a completion date
 */
// @tg: implements:: [[openspec:planning-boards#Completed tasks of a day]]
export function doneIconHint(t: TaskNode, d: string): string | null {
  const area = doneArea(t, d);
  const day = area === "earlier" ? lastPlannedDay(t) : area ? t.completedAt : null;
  if (!day) return null;
  const parsed = parseDate(day);
  const date = parsed ? `${day} ${weekdayShort(parsed.getDay())}` : day;
  if (area === "earlier") return tr("common.originallyPlannedFor", { date });
  return isFailedStatus(t.status) ? tr("common.failedOnDate", { date }) : tr("common.completedOnDate", { date });
}

/** The sort mode the settings choose */
export function sortModeOf(settings: Pick<TaskViewSettings, "sortMode">): SortMode {
  const m = settings.sortMode;
  return m === "time" || m === "manual" ? m : "smart";
}

/** The rows of a day card in display order: the shared day order in "Manual", otherwise the sort mode */
export function sortForDay<T extends { task: TaskNode }>(rows: T[], mode: SortMode): T[] {
  return mode === "manual" ? sortByDayOrder(rows) : smartSort(rows, mode);
}

/** Whether a top-level task passes the choice in "My contexts" the settings hold */
export function contextFilter(settings: ContextSettings): (t: TaskNode) => boolean {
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

/** What a day's tasks amount to, without day-off tasks (markers of a free day, not work) */
export interface DayCounts {
  /** Completed tasks */
  done: number;
  /** Failed tasks */
  failed: number;
  /** Open tasks that end on the day or before it: they keep the day open */
  openEnds: number;
  /** Open multi-day tasks whose date is after the day: they don't keep the day open before their last day */
  openContinues: number;
}

/** Counts of the rows of day `d` (see `DayCounts`); `dayOffTag` is the day-off tag of the settings */
// @tg: implements:: [[openspec:planning-boards#Day progress bar]]
// @tg: implements:: [[openspec:planning-boards#Days off]]
export function dayCounts(rows: Iterable<{ task: TaskNode }>, d: string, dayOffTag: string): DayCounts {
  const out: DayCounts = { done: 0, failed: 0, openEnds: 0, openContinues: 0 };
  for (const { task: t } of rows) {
    if (isDayOffTask(t, dayOffTag)) continue;
    if (isCompletedStatus(t.status)) out.done++;
    else if (isFailedStatus(t.status)) out.failed++;
    else if (t.startDate && t.due && t.due > d) out.openContinues++;
    else out.openEnds++;
  }
  return out;
}

/** The number in the heading of a day card and the badge of "My day": every open task but the day-off tasks */
// @tg: implements:: [[openspec:planning-boards#Day cards]]
// @tg: implements:: [[openspec:sidebar#Section counts]]
// @tg: implements:: [[decisions#The number of a day counts all open tasks]]
export function dayOpenCount(rows: readonly DayRow[], dayOffTag: string): number {
  return rows.filter((r) => isOpenStatus(r.task.status) && !isDayOffTask(r.task, dayOffTag)).length;
}

/**
 * The counts of a day's progress bar: completed tasks out of the completed ones and the open ones that end on the day
 * and can be worked on (`isActionable`); failed, blocked and waiting tasks, open multi-day tasks that continue after the
 * day and day-off tasks are left out. `open` is every open task of the day but the day-off tasks.
 */
// @tg: implements:: [[openspec:planning-boards#Day progress bar]]
// @tg: implements:: [[decisions#The number of a day counts all open tasks]]
export function dayProgress(rows: readonly DayRow[], d: string, dayOffTag: string, isActionable: (t: TaskNode) => boolean): DayProgress {
  const { done, openEnds } = dayCounts(
    rows.filter((r) => !isOpenStatus(r.task.status) || isActionable(r.task)),
    d,
    dayOffTag
  );
  const total = done + openEnds;
  return { done, total, open: dayOpenCount(rows, dayOffTag), pct: total ? Math.round((done / total) * 100) : 0 };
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
export function todaySummary(lists: readonly ListInfo[], settings: Pick<TaskViewSettings, "sortMode" | "contexts" | "activeContext" | "dayOffTag">, todayStr: string, now: string, isActionable: (t: TaskNode) => boolean): TodaySummary {
  const inContext = contextFilter(settings);
  const dayOffTag = settings.dayOffTag || "";
  const rows = rowsOnDay(lists, todayStr, true, true, dayOffTag).filter((r) => inContext(r.task));
  const progress = dayProgress(rows, todayStr, dayOffTag, isActionable);
  const timed = sortForDay(
    rows.filter((r) => isOpenStatus(r.task.status) && r.task.time && r.task.time >= now),
    sortModeOf(settings)
  );
  let next: TodaySummary["next"] = null;
  for (const r of timed) if (!next || r.task.time! < next.time) next = { time: r.task.time!, title: linkText(r.task.title) };
  let overdue = 0;
  for (const l of lists) {
    for (const t of l.tasks) if (isDueStatus(t.status) && !t.shelved && (planDate(t) ?? todayStr) < todayStr && inContext(t) && !isDayOffTask(t, dayOffTag)) overdue++;
  }
  return { progress, next, overdue, tooltip: progressTooltip(dayTitle(todayStr, todayStr), progress) };
}

/** Longest title the status bar item names */
export const STATUS_TITLE_MAX = 24;

/** The text of the status bar item: the parts that have something to say, or null when none has (the item is hidden) */
// @tg: implements:: [[openspec:status-bar#Today's progress in the status bar]]
export function statusBarText(s: TodaySummary): string | null {
  const { done, total, open } = s.progress;
  if (open === 0 && done > 0) return tr("statusBar.allDone", { done, total });
  const parts: string[] = [];
  if (total > 0) parts.push(tr("statusBar.progress", { done, total }));
  if (s.next) parts.push(`${s.next.time} ${cut(s.next.title, STATUS_TITLE_MAX)}`);
  if (s.overdue > 0) parts.push(tr("statusBar.overdue", { count: s.overdue }));
  return parts.join(" · ") || null;
}
