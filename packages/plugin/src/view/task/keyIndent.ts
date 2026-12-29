// Alt+→ and Alt+←: make the selected task a subtask of the task above it, and a subtask a top-level task again. The
// results are those of a drop on the right half of the row above, and of a drop below the task it belongs to
import { Notice } from "obsidian";
import { humanDate } from "@quiet-tasks/task-views/dateLabels";
import { tr } from "@quiet-tasks/i18n";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { ensureManualSort } from "./dragBase";
import { dayIdsOf, keyTargets, openRows, reveal, rowOf } from "./keyMove";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/** The cards of every board: "the task above" is looked for in the card of the task */
const CARD = ".qx-list-section, .qx-col, .qx-day-card, .qx-quad-card";

/** The card (or, on boards without cards, the element) whose rows stand around the row of a task; null without a row */
function cardOf(ctx: QxViewContext, id: string): HTMLElement | null {
  const row = rowOf(ctx, id);
  return row?.closest<HTMLElement>(CARD) ?? row?.parentElement ?? null;
}

/** Whether Alt+→ applies to the task: an open top-level task the board shows as a row */
// @tg: implements:: [[openspec:commands#Clipboard and keyboard move commands]]
export function canIndent(ctx: QxViewContext, t: TaskNode): boolean {
  return isOpenStatus(t.status) && !ctx.store.parentOf(t.id) && !!rowOf(ctx, t.id);
}

/** Whether Alt+← applies to the task: an open subtask */
export function canUnindent(ctx: QxViewContext, t: TaskNode): boolean {
  return isOpenStatus(t.status) && !!ctx.store.parentOf(t.id);
}

/**
 * Make the selected open top-level task, or those of the batch selection together, the last subtasks of the open
 * top-level task shown above it in its card. As with a drop only a top-level task takes subtasks, so subtasks stay where
 * they are. Batch mode and the selection are kept. `id`: this task instead, as for `unindentSelection`
 */
// @tg: implements:: [[openspec:task-operations#Indenting tasks with the keyboard]]
// @tg: implements:: [[decisions#Alt with the arrow keys indents]]
export async function indentSelection(ctx: QxViewContext, id?: string): Promise<void> {
  const open = keyTargets(ctx, id).filter((h) => isOpenStatus(h.task.status));
  if (!open.length) return;
  const top = open.filter((h) => !ctx.store.parentOf(h.task.id));
  if (!top.length) {
    new Notice(tr("view.cannotIndentSubtask"));
    return;
  }
  const cards = new Set(top.map((h) => cardOf(ctx, h.task.id)));
  const [card] = cards;
  if (cards.has(null) || !card) {
    new Notice(tr("view.cannotIndentHere"));
    return;
  }
  if (cards.size > 1) {
    new Notice(tr("view.selectTasksOfOneCard"));
    return;
  }
  // "Waiting for" and "Goals" also show subtasks as rows of their own: these take no subtasks
  const shown = openRows(ctx, card).filter((x) => !ctx.store.parentOf(x));
  const ids = shown.filter((x) => top.some((h) => h.task.id === x));
  const parent = shown[shown.indexOf(ids[0]) - 1];
  if (!ids.length || !parent) return;
  ctx.expanded.add(parent);
  await ctx.store.nestTasks(ids, parent);
  reveal(ctx, ids[0]);
}

/**
 * Make the selected open subtask, or the selected subtasks of one task together, stand right after the task they belong
 * to: as top-level tasks, or one level up for a subtask of a subtask. On a day card they also get its day and a place in
 * its order, as with a drop there. Batch mode and the selection are kept
 */
// @tg: implements:: [[openspec:task-operations#Unindenting subtasks with the keyboard]]
export async function unindentSelection(ctx: QxViewContext, id?: string): Promise<void> {
  const store = ctx.store;
  const subs = keyTargets(ctx, id).filter((h) => canUnindent(ctx, h.task));
  if (!subs.length) return;
  const outer = new Set(store.outermostIds(subs.map((h) => h.task.id)));
  const parents = new Set([...outer].map((id) => store.parentOf(id)!));
  if (parents.size > 1) {
    new Notice(tr("view.selectSubtasksOfOneTask"));
    return;
  }
  const [parent] = parents;
  const ids = parent.children.filter((c) => outer.has(c.id)).map((c) => c.id);
  const one = ids.length === 1;
  const grand = store.parentOf(parent.id);
  const siblings = grand ? grand.children : store.find(parent.id)!.list.tasks;
  const before = siblings[siblings.indexOf(parent) + 1]?.id ?? null;

  if (grand) {
    if (one) await store.moveSubtask(ids[0], grand.id, before);
    else await store.batchMoveSubtasks(ids, grand.id, before);
    reveal(ctx, ids[0]);
    return;
  }
  await ensureManualSort(ctx);
  const date = rowOf(ctx, parent.id)?.closest<HTMLElement>(".qx-day-card[data-date]")?.dataset.date;
  if (date) {
    const dayIds = dayIdsOf(ctx, date).filter((x) => !ids.includes(x));
    const at = dayIds.indexOf(parent.id);
    const next = at < 0 ? null : (dayIds[at + 1] ?? null);
    const moved = ids.some((id) => store.find(id)?.task.due !== date);
    if (one) await store.rescheduleIntoDay(ids[0], date, dayIds, next, { toTopLevel: true });
    else await store.batchRescheduleIntoDay(ids, date, dayIds, next, { toTopLevel: true });
    if (moved) new Notice(tr("view.rescheduledTo", { date: humanDate(date) }));
  } else {
    const list = store.find(parent.id)!.list.name;
    if (one) await store.moveTask(ids[0], list, before, true);
    else await store.batchMoveTo(ids, list, before);
  }
  reveal(ctx, ids[0]);
}
