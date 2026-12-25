// What an edit, a quick date, a drop on a day or "Duplicate" does to a single task
import { copyLinks } from "@quiet-tasks/task-parser/taskLinks";
import { addDays, diffDays, fmtDate, pad, parseDate, today } from "@quiet-tasks/utilities/dates";
import { dropPlaceholders } from "@quiet-tasks/task-parser/text/placeholders";
import { closedOnDate, isOnDate, isUnscheduled, taskCoversDate } from "@quiet-tasks/task-parser/taskDates";
import { nextUid, type TaskNode } from "@quiet-tasks/task-parser/model";
import { isCompletedStatus, isOpenStatus, openBox } from "@quiet-tasks/task-parser/statuses";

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

export const FAKE_REPEAT_NAMES = new Set(["每天", "工作日", "每个工作日", "每周", "每月", "每年", "自定义"]);

/**
 * Give a task the date `dateStr` (a drop on a day, a quick date, "Today"/"Tomorrow"): later dates add to its postponed
 * counter, today, an earlier date or a first date reset it, and a shelved task comes off the shelf
 */
export function rescheduleTask(t: TaskNode, dateStr: string) {
  dropProposedTime(t, dateStr);
  if (t.shelved && t.due === dateStr) {
    t.shelved = false;
  } else if (t.due && dateStr > t.due) {
    t.postponed = (t.postponed || 0) + Math.max(0, diffDays(t.due, dateStr));
  } else {
    t.postponed = 0;
  }
  t.due = dateStr;
  t.shelved = false;
}

/**
 * What a drop on the day `dateStr` does to a task. An open one is rescheduled. A completed or failed one has no plan
 * left to move: it gets the day as its completion date, and as its date too (a multi-day task keeps its length) so that
 * it moves there from its planned day too; one without any date is listed on its completion date and gets no other.
 * `byCompletion`: only the completion date changes ("My month"). Otherwise nothing changes on a day the task is on
 * already, by its plan or its completion date. Returns false when it can't go there: no task was completed after today
 */
// @tg: implements:: [[openspec:task-operations#Dropping a completed task on a day]]
export function dropOnDate(t: TaskNode, dateStr: string, byCompletion = false): void | false {
  if (isOpenStatus(t.status)) {
    if (t.due !== dateStr || t.shelved) rescheduleTask(t, dateStr);
    return;
  }
  const completionOnly = byCompletion && isCompletedStatus(t.status);
  if (completionOnly ? t.completedAt === dateStr : isOnDate(t, dateStr) && !t.shelved) return;
  if (dateStr > today()) return false;
  if (!completionOnly) {
    if (t.startDate && t.due) t.startDate = shiftDay(t.startDate, diffDays(t.due, dateStr));
    else if (t.startDate) t.startDate = dateStr;
    if (t.due || (!t.startDate && !isUnscheduled(t))) t.due = dateStr;
    t.shelved = false;
  }
  t.completedAt = dateStr;
}

const shiftDay = (d: string, n: number) => fmtDate(addDays(parseDate(d) ?? new Date(), n));

/**
 * What a drop at the hour `hour` of the day `dateStr` does to a task, see `TaskStore.dropInTimeline`. Returns false
 * when it can't go there: a completed task on a later day. A completed task without any date is there by its completion
 * date, which is the only one that moves; one that is there by its completion date alone keeps its planned dates
 */
export function dropAtHour(t: TaskNode, dateStr: string, hour: number | null | "keep", fromDay: string | null): void | false {
  let due = dateStr;
  let start = t.startDate;
  if (t.startDate && t.due && t.startDate < t.due) {
    const inRange = !!fromDay && fromDay >= t.startDate && fromDay <= t.due;
    const n = inRange ? diffDays(fromDay!, dateStr) : diffDays(t.due, dateStr);
    due = shiftDay(t.due, n);
    start = shiftDay(t.startDate, n);
  }
  const closed = !isOpenStatus(t.status);
  // A new time on the same day is no new date: it leaves the postponed count and the completion date alone
  if (closed && !isUnscheduled(t) && closedOnDate(t, dateStr) && !taskCoversDate(t, dateStr)) {
    start = t.startDate;
    t.shelved = false;
  } else if (closed && isUnscheduled(t)) {
    if (t.completedAt !== dateStr) {
      if (dateStr > today()) return false;
      t.completedAt = dateStr;
    }
    t.shelved = false;
  } else if (due !== t.due || t.shelved) {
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

/**
 * Follow the postponed counter's rules when a task's date changes to `due`: later dates add the days moved, removing the
 * date or moving it to today or earlier resets the counter
 */
// @tg: implements:: [[openspec:task-operations#Postponed counter on rescheduling]]
// @tg: implements:: [[openspec:task-operations#Planning a deadline-only task]]
export function countPostponed(t: TaskNode, due: string | null) {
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
    status: openBox(),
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
