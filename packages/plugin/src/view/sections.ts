// Sections of the main view: the boards that can be shown, with their sidebar label, group and icon
import { tr, translatedTable } from "@quiet-tasks/i18n";

/** The names of the sections that can be chosen as "Default view" and opened by name (all but a single list's section) */
export const SECTION_NAMES = ["all", "matrix", "schedule", "unscheduled", "recurring", "waiting", "memos", "day", "week", "month", "goals", "stats"] as const;

/**
 * The two views of "Activity": the changes and "Recently deleted". They show the history files instead of the lists'
 * tasks and are never a default view.
 */
export const HISTORY_SECTIONS = ["activity", "deleted"] as const;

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
export const SECTIONS = translatedTable<{ key: SectionName | "activity"; label: string; /** Heading in the sidebar; null for the icon button at its bottom */ group: string | null; icon: string }>(() => [
  { key: "all", label: tr("common.all"), group: tr("common.tasks"), icon: "inbox" },
  { key: "matrix", label: tr("common.matrix"), group: tr("common.tasks"), icon: "layout-grid" },
  { key: "schedule", label: tr("common.schedule"), group: tr("common.tasks"), icon: "clock" },
  { key: "unscheduled", label: tr("common.unscheduled"), group: tr("common.tasks"), icon: "archive" },
  { key: "recurring", label: tr("common.recurring"), group: tr("common.tasks"), icon: "repeat" },
  { key: "waiting", label: tr("view.waitingFor"), group: tr("common.tasks"), icon: "hourglass" },
  { key: "memos", label: tr("common.memos"), group: tr("view.notes"), icon: "sticky-note" },
  { key: "day", label: tr("common.myDay"), group: tr("common.planning"), icon: "sun" },
  { key: "week", label: tr("common.myWeek"), group: tr("common.planning"), icon: "calendar-days" },
  { key: "month", label: tr("common.myMonth"), group: tr("common.planning"), icon: "calendar" },
  { key: "stats", label: tr("common.statistics"), group: tr("view.insights"), icon: "bar-chart-3" },
  { key: "goals", label: tr("goals.goals"), group: tr("view.insights"), icon: "target" },
  // @tg: implements:: [[openspec:activity-log#Activity section]]
  { key: "activity", label: tr("common.activity"), group: null, icon: "history" },
]);

/** The views of "Activity" as its switch names them, in its order */
export const HISTORY_VIEWS = translatedTable<{ key: HistorySection; label: string; icon: string }>(() => [
  { key: "activity", label: tr("activity.changes"), icon: "history" },
  // @tg: implements:: [[openspec:recently-deleted#Recently deleted section]]
  { key: "deleted", label: tr("common.recentlyDeleted"), icon: "trash-2" },
]);

/** The entry of `SECTIONS` that stands for a section: "Recently deleted" belongs to "Activity", a single list has none */
// @tg: implements:: [[openspec:activity-log#Views of Activity]]
export function sectionEntry(section: Section) {
  const key = section === "deleted" ? "activity" : section;
  return SECTIONS.find((s) => s.key === key);
}

/**
 * The section after (`delta` 1) or before (-1) `section` in the sidebar's order, wrapping around at the ends. A single
 * list's section and "Activity" with both its views count as standing before the first section: next is "All", previous
 * "Goals".
 */
// @tg: implements:: [[openspec:commands#Section cycling]]
export function adjacentSection(section: Section, delta: 1 | -1): Section {
  // "Activity" is not in the cycle; from it, the cycle starts over as from a list
  const keys: readonly Section[] = SECTIONS.map((s) => s.key).filter((k) => !isHistorySection(k));
  const i = keys.indexOf(section);
  if (i < 0) return delta > 0 ? keys[0] : keys[keys.length - 1];
  return keys[(i + delta + keys.length) % keys.length];
}
