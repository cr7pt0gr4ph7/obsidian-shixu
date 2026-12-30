// The groups of "All" or a single list grouped by status type (columns of the Board layout, sections of the List
// layout), and what a drop on them does
import type { Attachment } from "svelte/attachments";
import { tr } from "@quiet-tasks/i18n";
import type { TaskHit, TaskNode } from "@quiet-tasks/task-parser/model";
import { boxOfType, completedBox, openBox, statusTypeOf, type StatusType, type TaskStatus } from "#obsidian-plugin/statuses";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import type { RowDrop } from "#obsidian-plugin/view/host.svelte.js";
import { dropTasks } from "#obsidian-plugin/view/task/cardDrops";
import { ensureManualSort } from "#obsidian-plugin/view/task/dragBase";
import { taskDropZone } from "#obsidian-plugin/view/task/dropZone";
import { DONE_PAGE, groupRowIds } from "#obsidian-plugin/view/task/group";

/** A group of tasks by status type: a column of the Board layout or a section of the List layout */
export interface ValueColumn {
  key: string;
  label: string;
  icon: string;
  rows: TaskHit[];
  /** A drop on the column (outside its rows) */
  drop: Attachment<HTMLElement>;
  /** A drop on a row of the column: the same, and placed before that row if both are in one list */
  rowDrop: RowDrop;
  /** What `+` presets in "New task" */
  preset: { status?: TaskStatus; done?: boolean };
}

interface StatusColumnDef {
  key: string;
  label: () => string;
  icon: string;
  /** The status types the column holds */
  types: StatusType[];
  /** The status a dropped task gets: the first status of the column's type */
  box: () => TaskStatus | undefined;
  /** Shown only while it holds tasks */
  onlyWithTasks?: boolean;
}

// @tg: implements:: [[openspec:list-boards#Status groups]]
const STATUS_COLUMNS: StatusColumnDef[] = [
  { key: "todo", label: () => tr("view.colTodo"), icon: "circle", types: ["open", "unknown"], box: openBox },
  { key: "in-progress", label: () => tr("view.colInProgress"), icon: "play", types: ["in-progress"], box: () => boxOfType("in-progress") },
  { key: "waiting", label: () => tr("view.colWaiting"), icon: "hourglass", types: ["waiting"], box: () => boxOfType("waiting") },
  { key: "other", label: () => tr("view.colOther"), icon: "lightbulb", types: ["other"], box: () => boxOfType("other"), onlyWithTasks: true },
  // A drop on "Done" completes and never fails
  { key: "done", label: () => tr("view.colDone"), icon: "check", types: ["completed", "failed"], box: completedBox },
];


/**
 * After a drop on a row: the dragged top-level task goes before that row's task if both are in the same list (a
 * dragged batch selection keeps its places)
 */
async function placeBefore(ctx: QxViewContext, draggedId: string, beforeId: string | null, group: string[] | null) {
  if (group || !beforeId || beforeId === draggedId) return;
  const a = ctx.store.find(draggedId);
  const b = ctx.store.find(beforeId);
  if (!a || !b || a.list.name !== b.list.name || !a.list.tasks.includes(a.task) || !b.list.tasks.includes(b.task)) return;
  await ensureManualSort(ctx);
  await ctx.store.moveTask(draggedId, a.list.name, beforeId);
}

function rowDropOf(ctx: QxViewContext, apply: (id: string, group: string[] | null) => Promise<unknown>): RowDrop {
  return (draggedId, beforeId, group) =>
    void (async () => {
      await apply(draggedId, group);
      await placeBefore(ctx, draggedId, beforeId, group);
    })();
}

/** Identifies a status group among the collapsed groups and page limits; `list`: the shown list, null in "All" */
export const statusColKey = (stacked: boolean, list: string | null, key: string) => `${stacked ? "status-list" : "cols"}:${list ?? "__all__"}:${key}`;

/** The rows of the "Done" group: newest completion first, 20 at a time */
export function doneColumnRows(ctx: QxViewContext, c: ValueColumn, colKey: string) {
  const sorted = [...c.rows].sort((a, b) => (b.task.completedAt || "").localeCompare(a.task.completedAt || ""));
  const limit = ctx.donePageLimits.get(colKey) || DONE_PAGE;
  return { shown: sorted.slice(0, limit), more: sorted.length - limit };
}

/** Ids of the rows a status group shows, for "select all" */
export function statusColumnRowIds(ctx: QxViewContext, c: ValueColumn, colKey: string): string[] {
  return c.key === "done" ? doneColumnRows(ctx, c, colKey).shown.map((r) => r.task.id) : groupRowIds(ctx, c.rows, colKey);
}

/** The status a new task gets in the column of `t`; none for a completed or failed one, whose neighbor starts open */
export function statusPreset(t: TaskNode): TaskStatus | undefined {
  const def = STATUS_COLUMNS.find((d) => d.types.includes(statusTypeOf(t.status)));
  return def && def.key !== "done" ? def.box() : undefined;
}

/** The status columns of `rows`: "Other" only while it holds tasks */
// @tg: implements:: [[openspec:list-boards#Status groups]]
export function statusColumns(ctx: QxViewContext, rows: TaskHit[]): ValueColumn[] {
  const columns: ValueColumn[] = [];
  for (const def of STATUS_COLUMNS) {
    const inColumn = (t: TaskNode) => def.types.includes(statusTypeOf(t.status));
    const own = rows.filter((r) => inColumn(r.task));
    if (def.onlyWithTasks && !own.length) continue;
    // A task already in the column keeps its status
    const setStatus = (ids: string[]) => {
      const box = def.box();
      const change = ids.filter((id) => {
        const t = ctx.store.find(id)?.task;
        return !!t && !inColumn(t);
      });
      return box && change.length ? ctx.store.batchSetStatus(change, box) : Promise.resolve(0);
    };
    const apply = (id: string, group: string[] | null) => dropTasks(ctx, id, group, setStatus, { keepsSubtasks: true });
    columns.push({
      key: def.key,
      label: def.label(),
      icon: def.icon,
      rows: own,
      drop: taskDropZone(ctx, (id, group) => void apply(id, group), { refuses: () => !def.box(), hint: () => tr("view.dropHintStatus", { name: def.label() }) }),
      rowDrop: rowDropOf(ctx, apply),
      preset: def.key === "done" ? { done: true } : { status: def.box() },
    });
  }
  return columns;
}
