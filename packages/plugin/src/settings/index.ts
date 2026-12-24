// Plugin settings: settings shape and defaults, inline field names, first-launch initialization
import { tr, type LanguageChoice } from "#obsidian-plugin/i18n";
import { DEFAULT_QUICK_ADD_LANGS, QUICK_ADD_LANGS, type QuickAddLang } from "#obsidian-plugin/parser/quickAddLangs";
import type { GroupingRule } from "#obsidian-plugin/features/grouping/grouping";
import type { ContextChoice, ContextSort, TaskContext } from "#obsidian-plugin/features/contexts/contexts";
import { DEFAULT_HINT_SETTINGS, type HintSettings } from "#obsidian-plugin/features/hints/state";
import type { RailSort } from "#obsidian-plugin/sidebar/sort";
import type { CalendarFeed } from "#obsidian-plugin/calendar/feeds";
import { DEFAULT_BREAK_MINUTES, DEFAULT_TASK_MINUTES, DEFAULT_WORKING_HOURS } from "#obsidian-plugin/features/planning/planning";
import type { Retention } from "#obsidian-plugin/features/history/file";
import { DEFAULT_DETAIL_DATE_CHIPS, DEFAULT_NEW_TASK_DATE_CHIPS, type DateChip } from "#obsidian-plugin/dateChips";
import type { DurationTag, ManualOrderChoice, WhatNowSkips } from "#obsidian-plugin/features/whatnow/whatNow";
import { WEEKDAYS, type Weekday } from "@quiet-tasks/expression-parser";

export type SortMode = "smart" | "time" | "manual";

/** Where a setting applies: on every device, only on desktop devices, only on mobile devices (Obsidian's mobile app), or nowhere */
export type PlatformChoice = "on" | "desktop" | "mobile" | "off";

/** Batch mode: whether each view keeps a selection of its own or all views share one */
export type BatchSelectionScope = "view" | "global";

export const PLATFORM_CHOICES: readonly PlatformChoice[] = ["on", "desktop", "mobile", "off"];

/**
 * A saved value as a `PlatformChoice`: a legacy boolean of a setting that used to be a toggle becomes "on" (`true`) or
 * "off" (`false`), a valid choice stays as it is, and anything else becomes `fallback`
 */
// @tg: implements:: [[openspec:settings#Customizations]]
export function toPlatformChoice(value: unknown, fallback: PlatformChoice): PlatformChoice {
  if (value === true) return "on";
  if (value === false) return "off";
  return PLATFORM_CHOICES.includes(value as PlatformChoice) ? (value as PlatformChoice) : fallback;
}

/** Whether a `PlatformChoice` setting applies on this device (`mobile`: Obsidian runs as its mobile app) */
export function platformChoiceApplies(choice: PlatformChoice, mobile: boolean): boolean {
  return choice === "on" || choice === (mobile ? "mobile" : "desktop");
}
export type BoardLayout = "list" | "kanban";
/** Layout of "My day" and "My week": the stack of day cards, or the timeline of day columns and hours */
export type PlanLayout = "list" | "board";

/** Emoji used when writing a task's date: 📅 (default) or ⏳ in the style of the Tasks plugin's "scheduled date" */
export type DayEmoji = "📅" | "⏳";

/** Indentation of each subtask level in written list files: what Obsidian's editor uses (one tab or four spaces), two spaces, four spaces or one tab */
export type SubtaskIndent = "obsidian" | "2-spaces" | "4-spaces" | "tab";

/** Names of the Markdown inline fields and the form of "yes", e.g. `[重要::是]` / `[important::yes]` */
export interface FieldNames {
  important: string;
  urgent: string;
  shelved: string;
  /** Marks a time proposed by "Fit my day" (`[proposed::yes]`) */
  proposed: string;
  postponed: string;
  order: string;
  /** The inline field that links a task to a goal, `[goal::[[Ship v2]]]` */
  goal: string;
  /** The tasks a task is blocked by (`[blockedBy::[[List#^id]]]`) */
  blockedBy: string;
  /** The people a task waits for (`[waiting::[[Alice]], Bob]`) */
  waiting: string;
  /** The day since when a task waits (`[since::2026-12-10]`) */
  since: string;
  /** Planned length of a task (`[estimate::2h]`) */
  estimate: string;
  /** Time spent on a task (`[spent::1h30m]`) */
  spent: string;
  /** Links to notes and web pages (`[link::[[Note]], https://…]`) */
  link: string;
  /** The note a task was captured from (`[source::[[Meeting notes#Agenda]]]`) */
  source: string;
  yes: string;
}

/** Chinese field names hard-coded by older versions */
export const LEGACY_FIELD_NAMES: FieldNames = {
  important: "重要",
  urgent: "紧急",
  shelved: "搁置",
  proposed: "建议",
  postponed: "顺延",
  order: "排序",
  goal: "目标",
  blockedBy: "受阻于",
  waiting: "等待",
  since: "始于",
  estimate: "预计",
  spent: "耗时",
  link: "链接",
  source: "来源",
  yes: "是",
};
/** Built-in English field names */
// @tg: implements:: [[openspec:task-dependencies#Blocked-by field name]] {reviewed: "fp:24fb4178406b"}
// @tg: implements:: [[openspec:waiting-for#Waiting field names]] {reviewed: "fp:24fb4178406b"}
export const ENGLISH_FIELD_NAMES: FieldNames = {
  important: "important",
  urgent: "urgent",
  shelved: "shelved",
  proposed: "proposed",
  postponed: "postponed",
  order: "order",
  goal: "goal",
  blockedBy: "blockedBy",
  waiting: "waiting",
  since: "since",
  estimate: "estimate",
  spent: "spent",
  link: "link",
  source: "source",
  yes: "yes",
};
/** Fields that name task attributes (excluding the "yes" form); names must not duplicate each other */
export const NAMED_FIELDS = ["important", "urgent", "shelved", "proposed", "postponed", "order", "goal", "blockedBy", "waiting", "since", "estimate", "spent", "link", "source"] as const;
/** Built-in Chinese and English field names: always recognized when parsing regardless of the current setting, so existing markers aren't lost after renaming or switching language */
export const BUILTIN_FIELD_NAMES: FieldNames[] = [LEGACY_FIELD_NAMES, ENGLISH_FIELD_NAMES];

/**
 * The names recognized for a field with the field names `names`: its configured name and its built-in names, except
 * built-in names that are configured for another field
 */
// @tg: implements:: [[decisions#Configured field names shadow built-in names]]
export function recognizedNames(names: FieldNames, key: (typeof NAMED_FIELDS)[number]): string[] {
  const taken = new Set(NAMED_FIELDS.filter((k) => k !== key).map((k) => names[k].toLowerCase()));
  const builtins = BUILTIN_FIELD_NAMES.map((f) => f[key]).filter((n) => !taken.has(n.toLowerCase()));
  return [...new Set([names[key], ...builtins].filter(Boolean))];
}

/** Field names must not be empty and must not contain characters that would break the `[name::value]` syntax */
// @tg: implements:: [[openspec:settings#Validating field names]]
export function isValidFieldName(name: string): boolean {
  return !!name.trim() && !/[[\]\n\r]|::/.test(name);
}

/** Settings that name the frontmatter properties of a list's icon, color, goals and defaults for new tasks */
export const LIST_PROPERTY_KEYS = ["listIconField", "listColorField", "listGoalField", "listDefaultDateField", "listDefaultTagsField"] as const;
export type ListPropertyKey = (typeof LIST_PROPERTY_KEYS)[number];

/** List property names must not break a top-level `name: value` frontmatter line */
// @tg: implements:: [[openspec:settings#List property names]]
export function isValidPropertyName(name: string): boolean {
  return !!name.trim() && !/[:\n\r]/.test(name) && !/^\s*[#-]/.test(name);
}

/**
 * Names in a goal note: the frontmatter properties of its period, start and end dates, state, target and unit, and the
 * three words of the state property
 */
export interface GoalNames {
  period: string;
  start: string;
  end: string;
  state: string;
  target: string;
  unit: string;
  active: string;
  reached: string;
  dropped: string;
}

/** The goal properties (without the state words); their names must differ from each other */
export const GOAL_PROPERTY_KEYS = ["period", "start", "end", "state", "target", "unit"] as const;
export type GoalPropertyKey = (typeof GOAL_PROPERTY_KEYS)[number];
/** The words of the state property; they must differ from each other */
export const GOAL_STATE_KEYS = ["active", "reached", "dropped"] as const;
export type GoalStateKey = (typeof GOAL_STATE_KEYS)[number];

/** Built-in English names in a goal note */
export const ENGLISH_GOAL_NAMES: GoalNames = {
  period: "period",
  start: "start",
  end: "end",
  state: "state",
  target: "target",
  unit: "unit",
  active: "active",
  reached: "reached",
  dropped: "dropped",
};
/** Built-in Chinese names in a goal note */
export const CHINESE_GOAL_NAMES: GoalNames = {
  period: "周期",
  start: "开始",
  end: "结束",
  state: "状态",
  target: "目标值",
  unit: "单位",
  active: "进行中",
  reached: "已达成",
  dropped: "已放弃",
};
/** Built-in names in a goal note, always read whatever the settings say */
export const BUILTIN_GOAL_NAMES: GoalNames[] = [ENGLISH_GOAL_NAMES, CHINESE_GOAL_NAMES];

/** A saved "Mark goals as neglected after" value: a whole number of days from 0 to 365, else the default */
// @tg: implements:: [[openspec:settings#Neglected goals setting]]
export function validNeglectDays(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 365 ? value : 14;
}

/** A saved "Warn before a deadline" value: a whole number of days from 0 to 30, else the default */
// @tg: implements:: [[openspec:settings#Deadline warning setting]]
export function validDeadlineWarnDays(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 30 ? value : 2;
}

/** A goal state word must not be empty or span lines */
// @tg: implements:: [[openspec:settings#Goal field and property name settings]]
export function isValidStateWord(word: string): boolean {
  return !!word.trim() && !/[\n\r]/.test(word);
}

export interface QxSettings {
  /** The interface language: Obsidian's language or a chosen one */
  language: LanguageChoice;
  folder: string;
  memoFolder: string;
  /** Every Markdown file in this folder is a goal */
  goalFolder: string;
  /** Templates live in two subfolders of this folder (see `templateTaskFolderName`, `templateListFolderName`) */
  templateFolder: string;
  /** The subfolder of the template folder with the task templates, saved on first launch */
  templateTaskFolderName: string;
  /** The subfolder of the template folder with the list templates, saved on first launch */
  templateListFolderName: string;
  /** Names of the properties and state words in goal notes */
  goalNames: GoalNames;
  /** Mark an active goal as neglected after this many days without a completed work item (0: never) */
  goalNeglectDays: number;
  defaultSection: string;
  /** The first day of the week in template expressions; boards and statistics count from Monday */
  weekStartsOn: Weekday;
  hideDone: boolean;
  hideDoneByView: { tasks: boolean; plan: boolean; month: boolean };
  sortMode: SortMode;
  autoPostpone: boolean;
  /** On touch devices, swiping a task row completes it (right) or reveals its menu button (left) */
  swipeActions: boolean;
  /** Highlight a task's deadline this many days before it (0: never) */
  deadlineWarnDays: number;
  /** "Unscheduled" also lists the tasks with only a deadline (header toggle "Show deadline-only tasks") */
  showDeadlineOnly: boolean;
  /** "Fit my day": working periods, e.g. `09:00-12:30, 14:00-18:00` (see `parseWorkingHours`) */
  workingHours: string;
  /** "Fit my day": length in minutes of every task without a length */
  defaultTaskMinutes: number;
  /** "Fit my day": minutes left free after every block before the next proposed block */
  breakMinutes: number;
  listOrder: string[];
  listColors: Record<string, string>;
  listIcons: Record<string, string>;
  boardLayout: BoardLayout;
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
  /** Frontmatter property that holds a list's icon */
  listIconField: string;
  /** Frontmatter property that holds a list's color */
  listColorField: string;
  /** Frontmatter property that holds the goals a list is linked to */
  listGoalField: string;
  /** Frontmatter property that holds a list's default date for new tasks (`today`, `tomorrow`, `in N days`, a weekday, `YYYY-MM-DD`) */
  listDefaultDateField: string;
  /** Frontmatter property that holds a list's default tags for new tasks */
  listDefaultTagsField: string;
  /** Read list colors and icons from the list files' frontmatter, and write the ones chosen in "List details" there (off: settings only) */
  storeListAppearanceInFrontmatter: boolean;
  /** Keep the list figures (`tasks-open`, …) in each list file's frontmatter, set whenever the plugin saves the list */
  listFiguresInFrontmatter: boolean;
  emojiShorthands: boolean;
  setCreatedDate: boolean;
  insertSpaceAfterDateEmoji: boolean;
  quickAddLanguages: QuickAddLang[];
  /** On which devices an open suggestion popup keeps its side of the input and its horizontal position while it fits (elsewhere: Obsidian's own placement) */
  stableSuggestPopups: PlatformChoice;
  dayEmoji: DayEmoji;
  /** Indentation written before each subtask level (read: any indentation) */
  subtaskIndent: SubtaskIndent;
  collapsedRailGroups: Record<RailGroupKey, boolean>;
  pinnedLists: string[];
  pinnedTags: string[];
  /** Batch mode: on which devices a plain click selects only the clicked task (as in file managers) instead of toggling it */
  batchClickSelectsOnly: PlatformChoice;
  /** Batch mode: each view keeps a selection of its own ("view"), or all views share one ("global") */
  batchSelectionScope: BatchSelectionScope;
  /** On which devices the checking animation (pop, slide out, close the gap) plays before a task checked from its circle is completed */
  checkingAnimation: PlatformChoice;
  /** On which devices a checked batch checkbox is filled with its task's list color (elsewhere: the theme's accent color) */
  batchCheckboxListColor: PlatformChoice;
  /** Ask before a dragged batch selection turns subtasks (whose task is not selected) into top-level tasks */
  confirmSubtasksToTopLevel: boolean;
  /** On which devices a top-level task dropped on the right half of another top-level task's line becomes its last subtask (elsewhere: the whole line reorders or moves it) */
  dropRightHalfNests: PlatformChoice;
  /** The date chips of the "New task" dialog */
  newTaskDateChips: DateChip[];
  /** The date chips of the task details */
  detailDateChips: DateChip[];
  /** Show group headers in the task groups of the list boards and the day cards of the planning boards (header toggle "Groups") */
  groupTasks: boolean;
  /** Show the tags of open tasks in task rows (header button "Hide tags" / "Show tags") */
  showRowTags: boolean;
  /** Show the list name in the task rows of the planning boards (header button "Hide lists" / "Show lists") */
  showRowLists: boolean;
  /** Headers and the tasks they group, in priority order: a task belongs to the first enabled rule it matches */
  groupingRules: GroupingRule[];
  /** Contexts of the sidebar group "My contexts", in their manual order (as created or dragged) */
  contexts: TaskContext[];
  /** How "My contexts" and the context pills of "All" are ordered: manually, by name or by open task count */
  contextSort: ContextSort;
  /** How "My lists" is ordered: manually (as dragged), by name or by open task count */
  listSort: RailSort;
  /** How "Tags" is ordered: by name or by open task count */
  tagSort: RailSort;
  /** What is chosen in "My contexts" (a context by name, or "Unassigned"), which narrows every board to its tasks; null for none */
  activeContext: ContextChoice | null;
  /** Show today's progress in Obsidian's status bar (desktop) */
  statusBarProgress: boolean;
  /** What a click on the status bar item opens: the Today panel or "My day" */
  statusBarClick: StatusBarClick;
  /** Number of day cards the Today panel shows, apart from the day span of "My day" */
  todayPanelDaySpan: 1 | 3 | 7;
  /** Usage hints: "Show usage hints" and what is saved about each hint (see src/features/hints/state.ts) */
  hints: HintSettings;
  /** "Add tasks from links without asking": an `obsidian://quiet-tasks?add=…` link adds its task without the dialog */
  addFromLinksWithoutAsking: boolean;
  /** "Replace selection with link": "Add to Quiet Tasks" replaces the captured text with a link to the new task */
  replaceSelectionWithLink: boolean;
  /** The answers given to the dialogs shown only once (see "Dialogs" in the settings); a missing key: not answered */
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
  /** Vault path of the focus log, chosen on first launch */
  focusLogFile: string;
  /** "What now?": whether the day's manual order comes before every rule or only breaks ties */
  whatNowManualOrder: ManualOrderChoice;
  /** "What now?": tags that stand for a length, for tasks without an estimate (rows as entered, invalid ones too) */
  durationTags: DurationTag[];
  /** "What now?": the tasks skipped with "Not now" and "Later today" on the day they were skipped; not in the settings tab */
  whatNowSkips: WhatNowSkips;
  /** Show the line "Day complete · N done" in today's card of "My day" while today is complete */
  showDayComplete: boolean;
  /** Weekdays (0 = Sunday … 6 = Saturday, as `Date#getDay`) that neither end the streak nor are needed for it */
  restDays: number[];
  /** One further day without a completion per week (Monday to Sunday) does not end the streak */
  allowMissedDay: boolean;
  /** Tag (without `#`) that makes a dated top-level task a day-off task; `""` for none */
  dayOffTag: string;
  /** Show the evening line "N-day streak · complete a task today to keep it" in today's card while a streak is at risk */
  streakReminder: boolean;
  /** Number of top-level tasks to complete each day (1 to 10); 0 for no daily goal */
  dailyGoal: number;
  /** How long deleted tasks are kept for "Recently deleted" */
  keepDeletedTasks: Retention;
  /** Path of the deleted tasks file; empty: `deleted-tasks.md` in the plugin's folder */
  deletedTasksFile: string;
  /** How long the entries of the activity log are kept */
  keepActivityLog: Retention;
  /** Path of the activity log; empty: `activity-log.md` in the plugin's folder */
  activityLogFile: string;
  /** Calendar feeds whose events the planning boards show (section "Calendars") */
  calendarFeeds: CalendarFeed[];
  /** Keep feed addresses in Obsidian's secret storage instead of this settings file */
  storeFeedUrlsAsSecrets: boolean;
  /** Show calendar events on the planning boards (header button "Hide events" / "Show events") */
  showEvents: boolean;
}

/** The dialogs shown only once, and the answers each takes */
export interface DialogAnswers {
  /** "Add tasks from links without asking?", shown by the first link that adds a task */
  addingFromLinks?: "ask" | "add";
}
export const ONE_TIME_DIALOGS = ["addingFromLinks"] as const satisfies readonly (keyof DialogAnswers)[];

/** Saved dialog answers: only known dialogs with a known answer */
// @tg: implements:: [[openspec:settings#Dialogs page]]
export function toDialogAnswers(value: unknown): DialogAnswers {
  const out: DialogAnswers = {};
  if (!value || typeof value !== "object") return out;
  const v = (value as Record<string, unknown>).addingFromLinks;
  if (v === "ask" || v === "add") out.addingFromLinks = v;
  return out;
}

export type StatusBarClick = "panel" | "day";
export const STATUS_BAR_CLICKS: readonly StatusBarClick[] = ["panel", "day"];

/** How a focus session runs: down from the focus length, or up until it is stopped */
export type FocusMode = "countdown" | "stopwatch";

/** The settings of the "Focus" group, with their ranges (minutes or sessions) */
export const FOCUS_RANGES = {
  focusLength: [1, 180],
  shortBreak: [1, 60],
  longBreak: [1, 120],
  longBreakAfter: [2, 12],
} as const;
export type FocusNumberKey = keyof typeof FOCUS_RANGES;

export type RailGroupKey = "contexts" | "favorites" | "lists" | "tags";

/** The duration tags of a new installation (see `src/features/whatnow/whatNow.ts`) */
export const DEFAULT_DURATION_TAGS: readonly DurationTag[] = [
  { tag: "5min", minutes: 5 },
  { tag: "15min", minutes: 15 },
  { tag: "30min", minutes: 30 },
  { tag: "1h", minutes: 60 },
];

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
    return tr("defaults.taskFolder");
  },
  get memoFolder() {
    return tr("defaults.memoFolder");
  },
  get goalFolder() {
    return tr("defaults.goalFolder");
  },
  get templateFolder() {
    return tr("defaults.templateFolder");
  },
  get templateTaskFolderName() {
    return tr("defaults.templateTaskFolderName");
  },
  get templateListFolderName() {
    return tr("defaults.templateListFolderName");
  },
  get goalNames() {
    return {
      period: tr("defaults.goal.period"),
      start: tr("defaults.goal.start"),
      end: tr("defaults.goal.end"),
      state: tr("defaults.goal.state"),
      target: tr("defaults.goal.target"),
      unit: tr("defaults.goal.unit"),
      active: tr("defaults.goal.active"),
      reached: tr("defaults.goal.reached"),
      dropped: tr("defaults.goal.dropped"),
    };
  },
  goalNeglectDays: 14,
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
      yes: tr("defaults.fields.yes"),
    };
  },
  listIconField: "icon",
  listColorField: "color",
  listGoalField: "goal",
  listDefaultDateField: "default-date",
  listDefaultTagsField: "default-tags",
  storeListAppearanceInFrontmatter: false,
  listFiguresInFrontmatter: false,
  emojiShorthands: false,
  setCreatedDate: false,
  insertSpaceAfterDateEmoji: true,
  quickAddLanguages: [...DEFAULT_QUICK_ADD_LANGS],
  stableSuggestPopups: "on",
  dayEmoji: "📅",
  subtaskIndent: "obsidian",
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
  dayLayout: "list",
  weekLayout: "list",
  listTreeView: false,
  tagTreeView: false,
  daySpan: 3,
  railWidth: 196,
  sidebarHidden: false,
  collapsedRailGroups: { contexts: false, favorites: false, lists: false, tags: false },
  batchClickSelectsOnly: "desktop",
  batchSelectionScope: "view",
  checkingAnimation: "on",
  batchCheckboxListColor: "on",
  confirmSubtasksToTopLevel: true,
  dropRightHalfNests: "on",
  get newTaskDateChips() {
    return [...DEFAULT_NEW_TASK_DATE_CHIPS];
  },
  get detailDateChips() {
    return [...DEFAULT_DETAIL_DATE_CHIPS];
  },
  pinnedLists: [],
  pinnedTags: [],
  groupTasks: false,
  showRowTags: true,
  showRowLists: true,
  groupingRules: [],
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
  addFromLinksWithoutAsking: false,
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
    return tr("defaults.focusLogFile");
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
  storeFeedUrlsAsSecrets: false,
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

type InitialSettings = Pick<
  QxSettings,
  "folder" | "memoFolder" | "goalFolder" | "templateFolder" | "templateTaskFolderName" | "templateListFolderName" | "fieldNames" | "goalNames" | "quickAddLanguages" | "focusLogFile"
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
        if (alt) merged[k] = alt;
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
  return out;
}
