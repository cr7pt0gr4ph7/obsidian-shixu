// Task filters of the main view: search query, active tag, quick filters in the header and the date filter of the matrix board
import { tr, translatedTable } from "../i18n";
import { overdueDays, today } from "../parser/dates";
import { taskCoversDate, TaskNode } from "../store";
import type { ShixuViewContext } from "./context.svelte";

export type QuadDateFilter = "all" | "today" | "week" | "month" | "overdue" | "dated" | "undated" | "custom";

export type QuickFilter = "all" | "favorites" | "important" | "urgent" | "today" | "overdue" | "repeat";

export const QUICK_FILTERS = translatedTable<{ key: QuickFilter; label: string }>(() => [
  { key: "all", label: tr("common.all") },
  { key: "today", label: tr("common.today") },
  { key: "overdue", label: tr("common.postponed") },
  { key: "important", label: tr("common.important") },
  { key: "urgent", label: tr("common.urgent") },
  { key: "repeat", label: tr("common.recurring") },
  { key: "favorites", label: tr("common.favorites") },
]);

/** A tag or list filter of the view: `negated` keeps only the tasks without the tag, or outside the list */
export interface ViewFilter {
  kind: "tag" | "list";
  value: string;
  negated: boolean;
}

export function sameFilter(a: ViewFilter, b: ViewFilter): boolean {
  return a.kind === b.kind && a.value === b.value && a.negated === b.negated;
}

/** Label of a filter as shown in the filter bar: `#tag`, `List`, `-#tag` or `-List` */
export function filterLabel(f: ViewFilter): string {
  return (f.negated ? "-" : "") + (f.kind === "tag" ? "#" : "") + f.value;
}

/** Whether a click or key event has the modifier that negates a filter: Ctrl, or Cmd on macOS (where Ctrl+click opens the context menu) */
export function negateKey(ev: MouseEvent | KeyboardEvent): boolean {
  return ev.ctrlKey || ev.metaKey;
}

/**
 * A click on a tag or list in a task row. Without `add` (Shift): show only the tasks matching that filter, or
 * clear the filters when it is the only one active. With `add`: add the filter to the active ones (replacing
 * its opposite, e.g. `#x` for `-#x`), or remove it if it is active already
 */
// @tg: implements:: [[openspec:main-view#List filter]]
// @tg: implements:: [[openspec:main-view#Filtering from a task row]]
export function clickFilter(ctx: ShixuViewContext, f: ViewFilter, add = false) {
  if (!add) {
    ctx.filters = ctx.filters.length === 1 && sameFilter(ctx.filters[0], f) ? [] : [f];
  } else if (hasFilter(ctx, f)) {
    removeFilter(ctx, f);
  } else {
    ctx.filters = [...ctx.filters.filter((g) => g.kind !== f.kind || g.value !== f.value), f];
  }
}

export function hasFilter(ctx: ShixuViewContext, f: ViewFilter): boolean {
  return ctx.filters.some((g) => sameFilter(g, f));
}

export function removeFilter(ctx: ShixuViewContext, f: ViewFilter) {
  ctx.filters = ctx.filters.filter((g) => !sameFilter(g, f));
}

/** Whether the filter bar of the current board has anything to remove: search, tag and list filters, and the board's own filters */
export function anyFilterActive(ctx: ShixuViewContext): boolean {
  if (ctx.query || ctx.filters.length) return true;
  if (ctx.section === "list" || ctx.section === "single-list") return ctx.quickFilter !== "all";
  if (ctx.section === "quadrant") return !!ctx.quadListFilter || ctx.quadDateFilter !== "all";
  return false;
}

/** Remove every filter of the current board's filter bar, the search included */
// @tg: implements:: [[openspec:main-view#Removing all filters]]
export function clearAllFilters(ctx: ShixuViewContext) {
  ctx.query = "";
  ctx.filters = [];
  if (ctx.section === "list" || ctx.section === "single-list") ctx.quickFilter = "all";
  if (ctx.section === "quadrant") {
    ctx.quadListFilter = "";
    ctx.quadDateFilter = "all";
    ctx.quadCustomDate = "";
  }
}

/**
 * Whether a task passes the chosen context and the tag and list filters: it must belong to the chosen context, needs every tag filtered for (directly or through a
 * subtask), must be in one of the lists filtered for, and must not have a negated tag itself or be in a
 * negated list
 */
// @tg: implements:: [[openspec:main-view#Tag filter]] {reviewed: "fp:2ac0b687f306"}
// @tg: implements:: [[openspec:main-view#List filter]] {reviewed: "fp:2ac0b687f306"}
// @tg: implements:: [[openspec:contexts#Chosen context narrows every board]]
export function matchesFilters(ctx: ShixuViewContext, t: TaskNode, listName?: string): boolean {
  if (!ctx.inActiveContext(t)) return false;
  let lists = 0;
  let inList = false;
  for (const f of ctx.filters) {
    if (f.kind === "tag") {
      if (f.negated ? (t.tags || []).includes(f.value) : !hasTagDeep(t, f.value)) return false;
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
 * Whether a task passes the tag and list filters and the search query. `queryMatchesList`: a query matching
 * the list's name matches all of its tasks
 */
// @tg: implements:: [[openspec:main-view#Search]]
export function matchesQuery(ctx: ShixuViewContext, t: TaskNode, listName?: string, queryMatchesList = true): boolean {
  if (!matchesFilters(ctx, t, listName)) return false;
  return !ctx.query || matchesText(t, ctx.query.toLowerCase(), queryMatchesList ? listName : undefined);
}

/** Whether the title, note, `#tags` or list name of a task or one of its subtasks contains `q` (lowercase) */
export function matchesText(t: TaskNode, q: string, listName?: string): boolean {
  if (listName && listName.toLowerCase().includes(q)) return true;
  if (t.title.toLowerCase().includes(q)) return true;
  if ((t.tags || []).some((tag) => ("#" + tag).toLowerCase().includes(q))) return true;
  if (t.note.some((n) => n.toLowerCase().includes(q))) return true;
  return t.children.some((c) => matchesText(c, q, listName));
}

// @tg: implements:: [[openspec:list-boards#Quick filters]]
export function matchesQuickFilter(ctx: ShixuViewContext, t: TaskNode): boolean {
  if ((ctx.section !== "list" && ctx.section !== "single-list") || ctx.quickFilter === "all") return true;
  const now = today();
  switch (ctx.quickFilter) {
    case "important":
      return t.important;
    case "urgent":
      return t.urgent;
    case "today":
      return taskCoversDate(t, now);
    case "overdue":
      return (t.postponed > 0 || overdueDays(t.due, now) > 0) && t.status === " ";
    case "repeat":
      return !!t.repeat;
    default:
      return true;
  }
}

function hasTagDeep(t: TaskNode, tag: string): boolean {
  if ((t.tags || []).includes(tag)) return true;
  return t.children.some((c) => hasTagDeep(c, tag));
}
