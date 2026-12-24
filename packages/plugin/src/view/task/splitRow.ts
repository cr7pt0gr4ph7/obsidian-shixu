// A top-level task row split in two halves for a dragged task ("dropRightHalfNests"): which half the pointer is on, and
// the two hints over the row that say what a drop there does
import { Platform } from "obsidian";
import type { Attachment } from "svelte/attachments";
import { tr } from "@quiet-tasks/i18n";
import { platformChoiceApplies } from "@quiet-tasks/ui-obsidian/platform";
import { findTask } from "@quiet-tasks/task-parser/tree";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { isCoarsePointer } from "@quiet-tasks/ui-controls/touch";
import { draggedIds, TASK } from "./dragBase";
import { cardEffectAt } from "./dropZone";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/**
 * Whether "dropRightHalfNests" applies on this device: the line of a top-level task row is then split in two halves,
 * "Insert as top-level task" on the left and "Insert as sub-task" on the right (see dropHints)
 */
// @tg: implements:: [[openspec:task-operations#Making a task a subtask by drag and drop]]
export function splitRows(ctx: QxViewContext): boolean {
  return platformChoiceApplies(ctx.store.getSettings().dropRightHalfNests, Platform.isMobile);
}

/** Whether the dragged tasks can go under or next to task `taskId`: it is none of them and not inside one of them */
export function fitsAt(ctx: QxViewContext, taskId: string): boolean {
  const dragged = draggedIds(ctx);
  return (
    dragged.length > 0 &&
    dragged.every((id) => {
      const hit = ctx.store.find(id);
      return id !== taskId && !!hit && !findTask(hit.task.children, taskId);
    })
  );
}

/** The half of the task row `row` the pointer is on: "sub" on the right half of the whole row, else "top" */
export function rowHalf(row: HTMLElement, ev: DragEvent): "top" | "sub" {
  const box = row.getBoundingClientRect();
  return ev.clientX > box.left + box.width / 2 ? "sub" : "top";
}

/** Whether the row of task `taskId` is split in halves for this drag: the setting applies, it is a top-level task, and the dragged tasks fit there */
export function splitsRow(ctx: QxViewContext, taskId: string): boolean {
  return splitRows(ctx) && !ctx.store.parentOf(taskId) && fitsAt(ctx, taskId);
}

/** The overlay of drop hints, while one is shown, the row it is shown over and the text over its left half */
let hints: { el: HTMLElement; row: HTMLElement; top: string | null } | null = null;

/**
 * Show the two drop hints over the line of the split task row `row`: `top`, what a drop on its left half does (null: no
 * hint there), and "Insert as sub-task" over its right half, the one under the pointer (`side`) highlighted. The overlay is
 * positioned over the line in the view's root element and ignores the pointer, so the row still gets the drag events
 */
// @tg: implements:: [[openspec:task-rows#Drop area hints]] {reviewed: "fp:d24c91e4d5bf"}
function showDropHints(ctx: QxViewContext, row: HTMLElement, line: HTMLElement, side: "top" | "sub", top: string | null) {
  if (hints?.row !== row || hints.top !== top || !hints.el.isConnected) {
    hideDropHints();
    const doc = ctx.contentEl.ownerDocument;
    const el = doc.createElement("div");
    el.className = "qx-drop-hints";
    for (const [cls, text] of [["is-top", top], ["is-sub", tr("view.dropHintSubtask")]] as const) {
      const half = doc.createElement("div");
      half.className = `qx-drop-hint ${cls}`;
      if (text === null) half.classList.add("is-empty");
      half.textContent = text;
      el.appendChild(half);
    }
    ctx.contentEl.appendChild(el);
    hints = { el, row, top };
  }
  const rowBox = row.getBoundingClientRect();
  const lineBox = line.getBoundingClientRect();
  const el = hints.el;
  Object.assign(el.style, { left: `${rowBox.left}px`, top: `${lineBox.top}px`, width: `${rowBox.width}px`, height: `${lineBox.height}px` });
  // An ancestor of the view can be the containing block of `position: fixed` (seen in Obsidian: the overlay landed a
  // line too low and too far right), so correct by where the overlay actually is
  const at = el.getBoundingClientRect();
  if (at.left !== rowBox.left || at.top !== lineBox.top) {
    el.style.left = `${2 * rowBox.left - at.left}px`;
    el.style.top = `${2 * lineBox.top - at.top}px`;
  }
  hints.el.children[0].classList.toggle("is-active", side === "top");
  hints.el.children[1].classList.toggle("is-active", side === "sub");
}

/** Remove the drop hints (of `row` only, when given) */
export function hideDropHints(row?: HTMLElement) {
  if (!hints || (row && hints.row !== row)) return;
  hints.el.remove();
  hints = null;
}

/**
 * What a drop on the left half of row `row` does, as its hint says: the effect of the card around it, or "Insert as
 * top-level task" where the row itself takes the place (`placesTopLevel`: a list or day row). A completed task has no
 * place in a day's order, so on a day row the card takes it. Null where the card refuses the drop
 */
// @tg: implements:: [[openspec:task-rows#Drop area hints]]
function topHint(ctx: QxViewContext, row: HTMLElement, placesTopLevel: boolean): string | null {
  const effect = cardEffectAt(ctx, row);
  const ids = draggedIds(ctx);
  const closed = ids.length === 1 && !ctx.draggingGroup && !isOpenStatus(ctx.store.find(ids[0])?.task.status);
  if (effect && (!placesTopLevel || closed)) return effect.refuses?.(ids) ? null : effect.hint(ids);
  return tr("view.dropHintTopLevel");
}

/**
 * Drop hints of a top-level task row: while a task is dragged over the row's own line (`.qx-task-line`, not the rest
 * of the row) and the row is split for that drag (splitsRow), the two hints are shown over the line. Capture
 * listeners, so targets inside the row that stop the event don't keep them from following the pointer
 */
// @tg: implements:: [[openspec:task-rows#Drop area hints]]
export function dropHints(ctx: QxViewContext, taskId: string, placesTopLevel = false): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  return (row) => {
    const over = (ev: DragEvent) => {
      const line = row.querySelector<HTMLElement>(":scope > .qx-task-line");
      const onLine = !!line && line.contains(ev.target as Node);
      if (line && onLine && ev.dataTransfer?.types.includes(TASK) && splitsRow(ctx, taskId)) showDropHints(ctx, row, line, rowHalf(row, ev), topHint(ctx, row, placesTopLevel));
      else hideDropHints(row);
    };
    const leave = (ev: DragEvent) => {
      if (!row.contains(ev.relatedTarget as Node | null)) hideDropHints(row);
    };
    const drop = () => hideDropHints(row);
    row.addEventListener("dragover", over, true);
    row.addEventListener("dragleave", leave, true);
    row.addEventListener("drop", drop, true);
    return () => {
      row.removeEventListener("dragover", over, true);
      row.removeEventListener("dragleave", leave, true);
      row.removeEventListener("drop", drop, true);
      hideDropHints(row);
    };
  };
}
