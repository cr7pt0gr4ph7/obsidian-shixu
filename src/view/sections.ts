// Sections of the main view: the boards that can be shown, with their sidebar label, group and icon
import { tr, translatedTable } from "../i18n";

/** The names of the sections that can be chosen as "Default view" and opened by name (all but a single list's section) */
export const SECTION_NAMES = ["all", "matrix", "schedule", "unscheduled", "recurring", "memos", "day", "week", "month", "stats"] as const;

export type SectionName = (typeof SECTION_NAMES)[number];

export type Section = SectionName | "single-list";

/** Names that versions before the readable section names saved for "Default view" */
const OLD_SECTION_NAMES: Record<string, SectionName> = {
  list: "all",
  quadrant: "matrix",
  undated: "unscheduled",
  repeat: "recurring",
  memo: "memos",
};

/**
 * The section a saved "Default view" stands for: a current name as it is, a name saved by an earlier version as its new
 * name, and anything else as `undefined` (unset).
 */
// @tg: implements:: [[openspec:settings#Section names in saved settings]]
export function toSectionName(value: unknown): SectionName | undefined {
  if (typeof value !== "string") return undefined;
  if ((SECTION_NAMES as readonly string[]).includes(value)) return value as SectionName;
  return Object.prototype.hasOwnProperty.call(OLD_SECTION_NAMES, value) ? OLD_SECTION_NAMES[value] : undefined;
}

// @tg: implements:: [[openspec:main-view#Sections]]
export const SECTIONS = translatedTable<{ key: SectionName; label: string; group: string; icon: string }>(() => [
  { key: "all", label: tr("common.all"), group: tr("common.tasks"), icon: "inbox" },
  { key: "matrix", label: tr("common.matrix"), group: tr("common.tasks"), icon: "layout-grid" },
  { key: "schedule", label: tr("common.schedule"), group: tr("common.tasks"), icon: "clock" },
  { key: "unscheduled", label: tr("common.unscheduled"), group: tr("common.tasks"), icon: "archive" },
  { key: "recurring", label: tr("common.recurring"), group: tr("common.tasks"), icon: "repeat" },
  { key: "memos", label: tr("common.memos"), group: tr("view.notes"), icon: "sticky-note" },
  { key: "day", label: tr("common.myDay"), group: tr("common.planning"), icon: "sun" },
  { key: "week", label: tr("common.myWeek"), group: tr("common.planning"), icon: "calendar-days" },
  { key: "month", label: tr("common.myMonth"), group: tr("common.planning"), icon: "calendar" },
  { key: "stats", label: tr("common.statistics"), group: tr("view.insights"), icon: "bar-chart-3" },
]);
