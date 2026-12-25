// The core's own sections and sidebar groups, registered through the same extension points as those of a sub-plugin.
// Orders go in steps of 100, so that there is room between them
import type { SectionExtension, SectionTraits, SubPlugin } from "#obsidian-plugin/extensions/types";
import ActivityBoard from "#obsidian-plugin/features/history/boards/ActivityBoard.svelte";
import DeletedBoard from "#obsidian-plugin/features/history/boards/DeletedBoard.svelte";
import { tr } from "@quiet-tasks/i18n";
import DayBoard from "./boards/DayBoard.svelte";
import LayoutBoard from "./boards/LayoutBoard.svelte";
import MemoBoard from "./boards/MemoBoard.svelte";
import MonthBoard from "./boards/MonthBoard.svelte";
import QuadrantBoard from "./boards/QuadrantBoard.svelte";
import RepeatBoard from "./boards/RepeatBoard.svelte";
import ScheduleBoard from "./boards/ScheduleBoard.svelte";
import StatsBoard from "./boards/StatsBoard.svelte";
import UndatedBoard from "./boards/UndatedBoard.svelte";
import WaitingBoard from "./boards/WaitingBoard.svelte";
import WeekBoard from "./boards/WeekBoard.svelte";
import type { QxViewContext } from "./context.svelte";
import GoalBoard from "./goals/GoalBoard.svelte";
import RailContexts from "./rail/RailContexts.svelte";
import RailFavorites from "./rail/RailFavorites.svelte";
import RailListsGroup from "./rail/RailListsGroup.svelte";
import RailTagsGroup from "./rail/RailTagsGroup.svelte";
import { sectionCount } from "./rail/rail";

/** A board of task rows with everything that boards have */
const TASK_BOARD: SectionTraits = { tasks: true, batch: true, hideCompleted: true, arrange: true, paste: true, main: true, detail: true, closesDetail: false };
/** A section with something else than task rows */
const OTHER: SectionTraits = { tasks: false, batch: false, hideCompleted: false, arrange: false, paste: false, main: true, detail: true, closesDetail: false };

const COLUMN = "qx-single-col-board";
const HISTORY = "qx-single-col-board qx-history-board";

function clearHistorySearch(ctx: QxViewContext): boolean {
  if (!ctx.historyQuery) return false;
  ctx.historyQuery = "";
  ctx.render();
  return true;
}

// @tg: implements:: [[openspec:main-view#Sections]]
const CORE_SECTIONS: readonly SectionExtension[] = [
  { id: "all", order: 100, group: "tasks", label: () => tr("common.all"), icon: "inbox", traits: TASK_BOARD, board: LayoutBoard, boardClass: COLUMN },
  { id: "matrix", order: 200, group: "tasks", label: () => tr("common.matrix"), icon: "layout-grid", traits: TASK_BOARD, board: QuadrantBoard },
  {
    id: "schedule",
    order: 300,
    group: "tasks",
    label: () => tr("common.schedule"),
    icon: "clock",
    traits: { ...TASK_BOARD, batch: false, arrange: false },
    board: ScheduleBoard,
    boardClass: COLUMN,
  },
  { id: "unscheduled", order: 400, group: "tasks", label: () => tr("common.unscheduled"), icon: "archive", traits: TASK_BOARD, board: UndatedBoard, boardClass: COLUMN },
  {
    id: "recurring",
    order: 500,
    group: "tasks",
    label: () => tr("common.recurring"),
    icon: "repeat",
    traits: { ...TASK_BOARD, arrange: false, paste: false },
    board: RepeatBoard,
  },
  { id: "waiting", order: 600, group: "tasks", label: () => tr("view.waitingFor"), icon: "hourglass", traits: { ...TASK_BOARD, arrange: false }, board: WaitingBoard, boardClass: COLUMN },
  // @tg: implements:: [[openspec:recently-deleted#Recently deleted section]]
  {
    // A view of "Activity", so it has no entry of its own
    id: "deleted",
    group: null,
    label: () => tr("common.recentlyDeleted"),
    icon: "trash-2",
    traits: { ...OTHER, main: false, detail: false },
    board: DeletedBoard,
    boardClass: HISTORY,
    onEscape: clearHistorySearch,
  },
  {
    id: "memos",
    order: 100,
    group: "notes",
    label: () => tr("common.memos"),
    icon: "sticky-note",
    traits: { ...OTHER, detail: false, closesDetail: true },
    board: MemoBoard,
    onEscape: (ctx) => {
      if (!ctx.memoQuery) return false;
      ctx.memoQuery = "";
      ctx.render();
      return true;
    },
  },
  { id: "day", order: 100, group: "planning", label: () => tr("common.myDay"), icon: "sun", traits: TASK_BOARD, board: DayBoard, boardClass: COLUMN },
  { id: "week", order: 200, group: "planning", label: () => tr("common.myWeek"), icon: "calendar-days", traits: TASK_BOARD, board: WeekBoard, boardClass: COLUMN },
  {
    id: "month",
    order: 300,
    group: "planning",
    label: () => tr("common.myMonth"),
    icon: "calendar",
    traits: { ...TASK_BOARD, batch: false, hideCompleted: false, arrange: false },
    board: MonthBoard,
    boardClass: "qx-month-board",
  },
  {
    id: "stats",
    order: 100,
    group: "insights",
    label: () => tr("common.statistics"),
    icon: "bar-chart-3",
    // A task opens from the completed log, but the drawer of another section is closed
    traits: { ...OTHER, closesDetail: true },
    board: StatsBoard,
    boardClass: "qx-stats-board",
  },
  {
    id: "goals",
    order: 200,
    group: "insights",
    label: () => tr("goals.goals"),
    icon: "target",
    traits: OTHER,
    board: GoalBoard,
    boardClass: "qx-single-col-board qx-goals-board",
    onEscape: (ctx) => {
      // Only its own search: the task boards' search and filters are not shown here
      ctx.goalQuery = "";
      ctx.render();
      return true;
    },
  },
  // @tg: implements:: [[openspec:activity-log#Activity section]]
  {
    id: "activity",
    group: "foot",
    label: () => tr("common.activity"),
    icon: "history",
    traits: { ...OTHER, main: false },
    board: ActivityBoard,
    boardClass: HISTORY,
    onEscape: clearHistorySearch,
  },
  // Opened from "My lists", so it has no entry among the sections
  { id: "single-list", group: null, label: () => tr("view.listTitle"), icon: "list", traits: { ...TASK_BOARD, main: false }, board: LayoutBoard, boardClass: COLUMN },
];

/** What the core itself adds to the extension points; it cannot be switched off */
export const CORE: SubPlugin = {
  id: "core",
  name: () => tr("common.pluginName"),
  setup({ register }) {
    for (const s of CORE_SECTIONS) register("section", { ...s, count: (ctx) => sectionCount(ctx, s.id) });
    // My contexts: choosing one narrows every board to the tasks with its tags
    register("sidebar-group", { id: "contexts", order: 100, content: RailContexts });
    // My favorites: pinned lists (first) and pinned tags (after)
    register("sidebar-group", { id: "favorites", order: 200, content: RailFavorites });
    register("sidebar-group", { id: "lists", order: 300, content: RailListsGroup });
    register("sidebar-group", { id: "tags", order: 400, content: RailTagsGroup });
  },
};
