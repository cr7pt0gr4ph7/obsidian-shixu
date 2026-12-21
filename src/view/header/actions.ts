// Header actions, shared by the header buttons and the mobile "···" menu
import { Menu, Notice } from "obsidian";
import { fmtDate, fmtMonth, today } from "../../parser/dates";
import { tr } from "../../i18n";
import { buildDailyMarkdownReport, buildMonthlyMarkdownReport, buildWeeklyMarkdownReport } from "../../stats";
import type { ShixuViewContext } from "../context.svelte";
import { setBatchMode } from "../task/batchSelect";

export function sortLabel(ctx: ShixuViewContext): string {
  const m = ctx.sortMode();
  return m === "smart" ? tr("common.priorityFirst") : m === "time" ? tr("common.dateFirst") : tr("common.manual");
}

// @tg: implements:: [[openspec:main-view#Sort mode]]
export async function cycleSortMode(ctx: ShixuViewContext) {
  const st = ctx.store.getSettings();
  const cur = ctx.sortMode();
  st.sortMode = cur === "smart" ? "time" : cur === "time" ? "manual" : "smart";
  await ctx.saveSettings();
  ctx.render();
}

// @tg: implements:: [[openspec:main-view#Hide completed tasks]]
export async function setHideDone(ctx: ShixuViewContext, hide: boolean) {
  const st = ctx.store.getSettings();
  st.hideDoneByView = st.hideDoneByView || { tasks: true, plan: true, month: false };
  st.hideDoneByView[ctx.hideKey()] = hide;
  await ctx.saveSettings();
  ctx.render();
}

export async function setDaySpan(ctx: ShixuViewContext, sp: 1 | 3 | 7) {
  ctx.store.getSettings().daySpan = sp;
  await ctx.saveSettings();
  ctx.render();
}

// @tg: implements:: [[openspec:task-rows#Batch mode]] {reviewed: "fp:56f4b8a814c3"}
export function toggleBatchMode(ctx: ShixuViewContext) {
  setBatchMode(ctx, !ctx.batchMode);
  ctx.render();
}

/** Sections whose boards are made of task groups, where the "Groups" toggle has an effect */
export function hasTaskGroups(ctx: ShixuViewContext): boolean {
  switch (ctx.section) {
    case "list":
    case "single-list":
    case "undated":
    case "repeat":
    case "day":
    case "week":
    case "month":
      return true;
    default:
      return false;
  }
}

// @tg: implements:: [[openspec:list-boards#Groups toggle]]
export async function toggleGroupTasks(ctx: ShixuViewContext) {
  const st = ctx.store.getSettings();
  st.groupTasks = !ctx.groupTasks();
  await ctx.saveSettings();
  ctx.render();
}

// @tg: implements:: [[openspec:task-rows#Tag and list visibility]]
export async function toggleRowTags(ctx: ShixuViewContext) {
  ctx.store.getSettings().showRowTags = !ctx.showRowTags();
  await ctx.saveSettings();
  ctx.render();
}

// @tg: implements:: [[openspec:task-rows#Tag and list visibility]]
export async function toggleRowLists(ctx: ShixuViewContext) {
  ctx.store.getSettings().showRowLists = !ctx.showRowLists();
  await ctx.saveSettings();
  ctx.render();
}

// @tg: implements:: [[openspec:list-boards#Empty lists toggle]]
export async function toggleEmptyLists(ctx: ShixuViewContext) {
  ctx.store.getSettings().hideEmptyLists = !ctx.hideEmptyLists();
  await ctx.saveSettings();
  ctx.render();
}

/** Sections that show a card (section or column) per list, where the empty lists button has an effect */
export function showsListCards(ctx: ShixuViewContext): boolean {
  return ctx.section === "list";
}

/** Sections whose task rows name their list, where the lists button has an effect */
export function rowsShowLists(ctx: ShixuViewContext): boolean {
  return ctx.section === "day" || ctx.section === "week" || ctx.section === "month";
}

/** Move the month board by `delta` months, or back to this month when `delta` is null */
export function moveMonth(ctx: ShixuViewContext, delta: number | null) {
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

/** Move the day / week board by `delta` days, or back to today when `delta` is null */
export function movePlan(ctx: ShixuViewContext, delta: number | null) {
  ctx.planOffset = delta === null ? 0 : ctx.planOffset + delta;
  ctx.render();
}

/** Move the schedule board by `delta` days, or back to today when `delta` is null */
export function moveSchedule(ctx: ShixuViewContext, delta: number | null) {
  ctx.scheduleOffset = delta === null ? 0 : ctx.scheduleOffset + delta;
  ctx.render();
}

// @tg: implements:: [[openspec:statistics-and-reports#Daily report]]
// @tg: implements:: [[openspec:statistics-and-reports#Clipboard failure]]
export async function copyDailyReport(ctx: ShixuViewContext, done = tr("common.dailyReportCopiedToClipboard")) {
  try {
    await navigator.clipboard.writeText(buildDailyMarkdownReport(ctx.store));
    new Notice(done);
  } catch {
    new Notice(tr("common.dailyReportGenerated"));
  }
}

// @tg: implements:: [[openspec:statistics-and-reports#Weekly report]]
// @tg: implements:: [[openspec:statistics-and-reports#Clipboard failure]]
export async function copyWeeklyReport(ctx: ShixuViewContext) {
  try {
    await navigator.clipboard.writeText(buildWeeklyMarkdownReport(ctx.store));
    new Notice(tr("stats.weeklyReportCopiedToClipboard"));
  } catch {
    new Notice(tr("stats.weeklyReportGenerated"));
  }
}

// @tg: implements:: [[openspec:planning-boards#Month reports and drops]]
// @tg: implements:: [[openspec:statistics-and-reports#Monthly report]]
// @tg: implements:: [[openspec:statistics-and-reports#Clipboard failure]]
export async function copyMonthlyReport(ctx: ShixuViewContext, done?: string) {
  const y = ctx.monthCursor.getFullYear();
  const m = ctx.monthCursor.getMonth();
  try {
    await navigator.clipboard.writeText(buildMonthlyMarkdownReport(ctx.store, y, m));
    new Notice(done ?? tr("view.reportForCopiedToClipboard", { month: fmtMonth(y, m) }));
  } catch {
    new Notice(tr("view.monthlyReportGenerated"));
  }
}

/** Mobile "···" overflow menu: tuck rarely used secondary actions into a native menu, so the mobile top bar is always a single clean row */
// @tg: implements:: [[openspec:mobile#Mobile overflow menu]]
export function openMobileMoreMenu(ctx: ShixuViewContext, ev: MouseEvent) {
  const menu = new Menu();

  if (ctx.section === "day") {
    menu.addItem((m) => m.setTitle(tr("common.previousDay")).setIcon("chevron-left").onClick(() => movePlan(ctx, -1)));
    menu.addItem((m) => m.setTitle(tr("common.backToToday")).setIcon("sun").onClick(() => movePlan(ctx, null)));
    menu.addItem((m) => m.setTitle(tr("common.nextDay")).setIcon("chevron-right").onClick(() => movePlan(ctx, 1)));
    menu.addSeparator();
    for (const sp of [1, 3, 7] as const) {
      const lbl = sp === 1 ? tr("common.todayOnly") : tr("view.daySpan", { sp });
      menu.addItem((m) => m.setTitle((ctx.daySpan() === sp ? "✓ " : "") + lbl).onClick(() => setDaySpan(ctx, sp)));
    }
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(tr("common.copyDailyReport")).setIcon("copy").onClick(() => copyDailyReport(ctx, tr("view.dailyReportCopied"))));
  } else if (ctx.section === "week") {
    menu.addItem((m) => m.setTitle(tr("view.previousWeek")).setIcon("chevron-left").onClick(() => movePlan(ctx, -7)));
    menu.addItem((m) => m.setTitle(tr("view.backToThisWeek")).setIcon("calendar-days").onClick(() => movePlan(ctx, null)));
    menu.addItem((m) => m.setTitle(tr("view.nextWeekMenu")).setIcon("chevron-right").onClick(() => movePlan(ctx, 7)));
  } else if (ctx.section === "month") {
    menu.addItem((m) => m.setTitle(tr("view.previousMonth")).setIcon("chevron-left").onClick(() => moveMonth(ctx, -1)));
    menu.addItem((m) => m.setTitle(tr("view.backToThisMonth")).setIcon("calendar").onClick(() => moveMonth(ctx, null)));
    menu.addItem((m) => m.setTitle(tr("view.nextMonthMenu")).setIcon("chevron-right").onClick(() => moveMonth(ctx, 1)));
    menu.addSeparator();
    menu.addItem((m) =>
      m.setTitle(ctx.monthOnlyDone ? tr("view.completedOnlyChecked") : tr("view.completedOnlyMenu")).onClick(() => {
        ctx.monthOnlyDone = !ctx.monthOnlyDone;
        ctx.render();
      })
    );
    menu.addItem((m) => m.setTitle(tr("view.copyMonthlyReport")).setIcon("copy").onClick(() => copyMonthlyReport(ctx, tr("view.monthlyReportCopied"))));
  } else if (ctx.section === "schedule") {
    menu.addItem((m) => m.setTitle(tr("common.previousDay")).setIcon("chevron-left").onClick(() => moveSchedule(ctx, -1)));
    menu.addItem((m) => m.setTitle(tr("common.backToToday")).setIcon("clock").onClick(() => moveSchedule(ctx, null)));
    menu.addItem((m) => m.setTitle(tr("common.nextDay")).setIcon("chevron-right").onClick(() => moveSchedule(ctx, 1)));
  }

  if (ctx.section !== "month" && ctx.section !== "memo" && ctx.section !== "stats") {
    menu.addSeparator();
    menu.addItem((m) =>
      m.setTitle(ctx.hideDone() ? tr("view.showCompleted") : tr("common.hideCompleted")).setIcon("eye").onClick(() => setHideDone(ctx, !ctx.hideDone()))
    );
    if (ctx.section !== "schedule") {
      menu.addItem((m) => m.setTitle(tr("view.changeSortCurrent", { sort: sortLabel(ctx) })).setIcon("arrow-up-down").onClick(() => cycleSortMode(ctx)));
      menu.addItem((m) => m.setTitle(ctx.batchMode ? tr("view.exitBatchMode") : tr("view.batchEdit")).setIcon("check-square").onClick(() => toggleBatchMode(ctx)));
    }
  }
  if (ctx.section !== "memo" && ctx.section !== "stats") {
    if (ctx.section === "month") menu.addSeparator();
    menu.addItem((m) =>
      m
        .setTitle(ctx.showRowTags() ? tr("view.hideTags") : tr("view.showTags"))
        .setIcon("tag")
        .onClick(() => void toggleRowTags(ctx))
    );
    if (rowsShowLists(ctx)) {
      menu.addItem((m) =>
        m
          .setTitle(ctx.showRowLists() ? tr("view.hideLists") : tr("view.showLists"))
          .setIcon("list")
          .onClick(() => void toggleRowLists(ctx))
      );
    }
    if (showsListCards(ctx)) {
      menu.addItem((m) =>
        m
          .setTitle(ctx.hideEmptyLists() ? tr("view.showEmptyLists") : tr("view.hideEmptyLists"))
          .setIcon(ctx.hideEmptyLists() ? "square-dashed-kanban" : "square-kanban")
          .onClick(() => void toggleEmptyLists(ctx))
      );
    }
  }
  if (hasTaskGroups(ctx)) {
    menu.addItem((m) =>
      m
        .setTitle(ctx.groupTasks() ? tr("view.hideGroups") : tr("view.showGroups"))
        .setIcon("group")
        .onClick(() => void toggleGroupTasks(ctx))
    );
  }

  if (ctx.store.canUndo) {
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(tr("view.undoLabel", { lastUndoLabel: ctx.store.lastUndoLabel })).setIcon("undo-2").onClick(() => void ctx.doUndo()));
  }
  menu.showAtMouseEvent(ev);
}
