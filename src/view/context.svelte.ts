// View context: state of the main view (current section, selection, filters, per-board state) plus the
// helpers shared by the sidebar, header, boards and task widgets, which all receive it instead of the view.
// The fields are Svelte state: components that read them update when they change. The task store is
// not reactive (it mutates tasks in place), so every store update bumps `rev`; components that show
// store data or settings read `rev` to recompute.
import { App, MarkdownView, Notice, TFile } from "obsidian";
import { flushSync } from "svelte";
import { SvelteMap, SvelteSet } from "svelte/reactivity";
import { today } from "../parser/dates";
import { tr } from "../i18n";
import { AddTaskModal } from "./modals/addTask";
import type { BatchSelectionScope, BoardLayout, SortMode } from "../settings";
import { TaskNode, TaskStore, smartSort } from "../store";
import { activeGroupingRules, type ActiveGroupingRule } from "../grouping";
import { findContext, inContext, matchesChoice, sortContexts, validChoice, type ContextChoice, type TaskContext } from "../contexts";
import type { Section } from "./sections";
import type { QuadDateFilter, QuickFilter, ViewFilter } from "./filters";
import type { BatchRange } from "./task/batchSelect";
import { compileQuery, parseQuery, queryShowsClosed, withoutErrors, type CompiledQuery, type QueryNode } from "../query";
import { commandHotkey, HEADER_COMMANDS } from "./shortcuts";
import type { Goal } from "../goals";

/** Task rows a board mounts before its first paint after a switch; more than a tall window shows */
export const FIRST_PAINT_ROWS = 40;

/** Batch selection of a view where nothing was selected yet */
const NO_BATCH_IDS: ReadonlySet<string> = new Set();

export class ShixuViewContext {
  readonly app: App;
  /** Root element of the view; everything is rendered into it */
  readonly contentEl: HTMLElement;
  readonly store: TaskStore;
  section: Section = $state("day");
  draggingTaskId: string | null = null;
  /** While a batch selection is dragged (see dragDrop.ts): the tasks it moves, outermost only, in display order */
  draggingGroup: string[] | null = null;
  /** The list being dragged by its sidebar entry or kanban column header (to reorder the lists) */
  draggingListName: string | null = null;
  activeListName: string | null = $state(null);
  readonly collapsedListFolders = new SvelteSet<string>();
  readonly collapsedTagGroups = new SvelteSet<string>();
  railAnchor: { key: string; top: number } | null = null;
  railSearch: Record<"lists" | "tags", { open: boolean; query: string }> = $state({
    lists: { open: false, query: "" },
    tags: { open: false, query: "" },
  });
  query = $state("");
  /** The day relative dates of the search are resolved against; follows the plugin's day rollover */
  queryDay = $state(today());
  /** The search read as a query tree, with an `error` node for every term that cannot be read */
  readonly queryTree: QueryNode = $derived(parseQuery(this.query));
  /** The search without the terms that cannot be read: what the boards filter by */
  readonly searchTree: QueryNode = $derived(withoutErrors(this.queryTree));
  /** The search compiled for matching, again when the text, the day or the contexts change */
  readonly compiledQuery: CompiledQuery = $derived(compileQuery(this.searchTree, this.queryDay, { contexts: this.queryContexts() }));
  /** Whether the search filters anything (an empty box, or a query of problems only, does not) */
  readonly searching: boolean = $derived(this.searchTree.type !== "all");
  /** Whether the search shows closed tasks under "Hide completed": it looks for text or asks for closed tasks */
  readonly searchShowsClosed: boolean = $derived(queryShowsClosed(this.searchTree));
  /** Ids of the tasks the current board shows, reported by the board (`reportBoardTasks`); null for boards without tasks */
  boardTaskIds: ReadonlySet<string> | null = $state.raw(null);
  quickFilter: QuickFilter = $state("all");
  /** Active tag and list filters, in the order they were added (see `filters.ts`) */
  filters: ViewFilter[] = $state([]);
  /** Whether Ctrl/Cmd is held: a click on a tag or list in a task row then adds a negative filter */
  negateHeld = $state(false);
  selectedId: string | null = $state(null);
  detailQuickIndex = $state(0);
  readonly expanded = new SvelteSet<string>();
  readonly expandedDoneSubs = new SvelteSet<string>();
  readonly collapsedGroups = new SvelteSet<string>();
  dayProgressExpanded = $state(false);
  readonly expandedDoneCols = new SvelteSet<string>();
  readonly donePageLimits = new SvelteMap<string, number>();
  statsTrendDays: 14 | 30 = $state(14);
  pendingDetailFlush: (() => Promise<void>) | null = null;
  mobileNavOpen = $state(false);
  /** Whether the sidebar is a drawer (the phone layout), as the header's layout fit last found */
  railDrawer = $state(false);
  mobileSearchOpen = $state(false);
  expandedQuad: string | null = $state(null);
  quadListFilter: string = $state(""); // "" = 全部清单
  quadDateFilter: QuadDateFilter = $state("all");
  quadCustomDate: string = $state("");
  monthCursor = $state.raw(new Date());
  monthSelectedDate: string = $state(today());
  monthOnlyDone = $state(false);
  needScrollMonthToSelected = $state(false);
  needScrollToToday = $state(false); // "My day" / "My week": scroll today's card into view
  needScrollScheduleToNow = $state(false);
  planOffset = $state(0);
  scheduleOffset = $state(0);
  lastAddList: string | null = $state(null);
  /** Card whose "Add task" field is open (see `AddRow.svelte`), e.g. `list:Home` or `day:2026-12-18`; null while none is */
  addRowKey: string | null = $state(null);
  /** Text typed into the "Add task" fields, by card; kept when the focus leaves a field, dropped when the board is left */
  readonly addRowDrafts = new SvelteMap<string, string>();
  /** Add the task of the focused "Add task" field (done: as completed), for Ctrl/Cmd(+Shift)+Enter claimed by the view's Scope */
  addRowSubmit: ((done: boolean) => void) | null = null;
  /** Hand the focused "Add task" field over to the "New task" dialog, for Alt+Enter (Obsidian binds it to "Follow link") */
  addRowHandOver: (() => void) | null = null;
  /**
   * The task "Move to new task" just created, while its row shows the title field in its placeholder state (see
   * `moveToNewTask`): `placeholder` is the parent's title, which the task keeps unless another one is typed
   */
  newTaskDraft: { id: string; placeholder: string } | null = $state(null);
  readonly saveSettings: () => Promise<void>;
  readonly openSettings: () => void;

  // Batch management state
  batchMode = $state(false);
  /** Batch selection of each view, by `batchViewKey()`: kept while switching views, cleared when batch mode ends */
  readonly batchSelections = new SvelteMap<string, SvelteSet<string>>();
  /** Anchor of Shift+click ranges of each view (see `task/batchSelect.ts`) */
  readonly batchRanges = new Map<string, BatchRange>();

  /** Batch selection scope the view last saw in the settings; a change clears the selection (see `refresh`) */
  batchScope: BatchSelectionScope = $state("view");

  /** Whether all views share one batch selection (setting "Batch selection": "All views") */
  get globalBatchSelection(): boolean {
    return this.batchScope === "global";
  }

  /** The view a batch selection belongs to: the section, and for a single list the list; one key for all views in global scope */
  // @tg: implements:: [[openspec:task-rows#Global batch selection]]
  batchViewKey(): string {
    if (this.batchScope === "global") return "global";
    return this.section === "single-list" ? `single-list:${this.activeListName ?? ""}` : this.section;
  }

  /**
   * Batch selection of the current view: the tasks the user checked in it, including ones the board no longer shows
   * (see `batchSelection` in `task/batchSelect.ts` for the ones batch actions apply to). Change it with
   * `batchSelectionForEdit()`.
   */
  // @tg: implements:: [[openspec:task-rows#Batch selection per view]]
  get batchIds(): ReadonlySet<string> {
    return this.batchSelections.get(this.batchViewKey()) ?? NO_BATCH_IDS;
  }

  /**
   * The current view's batch selection, to change it; created on first use. Call it from event handlers, not while
   * rendering: a set created inside a component's derived value would not be tracked by it.
   */
  batchSelectionForEdit(): SvelteSet<string> {
    const key = this.batchViewKey();
    let set = this.batchSelections.get(key);
    if (!set) {
      set = new SvelteSet<string>();
      this.batchSelections.set(key, set);
    }
    return set;
  }

  /** Anchor of Shift+click ranges in the current view */
  get batchRange(): BatchRange | null {
    return this.batchRanges.get(this.batchViewKey()) ?? null;
  }
  set batchRange(range: BatchRange | null) {
    if (range) this.batchRanges.set(this.batchViewKey(), range);
    else this.batchRanges.delete(this.batchViewKey());
  }

  /** A pending cut: the cut tasks and the text the cut put on the clipboard (see `task/clipboard.ts`) */
  cut: { ids: string[]; text: string } | null = null;
  /** Ids of the cut tasks, whose rows are shown dimmed */
  readonly cutIds = new SvelteSet<string>();
  /** The text of the last cut or copy and, per copied task, its list: a pasted copy goes there when the target sets no list */
  lastCopy: { text: string; lists: string[] } | null = null;

  // Memo state
  memoFolder: string | null = $state(null);
  selectedMemo: string | null = $state(null);
  memoQuery = $state("");
  memoPreview = $state(false);
  pendingMemoFlush: (() => Promise<void>) | null = null;

  /** "Save and close" of the current detail drawer (markDone: also mark as completed) */
  detailSaveAndClose: ((markDone: boolean) => void) | null = null;

  /** Bumped on every store update and by refresh(): components showing store data or settings recompute */
  rev = $state(0);

  /**
   * Bumped by refreshHotkeys() when a hotkey bound to one of the commands the header's tooltips name has changed:
   * the tooltips read it to look the hotkeys up again
   */
  hotkeysRev = $state(0);
  private hotkeysKey: string | null = null;

  /**
   * Right after switching boards: task groups mount only the first rows of the board (FIRST_PAINT_ROWS),
   * and the rest once that frame is painted, so the new board shows up without waiting for hundreds of rows
   */
  firstPaint = $state(false);
  private firstPaintToken = 0;

  constructor(
    app: App,
    contentEl: HTMLElement,
    store: TaskStore,
    saveSettings: () => Promise<void>,
    openSettings: () => void
  ) {
    this.app = app;
    this.contentEl = contentEl;
    this.store = store;
    this.saveSettings = saveSettings;
    this.openSettings = openSettings;
    this.batchScope = store.getSettings().batchSelectionScope === "global" ? "global" : "view";
  }

  /** The first tag filtered for, if any; setting it replaces all tag and list filters with that tag (or none) */
  get activeTag(): string | null {
    return this.filters.find((f) => f.kind === "tag" && !f.negated)?.value ?? null;
  }
  set activeTag(tag: string | null) {
    this.filters = tag ? [{ kind: "tag", value: tag, negated: false }] : [];
  }

  setSection(sec: Section) {
    this.deferRowsUntilPainted();
    // Memos and statistics have no detail drawer: close it as its close button would, so it doesn't come back later
    if ((sec === "memos" || sec === "stats") && this.selectedId) this.closeDetail();
    this.section = sec;
    this.addRowKey = null;
    this.addRowDrafts.clear();
    if (sec === "month") this.needScrollMonthToSelected = true;
    if (sec === "day" || sec === "week") this.needScrollToToday = true;
    if (sec === "schedule") this.needScrollScheduleToNow = true;
    this.refresh();
  }

  /**
   * Close the detail drawer after saving its pending edits: the backdrop, the phone's "‹ Back" button, the swipe gesture,
   * and actions that hide the drawer (turning batch mode on, switching to memos or statistics)
   */
  // @tg: implements:: [[openspec:task-detail#Opening and closing]]
  // @tg: implements:: [[openspec:mobile#Detail drawer on phones]]
  closeDetail() {
    void this.flushPendingEdits().then(() => {
      this.selectedId = null;
    });
  }

  /** Save the pending edits of the detail drawer and the memo editor, which stay open and keep saving later edits */
  async savePendingEdits() {
    await this.pendingDetailFlush?.();
    await this.pendingMemoFlush?.();
  }

  // @tg: implements:: [[openspec:main-view#Saving pending edits when leaving]]
  async flushPendingEdits() {
    if (this.pendingDetailFlush) {
      const fn = this.pendingDetailFlush;
      this.pendingDetailFlush = null;
      await fn();
    }
    if (this.pendingMemoFlush) {
      const fn = this.pendingMemoFlush;
      this.pendingMemoFlush = null;
      await fn();
    }
  }

  // @tg: implements:: [[openspec:task-operations#Undo access and scope]]
  async doUndo() {
    const label = await this.store.undo();
    if (label) new Notice(tr("view.undone", { label }));
  }

  // @tg: implements:: [[openspec:main-view#Context defaults for new tasks]] {reviewed: "fp:5579bcdbf2f0"}
  openContextAddModal(overrides?: {
    dateStr?: string;
    timeStr?: string;
    repeat?: string;
    important?: boolean;
    urgent?: boolean;
    defaultList?: string | null;
    title?: string;
    /** Goals chosen at first (the goal card's `+`) */
    goals?: Goal[];
  }) {
    let defaultDate = overrides?.dateStr;
    if (defaultDate === undefined) {
      if (this.section === "day" || this.section === "schedule") defaultDate = today();
      else if (this.section === "month") defaultDate = this.monthSelectedDate;
      else if (this.section === "matrix") {
        if (this.quadDateFilter === "today") defaultDate = today();
        else if (this.quadDateFilter === "custom" && this.quadCustomDate) defaultDate = this.quadCustomDate;
      }
    }
    const defaultList =
      overrides?.defaultList ??
      (this.section === "single-list" ? this.activeListName : null) ??
      (this.section === "matrix" && this.quadListFilter ? this.quadListFilter : null) ??
      this.filterOrLastList();

    new AddTaskModal(this.app, this.store, {
      dateStr: defaultDate,
      timeStr: overrides?.timeStr,
      repeat: overrides?.repeat,
      important: overrides?.important,
      urgent: overrides?.urgent,
      defaultList,
      defaultTag: this.activeTag,
      title: overrides?.title,
      goals: overrides?.goals ?? this.filteredGoals(),
      onDone: (l) => (this.lastAddList = l),
    }).open();
  }

  /** The goals of the positive goal filters, chosen at first in "New task" */
  // @tg: implements:: [[openspec:main-view#Goal filter presets new tasks]]
  filteredGoals(): Goal[] {
    return this.filters
      .filter((f) => f.kind === "goal" && !f.negated)
      .map((f) => this.store.goalByName(f.value))
      .filter((g): g is Goal => !!g);
  }

  /** The list of an active list filter, otherwise the list of the previous new task: the default list of a new task without a list from its card */
  filterOrLastList(): string | null {
    return this.filters.find((f) => f.kind === "list" && !f.negated && this.store.list(f.value))?.value ?? this.lastAddList;
  }

  /**
   * Open the "Add task" field of the card `key` (closing any other one), put the focus in it and scroll it into view.
   * Returns false when the card shows no "Add task" line.
   */
  // @tg: implements:: [[openspec:inline-add-row#Opening the field]]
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
    this.newTaskDraft = { id, placeholder };
    flushSync();
    const input = this.contentEl.querySelector<HTMLInputElement>(`.sx-task[data-id="${CSS.escape(id)}"] .sx-newtask-input`);
    if (input) {
      input.focus();
      input.scrollIntoView({ block: "nearest" });
    } else {
      // The board doesn't show the new task: keep it as it is
      this.newTaskDraft = null;
      this.store.endMoveToNewTask(id);
    }
  }

  /** Leave the placeholder state of "Move to new task": keep the task (titled `title`, if not empty) or cancel the move */
  async finishNewTaskDraft(keep: boolean, title: string): Promise<void> {
    const draft = this.newTaskDraft;
    if (!draft) return;
    this.newTaskDraft = null;
    if (!keep) {
      await this.store.cancelMoveToNewTask(draft.id);
      return;
    }
    this.store.endMoveToNewTask(draft.id);
    const v = title.trim();
    if (v && v !== draft.placeholder) await this.store.update(draft.id, { title: v });
  }

  openAddRow(key: string): boolean {
    this.addRowKey = key;
    flushSync();
    const row = [...this.contentEl.querySelectorAll<HTMLElement>(".sx-addrow")].find((el) => el.dataset.card === key);
    const input = row?.querySelector<HTMLInputElement>(".sx-addrow-input");
    if (!input) {
      this.addRowKey = null;
      return false;
    }
    input.focus();
    input.scrollIntoView({ block: "nearest" });
    return true;
  }

  /** Mount only the rows of the first screen until the next frame is painted (see `firstPaint`) */
  deferRowsUntilPainted() {
    this.firstPaint = true;
    const token = ++this.firstPaintToken;
    const done = () => {
      if (token === this.firstPaintToken) this.firstPaint = false;
    };
    // A timeout queued from requestAnimationFrame runs after that frame is painted
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => setTimeout(done));
    else setTimeout(done);
  }

  /** Show changes to the store or the settings (state fields update the view by themselves) */
  refresh() {
    this.syncBatchScope();
    this.rev++;
  }

  /** Take over a changed "Batch selection" setting: the selections made under the old scope are cleared */
  // @tg: implements:: [[openspec:task-rows#Global batch selection]]
  private syncBatchScope() {
    const scope = this.store.getSettings().batchSelectionScope === "global" ? "global" : "view";
    if (scope === this.batchScope) return;
    for (const set of this.batchSelections.values()) set.clear();
    this.batchSelections.clear();
    this.batchRanges.clear();
    this.batchScope = scope;
  }

  /**
   * Look up the hotkeys of the commands that header tooltips name (HEADER_COMMANDS) again, and redraw those tooltips
   * if one changed. Hotkeys change only in Obsidian's settings window, so the view calls this when it becomes active
   * again and when the pointer or the focus enters the header.
   */
  // @tg: implements:: [[openspec:main-view#Shortcuts in tooltips]]
  refreshHotkeys() {
    const key = JSON.stringify(HEADER_COMMANDS.map((c) => commandHotkey(this.app, c)));
    if (this.hotkeysKey !== null && key !== this.hotkeysKey) this.hotkeysRev++;
    this.hotkeysKey = key;
  }

  /** refresh() and update the DOM right away, for the parts not yet converted to Svelte */
  render() {
    this.refresh();
    flushSync();
  }

  // ---------- Reading view preferences ----------

  hideKey(): "tasks" | "plan" | "month" {
    if (this.section === "month") return "month";
    if (this.section === "day" || this.section === "week") return "plan";
    return "tasks";
  }

  hideDone(): boolean {
    const v = this.store.getSettings().hideDoneByView;
    return !v || v[this.hideKey()] !== false;
  }

  sortMode(): SortMode {
    const m = this.store.getSettings().sortMode;
    return m === "time" || m === "manual" ? m : "smart";
  }

  boardLayout(): BoardLayout {
    return this.store.getSettings().boardLayout === "kanban" ? "kanban" : "list";
  }

  daySpan(): 1 | 3 | 7 {
    const s = this.store.getSettings().daySpan;
    return s === 1 || s === 7 ? s : 3;
  }

  /** Whether the "Groups" toggle in the header is on */
  groupTasks(): boolean {
    return this.store.getSettings().groupTasks === true;
  }

  /** Whether the sidebar is hidden in the desktop layout (see `sidebarShown`) */
  sidebarHidden(): boolean {
    return this.store.getSettings().sidebarHidden === true;
  }

  /** Whether the sidebar is shown: always in the phone layout, where it is a drawer, otherwise unless it is hidden */
  // @tg: implements:: [[openspec:sidebar#Hiding the sidebar]]
  sidebarShown(): boolean {
    return this.railDrawer || !this.sidebarHidden();
  }

  /** Hide the sidebar in the desktop layout, or show it again; the choice is saved */
  // @tg: implements:: [[openspec:sidebar#Hiding the sidebar]]
  async setSidebarHidden(hidden: boolean) {
    this.store.getSettings().sidebarHidden = hidden;
    await this.saveSettings();
    this.refresh();
  }

  showRowTags(): boolean {
    return this.store.getSettings().showRowTags !== false;
  }

  showRowLists(): boolean {
    return this.store.getSettings().showRowLists !== false;
  }

  /** The grouping rules to apply to task groups: none while the "Groups" toggle is off */
  groupingRules(): ActiveGroupingRule[] {
    return this.groupTasks() ? activeGroupingRules(this.store.getSettings().groupingRules) : [];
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

  /** The contexts the search's `context:` looks up; follows changes to them through `rev` */
  queryContexts(): readonly TaskContext[] {
    void this.rev;
    return this.store.getSettings().contexts || [];
  }

  /** Whether a top-level task passes the choice in "My contexts"; every task does while nothing is chosen */
  inActiveContext(t: TaskNode): boolean {
    return matchesChoice(t, this.activeChoice(), this.store.getSettings().contexts || []);
  }

  /** Every tag with its open count inside the chosen context or "Unassigned" (see `TaskStore.allTags`) */
  allTags(): { tag: string; count: number }[] {
    return this.activeChoice() ? this.store.allTags((t) => this.inActiveContext(t)) : this.store.allTags();
  }

  /**
   * The contexts in the order "My contexts" shows them (see `contextSort`), each with its own open top-level task
   * count, which does not depend on what is chosen
   */
  orderedContexts(): { context: TaskContext; open: number }[] {
    const st = this.store.getSettings();
    const contexts = st.contexts || [];
    const open = new Map(contexts.map((c) => [c, this.countOpen((t) => inContext(t, c))]));
    return sortContexts(contexts, st.contextSort ?? "manual", (c) => open.get(c)!).map((context) => ({ context, open: open.get(context)! }));
  }

  /** The number of open top-level tasks that pass `test`, in every list */
  countOpen(test: (t: TaskNode) => boolean): number {
    let open = 0;
    for (const l of this.store.lists) for (const t of l.tasks) if (t.status === " " && test(t)) open++;
    return open;
  }

  /** Choose a context or "Unassigned" (null: nothing); the choice is saved */
  async setActiveContext(choice: ContextChoice | null) {
    const st = this.store.getSettings();
    st.activeContext = validChoice(choice, st.contexts || []);
    await this.saveSettings();
    this.refresh();
  }

  sortRows<T extends { task: TaskNode }>(rows: T[]): T[] {
    return smartSort(rows, this.sortMode());
  }

  openWikiLink(link: string) {
    void this.app.workspace.openLinkText(link, "");
  }

  openFile(path: string) {
    if (!path) return;
    const f = this.app.vault.getAbstractFileByPath(path);
    if (f instanceof TFile) void this.app.workspace.getLeaf(false).openFile(f);
  }

  /** Open the task's list file, placing the cursor on and scrolling to the task's line */
  // @tg: implements:: [[openspec:task-operations#Locating a task in its file]]
  async openTaskInFile(id: string) {
    const loc = await this.store.locateTask(id);
    if (!loc) return;
    const f = this.app.vault.getAbstractFileByPath(loc.path);
    if (!(f instanceof TFile)) return;
    const line = loc.line;
    const leaf = this.app.workspace.getLeaf(false);
    await leaf.openFile(f, line === null ? { active: true } : { active: true, eState: { line } });
    if (line === null) return;
    const view = leaf.view;
    if (view instanceof MarkdownView && view.getMode() === "source") {
      const pos = { line, ch: 0 };
      view.editor.setCursor(pos);
      view.editor.scrollIntoView({ from: pos, to: pos }, true);
      view.editor.focus();
    }
  }
}
