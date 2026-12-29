// The settings the task store reads and changes. The plugin's settings extend them; the store saves nothing itself.
import { tr } from "@quiet-tasks/i18n";
import type { Retention } from "./history/file";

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

/** The sidebar's groups that can be collapsed */
export type RailGroupKey = "contexts" | "favorites" | "lists" | "tags";

/** What the store knows about a context: its default list follows when that list is renamed or deleted */
export interface ContextDefaultList {
  name: string;
  defaultList?: string;
}

/** How the List and Board layouts group tasks: one group per status type, or one per list */
export type Grouping = "status" | "list";

/** A list's own layout and the grouping of its List and Board layouts, kept here while they are not in its frontmatter */
export interface ListLayoutChoice {
  layout?: "list" | "board" | "matrix";
  listGrouping?: Grouping;
  boardGrouping?: Grouping;
}

export interface TaskStoreSettings {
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
  listOrder: string[];
  listColors: Record<string, string>;
  listIcons: Record<string, string>;
  /** The layout and groupings of each list (by name) while "Store list appearance in frontmatter" is off */
  listLayouts: Record<string, ListLayoutChoice>;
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
  /** Frontmatter property that holds a list's layout (`list`, `board` or `matrix`) */
  listLayoutField: string;
  /** Frontmatter property that holds the grouping of a list's List layout (`status` or `list`) */
  listListGroupingField: string;
  /** Frontmatter property that holds the grouping of a list's Board layout (`status` or `list`) */
  listBoardGroupingField: string;
  /** Read list colors and icons from the list files' frontmatter, and write the ones chosen in "List details" there (off: settings only) */
  storeListAppearanceInFrontmatter: boolean;
  /** Keep the list figures (`tasks-open`, …) in each list file's frontmatter, set whenever the plugin saves the list */
  listFiguresInFrontmatter: boolean;
  setCreatedDate: boolean;
  /**
   * The list for new tasks from outside Obsidian's own views (external apps, `obsidian://` links, the plugin API) that
   * name no list; the file may not exist yet. Follows when the list is renamed
   */
  incomingTaskList: string;
  collapsedRailGroups: Record<RailGroupKey, boolean>;
  pinnedLists: string[];
  pinnedTags: string[];
  /** Vault path of the focus log, chosen on first launch */
  focusLogFile: string;
  /** Tag (without `#`) that makes a dated top-level task a day-off task; `""` for none */
  dayOffTag: string;
  /** How long deleted tasks are kept for "Recently deleted" */
  keepDeletedTasks: Retention;
  /** Path of the deleted tasks file; empty: `deleted-tasks.md` in the plugin's folder */
  deletedTasksFile: string;
  /** How long the entries of the activity log are kept */
  keepActivityLog: Retention;
  /** Path of the activity log; empty: `activity-log.md` in the plugin's folder */
  activityLogFile: string;
  /** The contexts of the sidebar group "My contexts" */
  contexts: ContextDefaultList[];
}

/**
 * The defaults the store falls back to while a name or path is empty. The localized ones are getters, so they follow
 * the interface language, which is set after this module loads
 */
export const DEFAULT_STORE_SETTINGS = {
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
  get incomingTaskList() {
    return tr("common.inbox");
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
  listIconField: "icon",
  listColorField: "color",
  listGoalField: "goal",
  listDefaultDateField: "default-date",
  listDefaultTagsField: "default-tags",
  listLayoutField: "layout",
  listListGroupingField: "list-group-by",
  listBoardGroupingField: "board-group-by",
  collapsedRailGroups: { contexts: false, favorites: false, lists: false, tags: false },
  get focusLogFile() {
    return tr("defaults.focusLogFile");
  },
} satisfies Partial<TaskStoreSettings>;
