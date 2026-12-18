// Matches of the search outside the current board: when a board shows no task for the search, the view lists
// the tasks of all lists that match it (`OtherMatches.svelte`)
import type { ListInfo, TaskNode } from "../store";
import type { ShixuViewContext } from "./context.svelte";
import { matchesText } from "./filters";

/** Most tasks listed under "Matches in other views" */
export const OTHER_MATCHES_LIMIT = 30;

/**
 * Let a board report how many task rows it shows (call it while the board's component is created). The count is
 * cleared when the board goes away, so a board without tasks (notes, statistics) never reports one
 */
// @tg: implements:: [[openspec:main-view#Matches in other views]]
export function reportBoardMatches(getCtx: () => ShixuViewContext, count: () => number) {
  $effect(() => {
    const ctx = getCtx();
    ctx.boardMatches = count();
    return () => {
      ctx.boardMatches = null;
    };
  });
}

/** Whether there is a search and the current board shows no task for it */
export function noBoardMatches(ctx: ShixuViewContext): boolean {
  return !!ctx.query.trim() && ctx.boardMatches === 0;
}

/** Whether the board of the current section lists its cards in a `.sx-stream-wrap`, which then holds the other matches */
export function boardHasStream(ctx: ShixuViewContext, kanban: boolean): boolean {
  switch (ctx.section) {
    case "list":
      return !kanban;
    case "single-list":
    case "undated":
    case "day":
    case "week":
      return true;
    default:
      return false;
  }
}

/**
 * Top-level tasks of all lists whose text matches the search, whatever the board, the tag filter, the quick filters
 * and "Hide completed": open tasks first, each part in the view's sort order
 */
// @tg: implements:: [[openspec:main-view#Matches in other views]]
export function otherMatches(ctx: ShixuViewContext): { list: ListInfo; task: TaskNode }[] {
  const q = ctx.query.trim().toLowerCase();
  if (!q) return [];
  const rows: { list: ListInfo; task: TaskNode }[] = [];
  for (const list of ctx.store.lists) for (const task of list.tasks) if (matchesText(task, q, list.name)) rows.push({ list, task });
  const sorted = ctx.sortRows(rows);
  return [...sorted.filter((r) => r.task.status === " "), ...sorted.filter((r) => r.task.status !== " ")];
}
