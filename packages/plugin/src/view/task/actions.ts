// Task actions shared by the task menu (row.ts) and the task commands (src/commands.ts): what each menu entry does
// for one task, and for the tasks of a batch selection
import { Notice } from "obsidian";
import { addDays, fmtDate, parseDateOrToday, today } from "@quiet-tasks/utilities/dates";
import { tr } from "@quiet-tasks/i18n";
import type { BatchEdit, SetEdit } from "@quiet-tasks/task-store/batchEdit";
import type { ListInfo, TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import type { ChangeVia } from "#obsidian-plugin/features/hints/events";
import { reportChange, reportMove, reportReschedule, reportToggle, rescheduleValue } from "#obsidian-plugin/view/hints/report";
import { batchSelection, runBatch, runBatchOn } from "./batchSelect";
import { ModifyTagsModal } from "#obsidian-plugin/view/modals/modifyTags";
import { withUndoNotice } from "#obsidian-plugin/view/undoNotice";
import type { TaskStatus } from "#obsidian-plugin/statuses";
import { boxLabel, isOpenStatus } from "#obsidian-plugin/statuses";

/**
 * Run a change to one task; from a row or its menu (not a command), touch devices get the undo notice for it
 * (`text` instead of the undo step's label, if given). Returns whether the notice was shown.
 */
async function noticed(ctx: TaskHost, via: ChangeVia, change: () => Promise<unknown>, text?: string): Promise<boolean> {
  if (via === "key") {
    await change();
    return false;
  }
  return withUndoNotice(ctx.store, change, text);
}

/** The date `days` days from today */
export function daysFromToday(days: number): string {
  return fmtDate(addDays(parseDateOrToday(today()), days));
}

/** Whether a task can be put on the shelf, or taken off it, in the shown section: a top-level task in "My day" or "My week" */
export function canShelve(ctx: TaskHost, t: TaskNode, list: ListInfo): boolean {
  return ctx.shelfOffered() && list.tasks.includes(t);
}

/** Ids of `t` and of all its subtasks, at any depth */
export function subtreeIds(t: TaskNode): string[] {
  return [t.id, ...t.children.flatMap(subtreeIds)];
}

// ---------- One task ----------
// Each reports the change to the usage hints (`via`: "menu" from the task menu, "key" from a command), then makes it

/** Complete an open task, reopen a completed or failed one */
export function toggleComplete(ctx: TaskHost, id: string, via: ChangeVia): Promise<void> {
  reportToggle(ctx.store, id, via);
  return noticed(ctx, via, () => ctx.store.toggle(id)).then(() => {});
}

export function markFailed(ctx: TaskHost, id: string, via: ChangeVia): Promise<void> {
  reportToggle(ctx.store, id, via, true);
  return noticed(ctx, via, () => ctx.store.toggle(id, true)).then(() => {});
}

/** Move a task to a day (today, tomorrow, one week from today) */
export function moveToDate(ctx: TaskHost, id: string, date: string, via: ChangeVia): Promise<void> {
  reportReschedule(ctx.store, id, date, via);
  return noticed(ctx, via, () => ctx.store.postpone(id, date)).then(() => {});
}

/**
 * "Move to today" and "Move to yesterday" of a task: an open task gets the date, a completed or failed one gets it as
 * its completion date
 */
// @tg: implements:: [[openspec:task-rows#Completion date from the task menu]]
// @tg: implements:: [[decisions#Date moves of completed tasks change the completion date]]
export async function moveToDay(ctx: TaskHost, t: TaskNode, date: string, via: ChangeVia): Promise<void> {
  if (isOpenStatus(t.status)) return moveToDate(ctx, t.id, date, via);
  if (t.completedAt === date) return;
  const done = tr("view.completionDateSet", { date });
  const undoShown = await noticed(ctx, via, () => ctx.store.setCompletionDate(t.id, date), done);
  if (!undoShown) new Notice(done);
}

export async function setShelved(ctx: TaskHost, t: TaskNode, shelved: boolean, via: ChangeVia): Promise<number> {
  reportChange(t.id, shelved ? "shelve" : "unshelve", via);
  let n = 0;
  await noticed(ctx, via, async () => (n = await ctx.store.setShelved([t.id], shelved)));
  return n;
}

export function toggleFlag(ctx: TaskHost, t: TaskNode, flag: "important" | "urgent"): Promise<void> {
  return ctx.store.update(t.id, { [flag]: !t[flag] });
}

/**
 * Move a task to the end of another list; the detail drawer follows it to its new id.
 * Returns the new id, or null.
 */
export async function moveToList(ctx: TaskHost, id: string, listName: string, via: ChangeVia): Promise<string | null> {
  reportMove(ctx.store, id, listName, via);
  let moved: string | null = null;
  await noticed(ctx, via, async () => (moved = await ctx.store.moveTask(id, listName)));
  if (moved && moved !== id && ctx.selectedId === id) ctx.renameSelection(moved);
  return moved;
}

/** Delete a task with its subtasks without asking; the detail drawer closes if it shows one of them */
export async function deleteTask(ctx: TaskHost, t: TaskNode, via: ChangeVia): Promise<void> {
  const gone = subtreeIds(t);
  reportChange(t.id, "delete", via);
  // On touch devices the undo notice says "Deleted" itself
  const undoShown = await noticed(ctx, via, () => ctx.store.remove(t.id), tr("common.deleted"));
  if (ctx.selectedId && gone.includes(ctx.selectedId)) ctx.selectedId = null;
  // The usual menu leaves batch mode on; a deleted task, and its subtasks, drop out of every view's selection
  ctx.forgetTasks(gone);
  if (!undoShown) new Notice(tr("common.deleted"));
}

/** "Modify tags…": open the tags of the task in a dialog; its "Apply" is one undo step */
// @tg: implements:: [[openspec:task-detail#Modify tags dialog]]
export function modifyTags(ctx: TaskHost, t: TaskNode, via: ChangeVia) {
  const apply = (tags: SetEdit) => {
    reportChange(t.id, "edit", via);
    void noticed(ctx, via, () => ctx.store.batchEdit([t.id], { tags }));
  };
  new ModifyTagsModal(ctx.app, ctx.store, [t.id], apply).open();
}

/** "Duplicate": an open copy of the task right after it (see `TaskStore.duplicateTasks`); the drawer stays as it is */
// @tg: implements:: [[openspec:task-operations#Duplicating tasks]]
export async function duplicateTask(ctx: TaskHost, t: TaskNode, via: ChangeVia): Promise<void> {
  reportChange(t.id, "duplicate", via);
  const done = tr("view.taskDuplicated");
  const undoShown = await noticed(ctx, via, () => ctx.store.duplicateTasks([t.id]), done);
  if (!undoShown) new Notice(done);
}

export function openInFile(ctx: TaskHost, id: string): Promise<void> {
  return ctx.openTaskInFile(id);
}

// ---------- The batch selection ----------
// Each runs on the selected tasks the board shows (`batchSelection`) as one undo step, reports how many tasks changed
// and leaves batch mode on with the same tasks selected (`runBatch`)

/** The selected tasks batch actions apply to */
export function batchTasks(ctx: QxViewContext): TaskHit[] {
  return batchSelection(ctx).map((id) => ctx.store.find(id)).filter((h) => !!h);
}

export function batchComplete(ctx: QxViewContext): Promise<void> {
  return runBatch(ctx, (ids) => ctx.store.batchComplete(ids), (n) => tr("view.completedTasks", { count: n }), { action: "complete" });
}

export function batchFail(ctx: QxViewContext): Promise<void> {
  return runBatch(ctx, (ids) => ctx.store.batchFail(ids), (n) => tr("view.failedTasks", { count: n }), { action: "fail" });
}

/** Give the selected tasks the status with the box `box` (see `TaskStore.batchSetStatus`) */
// @tg: implements:: [[openspec:task-statuses#Status menu]]
export function batchSetStatus(ctx: QxViewContext, box: TaskStatus): Promise<void> {
  const status = boxLabel(box);
  return runBatch(ctx, (ids) => ctx.store.batchSetStatus(ids, box), (n) => tr("statuses.setTasks", { count: n, status }), { action: "status" });
}

export function batchReopen(ctx: QxViewContext): Promise<void> {
  return runBatch(ctx, (ids) => ctx.store.batchReopen(ids), (n) => tr("view.reopenedTasks", { count: n }), { action: "reopen" });
}

/** Whether the selection holds an open task, so that it can be moved to a later day */
export function batchHasOpen(ctx: QxViewContext): boolean {
  return batchTasks(ctx).some((h) => isOpenStatus(h.task.status));
}

/** Move the selected open tasks to `date`; completed and failed ones get it as their completion date if it isn't later than today */
// @tg: implements:: [[openspec:task-rows#Completion date from the task menu]]
function batchReschedule(ctx: QxViewContext, date: string, msg: (n: number) => string): Promise<void> {
  const text = batchHasOpen(ctx) ? msg : () => tr("view.completionDateSet", { date });
  return runBatch(ctx, (ids) => ctx.store.batchPostpone(ids, date, { completion: true }), text, { action: "reschedule", value: rescheduleValue(date) });
}

/** "Move to yesterday" of a selection without open tasks */
export function batchToYesterday(ctx: QxViewContext): Promise<void> {
  const date = daysFromToday(-1);
  return batchReschedule(ctx, date, () => tr("view.completionDateSet", { date }));
}

export function batchToToday(ctx: QxViewContext): Promise<void> {
  return batchReschedule(ctx, today(), (n) => tr("view.movedTasksToToday", { count: n }));
}

export function batchToTomorrow(ctx: QxViewContext): Promise<void> {
  return batchReschedule(ctx, daysFromToday(1), (n) => tr("view.movedTasksToTomorrow", { count: n }));
}

export function batchPostponeOneWeek(ctx: QxViewContext): Promise<void> {
  return batchReschedule(ctx, daysFromToday(7), (n) => tr("view.postponedTasksOneWeek", { count: n }));
}

/** The selected top-level tasks: only they can be shelved */
export function batchTopLevel(ctx: QxViewContext): TaskHit[] {
  return batchTasks(ctx).filter((h) => h.list.tasks.includes(h.task));
}

/** Whether the selection can be shelved in the shown section: "My day" or "My week", with a top-level task selected */
export function batchCanShelve(ctx: QxViewContext): boolean {
  return (ctx.section === "day" || ctx.section === "week") && batchTopLevel(ctx).length > 0;
}

/** Shelve the selected top-level tasks, or take them off the shelf when all of them are shelved */
export function batchToggleShelved(ctx: QxViewContext): Promise<void> {
  const top = batchTopLevel(ctx);
  const shelve = !(top.length > 0 && top.every((h) => h.task.shelved));
  return runBatch(
    ctx,
    (ids) => ctx.store.setShelved(ids, shelve),
    (n) => tr(shelve ? "view.shelvedTasksNotice" : "view.unshelvedTasksNotice", { count: n }),
    { action: shelve ? "shelve" : "unshelve" }
  );
}

export function batchMoveToList(ctx: QxViewContext, listName: string): Promise<void> {
  return runBatch(ctx, (ids) => ctx.store.batchMove(ids, listName), (n) => tr("view.movedTasksTo", { count: n, target: listName }), {
    action: "move",
    value: listName,
  });
}

export function batchDelete(ctx: QxViewContext): Promise<void> {
  return runBatch(ctx, (ids) => ctx.store.batchDelete(ids), (n) => tr("view.deletedTasks", { count: n }), { action: "delete" });
}

/**
 * Open the details of all selected tasks in one panel, in the place of the detail drawer (see `Body.svelte`). An open
 * drawer closes as its close button would; batch details that are open already stay, with what was changed in them
 */
// @tg: implements:: [[openspec:task-operations#Editing several tasks at once]]
// @tg: implements:: [[openspec:task-detail#One details panel at a time]]
export async function batchEditDetails(ctx: QxViewContext) {
  if (ctx.batchDetail) return;
  if (ctx.selectedId) {
    await ctx.flushPendingEdits();
    ctx.hideDetail();
  }
  const ids = batchSelection(ctx);
  if (ids.length) ctx.batchDetail = { ids, view: ctx.batchViewKey(), section: ctx.section, listName: ctx.activeListName };
}

/** "Apply" in the batch details: the changed fields of the tasks they were opened for, as one batch action */
// @tg: implements:: [[openspec:task-operations#Editing several tasks at once]]
export function batchApplyDetails(ctx: QxViewContext, ids: string[], edit: BatchEdit): Promise<void> {
  return runBatchOn(ctx, ids, (sel) => ctx.store.batchEdit(sel, edit), (n) => tr("view.editedTasks", { count: n }), { action: { action: "edit" } });
}

/** "Modify tags…" of the selection: the tags of all selected tasks in one dialog; its "Apply" is the batch action */
// @tg: implements:: [[openspec:task-detail#Modify tags dialog]]
export function batchModifyTags(ctx: QxViewContext) {
  const ids = batchSelection(ctx);
  if (!ids.length) return;
  const apply = (tags: SetEdit) =>
    void runBatchOn(ctx, ids, (sel) => ctx.store.batchEdit(sel, { tags }), (n) => tr("view.editedTasks", { count: n }), { action: { action: "edit" } });
  new ModifyTagsModal(ctx.app, ctx.store, ids, apply).open();
}

/** Give every selected task a copy right after it; a selected subtask of a selected task is copied with its parent */
// @tg: implements:: [[openspec:task-operations#Duplicating tasks]]
export function batchDuplicate(ctx: QxViewContext): Promise<void> {
  return runBatch(ctx, async (ids) => (await ctx.store.duplicateTasks(ids)).length, (n) => tr("view.duplicatedTasks", { count: n }), { action: "duplicate" });
}
