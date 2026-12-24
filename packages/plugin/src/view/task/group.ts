// Task groups: which rows a group shows (open tasks, then completed tasks while expanded, one page at a time)
import type { TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/** `parent`: the task of a subtask listed on its own (the "Waiting for" board), named in its meta */
export type GroupRow = TaskHit & { parent?: TaskNode | null };

/** Default number of completed tasks a group shows before "Load more" */
export const DONE_PAGE = 20;

/** Splits a group's rows into open rows and the completed rows it currently shows */
export function visibleGroupRows(ctx: QxViewContext, rows: GroupRow[], colKey: string) {
  const openRows = rows.filter((r) => isOpenStatus(r.task.status));
  const doneRows = rows.filter((r) => !isOpenStatus(r.task.status));
  const expanded = !!ctx.query || ctx.expandedDoneCols.has(colKey);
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
