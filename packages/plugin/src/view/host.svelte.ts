// Row host: what task rows, the day rows, the task menu, the "Add task" line and the detail component need from the
// place that shows them. The Quiet Tasks view's context (`context.svelte.ts`) extends it with the whole main view's state;
// the Today panel (`panel/context.svelte.ts`) and the details dialog (`modals/taskDetail.ts`) use it nearly as it is.
// The defaults here are those of a host without batch mode, dragging or filters: the panel's behavior.
import { App, MarkdownView, Menu, TFile } from "obsidian";
import { flushSync } from "svelte";
import { SvelteMap, SvelteSet } from "svelte/reactivity";
import type { Attachment } from "svelte/attachments";
import type { SortMode } from "@quiet-tasks/task-views/order";
import type { QuickAddPart } from "@quiet-tasks/task-parser/quickAdd/parts";
import { TaskStore } from "#obsidian-plugin/store";
import { TaskNode, type TaskHit } from "@quiet-tasks/task-parser/model";
import { tr } from "@quiet-tasks/i18n";
import { smartSort } from "@quiet-tasks/task-views/order";
import { isTagHidden, validHiddenTags } from "@quiet-tasks/task-views/hiddenTags";
import { activeGroupingRules, GROUP_BY_LIST, groupByContext, groupByRules, type RowGrouper, type TaskGrouping } from "@quiet-tasks/task-views/grouping";
import { matchesChoice, validChoice, type ContextChoice, type TaskContext } from "@quiet-tasks/task-views/contexts";
import { findContext } from "@quiet-tasks/task-store/contexts";
import { AddTaskModal } from "./modals/addTask";
import { showNewTaskNotice } from "./newTaskNotice";
import type { ViewFilter } from "./filters";
import type { InlineMove } from "./inlineKeys";
import { isOpenStatus, type TaskStatus } from "#obsidian-plugin/statuses";
import type { FocusTimer } from "#obsidian-plugin/focus/timer";

/** The cards and columns that can have an "Add task" line */
const CARD = ".qx-list-section, .qx-col, .qx-day-card";

/** The row a title field is edited in, with what is typed: kept here, as the row is another element after some moves */
export interface TitleEdit {
  id: string;
  row: HTMLElement;
  text: string;
  /** The preview chips switched off */
  off: SvelteSet<QuickAddPart>;
  /** The task is being moved: the field losing the focus with its row does not end the editing */
  moving: boolean;
}

/** Options of the "New task" dialog opened from a host (the "Add task" line's hand-over) */
export interface AddModalOptions {
  dateStr?: string;
  defaultList?: string | null;
  title?: string;
  /** What the title says that is switched off */
  partsOff?: QuickAddPart[];
  important?: boolean;
  urgent?: boolean;
  repeat?: string;
  status?: TaskStatus;
}

/** What a task dropped on a row does (the row's task is `beforeId`), in place of moving it before the row in a list */
export type RowDrop = (draggedId: string, beforeId: string | null, group: string[] | null) => void;

/** Drag and drop of task rows, offered by hosts whose rows may be dragged */
export interface RowDrag {
  task(id: string, inlineDropList?: string | RowDrop): Attachment<HTMLElement> | undefined;
  subtaskArea(id: string): Attachment<HTMLElement> | undefined;
  dayReorder(id: string, dayIds: string[], date: string): Attachment<HTMLElement> | undefined;
  /** `placesTopLevel`: the row places dropped top-level tasks itself (a list or day row) */
  subtaskDrop(id: string, isSubtask: boolean, placesTopLevel?: boolean): Attachment<HTMLElement> | undefined;
  /** The drop hints shown over a top-level row's line while a task is dragged over it */
  dropHints(id: string, placesTopLevel?: boolean): Attachment<HTMLElement> | undefined;
}

// @tg: implements:: [[decisions#Row host instead of the view context]] {reviewed: "fp:016368db719d"}
export class TaskHost {
  readonly app: App;
  /** Root element of the host; rows, fields and the drawer are rendered into it */
  readonly contentEl: HTMLElement;
  readonly store: TaskStore;

  /** Bumped on every store update and by refresh(): components showing store data or settings recompute */
  rev = $state(0);
  /** Tasks whose subtasks are shown */
  readonly expanded = new SvelteSet<string>();
  /** Tasks (and detail drawers, `detail:<id>`) whose completed subtasks are shown */
  readonly expandedDoneSubs = new SvelteSet<string>();
  private selection: string | null = $state(null);
  private detailsShown = $state(true);
  detailQuickIndex = $state(0);
  pendingDetailFlush: (() => Promise<void>) | null = null;
  /** "Save and close" of the current detail drawer (markDone: also mark as completed) */
  detailSaveAndClose: ((markDone: boolean) => void) | null = null;
  /**
   * The task "Move to new task" just created, while its row shows the title field in its placeholder state (see
   * `moveToNewTask`): `placeholder` is the parent's title, which the task keeps unless another one is typed
   */
  newTaskDraft: { id: string; placeholder: string; text: string; off: SvelteSet<QuickAddPart> } | null = $state(null);

  /** The task whose title is edited in its row */
  titleEdit: TitleEdit | null = $state(null);

  /** Card whose "Add task" field is open (see `AddRow.svelte`), e.g. `list:Home` or `day:2026-12-18`, or the "Add subtask" field of a task; null while none is */
  addRowKey: string | null = $state(null);
  /** Text typed into the "Add task" fields, by card; kept when the focus leaves a field, dropped when the board is left */
  readonly addRowDrafts = new SvelteMap<string, string>();
  /** The preview chips switched off in the "Add task" fields, kept like their text */
  protected readonly addRowPartsOff = new Map<string, SvelteSet<QuickAddPart>>();
  /** The "Add task" field from which Shift+Enter or Ctrl/Cmd+Enter went on to the subtasks of the task it added: the same key goes back there */
  private addRowOrigin: { taskId: string; key: string } | null = null;
  /** The own text of a field that shows another one's, carried there with the keys: it comes back when that is added, dropped or carried on */
  protected addRowParked: { key: string; text: string; off: QuickAddPart[] } | null = null;
  /** The task that carrying the field to its subtasks expanded, and how many it had */
  private addRowExpanded: { id: string; count: number } | null = null;
  /** New tasks the board doesn't show, kept above the "Add task" line of the card `key` while their subtasks are entered (see `NewTaskRow.svelte`) */
  newTasks: { id: string; key: string }[] = $state.raw([]);
  /** The task whose row is highlighted for a moment, after `showTaskInList` */
  highlightedId: string | null = $state(null);
  /** Go to a task's row in its list, in the Quiet Tasks view; set by the plugin, which opens the view */
  showTaskInList: (id: string) => void = () => {};
  /** Ctrl/Cmd+Enter in the focused "Add task" or "Add subtask" field (done: with Shift), claimed by the view's Scope */
  addRowSubmit: ((done: boolean) => void) | null = null;
  /** Carry the focused "Add task" or "Add subtask" field to another level or place (see `inlineKeys.ts`) */
  addRowMove: ((move: InlineMove) => void) | null = null;
  /** Hand the focused "Add task" field over to the "New task" dialog, for Alt+Enter (Obsidian binds it to "Follow link") */
  addRowHandOver: (() => void) | null = null;

  /** The plugin's focus timer (null in tests that need none) */
  readonly focus: FocusTimer | null;
  /** Bumped when the timer's state changes (start, pause, stop, a renamed task), not on its ticks */
  focusRev = $state(0);
  /** The time of the timer's last tick: only the header chip and the drawer's focus controls read it */
  focusNow = $state(Date.now());
  /** The focused task and its top-level task, whose rows are marked */
  focusIds: ReadonlySet<string> = $state.raw(new Set());

  constructor(app: App, contentEl: HTMLElement, store: TaskStore, focus: FocusTimer | null = null) {
    this.app = app;
    this.contentEl = contentEl;
    this.store = store;
    this.focus = focus;
  }

  /**
   * Follow the plugin's focus timer: its changes update the marked rows, its ticks only the chip and the drawer's
   * controls. Returns the function that stops following it.
   */
  followFocus(): () => void {
    const focus = this.focus;
    if (!focus) return () => {};
    const refs = [focus.on("change", () => this.syncFocus()), focus.on("tick", () => (this.focusNow = Date.now()))];
    this.syncFocus();
    return () => refs.forEach((r) => focus.offref(r));
  }

  /** Follow a change of the focus timer: the rows to mark and what the chip and the drawer show */
  // @tg: implements:: [[openspec:task-rows#Focus marker on rows]] {confidence: partial}
  // @tg: implements:: [[decisions#Only the header chip ticks]]
  syncFocus() {
    const id = this.focus?.taskId ?? null;
    const ids = new Set<string>();
    if (id) {
      ids.add(id);
      const hit = this.store.find(id);
      if (hit) ids.add(this.store.topLevelOf(hit.list, hit.task).id);
    }
    const same = ids.size === this.focusIds.size && [...ids].every((x) => this.focusIds.has(x));
    if (!same) this.focusIds = ids;
    this.focusNow = Date.now();
    this.focusRev++;
  }

  /** Start focus on a task, or pause and resume its session if it is the focused one */
  async focusTask(id: string) {
    const focus = this.focus;
    if (!focus) return;
    if (focus.taskId === id && !focus.state.away) focus.togglePause();
    else await focus.start(id);
  }

  /** Offer the "While you were away" dialog again (the plugin shows it on the timer's "away" event) */
  showFocusAway() {
    this.focus?.trigger("away");
  }


  /** The list of the previous new task, shared by every host (the store keeps it) */
  get lastAddList(): string | null {
    void this.rev;
    return this.store.lastAddList;
  }
  set lastAddList(name: string | null) {
    this.store.lastAddList = name;
    this.refresh();
  }

  /** Show changes to the store or the settings (state fields update the components by themselves) */
  refresh() {
    this.rev++;
  }

  /** refresh() and update the DOM right away */
  render() {
    this.refresh();
    flushSync();
  }

  // ---------- Answers and actions that differ between hosts ----------

  /** Whether Shift+N opens the "Add task" field of a card */
  hasAddRowKey(): boolean {
    return false;
  }

  /** Whether batch mode is on */
  isBatchMode(): boolean {
    return false;
  }

  /** Whether a task is part of the batch selection */
  inBatch(_id: string): boolean {
    return false;
  }

  /** The search text: rows show completed subtasks while one is set */
  rowQuery(): string {
    return "";
  }

  /** Whether a click on a tag or list name of a row adds a filter */
  tagsClickable(): boolean {
    return false;
  }

  /** Whether Ctrl/Cmd is held, which turns tag and list clicks into negative filters */
  negating(): boolean {
    return false;
  }

  /** A click on a tag or list name of a row (only while `tagsClickable()`) */
  filterBy(_ev: MouseEvent, _kind: ViewFilter["kind"], _value: string) {}

  /** Whether a filter is active */
  hasFilter(_f: ViewFilter): boolean {
    return false;
  }

  /** Add a filter to the active ones, or remove it if it is active (only while `tagsClickable()`) */
  toggleFilter(_f: ViewFilter) {}

  /** Go to the section of a list in the Quiet Tasks view */
  showList(_name: string) {}

  /** Open the "Edit list" dialog of a list */
  editList(_name: string) {}

  /** What a new task gets to stand on the board beside the task `t`, besides its list and day */
  newTaskPreset(_t: TaskNode): AddModalOptions {
    return {};
  }

  /** Track Ctrl/Cmd from a pointer event over a tag or list name */
  trackNegate(_ev: MouseEvent) {}

  /** Whether top-level rows name their list after the tags */
  showListName(): boolean {
    return this.showRowLists();
  }

  /** Whether rows of shelved tasks have the shelf mark: only where shelved tasks are among the others without a card of their own */
  marksShelved(): boolean {
    return false;
  }

  /** Whether the task menu offers "Move to shelf" / "Move out of shelf" */
  shelfOffered(): boolean {
    return true;
  }

  /** Whether task rows can be swiped here now (see `task/swipe.ts`): only in the Quiet Tasks view */
  swipesOn(): boolean {
    return false;
  }

  /** Drag and drop of rows, or null where rows can't be dragged */
  rowDrag(): RowDrag | null {
    return null;
  }

  /** The menu for a row that is part of a batch selection, or null to show the task's own menu */
  batchMenu(_id: string): Menu | null {
    return null;
  }

  // ---------- Selected task ----------

  /** The selected task. Setting it shows the task's details (the drawer, or a details dialog), see `selectOnly` */
  get selectedId(): string | null {
    return this.selection;
  }
  set selectedId(id: string | null) {
    this.selection = id;
    this.detailsShown = true;
  }

  /** The task whose details are shown: the selected one, unless it is only selected */
  get detailId(): string | null {
    return this.detailsShown ? this.selection : null;
  }

  /** Select a task without showing its details */
  // @tg: implements:: [[openspec:task-rows#Opening details by double-click]]
  selectOnly(id: string) {
    this.selection = id;
    this.detailsShown = false;
  }

  /** The selected task got another id: its details stay shown or closed */
  renameSelection(id: string) {
    this.selection = id;
  }

  /** Whether a click on a row only selects its task, and a double-click opens its details */
  clickSelectsOnly(): boolean {
    return false;
  }

  /** The details close: nothing is selected then */
  hideDetail() {
    this.selectedId = null;
  }

  /** A click on a row: show the task's details */
  rowClick(id: string, _rowEl: HTMLElement, _ev: MouseEvent) {
    this.selectTask(id);
  }

  /** A click on the batch checkbox of a row (only while `isBatchMode()`) */
  batchCheckboxClick(_id: string, _rowEl: HTMLElement, _ev: MouseEvent) {}

  /** Show the details of a task ("Edit details" in the task menu, a click on a row) */
  selectTask(id: string) {
    this.selectedId = id;
  }

  /** Whether a task is cut to the clipboard and waits to be pasted (shown dimmed) */
  isCut(_id: string): boolean {
    return false;
  }

  /** Tasks that were deleted: drop them from any selection the host keeps */
  forgetTasks(_ids: string[]) {}

  /** The tag a task added here gets besides those it names */
  defaultTag(): string | null {
    return null;
  }

  /** The default list of a new task without a list from its card */
  defaultList(): string | null {
    return this.lastAddList;
  }

  /** Open the "New task" dialog (the "Add task" line hands its text over to it) */
  openAddModal(opts: AddModalOptions) {
    new AddTaskModal(this.app, this.store, {
      dateStr: opts.dateStr,
      defaultList: opts.defaultList ?? this.defaultList(),
      title: opts.title,
      partsOff: opts.partsOff,
      important: opts.important,
      urgent: opts.urgent,
      repeat: opts.repeat,
      status: opts.status,
      onDone: (l) => (this.lastAddList = l),
    }).open();
  }

  // ---------- Details ----------

  /**
   * Close the detail drawer after saving its pending edits: the backdrop, the phone's "‹ Back" button, the swipe gesture,
   * and actions that hide the drawer (turning batch mode on, switching to memos or statistics)
   */
  // @tg: implements:: [[openspec:task-detail#Opening and closing]]
  // @tg: implements:: [[openspec:mobile#Detail drawer on phones]]
  closeDetail() {
    void this.flushPendingEdits().then(() => this.hideDetail());
  }

  // @tg: implements:: [[openspec:main-view#Saving pending edits when leaving]]
  async flushPendingEdits() {
    if (this.pendingDetailFlush) {
      const fn = this.pendingDetailFlush;
      this.pendingDetailFlush = null;
      await fn();
    }
  }

  // ---------- Moving a subtask to a new task ----------

  /**
   * "Move to new task" in a subtask's menu: move it into a new top-level task right below its task, then turn the
   * new task's title into an empty field with the parent's title as placeholder. Enter or leaving the field keeps the
   * task (with the typed title, if any); Escape cancels the whole move (`finishNewTaskDraft`).
   */
  // @tg: implements:: [[openspec:task-rows#Moving a subtask to a new task]]
  async moveToNewTask(subId: string): Promise<void> {
    if (this.newTaskDraft) await this.finishNewTaskDraft(true, "");
    const parent = this.store.parentOf(subId);
    if (!parent) return;
    const placeholder = parent.title;
    const id = await this.store.moveToNewTask(subId);
    if (!id) return;
    this.expanded.add(id);
    this.newTaskDraft = { id, placeholder, text: "", off: new SvelteSet() };
    flushSync();
    const input = this.contentEl.querySelector<HTMLInputElement>(`.qx-task[data-id="${CSS.escape(id)}"] .qx-newtask-input`);
    if (input) {
      input.focus();
      input.scrollIntoView({ block: "nearest" });
    } else {
      // The board doesn't show the new task: keep it as it is
      this.newTaskDraft = null;
      this.store.endMoveToNewTask(id);
    }
  }

  /** Leave the placeholder state of "Move to new task": keep the task (with the typed `title`, read with quick add, if not empty) or cancel the move */
  async finishNewTaskDraft(keep: boolean, title: string): Promise<void> {
    const draft = this.newTaskDraft;
    if (!draft) return;
    this.newTaskDraft = null;
    if (!keep) {
      await this.store.cancelMoveToNewTask(draft.id);
      return;
    }
    this.store.endMoveToNewTask(draft.id);
    await this.store.editTitle(draft.id, title, "", draft.off);
  }

  // ---------- Moving the task whose title is edited ----------

  /** Whether the keys move the rows of this host */
  movesRows(): boolean {
    return false;
  }

  /** Move a task as its key does while it is selected */
  async moveRow(_id: string, _move: InlineMove, _repeat: boolean): Promise<void> {}

  /** Move the task whose title is edited and go on editing: with the typed text, the chips switched off, the selection and the focus */
  // @tg: implements:: [[openspec:task-operations#Moving a task while its title is edited]]
  // @tg: implements:: [[decisions#The edited title belongs to the host]]
  async moveTitleEdit(move: InlineMove, repeat: boolean): Promise<void> {
    const edit = this.titleEdit;
    const field = () => edit?.row.querySelector<HTMLInputElement>(":scope > .qx-task-line .qx-inline-edit");
    const before = field();
    if (!edit || edit.moving || !before) return;
    const { selectionStart, selectionEnd } = before;
    edit.text = before.value;
    edit.moving = true;
    try {
      await this.moveRow(edit.id, move, repeat);
    } finally {
      flushSync();
      edit.moving = false;
      const row = edit.row.isConnected ? edit.row : this.contentEl.querySelector<HTMLElement>(`.qx-task[data-id="${CSS.escape(edit.id)}"]`);
      if (row) edit.row = row;
      // The board doesn't show the task any more: keep what was typed
      else await this.finishTitleEdit(edit.text);
      flushSync();
      const input = row && field();
      if (input) {
        input.focus({ preventScroll: true });
        input.setSelectionRange(selectionStart, selectionEnd);
        input.scrollIntoView({ block: "nearest" });
      }
    }
  }

  /** End editing the title; `title`: save it */
  async finishTitleEdit(title: string | null): Promise<void> {
    const edit = this.titleEdit;
    if (!edit || edit.moving) return;
    this.titleEdit = null;
    const v = title?.trim();
    if (v && v !== this.store.find(edit.id)?.task.title) await this.store.editTitle(edit.id, v, undefined, edit.off);
  }

  // ---------- "Add task" line ----------

  /** The preview chips switched off in the "Add task" field of the card `key` */
  addRowOff(key: string): SvelteSet<QuickAddPart> {
    let off = this.addRowPartsOff.get(key);
    if (!off) this.addRowPartsOff.set(key, (off = new SvelteSet()));
    return off;
  }

  /**
   * Open the "Add task" field of the card `key` (closing any other one), put the focus in it and scroll it into view.
   * Returns false when the card shows no "Add task" line.
   */
  // @tg: implements:: [[openspec:inline-add-row#Opening the field]]
  openAddRow(key: string): boolean {
    this.addRowKey = key;
    flushSync();
    const row = [...this.contentEl.querySelectorAll<HTMLElement>(".qx-addrow")].find((el) => el.dataset.card === key);
    const input = row?.querySelector<HTMLInputElement>(".qx-addrow-input");
    if (!input) {
      this.addRowKey = null;
      return false;
    }
    input.focus();
    input.scrollIntoView({ block: "nearest" });
    return true;
  }

  /** The "Add task" line or field of the card that holds the element, otherwise the first one shown; null on boards without one */
  addTaskLineNear(el: Element | null | undefined): HTMLElement | null {
    // Not the "Add subtask" lines of expanded tasks, which stand before the card's own line
    const line = ".qx-addrow:not(.qx-addrow-sub)";
    return el?.closest(CARD)?.querySelector<HTMLElement>(line) ?? this.contentEl.querySelector<HTMLElement>(line);
  }

  /**
   * Go on from the "Add task" field `key` (in the element `from`) to the subtasks of the task it just added: expand the
   * task and open its "Add subtask" field. A task the board doesn't show is shown above the field until its subtasks are
   * entered. False, with nothing changed, if there is no field to open.
   */
  // @tg: implements:: [[openspec:inline-add-row#Switching between tasks and subtasks]]
  // @tg: implements:: [[openspec:inline-add-row#New task the board does not show]]
  openSubtaskRow(taskId: string, key: string, from: Element | undefined): boolean {
    // Looked up before any update: the element may leave the document
    const card = from?.closest(CARD);
    flushSync();
    // The row in the same card first: a task over several days is shown in several
    const sel = `.qx-task[data-id="${CSS.escape(taskId)}"]`;
    const find = () => card?.querySelector(sel) ?? this.contentEl.querySelector(sel);
    if (!find()) this.newTasks = [...this.newTasks, { id: taskId, key }];
    if (!this.openSubtaskLine(taskId, find)) {
      this.newTasks = this.newTasks.filter((n) => n.id !== taskId);
      this.openAddRow(key);
      return false;
    }
    this.addRowOrigin = { taskId, key };
    return true;
  }

  /** Expand a task and open its "Add subtask" field in the row `find` gives */
  private openSubtaskLine(taskId: string, find: () => Element | null): boolean {
    this.expanded.add(taskId);
    // A task without subtasks shows its line only while the open field is one of its own (see `TaskRow.svelte`)
    this.addRowKey = `sub:${taskId}:`;
    flushSync();
    const line = find()?.querySelector<HTMLElement>(":scope > .qx-sub-addrow > .qx-addrow")?.dataset.card;
    return !!line && this.openAddRow(line);
  }

  /**
   * Carry the open field `from` with its text to another place: one level down, to the subtasks of the open task above it;
   * one level up, to those of the task around its own or to the card's "Add task" field; or to the task (for the "Add task"
   * field: the card) before or after its own. Nothing happens where there is no such place.
   */
  // @tg: implements:: [[openspec:inline-add-row#Moving the field with the keyboard]]
  // @tg: implements:: [[decisions#Carrying the add field]]
  carryAddRow(move: InlineMove, from: HTMLElement, input: HTMLInputElement) {
    const rowKey = from.dataset.card!;
    const own = from.classList.contains("qx-addrow-sub") ? from.closest<HTMLElement>(".qx-task") : null;
    const card = from.closest<HTMLElement>(`${CARD}, .qx-quad-card`) ?? this.contentEl;
    const outerRow = (row: Element) => row.parentElement?.closest<HTMLElement>(".qx-task") ?? null;
    /** The rows of the open tasks right below `outer` (null: the top-level ones) in the card */
    const rows = (outer: HTMLElement | null) =>
      [...(outer ?? card).querySelectorAll<HTMLElement>(".qx-task[data-id]")].filter(
        (row) => outerRow(row) === outer && isOpenStatus(this.store.find(row.dataset.id!)?.task.status)
      );

    let task: HTMLElement | null | undefined;
    let line: string | null | undefined;
    if (move === "in") task = rows(own).at(-1);
    else if (own) {
      const outer = outerRow(own);
      if (move === "out") {
        if (outer) task = outer;
        else line = this.taskRowKey(own.dataset.id!, from);
      } else {
        const level = rows(outer);
        const at = level.indexOf(own);
        task = at < 0 ? null : level[at + (move === "down" ? 1 : -1)];
      }
    } else if (move !== "out") {
      const lines = [...this.contentEl.querySelectorAll<HTMLElement>(".qx-addrow:not(.qx-addrow-sub)")];
      line = lines[lines.indexOf(from) + (move === "down" ? 1 : -1)]?.dataset.card;
    }
    const taskId = task?.dataset.id;
    if (!taskId && !line) return;

    const { selectionStart, selectionEnd } = input;
    const source = own ? `sub:${own.dataset.id}` : rowKey;
    const wasExpanded = !!taskId && this.expanded.has(taskId);
    this.carryAddRowText(source, taskId ? `sub:${taskId}` : line!);
    const find = () => card.querySelector(`.qx-task[data-id="${CSS.escape(taskId!)}"]`);
    if (!(taskId ? this.openSubtaskLine(taskId, find) : this.openAddRow(line!))) {
      this.carryAddRowText(taskId ? `sub:${taskId}` : line!, source);
      this.openAddRow(rowKey);
      return;
    }
    // A task only passed on the way is collapsed again
    const passed = this.addRowExpanded;
    if (own && move !== "in" && passed?.id === own.dataset.id && this.store.find(passed!.id)?.task.children.length === passed!.count) this.expanded.delete(passed!.id);
    if (taskId && !wasExpanded) this.addRowExpanded = { id: taskId, count: this.store.find(taskId)?.task.children.length ?? 0 };
    else if (passed?.id !== taskId) this.addRowExpanded = null;
    const active = this.contentEl.ownerDocument.activeElement;
    if (active instanceof HTMLInputElement && selectionStart !== null) active.setSelectionRange(selectionStart, selectionEnd);
  }

  /** Move the text and the chips switched off from one field to another, whose own text waits until they leave it */
  private carryAddRowText(source: string, target: string) {
    const text = this.addRowDrafts.get(source);
    if (text) {
      const off = [...this.addRowOff(source)];
      this.addRowDrafts.delete(source);
      this.addRowOff(source).clear();
      this.unparkAddRow(source);
      const own = this.addRowDrafts.get(target);
      if (own) this.addRowParked = { key: target, text: own, off: [...this.addRowOff(target)] };
      this.setAddRowText(target, text, off);
    }
  }

  private setAddRowText(key: string, text: string, off: QuickAddPart[]) {
    this.addRowDrafts.set(key, text);
    const parts = this.addRowOff(key);
    parts.clear();
    for (const part of off) parts.add(part);
  }

  /** The text carried to the field `key` is gone: show the field's own again */
  unparkAddRow(key: string) {
    const own = this.addRowParked;
    if (own?.key !== key) return;
    this.addRowParked = null;
    this.setAddRowText(key, own.text, own.off);
  }

  /**
   * Go back from the "Add subtask" field of a task (in the element `from`) to adding top-level tasks: in the field the
   * task was added from, otherwise in that of the card. False, with nothing changed, on boards without "Add task" lines.
   */
  // @tg: implements:: [[openspec:inline-add-row#Switching between tasks and subtasks]]
  openTaskRow(taskId: string, from: Element | undefined): boolean {
    const key = this.taskRowKey(taskId, from);
    if (!key) return false;
    this.addRowOrigin = null;
    return this.openAddRow(key);
  }

  /** The "Add task" field `openTaskRow` goes back to; null on boards without one */
  taskRowKey(taskId: string, from: Element | undefined): string | null {
    const hit = this.store.find(taskId);
    const top = hit ? this.store.topLevelOf(hit.list, hit.task).id : taskId;
    const origin = this.addRowOrigin?.taskId === top ? this.addRowOrigin.key : null;
    const lines = [...this.contentEl.querySelectorAll<HTMLElement>(".qx-addrow")];
    return origin && lines.some((el) => el.dataset.card === origin) ? origin : (this.addTaskLineNear(from)?.dataset.card ?? null);
  }

  // ---------- New tasks the board doesn't show ----------

  /** Whether the board itself shows a row of the task, besides the one kept while its subtasks are entered */
  boardShows(id: string): boolean {
    return [...this.contentEl.querySelectorAll(`.qx-task[data-id="${CSS.escape(id)}"]`)].some((row) => !row.closest(".qx-new-task"));
  }

  /** The subtasks of a new task are entered: it leaves the board, and a notice that leads to it says where it is */
  // @tg: implements:: [[openspec:inline-add-row#Notice for a task the board does not show]]
  finishNewTask(id: string) {
    if (!this.newTasks.some((n) => n.id === id)) return;
    this.newTasks = this.newTasks.filter((n) => n.id !== id);
    if (!this.boardShows(id)) showNewTaskNotice(this, id);
  }

  /** The new task was deleted, or the board shows it now (a subtask matches the search): an open field moves to that row */
  // @tg: implements:: [[openspec:inline-add-row#New task the board does not show]]
  releaseNewTask(id: string, el: Element) {
    const kept = this.newTasks.find((n) => n.id === id);
    if (!kept) return;
    const adding = !!this.addRowKey?.startsWith(`sub:${id}:`);
    this.newTasks = this.newTasks.filter((n) => n !== kept);
    if (adding && this.boardShows(id)) this.openSubtaskRow(id, kept.key, el);
  }

  // ---------- Reading view preferences ----------

  sortMode(): SortMode {
    const m = this.store.getSettings().sortMode;
    return m === "time" || m === "manual" ? m : "smart";
  }

  /** What the "Groups" button in the header groups the task rows by */
  taskGrouping(): TaskGrouping {
    return this.store.getSettings().groupTasks;
  }

  /** The items whose tag is not one of the hidden tags of the settings; for the sidebar group "Tags" and the task rows */
  withoutHiddenTags<T>(items: T[], tagOf: (item: T) => string): T[] {
    const hidden = validHiddenTags(this.store.getSettings().hiddenTags ?? []);
    return hidden.length ? items.filter((item) => !isTagHidden(tagOf(item), hidden)) : items;
  }

  showRowTags(): boolean {
    return this.store.getSettings().showRowTags !== false;
  }

  showRowLists(): boolean {
    return this.store.getSettings().showRowLists !== false;
  }

  showRowDates(): boolean {
    return this.store.getSettings().showRowDates !== false;
  }

  /**
   * How the rows of a card get group headers, or null for no headers. `oneList`: the card holds the tasks of a single
   * list, where headers with the list's name would only repeat it
   */
  // @tg: implements:: [[openspec:list-boards#Grouping by context or list]]
  rowGrouper(oneList = false): RowGrouper<TaskHit> | null {
    const st = this.store.getSettings();
    switch (this.taskGrouping()) {
      case "context":
        return groupByContext(st.contexts || [], tr("view.unassigned"));
      case "list":
        return oneList ? null : GROUP_BY_LIST;
      case "rules":
        return groupByRules(activeGroupingRules(st.groupingRules), tr("view.otherGroup"));
      default:
        return null;
    }
  }

  /** What is chosen in "My contexts" (a context or "Unassigned"), or null; read `rev` to follow changes */
  activeChoice(): ContextChoice | null {
    const st = this.store.getSettings();
    return validChoice(st.activeContext, st.contexts || []);
  }

  /** The chosen context, or null (also while "Unassigned" is chosen) */
  activeContext(): TaskContext | null {
    const choice = this.activeChoice();
    return choice?.kind === "context" ? findContext(this.store.getSettings().contexts, choice.name) : null;
  }

  /** Whether a top-level task passes the choice in "My contexts"; every task does while nothing is chosen */
  inActiveContext(t: TaskNode): boolean {
    return matchesChoice(t, this.activeChoice(), this.store.getSettings().contexts || []);
  }

  sortRows<T extends { task: TaskNode }>(rows: T[]): T[] {
    return smartSort(rows, this.sortMode());
  }

  // ---------- Opening files and links ----------

  openWikiLink(link: string) {
    void this.app.workspace.openLinkText(link, "");
  }

  openFile(path: string) {
    if (!path) return;
    const f = this.app.vault.getAbstractFileByPath(path);
    if (f instanceof TFile) void this.app.workspace.getLeaf(false).openFile(f);
  }

  /** Open a note at a line (0-based), placing the cursor there: a blocker in a note outside the lists; null: just open it */
  // @tg: implements:: [[openspec:task-dependencies#Blockers in the detail drawer]]
  async openNoteAt(path: string, line: number | null) {
    const f = this.app.vault.getAbstractFileByPath(path);
    if (!(f instanceof TFile)) return;
    const leaf = this.app.workspace.getLeaf(false);
    await leaf.openFile(f, line === null ? { active: true } : { active: true, eState: { line } });
    const view = leaf.view;
    if (line !== null && view instanceof MarkdownView && view.getMode() === "source") {
      const pos = { line, ch: 0 };
      view.editor.setCursor(pos);
      view.editor.scrollIntoView({ from: pos, to: pos }, true);
      view.editor.focus();
    }
  }

  /** Open the task's list file, placing the cursor on and scrolling to the task's line */
  // @tg: implements:: [[openspec:task-operations#Locating a task in its file]]
  async openTaskInFile(id: string) {
    const loc = await this.store.locateTask(id);
    if (loc) await this.openNoteAt(loc.path, loc.line);
  }
}
