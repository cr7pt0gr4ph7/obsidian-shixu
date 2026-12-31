// "Fit my day" on the Schedule board: the tasks to place and the fixed tasks of the shown day, the button's state,
// and the proposal of an open preview, computed by the placement rule in `src/features/planning/planning.ts`
import { Menu, Notice } from "obsidian";
import { addDays, fmtDate, parseDateOrToday, today } from "@quiet-tasks/utilities/dates";
import { humanDate } from "@quiet-tasks/task-views/dateLabels";
import { plannedLength, taskLength, validDurationTags } from "@quiet-tasks/task-views/whatNow";
import { tr } from "@quiet-tasks/i18n";
import { fmtClock, placeTasks, planningOptions, parseClock, type BlockMove } from "#obsidian-plugin/features/planning/planning";
import type { TaskHit } from "@quiet-tasks/task-parser/model";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { matchesQuery } from "#obsidian-plugin/view/filters";
import { rowsForDay, sortDayRows } from "./days";
import { isOpenStatus } from "#obsidian-plugin/statuses";


/** A task of the proposal with its start and end in minutes */
export interface TimetableBlock extends TaskHit {
  start: number;
  end: number;
}

export interface TimetableProposal {
  blocks: TimetableBlock[];
  notFit: TaskHit[];
  /** Ids of every task planned by the preview: placed, not fitting or removed, and blocked or waiting tasks whose proposed time goes */
  planned: Set<string>;
}

/** The date the Schedule board shows and whether it is today */
export function scheduleDay(ctx: QxViewContext): { date: string; isToday: boolean } {
  const todayStr = today();
  const date = fmtDate(addDays(parseDateOrToday(todayStr), ctx.scheduleOffset));
  return { date, isToday: date === todayStr };
}

/**
 * The tasks to place, in the order "All day / no time" lists them: open top-level tasks listed for the day without a
 * time or with a proposed one, except shelved, blocked and waiting tasks and multi-day tasks that end after the day
 */
// @tg: implements:: [[openspec:planning-boards#Timetable placement rule]]
export function fitCandidates(ctx: QxViewContext, date: string, isToday: boolean): TaskHit[] {
  const rows = planRows(ctx, date, isToday).filter(({ task: t }) => !ctx.store.onHold(t));
  return sortDayRows(ctx, rows);
}

/** Open top-level tasks listed for the day without a time or with a proposed one, not shelved and not ending later */
function planRows(ctx: QxViewContext, date: string, isToday: boolean): TaskHit[] {
  return rowsForDay(ctx, date, isToday).filter(
    ({ list, task: t }) =>
      isOpenStatus(t.status) && !t.shelved && (!t.time || t.proposed) && !(t.due && t.due > date) && matchesQuery(ctx, t, list.name)
  );
}

/** Whether the day has an open task with a proposed time ("Re-fit") */
function hasProposed(ctx: QxViewContext, date: string, isToday: boolean): boolean {
  return rowsForDay(ctx, date, isToday).some((r) => isOpenStatus(r.task.status) && r.task.proposed && !!r.task.time);
}

/** Label of the button and why it is disabled (null: enabled) */
// @tg: implements:: [[openspec:planning-boards#Fit my day button]]
export function fitButtonState(ctx: QxViewContext): { label: string; disabled: string | null } {
  const { date, isToday } = scheduleDay(ctx);
  const label = hasProposed(ctx, date, isToday) ? (isToday ? tr("view.refitFromNow") : tr("view.refit")) : tr("view.fitMyDay");
  let disabled: string | null = null;
  if (date < today()) disabled = tr("view.fitPastDay");
  // A preview of another day (left open over midnight) is no longer shown and does not count
  else if (ctx.timetable?.date === date) disabled = tr("view.fitPreviewOpen");
  else if (!fitCandidates(ctx, date, isToday).length) disabled = tr("view.fitNothing");
  return { label, disabled };
}

/** Open the preview for the shown day, if the button is enabled */
// @tg: implements:: [[openspec:planning-boards#Fit my day button]]
export function openTimetable(ctx: QxViewContext): boolean {
  if (fitButtonState(ctx).disabled) return false;
  const { date, isToday } = scheduleDay(ctx);
  const now = new Date();
  ctx.timetable = { date, earliest: isToday ? now.getHours() * 60 + now.getMinutes() : 0, moves: {}, removed: [] };
  return true;
}

/**
 * The proposal of the open preview for the shown day, or null: computed from the current task lists, so a change to a
 * list file places the blocks again, keeping what the user moved or removed. A block is as long as its task still needs,
 * a fixed task is busy for its whole planned length; the default length is for tasks that have neither estimate nor
 * duration tag.
 */
// @tg: implements:: [[openspec:planning-boards#Timetable placement rule]]
// @tg: implements:: [[openspec:planning-boards#Timetable preview]]
export function computeTimetable(ctx: QxViewContext): TimetableProposal | null {
  const tt = ctx.timetable;
  const { date, isToday } = scheduleDay(ctx);
  if (!tt || tt.date !== date) return null;
  const settings = ctx.store.getSettings();
  const opts = planningOptions(settings);
  const tags = validDurationTags(settings.durationTags);
  const candidates = fitCandidates(ctx, date, isToday);
  const planned = new Set(candidates.map((r) => r.task.id));
  // A blocked or waiting task's proposed time is no busy time, and "Apply" removes it like a removed block
  for (const r of planRows(ctx, date, isToday)) if (r.task.proposed && ctx.store.onHold(r.task)) planned.add(r.task.id);
  // Fixed tasks: every other open task of the day with a time, whether or not a filter hides it
  const busy = rowsForDay(ctx, date, isToday)
    .filter((r) => isOpenStatus(r.task.status) && r.task.time && !planned.has(r.task.id))
    .flatMap(({ task }) => {
      const start = parseClock(task.time!);
      return start === null ? [] : [{ start, end: start + (plannedLength(task, tags) ?? opts.length) }];
    });
  const removed = new Set(tt.removed);
  const items = candidates.filter((r) => !removed.has(r.task.id));
  const lengths = new Map(items.map((r) => [r.task.id, taskLength(r.task, tags) ?? opts.length]));
  const { starts, notFit } = placeTasks({
    items: items.map((r) => ({ id: r.task.id, length: lengths.get(r.task.id)!, move: tt.moves[r.task.id] })),
    busy,
    working: opts.working,
    breakMinutes: opts.breakMinutes,
    earliest: tt.earliest,
  });
  const byId = new Map(items.map((r) => [r.task.id, r]));
  const blocks = items
    .filter((r) => starts.has(r.task.id))
    .map((r) => ({ ...r, start: starts.get(r.task.id)!, end: starts.get(r.task.id)! + lengths.get(r.task.id)! }))
    .sort((a, b) => a.start - b.start);
  return { blocks, notFit: notFit.map((id) => byId.get(id)!), planned };
}

/** `HH:MM–HH:MM` of a block */
export function blockRange(b: { start: number; end: number }): string {
  return `${fmtClock(b.start)}–${fmtClock(b.end)}`;
}

/** Text of the bar: how many tasks have a proposed time and how many did not fit */
export function proposalSummary(p: TimetableProposal): string {
  const placed = tr("view.fitProposal", { count: p.blocks.length });
  return p.notFit.length ? `${placed}${tr("common.listSeparator")}${tr("view.fitNotFitCount", { count: p.notFit.length })}` : placed;
}

/** Save the proposal as one undo step and close the preview */
// @tg: implements:: [[openspec:task-operations#Applying a proposed timetable]]
export async function applyTimetable(ctx: QxViewContext) {
  const p = computeTimetable(ctx);
  ctx.timetable = null;
  if (!p) return;
  const times = new Map(p.blocks.map((b) => [b.task.id, fmtClock(b.start)]));
  const clear = [...p.planned].filter((id) => !times.has(id));
  const n = await ctx.store.applyTimetable(times, clear);
  new Notice(tr("view.scheduledTasks", { count: n }));
}

export function discardTimetable(ctx: QxViewContext) {
  ctx.timetable = null;
}

/** Move the tasks that did not fit to the day after the shown day, as its own undo step; the preview stays open */
// @tg: implements:: [[openspec:planning-boards#Tasks that did not fit]]
export async function moveNotFitToNextDay(ctx: QxViewContext) {
  const p = computeTimetable(ctx);
  if (!p || !p.notFit.length) return;
  const next = fmtDate(addDays(parseDateOrToday(scheduleDay(ctx).date), 1));
  const n = await ctx.store.batchPostpone(
    p.notFit.map((r) => r.task.id),
    next
  );
  if (n) new Notice(tr("view.rescheduledTo", { date: humanDate(next) }));
}

/** Move a block to an hour or a half of the day; it keeps that place while the others are placed around it */
// @tg: implements:: [[openspec:planning-boards#Adjusting the timetable preview]]
export function moveBlock(ctx: QxViewContext, id: string, move: BlockMove) {
  const tt = ctx.timetable;
  if (!tt) return;
  tt.moves[id] = move;
  tt.removed = tt.removed.filter((x) => x !== id);
}

/** Take a task out of the proposal ("✕", "Not today"): it stays without a time */
// @tg: implements:: [[openspec:planning-boards#Adjusting the timetable preview]]
export function removeBlock(ctx: QxViewContext, id: string) {
  const tt = ctx.timetable;
  if (!tt || tt.removed.includes(id)) return;
  delete tt.moves[id];
  tt.removed.push(id);
}

/** The menu of a block: earlier, later, morning, afternoon, not today */
// @tg: implements:: [[openspec:planning-boards#Adjusting the timetable preview]]
export function openBlockMenu(ctx: QxViewContext, block: TimetableBlock, ev: MouseEvent) {
  const hour = Math.floor(block.start / 60);
  const id = block.task.id;
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(tr("view.blockEarlier")).setIcon("arrow-up").onClick(() => moveBlock(ctx, id, { hour: Math.max(0, hour - 1) })));
  menu.addItem((m) => m.setTitle(tr("view.blockLater")).setIcon("arrow-down").onClick(() => moveBlock(ctx, id, { hour: Math.min(23, hour + 1) })));
  menu.addItem((m) => m.setTitle(tr("view.blockMorning")).setIcon("sunrise").onClick(() => moveBlock(ctx, id, { half: "morning" })));
  menu.addItem((m) => m.setTitle(tr("view.blockAfternoon")).setIcon("sunset").onClick(() => moveBlock(ctx, id, { half: "afternoon" })));
  menu.addItem((m) => m.setTitle(tr("view.blockNotToday")).setIcon("x").onClick(() => removeBlock(ctx, id)));
  menu.showAtMouseEvent(ev);
}
