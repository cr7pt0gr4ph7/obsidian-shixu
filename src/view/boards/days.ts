// Helpers of the day and week boards: the tasks of a day and their manual order
import { sortByDayOrder, taskCoversDate, type ListInfo, type TaskNode } from "../../store";
import type { ShixuViewContext } from "../context.svelte";
import type { ResetOrder } from "../widgets";
import { matchesQuery } from "../filters";

/**
 * All top-level tasks covering a given day (today additionally includes overdue incomplete tasks), unaffected by search and "hide completed".
 * With `skipShelved` (My day, My week), shelved tasks are left out: they are shown in the "Shelved tasks" card instead.
 */
// @tg: implements:: [[openspec:planning-boards#Tasks on a day]]
export function rowsForDay(ctx: ShixuViewContext, d: string, isToday: boolean, skipShelved = false): { list: ListInfo; task: TaskNode }[] {
  const rows: { list: ListInfo; task: TaskNode }[] = [];
  for (const l of ctx.store.lists) {
    for (const t of l.tasks) {
      if (skipShelved && t.shelved) continue;
      if (taskCoversDate(t, d)) rows.push({ list: l, task: t });
      else if (isToday && t.due && t.due < d && t.status === " ") rows.push({ list: l, task: t });
    }
  }
  return rows;
}

/** Day view sort: by the `[order::n]` field in manual sort mode, otherwise by the current sort mode */
export function sortDayRows<T extends { task: TaskNode }>(ctx: ShixuViewContext, rows: T[]): T[] {
  return ctx.sortMode() === "manual" ? sortByDayOrder(rows) : ctx.sortRows(rows);
}

/** Drag-sortable incomplete tasks of a day, in the current display order (renumbered accordingly after dragging) */
export function dayOrderIds(ctx: ShixuViewContext, d: string, isToday: boolean, skipShelved = false): string[] {
  return sortDayRows(ctx, rowsForDay(ctx, d, isToday, skipShelved).filter((r) => r.task.status === " ")).map((r) => r.task.id);
}

/** Reset-order options for the header of the day card of `d` */
// @tg: implements:: [[openspec:task-operations#Shared day order and reset]]
export function dayResetOrder(ctx: ShixuViewContext, d: string, isToday: boolean, skipShelved = false): ResetOrder {
  const ids = rowsForDay(ctx, d, isToday, skipShelved)
    .filter((r) => r.task.order !== null && r.task.order !== undefined)
    .map((r) => r.task.id);
  return { enabled: ids.length > 0, onReset: () => void ctx.store.clearOrder(ids) };
}

/** Shelved top-level tasks of all lists, whatever their date, unaffected by search and "hide completed" */
// @tg: implements:: [[openspec:planning-boards#Shelved tasks card]]
export function shelvedRows(ctx: ShixuViewContext): { list: ListInfo; task: TaskNode }[] {
  const rows: { list: ListInfo; task: TaskNode }[] = [];
  for (const l of ctx.store.lists) for (const t of l.tasks) if (t.shelved) rows.push({ list: l, task: t });
  return rows;
}

/** The rows the "Shelved tasks" card lists: shelved tasks matching the search and the tag and list filters, by "hide completed" */
// @tg: implements:: [[openspec:planning-boards#Shelved tasks card]]
export function visibleShelvedRows(ctx: ShixuViewContext, all = shelvedRows(ctx)): { list: ListInfo; task: TaskNode }[] {
  const hideDone = ctx.hideDone();
  return all.filter((r) => matchesQuery(ctx, r.task, r.list.name, false) && (!hideDone || r.task.status === " "));
}
