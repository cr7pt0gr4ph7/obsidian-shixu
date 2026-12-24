// Sections of the main view: their names, and what the code reads of their extensions (see coreExtensions.ts)
import { extensions } from "#obsidian-plugin/extensions/index";
import { SECTION_GROUPS, type SectionExtension, type SectionGroup, type SectionTraits } from "#obsidian-plugin/extensions/types";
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

/** What applies to a section that is not there, e.g. because its feature is off */
const NO_TRAITS: SectionTraits = { tasks: false, batch: false, hideCompleted: false, arrange: false, paste: false, main: false, detail: false, closesDetail: false };

export function sectionExtension(section: Section): SectionExtension | undefined {
  return extensions().get("section", section);
}

export function sectionTraits(section: Section): SectionTraits {
  return sectionExtension(section)?.traits ?? NO_TRAITS;
}

const GROUP_LABELS = { tasks: "common.tasks", notes: "view.notes", planning: "common.planning", insights: "view.insights" } as const satisfies Record<SectionGroup, string>;

/** The sections of the sidebar under their headings; a heading without sections is left out */
// @tg: implements:: [[openspec:main-view#Sections]] {reviewed: "fp:7f125a49c79b"}
export function sectionGroups(): { key: SectionGroup; label: string; items: SectionExtension[] }[] {
  const all = extensions().all("section");
  return SECTION_GROUPS.map((key) => ({ key, label: tr(GROUP_LABELS[key]), items: all.filter((s) => s.group === key) })).filter((g) => g.items.length);
}

/** The sections with an icon button at the bottom of the sidebar, left of the gear */
export function footSections(): SectionExtension[] {
  return extensions().all("section").filter((s) => s.group === "foot");
}

/** The views of "Activity" as its switch names them, in its order */
export const HISTORY_VIEWS = translatedTable<{ key: HistorySection; label: string; icon: string }>(() => [
  { key: "activity", label: tr("activity.changes"), icon: "history" },
  // @tg: implements:: [[openspec:recently-deleted#Recently deleted section]]
  { key: "deleted", label: tr("common.recentlyDeleted"), icon: "trash-2" },
]);

/** The section whose title and sidebar entry stand for a section: "Recently deleted" belongs to "Activity" */
// @tg: implements:: [[openspec:activity-log#Views of Activity]]
export function sectionEntry(section: Section): SectionExtension | undefined {
  return sectionExtension(section === "deleted" ? "activity" : section);
}

/**
 * The section after (`delta` 1) or before (-1) `section` in the sidebar's order, wrapping around at the ends. A single
 * list's section and "Activity" with both its views count as standing before the first section: next is "All", previous
 * "Goals".
 */
// @tg: implements:: [[openspec:commands#Section cycling]]
export function adjacentSection(section: Section, delta: 1 | -1): Section {
  // "Activity" is not in the cycle; from it, the cycle starts over as from a list
  const keys = sectionGroups().flatMap((g) => g.items.filter((s) => s.traits.main).map((s) => s.id));
  if (!keys.length) return section;
  const i = keys.indexOf(section);
  if (i < 0) return delta > 0 ? keys[0] : keys[keys.length - 1];
  return keys[(i + delta + keys.length) % keys.length];
}
