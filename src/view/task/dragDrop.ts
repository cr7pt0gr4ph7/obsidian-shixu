// Drag and drop of tasks: moving between lists, rescheduling onto dates, reordering within a day, and reordering list columns
import { Notice } from "obsidian";
import { humanDate } from "../../parser/dates";
import { tr } from "../../i18n";
import type { ShixuViewContext } from "../context.svelte";
import { isCoarsePointer } from "../mobile";

export class TaskDragDrop {
  static bindTask(ctx: ShixuViewContext, row: HTMLElement, taskId: string, inlineListName?: string) {
    if (isCoarsePointer()) return;
    row.draggable = true;
    row.addEventListener("dragstart", (ev) => {
      ev.stopPropagation();
      ev.dataTransfer?.setData("text/shixu-task", taskId);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      ctx.draggingTaskId = taskId;
      row.classList.add("is-dragging");
    });
    row.addEventListener("dragend", () => {
      ctx.draggingTaskId = null;
      row.classList.remove("is-dragging");
      ctx.contentEl.querySelectorAll(".is-drag-over, .is-drop-before").forEach((el) => el.classList.remove("is-drag-over", "is-drop-before"));
    });

    if (inlineListName) {
      row.addEventListener("dragover", (ev) => {
        if (!ev.dataTransfer?.types.includes("text/shixu-task")) return;
        ev.preventDefault();
        ev.stopPropagation();
        row.classList.add("is-drop-before");
      });
      row.addEventListener("dragleave", () => row.classList.remove("is-drop-before"));
      row.addEventListener("drop", (ev) => {
      void (async () => {
        row.classList.remove("is-drop-before");
        const draggedId = ev.dataTransfer?.getData("text/shixu-task");
        if (!draggedId || draggedId === taskId) return;
        ev.preventDefault();
        ev.stopPropagation();
        const st = ctx.store.getSettings();
        if (st.sortMode !== "manual") {
          st.sortMode = "manual";
          await ctx.saveSettings();
        }
        await ctx.store.moveTask(draggedId, inlineListName, taskId);

      })();
    });
    }
  }

  /** Drop zone at the end of a list: dragging a task here moves it to the end of that list (also within the same list) */
  static bindTaskDropEnd(ctx: ShixuViewContext, zone: HTMLElement, listName: string) {
    if (isCoarsePointer()) return;
    zone.addEventListener("dragover", (ev) => {
      if (!ev.dataTransfer?.types.includes("text/shixu-task")) return;
      ev.preventDefault();
      ev.stopPropagation();
      zone.classList.add("is-drop-before");
    });
    zone.addEventListener("dragleave", () => zone.classList.remove("is-drop-before"));
    zone.addEventListener("drop", (ev) => {
      zone.classList.remove("is-drop-before");
      const draggedId = ev.dataTransfer?.getData("text/shixu-task");
      if (!draggedId) return;
      ev.preventDefault();
      ev.stopPropagation();
      void (async () => {
        const st = ctx.store.getSettings();
        if (st.sortMode !== "manual") {
          st.sortMode = "manual";
          await ctx.saveSettings();
        }
        await ctx.store.moveTask(draggedId, listName, null, true);
      })();
    });
  }

  static bindListTarget(ctx: ShixuViewContext, col: HTMLElement, listName: string) {
    col.addEventListener("dragover", (ev) => {
      if (ev.dataTransfer?.types.includes("text/shixu-task") || ev.dataTransfer?.types.includes("text/shixu-col")) {
        ev.preventDefault();
        col.classList.add("is-drag-over");
      }
    });
    col.addEventListener("dragleave", (ev) => {
      if (!col.contains(ev.relatedTarget as Node)) col.classList.remove("is-drag-over");
    });
    col.addEventListener("drop", (ev) => {
      void (async () => {
      col.classList.remove("is-drag-over");
      const taskId = ev.dataTransfer?.getData("text/shixu-task");
      if (taskId) {
        ev.preventDefault();
        await ctx.store.moveTask(taskId, listName);
        return;
      }
      const fromList = ev.dataTransfer?.getData("text/shixu-col");
      if (fromList && fromList !== listName) {
        ev.preventDefault();
        await ctx.store.reorderList(fromList, listName);
      }

      })();
    });
  }

  static bindColumn(ctx: ShixuViewContext, head: HTMLElement, col: HTMLElement, listName: string) {
    head.addEventListener("dragstart", (ev) => {
      ev.dataTransfer?.setData("text/shixu-col", listName);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      col.classList.add("is-dragging");
    });
    head.addEventListener("dragend", () => {
      col.classList.remove("is-dragging");
      ctx.contentEl.querySelectorAll(".is-drag-over").forEach((el) => el.classList.remove("is-drag-over"));
    });
  }

  /** Date drop target: tasks dragged in from other dates are rescheduled; tasks in `dayIds` (already on this day) are moved to the end of the day */
  static bindDateTarget(ctx: ShixuViewContext, el: HTMLElement, dateStr: string, dayIds?: string[]) {

    el.addEventListener("dragover", (ev) => {
      if (ev.dataTransfer?.types.includes("text/shixu-task")) {
        ev.preventDefault();
        el.classList.add("is-drag-over");
      }
    });
    el.addEventListener("dragleave", (ev) => {
      if (!el.contains(ev.relatedTarget as Node)) el.classList.remove("is-drag-over");
    });
    el.addEventListener("drop", (ev) => {
      void (async () => {
      el.classList.remove("is-drag-over");
      const taskId = ev.dataTransfer?.getData("text/shixu-task");
      if (taskId && dayIds?.includes(taskId)) {
        ev.preventDefault();
        await TaskDragDrop.reorderWithinDay(ctx, dayIds, taskId, null);
      } else if (taskId) {
        ev.preventDefault();
        await ctx.store.postpone(taskId, dateStr);
        new Notice(tr("view.rescheduledTo", { date: humanDate(dateStr) }));
      }

      })();
    });
  }

  /** Task row in a day card: dropping another task of the same day places it before this task; tasks from other dates are left to the day card (reschedule) */
  static bindDayReorderTarget(ctx: ShixuViewContext, row: HTMLElement, taskId: string, dayIds: string[]) {
    const accepts = () => !!ctx.draggingTaskId && ctx.draggingTaskId !== taskId && dayIds.includes(ctx.draggingTaskId);
    row.addEventListener("dragover", (ev) => {
      if (!accepts()) return;
      ev.preventDefault();
      ev.stopPropagation();
      row.classList.add("is-drop-before");
    });
    row.addEventListener("dragleave", () => row.classList.remove("is-drop-before"));
    row.addEventListener("drop", (ev) => {
      row.classList.remove("is-drop-before");
      if (!accepts()) return;
      const draggedId = ctx.draggingTaskId!;
      ev.preventDefault();
      ev.stopPropagation();
      void TaskDragDrop.reorderWithinDay(ctx, dayIds, draggedId, taskId);
    });
  }

  /** Drag to sort within a day: switch to manual sort and rewrite the `[order::n]` indices of that day's tasks */
  private static async reorderWithinDay(ctx: ShixuViewContext, dayIds: string[], draggedId: string, beforeId: string | null) {
    const st = ctx.store.getSettings();
    if (st.sortMode !== "manual") {
      st.sortMode = "manual";
      await ctx.saveSettings();
    }
    // On success reorderDay triggers an update event and re-render; if the order didn't change the sort mode switch still needs to be reflected
    if (!(await ctx.store.reorderDay(dayIds, draggedId, beforeId))) ctx.render();
  }
}

