// Plugin settings: settings shape and defaults, inline field names, first-launch initialization
import { tr, type LanguageChoice } from "@quiet-tasks/i18n";
import { DEFAULT_QUICK_ADD_LANGS, QUICK_ADD_LANGS, type QuickAddLang } from "@quiet-tasks/task-parser/quickAdd/quickAddLangs";
import type { GroupingRule, TaskGrouping } from "@quiet-tasks/task-views/grouping";
import type { HiddenTag } from "@quiet-tasks/task-views/hiddenTags";
import type { ContextSort, TaskContext } from "@quiet-tasks/task-views/contexts";
import type { TaskViewSettings } from "@quiet-tasks/task-views/settings";
import { DEFAULT_HINT_SETTINGS, type HintSettings } from "#obsidian-plugin/features/hints/state";
import type { RailSort } from "@quiet-tasks/task-views/sidebarSort";
import type { CalendarFeed } from "@quiet-tasks/calendar/feeds";
import { DEFAULT_CALENDAR_REFRESH_INTERVAL, type CalendarRefreshInterval } from "#obsidian-plugin/calendar/refreshInterval";
import { DEFAULT_BREAK_MINUTES, DEFAULT_TASK_MINUTES, DEFAULT_WORKING_HOURS } from "#obsidian-plugin/features/planning/planning";
import type { Retention } from "@quiet-tasks/task-store/history/file";
import { DEFAULT_DETAIL_DATE_CHIPS, DEFAULT_NEW_TASK_DATE_CHIPS, type DateChip } from "#obsidian-plugin/dateChips";
import { DEFAULT_DURATION_TAGS, type DurationTag, type ManualOrderChoice, type WhatNowSkips } from "@quiet-tasks/task-views/whatNow";
import { allEmojis, BUILTIN_FIELD_NAMES, EMOJI_FIELDS, type EmojiChoices, type FieldNames, isValidFieldName, LEGACY_FIELD_NAMES, NAMED_FIELDS } from "@quiet-tasks/task-parser/fieldNames";
import { type DayEmoji, DEFAULT_SUBTASK_INDENT, type SubtaskIndent } from "@quiet-tasks/task-parser/format/options";
import { PLATFORM_CHOICES, type PlatformChoice } from "@quiet-tasks/ui-obsidian/platform";
import { WEEKDAYS, type Weekday } from "@quiet-tasks/expression-parser";
import { DEFAULT_STORE_SETTINGS, ENGLISH_GOAL_NAMES, CHINESE_GOAL_NAMES, GOAL_PROPERTY_KEYS, GOAL_STATE_KEYS, type GoalNames, type Grouping, type ListLayoutChoice, type TaskStoreSettings } from "@quiet-tasks/task-store/settings";
export type { Grouping, ListLayoutChoice };
import { defaultTaskStatuses, type TaskStatusDef } from "#obsidian-plugin/statuses";
import { DEFAULT_SETTINGS_BACKUPS } from "./backups";

/** Id of the settings page "Task groups", which edits the grouping rules */
export const TASK_GROUPS_PAGE = "task-groups";

/** Batch mode: whether each view keeps a selection of its own or all views share one */
export type BatchSelectionScope = "view" | "global";

/**
 * A saved value as a `PlatformChoice`: a legacy boolean of a setting that used to be a toggle becomes "on" (`true`) or
 * "off" (`false`), a valid choice stays as it is, and anything else becomes `fallback`
 */
// @tg: implements:: [[openspec:settings#Working with tasks]]
export function toPlatformChoice(value: unknown, fallback: PlatformChoice): PlatformChoice {
  if (value === true) return "on";
  if (value === false) return "off";
  return PLATFORM_CHOICES.includes(value as PlatformChoice) ? (value as PlatformChoice) : fallback;
}

/** Layout of "All" and of a list: "List", "Board" (kanban) or "Matrix" (the four quadrants) */
export type BoardLayout = "list" | "kanban" | "matrix";
/** Layout of "My day" and "My week": the stack of day cards, or the timeline of day columns and hours */
export type PlanLayout = "list" | "board";

/** Settings that name the frontmatter properties of a list's icon, color, goals and defaults for new tasks */
export const LIST_PROPERTY_KEYS = ["listIconField", "listColorField", "listGoalField", "listDefaultDateField", "listDefaultTagsField", "listLayoutField", "listListGroupingField", "listBoardGroupingField"] as const;
export type ListPropertyKey = (typeof LIST_PROPERTY_KEYS)[number];

/** List property names must not break a top-level `name: value` frontmatter line */
// @tg: implements:: [[openspec:settings#List property names]]
export function isValidPropertyName(name: string): boolean {
  return !!name.trim() && !/[:\n\r]/.test(name) && !/^\s*[#-]/.test(name);
}

/** A saved "Mark goals as neglected after N days" value: a whole number of days from 0 to 365, else the default */
// @tg: implements:: [[openspec:settings#Neglected goals setting]]
export function validNeglectDays(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 365 ? value : 14;
}

/** A saved "Warn N days before deadline" value: a whole number of days from 0 to 30, else the default */
// @tg: implements:: [[openspec:settings#Deadline warning setting]]
export function validDeadlineWarnDays(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 30 ? value : 2;
}

/** A goal state word must not be empty or span lines */
// @tg: implements:: [[openspec:settings#Goal field and property name settings]]
export function isValidStateWord(word: string): boolean {
  return !!word.trim() && !/[\n\r]/.test(word);
}

export interface QxSettings extends TaskStoreSettings, TaskViewSettings {
  /** The interface language: Obsidian's language or a chosen one */
  language: LanguageChoice;
  /** Mark an active goal as neglected after this many days without a completed work item (0: never) */
  goalNeglectDays: number;
  defaultSection: string;
  /** The first day of the week in template expressions; boards and statistics count from Monday */
  weekStartsOn: Weekday;
  hideDone: boolean;
  hideDoneByView: { tasks: boolean; plan: boolean; month: boolean };
  autoPostpone: boolean;
  /** On touch devices, swiping a task row completes it (right) or reveals its menu button (left) */
  swipeActions: boolean;
  /** Highlight a task's deadline this many days before it (0: never) */
  deadlineWarnDays: number;
  /** "Unscheduled" also lists the tasks with only a deadline (header toggle "Show deadline-only tasks") */
  showDeadlineOnly: boolean;
  /** "Fit my day": working periods, e.g. `09:00-12:30, 14:00-18:00` (see `parseWorkingHours`) */
  workingHours: string;
  /** "Fit my day": length in minutes of a task without an estimate or duration tag */
  defaultTaskMinutes: number;
  /** "Fit my day": minutes left free after every block before the next proposed block */
  breakMinutes: number;
  /** Layout of "All" */
  boardLayout: BoardLayout;
  /** How the List layout of "All" groups its tasks */
  allListGrouping: Grouping;
  /** How the Board layout of "All" groups its tasks */
  allBoardGrouping: Grouping;
  /** Layout of "My day" (header button "Board" / "List") */
  dayLayout: PlanLayout;
  /** Layout of "My week" (header button "Board" / "List") */
  weekLayout: PlanLayout;
  listTreeView: boolean;
  tagTreeView: boolean;
  daySpan: 1 | 3 | 7;
  railWidth: number;
  /** Whether the "Toggle sidebar" command hid the sidebar in the desktop layout (no effect in the phone layout) */
  sidebarHidden: boolean;
  fieldNames: FieldNames;
  /** The task statuses of the "Task statuses" page, in their order (see `statuses.ts`) */
  taskStatuses: TaskStatusDef[];
  /** Per field with an emoji: write `📅 2026-12-10` or `⏫` instead of `[scheduled::2026-12-10]` or `[important::yes]` (read: always both) */
  emojiFields: EmojiChoices;
  insertSpaceAfterDateEmoji: boolean;
  quickAddLanguages: QuickAddLang[];
  /** On which devices an open suggestion popup keeps its side of the input and its horizontal position while it fits (elsewhere: Obsidian's own placement) */
  stableSuggestPopups: PlatformChoice;
  dayEmoji: DayEmoji;
  /** Indentation written before each subtask level (read: any indentation) */
  subtaskIndent: SubtaskIndent;
  /** Batch mode: on which devices a plain click selects only the clicked task (as in file managers) instead of toggling it */
  batchClickSelectsOnly: PlatformChoice;
  /** Batch mode: each view keeps a selection of its own ("view"), or all views share one ("global") */
  batchSelectionScope: BatchSelectionScope;
  /** On which devices the checking animation (pop, slide out, close the gap) plays before a task checked from its circle is completed */
  checkingAnimation: PlatformChoice;
  /** Ask before a dragged batch selection turns subtasks (whose task is not selected) into top-level tasks */
  confirmSubtasksToTopLevel: boolean;
  /** On which devices a top-level task dropped on the right half of another top-level task's line becomes its last subtask (elsewhere: the whole line reorders or moves it) */
  dropRightHalfNests: PlatformChoice;
  /** On which devices Tab and Shift+Tab act as Alt+→ and Alt+← on tasks and in the fields of the board (elsewhere: they move the focus) */
  tabIndents: PlatformChoice;
  /** On which devices a double-click on a task's title edits it in place (elsewhere: every click opens the details at once) */
  doubleClickEditsTitle: PlatformChoice;
  /** On which devices a click on a task row only selects the task, and a double-click opens its details (elsewhere: a click opens them) */
  doubleClickOpensDetails: PlatformChoice;
  /** The date chips of the "New task" dialog */
  newTaskDateChips: DateChip[];
  /** The date chips of the task details */
  detailDateChips: DateChip[];
  /** Which group headers the task groups of the list boards and the day cards of the planning boards show (header button "Groups") */
  groupTasks: TaskGrouping;
  /** Show the tags of open tasks in task rows (header button "Hide tags" / "Show tags") */
  showRowTags: boolean;
  /** Show the list name in the task rows of the planning boards (header button "Hide lists" / "Show lists") */
  showRowLists: boolean;
  /** Show the date, deadline and postponed days of open tasks in task rows (header button "Hide dates" / "Show dates") */
  showRowDates: boolean;
  /** Headers and the tasks they group, in priority order: a task belongs to the first enabled rule it matches */
  groupingRules: GroupingRule[];
  /** Tags left out of the sidebar group "Tags" and of the task rows, as edited on the page "Hidden tags" */
  hiddenTags: HiddenTag[];
  /** Contexts of the sidebar group "My contexts", in their manual order (as created or dragged) */
  contexts: TaskContext[];
  /** How "My contexts" and the context pills of "All" are ordered: manually, by name or by open task count */
  contextSort: ContextSort;
  /** How "My lists" is ordered: manually (as dragged), by name or by open task count */
  listSort: RailSort;
  /** How "Tags" is ordered: by name or by open task count */
  tagSort: RailSort;
  /** Show today's progress in Obsidian's status bar (desktop) */
  statusBarProgress: boolean;
  /** What a click on the status bar item opens: the Today panel or "My day" */
  statusBarClick: StatusBarClick;
  /** Number of day cards the Today panel shows, apart from the day span of "My day" */
  todayPanelDaySpan: 1 | 3 | 7;
  /** Usage hints: "Usage hints" and what is saved about each hint (see src/features/hints/state.ts) */
  hints: HintSettings;
  /** "Replace selection with link": "Add to Quiet Tasks" replaces the captured text with a link to the new task */
  replaceSelectionWithLink: boolean;
  /** The answers given to the dialogs shown only once (see "One-time questions" in the settings); a missing key: not answered */
  dialogs: DialogAnswers;
  /** Mode of new focus sessions */
  focusMode: FocusMode;
  /** Length of a countdown, in minutes; also converts pomodoros typed in the drawer */
  focusLength: number;
  /** Short and long break, in minutes */
  shortBreak: number;
  longBreak: number;
  /** A long break follows every this many completed countdowns of a day */
  longBreakAfter: number;
  /** Start the break when a countdown ends (off: "Start break" in the header chip) */
  autoStartBreaks: boolean;
  /** Play a short sound when a countdown or break ends */
  focusSound: boolean;
  /** On desktop, a system notification when a countdown ends while Obsidian's window doesn't have the focus */
  focusNotification: boolean;
  /** On desktop, show the running timer in the status bar */
  focusStatusBar: boolean;
  /** "What now?": whether the day's manual order comes before every rule or only breaks ties */
  whatNowManualOrder: ManualOrderChoice;
  /** "What now?": tags that stand for a length, for tasks without an estimate (rows as entered, invalid ones too) */
  durationTags: DurationTag[];
  /** "What now?": the tasks skipped with "Not now" and "Later today" on the day they were skipped; not in the settings tab */
  whatNowSkips: WhatNowSkips;
  /** Show the line "Day complete · N done" in today's card of "My day" while today is complete */
  showDayComplete: boolean;
  /** Show the evening line "N-day streak · complete a task today to keep it" in today's card while a streak is at risk */
  streakReminder: boolean;
  /** Calendar feeds whose events the planning boards show (page "External calendars") */
  calendarFeeds: CalendarFeed[];
  /** When the feeds are refreshed without the user asking for it */
  calendarRefreshInterval: CalendarRefreshInterval;
  /** Keep feed addresses in Obsidian's secret storage instead of this settings file */
  storeFeedUrlsAsSecrets: boolean;
  /** Number of backups kept of this settings file (1 to 9); 0 for none */
  settingsBackups: number;
  /** Show calendar events on the planning boards (header button "Hide events" / "Show events") */
  showEvents: boolean;
}

/** The dialogs shown only once, and the answers each takes */
export interface DialogAnswers {
  /**
   * "Add tasks from links without asking?", shown by the first link that adds a task: always show the "New task" dialog
   * ("ask") or add the task without it ("add"); missing while unanswered, so the next such link shows the question
   */
  addingFromLinks?: "ask" | "add";
}
export const ONE_TIME_DIALOGS = ["addingFromLinks"] as const satisfies readonly (keyof DialogAnswers)[];

/**
 * Saved dialog answers: only known dialogs with a known answer. Earlier versions also saved the setting
 * `addFromLinksWithoutAsking`, which decided once the question was answered: where it is saved, it corrects the answer, so
 * links keep doing what they did. It never answers the question on its own. The caller drops the old setting, or it would
 * undo a later choice.
 */
// @tg: implements:: [[openspec:settings#One-time questions page]]
export function toDialogAnswers(saved: { dialogs?: unknown; addFromLinksWithoutAsking?: unknown }): DialogAnswers {
  const out: DialogAnswers = {};
  const { dialogs, addFromLinksWithoutAsking: old } = saved;
  if (!dialogs || typeof dialogs !== "object") return out;
  const v = (dialogs as Record<string, unknown>).addingFromLinks;
  if (v === "ask" || v === "add") out.addingFromLinks = old === undefined ? v : old === true ? "add" : "ask";
  return out;
}

export type StatusBarClick = "panel" | "day";
export const STATUS_BAR_CLICKS: readonly StatusBarClick[] = ["panel", "day"];

/** How a focus session runs: down from the focus length, or up until it is stopped */
export type FocusMode = "countdown" | "stopwatch";

/** The settings of the "Focus timer" group, with their ranges (minutes or sessions) */
export const FOCUS_RANGES = {
  focusLength: [1, 180],
  shortBreak: [1, 60],
  longBreak: [1, 120],
  longBreakAfter: [2, 12],
} as const;
export type FocusNumberKey = keyof typeof FOCUS_RANGES;

export const DEFAULT_LIST_ORDER = ["项目", "事业", "passion项目", "精进", "desert", "free", "投资计划", "家庭生活"];
/**
 * Default folders, field names and quick-add parsing languages are localized to the current UI language; written to
 * settings and saved on first launch, and not changed by later language switches. The localized ones are getters, so
 * they follow the "Language" setting, which is applied after this module loads.
 */
// @tg: implements:: [[openspec:localization#Language-dependent defaults]] {reviewed: "fp:2b3bafb25bba"}
export const DEFAULT_SETTINGS: QxSettings = {
  language: "obsidian",
  get folder() {
    return DEFAULT_STORE_SETTINGS.folder;
  },
  get memoFolder() {
    return DEFAULT_STORE_SETTINGS.memoFolder;
  },
  get goalFolder() {
    return DEFAULT_STORE_SETTINGS.goalFolder;
  },
  get templateFolder() {
    return DEFAULT_STORE_SETTINGS.templateFolder;
  },
  get templateTaskFolderName() {
    return DEFAULT_STORE_SETTINGS.templateTaskFolderName;
  },
  get templateListFolderName() {
    return DEFAULT_STORE_SETTINGS.templateListFolderName;
  },
  get goalNames() {
    return DEFAULT_STORE_SETTINGS.goalNames;
  },
  goalNeglectDays: 14,
  get taskStatuses() {
    return defaultTaskStatuses();
  },
  get fieldNames() {
    return {
      important: tr("defaults.fields.important"),
      urgent: tr("defaults.fields.urgent"),
      shelved: tr("defaults.fields.shelved"),
      proposed: tr("defaults.fields.proposed"),
      postponed: tr("defaults.fields.postponed"),
      order: tr("defaults.fields.order"),
      goal: tr("defaults.fields.goal"),
      blockedBy: tr("defaults.fields.blockedBy"),
      waiting: tr("defaults.fields.waiting"),
      since: tr("defaults.fields.since"),
      estimate: tr("defaults.fields.estimate"),
      spent: tr("defaults.fields.spent"),
      link: tr("defaults.fields.link"),
      source: tr("defaults.fields.source"),
      created: tr("defaults.fields.created"),
      start: tr("defaults.fields.start"),
      scheduled: tr("defaults.fields.scheduled"),
      due: tr("defaults.fields.due"),
      time: tr("defaults.fields.time"),
      repeat: tr("defaults.fields.repeat"),
      completion: tr("defaults.fields.completion"),
      cancelled: tr("defaults.fields.cancelled"),
      yes: tr("defaults.fields.yes"),
    };
  },
  listIconField: DEFAULT_STORE_SETTINGS.listIconField,
  listColorField: DEFAULT_STORE_SETTINGS.listColorField,
  listGoalField: DEFAULT_STORE_SETTINGS.listGoalField,
  listDefaultDateField: DEFAULT_STORE_SETTINGS.listDefaultDateField,
  listDefaultTagsField: DEFAULT_STORE_SETTINGS.listDefaultTagsField,
  listLayoutField: DEFAULT_STORE_SETTINGS.listLayoutField,
  listListGroupingField: DEFAULT_STORE_SETTINGS.listListGroupingField,
  listBoardGroupingField: DEFAULT_STORE_SETTINGS.listBoardGroupingField,
  storeListAppearanceInFrontmatter: false,
  listFiguresInFrontmatter: false,
  emojiFields: allEmojis(true),
  setCreatedDate: false,
  insertSpaceAfterDateEmoji: true,
  quickAddLanguages: [...DEFAULT_QUICK_ADD_LANGS],
  stableSuggestPopups: "on",
  dayEmoji: "📅",
  subtaskIndent: DEFAULT_SUBTASK_INDENT,
  defaultSection: "day",
  weekStartsOn: "monday",
  hideDone: false,
  hideDoneByView: { tasks: true, plan: true, month: false },
  sortMode: "smart",
  autoPostpone: true,
  swipeActions: true,
  deadlineWarnDays: 2,
  showDeadlineOnly: false,
  workingHours: DEFAULT_WORKING_HOURS,
  defaultTaskMinutes: DEFAULT_TASK_MINUTES,
  breakMinutes: DEFAULT_BREAK_MINUTES,
  listOrder: DEFAULT_LIST_ORDER,
  listColors: {},
  listIcons: {},
  boardLayout: "list",
  allListGrouping: "list",
  allBoardGrouping: "list",
  listLayouts: {},
  dayLayout: "list",
  weekLayout: "list",
  listTreeView: false,
  tagTreeView: false,
  daySpan: 3,
  railWidth: 196,
  sidebarHidden: false,
  collapsedRailGroups: DEFAULT_STORE_SETTINGS.collapsedRailGroups,
  batchClickSelectsOnly: "desktop",
  batchSelectionScope: "view",
  checkingAnimation: "on",
  confirmSubtasksToTopLevel: true,
  dropRightHalfNests: "on",
  doubleClickEditsTitle: "on",
  doubleClickOpensDetails: "off",
  tabIndents: "off",
  get newTaskDateChips() {
    return [...DEFAULT_NEW_TASK_DATE_CHIPS];
  },
  get detailDateChips() {
    return [...DEFAULT_DETAIL_DATE_CHIPS];
  },
  pinnedLists: [],
  pinnedTags: [],
  groupTasks: "none",
  showRowTags: true,
  showRowLists: true,
  showRowDates: true,
  groupingRules: [],
  hiddenTags: [],
  contexts: [],
  contextSort: "manual",
  listSort: "manual",
  tagSort: "count",
  activeContext: null,
  statusBarProgress: true,
  statusBarClick: "panel",
  todayPanelDaySpan: 1,
  get hints() {
    return { enabled: DEFAULT_HINT_SETTINGS.enabled, state: {} };
  },
  get incomingTaskList() {
    return DEFAULT_STORE_SETTINGS.incomingTaskList;
  },
  replaceSelectionWithLink: false,
  get dialogs() {
    return {};
  },
  focusMode: "countdown",
  focusLength: 25,
  shortBreak: 5,
  longBreak: 15,
  longBreakAfter: 4,
  autoStartBreaks: true,
  focusSound: true,
  focusNotification: true,
  focusStatusBar: true,
  get focusLogFile() {
    return DEFAULT_STORE_SETTINGS.focusLogFile;
  },
  whatNowManualOrder: "tie",
  get durationTags() {
    return DEFAULT_DURATION_TAGS.map((d) => ({ ...d }));
  },
  get whatNowSkips() {
    return { day: "", skips: [] };
  },
  showDayComplete: true,
  restDays: [],
  allowMissedDay: false,
  dayOffTag: "",
  streakReminder: true,
  dailyGoal: 0,
  keepDeletedTasks: "30",
  deletedTasksFile: "",
  keepActivityLog: "30",
  activityLogFile: "",
  calendarFeeds: [],
  calendarRefreshInterval: DEFAULT_CALENDAR_REFRESH_INTERVAL,
  storeFeedUrlsAsSecrets: false,
  settingsBackups: DEFAULT_SETTINGS_BACKUPS,
  showEvents: true,
};

/** The highest daily goal that can be chosen */
export const MAX_DAILY_GOAL = 10;

/** A saved daily goal: a whole number from 1 to `MAX_DAILY_GOAL`, anything else is 0 (off) */
// @tg: implements:: [[openspec:settings#Daily goal setting]]
export function toDailyGoal(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= MAX_DAILY_GOAL ? value : 0;
}

/** A saved first day of the week; anything but the English name of a weekday is Monday */
// @tg: implements:: [[openspec:settings#Week start setting]]
export function toWeekday(value: unknown): Weekday {
  return WEEKDAYS.find((day) => day === value) ?? "monday";
}

/** Saved rest days: the distinct weekday numbers from 0 to 6, in ascending order */
// @tg: implements:: [[openspec:settings#Streak settings]]
export function toRestDays(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);
}

/** Chinese default folders hard-coded by older versions: existing users who never saved settings but already have these folders in their vault keep using them */
export const LEGACY_DEFAULT_FOLDERS = { folder: "时序/事项", memoFolder: "时序/备忘录" } as const;
/** The Chinese default goal folder: chosen at first when it or the legacy Chinese task folder exists in the vault */
export const CHINESE_GOAL_FOLDER = "时序/目标";
/** The Chinese default template folder next to the legacy Chinese folders, and the Chinese names of its two subfolders */
export const CHINESE_TEMPLATE_FOLDER = "时序/模板";
export const CHINESE_TEMPLATE_SUBFOLDERS = { tasks: "事项", lists: "清单" } as const;
export const ENGLISH_TEMPLATE_SUBFOLDERS = { tasks: "Tasks", lists: "Lists" } as const;
/** The default template folder of the Chinese interface */
const CHINESE_DEFAULT_TEMPLATE_FOLDER = "项目/模板";

/** The focus log path that goes with the Chinese folders */
export const CHINESE_FOCUS_LOG_FILE = "时序/专注记录.md";

/** The saved choices of the fields written as emojis; a field without one, or with anything but `false`, is written as its emoji */
export function toEmojiChoices(saved: unknown): EmojiChoices {
  const own = (saved && typeof saved === "object" ? saved : {}) as Partial<Record<string, unknown>>;
  return Object.fromEntries(EMOJI_FIELDS.map((k) => [k, own[k] !== false])) as EmojiChoices;
}

type InitialSettings = Pick<
  QxSettings,
  "folder" | "memoFolder" | "goalFolder" | "templateFolder" | "templateTaskFolderName" | "templateListFolderName" | "fieldNames" | "goalNames" | "quickAddLanguages" | "focusLogFile" | "incomingTaskList"
>;

/**
 * Determine initial values for settings not yet saved (called on first launch; the result is saved right away):
 * - Folders: keep the legacy Chinese default folders if they exist in the vault, otherwise use the current language's default folders
 * - Field names: keep Chinese if legacy data exists (data.json or legacy folders), otherwise use the current language
 * - Quick-add parsing languages: Chinese and English enabled by default, German off
 * Returns the fields that need filling in (fields already fully saved are not returned).
 */
// @tg: implements:: [[openspec:settings#Initial values of unsaved settings]]
// @tg: implements:: [[openspec:settings#Initial folders]]
// @tg: implements:: [[openspec:settings#Initial field names]]
// @tg: implements:: [[openspec:settings#Completing partly saved field names]]
// @tg: implements:: [[openspec:settings#Initial and saved quick-add languages]]
// @tg: implements:: [[openspec:settings#Initial goal settings]]
// @tg: implements:: [[openspec:settings#Initial template folder]]
// @tg: implements:: [[openspec:settings#Focus log file setting]] {confidence: partial}
export async function resolveInitialSettings(
  saved: Partial<QxSettings>,
  exists: (path: string) => Promise<boolean>
): Promise<Partial<InitialSettings>> {
  const out: Partial<InitialSettings> = {};
  let legacyFolderFound = false;
  for (const key of ["folder", "memoFolder"] as const) {
    const legacy = await exists(LEGACY_DEFAULT_FOLDERS[key]);
    legacyFolderFound = legacyFolderFound || legacy;
    if (saved[key]) continue;
    out[key] = legacy ? LEGACY_DEFAULT_FOLDERS[key] : DEFAULT_SETTINGS[key];
  }
  const existingInstall = Object.keys(saved).length > 0 || legacyFolderFound;
  const savedNames: Partial<FieldNames> = saved.fieldNames || {};
  const complete = ([...NAMED_FIELDS, "yes"] as const).every((k) => savedNames[k] && isValidFieldName(savedNames[k]));
  if (!complete) {
    // Field names already saved (e.g. by versions before the order field was added): pick the built-in Chinese or English name for missing fields based on the saved "yes" form
    const savedBuiltin = BUILTIN_FIELD_NAMES.find((f) => savedNames.yes === f.yes);
    const base = savedBuiltin
      ? savedBuiltin
      : Object.keys(savedNames).length || !existingInstall
        ? DEFAULT_SETTINGS.fieldNames
        : LEGACY_FIELD_NAMES;
    const merged = { ...base };
    for (const k of Object.keys(base) as (keyof FieldNames)[]) {
      const v = savedNames[k];
      if (v && isValidFieldName(v)) merged[k] = v;
    }
    // If a filled-in name duplicates a saved name, fall back to the other built-in set
    for (const k of NAMED_FIELDS) {
      if (savedNames[k]) continue;
      const taken = NAMED_FIELDS.filter((o) => o !== k).map((o) => merged[o].toLowerCase());
      if (taken.includes(merged[k].toLowerCase())) {
        const alt = BUILTIN_FIELD_NAMES.map((f) => f[k]).find((n) => !taken.includes(n.toLowerCase()));
        // Names that are the same in every language have no other one: `time` taken by a custom name becomes `task-time`
        merged[k] = alt ?? `task-${merged[k]}`;
      }
    }
    out.fieldNames = merged;
  }
  if (!saved.goalFolder) {
    const chinese = (await exists(CHINESE_GOAL_FOLDER)) || (await exists(LEGACY_DEFAULT_FOLDERS.folder));
    out.goalFolder = chinese ? CHINESE_GOAL_FOLDER : DEFAULT_SETTINGS.goalFolder;
  }
  // Templates: next to the Chinese folders where those exist; the subfolder names go with the folder's language and
  // are not changed by a later switch of the language
  if (!saved.templateFolder) {
    const chinese = (await exists(CHINESE_TEMPLATE_FOLDER)) || (await exists(LEGACY_DEFAULT_FOLDERS.folder));
    out.templateFolder = chinese ? CHINESE_TEMPLATE_FOLDER : DEFAULT_SETTINGS.templateFolder;
  }
  if (!saved.templateTaskFolderName || !saved.templateListFolderName) {
    const folder = out.templateFolder ?? saved.templateFolder;
    const names = folder === CHINESE_TEMPLATE_FOLDER || folder === CHINESE_DEFAULT_TEMPLATE_FOLDER ? CHINESE_TEMPLATE_SUBFOLDERS : ENGLISH_TEMPLATE_SUBFOLDERS;
    if (!saved.templateTaskFolderName) out.templateTaskFolderName = names.tasks;
    if (!saved.templateListFolderName) out.templateListFolderName = names.lists;
  }
  // Goal property names and state words: the Chinese ones with the Chinese goal field, otherwise the English ones
  const savedGoal: Partial<GoalNames> = saved.goalNames && typeof saved.goalNames === "object" ? saved.goalNames : {};
  const goalComplete =
    GOAL_PROPERTY_KEYS.every((k) => savedGoal[k] && isValidPropertyName(savedGoal[k])) && GOAL_STATE_KEYS.every((k) => savedGoal[k] && isValidStateWord(savedGoal[k]));
  if (!goalComplete) {
    const goalField = (out.fieldNames ?? savedNames).goal;
    const base = goalField === LEGACY_FIELD_NAMES.goal ? CHINESE_GOAL_NAMES : ENGLISH_GOAL_NAMES;
    const merged = { ...base };
    for (const k of GOAL_PROPERTY_KEYS) if (savedGoal[k] && isValidPropertyName(savedGoal[k])) merged[k] = savedGoal[k];
    for (const k of GOAL_STATE_KEYS) if (savedGoal[k] && isValidStateWord(savedGoal[k])) merged[k] = savedGoal[k];
    out.goalNames = merged;
  }
  // Quick-add parsing languages: keep if saved (including an empty list with all disabled), only filtering out unsupported values
  if (Array.isArray(saved.quickAddLanguages)) {
    const valid = QUICK_ADD_LANGS.filter((l) => saved.quickAddLanguages!.includes(l));
    if (valid.length !== saved.quickAddLanguages.length) out.quickAddLanguages = valid;
  } else {
    out.quickAddLanguages = [...DEFAULT_SETTINGS.quickAddLanguages];
  }
  // The focus log: next to the Chinese folders where those are used, otherwise the interface language's path
  if (typeof saved.focusLogFile !== "string" || !saved.focusLogFile.trim()) {
    const folder = out.folder ?? saved.folder;
    out.focusLogFile = folder === LEGACY_DEFAULT_FOLDERS.folder ? CHINESE_FOCUS_LOG_FILE : DEFAULT_SETTINGS.focusLogFile;
  }
  // "Inbox" in the interface language; a later switch of the language does not choose another list
  if (typeof saved.incomingTaskList !== "string" || !saved.incomingTaskList.trim()) out.incomingTaskList = DEFAULT_SETTINGS.incomingTaskList;
  return out;
}
