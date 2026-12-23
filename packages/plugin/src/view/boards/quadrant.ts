// Date filter of the matrix board
import { addDays, fmtDate, overdueDays, parseDateOrToday, today } from "../../parser/dates";
import { deadlinePassed, isUnscheduled, planDate, taskCoversDate, TaskNode } from "../../store";
import type { ShixuViewContext } from "../context.svelte";

/** Date filter of the matrix board, together with its toggle "Actionable" */
// @tg: implements:: [[openspec:matrix-board#Matrix filters]] {reviewed: "fp:2f80540f9ebe"}
// @tg: implements:: [[openspec:matrix-board#Dated and undated filter]]
// @tg: implements:: [[openspec:matrix-board#Actionable filter in the matrix]]
// @tg: implements:: [[openspec:task-operations#Overdue by deadline]]
// @tg: implements:: [[openspec:task-operations#Deadline-only tasks]]
export function quadDateMatches(ctx: ShixuViewContext, t: TaskNode): boolean {
  if (ctx.quadActionable && !ctx.store.deps.isActionable(t)) return false;
  if (ctx.quadDateFilter === "all") return true;
  const now = today();
  const nowObj = parseDateOrToday(now);
  switch (ctx.quadDateFilter) {
    case "today":
      return taskCoversDate(t, now) || ((planDate(t) ?? now) < now && t.status === " ");
    case "week": {
      const mon = fmtDate(addDays(nowObj, -((nowObj.getDay() + 6) % 7)));
      const sun = fmtDate(addDays(parseDateOrToday(mon), 6));
      const s = t.startDate || planDate(t);
      const e = planDate(t) || t.startDate;
      return !!(s && e && ((s <= sun && e >= mon) || (e < mon && t.status === " ")));
    }
    case "month": {
      const prefix = now.slice(0, 7);
      const mStart = `${prefix}-01`;
      const mEnd = `${prefix}-31`;
      const s = t.startDate || planDate(t);
      const e = planDate(t) || t.startDate;
      return !!(s && e && s <= mEnd && e >= mStart);
    }
    case "overdue":
      return t.status === " " && (t.postponed > 0 || overdueDays(t.due, now) > 0 || deadlinePassed(t, now));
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
