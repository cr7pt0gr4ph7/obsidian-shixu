// Moving tasks with the keyboard (Alt+↑/↓) and with the task menu's "Move up" / "Move down": the result of dropping the
// task on the neighbouring row, across the edge of a card on a fresh key press, among the siblings of a subtask, as a
// block in batch mode, and from quadrant to quadrant in "Matrix"
import { Notice } from "obsidian";
import { flushSync } from "svelte";
import { humanDate, today } from "../../parser/dates";
import { tr } from "../../i18n";
import type { TaskNode } from "../../store";
import type { QxViewContext } from "../context.svelte";
import { isHistorySection } from "../sections";
import { dayOrderIds } from "../boards/days";
import { batchSelection } from "./batchSelect";

export type MoveDir = -1 | 1;

/** Cards whose open top-level tasks have a manual order: day cards of "My day" and "My week" and list cards */
const ORDERED_CARD = ".qx-day-card[data-date], .qx-list-section[data-list], .qx-col[data-list]";

/** The quadrants of "Matrix" in the order Ⅰ, Ⅱ, Ⅲ, Ⅳ, with their flags and titles */
export const QUADRANTS = [
  { important: true, urgent: true, title: () => tr("common.importantUrgent") },
  { important: true, urgent: false, title: () => tr("view.importantNotUrgent") },
  { important: false, urgent: true, title: () => tr("view.urgentNotImportant") },
  { important: false, urgent: false, title: () => tr("view.neitherImportantNorUrgent") },
] as const;

/** Index of a task's quadrant in QUADRANTS */
export function quadrantOf(t: TaskNode): number {
  return QUADRANTS.findIndex((q) => q.important === t.important && q.urgent === t.urgent);
}

/** Boards whose tasks have no manual order: the keys show a notice there (subtasks still move among their siblings) */
const UNORDERED = new Set(["recurring", "month", "schedule", "waiting", "goals"]);

/** Whether the shown board has no manual order; the timeline of "My day" and "My week" places tasks by their time */
const isUnordered = (ctx: QxViewContext) => UNORDERED.has(ctx.section) || ctx.planBoard();

/** The undo group of a run of keyboard moves of these tasks (see `TaskStore.groupUndo`) */
function undoGroup(ids: string[]): string {
  return `keyboard-move:${[...ids].sort().join(",")}`;
}

/** The shown row of a task */
function rowOf(ctx: QxViewContext, id: string): HTMLElement | null {
  return ctx.contentEl.querySelector<HTMLElement>(`.qx-task[data-id="${CSS.escape(id)}"]`);
}

/** Ids of the open top-level task rows a card shows, in display order */
function openRows(ctx: QxViewContext, card: HTMLElement): string[] {
  return [...card.querySelectorAll<HTMLElement>(".qx-task[data-id]")]
    .filter((el) => !el.parentElement?.closest(".qx-task"))
    .map((el) => el.dataset.id!)
    .filter((id) => ctx.store.find(id)?.task.status === " ");
}

/** The open tasks of a day card's date in display order: the numbers a move in that day writes */
function dayIdsOf(ctx: QxViewContext, date: string): string[] {
  return dayOrderIds(ctx, date, date === today(), true);
}

/** Switch to the sort mode "Manual" before a move, as a drop on a row does; the notice says why the rows jump */
async function ensureManualSort(ctx: QxViewContext) {
  const st = ctx.store.getSettings();
  if (st.sortMode === "manual") return;
  st.sortMode = "manual";
  await ctx.saveSettings();
  new Notice(tr("view.sortModeManual"));
}

/** Keep the moved task in view after the board shows it in its new place */
function reveal(ctx: QxViewContext, id: string) {
  flushSync();
  rowOf(ctx, id)?.scrollIntoView({ block: "nearest" });
}

/**
 * Whether Alt+↑/↓ can move the open task `t` on the current board: a subtask on every board, a top-level task where
 * tasks have a manual order and in "Matrix". The commands "Move selected task up/down" are available then
 */
// @tg: implements:: [[openspec:commands#Clipboard and keyboard move commands]]
export function keyMoveApplies(ctx: QxViewContext, t: TaskNode): boolean {
  if (t.status !== " ") return false;
  return !!ctx.store.parentOf(t.id) || boardMoves(ctx);
}

/** Whether the board moves top-level tasks with Alt+↑/↓ (reordering them, or changing the quadrant in "Matrix") */
export function boardMoves(ctx: QxViewContext): boolean {
  return !isUnordered(ctx) && ctx.section !== "stats" && ctx.section !== "memos" && !isHistorySection(ctx.section);
}

/**
 * Whether the task menu of `t` offers "Move up" and "Move down": open tasks shown in a card whose tasks Alt+↑/↓
 * reorder (subtasks move among their siblings on every board)
 */
// @tg: implements:: [[openspec:task-rows#Task menu]]
export function menuMoves(ctx: QxViewContext, t: TaskNode): boolean {
  if (t.status !== " ") return false;
  if (ctx.store.parentOf(t.id)) return true;
  if (isUnordered(ctx) || ctx.section === "matrix") return false;
  return !!rowOf(ctx, t.id)?.closest(ORDERED_CARD);
}

/**
 * Move the selected task, or in batch mode the selected tasks, one place up (`dir` -1) or down (1); `id`: the task of
 * a task menu instead. `repeat`: the key is held down, so the task stops at the edge of its card (and of its quadrant).
 * Exported so that commands can call it.
 */
// @tg: implements:: [[openspec:task-operations#Moving tasks with the keyboard]]
// @tg: implements:: [[openspec:task-operations#Keyboard moves of a batch selection]]
export async function moveSelection(ctx: QxViewContext, dir: MoveDir, { id, repeat = false }: { id?: string; repeat?: boolean } = {}): Promise<void> {
  const ids = id ? [id] : ctx.batchMode ? batchSelection(ctx) : ctx.selectedId ? [ctx.selectedId] : [];
  const hits = ids.map((x) => ctx.store.find(x)).filter((h) => !!h);
  if (!hits.length) return;

  if (hits.length === 1) {
    const t = hits[0].task;
    if (t.status !== " ") return;
    if (ctx.store.parentOf(t.id)) return moveSubtask(ctx, t, dir);
  }
  if (ctx.section === "matrix") return moveQuadrant(ctx, hits.map((h) => h.task), dir, repeat);
  if (isUnordered(ctx)) {
    new Notice(tr("view.cannotReorderHere"));
    return;
  }
  if (ctx.section === "stats" || ctx.section === "memos") return;

  const open = hits.filter((h) => h.task.status === " ");
  if (!open.length) return;
  const rows = open.map((h) => rowOf(ctx, h.task.id));
  const cards = rows.map((r) => r?.closest<HTMLElement>(ORDERED_CARD) ?? null);
  const card = cards[0];
  if (open.length > 1 && (open.some((h) => !h.list.tasks.includes(h.task)) || cards.some((c) => c !== card))) {
    new Notice(tr("view.selectTasksOfOneCard"));
    return;
  }
  if (!card) return;
  const shown = openRows(ctx, card);
  const block = shown.filter((x) => open.some((h) => h.task.id === x));
  if (!block.length) return;
  const first = shown.indexOf(block[0]);
  const last = shown.indexOf(block[block.length - 1]);
  const neighbour = dir < 0 ? shown[first - 1] : shown[last + 1];
  const group = undoGroup(block);

  if (neighbour) {
    const ref = dir < 0 ? { before: neighbour } : { after: neighbour };
    await ensureManualSort(ctx);
    const date = card.dataset.date;
    const list = card.dataset.list;
    const moved = date
      ? await ctx.store.groupUndo(group, () => ctx.store.reorderDayBlock(dayIdsOf(ctx, date), block, ref))
      : list
        ? await ctx.store.groupUndo(group, () => ctx.store.moveBlock(block, list, ref))
        : false;
    if (!moved) ctx.refresh();
    reveal(ctx, block[0]);
    return;
  }
  // At the edge of the card: a single task goes on into the neighbouring card on a fresh key press
  if (block.length > 1 || repeat) return;
  await moveAcrossCards(ctx, block[0], card, dir, group);
}

/**
 * Move a task from the edge of its card into the next card (`dir` 1: to its top) or the previous one (-1: below its
 * open tasks), as a drop there does: another day reschedules it, another list moves it there. A collapsed card is
 * expanded. Nothing happens at the first and the last card.
 */
// @tg: implements:: [[openspec:task-operations#Keyboard moves across cards]]
async function moveAcrossCards(ctx: QxViewContext, id: string, card: HTMLElement, dir: MoveDir, group: string) {
  const kind = card.dataset.date ? "[data-date]" : "[data-list]";
  const cards = [...ctx.contentEl.querySelectorAll<HTMLElement>(ORDERED_CARD)].filter((c) => c.matches(kind));
  const next = cards[cards.indexOf(card) + dir];
  if (!next) return;
  const date = next.dataset.date;
  if (date) {
    ctx.collapsedGroups.delete(`${ctx.section}:${date}`);
    const dayIds = dayIdsOf(ctx, date).filter((x) => x !== id);
    await ensureManualSort(ctx);
    const moved = await ctx.store.groupUndo(group, () => ctx.store.rescheduleIntoDay(id, date, dayIds, dir > 0 ? (dayIds[0] ?? null) : null));
    if (moved) new Notice(tr("view.rescheduledTo", { date: humanDate(date) }));
    reveal(ctx, id);
    return;
  }
  const list = next.dataset.list!;
  if (ctx.collapsedGroups.delete(`${ctx.section === "unscheduled" ? "undated" : "all"}:${list}`)) flushSync();
  const target = openRows(ctx, next);
  const ref = dir > 0 ? (target[0] ? { before: target[0] } : {}) : target.length ? { after: target[target.length - 1] } : {};
  await ensureManualSort(ctx);
  await ctx.store.groupUndo(group, () => ctx.store.moveBlock([id], list, ref));
  reveal(ctx, id);
}

/** Move a subtask one place among the open subtasks of its parent; it stops at the first and the last place */
// @tg: implements:: [[openspec:task-operations#Keyboard moves of subtasks]]
async function moveSubtask(ctx: QxViewContext, t: TaskNode, dir: MoveDir) {
  const parent = ctx.store.parentOf(t.id);
  if (!parent) return;
  const siblings = parent.children.filter((c) => c.status === " ");
  const target = siblings[siblings.indexOf(t) + dir];
  if (!target) return;
  await ctx.store.groupUndo(undoGroup([t.id]), () => ctx.store.reorderSibling(t.id, target.id, dir > 0));
  reveal(ctx, t.id);
}

/**
 * "Matrix": move top-level tasks to the next quadrant (`dir` 1) or the previous one (-1), one quadrant per fresh key
 * press, as a drop on that quadrant does; selected subtasks are left out. The sort mode stays as it is.
 */
// @tg: implements:: [[openspec:matrix-board#Changing priority with the keyboard]]
async function moveQuadrant(ctx: QxViewContext, tasks: TaskNode[], dir: MoveDir, repeat: boolean) {
  if (repeat) return;
  const top = tasks.filter((t) => !ctx.store.parentOf(t.id));
  const nextOf = (t: TaskNode) => QUADRANTS[quadrantOf(t) + dir] ?? null;
  if (!top.length) return;
  const group = undoGroup(top.map((t) => t.id));
  const n = await ctx.store.groupUndo(group, () =>
    ctx.store.batchSetPriority(
      top.map((t) => t.id),
      (t) => {
        const q = nextOf(t);
        return q ? { important: q.important, urgent: q.urgent } : null;
      }
    )
  );
  if (!n) return;
  if (top.length === 1) new Notice(tr("view.movedToQuadrant", { title: QUADRANTS[quadrantOf(top[0])].title() }));
  reveal(ctx, top[0].id);
}
