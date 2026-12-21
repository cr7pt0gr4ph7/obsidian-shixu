// Helpers shared by the list boards: all lists, a single list and the kanban board
import type { ListInfo, TaskNode } from "../../store";
import type { ShixuViewContext } from "../context.svelte";
import { matchesQuery, matchesQuickFilter } from "../filters";

/** "Favorites" quick filter: in the "All" view, only show pinned lists */
export function visibleLists(ctx: ShixuViewContext): ListInfo[] {
  if (ctx.section !== "list" || ctx.quickFilter !== "favorites") return ctx.store.lists;
  return ctx.store.lists.filter((l) => ctx.store.isListPinned(l.name));
}

/** Whether there are no pinned lists to show under the "Favorites" filter */
export function noPinnedLists(ctx: ShixuViewContext): boolean {
  return ctx.section === "list" && ctx.quickFilter === "favorites" && !visibleLists(ctx).length;
}

export function isTaskVisible(ctx: ShixuViewContext, t: TaskNode, listName: string, queryMatchesList = true): boolean {
  if (!ctx.searchShowsClosed && ctx.hideDone() && t.status !== " ") return false;
  if (!matchesQuickFilter(ctx, t)) return false;
  return matchesQuery(ctx, t, listName, queryMatchesList);
}

/** The visible tasks of a list, sorted, as board rows */
export function listRows(ctx: ShixuViewContext, l: ListInfo, matchListName = true) {
  return ctx.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => isTaskVisible(ctx, r.task, l.name, matchListName));
}
