// Batch mode selection, modelled on Nautilus (GTK list views): Ctrl+Click toggles a row, Shift+Click selects a range
// instead of the selection, Ctrl+Shift+Click gives a range the anchor's state. A plain Click toggles like Ctrl+Click,
// or, with the "batchClickSelectsOnly" setting, selects only the clicked row as in Nautilus
import { withUndoNotice } from "#obsidian-plugin/view/undoNotice";
import { hintEvents } from "#obsidian-plugin/features/hints/index";
import { overdueTasks, reportOverdueToToday } from "#obsidian-plugin/view/hints/report";
import type { TaskChange } from "#obsidian-plugin/features/hints/events";
import { Notice, Platform } from "obsidian";
import type { Attachment } from "svelte/attachments";
import { platformChoiceApplies } from "@quiet-tasks/ui-obsidian/platform";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { toggleIn } from "@quiet-tasks/utilities/collections";

/** The row the user last clicked without Shift: ranges start there */
export interface BatchRange {
  anchor: string;
}

/** Modifier keys of a click; `ctrl` is Ctrl, or Cmd on macOS. `checkbox`: the click was on the row's checkbox */
export interface BatchClickMods {
  shift: boolean;
  ctrl: boolean;
  checkbox?: boolean;
}

export function batchMods(ev: MouseEvent, checkbox = false): BatchClickMods {
  return { shift: ev.shiftKey, ctrl: ev.ctrlKey || ev.metaKey, checkbox };
}

/** Whether `el` is the row of a subtask */
function isSubtaskRow(el: HTMLElement): boolean {
  return el.classList.contains("qx-is-subtask");
}

/** Which rows a range takes in: only top-level rows, only subtasks, or both */
type RangeKind = "top" | "sub" | "all";

/** The rows a range between `a` and `b` takes in: the kind of both ends when they agree, every row when they don't */
function rangeKind(a: HTMLElement, b: HTMLElement): RangeKind {
  const subA = isSubtaskRow(a);
  const subB = isSubtaskRow(b);
  return subA !== subB ? "all" : subA ? "sub" : "top";
}

/** Shown rows with a batch checkbox of the given kind, in display order */
function batchRows(ctx: QxViewContext, kind: RangeKind): HTMLElement[] {
  return [...ctx.contentEl.querySelectorAll<HTMLElement>(".qx-task[data-id]")].filter(
    (el) => el.querySelector(":scope > .qx-task-line > .qx-batch-chk") && (kind === "all" || (kind === "sub") === isSubtaskRow(el)),
  );
}

/**
 * Whether the point (`x`, `y`) of a click on the row line `lineEl` lies in the area around the row's batch checkbox
 * `box`, so a click that just misses the small checkbox still counts as a click on it. The area reaches from the
 * line's left edge to `CHECKBOX_AREA_OVERLAP` px past the left edge of the title text (while the title is edited,
 * past halfway to the text field), and as far above and below the checkbox's centre as the line's left edge is from it.
 */
export const CHECKBOX_AREA_OVERLAP = 20;

export function inCheckboxArea(lineEl: HTMLElement, box: HTMLElement, x: number, y: number): boolean {
  const line = lineEl.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  if (!b.width || !b.height) return false;
  const cx = b.left + b.width / 2;
  const cy = b.top + b.height / 2;
  const half = Math.max(cx - line.left, b.width / 2);
  const title = lineEl.querySelector(".qx-title-text")?.getBoundingClientRect();
  const next = box.nextElementSibling?.getBoundingClientRect();
  const right =
    CHECKBOX_AREA_OVERLAP +
    (title && title.left > b.right ? title.left : next && next.left > b.right ? (b.right + next.left) / 2 : b.right);
  return x >= line.left && x < right && y >= cy - half && y <= cy + half;
}

/** Make the selection exactly `ids`, touching only rows whose state changes */
function setSelection(ctx: QxViewContext, ids: Set<string>) {
  const sel = ctx.batchSelectionForEdit();
  for (const id of [...sel]) if (!ids.has(id)) sel.delete(id);
  for (const id of ids) if (!sel.has(id)) sel.add(id);
}

/**
 * Click on the row `rowEl` (task `id`) in batch mode.
 *
 * - Ctrl+Click, a click on the checkbox, or (by default) a Click: toggle the row; it becomes the anchor.
 * - Click with the "batchClickSelectsOnly" setting on for this device: select only this row; it becomes the anchor.
 * - Shift+Click: select the rows from the anchor to this row and deselect all others; the anchor stays.
 * - Ctrl+Shift+Click: give the rows from the anchor to this row the anchor's state (select them if the anchor is
 *   selected, deselect them if not); other rows keep theirs and the anchor stays.
 *
 * A range between two top-level rows takes in only top-level rows, one between two subtasks only (shown) subtasks,
 * and one between a top-level row and a subtask every shown row.
 * Without an anchor on the board (none clicked yet, or it is no longer shown), a Shift+Click toggles the row and
 * makes it the anchor, like a Ctrl+Click.
 */
// @tg: implements:: [[openspec:task-rows#Batch range selection]]
// @tg: implements:: [[openspec:task-rows#Batch selection of subtasks]]
export function batchClick(ctx: QxViewContext, id: string, rowEl: HTMLElement, mods: BatchClickMods) {
  const anchor = ctx.batchRange?.anchor;
  if (mods.shift && anchor) {
    const anchorEl = [...ctx.contentEl.querySelectorAll<HTMLElement>(".qx-task[data-id]")].find((el) => el.dataset.id === anchor);
    const rows = batchRows(ctx, anchorEl ? rangeKind(anchorEl, rowEl) : "all");
    const from = rows.findIndex((el) => el.dataset.id === anchor);
    const to = rows.indexOf(rowEl);
    if (from >= 0 && to >= 0) {
      const range = rows.slice(Math.min(from, to), Math.max(from, to) + 1).map((el) => el.dataset.id!);
      if (!mods.ctrl) {
        setSelection(ctx, new Set(range));
      } else {
        const next = new Set(ctx.batchIds);
        const on = next.has(anchor);
        for (const rid of range) {
          if (on) next.add(rid);
          else next.delete(rid);
        }
        setSelection(ctx, next);
      }
      return;
    }
  }
  ctx.batchRange = { anchor: id };
  if (!mods.shift && !mods.ctrl && !mods.checkbox && platformChoiceApplies(ctx.store.getSettings().batchClickSelectsOnly, Platform.isMobile)) {
    setSelection(ctx, new Set([id]));
    return;
  }
  const sel = ctx.batchSelectionForEdit();
  toggleIn(sel, id);
}

/** Whether all of a card's rows `ids` are in the current view's batch selection; false without rows */
export function allSelected(ctx: QxViewContext, ids: readonly string[]): boolean {
  return ids.length > 0 && ids.every((id) => ctx.batchIds.has(id));
}

/**
 * Select all of a card's rows `ids`, or deselect them if all are selected; other rows keep their state. `via`: how the
 * user did it, reported to the usage hints; left out for rows that aren't those of one card
 */
// @tg: implements:: [[openspec:task-rows#Select all tasks of a card]]
export function toggleAll(ctx: QxViewContext, ids: readonly string[], via?: "checkbox" | "menu") {
  const all = allSelected(ctx, ids);
  if (!all && via) hintEvents.trigger("card.allSelected", { via });
  const sel = ctx.batchSelectionForEdit();
  for (const id of ids) {
    if (all) sel.delete(id);
    else sel.add(id);
  }
}

/**
 * Turn batch mode on or off; either way nothing is selected afterwards, in any view. Turning it on closes the detail
 * drawer as its close button would, so that it stays closed when batch mode ends
 */
// @tg: implements:: [[openspec:task-detail#Opening and closing]]
// @tg: implements:: [[openspec:task-rows#Batch selection per view]]
// @tg: implements:: [[openspec:task-rows#Leaving batch mode]]
export function setBatchMode(ctx: QxViewContext, on: boolean) {
  if (on && !ctx.batchMode) hintEvents.trigger("batch.entered", {});
  if (on && ctx.selectedId) ctx.closeDetail();
  ctx.batchMode = on;
  ctx.batchDetail = null;
  for (const set of ctx.batchSelections.values()) set.clear();
  ctx.batchSelections.clear();
  ctx.batchRanges.clear();
}

/** How many of `tasks` and their subtasks, at any depth, are in the current view's batch selection */
export function selectedInTrees(ctx: QxViewContext, tasks: readonly TaskNode[]): number {
  const sel = ctx.batchIds;
  let n = 0;
  const walk = (t: TaskNode) => {
    if (sel.has(t.id)) n++;
    t.children.forEach(walk);
  };
  tasks.forEach(walk);
  return n;
}

/**
 * The selected tasks batch actions apply to. Per view: those of the current view's selection that are rows of the
 * board's cards (collapsed cards and collapsed completed groups included), or subtasks of such rows at any depth.
 * Tasks the board no longer shows, e.g. moved to another day with the usual task menu or hidden by a filter, stay
 * selected but are left out until the board shows them again. Global scope: every selected task that still exists,
 * whatever the board shows.
 */
// @tg: implements:: [[openspec:task-operations#Batch actions]]
// @tg: implements:: [[openspec:task-rows#Global batch selection]]
export function batchSelection(ctx: QxViewContext): string[] {
  const sel = ctx.batchIds;
  const board = ctx.globalBatchSelection ? null : ctx.boardTaskIds;
  if ((!board && !ctx.globalBatchSelection) || !sel.size) return [];
  const out: string[] = [];
  const walk = (t: TaskNode, shown: boolean) => {
    shown ||= !board || board.has(t.id);
    if (shown && sel.has(t.id)) out.push(t.id);
    for (const c of t.children) walk(c, shown);
  };
  for (const l of ctx.store.lists) for (const t of l.tasks) walk(t, false);
  return out;
}

/**
 * Whether a click outside batch mode turns it on: with Shift or Ctrl (Cmd on macOS) held, on a row or a card's header
 */
export function entersBatch(ev: MouseEvent): boolean {
  return ev.shiftKey || ev.ctrlKey || ev.metaKey;
}

/**
 * Shift+Click or Ctrl+Click on a row (a top-level task or a subtask) outside batch mode: turn batch mode on and select
 * the row as a Click would, so it becomes the anchor of later Shift+Clicks
 */
// @tg: implements:: [[openspec:task-rows#Enter batch mode with Shift+click or Ctrl+click]]
export function enterBatchWith(ctx: QxViewContext, id: string, rowEl: HTMLElement, mods: BatchClickMods) {
  setBatchMode(ctx, true);
  batchClick(ctx, id, rowEl, { ...mods, shift: false });
  ctx.render();
}

/** Parts of a card's header whose clicks have a meaning of their own; the list icon opens the list's appearance */
const HEAD_CONTROLS = "button, a, input, .clickable-icon, .qx-list-ic";

/**
 * Shift+Click or Ctrl+Click on a card's header outside batch mode: turn batch mode on and select the rows `ids`, those
 * of the header's "select all" checkbox. The header's own click (collapsing the card) doesn't run then. A card without
 * rows, and any other click, is left alone.
 */
// @tg: implements:: [[openspec:task-rows#Enter batch mode from a card header]]
export function batchHead(ctx: QxViewContext, ids: () => string[]): Attachment<HTMLElement> {
  return (head) => {
    const applies = (ev: MouseEvent) => !ctx.batchMode && entersBatch(ev) && !(ev.target as Element).closest(HEAD_CONTROLS);
    // Shift+click selects tasks, not text
    const onMouseDown = (ev: MouseEvent) => {
      if (ev.shiftKey && applies(ev)) ev.preventDefault();
    };
    // Svelte's delegated click handlers run after this listener on the element itself, so they can be stopped here
    const onClick = (ev: MouseEvent) => {
      if (!applies(ev)) return;
      const rows = ids();
      if (!rows.length) return;
      ev.stopPropagation();
      setBatchMode(ctx, true);
      setSelection(ctx, new Set(rows));
      hintEvents.trigger("card.allSelected", { via: "header" });
      ctx.render();
    };
    head.addEventListener("mousedown", onMouseDown);
    head.addEventListener("click", onClick);
    return () => {
      head.removeEventListener("mousedown", onMouseDown);
      head.removeEventListener("click", onClick);
    };
  };
}

/** What a batch action does, as reported to the usage hints */
export type BatchAction = { action: TaskChange; value?: string };

/**
 * Apply a batch action to every selected task and report how many tasks `fn` changed. Batch mode and the selection
 * stay, so another action can follow. Used by the batch bar and by the task menu of a selected row.
 */
// @tg: implements:: [[openspec:task-operations#Batch actions]]
// @tg: implements:: [[decisions#Only the user ends batch mode]]
// @tg: implements:: [[openspec:task-rows#Leaving batch mode]]
export async function runBatch(ctx: QxViewContext, fn: (ids: string[]) => Promise<number>, msg: (n: number) => string, action: BatchAction) {
  await runBatchOn(ctx, batchSelection(ctx), fn, msg, { action });
}

/**
 * `runBatch` on the tasks `ids` taken from the selection (e.g. a dragged selection without nested subtasks); `msg` is
 * optional. Tasks that `fn` deleted drop out of the selection.
 * `action`, if given, is reported to the usage hints
 */
export async function runBatchOn(
  ctx: QxViewContext,
  ids: string[],
  fn: (ids: string[]) => Promise<number>,
  msg?: (n: number) => string,
  { action }: { action?: BatchAction } = {}
) {
  if (!ids.length) return;
  if (action) hintEvents.trigger("batch.action", { ...action, count: ids.length });
  if (action?.action === "reschedule" && action.value === "today") reportOverdueToToday(ctx.store, overdueTasks(ctx.store, ids));
  // The batch bar's and the task menu's actions (they name `action`) get the undo notice on touch devices, which then
  // says what `msg` would
  let n = 0;
  const run = async () => (n = await fn(ids));
  const undoShown = action ? await withUndoNotice(ctx.store, run, () => (n > 0 && msg ? msg(n) : null)) : (await run(), false);
  ctx.forgetTasks(ids.filter((id) => !ctx.store.find(id)));
  ctx.render();
  if (n > 0 && msg && !undoShown) new Notice(msg(n));
}

/**
 * Whether a task menu opened on task `id` acts on the whole batch selection: batch mode is on, the task is selected
 * and so is at least one other task. With the task selected alone, the usual menu for that task is shown.
 */
// @tg: implements:: [[openspec:task-rows#Task menu of a batch selection]]
export function menuActsOnBatch(ctx: QxViewContext, id: string): boolean {
  if (!ctx.batchMode || !ctx.batchIds.has(id)) return false;
  const ids = batchSelection(ctx);
  return ids.length > 1 && ids.includes(id);
}
