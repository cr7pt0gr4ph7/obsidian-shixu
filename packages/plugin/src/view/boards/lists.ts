// Helpers shared by the list boards: all lists, a single list and the kanban board
import type { ListInfo, TaskNode } from "../../store";
import type { QxViewContext } from "../context.svelte";
import { matchesQuery, matchesQuickFilter } from "../filters";

/** "Favorites" quick filter: in the "All" view, only show pinned lists */
export function visibleLists(ctx: QxViewContext): ListInfo[] {
  if (ctx.section !== "all" || ctx.quickFilter !== "favorites") return ctx.store.lists;
  return ctx.store.lists.filter((l) => ctx.store.isListPinned(l.name));
}

/** Whether there are no pinned lists to show under the "Favorites" filter */
export function noPinnedLists(ctx: QxViewContext): boolean {
  return ctx.section === "all" && ctx.quickFilter === "favorites" && !visibleLists(ctx).length;
}

export function isTaskVisible(ctx: QxViewContext, t: TaskNode, listName: string, queryMatchesList = true): boolean {
  if (!ctx.searchShowsClosed && ctx.hideDone() && t.status !== " ") return false;
  if (!matchesQuickFilter(ctx, t)) return false;
  return matchesQuery(ctx, t, listName, queryMatchesList);
}

/** The visible tasks of a list, sorted, as board rows */
export function listRows(ctx: QxViewContext, l: ListInfo, matchListName = true) {
  return ctx.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => isTaskVisible(ctx, r.task, l.name, matchListName));
}
