// Date filter of the matrix board
import { addDays, fmtDate, parseDateOrToday, today, startOfWeek } from "@quiet-tasks/utilities/dates";
import { isOverdue, isUnscheduled, planDate, taskCoversDate } from "@quiet-tasks/task-parser/taskDates";
import { TaskNode } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/** Date filter of the matrix board, together with its toggle "Actionable" */
// @tg: implements:: [[openspec:matrix-board#Matrix filters]] {reviewed: "fp:2f80540f9ebe"}
// @tg: implements:: [[openspec:matrix-board#Dated and undated filter]]
// @tg: implements:: [[openspec:matrix-board#Actionable filter in the matrix]]
// @tg: implements:: [[openspec:task-operations#Overdue by deadline]]
// @tg: implements:: [[openspec:task-operations#Deadline-only tasks]]
export function quadDateMatches(ctx: QxViewContext, t: TaskNode): boolean {
  if (ctx.quadActionable && !ctx.store.deps.isActionable(t)) return false;
  if (ctx.quadDateFilter === "all") return true;
  const now = today();
  const nowObj = parseDateOrToday(now);
  switch (ctx.quadDateFilter) {
    case "today":
      return taskCoversDate(t, now);
    case "overdue":
      return isOverdue(t, now);
    case "week": {
      const mon = fmtDate(startOfWeek(nowObj));
      const sun = fmtDate(addDays(parseDateOrToday(mon), 6));
      const s = t.startDate || planDate(t);
      const e = planDate(t) || t.startDate;
      return !!(s && e && ((s <= sun && e >= mon) || (e < mon && isOpenStatus(t.status))));
    }
    case "month": {
      const prefix = now.slice(0, 7);
      const mStart = `${prefix}-01`;
      const mEnd = `${prefix}-31`;
      const s = t.startDate || planDate(t);
      const e = planDate(t) || t.startDate;
      return !!(s && e && s <= mEnd && e >= mStart);
    }
    case "postponed":
      return isOpenStatus(t.status) && (t.postponed > 0 || isOverdue(t, now));
    case "dated":
      return !isUnscheduled(t);
    case "undated":
      return isUnscheduled(t);
    case "custom":
      return !!ctx.quadCustomDate && taskCoversDate(t, ctx.quadCustomDate);
    default:
      return true;
  }
}
