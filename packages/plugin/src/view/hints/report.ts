// Reporting what the user does in the view to the usage hints (see src/features/hints/events.ts): changes to single tasks,
// called right before the change while the task still has its old state, and choices of lists and tags.

import { addDays, fmtDate, parseDateOrToday, today } from "@quiet-tasks/utilities/dates";
import { hintEvents } from "#obsidian-plugin/features/hints/index";
import type { ChangeVia, NavVia, TaskChange } from "#obsidian-plugin/features/hints/events";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import type { TaskStore } from "#obsidian-plugin/store";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/** A new date as the batch actions name it: `today`, `tomorrow`, `week` (in seven days) or another `date` */
export function rescheduleValue(date: string): string {
  const now = parseDateOrToday(today());
  if (date === today()) return "today";
  if (date === fmtDate(addDays(now, 1))) return "tomorrow";
  if (date === fmtDate(addDays(now, 7))) return "week";
  return "date";
}

/** A change to the single task `taskId` */
export function reportChange(taskId: string, change: TaskChange, via: ChangeVia, value?: string) {
  hintEvents.trigger("task.changed", { taskId, change, via, value });
}

/** Completing, failing or reopening a task, depending on its current status */
export function reportToggle(store: TaskStore, taskId: string, via: ChangeVia, fail = false) {
  const open = isOpenStatus(store.find(taskId)?.task.status);
  reportChange(taskId, !open ? "reopen" : fail ? "fail" : "complete", via);
}

/** `overdue`: the task was overdue (see `overdueTasks`); given by callers that report after the change */
export function reportReschedule(store: TaskStore, taskId: string, date: string, via: ChangeVia, overdue = overdueTasks(store, [taskId]).length > 0) {
  // First, so that of the two hints that can follow, the more specific one shows
  if (overdue && date === today()) reportOverdueToToday(store, [taskId]);
  reportChange(taskId, "reschedule", via, rescheduleValue(date));
}

/** Those of the tasks `ids` that automatic postponing would move to today; read before a change */
export function overdueTasks(store: TaskStore, ids: string[]): string[] {
  return store.autoPostponable(ids);
}

/** Moving the overdue tasks `ids` to today, one or a batch */
// @tg: implements:: [[openspec:usage-hints#Auto-postpone hint]]
export function reportOverdueToToday(store: TaskStore, ids: string[]) {
  const autoPostpone = store.getSettings().autoPostpone !== false;
  for (const taskId of ids) hintEvents.trigger("overdue.movedToToday", { taskId, autoPostpone });
}

/** Moving a task to another list; a move within its own list (reordering) is not a change of list */
export function reportMove(store: TaskStore, taskId: string, target: string, via: ChangeVia) {
  const from = store.find(taskId)?.list.name;
  if (from && from !== target) reportChange(taskId, "move", via, target);
}

/** Choosing a list or a tag, with the number of lists and tags the sidebar offers */
export function reportNav(ctx: QxViewContext, kind: "list" | "tag", name: string, via: NavVia) {
  const pinned = kind === "list" ? ctx.store.isListPinned(name) : ctx.store.isTagPinned(name);
  const available = ctx.store.lists.length + ctx.allTags().length;
  hintEvents.trigger("nav.selected", { kind, name, pinned, via, available });
}
