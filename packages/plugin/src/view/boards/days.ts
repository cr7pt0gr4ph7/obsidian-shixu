// Helpers of the day and week boards: the tasks of a day and their manual order
import type { ListInfo, TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
import { dayCounts, rowsOnDay, sortForDay } from "#obsidian-plugin/features/today/today";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import type { ResetOrder } from "#obsidian-plugin/view/widgets";
import { matchesQuery } from "#obsidian-plugin/view/filters";
import { taskTime } from "@quiet-tasks/utilities/duration";
import { addDays, parseDateOrToday, today, startOfWeek } from "@quiet-tasks/utilities/dates";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/** The Monday of the week "My week" shows */
// @tg: implements:: [[openspec:planning-boards#My week]]
export function shownMonday(ctx: QxViewContext): Date {
  const base = addDays(parseDateOrToday(today()), ctx.planOffset.week);
  return startOfWeek(base);
}

/** The planned minutes of the shown tasks of a day: the estimates of the open ones, each as its row shows it (with subtasks) */
// @tg: implements:: [[openspec:planning-boards#Planned time of a day]]
export function plannedMinutes(rows: { task: TaskNode }[]): number {
  let sum = 0;
  for (const r of rows) if (isOpenStatus(r.task.status) && !r.task.shelved) sum += taskTime(r.task).estimate;
  return sum;
}

/** All top-level tasks covering a given day, see `rowsOnDay`; open day-off tasks in the past are not added to today */
export function rowsForDay(ctx: { store: { lists: ListInfo[]; dayOffTag(): string } }, d: string, isToday: boolean, skipShelved = false): TaskHit[] {
  return rowsOnDay(ctx.store.lists, d, isToday, skipShelved, ctx.store.dayOffTag());
}

/** Day view sort: by the `[order::n]` field in manual sort mode, otherwise by the current sort mode */
export function sortDayRows<T extends { task: TaskNode }>(ctx: TaskHost, rows: T[]): T[] {
  return sortForDay(rows, ctx.sortMode());
}

/** Drag-sortable incomplete tasks of a day, in the current display order (renumbered accordingly after dragging) */
export function dayOrderIds(ctx: QxViewContext, d: string, isToday: boolean, skipShelved = false): string[] {
  return sortDayRows(ctx, rowsForDay(ctx, d, isToday, skipShelved).filter((r) => isOpenStatus(r.task.status))).map((r) => r.task.id);
}

/** Reset-order options for the header of the day card of `d` */
// @tg: implements:: [[openspec:task-operations#Shared day order and reset]]
export function dayResetOrder(ctx: QxViewContext, d: string, isToday: boolean, skipShelved = false): ResetOrder {
  const ids = rowsForDay(ctx, d, isToday, skipShelved)
    .filter((r) => r.task.order !== null && r.task.order !== undefined)
    .map((r) => r.task.id);
  return { enabled: ids.length > 0, onReset: () => void ctx.store.clearOrder(ids) };
}

/** Shelved top-level tasks of all lists, whatever their date, unaffected by search and "hide completed" */
// @tg: implements:: [[openspec:planning-boards#Shelved tasks card]]
export function shelvedRows(ctx: QxViewContext): TaskHit[] {
  const rows: TaskHit[] = [];
  for (const l of ctx.store.lists) for (const t of l.tasks) if (t.shelved) rows.push({ list: l, task: t });
  return rows;
}

/** The rows the "Shelved tasks" card lists: shelved tasks matching the search and the tag and list filters, by "hide completed" */
// @tg: implements:: [[openspec:planning-boards#Shelved tasks card]]
export function visibleShelvedRows(ctx: QxViewContext, all = shelvedRows(ctx)): TaskHit[] {
  const hideDone = ctx.hideDone();
  return all.filter((r) => matchesQuery(ctx, r.task, r.list.name) && (!hideDone || isOpenStatus(r.task.status)));
}

/**
 * Whether today is complete, and with how many completed tasks: at least one top-level task on today is completed and
 * none that ends today is open. Looks at the whole day: not at the search, the filters, the chosen context or "Hide
 * completed"; shelved tasks and day-off tasks don't count. Returns the number of completed tasks, or 0 while today is
 * not complete.
 */
// @tg: implements:: [[openspec:planning-boards#Day complete]]
export function dayCompleteCount(ctx: QxViewContext, todayStr: string): number {
  const c = dayCounts(rowsForDay(ctx, todayStr, true, true), todayStr, ctx.store.dayOffTag());
  return c.done > 0 && c.openEnds === 0 ? c.done : 0;
}
