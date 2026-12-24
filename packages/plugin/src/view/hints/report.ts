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

export function reportReschedule(store: TaskStore, taskId: string, date: string, via: ChangeVia) {
  reportChange(taskId, "reschedule", via, rescheduleValue(date));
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
