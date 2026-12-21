// Sections of the main view: the boards that can be shown, with their sidebar label, group and icon
import { tr, translatedTable } from "../i18n";

/** The names of the sections that can be chosen as "Default view" and opened by name (all but a single list's section) */
export const SECTION_NAMES = ["all", "matrix", "schedule", "unscheduled", "recurring", "waiting", "memos", "day", "week", "month", "goals", "stats"] as const;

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

// @tg: implements:: [[openspec:main-view#Sections]] {reviewed: "fp:7f125a49c79b"}
export const SECTIONS = translatedTable<{ key: SectionName; label: string; group: string; icon: string }>(() => [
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
  { key: "goals", label: tr("goals.goals"), group: tr("common.planning"), icon: "target" },
  { key: "stats", label: tr("common.statistics"), group: tr("view.insights"), icon: "bar-chart-3" },
]);

/**
 * The section after (`delta` 1) or before (-1) `section` in the sidebar's order, wrapping around at the ends. A single
 * list's section counts as standing before the first section: next is "All", previous "Statistics".
 */
// @tg: implements:: [[openspec:commands#Section cycling]]
export function adjacentSection(section: Section, delta: 1 | -1): Section {
  const keys: readonly Section[] = SECTIONS.map((s) => s.key);
  const i = keys.indexOf(section);
  if (i < 0) return delta > 0 ? keys[0] : keys[keys.length - 1];
  return keys[(i + delta + keys.length) % keys.length];
}
