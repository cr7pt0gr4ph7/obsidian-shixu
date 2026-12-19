// Drag and drop of tasks as Svelte attachments: moving between lists, rescheduling onto dates,
// reordering within a day, and reordering list columns
import { Notice } from "obsidian";
import type { Attachment } from "svelte/attachments";
import { humanDate } from "../../parser/dates";
import { tr } from "../../i18n";
import type { ShixuViewContext } from "../context.svelte";
import { isCoarsePointer } from "../mobile";
import { findTask } from "../../store";

const TASK = "text/shixu-task";
const COL = "text/shixu-col";

type On = <K extends keyof HTMLElementEventMap>(type: K, listener: (ev: HTMLElementEventMap[K]) => void) => void;

/**
 * Run `bind` with `on(type, listener)`, which adds listeners to the element; the attachment's cleanup removes them.
 * Plain add/removeEventListener instead of an AbortSignal: rows are mounted by the hundred, and an AbortController
 * per row was a measurable part of rendering a board
 */
function listeners(bind: (el: HTMLElement, on: On) => void | (() => void)): Attachment<HTMLElement> {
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

function clearDropMarks(ctx: ShixuViewContext) {
  ctx.contentEl.querySelectorAll(".is-drag-over, .is-drop-before, .is-drop-into").forEach((el) => el.classList.remove("is-drag-over", "is-drop-before", "is-drop-into"));
}

/**
 * Whether the task being dragged is a subtask. Subtasks are only moved between tasks by drag and drop
 * (subtaskDropTarget): the targets that would make one a top-level task (list rows, end zones, list sections and
 * columns, sidebar lists) refuse it
 */
// @tg: implements:: [[openspec:task-operations#Manual order of subtasks]]
export function draggingSubtask(ctx: ShixuViewContext): boolean {
  return !!ctx.draggingTaskId && !!ctx.store.parentOf(ctx.draggingTaskId);
}

/** Switch to manual sort before a manual reorder */
async function ensureManualSort(ctx: ShixuViewContext) {
  const st = ctx.store.getSettings();
  if (st.sortMode !== "manual") {
    st.sortMode = "manual";
    await ctx.saveSettings();
  }
}

/** A draggable task; with `inlineListName`, dropping another task on it moves that task before it in the list */
// @tg: implements:: [[openspec:task-rows#Dragging tasks]] {reviewed: "fp:4292912d2bf7"}
// @tg: implements:: [[openspec:list-boards#Drag and drop in list boards]] {reviewed: "fp:4292912d2bf7"}
// @tg: implements:: [[openspec:task-operations#Manual order within lists]] {reviewed: "fp:4292912d2bf7"}
export function taskDrag(ctx: ShixuViewContext, taskId: string, inlineListName?: string): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  return listeners((row, on) => {
    row.draggable = true;
    on("dragstart", (ev) => {
      ev.stopPropagation();
      ev.dataTransfer?.setData(TASK, taskId);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      ctx.draggingTaskId = taskId;
      row.classList.add("is-dragging");
    });
    on("dragend", () => {
      ctx.draggingTaskId = null;
      row.classList.remove("is-dragging");
      clearDropMarks(ctx);
    });
    if (inlineListName) {
      // A dragged subtask dropped on a row becomes a subtask of that row's task (subtaskDropTarget)
      on("dragover", (ev) => {
        if (!ev.dataTransfer?.types.includes(TASK) || draggingSubtask(ctx)) return;
        ev.preventDefault();
        ev.stopPropagation();
        row.classList.add("is-drop-before");
      });
      on("dragleave", () => row.classList.remove("is-drop-before"));
      on("drop", (ev) => {
        row.classList.remove("is-drop-before");
        const draggedId = ev.dataTransfer?.getData(TASK);
        if (!draggedId || draggedId === taskId || draggingSubtask(ctx)) return;
        ev.preventDefault();
        ev.stopPropagation();
        void (async () => {
          await ensureManualSort(ctx);
          await ctx.store.moveTask(draggedId, inlineListName, taskId);
        })();
      });
    }
    return () => {
      row.draggable = false;
    };
  });
}

/** Drop zone at the end of a list: dragging a task here moves it to the end of that list (also within the same list) */
// @tg: implements:: [[openspec:list-boards#Drag and drop in list boards]] {reviewed: "fp:0517a7e6e2c6"}
export function taskDropEnd(ctx: ShixuViewContext, listName: string): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  return listeners((zone, on) => {
    on("dragover", (ev) => {
      if (!ev.dataTransfer?.types.includes(TASK) || draggingSubtask(ctx)) return;
      ev.preventDefault();
      ev.stopPropagation();
      zone.classList.add("is-drop-before");
    });
    on("dragleave", () => zone.classList.remove("is-drop-before"));
    on("drop", (ev) => {
      zone.classList.remove("is-drop-before");
      const draggedId = ev.dataTransfer?.getData(TASK);
      if (!draggedId || draggingSubtask(ctx)) return;
      ev.preventDefault();
      ev.stopPropagation();
      void (async () => {
        await ensureManualSort(ctx);
        await ctx.store.moveTask(draggedId, listName, null, true);
      })();
    });
  });
}

/** A list section or column: dropping a task moves it to the list, dropping a column reorders the lists */
// @tg: implements:: [[openspec:list-boards#Drag and drop in list boards]] {reviewed: "fp:41f9fbf7c800"}
export function listDropTarget(ctx: ShixuViewContext, listName: string): Attachment<HTMLElement> {
  return listeners((col, on) => {
    on("dragover", (ev) => {
      if ((ev.dataTransfer?.types.includes(TASK) && !draggingSubtask(ctx)) || ev.dataTransfer?.types.includes(COL)) {
        ev.preventDefault();
        col.classList.add("is-drag-over");
      }
    });
    on("dragleave", (ev) => {
      if (!col.contains(ev.relatedTarget as Node)) col.classList.remove("is-drag-over");
    });
    on("drop", (ev) => {
      col.classList.remove("is-drag-over");
      const taskId = ev.dataTransfer?.getData(TASK);
      if (taskId) {
        if (draggingSubtask(ctx)) return;
        ev.preventDefault();
        void ctx.store.moveTask(taskId, listName);
        return;
      }
      const fromList = ev.dataTransfer?.getData(COL);
      if (fromList && fromList !== listName) {
        ev.preventDefault();
        void ctx.store.reorderList(fromList, listName);
      }
    });
  });
}

/** Header of a kanban column: dragging it reorders the lists */
// @tg: implements:: [[openspec:list-boards#Drag and drop in list boards]] {reviewed: "fp:3900eb9d94fc"}
export function columnDrag(ctx: ShixuViewContext, listName: string): Attachment<HTMLElement> {
  return listeners((head, on) => {
    head.draggable = true;
    const col = () => head.closest(".sx-col");
    on("dragstart", (ev) => {
      ev.dataTransfer?.setData(COL, listName);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      col()?.classList.add("is-dragging");
    });
    on("dragend", () => {
      col()?.classList.remove("is-dragging");
      clearDropMarks(ctx);
    });
  });
}

/** Date drop target: tasks dragged in from other dates are rescheduled; tasks in `dayIds` (already on this day) are moved to the end of the day */
// @tg: implements:: [[openspec:planning-boards#Month reports and drops]] {reviewed: "fp:6406a3112f5e"}
export function dateDropTarget(ctx: ShixuViewContext, dateStr: string, dayIds?: string[]): Attachment<HTMLElement> {
  return listeners((el, on) => {
    on("dragover", (ev) => {
      if (ev.dataTransfer?.types.includes(TASK)) {
        ev.preventDefault();
        el.classList.add("is-drag-over");
      }
    });
    on("dragleave", (ev) => {
      if (!el.contains(ev.relatedTarget as Node)) el.classList.remove("is-drag-over");
    });
    on("drop", (ev) => {
      el.classList.remove("is-drag-over");
      const taskId = ev.dataTransfer?.getData(TASK);
      if (taskId && dayIds?.includes(taskId)) {
        ev.preventDefault();
        void reorderWithinDay(ctx, dayIds, taskId, null);
      } else if (taskId) {
        ev.preventDefault();
        void ctx.store.postpone(taskId, dateStr).then(() => new Notice(tr("view.rescheduledTo", { date: humanDate(dateStr) })));
      }
    });
  });
}

/** Task row in a day card: dropping another task of the same day places it before this task; tasks from other dates are left to the day card (reschedule) */
// @tg: implements:: [[openspec:task-operations#Manual order within a day]] {reviewed: "fp:ec1b9140e92e"}
export function dayReorderTarget(ctx: ShixuViewContext, taskId: string, dayIds: string[]): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  const accepts = () => !!ctx.draggingTaskId && ctx.draggingTaskId !== taskId && dayIds.includes(ctx.draggingTaskId);
  return listeners((row, on) => {
    on("dragover", (ev) => {
      if (!accepts()) return;
      ev.preventDefault();
      ev.stopPropagation();
      row.classList.add("is-drop-before");
    });
    on("dragleave", () => row.classList.remove("is-drop-before"));
    on("drop", (ev) => {
      row.classList.remove("is-drop-before");
      if (!accepts()) return;
      const draggedId = ctx.draggingTaskId!;
      ev.preventDefault();
      ev.stopPropagation();
      void reorderWithinDay(ctx, dayIds, draggedId, taskId);
    });
  });
}

/** Drag to sort within a day: switch to manual sort and rewrite the `[order::n]` indices of that day's tasks */
async function reorderWithinDay(ctx: ShixuViewContext, dayIds: string[], draggedId: string, beforeId: string | null) {
  await ensureManualSort(ctx);
  // On success reorderDay triggers an update event; if the order didn't change the sort mode switch still needs to be reflected
  if (!(await ctx.store.reorderDay(dayIds, draggedId, beforeId))) ctx.refresh();
}

/**
 * Task row, as a drop target for a dragged subtask: a subtask row places it before that subtask
 * (in the same or another parent), a top-level row appends it to that task's subtasks. Top-level tasks are left to
 * the other targets (list and day order, rescheduling, moving to a list)
 */
// @tg: implements:: [[openspec:task-operations#Manual order of subtasks]]
export function subtaskDropTarget(ctx: ShixuViewContext, taskId: string, isSubtask: boolean): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  const accepts = () => {
    const dragged = ctx.draggingTaskId;
    if (!dragged || dragged === taskId || !ctx.store.parentOf(dragged)) return false;
    // Not into its own subtasks
    const hit = ctx.store.find(dragged);
    return !!hit && !findTask(hit.task.children, taskId);
  };
  return listeners((row, on) => {
    on("dragover", (ev) => {
      if (!accepts()) return;
      ev.preventDefault();
      ev.stopPropagation();
      // Rows are nested: only the innermost row under the pointer is marked (and not the day card around it)
      const mark = isSubtask ? "is-drop-before" : "is-drop-into";
      if (!row.classList.contains(mark)) {
        clearDropMarks(ctx);
        row.classList.add(mark);
      }
    });
    on("dragleave", (ev) => {
      if (!row.contains(ev.relatedTarget as Node)) row.classList.remove("is-drop-before", "is-drop-into");
    });
    on("drop", (ev) => {
      row.classList.remove("is-drop-before", "is-drop-into");
      if (!accepts()) return;
      const draggedId = ctx.draggingTaskId!;
      ev.preventDefault();
      ev.stopPropagation();
      const parent = isSubtask ? ctx.store.parentOf(taskId) : ctx.store.find(taskId)?.task;
      if (!parent) return;
      // Show where the subtask went: expand the parent's subtasks, and their completed group for a completed subtask
      ctx.expanded.add(parent.id);
      if (ctx.store.find(draggedId)?.task.status !== " ") ctx.expandedDoneSubs.add(parent.id);
      void ctx.store.moveSubtask(draggedId, parent.id, isSubtask ? taskId : null);
    });
  });
}
