// Task filters of the main view: search query, active tag, quick filters in the header and the date filter of the matrix board
import { tr } from "../../i18n";
import { overdueDays, today } from "../../parser/dates";
import { taskCoversDate, TaskNode } from "../../store";
import type { ShixuView } from "../view";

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

export function matchesQuery(view: ShixuView, t: TaskNode, listName?: string): boolean {
  if (view.activeTag && !hasTagDeep(t, view.activeTag)) return false;
  if (!view.query) return true;
  const q = view.query.toLowerCase();
  if (listName && listName.toLowerCase().includes(q)) return true;
  if (t.title.toLowerCase().includes(q)) return true;
  if ((t.tags || []).some((tag) => ("#" + tag).toLowerCase().includes(q))) return true;
  if (t.note.some((n) => n.toLowerCase().includes(q))) return true;
  return t.children.some((c) => matchesQuery(view, c, listName));
}

export function matchesQuickFilter(view: ShixuView, t: TaskNode): boolean {
  if ((view.section !== "list" && view.section !== "single-list") || view.quickFilter === "all") return true;
  const now = today();
  switch (view.quickFilter) {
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

export function hasTagDeep(t: TaskNode, tag: string): boolean {
  if ((t.tags || []).includes(tag)) return true;
  return t.children.some((c) => hasTagDeep(c, tag));
}
