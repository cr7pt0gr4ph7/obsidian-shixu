// What a task's dates mean: the day it is planned for, whether it is overdue, and days off
import { addDays, fmtDate, overdueDays, parseDate, today } from "@quiet-tasks/utilities/dates";
import type { TaskNode } from "./model";
import { isDueStatus, isFailedStatus, isOpenStatus } from "#task-parser/statuses";

/** Whether a task has a deadline but neither a date nor a start date: it is placed by its deadline */
// @tg: implements:: [[openspec:task-operations#Deadline-only tasks]]
export function isDeadlineOnly(t: TaskNode): boolean {
  return !t.due && !t.startDate && !!t.deadline;
}

/**
 * The day a completed or failed task without a date, a start date and a deadline is placed on: its completion date.
 * Null for every other task
 */
// @tg: implements:: [[openspec:planning-boards#Tasks on a day]]
// @tg: implements:: [[decisions#Completed tasks without a date sit on their completion date]]
export function undatedCompletionDay(t: Pick<TaskNode, "status" | "due" | "startDate" | "deadline" | "completedAt">): string | null {
  return !isOpenStatus(t.status) && !t.due && !t.startDate && !t.deadline ? t.completedAt || null : null;
}

/**
 * The day a task is planned by, for placing, sorting, filtering and counting it: its date, else the deadline of a
 * deadline-only task, else the completion date of a completed or failed task (see `undatedCompletionDay`). The deadline
 * of a task with a date or a start date never counts here.
 */
// @tg: implements:: [[openspec:task-operations#Deadline-only tasks]]
// @tg: implements:: [[decisions#Deadline-only tasks sit on their deadline]]
export function planDate(t: TaskNode): string | null {
  return t.due || (t.startDate ? null : t.deadline || undatedCompletionDay(t));
}

/** The last day a task is planned for: its `planDate`, or the start date of a task with only that */
export function lastPlannedDay(t: TaskNode): string | null {
  return planDate(t) || t.startDate;
}

/** Whether an open task's deadline is before `now`: it is overdue whatever its date is */
// @tg: implements:: [[openspec:task-operations#Overdue by deadline]]
export function deadlinePassed(t: TaskNode, now = today()): boolean {
  return isDueStatus(t.status) && !!t.deadline && t.deadline < now;
}

/** Whether a task is overdue: open, with its date or its deadline before `now` */
// @tg: implements:: [[openspec:task-operations#Overdue by deadline]]
export function isOverdue(t: TaskNode, now = today()): boolean {
  return (isDueStatus(t.status) && !!t.due && t.due < now) || deadlinePassed(t, now);
}

/**
 * Whether a task covers the given date (supports single-day tasks and multi-day tasks from 🛫 start to 📅 end; a completed
 * task without any of these dates is on its completion date)
 */
// @tg: implements:: [[openspec:planning-boards#Tasks on a day]]
export function taskCoversDate(t: TaskNode, dateStr: string): boolean {
  if (t.startDate && t.due && t.startDate <= t.due) {
    return dateStr >= t.startDate && dateStr <= t.due;
  }
  if (t.due) return t.due === dateStr;
  if (t.startDate) return t.startDate === dateStr;
  if (t.deadline) return t.deadline === dateStr;
  return undatedCompletionDay(t) === dateStr;
}

/** Whether a task is completed or failed with the completion date `dateStr` */
export function closedOnDate(t: TaskNode, dateStr: string): boolean {
  return !isOpenStatus(t.status) && t.completedAt === dateStr;
}

/**
 * Whether a task belongs to the given day: it is planned for it (`taskCoversDate`), or it was completed or failed on it.
 * This is what the boards list; the filters for a day ask for the planned day alone
 */
// @tg: implements:: [[openspec:planning-boards#Tasks on a day]]
// @tg: implements:: [[decisions#Closed tasks show on their planned day and their completion day]]
export function isOnDate(t: TaskNode, dateStr: string): boolean {
  return taskCoversDate(t, dateStr) || closedOnDate(t, dateStr);
}

/**
 * Whether a top-level task is a day-off task: it has exactly the day-off tag (compared like Obsidian compares tags, without
 * case; sub-tags don't match), is open or completed and has a date. Without a tag (`""`), no task is one.
 */
// @tg: implements:: [[openspec:planning-boards#Days off]]
export function isDayOffTask(t: TaskNode, dayOffTag: string): boolean {
  if (!dayOffTag || isFailedStatus(t.status) || (!t.due && !t.startDate)) return false;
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

/** Whether a task is unscheduled: it has neither a date (📅/⏳), a start date (🛫) nor a deadline (🗓️), completed or not */
// @tg: implements:: [[openspec:unscheduled-board#Unscheduled board]]
// @tg: implements:: [[openspec:matrix-board#Dated and undated filter]]
// @tg: implements:: [[openspec:sidebar#Section counts]]
export function isUnscheduled(t: TaskNode): boolean {
  return !t.due && !t.startDate && !t.deadline;
}
