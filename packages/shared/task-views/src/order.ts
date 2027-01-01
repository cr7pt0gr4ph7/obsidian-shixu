// The orders tasks are shown in
import { planDate } from "@quiet-tasks/task-parser/taskDates";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { isOpenStatus, smartStatusRank } from "@quiet-tasks/task-parser/statuses";

/** The sort modes of the boards: "Priority first", "Date first" and "Manual" */
export type SortMode = "smart" | "time" | "manual";

export function priorityOf(t: TaskNode): number {
  return (t.important ? 2 : 0) + (t.urgent ? 1 : 0);
}

// @tg: implements:: [[openspec:task-operations#Deadline-only tasks]]
// @tg: implements:: [[openspec:task-statuses#Status types in Priority first]]
export function smartSort<T extends { task: TaskNode }>(rows: T[], mode: SortMode = "smart"): T[] {
  if (mode === "manual") {
    return [...rows].sort((a, b) => {
      const sa = isOpenStatus(a.task.status) ? 0 : 1;
      const sb = isOpenStatus(b.task.status) ? 0 : 1;
      return sa - sb;
    });
  }
  return [...rows].sort((a, b) => {
    const ta = a.task, tb = b.task;
    const sa = isOpenStatus(ta.status) ? 0 : 1, sb = isOpenStatus(tb.status) ? 0 : 1;
    if (sa !== sb) return sa - sb;
    // "Priority first": open tasks in progress first, waiting ones last
    if (mode === "smart" && sa === 0) {
      const ra = smartStatusRank(ta.status), rb = smartStatusRank(tb.status);
      if (ra !== rb) return ra - rb;
    }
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
      const sa = isOpenStatus(a.r.task.status) ? 0 : 1, sb = isOpenStatus(b.r.task.status) ? 0 : 1;
      if (sa !== sb) return sa - sb;
      const oa = key(a.r.task), ob = key(b.r.task);
      if (oa !== ob) return oa < ob ? -1 : 1;
      return a.i - b.i;
    })
    .map((x) => x.r);
}
