// Task groups: which rows a group shows (open tasks, then completed tasks while expanded, one page at a time)
import type { TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { isOpenStatus } from "#obsidian-plugin/statuses";
import { toggleIn } from "@quiet-tasks/utilities/collections";

/** `parent`: the task of a subtask listed on its own (the "Waiting for" board), named in its meta */
export type GroupRow = TaskHit & { parent?: TaskNode | null };

/** Default number of completed tasks a group shows before "Load more" */
export const DONE_PAGE = 20;

/**
 * Whether a group shows its completed tasks. A search opens them when they are its only matches (`openRows` holds matching
 * tasks only); a click during the search goes first
 */
// @tg: implements:: [[openspec:list-boards#Expanding the completed group]]
// @tg: implements:: [[decisions#A search opens the completed group only without open matches]]
function doneExpanded(ctx: QxViewContext, openRows: GroupRow[], colKey: string): boolean {
  const byUser = ctx.expandedDoneCols.has(colKey);
  return ctx.query ? (ctx.searchDoneCols.get(colKey) ?? (byUser || !openRows.length)) : byUser;
}

/** Open or close a group's completed tasks; during a search only until the search changes */
export function toggleDoneGroup(ctx: QxViewContext, colKey: string, expanded: boolean) {
  if (ctx.query) ctx.searchDoneCols.set(colKey, !expanded);
  else toggleIn(ctx.expandedDoneCols, colKey);
}

/** Splits a group's rows into open rows and the completed rows it currently shows */
export function visibleGroupRows(ctx: QxViewContext, rows: GroupRow[], colKey: string) {
  const openRows = rows.filter((r) => isOpenStatus(r.task.status));
  const doneRows = rows.filter((r) => !isOpenStatus(r.task.status));
  const expanded = doneExpanded(ctx, openRows, colKey);
  const limit = ctx.donePageLimits.get(colKey) || DONE_PAGE;
  const sortedDone = [...doneRows].sort((a, b) =>
    (b.task.completedAt || b.task.due || "").localeCompare(a.task.completedAt || a.task.due || "")
  );
  return { openRows, doneRows, expanded, limit, sortedDone, shownDone: expanded ? sortedDone.slice(0, limit) : [] };
}

/** Ids of the rows a group currently shows, for the card header's "select all" checkbox */
// @tg: implements:: [[openspec:task-rows#Select all tasks of a card]]
export function groupRowIds(ctx: QxViewContext, rows: GroupRow[], colKey: string): string[] {
  const g = visibleGroupRows(ctx, rows, colKey);
  return [...g.openRows, ...g.shownDone].map((r) => r.task.id);
}
