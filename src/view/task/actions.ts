// Task actions shared by the task menu (row.ts) and the task commands (src/commands.ts): what each menu entry does
// for one task, and for the tasks of a batch selection
import { Notice } from "obsidian";
import { addDays, fmtDate, parseDateOrToday, today } from "../../parser/dates";
import { tr } from "../../i18n";
import type { ListInfo, TaskNode } from "../../store";
import type { ShixuViewContext } from "../context.svelte";
import type { ChangeVia } from "../../hints/events";
import { reportChange, reportMove, reportReschedule, reportToggle, rescheduleValue } from "../hints/report";
import { batchSelection, runBatch } from "./batchSelect";

/** The date `days` days from today */
export function daysFromToday(days: number): string {
  return fmtDate(addDays(parseDateOrToday(today()), days));
}

/** Whether a task can be put on the shelf, or taken off it, in the shown section: a top-level task in "My day" or "My week" */
export function canShelve(ctx: ShixuViewContext, t: TaskNode, list: ListInfo): boolean {
  return (ctx.section === "day" || ctx.section === "week") && list.tasks.includes(t);
}

/** Ids of `t` and of all its subtasks, at any depth */
export function subtreeIds(t: TaskNode): string[] {
  return [t.id, ...t.children.flatMap(subtreeIds)];
}

// ---------- One task ----------
// Each reports the change to the usage hints (`via`: "menu" from the task menu, "key" from a command), then makes it

/** Complete an open task, reopen a completed or failed one */
export function toggleComplete(ctx: ShixuViewContext, id: string, via: ChangeVia): Promise<void> {
  reportToggle(ctx.store, id, via);
  return ctx.store.toggle(id);
}

export function markFailed(ctx: ShixuViewContext, id: string, via: ChangeVia): Promise<void> {
  reportToggle(ctx.store, id, via, true);
  return ctx.store.toggle(id, true);
}

/** Move a task to a day (today, tomorrow, one week from today) */
export function moveToDate(ctx: ShixuViewContext, id: string, date: string, via: ChangeVia): Promise<void> {
  reportReschedule(ctx.store, id, date, via);
  return ctx.store.postpone(id, date);
}

export function setShelved(ctx: ShixuViewContext, t: TaskNode, shelved: boolean, via: ChangeVia): Promise<number> {
  reportChange(t.id, shelved ? "shelve" : "unshelve", via);
  return ctx.store.setShelved([t.id], shelved);
}

export function toggleFlag(ctx: ShixuViewContext, t: TaskNode, flag: "important" | "urgent"): Promise<void> {
  return ctx.store.update(t.id, { [flag]: !t[flag] });
}

/**
 * Move a task to the end of another list; the detail drawer follows it to its new id.
 * Returns the new id, or null.
 */
export async function moveToList(ctx: ShixuViewContext, id: string, listName: string, via: ChangeVia): Promise<string | null> {
  reportMove(ctx.store, id, listName, via);
  const moved = await ctx.store.moveTask(id, listName);
  if (moved && moved !== id && ctx.selectedId === id) ctx.selectedId = moved;
  return moved;
}

/** Delete a task with its subtasks without asking; the detail drawer closes if it shows one of them */
export async function deleteTask(ctx: ShixuViewContext, t: TaskNode, via: ChangeVia): Promise<void> {
  const gone = subtreeIds(t);
  reportChange(t.id, "delete", via);
  await ctx.store.remove(t.id);
  if (ctx.selectedId && gone.includes(ctx.selectedId)) ctx.selectedId = null;
  // The usual menu leaves batch mode on; a deleted task, and its subtasks, drop out of every view's selection
  for (const set of ctx.batchSelections.values()) for (const id of gone) set.delete(id);
  new Notice(tr("common.deleted"));
}

export function openInFile(ctx: ShixuViewContext, id: string): Promise<void> {
  return ctx.openTaskInFile(id);
}

// ---------- The batch selection ----------
// Each runs on the selected tasks the board shows (`batchSelection`) as one undo step, reports how many tasks changed
// and ends batch mode (`runBatch`)

/** The selected tasks batch actions apply to */
export function batchTasks(ctx: ShixuViewContext): { list: ListInfo; task: TaskNode }[] {
  return batchSelection(ctx).map((id) => ctx.store.find(id)).filter((h) => !!h);
}

export function batchComplete(ctx: ShixuViewContext): Promise<void> {
  return runBatch(ctx, (ids) => ctx.store.batchComplete(ids), (n) => tr("view.completedTasks", { count: n }), { action: "complete" });
}

export function batchFail(ctx: ShixuViewContext): Promise<void> {
  return runBatch(ctx, (ids) => ctx.store.batchFail(ids), (n) => tr("view.failedTasks", { count: n }), { action: "fail" });
}

export function batchReopen(ctx: ShixuViewContext): Promise<void> {
  return runBatch(ctx, (ids) => ctx.store.batchReopen(ids), (n) => tr("view.reopenedTasks", { count: n }), { action: "reopen" });
}

/** Move the selected tasks to `date` */
function batchReschedule(ctx: ShixuViewContext, date: string, msg: (n: number) => string): Promise<void> {
  return runBatch(ctx, (ids) => ctx.store.batchPostpone(ids, date), msg, { action: "reschedule", value: rescheduleValue(date) });
}

export function batchToToday(ctx: ShixuViewContext): Promise<void> {
  return batchReschedule(ctx, today(), (n) => tr("view.movedTasksToToday", { count: n }));
}

export function batchToTomorrow(ctx: ShixuViewContext): Promise<void> {
  return batchReschedule(ctx, daysFromToday(1), (n) => tr("view.movedTasksToTomorrow", { count: n }));
}

export function batchPostponeOneWeek(ctx: ShixuViewContext): Promise<void> {
  return batchReschedule(ctx, daysFromToday(7), (n) => tr("view.postponedTasksOneWeek", { count: n }));
}

/** The selected top-level tasks: only they can be shelved */
export function batchTopLevel(ctx: ShixuViewContext): { list: ListInfo; task: TaskNode }[] {
  return batchTasks(ctx).filter((h) => h.list.tasks.includes(h.task));
}

/** Whether the selection can be shelved in the shown section: "My day" or "My week", with a top-level task selected */
export function batchCanShelve(ctx: ShixuViewContext): boolean {
  return (ctx.section === "day" || ctx.section === "week") && batchTopLevel(ctx).length > 0;
}

/** Shelve the selected top-level tasks, or take them off the shelf when all of them are shelved */
export function batchToggleShelved(ctx: ShixuViewContext): Promise<void> {
  const top = batchTopLevel(ctx);
  const shelve = !(top.length > 0 && top.every((h) => h.task.shelved));
  return runBatch(
    ctx,
    (ids) => ctx.store.setShelved(ids, shelve),
    (n) => tr(shelve ? "view.shelvedTasksNotice" : "view.unshelvedTasksNotice", { count: n }),
    { action: shelve ? "shelve" : "unshelve" }
  );
}

export function batchMoveToList(ctx: ShixuViewContext, listName: string): Promise<void> {
  return runBatch(ctx, (ids) => ctx.store.batchMove(ids, listName), (n) => tr("view.movedTasksTo", { count: n, target: listName }), {
    action: "move",
    value: listName,
  });
}

export function batchDelete(ctx: ShixuViewContext): Promise<void> {
  return runBatch(ctx, (ids) => ctx.store.batchDelete(ids), (n) => tr("view.deletedTasks", { count: n }), { action: "delete" });
}
