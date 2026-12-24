// Helpers shared by the list boards: all lists, a single list and the kanban board
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { matchesQuery, matchesQuickFilter } from "#obsidian-plugin/view/filters";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/** "Favorites" quick filter: in the "All" view, only show pinned lists */
export function visibleLists(ctx: QxViewContext): ListInfo[] {
  if (ctx.section !== "all" || ctx.quickFilter !== "favorites") return ctx.store.lists;
  return ctx.store.lists.filter((l) => ctx.store.isListPinned(l.name));
}

/** Whether there are no pinned lists to show under the "Favorites" filter */
export function noPinnedLists(ctx: QxViewContext): boolean {
  return ctx.section === "all" && ctx.quickFilter === "favorites" && !visibleLists(ctx).length;
}

export function isTaskVisible(ctx: QxViewContext, t: TaskNode, listName: string): boolean {
  if (!ctx.searchShowsClosed && ctx.hideDone() && !isOpenStatus(t.status)) return false;
  if (!matchesQuickFilter(ctx, t)) return false;
  return matchesQuery(ctx, t, listName);
}

/** The visible tasks of a list, sorted, as board rows */
export function listRows(ctx: QxViewContext, l: ListInfo) {
  return ctx.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => isTaskVisible(ctx, r.task, l.name));
}
