// What every drag and drop target of the view builds on: the drag data types, listeners as Svelte attachments, the one
// drop mark, the dragged tasks, and the question before a dragged selection turns subtasks into top-level tasks
import { Notice } from "obsidian";
import type { Attachment } from "svelte/attachments";
import { tr } from "../../i18n";
import type { QxViewContext } from "../context.svelte";
import { SubtasksToTopLevelModal } from "../modals/subtasksToTopLevel";

export const TASK = "text/qx-task";
/** Drag data: the ids of a dragged batch selection, one per line, for a drop outside the view (see noteDrop.ts) */
export const TASKS = "text/qx-tasks";
export const COL = "text/qx-col";

export type On = <K extends keyof HTMLElementEventMap>(type: K, listener: (ev: HTMLElementEventMap[K]) => void) => void;

/**
 * Run `bind` with `on(type, listener)`, which adds listeners to the element; the attachment's cleanup removes them.
 * Plain add/removeEventListener instead of an AbortSignal: rows are mounted by the hundred, and an AbortController
 * per row was a measurable part of rendering a board
 */
export function listeners(bind: (el: HTMLElement, on: On) => void | (() => void)): Attachment<HTMLElement> {
  return (el) => {
    const added: [string, EventListener][] = [];
    const on: On = (type, listener) => {
      el.addEventListener(type, listener);
      added.push([type, listener as EventListener]);
    };
    const extra = bind(el, on);
    return () => {
      for (const [type, listener] of added) el.removeEventListener(type, listener);
      if (typeof extra === "function") extra();
    };
  };
}

export const MARKS = ["is-drag-over", "is-drop-before", "is-drop-after", "is-drop-into"] as const;
export type Mark = (typeof MARKS)[number];

/**
 * Remove every drop mark set by these attachments. Sidebar entries are left alone: their marks are Svelte state
 * (RailListItem, MemoBoard), which a removed class would no longer match
 */
export function clearDropMarks(ctx: QxViewContext) {
  ctx.contentEl
    .querySelectorAll(MARKS.map((m) => `.${m}:not(.qx-rail-item)`).join(", "))
    .forEach((el) => el.classList.remove(...MARKS));
}

/**
 * Mark `el` as the place where the dragged item would land. Targets are nested (rows in rows, rows and end zones
 * in day cards and list sections, which also take drops): only the innermost one under the pointer is marked, so
 * marks left on the others are cleared first
 */
// @tg: implements:: [[openspec:task-rows#Drop indicators]]
export function markDrop(ctx: QxViewContext, el: HTMLElement, mark: Mark) {
  if (el.classList.contains(mark)) return;
  clearDropMarks(ctx);
  el.classList.add(mark);
}

/** Unmark `el` when the pointer leaves it, but not when it only moves onto one of its children */
export function unmarkOnLeave(el: HTMLElement, ev: DragEvent) {
  if (!el.contains(ev.relatedTarget as Node | null)) el.classList.remove(...MARKS);
}

/** The tasks being dragged: the dragged batch selection, or the one dragged task */
export function draggedIds(ctx: QxViewContext): string[] {
  return ctx.draggingGroup ?? (ctx.draggingTaskId ? [ctx.draggingTaskId] : []);
}

/** Refuse the drop here, and keep the targets around this one from taking it (and showing a mark) */
export function refuse(ctx: QxViewContext, ev: DragEvent) {
  ev.stopPropagation();
  clearDropMarks(ctx);
}

/**
 * Before a dragged batch selection turns subtasks into top-level tasks: unless "confirmSubtasksToTopLevel" is off,
 * ask, listing them. "Do not ask in the future" turns the setting off. Resolves with whether to go ahead
 */
// @tg: implements:: [[openspec:task-rows#Dragging a batch selection]]
export async function confirmSubtasksToTopLevel(ctx: QxViewContext, ids: string[]): Promise<boolean> {
  const subs = ids.flatMap((id) => {
    const parent = ctx.store.parentOf(id);
    const hit = parent && ctx.store.find(id);
    return hit ? [{ title: hit.task.title, parent: parent.title }] : [];
  });
  const st = ctx.store.getSettings();
  if (!subs.length || !st.confirmSubtasksToTopLevel) return true;
  const { ok, dontAsk } = await new SubtasksToTopLevelModal(ctx.app, subs).ask();
  if (ok && dontAsk) {
    st.confirmSubtasksToTopLevel = false;
    await ctx.saveSettings();
  }
  return ok;
}

/**
 * Batch mode after a dropped selection: a drop on the board keeps batch mode and the selection, so the selection can
 * be dragged on; a drop outside it (a list in the sidebar) ends batch mode, as a batch action does
 */
// @tg: implements:: [[openspec:task-rows#Dragging a batch selection]]
export const ON_BOARD = { keepBatch: true };

/** Switch to manual sort before a manual reorder, with a notice: every list and day changes its order with it */
// @tg: implements:: [[openspec:task-operations#Notice of the switch to manual sorting]]
export async function ensureManualSort(ctx: QxViewContext) {
  const st = ctx.store.getSettings();
  if (st.sortMode !== "manual") {
    st.sortMode = "manual";
    new Notice(tr("view.sortModeManual"));
    await ctx.saveSettings();
  }
}

/** Drag data: the day a task was dragged from in the timeline (see TaskStore.dropInTimeline) */
export const FROM_DAY = "text/qx-from-day";
