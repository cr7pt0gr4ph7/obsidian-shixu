// Keyboard shortcuts of the main view (active while the view is focused)
import { reportToggle } from "#obsidian-plugin/view/hints/report";
import type { QxViewContext } from "./context.svelte";
import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
import { setBatchMode } from "#obsidian-plugin/view/task/batchSelect";
import { focusSearch } from "#obsidian-plugin/view/header/actions";
import { isHistorySection } from "./sections";
import { endCut } from "#obsidian-plugin/view/task/clipboard";
import { keyTargets, moveSelection, rowOf } from "#obsidian-plugin/view/task/keyMove";
import { tabMoveOf } from "./inlineKeys";
import { indentSelection, unindentSelection } from "#obsidian-plugin/view/task/keyIndent";
import { closeWhatNow, openWhatNow, whatNowDone, whatNowDoToday, whatNowFocus, whatNowNext, whatNowOpen, whatNowSkip, whatNowUndo, whatNowView } from "#obsidian-plugin/view/whatnow/screen";
import { isOpenStatus } from "#obsidian-plugin/statuses";

// @tg: implements:: [[openspec:main-view#Keyboard shortcuts]] {reviewed: "fp:280b9772f921"}
// @tg: implements:: [[openspec:main-view#Escape key]] {reviewed: "fp:b491dc7b7030"}
export function onGlobalKey(ctx: QxViewContext, ev: KeyboardEvent) {
  // A component handler called stopPropagation(): Svelte delegates component events to the view's root element,
  // where this listener also is, so the propagation stop alone doesn't keep the event from reaching it
  if (ev.cancelBubble) return;
  // An input method editor uses these keys to compose text (Space picks a candidate, Escape cancels): leave them to it
  if (isImeEvent(ev)) return;
  const target = ev.target as HTMLElement | null;
  const inInput = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);

  // Memos: Ctrl/Cmd + E toggles between edit and preview
  if (ctx.section === "memos" && (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "e") {
    ev.preventDefault();
    void (async () => {
      if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
      ctx.memoPreview = !ctx.memoPreview;
      ctx.render();
    })();
    return;
  }

  if (ev.key === "Escape") {
    // The Escape that closes a menu does nothing else
    if (ctx.menuWatch?.closing()) return;
    // While the tag suggestion list is open, Escape only closes the list
    if (ev.defaultPrevented || target?.classList.contains("is-suggesting")) return;
    if (inInput) {
      target.blur();
    } else if (ctx.whatNow && ctx.selectedId) {
      // The drawer opened from the "What now?" screen, then the screen
      ctx.closeDetail();
    } else if (ctx.whatNow) {
      closeWhatNow(ctx);
    } else if (ctx.expandedQuad) {
      ctx.expandedQuad = null;
      ctx.render();
    } else if (ctx.cut) {
      endCut(ctx);
    } else if (ctx.detailId) {
      // The detail drawer, also when "Edit details" opened it in batch mode, closes before batch mode ends
      void ctx.flushPendingEdits().then(() => {
        ctx.hideDetail();
        ctx.render();
      });
    } else if (ctx.batchDetail) {
      ctx.batchDetail = null;
      ctx.render();
    } else if (ctx.targetId()) {
      ctx.selectedId = null;
      ctx.render();
    } else if (ctx.batchMode) {
      setBatchMode(ctx, false);
      ctx.render();
    } else if (ctx.section === "memos" && ctx.memoQuery) {
      ctx.memoQuery = "";
      ctx.render();
    } else if (ctx.section === "goals") {
      // Only its own search: the task boards' search and filters are not shown here
      ctx.goalQuery = "";
      ctx.render();
    } else if (isHistorySection(ctx.section) && ctx.historyQuery) {
      ctx.historyQuery = "";
      ctx.render();
    } else if (ctx.query || ctx.filters.length) {
      ctx.query = "";
      ctx.filters = [];
      ctx.render();
    }
    return;
  }

  if (inInput) return;

  if (ctx.whatNow) {
    onWhatNowKey(ctx, ev, target);
    return;
  }

  // The batch details hold unsaved changes: a stray key must not act on the board behind them, or lose them
  // @tg: implements:: [[openspec:task-detail#Batch details panel]]
  if (ctx.batchDetail) return;

  // W: the "What now?" screen
  // @tg: implements:: [[openspec:what-now#Opening What now]]
  if (ev.key.toLowerCase() === "w" && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.shiftKey) {
    ev.preventDefault();
    void openWhatNow(ctx);
    return;
  }

  if (ev.key === "/" && !ev.ctrlKey && !ev.metaKey) {
    if (onSearchKey(ctx, ev)) ev.preventDefault();
    return;
  }

  if (ev.key.toLowerCase() === "n" && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
    ev.preventDefault();
    openAddRowForSelection(ctx);
    return;
  }

  if (ev.key.toLowerCase() === "n" && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
    ev.preventDefault();
    ctx.openContextAddModal();
    return;
  }

  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z" && !ev.shiftKey) {
    if (ctx.store.canUndo) {
      ev.preventDefault();
      void ctx.doUndo();
    }
    return;
  }

  if (ev.key.startsWith("Arrow") && ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
    // Handled by the view's Scope already (see view.ts)
    if (ev.defaultPrevented) return;
    ev.preventDefault();
    onAltArrowKey(ctx, ev);
    return;
  }

  if (ev.key === "Tab") {
    if (!ev.defaultPrevented && onTabKey(ctx, ev)) ev.preventDefault();
    return;
  }

  // Arrow keys open the next task's details (or only select it, see `selectOnBoard`), which batch mode leaves closed unless "Edit details" opens them
  if ((ev.key === "ArrowDown" || ev.key === "ArrowUp") && !ev.altKey && !ctx.batchMode) {
    const taskEls = navigableTasks(ctx.contentEl);
    if (!taskEls.length) return;
    ev.preventDefault();
    const idx = ctx.selectedId ? taskEls.findIndex((el) => el.dataset.id === ctx.selectedId) : -1;
    const nextIdx = ev.key === "ArrowDown" ? (idx + 1) % taskEls.length : (idx <= 0 ? taskEls.length - 1 : idx - 1);
    ctx.selectOnBoard(taskEls[nextIdx].dataset.id!);
    ctx.render();
    const activeEl = taskEls.find((el) => el.dataset.id === ctx.selectedId);
    activeEl?.scrollIntoView({ block: "nearest" });
    return;
  }

  // The selected task as the user sees it: in its details or its row
  const selected = ctx.targetId();

  // Enter: the details of a task that is only selected
  // @tg: implements:: [[openspec:task-rows#Opening details by double-click]]
  if (ev.key === "Enter" && plain(ev) && selected && !ctx.detailId && !ctx.batchMode && !ev.defaultPrevented && !target?.closest('a, button, [role="button"]')) {
    ev.preventDefault();
    ctx.selectedId = selected;
    return;
  }

  // F: start focus on the selected open task, or pause and resume its session if it is the focused one
  // @tg: implements:: [[openspec:focus-timer#Starting focus]] {confidence: partial}
  if (ev.key.toLowerCase() === "f" && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.shiftKey && selected && ctx.focus) {
    const hit = ctx.store.find(selected);
    if (!hit) return;
    ev.preventDefault();
    if (ctx.focus.taskId === hit.task.id || isOpenStatus(hit.task.status)) void ctx.focusTask(hit.task.id);
    return;
  }

  // Space on a focused control (a button, or an element with a button's role such as the day's progress bar) is its own
  if (ev.key === " " && selected && !ev.defaultPrevented && !target?.closest('button, [role="button"]')) {
    ev.preventDefault();
    reportToggle(ctx.store, selected, "key");
    void ctx.store.toggle(selected);
  }
}

/** `/` or Ctrl/Cmd+F: focus the header's search box. False if there is none to focus, or "What now?" covers it */
// @tg: implements:: [[openspec:main-view#Focusing the search with Ctrl+F]]
export function onSearchKey(ctx: QxViewContext, ev: KeyboardEvent): boolean {
  if (isImeEvent(ev) || ctx.whatNow || !ctx.contentEl.querySelector(".qx-header .qx-search")) return false;
  focusSearch(ctx);
  return true;
}

/** Alt with an arrow key on the selected task or the batch selection: ↑/↓ move it, →/← make it a subtask or a top-level task */
// @tg: implements:: [[openspec:task-operations#Indenting tasks with the keyboard]]
export function onAltArrowKey(ctx: QxViewContext, ev: KeyboardEvent) {
  // The board's keys do nothing while "What now?" is shown or the batch details are open
  if (ctx.whatNow || ctx.batchDetail) return;
  if (ev.key === "ArrowUp" || ev.key === "ArrowDown") void moveSelection(ctx, ev.key === "ArrowDown" ? 1 : -1, { repeat: ev.repeat });
  // Held down, the key would go on with the next level or the next task above
  else if (!ev.repeat) void (ev.key === "ArrowRight" ? indentSelection(ctx) : unindentSelection(ctx));
}

/**
 * Tab and Shift+Tab on the selected tasks, as Alt+→ and Alt+←, while the setting is on. False: Tab moves the focus, as it
 * does without a selected task on the board and while details are open: it leads into them, and through their fields
 */
// @tg: implements:: [[openspec:task-operations#Tab as an indent key]]
// @tg: implements:: [[decisions#Tab indents only when turned on]]
export function onTabKey(ctx: QxViewContext, ev: KeyboardEvent): boolean {
  const move = tabMoveOf(ctx, ev);
  if (!move || ctx.whatNow || ctx.detailId || ctx.batchDetail) return false;
  if (!keyTargets(ctx).some((h) => rowOf(ctx, h.task.id))) return false;
  if (!ev.repeat) void (move === "in" ? indentSelection(ctx) : unindentSelection(ctx));
  return true;
}

/**
 * Shift+N: open the "Add task" field of the card that holds the selected task, otherwise of the first card that shows
 * the line; nothing on boards without one
 */
// @tg: implements:: [[openspec:inline-add-row#Opening the field]]
// @tg: implements:: [[openspec:main-view#Keyboard shortcuts]]
export function openAddRowForSelection(ctx: QxViewContext): boolean {
  const root = ctx.contentEl;
  const selected = ctx.selectedId ? root.querySelector(`.qx-task[data-id="${CSS.escape(ctx.selectedId)}"]`) : null;
  const key = ctx.addTaskLineNear(selected)?.dataset.card;
  return key ? ctx.openAddRow(key) : false;
}

/**
 * The tasks ↑ and ↓ step through, in order: the task rows of the board (in Schedule also its events), or in the timeline its chips, bars and events
 * day by day (each day's "All day" strip first, then its hours). Each task once, at its first place: a task shown
 * several times (a multi-day task, one waiting for two people) has one selection, so later copies would lead back
 */
// @tg: implements:: [[openspec:planning-boards#Timeline clicks]]
// @tg: implements:: [[openspec:main-view#Keyboard shortcuts]] {confidence: partial}
function navigableTasks(root: HTMLElement): HTMLElement[] {
  const timeline = root.querySelector(".qx-tlb");
  const items = timeline
    ? [...timeline.querySelectorAll<HTMLElement>(".qx-tlb-item[data-id]")].sort((a, b) => Number(a.dataset.navOrder) - Number(b.dataset.navOrder))
    : [...root.querySelectorAll<HTMLElement>(".qx-task[data-id], .qx-tl-event[data-id]")];
  const seen = new Set<string>();
  return items.filter((el) => {
    const id = el.dataset.id!;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

/** A plain key: no Ctrl, Cmd, Alt or Shift */
const plain = (ev: KeyboardEvent) => !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.shiftKey;

/**
 * The keys of the "What now?" screen: Space "Done", → "Not now", L "Later today", Enter "Open", F focus, Ctrl/Cmd+Z
 * undo, and Enter or → "Next" after "Done". The board's keys do nothing while the screen is shown, and none of these
 * while the drawer opened from it is shown.
 */
// @tg: implements:: [[openspec:what-now#Keys on the screen]]
function onWhatNowKey(ctx: QxViewContext, ev: KeyboardEvent, target: HTMLElement | null) {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z" && !ev.shiftKey && !ev.altKey) {
    if (ctx.store.canUndo) {
      ev.preventDefault();
      void whatNowUndo(ctx);
    }
    return;
  }
  if (ctx.selectedId || !plain(ev)) return;
  // A focused button of the screen handles Space and Enter itself
  if ((ev.key === " " || ev.key === "Enter") && target?.tagName === "BUTTON") return;
  const view = whatNowView(ctx);
  if (view.kind === "done") {
    if (ev.key === "Enter" || ev.key === "ArrowRight") {
      ev.preventDefault();
      whatNowNext(ctx);
    }
    return;
  }
  if (view.kind !== "task") return;
  const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
  const run: Record<string, () => unknown> = {
    " ": () => (view.unscheduled ? whatNowDoToday(ctx) : whatNowDone(ctx)),
    ArrowRight: () => whatNowSkip(ctx, false),
    l: () => !view.unscheduled && whatNowSkip(ctx, true),
    Enter: () => whatNowOpen(ctx),
    f: () => !view.unscheduled && whatNowFocus(ctx),
  };
  const action = run[key];
  if (!action) return;
  ev.preventDefault();
  void action();
}
