// Task filters of the main view: search query, active tag, quick filters in the header and the date filter of the matrix board
import { tr } from "../i18n";
import { overdueDays, today } from "../parser/dates";
import { taskCoversDate, TaskNode } from "../store";
import type { ShixuViewContext } from "./context.svelte";

export type QuadDateFilter = "all" | "today" | "week" | "month" | "overdue" | "dated" | "undated" | "custom";

export type QuickFilter = "all" | "favorites" | "important" | "urgent" | "today" | "overdue" | "repeat";

export const QUICK_FILTERS: { key: QuickFilter; label: string }[] = [
  { key: "all", label: tr("common.all") },
  { key: "today", label: tr("common.today") },
  { key: "overdue", label: tr("common.postponed") },
  { key: "important", label: tr("common.important") },
  { key: "urgent", label: tr("common.urgent") },
  { key: "repeat", label: tr("common.recurring") },
  { key: "favorites", label: tr("common.favorites") },
];

// @tg: implements:: [[openspec:main-view#Search]]
export function matchesQuery(ctx: ShixuViewContext, t: TaskNode, listName?: string): boolean {
  if (ctx.activeTag && !hasTagDeep(t, ctx.activeTag)) return false;
  if (!ctx.query) return true;
  return matchesText(t, ctx.query.toLowerCase(), listName);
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

// @tg: implements:: [[openspec:main-view#Tag filter]]
function hasTagDeep(t: TaskNode, tag: string): boolean {
  if ((t.tags || []).includes(tag)) return true;
  return t.children.some((c) => hasTagDeep(c, tag));
}
