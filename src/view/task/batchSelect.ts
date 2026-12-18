// Batch mode selection: toggling single rows and Shift+click ranges
import type { ShixuViewContext } from "../context.svelte";

/**
 * Range selection in progress. `anchor` is the row the user last toggled without Shift and `checked` the state it
 * got; a Shift+click gives every row between the anchor and the clicked row that state. `base` is the selection
 * before the first Shift+click while Shift is held: each further Shift+click starts again from it, so rows that
 * fall out of the range get their earlier state back. Releasing Shift commits the range (`base` becomes null).
 */
export interface BatchRange {
  anchor: string;
  checked: boolean;
  base: Set<string> | null;
}

/** Top-level rows with a batch checkbox, in display order */
function batchRows(ctx: ShixuViewContext): HTMLElement[] {
  return [...ctx.contentEl.querySelectorAll<HTMLElement>(".sx-task[data-id]")].filter((el) =>
    el.querySelector(":scope > .sx-task-line > .sx-batch-chk"),
  );
}

/** Toggle one row and make it the anchor of later Shift+click ranges */
function toggleOne(ctx: ShixuViewContext, id: string) {
  const checked = !ctx.batchIds.has(id);
  if (checked) ctx.batchIds.add(id);
  else ctx.batchIds.delete(id);
  ctx.batchRange = { anchor: id, checked, base: null };
}

/**
 * Click on the row `rowEl` (task `id`) in batch mode. Without Shift, or without an anchor on the board, the row is
 * toggled. With Shift, the rows from the anchor to this row get the anchor's state; rows outside the range keep the
 * state they had before Shift was pressed.
 */
// @tg: implements:: [[openspec:task-rows#Batch range selection]]
export function batchClick(ctx: ShixuViewContext, id: string, rowEl: HTMLElement, shift: boolean) {
  const range = ctx.batchRange;
  if (!shift || !range) {
    toggleOne(ctx, id);
    return;
  }
  const rows = batchRows(ctx);
  const from = rows.findIndex((el) => el.dataset.id === range.anchor);
  const to = rows.indexOf(rowEl);
  if (from < 0 || to < 0) {
    toggleOne(ctx, id);
    return;
  }
  if (!range.base) range.base = new Set(ctx.batchIds);
  const inRange = new Set(rows.slice(Math.min(from, to), Math.max(from, to) + 1).map((el) => el.dataset.id!));
  const next = new Set(range.base);
  for (const rid of inRange) {
    if (range.checked) next.add(rid);
    else next.delete(rid);
  }
  for (const rid of [...ctx.batchIds]) if (!next.has(rid)) ctx.batchIds.delete(rid);
  for (const rid of next) if (!ctx.batchIds.has(rid)) ctx.batchIds.add(rid);
}

/** Shift was released (or the window lost focus): keep the current range */
// @tg: implements:: [[openspec:task-rows#Batch range selection]]
export function commitBatchRange(ctx: ShixuViewContext) {
  if (ctx.batchRange) ctx.batchRange.base = null;
}

/** Turn batch mode on or off; either way nothing is selected afterwards */
export function setBatchMode(ctx: ShixuViewContext, on: boolean) {
  ctx.batchMode = on;
  ctx.batchIds.clear();
  ctx.batchRange = null;
}
