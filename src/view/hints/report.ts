// Reporting what the user does in the view to the usage hints (see src/hints/events.ts): changes to single tasks,
// called right before the change while the task still has its old state, and choices of lists and tags.

import { addDays, fmtDate, parseDateOrToday, today } from "../../parser/dates";
import { hintEvents } from "../../hints/index";
import type { ChangeVia, NavVia, TaskChange } from "../../hints/events";
import type { ShixuViewContext } from "../context.svelte";
import type { TaskStore } from "../../store";

/** A new date as the batch actions name it: `today`, `tomorrow`, `week` (in seven days) or another `date` */
export function rescheduleValue(date: string): string {
  const now = parseDateOrToday(today());
  if (date === today()) return "today";
  if (date === fmtDate(addDays(now, 1))) return "tomorrow";
  if (date === fmtDate(addDays(now, 7))) return "week";
  return "date";
}

export function reportChange(store: TaskStore, taskId: string, change: TaskChange, via: ChangeVia, value?: string) {
  const hit = store.find(taskId);
  // Ids change when a list is read again (e.g. after an undo); the list and title stay
  const taskKey = hit ? `${hit.list.name}\n${hit.task.title}` : taskId;
  hintEvents.trigger("task.changed", { taskId, taskKey, change, via, value });
}

/** Completing, failing or reopening a task, depending on its current status */
export function reportToggle(store: TaskStore, taskId: string, via: ChangeVia, fail = false) {
  const open = store.find(taskId)?.task.status === " ";
  reportChange(store, taskId, !open ? "reopen" : fail ? "fail" : "complete", via);
}

export function reportReschedule(store: TaskStore, taskId: string, date: string, via: ChangeVia) {
  reportChange(store, taskId, "reschedule", via, rescheduleValue(date));
}

/** Moving a task to another list; a move within its own list (reordering) is not a change of list */
export function reportMove(store: TaskStore, taskId: string, target: string, via: ChangeVia) {
  const from = store.find(taskId)?.list.name;
  if (from && from !== target) reportChange(store, taskId, "move", via, target);
}

/** Choosing a list or a tag, with the number of lists and tags the sidebar offers */
export function reportNav(ctx: ShixuViewContext, kind: "list" | "tag", name: string, via: NavVia) {
  const pinned = kind === "list" ? ctx.store.isListPinned(name) : ctx.store.isTagPinned(name);
  const available = ctx.store.lists.length + ctx.allTags().length;
  hintEvents.trigger("nav.selected", { kind, name, pinned, via, available });
}
