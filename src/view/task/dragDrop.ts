// Drag and drop of tasks as Svelte attachments: moving between lists, rescheduling onto dates,
// reordering within a day, and reordering list columns
import { Notice } from "obsidian";
import type { Attachment } from "svelte/attachments";
import { humanDate } from "../../parser/dates";
import { tr } from "../../i18n";
import type { ShixuViewContext } from "../context.svelte";
import { isCoarsePointer } from "../mobile";

const TASK = "text/shixu-task";
const COL = "text/shixu-col";

/** Run `bind` with an AbortSignal for its listeners; the attachment's cleanup removes them */
function listeners(bind: (el: HTMLElement, signal: AbortSignal) => void | (() => void)): Attachment<HTMLElement> {
  return (el) => {
    const ac = new AbortController();
    const extra = bind(el, ac.signal);
    return () => {
      ac.abort();
      if (typeof extra === "function") extra();
    };
  };
}

function clearDropMarks(ctx: ShixuViewContext) {
  ctx.contentEl.querySelectorAll(".is-drag-over, .is-drop-before").forEach((el) => el.classList.remove("is-drag-over", "is-drop-before"));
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
// @tg: implements:: [[openspec:task-rows#Dragging tasks]]
// @tg: implements:: [[openspec:list-boards#Drag and drop in list boards]]
// @tg: implements:: [[openspec:task-operations#Manual order within lists]]
export function taskDrag(ctx: ShixuViewContext, taskId: string, inlineListName?: string): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  return listeners((row, signal) => {
    row.draggable = true;
    row.addEventListener(
      "dragstart",
      (ev) => {
        ev.stopPropagation();
        ev.dataTransfer?.setData(TASK, taskId);
        if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
        ctx.draggingTaskId = taskId;
        row.classList.add("is-dragging");
      },
      { signal }
    );
    row.addEventListener(
      "dragend",
      () => {
        ctx.draggingTaskId = null;
        row.classList.remove("is-dragging");
        clearDropMarks(ctx);
      },
      { signal }
    );
    if (inlineListName) {
      row.addEventListener(
        "dragover",
        (ev) => {
          if (!ev.dataTransfer?.types.includes(TASK)) return;
          ev.preventDefault();
          ev.stopPropagation();
          row.classList.add("is-drop-before");
        },
        { signal }
      );
      row.addEventListener("dragleave", () => row.classList.remove("is-drop-before"), { signal });
      row.addEventListener(
        "drop",
        (ev) => {
          row.classList.remove("is-drop-before");
          const draggedId = ev.dataTransfer?.getData(TASK);
          if (!draggedId || draggedId === taskId) return;
          ev.preventDefault();
          ev.stopPropagation();
          void (async () => {
            await ensureManualSort(ctx);
            await ctx.store.moveTask(draggedId, inlineListName, taskId);
          })();
        },
        { signal }
      );
    }
    return () => {
      row.draggable = false;
    };
  });
}

/** Drop zone at the end of a list: dragging a task here moves it to the end of that list (also within the same list) */
// @tg: implements:: [[openspec:list-boards#Drag and drop in list boards]]
export function taskDropEnd(ctx: ShixuViewContext, listName: string): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  return listeners((zone, signal) => {
    zone.addEventListener(
      "dragover",
      (ev) => {
        if (!ev.dataTransfer?.types.includes(TASK)) return;
        ev.preventDefault();
        ev.stopPropagation();
        zone.classList.add("is-drop-before");
      },
      { signal }
    );
    zone.addEventListener("dragleave", () => zone.classList.remove("is-drop-before"), { signal });
    zone.addEventListener(
      "drop",
      (ev) => {
        zone.classList.remove("is-drop-before");
        const draggedId = ev.dataTransfer?.getData(TASK);
        if (!draggedId) return;
        ev.preventDefault();
        ev.stopPropagation();
        void (async () => {
          await ensureManualSort(ctx);
          await ctx.store.moveTask(draggedId, listName, null, true);
        })();
      },
      { signal }
    );
  });
}

/** A list section or column: dropping a task moves it to the list, dropping a column reorders the lists */
// @tg: implements:: [[openspec:list-boards#Drag and drop in list boards]]
export function listDropTarget(ctx: ShixuViewContext, listName: string): Attachment<HTMLElement> {
  return listeners((col, signal) => {
    col.addEventListener(
      "dragover",
      (ev) => {
        if (ev.dataTransfer?.types.includes(TASK) || ev.dataTransfer?.types.includes(COL)) {
          ev.preventDefault();
          col.classList.add("is-drag-over");
        }
      },
      { signal }
    );
    col.addEventListener(
      "dragleave",
      (ev) => {
        if (!col.contains(ev.relatedTarget as Node)) col.classList.remove("is-drag-over");
      },
      { signal }
    );
    col.addEventListener(
      "drop",
      (ev) => {
        col.classList.remove("is-drag-over");
        const taskId = ev.dataTransfer?.getData(TASK);
        if (taskId) {
          ev.preventDefault();
          void ctx.store.moveTask(taskId, listName);
          return;
        }
        const fromList = ev.dataTransfer?.getData(COL);
        if (fromList && fromList !== listName) {
          ev.preventDefault();
          void ctx.store.reorderList(fromList, listName);
        }
      },
      { signal }
    );
  });
}

/** Header of a kanban column: dragging it reorders the lists */
// @tg: implements:: [[openspec:list-boards#Drag and drop in list boards]]
export function columnDrag(ctx: ShixuViewContext, listName: string): Attachment<HTMLElement> {
  return listeners((head, signal) => {
    head.draggable = true;
    const col = () => head.closest(".sx-col");
    head.addEventListener(
      "dragstart",
      (ev) => {
        ev.dataTransfer?.setData(COL, listName);
        if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
        col()?.classList.add("is-dragging");
      },
      { signal }
    );
    head.addEventListener(
      "dragend",
      () => {
        col()?.classList.remove("is-dragging");
        clearDropMarks(ctx);
      },
      { signal }
    );
  });
}

/** Date drop target: tasks dragged in from other dates are rescheduled; tasks in `dayIds` (already on this day) are moved to the end of the day */
// @tg: implements:: [[openspec:planning-boards#Month reports and drops]]
export function dateDropTarget(ctx: ShixuViewContext, dateStr: string, dayIds?: string[]): Attachment<HTMLElement> {
  return listeners((el, signal) => {
    el.addEventListener(
      "dragover",
      (ev) => {
        if (ev.dataTransfer?.types.includes(TASK)) {
          ev.preventDefault();
          el.classList.add("is-drag-over");
        }
      },
      { signal }
    );
    el.addEventListener(
      "dragleave",
      (ev) => {
        if (!el.contains(ev.relatedTarget as Node)) el.classList.remove("is-drag-over");
      },
      { signal }
    );
    el.addEventListener(
      "drop",
      (ev) => {
        el.classList.remove("is-drag-over");
        const taskId = ev.dataTransfer?.getData(TASK);
        if (taskId && dayIds?.includes(taskId)) {
          ev.preventDefault();
          void reorderWithinDay(ctx, dayIds, taskId, null);
        } else if (taskId) {
          ev.preventDefault();
          void ctx.store.postpone(taskId, dateStr).then(() => new Notice(tr("view.rescheduledTo", { date: humanDate(dateStr) })));
        }
      },
      { signal }
    );
  });
}

/** Task row in a day card: dropping another task of the same day places it before this task; tasks from other dates are left to the day card (reschedule) */
// @tg: implements:: [[openspec:task-operations#Manual order within a day]]
export function dayReorderTarget(ctx: ShixuViewContext, taskId: string, dayIds: string[]): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  const accepts = () => !!ctx.draggingTaskId && ctx.draggingTaskId !== taskId && dayIds.includes(ctx.draggingTaskId);
  return listeners((row, signal) => {
    row.addEventListener(
      "dragover",
      (ev) => {
        if (!accepts()) return;
        ev.preventDefault();
        ev.stopPropagation();
        row.classList.add("is-drop-before");
      },
      { signal }
    );
    row.addEventListener("dragleave", () => row.classList.remove("is-drop-before"), { signal });
    row.addEventListener(
      "drop",
      (ev) => {
        row.classList.remove("is-drop-before");
        if (!accepts()) return;
        const draggedId = ctx.draggingTaskId!;
        ev.preventDefault();
        ev.stopPropagation();
        void reorderWithinDay(ctx, dayIds, draggedId, taskId);
      },
      { signal }
    );
  });
}

/** Drag to sort within a day: switch to manual sort and rewrite the `[order::n]` indices of that day's tasks */
async function reorderWithinDay(ctx: ShixuViewContext, dayIds: string[], draggedId: string, beforeId: string | null) {
  await ensureManualSort(ctx);
  // On success reorderDay triggers an update event; if the order didn't change the sort mode switch still needs to be reflected
  if (!(await ctx.store.reorderDay(dayIds, draggedId, beforeId))) ctx.refresh();
}
