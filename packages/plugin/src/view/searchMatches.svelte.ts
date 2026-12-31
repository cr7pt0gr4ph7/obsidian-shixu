// Matches of the search outside the current board: below the tasks a board shows for a search, the view lists
// the other tasks of all lists that match it (`OtherMatches.svelte`), and the lists it finds (`MatchingLists.svelte`)
import type { ListInfo, TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "./context.svelte";
import { matchesDeep } from "@quiet-tasks/task-query";
import { untrack } from "svelte";
import { watchHidden } from "./hiddenNotice";
import { isOpenStatus } from "#obsidian-plugin/statuses";
import { sortItems } from "@quiet-tasks/task-views/sidebarSort";
import { listOpenCount, railSort } from "./rail/rail";

/** Up to this many other matches are all listed */
export const OTHER_MATCHES_ALL_UP_TO = 10;
/** Tasks listed under "Matches in other views" when there are more than `OTHER_MATCHES_ALL_UP_TO`, and tasks each
 * click on "and N more" adds while at least `OTHER_MATCHES_ALL_UP_TO` are left */
export const OTHER_MATCHES_LIMIT = 5;

/** How many of `total` other matches are listed: all of a few, otherwise the first `OTHER_MATCHES_LIMIT` */
export function otherMatchesListed(total: number): number {
  return total <= OTHER_MATCHES_ALL_UP_TO ? total : OTHER_MATCHES_LIMIT;
}

/**
 * How many of `total` other matches are listed after a click on "and N more" while `listed` are: `OTHER_MATCHES_LIMIT`
 * more while at least `OTHER_MATCHES_ALL_UP_TO` are left, otherwise all of them
 */
export function otherMatchesListedMore(listed: number, total: number): number {
  return total - listed >= OTHER_MATCHES_ALL_UP_TO ? listed + OTHER_MATCHES_LIMIT : total;
}

/**
 * Let a board report the task rows it shows (call it while the board's component is created). They are cleared
 * when the board goes away, so a board without tasks (notes, statistics) never reports any. A change that hides one of
 * them gives a notice (see `watchHidden`)
 */
// @tg: implements:: [[openspec:main-view#Matches in other views]]
export function reportBoardTasks(getCtx: () => QxViewContext, rows: () => { task: TaskNode }[]) {
  let watch: ReturnType<typeof watchHidden> | null = null;
  $effect(() => {
    const ctx = getCtx();
    const shown = rows();
    ctx.boardTaskIds = new Set(shown.map((r) => r.task.id));
    watch ??= watchHidden(ctx);
    const seen = watch;
    untrack(() => seen(shown));
    return () => {
      ctx.boardTaskIds = null;
    };
  });
}

/** Whether the other matches of the search can be shown: the search filters anything and the board shows tasks */
export function otherMatchesShown(ctx: QxViewContext): boolean {
  return ctx.searching && ctx.boardTaskIds !== null;
}

/** Whether the board of the current section lists its cards in a `.qx-stream-wrap`, which then holds the other matches */
export function boardHasStream(ctx: QxViewContext, listStream: boolean): boolean {
  switch (ctx.section) {
    case "all":
    case "single-list":
      // Only the List layout grouped by list
      return listStream;
    case "unscheduled":
    case "waiting":
    case "day":
    case "week":
      return true;
    default:
      return false;
  }
}

/**
 * Top-level tasks of all lists that match the search query (or have a subtask matching it) and that the board doesn't show, whatever the board,
 * the tag filter, the quick filters and "Hide completed" (but only in the chosen context): open tasks first, each
 * part in the view's sort order
 */
// @tg: implements:: [[openspec:main-view#Matches in other views]]
// @tg: implements:: [[openspec:contexts#Chosen context narrows every board]]
export function otherMatches(ctx: QxViewContext): TaskHit[] {
  if (!ctx.searching) return [];
  const q = ctx.compiledQuery;
  const shown = ctx.boardTaskIds;
  const rows: TaskHit[] = [];
  for (const list of ctx.store.lists) {
    for (const task of list.tasks) if (!shown?.has(task.id) && ctx.inActiveContext(task) && matchesDeep(q, task, list)) rows.push({ list, task });
  }
  const sorted = ctx.sortRows(rows);
  return [...sorted.filter((r) => isOpenStatus(r.task.status)), ...sorted.filter((r) => !isOpenStatus(r.task.status))];
}

/**
 * The lists the search finds by themselves (see `compileListQuery`), in the order of "My lists", whatever the board shows and
 * the filters say; none on boards without tasks
 */
// @tg: implements:: [[openspec:main-view#Matching lists]]
// @tg: implements:: [[decisions#Matching lists ignore task operators]]
export function matchingLists(ctx: QxViewContext): ListInfo[] {
  const test = ctx.listQuery;
  if (!test || !otherMatchesShown(ctx)) return [];
  return sortItems(ctx.store.lists.filter(test), railSort(ctx, "lists"), (l) => l.name, (l) => listOpenCount(ctx, l));
}
