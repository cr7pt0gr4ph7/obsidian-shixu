// Header actions, shared by the header buttons and the mobile "···" menu
import { hasEventsButton, toggleEvents } from "#obsidian-plugin/view/calendar/events";
import { Menu, Notice } from "obsidian";
import { fmtDate, today } from "@quiet-tasks/utilities/dates";
import { fmtMonth } from "@quiet-tasks/task-views/dateLabels";
import { tr } from "@quiet-tasks/i18n";
import type { TaskStore } from "#obsidian-plugin/store";
import { buildDailyMarkdownReport, buildMonthlyMarkdownReport, buildWeeklyMarkdownReport, buildYearReviewMarkdown } from "@quiet-tasks/task-views/stats";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { setBatchMode } from "#obsidian-plugin/view/task/batchSelect";
import { TASK_GROUPS_PAGE, type BoardLayout, type Grouping, type PlanLayout } from "#obsidian-plugin/settings/index";
import type { SortMode } from "@quiet-tasks/task-views/order";
import { TASK_GROUPINGS, type TaskGrouping } from "@quiet-tasks/task-views/grouping";
import { isPhoneWindow } from "./fit";
import { canPasteHere, pasteFromClipboard } from "#obsidian-plugin/view/task/clipboard";
import { shownMonday } from "#obsidian-plugin/view/boards/days";
import { fitButtonState, openTimetable } from "#obsidian-plugin/view/boards/timetable";
import { HISTORY_VIEWS, isHistorySection } from "#obsidian-plugin/view/sections";
import { clearLog, logHasEntries, purgeDeleted } from "#obsidian-plugin/view/history";
import { addListEntries } from "#obsidian-plugin/view/rail/menus";
import { listPageRowIds } from "#obsidian-plugin/view/boards/listPage";
import { addSelectAllItem } from "#obsidian-plugin/view/widgets";
import { openWhatNow } from "#obsidian-plugin/view/whatnow/screen";
import { hintLabel, TIME_HINTS } from "@quiet-tasks/task-views/whatNow";
import { makeLabel } from "@quiet-tasks/ui-obsidian/menu";

const SORT_MODES: SortMode[] = ["smart", "time", "manual"];

function sortModeLabel(m: SortMode): string {
  return m === "smart" ? tr("common.priorityFirst") : m === "time" ? tr("common.dateFirst") : tr("common.manual");
}

export function sortLabel(ctx: QxViewContext): string {
  return sortModeLabel(ctx.sortMode());
}

// @tg: implements:: [[openspec:main-view#Sort mode]]
export async function setSortMode(ctx: QxViewContext, mode: SortMode) {
  ctx.store.getSettings().sortMode = mode;
  await ctx.saveSettings();
  ctx.render();
}

// @tg: implements:: [[openspec:main-view#Sort mode]]
export async function cycleSortMode(ctx: QxViewContext) {
  const cur = ctx.sortMode();
  await setSortMode(ctx, SORT_MODES[(SORT_MODES.indexOf(cur) + 1) % SORT_MODES.length]);
}

/** The sort modes, ticked at the current one: the menu of the sort button's long press */
// @tg: implements:: [[openspec:main-view#Header mode menus]]
export function addSortItems(menu: Menu, ctx: QxViewContext) {
  const cur = ctx.sortMode();
  for (const m of SORT_MODES) menu.addItem((i) => i.setTitle(sortModeLabel(m)).setIcon("arrow-up-down").setChecked(m === cur).onClick(() => void setSortMode(ctx, m)));
}

// @tg: implements:: [[openspec:main-view#Hide completed tasks]]
export async function setHideDone(ctx: QxViewContext, hide: boolean) {
  const st = ctx.store.getSettings();
  st.hideDoneByView = st.hideDoneByView || { tasks: true, plan: true, month: false };
  st.hideDoneByView[ctx.hideKey()] = hide;
  await ctx.saveSettings();
  ctx.render();
}

export async function setDaySpan(ctx: QxViewContext, sp: 1 | 3 | 7) {
  ctx.store.getSettings().daySpan = sp;
  await ctx.saveSettings();
  ctx.render();
}

/** Sections whose header has the "Hide completed" toggle (not grouped by status, whose "Done" group shows them anyway) */
// @tg: implements:: [[openspec:main-view#Hide completed tasks]]
export function hasHideCompletedToggle(ctx: QxViewContext): boolean {
  return !ctx.statusGrouped() && ctx.section !== "month" && ctx.section !== "memos" && ctx.section !== "goals" && ctx.section !== "stats" && !isHistorySection(ctx.section);
}

/** Sections whose header has the "Batch" button */
export function hasBatchButton(ctx: QxViewContext): boolean {
  // The timeline has no batch mode (see "Planning board layouts")
  if (ctx.planBoard()) return false;
  return ctx.section !== "memos" && ctx.section !== "goals" && ctx.section !== "stats" && !isHistorySection(ctx.section);
}

// @tg: implements:: [[openspec:task-rows#Batch mode]] {reviewed: "fp:56f4b8a814c3"}
export function toggleBatchMode(ctx: QxViewContext) {
  setBatchMode(ctx, !ctx.batchMode);
  ctx.render();
}

/**
 * Switch the shown planning board ("My day" or "My week") between the list and the board layout, saved for that
 * board. The board layout has no batch mode: it shows no checkboxes and no batch bar, and batch mode goes on in the
 * list layout and on the other boards
 */
// @tg: implements:: [[openspec:planning-boards#Planning board layouts]]
export async function togglePlanLayout(ctx: QxViewContext) {
  await setPlanLayout(ctx, ctx.planBoard() ? "list" : "board");
}

/** Give the shown planning board ("My day" or "My week") the list or the board (timeline) layout */
// @tg: implements:: [[openspec:planning-boards#Planning board layouts]]
export async function setPlanLayout(ctx: QxViewContext, next: PlanLayout) {
  if (ctx.section !== "day" && ctx.section !== "week") return;
  if ((next === "board") === ctx.planBoard()) return;
  const st = ctx.store.getSettings();
  if (ctx.section === "day") st.dayLayout = next;
  else st.weekLayout = next;
  // Opening the timeline scrolls to today and the current hour, as opening the board does
  ctx.needScrollToToday = true;
  await ctx.saveSettings();
  ctx.render();
}

/** Sections whose boards are made of task groups, where the "Groups" button has an effect (not the timeline) */
export function hasTaskGroups(ctx: QxViewContext): boolean {
  if (ctx.planBoard()) return false;
  switch (ctx.section) {
    case "all":
    case "single-list":
    case "unscheduled":
    case "recurring":
    case "day":
    case "week":
    case "month":
      return true;
    default:
      return false;
  }
}

const TASK_GROUPING_MODES: Record<TaskGrouping, { icon: string; label: () => string }> = {
  none: { icon: "ungroup", label: () => tr("view.noGrouping") },
  context: { icon: "shapes", label: () => tr("view.groupRowsByContext") },
  list: { icon: "folder", label: () => tr("view.groupRowsByList") },
  rules: { icon: "group", label: () => tr("view.groupRowsByRules") },
};

export function taskGroupingLabel(g: TaskGrouping): string {
  return TASK_GROUPING_MODES[g].label();
}

/** Show headers between the task rows by context, list or grouping rules, or none */
// @tg: implements:: [[openspec:list-boards#Groups button]]
export async function setTaskGrouping(ctx: QxViewContext, g: TaskGrouping) {
  if (ctx.taskGrouping() === g) return;
  ctx.store.getSettings().groupTasks = g;
  await ctx.saveSettings();
  ctx.render();
}

/** The notice of the last click on "Groups": the next click replaces it, so quick clicks don't pile up notices */
let groupingNotice: Notice | null = null;

/** The "Groups" button: the next grouping of the task rows, named in a notice since the button looks the same in every mode */
// @tg: implements:: [[openspec:list-boards#Groups button]]
// @tg: implements:: [[decisions#Notice names the grouping after a click]]
export async function cycleTaskGrouping(ctx: QxViewContext) {
  const next = TASK_GROUPINGS[(TASK_GROUPINGS.indexOf(ctx.taskGrouping()) + 1) % TASK_GROUPINGS.length];
  await setTaskGrouping(ctx, next);
  groupingNotice?.hide();
  groupingNotice = new Notice(tr("view.switchedToGrouping", { mode: taskGroupingLabel(next) }));
}

/** The groupings of the task rows, ticked at the current one, with `separateNone` a separator after "No grouping": in the menu of the "Groups" button and in the phone's `⋯` menu */
// @tg: implements:: [[openspec:main-view#Header mode menus]]
export function addTaskGroupingItems(menu: Menu, ctx: QxViewContext, separateNone = false) {
  const cur = ctx.taskGrouping();
  for (const g of TASK_GROUPINGS) {
    menu.addItem((m) => m.setTitle(taskGroupingLabel(g)).setIcon(TASK_GROUPING_MODES[g].icon).setChecked(g === cur).onClick(() => void setTaskGrouping(ctx, g)));
    if (separateNone && g === "none") menu.addSeparator();
  }
}

/** The menu of the "Groups" button: the groupings, then "Edit rules", which opens the settings page of the grouping rules */
// @tg: implements:: [[openspec:main-view#Header mode menus]]
export function fillGroupsMenu(menu: Menu, ctx: QxViewContext) {
  addTaskGroupingItems(menu, ctx, true);
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.editRules")).setIcon("pencil").onClick(() => ctx.openSettings(TASK_GROUPS_PAGE)));
}

// @tg: implements:: [[openspec:task-rows#Tag and list visibility]]
export async function toggleRowTags(ctx: QxViewContext) {
  ctx.store.getSettings().showRowTags = !ctx.showRowTags();
  await ctx.saveSettings();
  ctx.render();
}

/** "Unscheduled": also list the tasks with only a deadline, saved like the other view preferences */
// @tg: implements:: [[openspec:unscheduled-board#Unscheduled board]]
export async function toggleDeadlineOnly(ctx: QxViewContext) {
  const s = ctx.store.getSettings();
  s.showDeadlineOnly = !s.showDeadlineOnly;
  await ctx.saveSettings();
  ctx.render();
}

// @tg: implements:: [[openspec:task-rows#Tag and list visibility]]
export async function toggleRowLists(ctx: QxViewContext) {
  ctx.store.getSettings().showRowLists = !ctx.showRowLists();
  await ctx.saveSettings();
  ctx.render();
}

/** Shows or hides the dates, deadlines and postponed days of all task rows, saved like the other view preferences */
// @tg: implements:: [[openspec:task-rows#Date visibility]]
export async function toggleRowDates(ctx: QxViewContext) {
  ctx.store.getSettings().showRowDates = !ctx.showRowDates();
  await ctx.saveSettings();
  ctx.render();
}

/** The layouts of "All" and of a list, in the order the layout button cycles through them */
export const BOARD_LAYOUTS: BoardLayout[] = ["list", "kanban", "matrix"];
const LAYOUT_ICONS: Record<BoardLayout, string> = { list: "list", kanban: "columns", matrix: "layout-grid" };

export function layoutIcon(layout: BoardLayout): string {
  return LAYOUT_ICONS[layout];
}

export function layoutLabel(layout: BoardLayout): string {
  return layout === "list" ? tr("view.listLayout") : layout === "kanban" ? tr("view.board") : tr("common.matrix");
}

/** Give "All" or the shown list a layout: List, Board or Matrix */
// @tg: implements:: [[openspec:list-boards#Layout switch]]
// @tg: implements:: [[openspec:list-boards#Storing layout and grouping]]
export async function setBoardLayout(ctx: QxViewContext, layout: BoardLayout) {
  if (ctx.boardLayout() === layout) return;
  const list = ctx.shownList();
  if (list) {
    await ctx.store.setListLayout(list.name, { layout: layout === "kanban" ? "board" : layout });
    ctx.render();
    return;
  }
  ctx.store.getSettings().boardLayout = layout;
  await ctx.saveSettings();
  ctx.render();
}

/** The layout button: "All" or the shown list goes to the next layout (List, Board, Matrix); "My day" and "My week" switch between list and timeline */
// @tg: implements:: [[openspec:list-boards#Layout switch]]
export async function toggleBoardLayout(ctx: QxViewContext) {
  if (ctx.section === "day" || ctx.section === "week") return togglePlanLayout(ctx);
  const cur = ctx.boardLayout();
  await setBoardLayout(ctx, BOARD_LAYOUTS[(BOARD_LAYOUTS.indexOf(cur) + 1) % BOARD_LAYOUTS.length]);
}

/** The layouts, ticked at the current one: the long-press menu of the layout button, and the phone's `⋯` menu */
// @tg: implements:: [[openspec:main-view#Header mode menus]]
export function addLayoutItems(menu: Menu, ctx: QxViewContext) {
  if (ctx.section === "day" || ctx.section === "week") {
    const board = ctx.planBoard();
    for (const l of ["list", "board"] as const) {
      menu.addItem((m) =>
        m
          .setTitle(l === "list" ? tr("view.listLayout") : tr("view.board"))
          .setIcon(l === "list" ? "list" : "columns")
          .setChecked((l === "board") === board)
          .onClick(() => void setPlanLayout(ctx, l))
      );
    }
    return;
  }
  const cur = ctx.boardLayout();
  for (const l of BOARD_LAYOUTS) menu.addItem((m) => m.setTitle(layoutLabel(l)).setIcon(layoutIcon(l)).setChecked(l === cur).onClick(() => void setBoardLayout(ctx, l)));
}

/** The groupings of the List and Board layouts, in the order the grouping button cycles through them */
export const GROUPINGS: Grouping[] = ["status", "list"];
const GROUPING_ICONS: Record<Grouping, string> = { status: "circle-dot", list: "layers" };

export function groupingIcon(g: Grouping): string {
  return GROUPING_ICONS[g];
}

export function groupingLabel(g: Grouping): string {
  return g === "status" ? tr("view.groupByStatus") : tr("view.groupByList");
}

/** Group the current layout (List or Board) of "All" or of the shown list by status or by list; each layout keeps its own */
// @tg: implements:: [[openspec:list-boards#Grouping choice]]
// @tg: implements:: [[openspec:list-boards#Storing layout and grouping]]
export async function setGrouping(ctx: QxViewContext, g: Grouping) {
  const cur = ctx.grouping();
  if (cur === null || cur === g) return;
  const board = ctx.boardLayout() === "kanban";
  const list = ctx.shownList();
  if (list) {
    await ctx.store.setListLayout(list.name, board ? { boardGrouping: g } : { listGrouping: g });
    ctx.render();
    return;
  }
  const st = ctx.store.getSettings();
  if (board) st.allBoardGrouping = g;
  else st.allListGrouping = g;
  await ctx.saveSettings();
  ctx.render();
}

/** The grouping button: the other grouping */
// @tg: implements:: [[openspec:list-boards#Grouping choice]]
export async function cycleGrouping(ctx: QxViewContext) {
  const cur = ctx.grouping();
  if (cur === null) return;
  await setGrouping(ctx, GROUPINGS[(GROUPINGS.indexOf(cur) + 1) % GROUPINGS.length]);
}

/** The groupings, ticked at the current one */
// @tg: implements:: [[openspec:main-view#Header mode menus]]
export function addGroupingItems(menu: Menu, ctx: QxViewContext) {
  const cur = ctx.grouping();
  for (const g of GROUPINGS) menu.addItem((m) => m.setTitle(groupingLabel(g)).setIcon(groupingIcon(g)).setChecked(g === cur).onClick(() => void setGrouping(ctx, g)));
}

/** One state of a button that shows or hides something, as an entry of its menu */
interface ToggleState {
  title: string;
  icon: string;
}

/** The two states of a button that shows or hides something, ticked at the current one; choosing the other one calls `toggle` */
function addToggleItems(menu: Menu, on: boolean, shown: ToggleState, hidden: ToggleState, toggle: () => unknown) {
  for (const state of [shown, hidden]) {
    const current = (state === shown) === on;
    menu.addItem((m) =>
      m
        .setTitle(state.title)
        .setIcon(state.icon)
        .setChecked(current)
        .onClick(() => {
          if (!current) void toggle();
        })
    );
  }
}

/** The menus of the header's buttons that show or hide something, by button */
// @tg: implements:: [[openspec:main-view#Header button menus]]
// @tg: implements:: [[decisions#Menus on the other header buttons]]
export const TOGGLE_MENUS = {
  completed: (menu: Menu, ctx: QxViewContext) =>
    addToggleItems(menu, !ctx.hideDone(), { title: tr("view.showCompleted"), icon: "square-check-big" }, { title: tr("common.hideCompleted"), icon: "square" }, () =>
      setHideDone(ctx, !ctx.hideDone())
    ),
  tags: (menu: Menu, ctx: QxViewContext) =>
    addToggleItems(menu, ctx.showRowTags(), { title: tr("view.showTags"), icon: "tag" }, { title: tr("view.hideTags"), icon: "tag-off-alt" }, () => toggleRowTags(ctx)),
  deadlineOnly: (menu: Menu, ctx: QxViewContext) =>
    addToggleItems(
      menu,
      ctx.store.getSettings().showDeadlineOnly === true,
      { title: tr("view.showDeadlineOnly"), icon: "calendar-clock" },
      { title: tr("view.hideDeadlineOnly"), icon: "calendar-off-alt" },
      () => toggleDeadlineOnly(ctx)
    ),
  lists: (menu: Menu, ctx: QxViewContext) =>
    addToggleItems(menu, ctx.showRowLists(), { title: tr("view.showLists"), icon: "folder" }, { title: tr("view.hideLists"), icon: "folder-open-off-alt" }, () =>
      toggleRowLists(ctx)
    ),
  dates: (menu: Menu, ctx: QxViewContext) =>
    addToggleItems(menu, ctx.showRowDates(), { title: tr("view.showDates"), icon: "calendar" }, { title: tr("view.hideDates"), icon: "calendar-off-alt" }, () =>
      toggleRowDates(ctx)
    ),
  events: (menu: Menu, ctx: QxViewContext) =>
    addToggleItems(
      menu,
      ctx.store.getSettings().showEvents !== false,
      { title: tr("calendar.showEvents"), icon: "calendar" },
      { title: tr("calendar.hideEvents"), icon: "calendar-off-alt" },
      () => toggleEvents(ctx)
    ),
};

/** The menu of the "Report" button: all three reports. The one of the shown board covers the period it shows, the others the current one */
// @tg: implements:: [[openspec:main-view#Header button menus]]
export function addReportItems(menu: Menu, ctx: QxViewContext) {
  const now = new Date();
  const week = () => (ctx.section === "week" ? copyShownWeekReport(ctx) : copyWeeklyReport(ctx.store));
  const month = () => (ctx.section === "month" ? copyShownMonthReport(ctx) : copyMonthlyReport(ctx.store, now.getFullYear(), now.getMonth()));
  menu.addItem((m) => m.setTitle(tr("common.copyDailyReport")).setIcon("copy").onClick(() => void copyDailyReport(ctx.store)));
  menu.addItem((m) => m.setTitle(tr("stats.copyWeeklyReport")).setIcon("copy").onClick(() => void week()));
  menu.addItem((m) => m.setTitle(tr("view.copyMonthlyReport")).setIcon("copy").onClick(() => void month()));
}

/** The menu of the "Batch" button: batch mode on or off, and "Select all" for every task the board shows */
// @tg: implements:: [[openspec:main-view#Header button menus]]
export function addBatchItems(menu: Menu, ctx: QxViewContext) {
  addBatchItem(menu, ctx);
  menu.addSeparator();
  addSelectAllItem(ctx, menu, [...(ctx.boardTaskIds ?? [])], true);
}

/** The menu of the "What now?" button: the screen as a click opens it, or with one of its time hints chosen */
// @tg: implements:: [[openspec:main-view#Header button menus]]
export function addWhatNowItems(menu: Menu, ctx: QxViewContext) {
  menu.addItem((m) => m.setTitle(tr("whatNow.title")).setIcon("sparkles").onClick(() => void openWhatNow(ctx)));
  menu.addSeparator();
  for (const minutes of TIME_HINTS) menu.addItem((m) => m.setTitle(hintLabel(minutes)).setIcon("clock").onClick(() => void openWhatNow(ctx, minutes)));
}

/** Show the menu of a header button below the button (its long press) */
// @tg: implements:: [[openspec:main-view#Header mode menus]]
// @tg: implements:: [[openspec:main-view#Header button menus]]
export function openModeMenu(button: HTMLElement, add: (menu: Menu) => void): Menu {
  const menu = new Menu();
  add(menu);
  const r = button.getBoundingClientRect();
  menu.showAtPosition({ x: r.left, y: r.bottom });
  return menu;
}

/** Move the month board by `delta` months, or back to this month when `delta` is null */
export function moveMonth(ctx: QxViewContext, delta: number | null) {
  if (delta === null) {
    const d = new Date();
    ctx.monthCursor = new Date(d.getFullYear(), d.getMonth(), 1);
    ctx.monthSelectedDate = today();
  } else {
    ctx.monthCursor = new Date(ctx.monthCursor.getFullYear(), ctx.monthCursor.getMonth() + delta, 1);
    ctx.monthSelectedDate = fmtDate(ctx.monthCursor);
  }
  ctx.needScrollMonthToSelected = true;
  ctx.render();
}

/** Move the shown day / week board by `delta` days, or back to today when `delta` is null */
// @tg: implements:: [[openspec:planning-boards#Shown day of each board]]
export function movePlan(ctx: QxViewContext, delta: number | null) {
  const board = ctx.section === "week" ? "week" : "day";
  ctx.planOffset[board] = delta === null ? 0 : ctx.planOffset[board] + delta;
  ctx.render();
}

/** Move the schedule board by `delta` days, or back to today when `delta` is null */
export function moveSchedule(ctx: QxViewContext, delta: number | null) {
  const offset = delta === null ? 0 : ctx.scheduleOffset + delta;
  // A preview belongs to its day
  if (offset !== ctx.scheduleOffset) ctx.timetable = null;
  ctx.scheduleOffset = offset;
  ctx.render();
}

/** Copy a report to the clipboard and say so with `done`, or with `failed` when it can't be written */
async function copyReport(build: () => string, done: string, failed: string) {
  try {
    await navigator.clipboard.writeText(build());
    new Notice(done);
  } catch {
    new Notice(failed);
  }
}

// @tg: implements:: [[openspec:statistics-and-reports#Daily report]] {reviewed: "fp:6434064ab5d6"}
// @tg: implements:: [[openspec:statistics-and-reports#Clipboard failure]] {reviewed: "fp:6434064ab5d6"}
export async function copyDailyReport(store: TaskStore, done = tr("common.dailyReportCopiedToClipboard")) {
  await copyReport(() => buildDailyMarkdownReport(store), done, tr("common.dailyReportGenerated"));
}

/** Copy the report of the week that holds `day` (default: this week) */
// @tg: implements:: [[openspec:statistics-and-reports#Weekly report]] {reviewed: "fp:c7c93887fe16"}
// @tg: implements:: [[openspec:statistics-and-reports#Clipboard failure]] {reviewed: "fp:c7c93887fe16"}
export async function copyWeeklyReport(store: TaskStore, day?: string) {
  await copyReport(() => buildWeeklyMarkdownReport(store, day), tr("stats.weeklyReportCopiedToClipboard"), tr("stats.weeklyReportGenerated"));
}

/** Copy the report of the week "My week" shows */
// @tg: implements:: [[openspec:planning-boards#Week report]]
export function copyShownWeekReport(ctx: QxViewContext) {
  return copyWeeklyReport(ctx.store, fmtDate(shownMonday(ctx)));
}

/** Copy the report of the month `monthIndex` (0-based) of `year`; `done` replaces the notice "Report for <month> copied" */
// @tg: implements:: [[openspec:planning-boards#Month reports and drops]] {reviewed: "fp:0330d5cdb55a"}
// @tg: implements:: [[openspec:statistics-and-reports#Monthly report]] {reviewed: "fp:0330d5cdb55a"}
// @tg: implements:: [[openspec:statistics-and-reports#Clipboard failure]] {reviewed: "fp:0330d5cdb55a"}
export async function copyMonthlyReport(store: TaskStore, year: number, monthIndex: number, done?: string) {
  await copyReport(() => buildMonthlyMarkdownReport(store, year, monthIndex), done ?? tr("view.reportForCopiedToClipboard", { month: fmtMonth(year, monthIndex) }), tr("view.monthlyReportGenerated"));
}

/** Copy the report of the month "My month" shows */
export function copyShownMonthReport(ctx: QxViewContext, done?: string) {
  return copyMonthlyReport(ctx.store, ctx.monthCursor.getFullYear(), ctx.monthCursor.getMonth(), done);
}

/**
 * Put the focus in the header's search box with its text selected; the phone header shows the box first. Nothing in
 * sections without a task search ("Memos", "Statistics").
 */
// @tg: implements:: [[openspec:commands#Search tasks command]]
export function focusSearch(ctx: QxViewContext) {
  ctx.render();
  const header = ctx.contentEl.querySelector(".qx-header");
  if (isPhoneWindow(ctx.contentEl) || header?.classList.contains("qx-cmp-phone")) {
    ctx.mobileSearchOpen = true;
    ctx.render();
  }
  const input = ctx.contentEl.querySelector<HTMLInputElement>(".qx-header .qx-search");
  input?.focus();
  input?.select();
}

/** "Copy year in review" of the statistics board, for the shown year */
// @tg: implements:: [[openspec:statistics-and-reports#Year in review]]
// @tg: implements:: [[openspec:statistics-and-reports#Clipboard failure]]
export async function copyYearReview(ctx: QxViewContext, year: number) {
  await copyReport(() => buildYearReviewMarkdown(ctx.store, year), tr("stats.yearReviewCopied"), tr("stats.yearReviewGenerated"));
}

/** "Undo: …" below a separator, while there is something to undo */
function addUndoItem(ctx: QxViewContext, menu: Menu) {
  if (!ctx.store.canUndo) return;
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.undoLabel", { lastUndoLabel: ctx.store.lastUndoLabel })).setIcon("undo-2").onClick(() => void ctx.doUndo()));
}

/** "Board layout" / "List layout" in the mobile menu of "My day" and "My week" */
// @tg: implements:: [[openspec:mobile#Mobile overflow menu]]
function addLayoutItem(menu: Menu, ctx: QxViewContext) {
  const board = ctx.planBoard();
  menu.addItem((m) =>
    m
      .setTitle(board ? tr("view.listLayoutMenu") : tr("view.boardLayout"))
      .setIcon(board ? "list" : "columns")
      .onClick(() => void toggleBoardLayout(ctx))
  );
}

function addSortItem(menu: Menu, ctx: QxViewContext) {
  menu.addItem((m) => m.setTitle(tr("view.changeSortCurrent", { sort: sortLabel(ctx) })).setIcon("arrow-up-down").onClick(() => cycleSortMode(ctx)));
}

/** "Batch edit" or "Exit batch mode", in the sections with batch mode */
// @tg: implements:: [[openspec:task-rows#Batch mode]]
function addBatchItem(menu: Menu, ctx: QxViewContext) {
  if (!hasBatchButton(ctx)) return;
  menu.addItem((m) => m.setTitle(ctx.batchMode ? tr("view.exitBatchMode") : tr("view.batchEdit")).setIcon("check-square").onClick(() => toggleBatchMode(ctx)));
}

/** Mobile "···" overflow menu: tuck rarely used secondary actions into a native menu, so the mobile top bar is always a single clean row */
// @tg: implements:: [[openspec:mobile#Mobile overflow menu]] {reviewed: "fp:488f6ebbf8f6"}
// @tg: implements:: [[openspec:task-clipboard#Clipboard controls]]
// @tg: implements:: [[openspec:mobile#Focus timer on phones]] {confidence: partial}
// @tg: implements:: [[openspec:planning-boards#Fit my day button]]
export function openMobileMoreMenu(ctx: QxViewContext, ev: MouseEvent) {
  const menu = new Menu();

  // "What now?" first, in every section
  // @tg: implements:: [[openspec:mobile#Mobile overflow menu]]
  menu.addItem((m) => m.setTitle(tr("whatNow.title")).setIcon("sparkles").onClick(() => void openWhatNow(ctx)));
  menu.addSeparator();

  // "Activity": its two views under a heading, then emptying the shown one, and undo
  // @tg: implements:: [[openspec:activity-log#Views of Activity]]
  // @tg: implements:: [[openspec:mobile#Recently deleted on phones]]
  // @tg: implements:: [[openspec:activity-log#Clearing the log]]
  if (isHistorySection(ctx.section)) {
    menu.addItem((m) => makeLabel(m, tr("activity.viewMode")));
    for (const view of HISTORY_VIEWS) {
      menu.addItem((m) => m.setTitle(view.label).setIcon(view.icon).setChecked(ctx.section === view.key).onClick(() => ctx.setSection(view.key)));
    }
    menu.addSeparator();
    if (ctx.section === "deleted" && ctx.deletedEntries.length) {
      menu.addItem((m) => m.setTitle(tr("deleted.emptyMenu")).setIcon("trash-2").onClick(() => purgeDeleted(ctx, null)));
    }
    if (ctx.section === "activity" && logHasEntries(ctx)) {
      menu.addItem((m) => m.setTitle(tr("activity.clearLog")).setIcon("eraser").onClick(() => clearLog(ctx)));
    }
    addUndoItem(ctx, menu);
    menu.showAtMouseEvent(ev);
    return;
  }

  // The focus session: pause or resume, and stop (skip during a break)
  const focus = ctx.focus?.display();
  if (ctx.focus && focus && (focus.phase === "focus" || focus.phase === "break")) {
    const timer = ctx.focus;
    if (focus.phase === "focus") {
      menu.addItem((m) =>
        m.setTitle(focus.paused ? tr("focus.resumeFocus") : tr("focus.pauseFocus")).setIcon(focus.paused ? "play" : "pause").onClick(() => timer.togglePause())
      );
      menu.addItem((m) => m.setTitle(tr("focus.stopFocus")).setIcon("square").onClick(() => void timer.stop()));
    } else {
      menu.addItem((m) => m.setTitle(tr("focus.skipBreak")).setIcon("skip-forward").onClick(() => timer.skipBreak()));
    }
    menu.addSeparator();
  }

  if (ctx.section === "day") {
    menu.addItem((m) => m.setTitle(tr("common.previousDay")).setIcon("chevron-left").onClick(() => movePlan(ctx, -1)));
    menu.addItem((m) => m.setTitle(tr("common.backToToday")).setIcon("sun").onClick(() => movePlan(ctx, null)));
    menu.addItem((m) => m.setTitle(tr("common.nextDay")).setIcon("chevron-right").onClick(() => movePlan(ctx, 1)));
    menu.addSeparator();
    for (const sp of [1, 3, 7] as const) {
      const lbl = sp === 1 ? tr("common.todayOnly") : tr("view.daySpan", { sp });
      menu.addItem((m) => m.setTitle(lbl).setIcon("calendar-range").setChecked(ctx.daySpan() === sp).onClick(() => setDaySpan(ctx, sp)));
    }
    menu.addSeparator();
    addLayoutItem(menu, ctx);
    menu.addItem((m) => m.setTitle(tr("common.copyDailyReport")).setIcon("copy").onClick(() => copyDailyReport(ctx.store, tr("view.dailyReportCopied"))));
  } else if (ctx.section === "week") {
    menu.addItem((m) => m.setTitle(tr("view.previousWeek")).setIcon("chevron-left").onClick(() => movePlan(ctx, -7)));
    menu.addItem((m) => m.setTitle(tr("view.backToThisWeek")).setIcon("calendar-days").onClick(() => movePlan(ctx, null)));
    menu.addItem((m) => m.setTitle(tr("view.nextWeekMenu")).setIcon("chevron-right").onClick(() => movePlan(ctx, 7)));
    menu.addSeparator();
    addLayoutItem(menu, ctx);
    menu.addItem((m) => m.setTitle(tr("stats.copyWeeklyReport")).setIcon("copy").onClick(() => void copyShownWeekReport(ctx)));
  } else if (ctx.section === "all" || ctx.section === "single-list") {
    // The layouts, and the groupings of the List and Board layouts
    // @tg: implements:: [[openspec:list-boards#Grouping choice]]
    addLayoutItems(menu, ctx);
    if (ctx.grouping() !== null) {
      menu.addSeparator();
      addGroupingItems(menu, ctx);
    }
  } else if (ctx.section === "month") {
    menu.addItem((m) => m.setTitle(tr("view.previousMonth")).setIcon("chevron-left").onClick(() => moveMonth(ctx, -1)));
    menu.addItem((m) => m.setTitle(tr("view.backToThisMonth")).setIcon("calendar").onClick(() => moveMonth(ctx, null)));
    menu.addItem((m) => m.setTitle(tr("view.nextMonthMenu")).setIcon("chevron-right").onClick(() => moveMonth(ctx, 1)));
    menu.addSeparator();
    menu.addItem((m) =>
      m.setTitle(tr("view.completedOnlyMenu")).setIcon("check-circle-2").setChecked(ctx.monthOnlyDone).onClick(() => {
        ctx.monthOnlyDone = !ctx.monthOnlyDone;
        ctx.render();
      })
    );
    menu.addItem((m) => m.setTitle(tr("view.copyMonthlyReport")).setIcon("copy").onClick(() => copyShownMonthReport(ctx, tr("view.monthlyReportCopied"))));
  } else if (ctx.section === "schedule") {
    menu.addItem((m) => m.setTitle(tr("common.previousDay")).setIcon("chevron-left").onClick(() => moveSchedule(ctx, -1)));
    menu.addItem((m) => m.setTitle(tr("common.backToToday")).setIcon("clock").onClick(() => moveSchedule(ctx, null)));
    menu.addItem((m) => m.setTitle(tr("common.nextDay")).setIcon("chevron-right").onClick(() => moveSchedule(ctx, 1)));
    menu.addSeparator();
    const fit = fitButtonState(ctx);
    menu.addItem((m) =>
      m
        .setTitle(fit.label)
        .setIcon("wand-sparkles")
        .setDisabled(!!fit.disabled)
        .onClick(() => void openTimetable(ctx))
    );
  }

  if (hasHideCompletedToggle(ctx)) {
    menu.addSeparator();
    menu.addItem((m) =>
      m.setTitle(ctx.hideDone() ? tr("view.showCompleted") : tr("common.hideCompleted")).setIcon("eye").onClick(() => setHideDone(ctx, !ctx.hideDone()))
    );
    if (ctx.section !== "schedule") addSortItem(menu, ctx);
    addBatchItem(menu, ctx);
  }
  if (ctx.section !== "memos" && ctx.section !== "stats") {
    if (ctx.section === "month") {
      menu.addSeparator();
      addSortItem(menu, ctx);
      addBatchItem(menu, ctx);
    }
    menu.addItem((m) =>
      m
        .setTitle(ctx.showRowTags() ? tr("view.hideTags") : tr("view.showTags"))
        .setIcon(ctx.showRowTags() ? "tag" : "tag-off-alt")
        .onClick(() => void toggleRowTags(ctx))
    );
    if (ctx.rowsNameLists()) {
      menu.addItem((m) =>
        m
          .setTitle(ctx.showRowLists() ? tr("view.hideLists") : tr("view.showLists"))
          .setIcon(ctx.showRowLists() ? "folder" : "folder-open-off-alt")
          .onClick(() => void toggleRowLists(ctx))
      );
    }
    menu.addItem((m) =>
      m
        .setTitle(ctx.showRowDates() ? tr("view.hideDates") : tr("view.showDates"))
        .setIcon(ctx.showRowDates() ? "calendar" : "calendar-off-alt")
        .onClick(() => void toggleRowDates(ctx))
    );
  }
  if (ctx.section === "unscheduled") {
    const on = ctx.store.getSettings().showDeadlineOnly === true;
    menu.addItem((m) =>
      m
        .setTitle(on ? tr("view.hideDeadlineOnly") : tr("view.showDeadlineOnly"))
        .setIcon("calendar-clock")
        .onClick(() => void toggleDeadlineOnly(ctx))
    );
  }
  // @tg: implements:: [[openspec:mobile#Mobile overflow menu]] {confidence: partial}
  if (hasEventsButton(ctx)) {
    const on = ctx.store.getSettings().showEvents !== false;
    menu.addItem((m) =>
      m
        .setTitle(on ? tr("calendar.hideEvents") : tr("calendar.showEvents"))
        .setIcon("calendar")
        .onClick(() => void toggleEvents(ctx))
    );
  }
  if (hasTaskGroups(ctx)) {
    menu.addSeparator();
    addTaskGroupingItems(menu, ctx);
  }

  if (canPasteHere(ctx)) {
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(tr("view.paste")).setIcon("clipboard-paste").onClick(() => void pasteFromClipboard(ctx)));
  }

  // The page of a list: its menu, which the title's own `⋯` holds in wider headers ("New task" and "Paste" are here already)
  const list = ctx.section === "single-list" && ctx.activeListName ? ctx.store.list(ctx.activeListName) : undefined;
  if (list) {
    menu.addSeparator();
    addSelectAllItem(ctx, menu, listPageRowIds(ctx, list), true);
    menu.addSeparator();
    addListEntries(ctx, menu, list);
  }

  addUndoItem(ctx, menu);
  menu.showAtMouseEvent(ev);
}
