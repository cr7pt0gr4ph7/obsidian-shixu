// The page of a single list as a whole, for the menu of its title
import type { ListInfo, TaskHit } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { groupRowIds } from "#obsidian-plugin/view/task/group";
import { statusColKey, statusColumnRowIds, statusColumns } from "./columns";
import { listRows } from "./lists";

/** Ids of the rows the page of list `l` shows in its current layout, for "Select all" in the title's menu */
// @tg: implements:: [[openspec:task-rows#Select all from a card's menu]]
export function listPageRowIds(ctx: QxViewContext, l: ListInfo): string[] {
  // The quadrants show every task they hold
  if (ctx.matrixShown()) return [...(ctx.boardTaskIds ?? [])];
  const board = ctx.boardLayout() === "kanban";
  const rows: TaskHit[] = listRows(ctx, l);
  if (ctx.statusGrouped()) return statusColumns(ctx, rows).flatMap((c) => statusColumnRowIds(ctx, c, statusColKey(!board, l.name, c.key)));
  return groupRowIds(ctx, rows, `${board ? "col" : "single"}:${l.name}`);
}
