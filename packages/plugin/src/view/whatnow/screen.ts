// The "What now?" screen's state and actions: opening and closing it, the suggestion it shows, "Done", "Not now",
// "Later today", the hints, the skips saved with the settings and the suggestions from "Unscheduled". The order of
// the suggestions and their reasons come from `@quiet-tasks/task-views/whatNow`.
import { today } from "@quiet-tasks/utilities/dates";
import type { TaskRef } from "@quiet-tasks/task-store/store";
import type { TaskHit } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { moveToDate, toggleComplete } from "#obsidian-plugin/view/task/actions";
import { openBox } from "#obsidian-plugin/statuses";
import {
  candidates,
  emptyReason,
  isSkipped,
  LATER_TODAY_MS,
  orderSuggestions,
  reasons,
  skipOf,
  unscheduledSuggestions,
  validDurationTags,
  validSkips,
  type EmptyReason,
  type Reason,
  type WhatNowOptions,
  type WhatNowRow,
} from "@quiet-tasks/task-views/whatNow";

/** The state of the shown "What now?" screen (`QxViewContext.whatNow`) */
export interface WhatNowScreen {
  /** The task being shown: it stays until the user acts on it or it stops being a suggestion */
  shown: TaskRef | null;
  /** The chosen time hint in minutes, or null; not kept when the screen closes */
  hint: number | null;
  /** After "Done": the completed task, while "Done. Another?" is shown */
  done: TaskRef | null;
  /** Suggestions come from "Unscheduled" ("Pull something from Unscheduled") */
  pulling: boolean;
  /** Completed subtasks are shown */
  showCompletedSubtasks: boolean;
}

/** What the screen shows: a suggestion with its reasons, "Done. Another?", or why nothing is suggested */
export type WhatNowView =
  | { kind: "task"; row: WhatNowRow; reasons: Reason[]; unscheduled: boolean }
  | { kind: "done" }
  | { kind: "empty"; reason: EmptyReason; canPull: boolean };

/** Minutes since midnight of a time in ms */
function minutesOf(ms: number): number {
  const d = new Date(ms);
  return d.getHours() * 60 + d.getMinutes();
}

/** The top-level task of the running or paused focus session */
function focusTopId(ctx: QxViewContext): string | null {
  const id = ctx.focus?.taskId ?? null;
  const hit = id ? ctx.store.find(id) : null;
  return hit ? ctx.store.topLevelOf(hit.list, hit.task).id : null;
}

/** The skips saved for today; those of another day count as none */
export function todaysSkips(ctx: QxViewContext) {
  return validSkips(ctx.store.getSettings().whatNowSkips, today());
}

/** What the candidates and their order depend on now: the settings, the time, the focus session and the hints */
export function whatNowOptions(ctx: QxViewContext, now = Date.now()): WhatNowOptions {
  const st = ctx.store.getSettings();
  const skips = todaysSkips(ctx).skips;
  return {
    today: today(),
    minutes: minutesOf(now),
    focusTaskId: focusTopId(ctx),
    manualOrder: st.whatNowManualOrder === "first" ? "first" : "tie",
    hint: ctx.whatNow?.hint ?? null,
    durationTags: validDurationTags(st.durationTags),
    dayOffTag: ctx.store.dayOffTag(),
    inContext: (t) => ctx.inActiveContext(t),
    actionable: (t) => ctx.store.deps.isActionable(t),
    skipped: (list, t) => isSkipped(skips, list, t, now),
  };
}

/** The row of the shown task among `rows`, if it is still one of them */
function shownRow(ctx: QxViewContext, rows: readonly WhatNowRow[]): WhatNowRow | null {
  const ref = ctx.whatNow?.shown;
  const hit = ref ? ctx.store.findByRef(ref) : null;
  return hit ? (rows.find((r) => r.task === hit.task) ?? null) : null;
}

/**
 * What the screen shows now: the shown task while it is still a suggestion, otherwise the first suggestion (from
 * "Unscheduled" while pulling), "Done. Another?" after "Done", or why nothing is suggested
 */
// @tg: implements:: [[openspec:what-now#Suggested task]]
// @tg: implements:: [[openspec:what-now#Suggestions from Unscheduled]]
export function whatNowView(ctx: QxViewContext, now = Date.now()): WhatNowView {
  const ws = ctx.whatNow;
  if (ws?.done) return { kind: "done" };
  const o = whatNowOptions(ctx, now);
  const lists = ctx.store.lists;
  const unscheduled = unscheduledSuggestions(lists, o);
  if (ws?.pulling && unscheduled.length) {
    const row = shownRow(ctx, unscheduled) ?? unscheduled[0];
    return { kind: "task", row, reasons: reasons(row, unscheduled, o, true), unscheduled: true };
  }
  const ordered = orderSuggestions(candidates(lists, o), o);
  if (ordered.length) {
    const row = shownRow(ctx, ordered) ?? ordered[0];
    return { kind: "task", row, reasons: reasons(row, ordered, o), unscheduled: false };
  }
  return { kind: "empty", reason: emptyReason(lists, o, ctx.chosenContexts().length > 0), canPull: unscheduled.length > 0 };
}

/** Remember the task the screen shows, so it stays while the suggestions change */
export function keepShown(ctx: QxViewContext, row: WhatNowRow | null) {
  const ws = ctx.whatNow;
  if (!ws) return;
  if (!row) {
    if (ws.shown) ws.shown = null;
    return;
  }
  const ref = ctx.store.refOf(row.list, row.task);
  if (JSON.stringify(ref) !== JSON.stringify(ws.shown)) ws.shown = ref;
}

/**
 * Show the "What now?" screen: the drawer's pending edits are saved and it closes; the section, the filters, the
 * selection and batch mode stay as they are. `hint`: a time hint in minutes that is chosen from the start
 */
// @tg: implements:: [[openspec:what-now#Opening What now]]
export async function openWhatNow(ctx: QxViewContext, hint: number | null = null) {
  await ctx.flushPendingEdits();
  ctx.selectedId = null;
  ctx.batchDetail = null;
  ctx.mobileNavOpen = false;
  if (!ctx.whatNow) ctx.whatNow = { shown: null, hint, done: null, pulling: false, showCompletedSubtasks: false };
  ctx.render();
}

/** Close the screen: the board shown before is there as it was */
// @tg: implements:: [[openspec:what-now#Leaving the screen]]
export function closeWhatNow(ctx: QxViewContext) {
  if (!ctx.whatNow) return;
  // A drawer opened from the screen closes with it
  if (ctx.selectedId) void ctx.flushPendingEdits().then(() => (ctx.selectedId = null));
  ctx.whatNow = null;
  ctx.render();
  ctx.contentEl.focus({ preventScroll: true });
}

/** The task the screen shows, if any */
export function shownTask(ctx: QxViewContext): TaskHit | null {
  const v = whatNowView(ctx);
  return v.kind === "task" ? { list: v.row.list, task: v.row.task } : null;
}

/** "Done": complete the shown task as its circle does, then show "Done. Another?" */
// @tg: implements:: [[openspec:what-now#Done]]
export async function whatNowDone(ctx: QxViewContext) {
  const ws = ctx.whatNow;
  const hit = shownTask(ctx);
  if (!ws || !hit) return;
  ws.done = ctx.store.refOf(hit.list, hit.task);
  ws.shown = null;
  await toggleComplete(ctx, hit.task.id, "circle");
}

/** "Next" after "Done": the next suggestion */
export function whatNowNext(ctx: QxViewContext) {
  const ws = ctx.whatNow;
  if (!ws) return;
  ws.done = null;
  ws.shown = null;
}

/** "Undo" after "Done" (or Ctrl/Cmd+Z): undo the last change and show the completed task again */
// @tg: implements:: [[openspec:what-now#Done]]
export async function whatNowUndo(ctx: QxViewContext) {
  const ws = ctx.whatNow;
  if (!ctx.store.canUndo) return;
  const done = ws?.done ?? null;
  await ctx.doUndo();
  if (ws && done && ctx.whatNow === ws) {
    ws.shown = { ...done, id: null, status: openBox() };
    ws.done = null;
  }
}

/** Save a skip of the shown task: for the rest of today, or for two hours ("Later today") */
// @tg: implements:: [[openspec:what-now#Not now]]
// @tg: implements:: [[openspec:what-now#Later today]]
// @tg: implements:: [[decisions#Skipping never changes the task]]
export async function whatNowSkip(ctx: QxViewContext, later: boolean, now = Date.now()) {
  const ws = ctx.whatNow;
  const hit = shownTask(ctx);
  if (!ws || !hit) return;
  const saved = todaysSkips(ctx);
  saved.skips.push(skipOf(hit.list, hit.task, later ? now + LATER_TODAY_MS : null));
  ctx.store.getSettings().whatNowSkips = saved;
  ws.shown = null;
  await ctx.saveSettings();
  ctx.refresh();
}

/** "Start over": forget today's skips */
export async function whatNowStartOver(ctx: QxViewContext) {
  ctx.store.getSettings().whatNowSkips = { day: today(), skips: [] };
  if (ctx.whatNow) ctx.whatNow.shown = null;
  await ctx.saveSettings();
  ctx.refresh();
}

/** Choose a time hint, or clear it when it is the chosen one; the suggestion is picked again */
// @tg: implements:: [[openspec:what-now#Time hint]]
export function setWhatNowHint(ctx: QxViewContext, minutes: number | null) {
  const ws = ctx.whatNow;
  if (!ws) return;
  ws.hint = ws.hint === minutes ? null : minutes;
  ws.shown = null;
}

/** "Pull something from Unscheduled" */
export function whatNowPull(ctx: QxViewContext) {
  const ws = ctx.whatNow;
  if (!ws) return;
  ws.pulling = true;
  ws.shown = null;
}

/** "Do today": give the shown unscheduled task today's date, then show it as today's suggestion */
// @tg: implements:: [[openspec:what-now#Suggestions from Unscheduled]]
export async function whatNowDoToday(ctx: QxViewContext) {
  const ws = ctx.whatNow;
  const hit = shownTask(ctx);
  if (!ws || !hit) return;
  ws.shown = ctx.store.refOf(hit.list, hit.task);
  ws.pulling = false;
  await moveToDate(ctx, hit.task.id, today(), "menu");
}

/** "Open": the shown task in the detail drawer above the screen */
// @tg: implements:: [[openspec:what-now#Opening the task from the screen]]
export function whatNowOpen(ctx: QxViewContext) {
  const hit = shownTask(ctx);
  if (hit) ctx.selectedId = hit.task.id;
}

/** "Start focus" (or the F key): start a session on the shown task, or pause and resume its session */
// @tg: implements:: [[openspec:what-now#Focus from the screen]]
export async function whatNowFocus(ctx: QxViewContext) {
  const hit = shownTask(ctx);
  if (hit) await ctx.focusTask(hit.task.id);
}
