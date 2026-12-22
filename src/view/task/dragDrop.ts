// Drag and drop of tasks as Svelte attachments: moving between lists, rescheduling onto dates,
// reordering within a day, and reordering list columns. In batch mode a selected row drags the whole selection
import { reportMove, reportReschedule, rescheduleValue } from "../hints/report";
import { Notice, Platform } from "obsidian";
import type { Attachment } from "svelte/attachments";
import { humanDate } from "../../parser/dates";
import { tr } from "../../i18n";
import type { ShixuViewContext } from "../context.svelte";
import { isCoarsePointer } from "../mobile";
import { findTask } from "../../store";
import { batchSelection, menuActsOnBatch, runBatchOn } from "./batchSelect";
import { SubtasksToTopLevelModal } from "../modals/subtasksToTopLevel";
import { platformChoiceApplies } from "../../settings";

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

const MARKS = ["is-drag-over", "is-drop-before", "is-drop-after", "is-drop-into"] as const;
type Mark = (typeof MARKS)[number];

/**
 * Remove every drop mark set by these attachments. Sidebar entries are left alone: their marks are Svelte state
 * (RailListItem, MemoBoard), which a removed class would no longer match
 */
function clearDropMarks(ctx: ShixuViewContext) {
  ctx.contentEl
    .querySelectorAll(MARKS.map((m) => `.${m}:not(.sx-rail-item)`).join(", "))
    .forEach((el) => el.classList.remove(...MARKS));
}

/**
 * Mark `el` as the place where the dragged item would land. Targets are nested (rows in rows, rows and end zones
 * in day cards and list sections, which also take drops): only the innermost one under the pointer is marked, so
 * marks left on the others are cleared first
 */
// @tg: implements:: [[openspec:task-rows#Drop indicators]]
function markDrop(ctx: ShixuViewContext, el: HTMLElement, mark: Mark) {
  if (el.classList.contains(mark)) return;
  clearDropMarks(ctx);
  el.classList.add(mark);
}

/** Unmark `el` when the pointer leaves it, but not when it only moves onto one of its children */
function unmarkOnLeave(el: HTMLElement, ev: DragEvent) {
  if (!el.contains(ev.relatedTarget as Node | null)) el.classList.remove(...MARKS);
}

/**
 * Whether a drag event over a task row is for the row's own line: everywhere in a row without shown subtasks, else only
 * on its line (the rest of the row is the subtask area, see subtaskArea)
 */
function onOwnLine(row: HTMLElement, ev: DragEvent): boolean {
  const line = row.querySelector(":scope > .sx-task-line");
  return !line || line.contains(ev.target as Node) || !row.querySelector(":scope > .sx-task");
}

/**
 * Whether "dropRightHalfNests" applies on this device: the line of a top-level task row is then split in two halves,
 * "Insert as top-level task" on the left and "Insert as sub-task" on the right (see dropHints)
 */
// @tg: implements:: [[openspec:task-operations#Making a task a subtask by drag and drop]]
function splitRows(ctx: ShixuViewContext): boolean {
  return platformChoiceApplies(ctx.store.getSettings().dropRightHalfNests, Platform.isMobile);
}

/** The tasks being dragged: the dragged batch selection, or the one dragged task */
function draggedIds(ctx: ShixuViewContext): string[] {
  return ctx.draggingGroup ?? (ctx.draggingTaskId ? [ctx.draggingTaskId] : []);
}

/** Whether the dragged tasks can go under or next to task `taskId`: it is none of them and not inside one of them */
function fitsAt(ctx: ShixuViewContext, taskId: string): boolean {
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
function rowHalf(row: HTMLElement, ev: DragEvent): "top" | "sub" {
  const box = row.getBoundingClientRect();
  return ev.clientX > box.left + box.width / 2 ? "sub" : "top";
}

/** Whether the row of task `taskId` is split in halves for this drag: the setting applies, it is a top-level task, and the dragged tasks fit there */
function splitsRow(ctx: ShixuViewContext, taskId: string): boolean {
  return splitRows(ctx) && !ctx.store.parentOf(taskId) && fitsAt(ctx, taskId);
}

/**
 * Whether a drop at this point of task row `taskId` makes the dragged tasks (a single task or a batch selection, top-level
 * tasks and subtasks) the last subtasks of that task (nestUnder): the row is split (splitsRow), and the pointer is on
 * the right half of the row, on its own line. In the rest of the row's right half, its subtask area, they land between
 * two of its subtasks (subtaskArea), which makes them subtasks too. The other targets of the row (list and day order)
 * leave such a drop to subtaskDropTarget
 */
// @tg: implements:: [[openspec:task-operations#Making a task a subtask by drag and drop]]
function nestsHere(ctx: ShixuViewContext, taskId: string, row: HTMLElement, ev: DragEvent): boolean {
  return splitsRow(ctx, taskId) && onOwnLine(row, ev) && rowHalf(row, ev) === "sub";
}

/**
 * Whether dragged subtasks (a single one, or a batch selection of nothing but subtasks) dropped at this point of task row
 * `taskId` become top-level tasks before that task: the row is split and the pointer is on the left half of its own
 * line. Dragged top-level tasks there keep the row's own meaning (list or day order, or the card around the row)
 */
// @tg: implements:: [[openspec:task-operations#Making a task a subtask by drag and drop]]
function topLevelHere(ctx: ShixuViewContext, taskId: string, row: HTMLElement, ev: DragEvent): boolean {
  return subtaskDrag(ctx) && splitsRow(ctx, taskId) && onOwnLine(row, ev) && rowHalf(row, ev) === "top";
}

/** Make the dragged task (or batch selection) the last subtasks of the top-level task `parentId`, and show them there */
async function nestUnder(ctx: ShixuViewContext, parentId: string) {
  const group = ctx.draggingGroup;
  const ids = group ?? [ctx.draggingTaskId!];
  const done = ids.some((id) => ctx.store.find(id)?.task.status !== " ");
  ctx.expanded.add(parentId);
  if (done) ctx.expandedDoneSubs.add(parentId);
  if (group) return void runBatchOn(ctx, group, (sel) => ctx.store.nestTasks(sel, parentId), undefined, ON_BOARD);
  await ctx.store.nestTasks(ids, parentId);
}

/**
 * Make the dragged subtasks (or batch selection) top-level tasks right before the top-level task `beforeId`, in its list:
 * the left half of a split row on a board without a list or day order of its own (matrix, "Waiting", ...)
 */
function liftBefore(ctx: ShixuViewContext, beforeId: string) {
  const listName = ctx.store.find(beforeId)?.list.name;
  if (!listName) return;
  if (ctx.draggingGroup) return dropGroupInList(ctx, ctx.draggingGroup, listName, beforeId);
  const draggedId = ctx.draggingTaskId!;
  void (async () => {
    await ensureManualSort(ctx);
    reportMove(ctx.store, draggedId, listName, "drag");
    await ctx.store.moveTask(draggedId, listName, beforeId);
  })();
}

/** Refuse the drop here, and keep the targets around this one from taking it (and showing a mark) */
function refuse(ctx: ShixuViewContext, ev: DragEvent) {
  ev.stopPropagation();
  clearDropMarks(ctx);
}

/**
 * Whether the task being dragged is a subtask. Subtasks are only moved between tasks by drag and drop
 * (subtaskDropTarget): the targets that would make one a top-level task (list rows, end zones, list sections and
 * columns, sidebar lists) refuse it
 */
// @tg: implements:: [[openspec:task-operations#Manual order of subtasks]]
function draggingSubtask(ctx: ShixuViewContext): boolean {
  return !!ctx.draggingTaskId && !!ctx.store.parentOf(ctx.draggingTaskId);
}

/**
 * The selected tasks batch actions apply to (see `batchSelection`) in display order (rows as the board shows them),
 * then those without a row on screen, such as subtasks of a collapsed task
 */
function selectionInDisplayOrder(ctx: ShixuViewContext): string[] {
  const sel = new Set(batchSelection(ctx));
  const shown = new Set<string>();
  for (const el of ctx.contentEl.querySelectorAll<HTMLElement>(".sx-task[data-id]")) {
    const id = el.dataset.id!;
    if (sel.has(id)) shown.add(id);
  }
  return [...shown, ...[...sel].filter((id) => !shown.has(id))];
}

/**
 * Start dragging task `taskId`: in batch mode, when its task menu would act on the selection (the row is selected,
 * and so is another one), the drag carries the selection, without subtasks whose task (or a task above it) is
 * selected too: those move with it. The selected rows are shown as dragged
 */
// @tg: implements:: [[openspec:task-rows#Dragging a batch selection]]
function startDrag(ctx: ShixuViewContext, taskId: string) {
  ctx.draggingTaskId = taskId;
  ctx.draggingGroup = menuActsOnBatch(ctx, taskId) ? ctx.store.outermostIds(selectionInDisplayOrder(ctx)) : null;
  if (!ctx.draggingGroup) return;
  for (const el of ctx.contentEl.querySelectorAll<HTMLElement>(".sx-task[data-id]")) {
    if (ctx.batchIds.has(el.dataset.id!)) el.classList.add("is-dragging");
  }
}

function endDrag(ctx: ShixuViewContext) {
  hideDropHints();
  ctx.draggingTaskId = null;
  ctx.draggingGroup = null;
  ctx.contentEl.querySelectorAll(".sx-task.is-dragging").forEach((el) => el.classList.remove("is-dragging"));
  clearDropMarks(ctx);
}

/** Whether a batch selection is dragged whose tasks are all subtasks */
function groupOfSubtasks(ctx: ShixuViewContext): boolean {
  const g = ctx.draggingGroup;
  return !!g && g.every((id) => !!ctx.store.parentOf(id));
}

/**
 * Whether a target that places top-level tasks (a list, list section or column, an end zone, the gaps of a card)
 * refuses the drag: a single subtask, which drag and drop never makes a top-level task. A dragged batch selection is
 * taken; selected subtasks then become top-level tasks after a confirmation (see dropGroupInList)
 */
export function refusesTopLevelDrop(ctx: ShixuViewContext): boolean {
  return !ctx.draggingGroup && draggingSubtask(ctx);
}

/**
 * Whether a task row takes the drag as subtasks (subtaskDropTarget, subtaskArea) rather than reordering it among
 * top-level tasks: a single dragged subtask, or a dragged batch selection of nothing but subtasks
 */
function subtaskDrag(ctx: ShixuViewContext): boolean {
  return ctx.draggingGroup ? groupOfSubtasks(ctx) : draggingSubtask(ctx);
}

/**
 * Whether the dragged subtasks (the dragged batch selection, or the one dragged subtask) can go under or next to task
 * `taskId`: they are subtasks, `taskId` is none of them and not inside one of them
 */
function subtasksFit(ctx: ShixuViewContext, taskId: string): boolean {
  return subtaskDrag(ctx) && fitsAt(ctx, taskId);
}

/**
 * Before a dragged batch selection turns subtasks into top-level tasks: unless "confirmSubtasksToTopLevel" is off,
 * ask, listing them. "Do not ask in the future" turns the setting off. Resolves with whether to go ahead
 */
// @tg: implements:: [[openspec:task-rows#Dragging a batch selection]]
async function confirmSubtasksToTopLevel(ctx: ShixuViewContext, ids: string[]): Promise<boolean> {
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
const ON_BOARD = { keepBatch: true };

/**
 * Drop a dragged batch selection into the list `listName`, before its top-level task `beforeId` (null: at the end);
 * `keepInList`: a drop on the list as a whole, which leaves its own top-level tasks where they are; `fromSidebar`: the
 * drop is on the sidebar's list, which ends batch mode. Asks first when subtasks would become top-level tasks;
 * cancelling leaves batch mode and the selection as they are
 */
// @tg: implements:: [[openspec:task-rows#Dragging a batch selection]]
export function dropGroupInList(
  ctx: ShixuViewContext,
  group: string[],
  listName: string,
  beforeId: string | null,
  { keepInList = false, fromSidebar = false }: { keepInList?: boolean; fromSidebar?: boolean } = {}
) {
  void (async () => {
    if (!(await confirmSubtasksToTopLevel(ctx, group))) return;
    if (!keepInList) await ensureManualSort(ctx);
    await runBatchOn(
      ctx,
      group,
      (ids) => ctx.store.batchMoveTo(ids, listName, beforeId, keepInList),
      keepInList ? (n) => tr("view.movedTasksTo", { count: n, target: listName }) : undefined,
      { keepBatch: !fromSidebar, action: { action: "move", value: listName } }
    );
  })();
}

/**
 * Drop a dragged batch selection in a day card before `beforeId` (null: at the end): rescheduled and placed in the day's
 * order. `toTopLevel` (the left half of a split row): its subtasks become top-level tasks, after a confirmation
 */
function dropGroupInDay(ctx: ShixuViewContext, group: string[], dateStr: string, dayIds: string[], beforeId: string | null, toTopLevel = false) {
  void (async () => {
    if (toTopLevel && !(await confirmSubtasksToTopLevel(ctx, group))) return;
    await ensureManualSort(ctx);
    await runBatchOn(
      ctx,
      group,
      (ids) => ctx.store.batchRescheduleIntoDay(ids, dateStr, dayIds, beforeId, { toTopLevel }),
      (n) => tr("view.rescheduledTasksTo", { count: n, date: humanDate(dateStr) }),
      { ...ON_BOARD, action: { action: "reschedule", value: rescheduleValue(dateStr) } }
    );
  })();
}

/** Drop a dragged batch selection of subtasks under the task `parentId`, before its subtask `beforeId` (null: at the end) */
function dropGroupAsSubtasks(ctx: ShixuViewContext, group: string[], parentId: string, beforeId: string | null) {
  ctx.expanded.add(parentId);
  if (group.some((id) => ctx.store.find(id)?.task.status !== " ")) ctx.expandedDoneSubs.add(parentId);
  void runBatchOn(ctx, group, (ids) => ctx.store.batchMoveSubtasks(ids, parentId, beforeId), undefined, ON_BOARD);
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
// @tg: implements:: [[openspec:list-boards#Drag and drop in list boards]] {reviewed: "fp:c39b353511e0"}
// @tg: implements:: [[openspec:task-operations#Manual order within lists]] {reviewed: "fp:c39b353511e0"}
export function taskDrag(ctx: ShixuViewContext, taskId: string, inlineListName?: string): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  return listeners((row, on) => {
    row.draggable = true;
    on("dragstart", (ev) => {
      ev.stopPropagation();
      ev.dataTransfer?.setData(TASK, taskId);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      startDrag(ctx, taskId);
      row.classList.add("is-dragging");
    });
    on("dragend", () => {
      row.classList.remove("is-dragging");
      endDrag(ctx);
    });
    // Dropped on its own row a task stays where it is: the line above the row says so, and the drop changes nothing
    // (neither the row, card or section around it takes it)
    on("dragover", (ev) => {
      if (ctx.draggingTaskId !== taskId) return;
      ev.preventDefault();
      ev.stopPropagation();
      markDrop(ctx, row, "is-drop-before");
    });
    on("drop", (ev) => {
      if (ctx.draggingTaskId !== taskId) return;
      ev.preventDefault();
      ev.stopPropagation();
      clearDropMarks(ctx);
    });
    if (inlineListName) {
      // A dragged subtask dropped on a row becomes a subtask of that row's task (subtaskDropTarget), except on the left
      // half of a split row, where it becomes a top-level task before it (topLevelHere)
      const takes = (ev: DragEvent) =>
        ctx.draggingTaskId !== taskId &&
        onOwnLine(row, ev) &&
        (!subtaskDrag(ctx) || topLevelHere(ctx, taskId, row, ev)) &&
        !nestsHere(ctx, taskId, row, ev);
      on("dragover", (ev) => {
        if (!ev.dataTransfer?.types.includes(TASK) || !takes(ev)) return;
        ev.preventDefault();
        ev.stopPropagation();
        markDrop(ctx, row, "is-drop-before");
      });
      on("dragleave", (ev) => unmarkOnLeave(row, ev));
      on("drop", (ev) => {
        row.classList.remove(...MARKS);
        const draggedId = ev.dataTransfer?.getData(TASK);
        if (!draggedId || draggedId === taskId || !takes(ev)) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (ctx.draggingGroup) return dropGroupInList(ctx, ctx.draggingGroup, inlineListName, taskId);
        void (async () => {
          await ensureManualSort(ctx);
          reportMove(ctx.store, draggedId, inlineListName, "drag");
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
      if (!ev.dataTransfer?.types.includes(TASK) || refusesTopLevelDrop(ctx)) return;
      ev.preventDefault();
      ev.stopPropagation();
      markDrop(ctx, zone, "is-drop-before");
    });
    on("dragleave", (ev) => unmarkOnLeave(zone, ev));
    on("drop", (ev) => {
      zone.classList.remove(...MARKS);
      const draggedId = ev.dataTransfer?.getData(TASK);
      if (!draggedId || refusesTopLevelDrop(ctx)) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (ctx.draggingGroup) return dropGroupInList(ctx, ctx.draggingGroup, listName, null);
      void (async () => {
        await ensureManualSort(ctx);
        reportMove(ctx.store, draggedId, listName, "drag");
        await ctx.store.moveTask(draggedId, listName, null, true);
      })();
    });
  });
}

/** Whether the dragged list lands before or after `target`: it takes the target's place (see TaskStore.reorderList), so after it when moved down */
// @tg: implements:: [[openspec:task-rows#Drop indicators]]
export function listDropSide(ctx: ShixuViewContext, target: string): "before" | "after" {
  const at = (name: string | null) => ctx.store.lists.findIndex((l) => l.name === name);
  return at(ctx.draggingListName) < at(target) ? "after" : "before";
}

/** A list section or column: dropping a task moves it to the list, dropping a column reorders the lists */
// @tg: implements:: [[openspec:list-boards#Drag and drop in list boards]] {reviewed: "fp:41f9fbf7c800"}
export function listDropTarget(ctx: ShixuViewContext, listName: string): Attachment<HTMLElement> {
  return listeners((col, on) => {
    on("dragover", (ev) => {
      const types = ev.dataTransfer?.types;
      // A column dropped on itself keeps its place: no mark
      if (types?.includes(COL) && ctx.draggingListName === listName) return;
      if (types?.includes(COL)) {
        ev.preventDefault();
        markDrop(ctx, col, `is-drop-${listDropSide(ctx, listName)}`);
      } else if (types?.includes(TASK) && !refusesTopLevelDrop(ctx)) {
        ev.preventDefault();
        markDrop(ctx, col, "is-drag-over");
      }
    });
    on("dragleave", (ev) => unmarkOnLeave(col, ev));
    on("drop", (ev) => {
      col.classList.remove(...MARKS);
      const taskId = ev.dataTransfer?.getData(TASK);
      if (taskId) {
        if (refusesTopLevelDrop(ctx)) return;
        ev.preventDefault();
        if (ctx.draggingGroup) return dropGroupInList(ctx, ctx.draggingGroup, listName, null, { keepInList: true });
        reportMove(ctx.store, taskId, listName, "drag");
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
export function columnDrag(ctx: ShixuViewContext, listName: string): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  return listeners((head, on) => {
    head.draggable = true;
    const col = () => head.closest(".sx-col");
    on("dragstart", (ev) => {
      ev.dataTransfer?.setData(COL, listName);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      ctx.draggingListName = listName;
      col()?.classList.add("is-dragging");
    });
    on("dragend", () => {
      ctx.draggingListName = null;
      col()?.classList.remove("is-dragging");
      clearDropMarks(ctx);
    });
  });
}

/**
 * A target that takes a dropped task as a whole (a day card, calendar day, matrix quadrant or hour slot): marked
 * while a task is dragged over it, then `drop` gets the task's id, and for a dragged batch selection its tasks
 * (outermost, in display order)
 */
// @tg: implements:: [[openspec:task-rows#Drop indicators]]
export function taskDropZone(ctx: ShixuViewContext, drop: (taskId: string, group: string[] | null) => void): Attachment<HTMLElement> {
  return listeners((el, on) => {
    on("dragover", (ev) => {
      if (!ev.dataTransfer?.types.includes(TASK)) return;
      ev.preventDefault();
      markDrop(ctx, el, "is-drag-over");
    });
    on("dragleave", (ev) => unmarkOnLeave(el, ev));
    on("drop", (ev) => {
      el.classList.remove(...MARKS);
      const taskId = ev.dataTransfer?.getData(TASK);
      if (!taskId) return;
      ev.preventDefault();
      drop(taskId, ctx.draggingGroup);
    });
  });
}

/** Whether dropping a task on the day `dateStr` changes it: it has another date, or is on the shelf */
function changesDate(ctx: ShixuViewContext, taskId: string, dateStr: string): boolean {
  const t = ctx.store.find(taskId)?.task;
  return !!t && (t.due !== dateStr || t.shelved);
}

/** Give a dragged task the date it was dropped on, with a notice; nothing happens on the date it has */
async function rescheduleByDrag(ctx: ShixuViewContext, taskId: string, dateStr: string) {
  if (!changesDate(ctx, taskId, dateStr)) return;
  reportReschedule(ctx.store, taskId, dateStr, "drag");
  await ctx.store.postpone(taskId, dateStr);
  new Notice(tr("view.rescheduledTo", { date: humanDate(dateStr) }));
}

/** Date drop target: tasks dragged in from other dates are rescheduled; tasks in `dayIds` (already on this day) are moved to the end of the day */
// @tg: implements:: [[openspec:planning-boards#Month reports and drops]] {reviewed: "fp:6406a3112f5e"}
export function dateDropTarget(ctx: ShixuViewContext, dateStr: string, dayIds?: string[]): Attachment<HTMLElement> {
  return taskDropZone(ctx, (taskId, group) => {
    if (group) {
      // Tasks of the day go to the end of its order; with none of them in the selection, nothing is numbered
      if (dayIds && group.some((id) => dayIds.includes(id))) return dropGroupInDay(ctx, group, dateStr, dayIds, null);
      const moved = group.filter((id) => changesDate(ctx, id, dateStr));
      void runBatchOn(ctx, moved, (ids) => ctx.store.batchPostpone(ids, dateStr), (n) => tr("view.rescheduledTasksTo", { count: n, date: humanDate(dateStr) }), {
        ...ON_BOARD,
        action: { action: "reschedule", value: rescheduleValue(dateStr) },
      });
      return;
    }
    if (dayIds?.includes(taskId)) void reorderWithinDay(ctx, dayIds, taskId, null);
    else void rescheduleByDrag(ctx, taskId, dateStr);
  });
}

/**
 * Task row in a day card: dropping another top-level task places it before this task. A task of the same day is
 * reordered; a task of another day (or a shelved one) is also rescheduled to `dateStr`, in one undo step. Subtasks
 * are left to subtaskDropTarget
 */
// @tg: implements:: [[openspec:task-operations#Manual order within a day]] {reviewed: "fp:fe16a5a432f4"}
export function dayReorderTarget(ctx: ShixuViewContext, taskId: string, dayIds: string[], dateStr: string): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  // Open top-level tasks only: day orders number a day's open tasks, and a dropped completed task is left to the card.
  // Subtasks only on the left half of a split row, where they become top-level tasks of the day (topLevelHere)
  const accepts = (row: HTMLElement, ev: DragEvent) => {
    const dragged = ctx.draggingTaskId;
    if (!dragged || dragged === taskId || !onOwnLine(row, ev) || nestsHere(ctx, taskId, row, ev)) return false;
    if (subtaskDrag(ctx)) return topLevelHere(ctx, taskId, row, ev);
    return !!ctx.draggingGroup || dayIds.includes(dragged) || ctx.store.find(dragged)?.task.status === " ";
  };
  return listeners((row, on) => {
    on("dragover", (ev) => {
      if (!accepts(row, ev)) return;
      ev.preventDefault();
      ev.stopPropagation();
      markDrop(ctx, row, "is-drop-before");
    });
    on("dragleave", (ev) => unmarkOnLeave(row, ev));
    on("drop", (ev) => {
      row.classList.remove(...MARKS);
      if (!accepts(row, ev)) return;
      const draggedId = ctx.draggingTaskId!;
      ev.preventDefault();
      ev.stopPropagation();
      // On a split row the line's left half means "Insert as top-level task": subtasks of the selection are lifted
      if (ctx.draggingGroup) return dropGroupInDay(ctx, ctx.draggingGroup, dateStr, dayIds, taskId, splitRows(ctx));
      if (dayIds.includes(draggedId)) void reorderWithinDay(ctx, dayIds, draggedId, taskId);
      else void rescheduleBefore(ctx, dayIds, draggedId, taskId, dateStr, !!ctx.store.parentOf(draggedId));
    });
  });
}

/**
 * Reschedule a task of another day to `dateStr`, right before `beforeId` in that day's manual order (null: at its end);
 * `toTopLevel`: a subtask becomes a top-level task first
 */
async function rescheduleBefore(ctx: ShixuViewContext, dayIds: string[], draggedId: string, beforeId: string | null, dateStr: string, toTopLevel = false) {
  await ensureManualSort(ctx);
  reportReschedule(ctx.store, draggedId, dateStr, "drag");
  if (await ctx.store.rescheduleIntoDay(draggedId, dateStr, dayIds, beforeId, { toTopLevel })) new Notice(tr("view.rescheduledTo", { date: humanDate(dateStr) }));
  else ctx.refresh();
}

/**
 * The body of a card whose open tasks have a manual order (a day card, a list section, a kanban column). A task dragged
 * anywhere in it outside a row lands between two rows, never on the card around it: before the first open row whose
 * middle is below the pointer, or after the last one (on the list's end zone where there is one), or at the top of an
 * empty body. Rows that take the drop themselves stop it before it gets here. Subtasks have no place between top-level
 * tasks, so the body refuses a single one (see refusesTopLevelDrop). `drop` gets the dragged batch selection too
 */
// @tg: implements:: [[openspec:task-rows#Drop indicators]]
export function orderedBody(
  ctx: ShixuViewContext,
  drop: (draggedId: string, beforeId: string | null, group: string[] | null) => void
): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  /** The open top-level row a drop at height `y` goes before (null: after the last one) and all such rows */
  const slot = (body: HTMLElement, y: number) => {
    const rows = [...body.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.classList.contains("sx-task") && !el.classList.contains("is-done"));
    const before = rows.find((r) => {
      const box = r.getBoundingClientRect();
      return box.top + box.height / 2 > y;
    });
    return { rows, before: before ?? null };
  };
  return listeners((body, on) => {
    body.classList.add("sx-drop-body");
    on("dragover", (ev) => {
      if (!ev.dataTransfer?.types.includes(TASK)) return;
      if (refusesTopLevelDrop(ctx)) return refuse(ctx, ev);
      ev.preventDefault();
      ev.stopPropagation();
      const { rows, before } = slot(body, ev.clientY);
      const end = body.querySelector<HTMLElement>(":scope > .sx-task-drop-end");
      if (before) markDrop(ctx, before, "is-drop-before");
      else if (end) markDrop(ctx, end, "is-drop-before");
      else if (rows.length) markDrop(ctx, rows[rows.length - 1], "is-drop-after");
      else markDrop(ctx, body, "is-drop-before");
    });
    on("dragleave", (ev) => {
      if (body.contains(ev.relatedTarget as Node | null)) return;
      body.classList.remove(...MARKS);
      body.querySelectorAll(MARKS.map((m) => `.${m}`).join(", ")).forEach((el) => el.classList.remove(...MARKS));
    });
    on("drop", (ev) => {
      const draggedId = ctx.draggingTaskId ?? ev.dataTransfer?.getData(TASK);
      if (!draggedId || refusesTopLevelDrop(ctx)) return;
      ev.preventDefault();
      ev.stopPropagation();
      const { before } = slot(body, ev.clientY);
      clearDropMarks(ctx);
      const group = ctx.draggingGroup;
      if (!group && before?.dataset.id === draggedId) return;
      drop(draggedId, before?.dataset.id ?? null, group);
    });
    return () => body.classList.remove("sx-drop-body");
  });
}

/** Drop in the body of a day card: reorder a task of this day, reschedule an open task of another day into place, give a completed one the date */
// @tg: implements:: [[openspec:task-operations#Manual order within a day]]
export function dayBodyDrop(ctx: ShixuViewContext, dateStr: string, dayIds: string[]) {
  return (draggedId: string, beforeId: string | null, group: string[] | null) => {
    if (group) return dropGroupInDay(ctx, group, dateStr, dayIds, beforeId);
    if (dayIds.includes(draggedId)) void reorderWithinDay(ctx, dayIds, draggedId, beforeId);
    else if (ctx.store.find(draggedId)?.task.status === " ") void rescheduleBefore(ctx, dayIds, draggedId, beforeId, dateStr);
    else void rescheduleByDrag(ctx, draggedId, dateStr);
  };
}

/** Drop in the body of a list section or kanban column: move the task before that row, or to the end of the list */
// @tg: implements:: [[openspec:list-boards#Drag and drop in list boards]]
export function listBodyDrop(ctx: ShixuViewContext, listName: string) {
  return (draggedId: string, beforeId: string | null, group: string[] | null) => {
    if (group) return dropGroupInList(ctx, group, listName, beforeId);
    void (async () => {
      await ensureManualSort(ctx);
      reportMove(ctx.store, draggedId, listName, "drag");
      await ctx.store.moveTask(draggedId, listName, beforeId, !beforeId);
    })();
  };
}

/** Drag to sort within a day: switch to manual sort and rewrite the `[order::n]` indices of that day's tasks */
async function reorderWithinDay(ctx: ShixuViewContext, dayIds: string[], draggedId: string, beforeId: string | null) {
  await ensureManualSort(ctx);
  // On success reorderDay triggers an update event; if the order didn't change the sort mode switch still needs to be reflected
  if (!(await ctx.store.reorderDay(dayIds, draggedId, beforeId))) ctx.refresh();
}

/**
 * The subtasks of an expanded task row: while the pointer is in the row but outside its own line (and not on a subtask
 * row that takes the drop itself), a dragged task (a subtask or a top-level task, which becomes a subtask there) lands
 * between two of the shown subtasks: before the first one whose middle is below the pointer, or after the last one.
 * Never the row itself, so the rows and cards around don't take it either. The row's other drop targets only take
 * events from its line while it shows subtasks (onOwnLine)
 */
// @tg: implements:: [[openspec:task-rows#Drop indicators]]
// @tg: implements:: [[openspec:task-operations#Manual order of subtasks]]
// @tg: implements:: [[openspec:task-operations#Dropping a task among subtasks]]
export function subtaskArea(ctx: ShixuViewContext, taskId: string): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  const childRows = (row: HTMLElement) =>
    [...row.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.classList.contains("sx-task"));
  /** Whether the event is for the subtask area: inside the row, outside its own line, with subtasks shown */
  const inArea = (row: HTMLElement, ev: DragEvent) => !!ev.dataTransfer?.types.includes(TASK) && !onOwnLine(row, ev);
  const slot = (row: HTMLElement, y: number) => {
    const rows = childRows(row);
    const before = rows.find((r) => {
      const box = r.getBoundingClientRect();
      return box.top + box.height / 2 > y;
    });
    return { rows, before: before ?? null };
  };
  return listeners((row, on) => {
    on("dragover", (ev) => {
      const dragged = ctx.draggingTaskId;
      if (!dragged || dragged === taskId || !inArea(row, ev)) return;
      // Inside its own subtasks: left to the dragged row above, which shows its own line. A dragged selection has no
      // place among the subtasks of one of its tasks
      if (!fitsAt(ctx, taskId)) {
        if (!ctx.draggingGroup) return;
        ev.stopImmediatePropagation();
        return refuse(ctx, ev);
      }
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const { rows, before } = slot(row, ev.clientY);
      if (before) markDrop(ctx, before, "is-drop-before");
      else markDrop(ctx, rows[rows.length - 1], "is-drop-after");
    });
    on("dragleave", (ev) => {
      if (row.contains(ev.relatedTarget as Node | null)) return;
      for (const r of childRows(row)) r.classList.remove("is-drop-before", "is-drop-after");
    });
    on("drop", (ev) => {
      const dragged = ctx.draggingTaskId;
      if (!dragged || dragged === taskId || !inArea(row, ev) || !fitsAt(ctx, taskId)) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const { before } = slot(row, ev.clientY);
      clearDropMarks(ctx);
      if (ctx.draggingGroup) return dropGroupAsSubtasks(ctx, ctx.draggingGroup, taskId, before?.dataset.id ?? null);
      if (before?.dataset.id === dragged) return;
      ctx.expanded.add(taskId);
      if (ctx.store.find(dragged)?.task.status !== " ") ctx.expandedDoneSubs.add(taskId);
      void ctx.store.moveSubtask(dragged, taskId, before?.dataset.id ?? null);
    });
  });
}

/**
 * Where a drop on a subtask row's line goes: its upper half before the subtask, its lower half after it (`after`),
 * which is before the next shown subtask (`next`) or, after the last one, at the end of the parent's subtasks. A
 * subtask shown as a row of its own ("Waiting for") has no siblings around it
 */
function subtaskSlot(row: HTMLElement, y: number): { next: HTMLElement | null; after: boolean } {
  const box = (row.querySelector(":scope > .sx-task-line") ?? row).getBoundingClientRect();
  if (!(y > box.top + box.height / 2)) return { next: null, after: false };
  let next = row.parentElement?.closest(".sx-task") ? row.nextElementSibling : null;
  while (next && !next.classList.contains("sx-task")) next = next.nextElementSibling;
  return { next: next as HTMLElement | null, after: true };
}

/**
 * Task row, as a drop target for a dragged task: a subtask row places it before or after that subtask (in the same or
 * another parent; a top-level task becomes a subtask there), a top-level row appends a dragged subtask to that task's
 * subtasks. Top-level tasks are left to the other targets (list and day order, rescheduling, moving to a list).
 * A split row (splitsRow) instead appends any dragged task on the right half of its line (nestsHere), and on the left
 * half makes dragged subtasks top-level tasks before it (topLevelHere): `placesTopLevel` rows (list and day rows) do
 * that themselves, on other rows this target moves them before the task in its list
 */
// @tg: implements:: [[openspec:task-operations#Manual order of subtasks]] {reviewed: "fp:6e4445a46f45"}
// @tg: implements:: [[openspec:task-operations#Making a task a subtask by drag and drop]]
// @tg: implements:: [[openspec:task-operations#Dropping a task among subtasks]]
export function subtaskDropTarget(ctx: ShixuViewContext, taskId: string, isSubtask: boolean, placesTopLevel = false): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  // Not into its own subtasks, nor into a dragged selected task's. Subtask rows take top-level tasks too
  const accepts = () => (isSubtask ? fitsAt(ctx, taskId) : subtasksFit(ctx, taskId));
  /** The left half of a split row without a target of its own for top-level tasks: before the task in its list */
  const liftsHere = (row: HTMLElement, ev: DragEvent) => !isSubtask && !placesTopLevel && topLevelHere(ctx, taskId, row, ev);
  return listeners((row, on) => {
    on("dragover", (ev) => {
      // The right half of a top-level task's line: the dragged task would become its last subtask
      if (!isSubtask && nestsHere(ctx, taskId, row, ev)) {
        ev.preventDefault();
        ev.stopPropagation();
        return markDrop(ctx, row, "is-drop-into");
      }
      if (liftsHere(row, ev)) {
        ev.preventDefault();
        ev.stopPropagation();
        return markDrop(ctx, row, "is-drop-before");
      }
      // The left half of a split list or day row: left to the row's own target
      if (!isSubtask && topLevelHere(ctx, taskId, row, ev)) return;
      if (!accepts() || !onOwnLine(row, ev)) return;
      ev.preventDefault();
      ev.stopPropagation();
      // Rows are nested: only the innermost row under the pointer is marked (and not the day card around it)
      if (!isSubtask) return markDrop(ctx, row, "is-drop-into");
      const { next, after } = subtaskSlot(row, ev.clientY);
      if (!after) markDrop(ctx, row, "is-drop-before");
      else if (next) markDrop(ctx, next, "is-drop-before");
      else markDrop(ctx, row, "is-drop-after");
    });
    on("dragleave", (ev) => unmarkOnLeave(row, ev));
    on("drop", (ev) => {
      row.classList.remove(...MARKS);
      if (!isSubtask && nestsHere(ctx, taskId, row, ev)) {
        ev.preventDefault();
        ev.stopPropagation();
        return void nestUnder(ctx, taskId);
      }
      if (liftsHere(row, ev)) {
        ev.preventDefault();
        ev.stopPropagation();
        return liftBefore(ctx, taskId);
      }
      if (!isSubtask && topLevelHere(ctx, taskId, row, ev)) return;
      if (!accepts() || !onOwnLine(row, ev)) return;
      const draggedId = ctx.draggingTaskId!;
      ev.preventDefault();
      ev.stopPropagation();
      const parent = isSubtask ? ctx.store.parentOf(taskId) : ctx.store.find(taskId)?.task;
      if (!parent) return;
      // The lower half of a subtask's line: after it, i.e. before the next shown subtask, or at the end
      const { next, after } = isSubtask ? subtaskSlot(row, ev.clientY) : { next: null, after: false };
      // A row of its own shows no siblings: its next one comes from the parent
      const alone = !row.parentElement?.closest(".sx-task");
      const nextId = alone ? parent.children[parent.children.findIndex((c) => c.id === taskId) + 1]?.id : next?.dataset.id;
      const beforeId = !isSubtask ? null : after ? (nextId ?? null) : taskId;
      if (ctx.draggingGroup) return dropGroupAsSubtasks(ctx, ctx.draggingGroup, parent.id, beforeId);
      if (beforeId === draggedId) return;
      // Show where the subtask went: expand the parent's subtasks, and their completed group for a completed subtask
      ctx.expanded.add(parent.id);
      if (ctx.store.find(draggedId)?.task.status !== " ") ctx.expandedDoneSubs.add(parent.id);
      void ctx.store.moveSubtask(draggedId, parent.id, beforeId);
    });
  });
}

const BLOCK = "text/shixu-block";

/** A block of the "Fit my day" preview, dragged with a mouse to an hour row (no dragging on touch devices) */
// @tg: implements:: [[openspec:planning-boards#Adjusting the timetable preview]]
export function blockDrag(taskId: string): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  return listeners((el, on) => {
    el.draggable = true;
    on("dragstart", (ev) => {
      ev.stopPropagation();
      ev.dataTransfer?.setData(BLOCK, taskId);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      el.classList.add("is-dragging");
    });
    on("dragend", () => el.classList.remove("is-dragging"));
  });
}

/** An hour row that takes a dropped block of the preview: marked while one is dragged over it */
export function blockDropZone(ctx: ShixuViewContext, drop: (taskId: string) => void): Attachment<HTMLElement> {
  return listeners((el, on) => {
    on("dragover", (ev) => {
      if (!ev.dataTransfer?.types.includes(BLOCK)) return;
      ev.preventDefault();
      markDrop(ctx, el, "is-drag-over");
    });
    on("drop", (ev) => {
      const taskId = ev.dataTransfer?.getData(BLOCK);
      if (!taskId) return;
      el.classList.remove(...MARKS);
      ev.preventDefault();
      drop(taskId);
    });
  });
}

/** Drag data: the day column a task was dragged from in the timeline (see dropInTimeline) */
const FROM_DAY = "text/shixu-from-day";

/**
 * A chip, bar or event of the timeline: draggable, carrying the day it is dragged from (`fromDay`, read when the drag
 * starts: a bar asks which of its days was pressed). Nothing is draggable on touch devices
 */
// @tg: implements:: [[openspec:planning-boards#Timeline drops]] {reviewed: "fp:fe5079f28ee6"}
export function timelineDrag(ctx: ShixuViewContext, taskId: string, fromDay: () => string | null): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  return listeners((el, on) => {
    el.draggable = true;
    on("dragstart", (ev) => {
      ev.stopPropagation();
      ev.dataTransfer?.setData(TASK, taskId);
      const day = fromDay();
      if (day) ev.dataTransfer?.setData(FROM_DAY, day);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      ctx.draggingTaskId = taskId;
      el.classList.add("is-dragging");
    });
    on("dragend", () => {
      hideDropHints();
      ctx.draggingTaskId = null;
      el.classList.remove("is-dragging");
      clearDropMarks(ctx);
    });
    return () => {
      el.draggable = false;
    };
  });
}

/**
 * An hour of a day in the timeline (`hour`), or the day's part of the "All day" strip (`hour` null): a dropped
 * top-level task is moved there (see TaskStore.dropInTimeline) and a notice names the new day and time. `markEl`
 * picks the element that shows the drop mark (default: the target itself)
 */
// @tg: implements:: [[openspec:planning-boards#Timeline drops]]
// @tg: implements:: [[openspec:planning-boards#Shelf in the board layout]]
export function timelineDropTarget(ctx: ShixuViewContext, day: string, hour: number | null, markEl?: (el: HTMLElement) => HTMLElement | null): Attachment<HTMLElement> {
  return listeners((el, on) => {
    const target = () => markEl?.(el) ?? el;
    on("dragover", (ev) => {
      if (!ev.dataTransfer?.types.includes(TASK) || draggingSubtask(ctx)) return;
      ev.preventDefault();
      ev.stopPropagation();
      markDrop(ctx, target(), "is-drag-over");
    });
    on("dragleave", (ev) => {
      if (!el.contains(ev.relatedTarget as Node | null)) target().classList.remove(...MARKS);
    });
    on("drop", (ev) => {
      clearDropMarks(ctx);
      const taskId = ev.dataTransfer?.getData(TASK);
      if (!taskId || draggingSubtask(ctx)) return;
      ev.preventDefault();
      ev.stopPropagation();
      const fromDay = ev.dataTransfer?.getData(FROM_DAY) || null;
      const due = ctx.store.find(taskId)?.task.due;
      void ctx.store.dropInTimeline(taskId, day, hour, fromDay).then((changed) => {
        if (!changed) return;
        const newDue = ctx.store.find(taskId)?.task.due;
        if (newDue && newDue !== due) reportReschedule(ctx.store, taskId, newDue, "drag");
        const time = ctx.store.find(taskId)?.task.time;
        const date = humanDate(day);
        new Notice(time ? tr("view.rescheduledToTime", { date, time }) : tr("view.rescheduledTo", { date }));
      });
    });
  });
}

/** The overlay of drop hints, while one is shown, and the row it is shown over */
let hints: { el: HTMLElement; row: HTMLElement } | null = null;

/**
 * Show the two drop hints over the line of the split task row `row`: "Insert as top-level task" over its left half
 * and "Insert as sub-task" over its right half, the one under the pointer (`side`) highlighted. The overlay is
 * positioned over the line in the view's root element and ignores the pointer, so the row still gets the drag events
 */
// @tg: implements:: [[openspec:task-rows#Drop area hints]] {reviewed: "fp:d24c91e4d5bf"}
function showDropHints(ctx: ShixuViewContext, row: HTMLElement, line: HTMLElement, side: "top" | "sub") {
  if (hints?.row !== row || !hints.el.isConnected) {
    hideDropHints();
    const doc = ctx.contentEl.ownerDocument;
    const el = doc.createElement("div");
    el.className = "sx-drop-hints";
    for (const [cls, key] of [["is-top", "view.dropHintTopLevel"], ["is-sub", "view.dropHintSubtask"]] as const) {
      const half = doc.createElement("div");
      half.className = `sx-drop-hint ${cls}`;
      half.textContent = tr(key);
      el.appendChild(half);
    }
    ctx.contentEl.appendChild(el);
    hints = { el, row };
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
function hideDropHints(row?: HTMLElement) {
  if (!hints || (row && hints.row !== row)) return;
  hints.el.remove();
  hints = null;
}

/**
 * Drop hints of a top-level task row: while a task is dragged over the row's own line (`.sx-task-line`, not the rest
 * of the row) and the row is split for that drag (splitsRow), the two hints are shown over the line. Capture
 * listeners, so targets inside the row that stop the event don't keep them from following the pointer
 */
// @tg: implements:: [[openspec:task-rows#Drop area hints]]
export function dropHints(ctx: ShixuViewContext, taskId: string): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  return (row) => {
    const over = (ev: DragEvent) => {
      const line = row.querySelector<HTMLElement>(":scope > .sx-task-line");
      const onLine = !!line && line.contains(ev.target as Node);
      if (line && onLine && ev.dataTransfer?.types.includes(TASK) && splitsRow(ctx, taskId)) showDropHints(ctx, row, line, rowHalf(row, ev));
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
