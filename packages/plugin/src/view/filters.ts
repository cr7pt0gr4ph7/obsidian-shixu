// Task filters of the main view: search query, active tag, quick filters in the header and the date filter of the matrix board
import { hasTag, sameTag } from "@quiet-tasks/task-parser/text/tags";
import { tr, translatedTable } from "@quiet-tasks/i18n";
import { today } from "@quiet-tasks/utilities/dates";
import { isOverdue, taskCoversDate } from "@quiet-tasks/task-parser/taskDates";
import { TaskNode } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "./context.svelte";
import { matchesDeep, type QueryList } from "@quiet-tasks/task-query";
import { isWaiting } from "@quiet-tasks/task-store/blockers/waiting";
import { isOpenStatus, statusTypeOf } from "#obsidian-plugin/statuses";

export type QuadDateFilter = "all" | "today" | "overdue" | "week" | "month" | "postponed" | "dated" | "undated" | "custom";

export type QuickFilter = "all" | "favorites" | "important" | "urgent" | "today" | "overdue" | "postponed" | "repeat" | "in-progress" | "waiting" | "actionable";

export const QUICK_FILTERS = translatedTable<{ key: QuickFilter; label: string }>(() => [
  { key: "all", label: tr("common.all") },
  { key: "today", label: tr("common.today") },
  { key: "overdue", label: tr("view.overdue") },
  { key: "postponed", label: tr("common.postponed") },
  { key: "important", label: tr("common.important") },
  { key: "urgent", label: tr("common.urgent") },
  { key: "repeat", label: tr("common.recurring") },
  { key: "in-progress", label: tr("statuses.label.in-progress") },
  { key: "waiting", label: tr("statuses.label.waiting") },
  { key: "actionable", label: tr("view.actionable") },
  { key: "favorites", label: tr("common.favorites") },
]);

/**
 * A tag, list or goal filter of the view (a goal by its name): `negated` keeps only the tasks without the tag, outside
 * the list, or not naming the goal themselves
 */
export interface ViewFilter {
  kind: "tag" | "list" | "goal";
  value: string;
  negated: boolean;
}

/** Whether two filters are about the same list, goal or tag; the case of a tag doesn't matter */
export const sameTarget = (a: ViewFilter, b: ViewFilter) => a.kind === b.kind && (a.kind === "tag" ? sameTag(a.value, b.value) : a.value === b.value);

export function sameFilter(a: ViewFilter, b: ViewFilter): boolean {
  return sameTarget(a, b) && a.negated === b.negated;
}

/** A filter as plain text: `#tag`, `List`, `◎ Goal`, `-#tag`, `-List` or `-◎ Goal`. Tag and list pills show an icon instead of the `#` */
export function filterLabel(f: ViewFilter): string {
  return (f.negated ? "-" : "") + (f.kind === "tag" ? "#" : f.kind === "goal" ? "◎ " : "") + f.value;
}

/** Whether a click or key event has the modifier that negates a filter: Ctrl, or Cmd on macOS (where Ctrl+click opens the context menu) */
export function negateKey(ev: MouseEvent | KeyboardEvent): boolean {
  return ev.ctrlKey || ev.metaKey;
}

/**
 * A click on a tag or list in a task row. Without `add` (Shift): show only the tasks matching that filter, or
 * clear the filters when it is the only one active. With `add`: add the filter to the active ones (replacing
 * its opposite, e.g. `#x` for `-#x`), or remove it if it is active already. A tag is filtered for in the spelling the
 * sidebar shows, whatever the row has
 */
// @tg: implements:: [[openspec:main-view#List filter]]
// @tg: implements:: [[openspec:main-view#Filtering from a task row]]
export function clickFilter(ctx: QxViewContext, f: ViewFilter, add = false) {
  if (f.kind === "tag") f = { ...f, value: ctx.store.tagSpelling(f.value) };
  if (!add) {
    ctx.filters = ctx.filters.length === 1 && sameFilter(ctx.filters[0], f) ? [] : [f];
  } else if (hasFilter(ctx, f)) {
    removeFilter(ctx, f);
  } else {
    ctx.filters = [...ctx.filters.filter((g) => !sameTarget(g, f)), f];
  }
}

/** Tooltip of a tag or list that filters on click, following whether Ctrl/Cmd is held */
export function filterTip(ctx: QxViewContext, kind: ViewFilter["kind"], value: string): string {
  return kind === "tag"
    ? tr(ctx.negateHeld ? "view.filterByNotTagTip" : "view.filterByTagTip", { tag: value })
    : tr(ctx.negateHeld ? "view.filterByNotListTip" : "view.filterByListTip", { list: value });
}

/** Shift+click adds a filter: keep the press from selecting text */
export function keepShiftClickFromSelecting(ev: MouseEvent) {
  if (ev.shiftKey) ev.preventDefault();
}

export function hasFilter(ctx: QxViewContext, f: ViewFilter): boolean {
  return ctx.filters.some((g) => sameFilter(g, f));
}

export function removeFilter(ctx: QxViewContext, f: ViewFilter) {
  ctx.filters = ctx.filters.filter((g) => !sameFilter(g, f));
}

/** Whether the filter bar of the current board has anything to remove: search, tag and list filters, and the board's own filters */
export function anyFilterActive(ctx: QxViewContext): boolean {
  if (ctx.section === "stats") return ctx.filters.length > 0;
  if (ctx.query || ctx.filters.length) return true;
  // The Matrix layout of "All" or a list has the matrix's filters (a list's matrix has no list filter)
  if (ctx.matrixShown()) return (ctx.section !== "single-list" && !!ctx.quadListFilter) || ctx.quadDateFilter !== "all" || ctx.quadActionable;
  if (ctx.section === "all" || ctx.section === "single-list") return ctx.quickFilter !== "all";
  return false;
}

/** Keep the list filters in step with a list that was renamed to `to`, or deleted (null) */
// @tg: implements:: [[openspec:main-view#List filter]]
export function followListInFilters(ctx: QxViewContext, from: string, to: string | null) {
  if (ctx.quadListFilter === from) ctx.quadListFilter = to ?? "";
  if (!ctx.filters.some((f) => f.kind === "list" && f.value === from)) return;
  ctx.filters = ctx.filters.flatMap((f) => (f.kind !== "list" || f.value !== from ? [f] : to === null ? [] : [{ ...f, value: to }]));
}

/** Keep the list filters in step with lists that got other names because their folder did */
// @tg: implements:: [[openspec:main-view#List filter]]
export function renameListsInFilters(ctx: QxViewContext, rename: (name: string) => string) {
  if (ctx.quadListFilter) ctx.quadListFilter = rename(ctx.quadListFilter);
  if (ctx.filters.some((f) => f.kind === "list" && rename(f.value) !== f.value)) {
    ctx.filters = ctx.filters.map((f) => (f.kind === "list" ? { ...f, value: rename(f.value) } : f));
  }
}

/**
 * What a board, card or column without tasks shows: `text`, or "No matches" while a search, a filter or the chosen
 * context narrows the board, so that a filtered board does not read as an empty one
 */
// @tg: implements:: [[openspec:main-view#Nothing matches the search or filters]]
export function emptyState(ctx: QxViewContext, text: string): { text: string; icon?: string } {
  const quick = (ctx.section === "all" || ctx.section === "single-list") && !ctx.matrixShown() && ctx.quickFilter !== "all" && ctx.quickFilter !== "favorites";
  const narrowed = ctx.searching || ctx.filters.length > 0 || quick || (ctx.matrixShown() && anyFilterActive(ctx)) || ctx.chosenContexts().length > 0;
  return narrowed ? { text: tr("history.noMatches"), icon: "search" } : { text };
}

/** Remove every filter of the current board's filter bar, the search included (except in "Statistics", which ignores it) */
// @tg: implements:: [[openspec:main-view#Removing all filters]]
export function clearAllFilters(ctx: QxViewContext) {
  if (ctx.section !== "stats") ctx.query = "";
  ctx.filters = [];
  if ((ctx.section === "all" || ctx.section === "single-list") && !ctx.matrixShown()) ctx.quickFilter = "all";
  if (ctx.matrixShown()) {
    ctx.quadListFilter = "";
    ctx.quadDateFilter = "all";
    ctx.quadCustomDate = "";
    ctx.quadActionable = false;
  }
}

/**
 * Whether a task passes the chosen context and the tag and list filters: it must belong to the chosen context, needs every tag filtered for (directly or through a
 * subtask), must be in one of the lists filtered for, and must not have a negated tag itself or be in a
 * negated list. `filters`: other filters than the active ones; `inContext` false: whatever the context
 */
// @tg: implements:: [[openspec:main-view#Tag filter]] {reviewed: "fp:2ac0b687f306"}
// @tg: implements:: [[openspec:main-view#List filter]] {reviewed: "fp:2ac0b687f306"}
// @tg: implements:: [[openspec:main-view#Goal filter]]
// @tg: implements:: [[openspec:contexts#Chosen context narrows every board]]
export function matchesFilters(ctx: QxViewContext, t: TaskNode, listName?: string, filters = ctx.filters, inContext = true): boolean {
  if (inContext && !ctx.inActiveContext(t)) return false;
  let lists = 0;
  let inList = false;
  for (const f of filters) {
    if (f.kind === "goal") {
      if (f.negated ? namesGoal(ctx, t, listName, f.value) : !hasGoalDeep(ctx, t, listName, f.value)) return false;
    } else if (f.kind === "tag") {
      if (f.negated ? hasTag(t.tags, f.value) : !hasTagDeep(t, f.value)) return false;
    } else if (!ctx.store.list(f.value)) {
      // The list was renamed or deleted outside the view: the filter has nothing to act on
      continue;
    } else if (f.negated) {
      if (listName === f.value) return false;
    } else {
      lists++;
      if (listName === f.value) inList = true;
    }
  }
  return !lists || inList;
}

/**
 * Whether a task passes the tag and list filters and the search query: the task or one of its subtasks must match the
 * query, whose words may also match the list's name (on every board, see decisions#Words match list names on every board)
 */
// @tg: implements:: [[openspec:main-view#Search]] {reviewed: "fp:0639607d4827"}
// @tg: implements:: [[openspec:main-view#Search problems]] {confidence: partial}
export function matchesQuery(ctx: QxViewContext, t: TaskNode, listName?: string): boolean {
  if (!matchesFilters(ctx, t, listName)) return false;
  return !ctx.searching || matchesDeep(ctx.compiledQuery, t, listRef(ctx, listName));
}

/** The name, path and tasks of a list, as a query reads them */
export function listRef(ctx: QxViewContext, listName?: string): QueryList {
  if (!listName) return { name: "", path: "" };
  const list = ctx.store.list(listName);
  return { name: listName, path: list?.path ?? "", tasks: list?.tasks };
}

// @tg: implements:: [[openspec:list-boards#Quick filters]]
// @tg: implements:: [[openspec:task-operations#Overdue by deadline]]
// @tg: implements:: [[openspec:task-dependencies#Actionable tasks]] {reviewed: "fp:1ab1e207b051"}
export function matchesQuickFilter(ctx: QxViewContext, t: TaskNode): boolean {
  if ((ctx.section !== "all" && ctx.section !== "single-list") || ctx.quickFilter === "all") return true;
  const now = today();
  switch (ctx.quickFilter) {
    case "important":
      return t.important;
    case "urgent":
      return t.urgent;
    case "today":
      return taskCoversDate(t, now);
    case "overdue":
      return isOverdue(t, now);
    case "postponed":
      return isOpenStatus(t.status) && (t.postponed > 0 || isOverdue(t, now));
    case "repeat":
      return !!t.repeat;
    // @tg: implements:: [[openspec:list-boards#Quick filters]]
    case "in-progress":
      return statusTypeOf(t.status) === "in-progress";
    case "waiting":
      return statusTypeOf(t.status) === "waiting" || isWaiting(t);
    case "actionable":
      return ctx.store.deps.isActionable(t);
    default:
      return true;
  }
}

/** Whether the task's own line names the goal called `name` */
function namesGoal(ctx: QxViewContext, t: TaskNode, listName: string | undefined, name: string): boolean {
  if (!t.goals?.length) return false;
  const list = listName !== undefined ? ctx.store.list(listName) : ctx.store.find(t.id)?.list;
  if (!list) return false;
  const n = name.toLowerCase();
  return ctx.store.goalsOf(t, list).some((g) => g.name.toLowerCase() === n);
}

/** Whether a task counts for the goal called `name`: it or a subtask names it, or its list is linked to it */
// @tg: implements:: [[openspec:goals#Tasks of linked lists]]
function hasGoalDeep(ctx: QxViewContext, t: TaskNode, listName: string | undefined, name: string): boolean {
  const list = listName !== undefined ? ctx.store.list(listName) : ctx.store.find(t.id)?.list;
  const n = name.toLowerCase();
  if (list && list.tasks.includes(t) && ctx.store.listGoals(list.name).some((g) => g.name.toLowerCase() === n)) return true;
  const walk = (x: TaskNode): boolean => namesGoal(ctx, x, list?.name, name) || x.children.some(walk);
  return walk(t);
}

function hasTagDeep(t: TaskNode, tag: string): boolean {
  if (hasTag(t.tags, tag)) return true;
  return t.children.some((c) => hasTagDeep(c, tag));
}
