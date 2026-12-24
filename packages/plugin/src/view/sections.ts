// Sections of the main view: the boards that can be shown, with their sidebar label, group and icon
import { tr, translatedTable } from "#obsidian-plugin/i18n";

/** The names of the sections that can be chosen as "Default view" and opened by name (all but a single list's section) */
export const SECTION_NAMES = ["all", "matrix", "schedule", "unscheduled", "recurring", "waiting", "memos", "day", "week", "month", "goals", "stats"] as const;

/** "Recently deleted" and "Activity": sections that show the history files instead of the lists' tasks; never a default view */
export const HISTORY_SECTIONS = ["deleted", "activity"] as const;

export type HistorySection = (typeof HISTORY_SECTIONS)[number];

export function isHistorySection(s: Section): s is HistorySection {
  return (HISTORY_SECTIONS as readonly string[]).includes(s);
}

export type SectionName = (typeof SECTION_NAMES)[number];

export type Section = SectionName | HistorySection | "single-list";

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

// @tg: implements:: [[openspec:main-view#Sections]] {reviewed: "fp:7f125a49c79b"}
export const SECTIONS = translatedTable<{ key: SectionName | HistorySection; label: string; /** Heading in the sidebar; null for the icon button at its bottom */ group: string | null; icon: string }>(() => [
  { key: "all", label: tr("common.all"), group: tr("common.tasks"), icon: "inbox" },
  { key: "matrix", label: tr("common.matrix"), group: tr("common.tasks"), icon: "layout-grid" },
  { key: "schedule", label: tr("common.schedule"), group: tr("common.tasks"), icon: "clock" },
  { key: "unscheduled", label: tr("common.unscheduled"), group: tr("common.tasks"), icon: "archive" },
  { key: "recurring", label: tr("common.recurring"), group: tr("common.tasks"), icon: "repeat" },
  { key: "waiting", label: tr("view.waitingFor"), group: tr("common.tasks"), icon: "hourglass" },
  // @tg: implements:: [[openspec:recently-deleted#Recently deleted section]]
  { key: "deleted", label: tr("common.recentlyDeleted"), group: tr("common.tasks"), icon: "trash-2" },
  { key: "memos", label: tr("common.memos"), group: tr("view.notes"), icon: "sticky-note" },
  { key: "day", label: tr("common.myDay"), group: tr("common.planning"), icon: "sun" },
  { key: "week", label: tr("common.myWeek"), group: tr("common.planning"), icon: "calendar-days" },
  { key: "month", label: tr("common.myMonth"), group: tr("common.planning"), icon: "calendar" },
  { key: "stats", label: tr("common.statistics"), group: tr("view.insights"), icon: "bar-chart-3" },
  { key: "goals", label: tr("goals.goals"), group: tr("view.insights"), icon: "target" },
  // @tg: implements:: [[openspec:activity-log#Activity section]]
  { key: "activity", label: tr("common.activity"), group: null, icon: "history" },
]);

/**
 * The section after (`delta` 1) or before (-1) `section` in the sidebar's order, wrapping around at the ends. A single
 * list's section, "Recently deleted" and "Activity" count as standing before the first section: next is "All", previous
 * "Goals".
 */
// @tg: implements:: [[openspec:commands#Section cycling]]
export function adjacentSection(section: Section, delta: 1 | -1): Section {
  // "Recently deleted" and "Activity" are not in the cycle; from them, it starts over as from a list
  const keys: readonly Section[] = SECTIONS.map((s) => s.key).filter((k) => !isHistorySection(k));
  const i = keys.indexOf(section);
  if (i < 0) return delta > 0 ? keys[0] : keys[keys.length - 1];
  return keys[(i + delta + keys.length) % keys.length];
}
