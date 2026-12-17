// Task filters of the main view: quick filters in the header and the date filter of the matrix board
import { tr } from "../../i18n";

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
