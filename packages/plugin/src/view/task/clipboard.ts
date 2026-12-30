// Cut, copy and paste of tasks: the clipboard holds the tasks as Markdown task lines. A cut only marks the tasks until
// they are pasted; a paste moves cut tasks, or adds the task lines on the clipboard as new tasks, at the selected task
// or at the card whose menu was used
import { Notice, Platform } from "obsidian";
import { flushSync } from "svelte";
import { addDays, fmtDate, pad, parseDateOrToday, today } from "@quiet-tasks/utilities/dates";
import { tr } from "@quiet-tasks/i18n";
import type { PasteSpec } from "@quiet-tasks/task-store/store";
import { clipboardText, parseClipboardTasks } from "@quiet-tasks/task-parser/format/clipboard";
import type { TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
import { findTask } from "@quiet-tasks/task-parser/tree";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { dayOrderIds } from "#obsidian-plugin/view/boards/days";
import { shortcutKeys } from "@quiet-tasks/ui-obsidian/shortcuts";
import { batchSelection } from "./batchSelect";
import { QUADRANTS } from "./keyMove";

/** A card whose menu offers "Paste": a list, a day (of a day card or of "My month"; `time`: one of its hours) or a quadrant */
export type PasteCard = { list: string } | { date: string; time?: string } | { quad: number };

/** Boards where tasks can't be pasted */
const NO_PASTE = new Set(["recurring", "stats", "memos", "goals", "deleted", "activity"]);

/** Whether tasks can be pasted on the current board (for the phone's `⋯` menu) */
export function canPasteHere(ctx: QxViewContext): boolean {
  return !NO_PASTE.has(ctx.section);
}

/** Clipboard text compared without line ending and trailing whitespace differences */
function normalize(text: string): string {
  return text.replace(/\r\n?/g, "\n").replace(/\s+$/, "");
}

/** Tasks to cut or copy, prepared before the clipboard is written */
export interface ClipboardSelection {
  tasks: TaskHit[];
  text: string;
}

/**
 * What a cut or copy takes: the task `id`, else the batch selection in batch mode, else the selected task. In the order
 * shown; a selected subtask of a selected task goes with it. Null when there is nothing to take.
 */
export function clipboardSelection(ctx: QxViewContext, id?: string): ClipboardSelection | null {
  const ids = id ? [id] : ctx.batchMode ? batchSelection(ctx) : [ctx.targetId()].filter((x) => x !== null);
  let hits = ids.map((x) => ctx.store.find(x)).filter((h) => !!h);
  hits = hits.filter((h, i) => hits.findIndex((o) => o.task === h.task) === i && !hits.some((o) => o !== h && findTask(o.task.children, h.task.id)));
  if (!hits.length) return null;
  const shown = [...ctx.contentEl.querySelectorAll<HTMLElement>(".qx-task[data-id]")].map((el) => el.dataset.id);
  const pos = (t: TaskNode) => {
    const i = shown.indexOf(t.id);
    return i < 0 ? Infinity : i;
  };
  hits.sort((a, b) => pos(a.task) - pos(b.task));
  return { tasks: hits, text: clipboardText(hits.map((h) => h.task)) };
}

/** End a pending cut: the tasks stay where they are and their rows are no longer dimmed */
// @tg: implements:: [[openspec:task-clipboard#Cutting tasks]]
export function endCut(ctx: QxViewContext) {
  ctx.cut = null;
  ctx.cutIds.clear();
}

/** End the pending cut when one of its tasks can no longer be found (deleted, or its file changed outside the plugin) */
// @tg: implements:: [[openspec:task-clipboard#Cutting tasks]]
export function checkCut(ctx: QxViewContext) {
  if (ctx.cut && ctx.cut.ids.some((id) => !ctx.store.find(id))) endCut(ctx);
}

/**
 * Finish a cut or copy whose text is on the clipboard now: mark the tasks as cut (or end a pending cut), remember the
 * lists the tasks come from and report it. Batch mode and the selection stay
 */
// @tg: implements:: [[openspec:task-clipboard#Copying tasks]]
// @tg: implements:: [[openspec:task-clipboard#Cutting tasks]]
export function finishCopy(ctx: QxViewContext, sel: ClipboardSelection, cut: boolean) {
  endCut(ctx);
  const text = normalize(sel.text);
  const ids = sel.tasks.map((h) => h.task.id);
  ctx.lastCopy = { text, lists: sel.tasks.map((h) => h.list.name) };
  if (cut) {
    ctx.cut = { ids, text };
    for (const x of ids) ctx.cutIds.add(x);
  }
  ctx.render();
  const n = ids.length;
  if (!cut) new Notice(tr("view.copiedTasks", { count: n }));
  else if (Platform.isMobile) new Notice(tr("view.cutTasks", { count: n }));
  else new Notice(tr("view.cutTasksPasteWith", { count: n, key: shortcutKeys("Mod+V") }));
}

/**
 * Cut or copy from a menu or a button: write the text with the asynchronous clipboard API. Exported so that commands
 * can call it.
 */
// @tg: implements:: [[openspec:task-clipboard#Clipboard controls]]
// @tg: implements:: [[openspec:task-clipboard#Clipboard failures]]
export async function copyToClipboard(ctx: QxViewContext, cut: boolean, id?: string): Promise<void> {
  const sel = clipboardSelection(ctx, id);
  if (!sel) return;
  try {
    await navigator.clipboard.writeText(sel.text);
  } catch {
    new Notice(tr("view.couldNotCopy"));
    return;
  }
  finishCopy(ctx, sel, cut);
}

/**
 * Paste from a menu: read the text with the asynchronous clipboard API, which can be refused. `opts`: the card of a list,
 * day or quadrant menu. Exported so that commands can call it.
 */
// @tg: implements:: [[openspec:task-clipboard#Clipboard controls]]
// @tg: implements:: [[openspec:task-clipboard#Clipboard failures]]
export async function pasteFromClipboard(ctx: QxViewContext, opts: { card?: PasteCard } = {}): Promise<void> {
  if (!canPasteHere(ctx) && !opts.card) {
    new Notice(tr("view.cannotPasteHere"));
    return;
  }
  let text: string;
  try {
    text = await navigator.clipboard.readText();
  } catch {
    new Notice(tr("view.couldNotReadClipboard"));
    return;
  }
  await pasteText(ctx, text, opts);
}

/** The day "Schedule" shows */
function scheduleDate(ctx: QxViewContext): string {
  return fmtDate(addDays(parseDateOrToday(today()), ctx.scheduleOffset));
}

/** The day card's numbering to renumber after a paste, in the sort mode "Manual" only */
function dayIds(ctx: QxViewContext, date: string): string[] | null {
  return ctx.sortMode() === "manual" && (ctx.section === "day" || ctx.section === "week") ? dayOrderIds(ctx, date, date === today(), true) : null;
}

/** What a card sets on pasted tasks */
function cardSpec(ctx: QxViewContext, card: PasteCard): PasteSpec {
  if ("list" in card) return { list: card.list };
  if ("date" in card) return { date: card.date, time: card.time, dayIds: dayIds(ctx, card.date) };
  const q = QUADRANTS[card.quad];
  return { quad: { important: q.important, urgent: q.urgent } };
}

/** The card a shown task row is in, as a paste target */
function cardOfRow(row: HTMLElement): PasteCard | null {
  const card = row.closest<HTMLElement>(".qx-list-section[data-list], .qx-col[data-list], .qx-day-card[data-date], .qx-month-day-card[data-date], .qx-quad-card[data-quad]");
  if (!card) return null;
  if (card.dataset.list) return { list: card.dataset.list };
  if (card.dataset.date) return { date: card.dataset.date };
  return { quad: Number(card.dataset.quad) };
}

/**
 * Where a paste goes: the card of the task `afterId` (text dropped on its row) or of
 * the selected task (in batch mode: the row clicked last), right after it; the card of a menu,
 * after its last open task; with no task selected or shown, where "New task" would add. Null on boards without a target.
 */
// @tg: implements:: [[openspec:task-clipboard#Paste target]]
// @tg: implements:: [[openspec:task-clipboard#Paste position]]
export function pasteTarget(ctx: QxViewContext, opts: { afterId?: string; card?: PasteCard } = {}): PasteSpec | null {
  if (opts.card) return cardSpec(ctx, opts.card);
  if (!canPasteHere(ctx)) return null;
  // In batch mode a click ticks the row instead of selecting it: the last clicked row is the place to paste
  const selected = opts.afterId ?? ctx.selectedId ?? (ctx.batchMode ? ctx.batchRange?.anchor : null);
  const hit = selected ? ctx.store.find(selected) : null;
  const row = hit ? ctx.contentEl.querySelector<HTMLElement>(`.qx-task[data-id="${CSS.escape(hit.task.id)}"]`) : null;
  // The hour slots of "Schedule" show tasks without task rows
  const shown = !!row || (!!hit && !!ctx.boardTaskIds?.has(hit.task.id));
  const fallbackList = (ctx.matrixShown() && ctx.matrixList()) || ctx.filterOrLastList();

  if (ctx.section === "schedule") {
    const spec: PasteSpec = { date: scheduleDate(ctx), fallbackList };
    if (hit && shown) {
      spec.afterId = hit.task.id;
      // After a task in an hour slot: that slot's full hour
      if (hit.task.time) spec.time = `${pad(Math.max(7, Math.min(23, Number(hit.task.time.split(":")[0]) || 9)))}:00`;
    }
    return spec;
  }
  if (hit && shown) {
    const card = row ? cardOfRow(row) : null;
    return { ...(card ? cardSpec(ctx, card) : {}), afterId: hit.task.id, fallbackList };
  }
  // Nothing selected: where "New task" adds
  switch (ctx.section === "all" && ctx.matrixShown() ? "matrix" : ctx.section) {
    case "single-list":
      return ctx.activeListName ? { list: ctx.activeListName } : { fallbackList };
    case "day":
      return { date: today(), dayIds: dayIds(ctx, today()), fallbackList };
    case "week":
      return { fallbackList };
    case "month":
      return { date: ctx.monthSelectedDate, fallbackList };
    case "matrix": {
      const date = ctx.quadDateFilter === "today" ? today() : ctx.quadDateFilter === "custom" && ctx.quadCustomDate ? ctx.quadCustomDate : null;
      return { date, fallbackList };
    }
    default:
      return { fallbackList };
  }
}

/**
 * Paste the clipboard text `text`: the pending cut when the clipboard still holds its text, otherwise task lines
 * (copied in the view or elsewhere) as new tasks. Other text creates nothing. `dropped`: the text was dropped on the
 * view, which leaves a pending cut alone. Exported so that commands can call it.
 */
// @tg: implements:: [[openspec:task-clipboard#Pasting cut tasks]]
// @tg: implements:: [[openspec:task-clipboard#Pasting copied tasks]]
// @tg: implements:: [[openspec:task-clipboard#Pasting task lines from outside]]
export async function pasteText(ctx: QxViewContext, text: string, opts: { afterId?: string; card?: PasteCard; dropped?: boolean } = {}): Promise<void> {
  const norm = normalize(text);
  const cut = opts.dropped ? null : ctx.cut;
  // The clipboard changed elsewhere since the cut: the cut ends
  if (cut && cut.text !== norm) endCut(ctx);
  const target = pasteTarget(ctx, opts);
  if (!target) {
    new Notice(tr("view.cannotPasteHere"));
    return;
  }
  if (cut && cut.text === norm) {
    endCut(ctx);
    const ids = await ctx.store.pasteTasks({ ...target, cutIds: cut.ids });
    ctx.render();
    if (ids.length) new Notice(tr("view.pastedTasks", { count: ids.length }));
    return;
  }
  const tasks = parseClipboardTasks(norm);
  if (!tasks) {
    new Notice(tr(opts.dropped ? "view.droppedTextHoldsNoTasks" : "view.clipboardHoldsNoTasks"));
    return;
  }
  const sourceLists = ctx.lastCopy?.text === norm ? ctx.lastCopy.lists : undefined;
  const ids = await ctx.store.pasteTasks({ ...target, newTasks: tasks, sourceLists });
  if (!ids.length) return;
  if (!ctx.batchMode) ctx.selectOnBoard(ids[ids.length - 1]);
  ctx.render();
  if (!ctx.batchMode) {
    flushSync();
    ctx.contentEl.querySelector(`.qx-task[data-id="${CSS.escape(ids[ids.length - 1])}"]`)?.scrollIntoView({ block: "nearest" });
  }
  new Notice(tr("view.pastedTasks", { count: ids.length }));
}

/** Whether a clipboard event is left to the browser: in a text field, or while text is selected in the view */
// @tg: implements:: [[openspec:task-clipboard#Browser clipboard keys kept]]
function leftToBrowser(ev: ClipboardEvent): boolean {
  const target = ev.target as HTMLElement | null;
  if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return true;
  const selection = target?.ownerDocument?.getSelection?.();
  return !!selection && !selection.isCollapsed;
}

/**
 * The view's `copy`, `cut` and `paste` events (Ctrl/Cmd+C, X and V, and the system's Edit menu): the clipboard comes
 * with the event, without a permission
 */
// @tg: implements:: [[openspec:task-clipboard#Copying tasks]]
// @tg: implements:: [[openspec:task-clipboard#Cutting tasks]]
// @tg: implements:: [[openspec:task-clipboard#Browser clipboard keys kept]]
export function onClipboardEvent(ctx: QxViewContext, ev: ClipboardEvent) {
  if (ev.defaultPrevented || leftToBrowser(ev)) return;
  // The board's clipboard keys do nothing on the "What now?" screen, nor while the batch details are open
  // @tg: implements:: [[openspec:what-now#Keys on the screen]]
  if (ctx.whatNow || ctx.batchDetail) return;
  if (ev.type === "paste") {
    ev.preventDefault();
    void pasteText(ctx, ev.clipboardData?.getData("text/plain") ?? "");
    return;
  }
  const sel = clipboardSelection(ctx);
  if (!sel) return;
  ev.preventDefault();
  try {
    if (!ev.clipboardData) throw new Error("no clipboard");
    ev.clipboardData.setData("text/plain", sel.text);
  } catch {
    new Notice(tr("view.couldNotCopy"));
    return;
  }
  finishCopy(ctx, sel, ev.type === "cut");
}
