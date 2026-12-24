// Header actions, shared by the header buttons and the mobile "···" menu
import { hasEventsButton, toggleEvents } from "#obsidian-plugin/view/calendar/events";
import { Menu, Notice } from "obsidian";
import { fmtDate, today } from "@quiet-tasks/utilities/dates";
import { fmtMonth } from "#obsidian-plugin/dateLabels";
import { tr } from "@quiet-tasks/i18n";
import type { TaskStore } from "#obsidian-plugin/store";
import { buildDailyMarkdownReport, buildMonthlyMarkdownReport, buildWeeklyMarkdownReport, buildYearReviewMarkdown } from "#obsidian-plugin/features/statistics/stats";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { setBatchMode } from "#obsidian-plugin/view/task/batchSelect";
import { isPhoneWindow } from "./fit";
import { canPasteHere, pasteFromClipboard } from "#obsidian-plugin/view/task/clipboard";
import { shownMonday } from "#obsidian-plugin/view/boards/days";
import { fitButtonState, openTimetable } from "#obsidian-plugin/view/boards/timetable";
import { HISTORY_VIEWS, isHistorySection } from "#obsidian-plugin/view/sections";
import { clearLog, logHasEntries, purgeDeleted } from "#obsidian-plugin/view/history";
import { addListEntries } from "#obsidian-plugin/view/rail/menus";
import { openWhatNow } from "#obsidian-plugin/view/whatnow/screen";

export function sortLabel(ctx: QxViewContext): string {
  const m = ctx.sortMode();
  return m === "smart" ? tr("common.priorityFirst") : m === "time" ? tr("common.dateFirst") : tr("common.manual");
}

// @tg: implements:: [[openspec:main-view#Sort mode]]
export async function cycleSortMode(ctx: QxViewContext) {
  const st = ctx.store.getSettings();
  const cur = ctx.sortMode();
  st.sortMode = cur === "smart" ? "time" : cur === "time" ? "manual" : "smart";
  await ctx.saveSettings();
  ctx.render();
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

/** Sections whose header has the "Hide completed" toggle */
export function hasHideCompletedToggle(ctx: QxViewContext): boolean {
  return ctx.section !== "month" && ctx.section !== "memos" && ctx.section !== "goals" && ctx.section !== "stats" && !isHistorySection(ctx.section);
}

/** Sections whose header has the "Batch" button */
export function hasBatchButton(ctx: QxViewContext): boolean {
  // The timeline has no batch mode (see "Planning board layouts")
  if (ctx.planBoard()) return false;
  return ctx.section !== "month" && ctx.section !== "schedule" && ctx.section !== "memos" && ctx.section !== "goals" && ctx.section !== "stats" && !isHistorySection(ctx.section);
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
  if (ctx.section !== "day" && ctx.section !== "week") return;
  const next = ctx.planBoard() ? "list" : "board";
  const st = ctx.store.getSettings();
  if (ctx.section === "day") st.dayLayout = next;
  else st.weekLayout = next;
  // Opening the timeline scrolls to today and the current hour, as opening the board does
  ctx.needScrollToToday = true;
  await ctx.saveSettings();
  ctx.render();
}

/** Sections whose boards are made of task groups, where the "Groups" toggle has an effect (not the timeline) */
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

// @tg: implements:: [[openspec:list-boards#Groups toggle]]
export async function toggleGroupTasks(ctx: QxViewContext) {
  const st = ctx.store.getSettings();
  st.groupTasks = !ctx.groupTasks();
  await ctx.saveSettings();
  ctx.render();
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

/** Switch "All" between the list and the board (kanban) layout */
// @tg: implements:: [[openspec:list-boards#Layout switch]]
export async function toggleBoardLayout(ctx: QxViewContext) {
  if (ctx.section === "day" || ctx.section === "week") return togglePlanLayout(ctx);
  ctx.store.getSettings().boardLayout = ctx.boardLayout() === "list" ? "kanban" : "list";
  await ctx.saveSettings();
  ctx.render();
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

/** "Board layout" / "List layout" in the mobile menu of "All", "My day" and "My week" */
// @tg: implements:: [[openspec:mobile#Mobile overflow menu]]
function addLayoutItem(menu: Menu, ctx: QxViewContext) {
  const board = ctx.section === "all" ? ctx.boardLayout() === "kanban" : ctx.planBoard();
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
    menu.addItem((m) => m.setTitle(tr("activity.viewMode")).setIsLabel(true));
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
  } else if (ctx.section === "all") {
    addLayoutItem(menu, ctx);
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
    if (ctx.section !== "schedule") {
      addSortItem(menu, ctx);
      if (hasBatchButton(ctx)) {
        menu.addItem((m) => m.setTitle(ctx.batchMode ? tr("view.exitBatchMode") : tr("view.batchEdit")).setIcon("check-square").onClick(() => toggleBatchMode(ctx)));
      }
    }
  }
  if (ctx.section !== "memos" && ctx.section !== "stats") {
    if (ctx.section === "month") {
      menu.addSeparator();
      addSortItem(menu, ctx);
    }
    menu.addItem((m) =>
      m
        .setTitle(ctx.showRowTags() ? tr("view.hideTags") : tr("view.showTags"))
        .setIcon("tag")
        .onClick(() => void toggleRowTags(ctx))
    );
    if (ctx.rowsNameLists()) {
      menu.addItem((m) =>
        m
          .setTitle(ctx.showRowLists() ? tr("view.hideLists") : tr("view.showLists"))
          .setIcon("folder")
          .onClick(() => void toggleRowLists(ctx))
      );
    }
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
    menu.addItem((m) =>
      m
        .setTitle(ctx.groupTasks() ? tr("view.hideGroups") : tr("view.showGroups"))
        .setIcon("group")
        .onClick(() => void toggleGroupTasks(ctx))
    );
  }

  if (canPasteHere(ctx)) {
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(tr("view.paste")).setIcon("clipboard-paste").onClick(() => void pasteFromClipboard(ctx)));
  }

  // The page of a list: its menu, which the title's own `⋯` holds in wider headers ("New task" and "Paste" are here already)
  const list = ctx.section === "single-list" && ctx.activeListName ? ctx.store.list(ctx.activeListName) : undefined;
  if (list) {
    menu.addSeparator();
    addListEntries(ctx, menu, list);
  }

  addUndoItem(ctx, menu);
  menu.showAtMouseEvent(ev);
}
