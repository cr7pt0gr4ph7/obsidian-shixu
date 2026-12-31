// The notice after a change that makes a task disappear from the board because of the search, a filter, the chosen context
// or "Hide completed": without it the task seems to be lost
import { Notice } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { matchesDeep } from "@quiet-tasks/task-query";
import type { TaskStore } from "#obsidian-plugin/store";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import { walkTasks } from "@quiet-tasks/task-parser/tree";
import type { QxViewContext } from "./context.svelte";
import { contextFilterLabel } from "@quiet-tasks/task-views/contexts";
import { filterLabel, listRef, matchesFilters, matchesQuickFilter, QUICK_FILTERS } from "./filters";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/** What a shown task was like, to tell what its disappearance comes from */
interface Shown {
  list: string;
  status: TaskNode["status"];
  dates: Pick<TaskNode, "startDate" | "due" | "deadline" | "postponed">;
  /** The top-level task it was inside of, when it was a subtask */
  wasSubtask: boolean;
}

/** The last change of a store that a view gave the notice for: a second view of the same tasks doesn't repeat it */
const noticed = new WeakMap<TaskStore, number>();

/**
 * Watch the tasks a board shows: call the returned function with them after every update of the board. When a change
 * made through the plugin (not an undo, not a change of the file, the filters or the board) hides tasks that were
 * shown, one notice names the task, or the number of tasks, and what hides them. A task that is gone, that got another
 * status, or that is hidden only by its new day or its new list gives no notice: that was the point of the change
 */
// @tg: implements:: [[openspec:main-view#Notice when a change hides a task]]
// @tg: implements:: [[decisions#A notice only for tasks that a filter hides]]
export function watchHidden(ctx: QxViewContext): (rows: { task: TaskNode }[]) => void {
  let last: { shown: Map<string, Shown>; changes: number } | null = null;
  return (rows) => {
    const store = ctx.store;
    const ids = new Set<string>();
    walkTasks(rows.map((r) => r.task), (t) => void ids.add(t.id));
    const before = last;
    const changed = !!before && store.changes !== before.changes;
    if (changed && noticed.get(store) !== store.changes && onScreen(ctx.contentEl)) {
      const hidden = [...before.shown].flatMap(([id, was]) => {
        const hit = ids.has(id) ? null : store.find(id);
        const reason = hit && hit.task.status === was.status ? hiddenBy(ctx, hit.task, hit.list, was) : null;
        return reason ? [{ title: hit!.task.title, id, reason }] : [];
      });
      // Subtasks are hidden with their task
      const top = hidden.filter((h) => !hidden.some((o) => o.id !== h.id && isInside(store, h.id, o.id)));
      if (top.length) {
        noticed.set(store, store.changes);
        const reason = [...new Set(top.map((h) => h.reason))].join(tr("common.listSeparator"));
        new Notice(top.length === 1 ? tr("view.hiddenTask", { title: top[0].title, reason }) : tr("view.hiddenTasks", { count: top.length, reason }));
      }
    }
    const shown = new Map<string, Shown>();
    for (const l of store.lists) {
      walkTasks(l.tasks, (t, parent) => {
        if (!ids.has(t.id)) return;
        const { startDate, due, deadline, postponed } = t;
        shown.set(t.id, { list: l.name, status: t.status, dates: { startDate, due, deadline, postponed }, wasSubtask: !!parent });
      });
    }
    last = { shown, changes: store.changes };
  };
}

function onScreen(el: HTMLElement): boolean {
  return el.isConnected && (el.checkVisibility?.() ?? true);
}

function isInside(store: TaskStore, id: string, ancestor: string): boolean {
  for (let p = store.parentOf(id); p; p = store.parentOf(p.id)) if (p.id === ancestor) return true;
  return false;
}

/** What hides the task from the board, in the words of the notice, or null when nothing that narrows the board does */
function hiddenBy(ctx: QxViewContext, task: TaskNode, list: ListInfo, was: Shown): string | null {
  // Boards show a subtask with its top-level task, which the filters look at; "Waiting for" searches the subtask itself
  let top = task;
  for (let p = ctx.store.parentOf(top.id); p; p = ctx.store.parentOf(top.id)) top = p;
  const searched = ctx.section === "waiting" ? task : top;
  const asBefore = (t: TaskNode): TaskNode => (t === task ? { ...t, ...was.dates } : t);
  /** Hides the task as it is now, and would with its former day and list too */
  const hides = (lets: (t: TaskNode, listName: string) => boolean, t: TaskNode) => !lets(t, list.name) && !lets(asBefore(t), was.list);

  if (ctx.searching && hides((t, l) => matchesDeep(ctx.compiledQuery, t, listRef(ctx, l), t.id === top.id ? {} : { subtask: true, root: top }), searched)) return tr("view.hiddenBySearch");
  // Several lists to show are one filter: a task is in one of them
  const lists = ctx.filters.filter((f) => f.kind === "list" && !f.negated);
  for (const group of [...ctx.filters.filter((f) => !lists.includes(f)).map((f) => [f]), ...(lists.length ? [lists] : [])]) {
    if (hides((t, l) => matchesFilters(ctx, t, l, group, false), top)) return tr("view.hiddenByFilter", { filter: group.map(filterLabel).join(", ") });
  }
  if (hides((t) => matchesQuickFilter(ctx, t), top)) {
    return tr("view.hiddenByFilter", { filter: QUICK_FILTERS.find((f) => f.key === ctx.quickFilter)?.label ?? "" });
  }
  if (ctx.matrixShown() && ctx.quadActionable && !ctx.store.deps.isActionable(top)) return tr("view.hiddenByFilter", { filter: tr("view.actionable") });
  if (!ctx.inActiveContext(top)) {
    return tr("view.hiddenByContext", { name: ctx.chosenContexts().map(contextFilterLabel).join(", ") });
  }
  // A completed subtask is shown inside its task; as a top-level task it is not
  if (!isOpenStatus(task.status) && was.wasSubtask && top === task && ctx.hideDone() && !ctx.searchShowsClosed) return tr("view.hiddenByDone");
  return null;
}
