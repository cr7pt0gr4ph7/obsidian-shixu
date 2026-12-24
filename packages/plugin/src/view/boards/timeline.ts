// Helpers of the timeline, the board layout of "My day" and "My week" (day columns).
// Which tasks go into the "All day" strip, which into which hour, and which become multi-day bars
import { pad } from "@quiet-tasks/utilities/dates";
import { taskCoversDate } from "@quiet-tasks/task-parser/taskDates";
import type { TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
import type { DayEvent } from "#obsidian-plugin/calendar/days";

/** A day column of the timeline: its date, heading, open count and tasks (filtered and in display order) */
export type TimelineDay = { d: string; isToday: boolean; title: string; open: number; rows: TaskHit[]; events?: DayEvent[] };

/** First and last hour row of a timeline: earlier and later times are shown in them */
export const FIRST_HOUR = 7;
export const LAST_HOUR = 23;

/** The hour row a task time ("HH:MM") is shown in, clamped to FIRST_HOUR and LAST_HOUR */
// @tg: implements:: [[openspec:planning-boards#Timeline hours]]
export function timelineHour(time: string): number {
  const h = Number.parseInt(time.split(":")[0], 10);
  if (Number.isNaN(h)) return FIRST_HOUR;
  return Math.max(FIRST_HOUR, Math.min(LAST_HOUR, h));
}

export interface HourRow<T> {
  h: number;
  /** "HH:00" */
  label: string;
  /** The tasks shown in this hour, earliest first */
  items: T[];
}

/**
 * Split the tasks of one day into those without a time (in the given order) and the hour rows from FIRST_HOUR to
 * LAST_HOUR with the tasks shown in each, earliest first
 */
// @tg: implements:: [[openspec:planning-boards#Timeline hours]]
export function placeInHours<T extends { task: TaskNode }>(rows: T[]): { untimed: T[]; hours: HourRow<T>[] } {
  const untimed: T[] = [];
  const byHour = new Map<number, T[]>();
  for (const r of rows) {
    if (!r.task.time) {
      untimed.push(r);
      continue;
    }
    const h = timelineHour(r.task.time);
    const list = byHour.get(h);
    if (list) list.push(r);
    else byHour.set(h, [r]);
  }
  const hours: HourRow<T>[] = [];
  for (let h = FIRST_HOUR; h <= LAST_HOUR; h++) {
    const items = byHour.get(h) ?? [];
    // Stable: tasks at the same minute keep the given order
    items.sort((a, b) => (a.task.time || "").localeCompare(b.task.time || ""));
    hours.push({ h, label: `${pad(h)}:00`, items });
  }
  return { untimed, hours };
}

/** Whether a task spans several days (a start date before its date) */
export function isMultiDay(t: TaskNode): boolean {
  return !!(t.startDate && t.due && t.startDate < t.due);
}

/** A multi-day task without a time, shown once as a bar across the columns of its days */
export interface TimelineBar<T> {
  row: T;
  /** Index of the first and last column the bar spans */
  first: number;
  last: number;
  /** The bar's line in the strip, from 0 */
  lane: number;
  /** The task starts before the first column / ends after the last one */
  before: boolean;
  after: boolean;
}

export interface TimelineColumn<T> {
  d: string;
  /** Tasks without a time that are not bars, in the given order */
  chips: T[];
  hours: HourRow<T>[];
}

/**
 * Place the tasks of the shown days (`days[i].rows`, each in display order) in the timeline: untimed multi-day tasks
 * become bars (on the days they cover; an overdue one on today outside its range stays a chip there), the other
 * untimed tasks chips, timed tasks events in their hours (a timed multi-day task in each of its days)
 */
// @tg: implements:: [[openspec:planning-boards#All-day strip]]
// @tg: implements:: [[openspec:planning-boards#Multi-day bars]]
export function buildTimeline<T extends { task: TaskNode }>(days: { d: string; rows: T[] }[]): { columns: TimelineColumn<T>[]; bars: TimelineBar<T>[]; lanes: number } {
  const spans = new Map<string, { row: T; first: number; last: number }>();
  const columns = days.map((day, i) => {
    const { untimed, hours } = placeInHours(day.rows);
    const chips: T[] = [];
    for (const r of untimed) {
      if (isMultiDay(r.task) && taskCoversDate(r.task, day.d)) {
        const s = spans.get(r.task.id);
        if (s) s.last = i;
        else spans.set(r.task.id, { row: r, first: i, last: i });
      } else chips.push(r);
    }
    return { d: day.d, chips, hours };
  });
  // Greedy lanes: bars in order of their first column (then of appearance) take the first lane that is free there
  const laneEnds: number[] = [];
  const firstDay = days[0]?.d ?? "";
  const lastDay = days[days.length - 1]?.d ?? "";
  const bars = [...spans.values()]
    .sort((a, b) => a.first - b.first)
    .map((s) => {
      let lane = laneEnds.findIndex((end) => end < s.first);
      if (lane < 0) lane = laneEnds.length;
      laneEnds[lane] = s.last;
      const t = s.row.task;
      return { ...s, lane, before: (t.startDate ?? "") < firstDay, after: (t.due ?? "") > lastDay };
    });
  return { columns, bars, lanes: laneEnds.length };
}

/** Chips a day's column of the strip shows before "+n more" while there is more than one column and it is not expanded */
export const STRIP_CHIP_LIMIT = 3;
