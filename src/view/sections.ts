// Sections of the main view: the boards that can be shown, with their sidebar label, group and icon
import { tr, translatedTable } from "../i18n";

export type Section = "list" | "single-list" | "quadrant" | "schedule" | "undated" | "repeat" | "memo" | "day" | "week" | "month" | "stats";

// @tg: implements:: [[openspec:main-view#Sections]]
export const SECTIONS = translatedTable<{ key: Section; label: string; group: string; icon: string }>(() => [
  { key: "list", label: tr("common.all"), group: tr("common.tasks"), icon: "inbox" },
  { key: "quadrant", label: tr("common.matrix"), group: tr("common.tasks"), icon: "layout-grid" },
  { key: "schedule", label: tr("common.schedule"), group: tr("common.tasks"), icon: "clock" },
  { key: "undated", label: tr("common.unscheduled"), group: tr("common.tasks"), icon: "archive" },
  { key: "repeat", label: tr("common.recurring"), group: tr("common.tasks"), icon: "repeat" },
  { key: "memo", label: tr("common.memos"), group: tr("view.notes"), icon: "sticky-note" },
  { key: "day", label: tr("common.myDay"), group: tr("common.planning"), icon: "sun" },
  { key: "week", label: tr("common.myWeek"), group: tr("common.planning"), icon: "calendar-days" },
  { key: "month", label: tr("common.myMonth"), group: tr("common.planning"), icon: "calendar" },
  { key: "stats", label: tr("common.statistics"), group: tr("view.insights"), icon: "bar-chart-3" },
]);
