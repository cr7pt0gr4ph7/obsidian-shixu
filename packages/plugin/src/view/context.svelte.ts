// View context: state of the main view (current section, selection, filters, per-board state) plus the
// helpers shared by the sidebar, header, boards and task widgets, which all receive it instead of the view.
// The fields are Svelte state: components that read them update when they change. The task store is
// not reactive (it mutates tasks in place), so every store update bumps `rev`; components that show
// store data or settings read `rev` to recompute.
import type { QuickAddPart } from "@quiet-tasks/task-parser/quickAdd/parts";
import { App, Menu, Platform, type Notice } from "obsidian";
import { platformChoiceApplies } from "@quiet-tasks/ui-obsidian/platform";
import { DOUBLE_CLICK_MS } from "#obsidian-plugin/view/task/titleClick";
import { flushSync } from "svelte";
import { SvelteMap, SvelteSet } from "svelte/reactivity";
import { today } from "@quiet-tasks/utilities/dates";
import { canonicalRepeat } from "@quiet-tasks/task-parser/text/repeat";
import { statusPreset } from "#obsidian-plugin/view/boards/columns";
import { openListDialog } from "#obsidian-plugin/view/rail/menus";
import { revealRailList } from "#obsidian-plugin/view/rail/rail";
import { tr } from "@quiet-tasks/i18n";
import { AddTaskModal } from "./modals/addTask";
import type { MenuWatch } from "./menuWatch";
import type { BatchSelectionScope, BoardLayout, Grouping, PlanLayout } from "#obsidian-plugin/settings/index";
import { type UndoStep } from "@quiet-tasks/task-store/store";
import { TaskStore } from "#obsidian-plugin/store";
import { TaskNode, type ListInfo } from "@quiet-tasks/task-parser/model";
import { clickContextChoice, contextTagToAdd, inContext, savedChoice, sameContextChoice, sortContexts, type ContextChoice, type ContextFilter, type TaskContext } from "@quiet-tasks/task-views/contexts";
import { isHistorySection, type Section } from "./sections";
import type { DeletedEntry } from "@quiet-tasks/task-store/history/deleted";
import type { LogDay } from "@quiet-tasks/task-store/history/log";
import type { QuadDateFilter, QuickFilter, ViewFilter } from "./filters";
import type { BatchDetails } from "#obsidian-plugin/view/task/batchDraft";
import { batchClick, batchMods, enterBatchWith, entersBatch, inCheckboxArea, menuActsOnBatch, type BatchRange } from "#obsidian-plugin/view/task/batchSelect";
import { clearAllFilters, clickFilter, hasFilter, negateKey } from "./filters";
import { dayReorderTarget, subtaskArea, subtaskDropTarget, taskDrag } from "#obsidian-plugin/view/task/dragDrop";
import { dropHints } from "#obsidian-plugin/view/task/splitRow";
import { moveSelection } from "#obsidian-plugin/view/task/keyMove";
import { indentSelection, unindentSelection } from "#obsidian-plugin/view/task/keyIndent";
import type { InlineMove } from "./inlineKeys";
import { batchTaskMenu } from "#obsidian-plugin/view/task/row";
import { TaskHost, type AddModalOptions, type RowDrag } from "./host.svelte";
import type { FocusTimer } from "#obsidian-plugin/focus/timer";
import { queryFacts } from "#obsidian-plugin/queryFacts";
import { compileQuery, compileListQuery, parseQuery, queryShowsClosed, withoutErrors, type CompiledQuery, type QueryNode } from "@quiet-tasks/task-query";
import { commandHotkey } from "@quiet-tasks/ui-obsidian/shortcuts";
import { fullCommandId, HEADER_COMMANDS } from "./headerCommands";
import type { Goal } from "@quiet-tasks/task-store/goals";
import { periodContaining, type LogSelection, type StatsPeriod } from "@quiet-tasks/task-views/stats";
import type { BlockMove } from "#obsidian-plugin/features/planning/planning";
import type { WhatNowScreen } from "#obsidian-plugin/view/whatnow/screen";
import type { CalendarStore } from "#obsidian-plugin/calendar/store";
import type { DayEvent } from "@quiet-tasks/calendar/days";
import { isCoarsePointer } from "@quiet-tasks/ui-controls/touch";
import { undoLatest, undoThrough } from "./undoNotice";
import { isOpenStatus, type TaskStatus } from "#obsidian-plugin/statuses";

/** How long the row a notice led to is highlighted (ms), as long as its animation (`qx-task-highlight`) */
const HIGHLIGHT_MS = 2400;

/**
 * An open "Fit my day" preview of the Schedule board: the day, the earliest start, and what the user changed. The
 * proposal itself is computed from the task lists each time they change (see `boards/timetable.ts`)
 */
export interface TimetablePreview {
  date: string;
  /** No block starts before this minute (the time the preview was opened on today, 0 on another day) */
  earliest: number;
  /** Blocks the user moved, by task id */
  moves: Record<string, BlockMove>;
  /** Tasks the user removed from the proposal */
  removed: string[];
}

/** Task rows a board mounts before its first paint after a switch; more than a tall window shows */
export const FIRST_PAINT_ROWS = 40;

/** Batch selection of a view where nothing was selected yet */
const NO_BATCH_IDS: ReadonlySet<string> = new Set();

/** Tasks the completed log of "Statistics" shows at first and adds with "Show more" */
export const STATS_LOG_PAGE = 50;

export class QxViewContext extends TaskHost {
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
  readonly compiledQuery: CompiledQuery = $derived(compileQuery(this.searchTree, this.queryDay, { contexts: this.queryContexts(), facts: queryFacts(this.store) }));
  /** Which lists the search finds by themselves, for "Matching lists"; null if it says nothing about lists */
  readonly listQuery = $derived(this.compileForLists(this.searchTree));
  /** The same for the text in the search box of "My lists" */
  readonly railListQuery = $derived(this.compileForLists(withoutErrors(parseQuery(this.railSearch.lists.query))));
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
  /** Collapsed cards and list sections, as `<board>:<day or list>` ("My day" and "My week" each keep their own), and the shelf */
  readonly collapsedGroups = new SvelteSet<string>();
  dayProgressExpanded = $state(false);
  /** The "All day" strip of the timeline shows all chips of every day (kept until the view is reopened) */
  timelineStripExpanded = $state(false);
  readonly expandedDoneCols = new SvelteSet<string>();
  /**
   * Completed groups opened (true) or closed (false) by a click during the current search, by group key. A changed search
   * starts with none; `expandedDoneCols` holds the state without a search
   */
  readonly searchDoneCols: SvelteMap<string, boolean> = $derived.by(() => {
    void this.query;
    return new SvelteMap<string, boolean>();
  });
  readonly donePageLimits = new SvelteMap<string, number>();
  /** "Statistics": the shown period (null: the current month, see `statsShownPeriod`); kept until the view closes */
  statsPeriod: StatsPeriod | null = $state.raw(null);
  statsShowPrevious = $state(false);
  statsIncludeRepeating = $state(true);
  statsYearLayout: "months" | "weeks" = $state("months");
  statsTab: "lists" | "tags" | "contexts" | "weekdays" = $state("lists");
  /** Number of tasks the completed log shows */
  statsLogLimit = $state(STATS_LOG_PAGE);
  /** What a click on a bar, heatmap day or weekday row narrowed the completed log to */
  statsSelection: LogSelection | null = $state.raw(null);
  mobileNavOpen = $state(false);
  /** Whether the sidebar is a drawer (the phone layout), as the header's layout fit last found */
  railDrawer = $state(false);
  mobileSearchOpen = $state(false);
  /** Follows Obsidian's menus while the view is open, for Escape */
  menuWatch: MenuWatch | null = null;
  expandedQuad: string | null = $state(null);
  quadListFilter: string = $state(""); // "" = 全部清单
  quadDateFilter: QuadDateFilter = $state("all");
  quadCustomDate: string = $state("");
  /** The matrix's toggle "Actionable": only tasks that are neither blocked nor waiting */
  quadActionable = $state(false);
  monthCursor = $state.raw(new Date());
  monthSelectedDate: string = $state(today());
  monthOnlyDone = $state(false);
  needScrollMonthToSelected = $state(false);
  needScrollToToday = $state(false); // "My day" / "My week": scroll today's card into view
  needScrollScheduleToNow = $state(false);
  /** Days "My day" and "My week" are shifted from today by ‹ and ›; each board keeps its own */
  // @tg: implements:: [[openspec:planning-boards#Shown day of each board]]
  readonly planOffset: { day: number; week: number } = $state({ day: 0, week: 0 });
  scheduleOffset = $state(0);
  /** Calendar feeds and their events (set by the plugin; null in tests that need none) */
  calendar: CalendarStore | null = $state.raw(null);
  /** The calendar event whose details are open, with the element it was opened from */
  eventDetails: { event: DayEvent; anchor: HTMLElement } | null = $state.raw(null);
  /** Day cards whose event line is expanded (by date; not saved) */
  readonly expandedEventLines = new SvelteSet<string>();
  /** The open "Fit my day" preview of the Schedule board, or null */
  timetable: TimetablePreview | null = $state(null);
  /** The "What now?" screen while it is shown, a layer above the sidebar, the header and the board (see `whatnow/`) */
  whatNow: WhatNowScreen | null = $state(null);
  readonly saveSettings: () => Promise<void>;
  readonly openSettings: (page?: string) => void;

  // Batch management state
  batchMode = $state(false);
  /** Batch selection of each view, by `batchViewKey()`: kept while switching views, cleared when batch mode ends */
  readonly batchSelections = new SvelteMap<string, SvelteSet<string>>();
  /** Anchor of Shift+click ranges of each view (see `task/batchSelect.ts`) */
  readonly batchRanges = new Map<string, BatchRange>();

  /**
   * The open batch details. Setting it to null closes them; changes that were not applied are then offered in
   * `discardNotice`
   */
  batchDetail: BatchDetails | null = $state.raw(null);
  /** The notice that leads back to discarded batch details (see `task/batchDraft.ts`) */
  discardNotice: Notice | null = null;
  /** Bring the view's tab to the front and make it the active one; set by the view */
  reveal: () => Promise<void> = async () => {};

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
  /** Saves the pending edits of the open memo; set by its editor, which takes it away when it closes */
  pendingMemoFlush: (() => Promise<void>) | null = null;



  /**
   * Bumped by refreshHotkeys() when a hotkey bound to one of the commands the header's tooltips name has changed:
   * the tooltips read it to look the hotkeys up again
   */
  hotkeysRev = $state(0);
  private hotkeysKey: string | null = null;

  /** The time of the view's last minute tick (ms): components that depend on the time of day read it to update */
  clock = $state(Date.now());

  /** The date for which the check mark of "Day complete" was shown (drawn or not), so it is drawn at most once a day */
  dayCompleteSeen: string | null = null;

  /** The kept tasks of "Recently deleted" (not expired), oldest first; read anew by `loadHistory` */
  deletedEntries: DeletedEntry[] = $state.raw([]);
  /** The days of the activity log (not expired), oldest first; read by `loadHistory` while "Activity" is shown */
  logDays: LogDay[] = $state.raw([]);
  /** Search of "Recently deleted" and "Activity" */
  historyQuery = $state("");
  /** Search of "Goals", apart from the query of the task boards */
  goalQuery = $state("");
  /** Expanded batch entries of "Activity", by key */
  readonly expandedLogEntries = new SvelteSet<string>();
  private historyToken = 0;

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
    openSettings: (page?: string) => void,
    focus: FocusTimer | null = null
  ) {
    super(app, contentEl, store, focus);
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

  /** The period "Statistics" shows: the chosen one, or the current month until one is chosen */
  // @tg: implements:: [[openspec:statistics-and-reports#Statistics period]]
  statsShownPeriod(): StatsPeriod {
    return this.statsPeriod ?? periodContaining("month", today());
  }

  /** Show another period in "Statistics": the log selection is cleared and the log starts again with its first page */
  // @tg: implements:: [[openspec:statistics-and-reports#Log selection]]
  setStatsPeriod(p: StatsPeriod) {
    this.statsPeriod = p;
    this.statsSelection = null;
    this.statsLogLimit = STATS_LOG_PAGE;
  }

  setSection(sec: Section) {
    // Choosing a section (by a command: the screen covers the sidebar) closes the "What now?" screen
    // @tg: implements:: [[openspec:what-now#Leaving the screen]]
    this.whatNow = null;
    this.deferRowsUntilPainted();
    // Memos and statistics have no detail drawer: close it as its close button would, so it doesn't come back later
    if ((sec === "memos" || sec === "stats") && this.selectedId) this.closeDetail();
    if (sec !== this.section) this.historyQuery = "";
    this.section = sec;
    this.timetable = null;
    this.addRowKey = null;
    this.addRowDrafts.clear();
    this.addRowParked = null;
    for (const off of this.addRowPartsOff.values()) off.clear();
    if (sec === "month") this.needScrollMonthToSelected = true;
    if (sec === "day" || sec === "week") this.needScrollToToday = true;
    if (sec === "schedule") this.needScrollScheduleToNow = true;
    this.refresh();
    if (this.newTasks.length) {
      // Whether the new board shows them: with all its rows
      this.firstPaint = false;
      flushSync();
      for (const n of this.newTasks) this.finishNewTask(n.id);
    }
    void this.loadHistory();
  }

  /**
   * While "Activity" is shown, read the files of its two views: the activity log and the deleted tasks file, both, so that
   * switching shows no empty view first; read anew each time, so changes from outside the plugin show up
   */
  // @tg: implements:: [[openspec:recently-deleted#Deleted tasks file changed outside the plugin]]
  // @tg: implements:: [[openspec:activity-log#Activity section]]
  async loadHistory(): Promise<void> {
    const token = ++this.historyToken;
    if (!isHistorySection(this.section)) return;
    const [deleted, days] = await Promise.all([this.store.deleted.entries(), this.store.activity.days()]);
    if (token !== this.historyToken) return;
    this.deletedEntries = deleted;
    this.logDays = days;
  }

  /** Show the section of a list, and its entry in the sidebar */
  showList(name: string) {
    this.activeListName = name;
    this.setSection("single-list");
    revealRailList(this, name);
  }

  /** Select a task and show it in the detail drawer, expanding its parent tasks (also if "Hide completed" hides it); batch mode stays on */
  // @tg: implements:: [[openspec:plugin-api#Opening the view from a script]]
  showTask(id: string) {
    for (let p = this.store.parentOf(id); p; p = this.store.parentOf(p.id)) this.expanded.add(p.id);
    this.selectedId = id;
  }

  /**
   * Show a task's row in its list: scrolled into view, with the focus, expanded and highlighted for a moment. Filters and
   * the chosen context are removed only if they hide it. A row that still isn't there opens in the detail drawer
   */
  // @tg: implements:: [[openspec:inline-add-row#Notice for a task the board does not show]]
  async revealInList(id: string) {
    const hit = this.store.find(id);
    if (!hit) return;
    const row = () => {
      // Not only the rows of the first screen
      this.firstPaint = false;
      this.render();
      return this.contentEl.querySelector<HTMLElement>(`.qx-task[data-id="${CSS.escape(id)}"]`);
    };
    for (let p = this.store.parentOf(id); p; p = this.store.parentOf(p.id)) this.expanded.add(p.id);
    this.expanded.add(id);
    this.showList(hit.list.name);
    if (!row()) clearAllFilters(this);
    if (!row() && this.chosenContexts().length) await this.setChosenContexts([]);
    const el = row();
    if (!el) return this.showTask(id);
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "center" });
    this.highlightedId = id;
    window.clearTimeout(this.highlightTimer);
    this.highlightTimer = window.setTimeout(() => (this.highlightedId = null), HIGHLIGHT_MS);
  }
  private highlightTimer = 0;

  /** Save the pending edits of the detail drawer and the memo editor, which stay open and keep saving later edits */
  async savePendingEdits() {
    await this.pendingDetailFlush?.();
    await this.pendingMemoFlush?.();
  }

  /** Save the pending edits of the detail drawer and of the memo editor */
  async flushPendingEdits() {
    await super.flushPendingEdits();
    await this.pendingMemoFlush?.();
  }

  // @tg: implements:: [[openspec:task-operations#Undo access and scope]]
  async doUndo() {
    await undoLatest(this.store);
  }

  /** Undo a step of the "Undo" button's list, with every newer one */
  async undoThrough(step: UndoStep) {
    await undoThrough(this.store, step);
  }

  // @tg: implements:: [[openspec:main-view#Context defaults for new tasks]] {reviewed: "fp:5579bcdbf2f0"}
  // @tg: implements:: [[openspec:new-task-dialog#List defaults in the dialog]]
  openContextAddModal(overrides?: {
    dateStr?: string;
    timeStr?: string;
    repeat?: string;
    important?: boolean;
    urgent?: boolean;
    defaultList?: string | null;
    title?: string;
    partsOff?: QuickAddPart[];
    /** The context the task is created for (the context menu's "New task"): it gets one of its tags */
    context?: TaskContext;
    /** Goals chosen at first (the goal card's `+`) */
    goals?: Goal[];
    /** The status of the new task (a status column's `+`) */
    status?: TaskStatus;
    /** "Create as done" is the main button (the "Done" column's `+`) */
    done?: boolean;
  }) {
    let defaultDate = overrides?.dateStr;
    if (defaultDate === undefined) {
      if (this.section === "day" || this.section === "schedule") defaultDate = today();
      else if (this.section === "month") defaultDate = this.monthSelectedDate;
      else if (this.matrixShown()) {
        if (this.quadDateFilter === "today") defaultDate = today();
        else if (this.quadDateFilter === "custom" && this.quadCustomDate) defaultDate = this.quadCustomDate;
      }
    }
    const defaultList =
      overrides?.defaultList ??
      (this.section === "single-list" ? this.activeListName : null) ??
      (this.matrixShown() && this.matrixList() ? this.matrixList() : null) ??
      this.filterOrLastList();
    let contextTag: string | null = null;
    if (overrides?.context) {
      // The list the dialog will choose, whose default tags may already put the task in the context
      const list = (defaultList && this.store.list(defaultList)) || this.store.lists[0];
      const present = [...(this.activeTag ? [this.activeTag] : []), ...(list ? this.store.listDefaults(list.name).tags : [])];
      contextTag = contextTagToAdd(overrides.context, present);
    }

    new AddTaskModal(this.app, this.store, {
      dateStr: defaultDate,
      timeStr: overrides?.timeStr,
      repeat: overrides?.repeat,
      important: overrides?.important,
      urgent: overrides?.urgent,
      defaultList,
      defaultTag: this.activeTag,
      tags: contextTag ? [contextTag] : undefined,
      title: overrides?.title,
      partsOff: overrides?.partsOff,
      status: overrides?.status,
      done: overrides?.done,
      goals: overrides?.goals ?? this.filteredGoals(),
      // A task created in "Unscheduled" stays there: the list's default date is not filled in
      noDate: defaultDate === undefined && this.section === "unscheduled",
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
    super.refresh();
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
    const key = JSON.stringify(HEADER_COMMANDS.map((c) => commandHotkey(this.app, fullCommandId(c))));
    if (this.hotkeysKey !== null && key !== this.hotkeysKey) this.hotkeysRev++;
    this.hotkeysKey = key;
  }

  // ---------- Reading view preferences ----------

  hideKey(): "tasks" | "plan" | "month" {
    if (this.section === "month") return "month";
    if (this.section === "day" || this.section === "week") return "plan";
    return "tasks";
  }

  // @tg: implements:: [[openspec:main-view#Hide completed tasks]]
  hideDone(): boolean {
    // Grouped by status, the "Done" group is always shown
    if (this.statusGrouped()) return false;
    const v = this.store.getSettings().hideDoneByView;
    return !v || v[this.hideKey()] !== false;
  }


  /** The list shown in "single-list" (the first list if the chosen one is gone), else null */
  shownList(): ListInfo | null {
    if (this.section !== "single-list") return null;
    return (this.activeListName && this.store.list(this.activeListName)) || this.store.lists[0] || null;
  }

  /** Layout of "All" or of the shown list (List, Board or Matrix); "list" in every other section */
  // @tg: implements:: [[openspec:list-boards#Layout switch]]
  boardLayout(): BoardLayout {
    if (this.section === "single-list") {
      const l = this.shownList();
      const layout = l ? this.store.listLayoutOf(l.name).layout : "list";
      return layout === "board" ? "kanban" : layout;
    }
    if (this.section !== "all") return "list";
    const v = this.store.getSettings().boardLayout;
    return v === "kanban" || v === "matrix" ? v : "list";
  }

  /**
   * How the List or Board layout of "All" or of the shown list groups its tasks; null in the Matrix layout and in other
   * sections. Each layout keeps its own grouping: "All" groups by list in both, a list by list in List and by status in
   * Board, until the user switches
   */
  // @tg: implements:: [[openspec:list-boards#Grouping choice]]
  grouping(): Grouping | null {
    const layout = this.boardLayout();
    if (layout === "matrix" || (this.section !== "all" && this.section !== "single-list")) return null;
    if (this.section === "single-list") {
      const l = this.shownList();
      if (!l) return "list";
      const saved = this.store.listLayoutOf(l.name);
      return layout === "kanban" ? saved.boardGrouping : saved.listGrouping;
    }
    const st = this.store.getSettings();
    return (layout === "kanban" ? st.allBoardGrouping : st.allListGrouping) === "status" ? "status" : "list";
  }

  /** Whether "All" or a list groups its tasks by status type (in the List or the Board layout) */
  statusGrouped(): boolean {
    return this.grouping() === "status";
  }

  movesRows(): boolean {
    return true;
  }

  async moveRow(id: string, move: InlineMove, repeat: boolean): Promise<void> {
    if (move === "in") await indentSelection(this, id);
    else if (move === "out") await unindentSelection(this, id);
    else await moveSelection(this, move === "down" ? 1 : -1, { id, repeat });
  }

  /** Whether the matrix is shown: the section "Matrix", or "All" or a list in the Matrix layout */
  matrixShown(): boolean {
    return this.section === "matrix" || ((this.section === "all" || this.section === "single-list") && this.boardLayout() === "matrix");
  }

  /** The only list the matrix shows: the shown list in its Matrix layout, else the matrix's list filter ("" for all) */
  matrixList(): string {
    if (this.section === "single-list") return this.shownList()?.name ?? "";
    return this.quadListFilter && this.store.list(this.quadListFilter) ? this.quadListFilter : "";
  }

  /** Layout of the shown planning board ("My day" or "My week"); "list" for every other section */
  // @tg: implements:: [[openspec:planning-boards#Planning board layouts]]
  planLayout(): PlanLayout {
    const st = this.store.getSettings();
    const v = this.section === "day" ? st.dayLayout : this.section === "week" ? st.weekLayout : "list";
    return v === "board" ? "board" : "list";
  }

  /** Whether the shown section is "My day" or "My week" in the board layout (the timeline) */
  planBoard(): boolean {
    return this.planLayout() === "board";
  }

  daySpan(): 1 | 3 | 7 {
    const s = this.store.getSettings().daySpan;
    return s === 1 || s === 7 ? s : 3;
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


  private compileForLists(tree: QueryNode) {
    return compileListQuery(tree, this.queryDay, { contexts: this.queryContexts(), facts: queryFacts(this.store) });
  }

  /** The contexts the search's `context:` looks up; follows changes to them through `rev` */
  queryContexts(): readonly TaskContext[] {
    void this.rev;
    return this.store.getSettings().contexts || [];
  }

  /** Every tag with its open count inside the chosen context or "Unassigned" (see `TaskStore.allTags`) */
  allTags(): { tag: string; count: number }[] {
    return this.chosenContexts().length ? this.store.allTags((t) => this.inActiveContext(t)) : this.store.allTags();
  }

  /** The open tasks and subtasks with each tag, inside the chosen context or "Unassigned" (see `TaskStore.openTasksByTag`) */
  openTasksByTag(): Map<string, TaskNode[]> {
    return this.chosenContexts().length ? this.store.openTasksByTag((t) => this.inActiveContext(t)) : this.store.openTasksByTag();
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
    for (const l of this.store.lists) for (const t of l.tasks) if (isOpenStatus(t.status) && test(t)) open++;
    return open;
  }

  /** Choose these entries of "My contexts" (none: nothing); the choice is saved */
  async setChosenContexts(chosen: ContextFilter[]) {
    this.store.getSettings().activeContext = savedChoice(chosen);
    await this.saveSettings();
    this.refresh();
  }

  /**
   * A click on an entry of "My contexts": show only its tasks, or everything again if it is the only one chosen. With
   * Shift its tasks are shown too, with Ctrl/Cmd they are hidden; the same click again takes that back
   */
  // @tg: implements:: [[openspec:contexts#Choosing a context]]
  // @tg: implements:: [[openspec:contexts#Several and excluded contexts]]
  async clickContext(ev: MouseEvent, choice: ContextChoice) {
    const negated = negateKey(ev);
    await this.setChosenContexts(clickContextChoice(this.chosenContexts(), { ...choice, negated }, ev.shiftKey || negated));
  }

  /** Add an entry of "My contexts" to the chosen ones, or take it out if it is chosen like this already */
  async toggleContextFilter(f: ContextFilter) {
    await this.setChosenContexts(clickContextChoice(this.chosenContexts(), f, true));
  }

  /** A click on the pill or chip of an entry: take it out if it is chosen, shown or hidden; otherwise choose only it */
  async clickContextPill(choice: ContextChoice) {
    const chosen = this.chosenContexts();
    const rest = chosen.filter((f) => !sameContextChoice(f, choice));
    await this.setChosenContexts(rest.length < chosen.length ? rest : [{ ...choice, negated: false }]);
  }

  // ---------- Row host ----------

  /** Shift+N opens an "Add task" field of this view (see keyboard.ts) */
  hasAddRowKey(): boolean {
    return true;
  }

  isBatchMode(): boolean {
    return this.batchMode;
  }

  inBatch(id: string): boolean {
    return this.batchIds.has(id);
  }

  rowQuery(): string {
    return this.query;
  }

  tagsClickable(): boolean {
    return true;
  }

  negating(): boolean {
    return this.negateHeld;
  }

  // @tg: implements:: [[openspec:main-view#List filter]]
  // @tg: implements:: [[openspec:main-view#Filtering from a task row]]
  filterBy(ev: MouseEvent, kind: ViewFilter["kind"], value: string) {
    clickFilter(this, { kind, value, negated: negateKey(ev) }, ev.shiftKey);
  }

  hasFilter(f: ViewFilter): boolean {
    return hasFilter(this, f);
  }

  toggleFilter(f: ViewFilter) {
    clickFilter(this, f, true);
  }

  editList(name: string) {
    openListDialog(this, name);
  }

  /** As the `+` of the row's quadrant, status group or repeat column presets it; days come with the row */
  // @tg: implements:: [[openspec:task-rows#List name menu]]
  newTaskPreset(t: TaskNode): AddModalOptions {
    if (this.matrixShown()) return { important: t.important, urgent: t.urgent };
    if (this.section === "recurring") return { dateStr: today(), repeat: canonicalRepeat(t.repeat) ?? t.repeat ?? undefined };
    if (this.section === "all" && this.statusGrouped()) return { status: statusPreset(t) };
    return {};
  }

  // Ctrl may have been pressed while another window had the focus: take it from the pointer
  trackNegate(ev: MouseEvent) {
    this.negateHeld = negateKey(ev);
  }

  /** Whether the board mixes tasks of all lists: its rows name the list after the tags, and the header has the lists button */
  // @tg: implements:: [[openspec:main-view#List filter]] {confidence: partial}
  rowsNameLists(): boolean {
    // "All" mixes its lists in the Matrix layout and grouped by status
    if (this.section === "all") return this.matrixShown() || this.statusGrouped();
    switch (this.section) {
      case "day":
      case "week":
      case "month":
      case "matrix":
      case "recurring":
      case "waiting":
        return true;
      default:
        return false;
    }
  }

  // @tg: implements:: [[openspec:planning-boards#Shelved tasks in the schedule]]
  marksShelved(): boolean {
    return this.section === "schedule";
  }

  showListName(): boolean {
    return this.rowsNameLists() && this.showRowLists();
  }

  /** In My day and My week, top-level tasks can be put on the shelf (the "Shelved tasks" card) and taken off it again */
  shelfOffered(): boolean {
    // The "What now?" screen offers the task menu a row has in "My day"
    return this.section === "day" || this.section === "week" || !!this.whatNow;
  }

  /** Swipes on task rows: on touch devices with "Swipe actions" on, not in batch mode */
  // @tg: implements:: [[openspec:mobile#Where swipes apply]] {confidence: partial}
  // @tg: implements:: [[decisions#Swipes follow the pointer, not the width]]
  swipesOn(): boolean {
    return isCoarsePointer() && this.store.getSettings().swipeActions !== false && !this.batchMode;
  }

  private drag: RowDrag | null = null;
  rowDrag(): RowDrag {
    this.drag ??= {
      task: (id, inlineDropList) => taskDrag(this, id, inlineDropList),
      subtaskArea: (id) => subtaskArea(this, id),
      dayReorder: (id, dayIds, date) => dayReorderTarget(this, id, dayIds, date),
      subtaskDrop: (id, isSubtask, placesTopLevel) => subtaskDropTarget(this, id, isSubtask, placesTopLevel),
      dropHints: (id, placesTopLevel) => dropHints(this, id, placesTopLevel),
    };
    return this.drag;
  }

  batchMenu(id: string) {
    if (this.whatNow) return null;
    return menuActsOnBatch(this, id) ? batchTaskMenu(this) : null;
  }

  // @tg: implements:: [[openspec:task-rows#Batch mode]] {reviewed: "fp:3fd30a8ba6b0"}
  // @tg: implements:: [[openspec:task-rows#Batch range selection]] {reviewed: "fp:3fd30a8ba6b0"}
  rowClick(id: string, rowEl: HTMLElement, ev: MouseEvent) {
    // In batch mode a click in the square area around the checkbox counts as a click on the checkbox: it always
    // toggles, even with the "Click selects a single task in batch mode" setting
    if (this.batchMode) {
      const lineEl = rowEl.querySelector<HTMLElement>(":scope > .qx-task-line");
      const box = lineEl?.querySelector<HTMLElement>(":scope > .qx-batch-chk");
      batchClick(this, id, rowEl, batchMods(ev, !!lineEl && !!box && inCheckboxArea(lineEl, box, ev.clientX, ev.clientY)));
      return;
    }
    if (entersBatch(ev)) {
      enterBatchWith(this, id, rowEl, batchMods(ev));
      return;
    }
    const last = this.lastRowClick;
    this.lastRowClick = { id, at: ev.timeStamp };
    // Not every touchscreen counts taps in `detail`
    const second = last?.id === id && (ev.detail >= 2 || ev.timeStamp - last.at <= DOUBLE_CLICK_MS);
    if (second) this.selectedId = id;
    else this.selectOnBoard(id);
  }
  private lastRowClick: { id: string; at: number } | null = null;

  /** On the board of a device where a double-click opens the details; clicks in "What now?" and batch mode have meanings of their own */
  // @tg: implements:: [[openspec:task-rows#Opening details by double-click]]
  // @tg: implements:: [[openspec:settings#Working with tasks]] {confidence: partial}
  clickSelectsOnly(): boolean {
    return !this.batchMode && !this.whatNow && platformChoiceApplies(this.store.getSettings().doubleClickOpensDetails, Platform.isMobile);
  }

  /** Select a task on the board (a click, ↑ and ↓, pasting): its details show too, unless clicks only select and none are open */
  selectOnBoard(id: string) {
    if (this.clickSelectsOnly() && !this.detailId) this.selectOnly(id);
    else this.selectedId = id;
  }

  /** The details of one task and of the batch selection share one place: opening those of a task closes the others */
  get selectedId(): string | null {
    return super.selectedId;
  }
  set selectedId(id: string | null) {
    super.selectedId = id;
    if (id) this.batchDetail = null;
  }

  /** Where clicks only select, the task stays selected when its details close */
  // @tg: implements:: [[openspec:task-detail#Opening and closing]]
  hideDetail() {
    if (this.selectedId && this.clickSelectsOnly()) this.selectOnly(this.selectedId);
    else super.hideDetail();
  }

  /**
   * The selected task as the target of keys and commands: none if only its row would show that it is selected, and the
   * board has no such row (another section, a filter, a collapsed card)
   */
  targetId(): string | null {
    const id = this.selectedId;
    if (!id || this.detailId) return id;
    const at = `[data-id="${CSS.escape(id)}"]`;
    return this.contentEl.querySelector(`.qx-task${at}, .qx-tl-event${at}, .qx-tlb-item${at}`) ? id : null;
  }

  // @tg: implements:: [[openspec:task-rows#Batch selection of subtasks]]
  batchCheckboxClick(id: string, rowEl: HTMLElement, ev: MouseEvent) {
    batchClick(this, id, rowEl, batchMods(ev, true));
  }

  /** A deleted task, and its subtasks, drop out of every view's batch selection */
  isCut(id: string): boolean {
    return this.cutIds.has(id);
  }

  forgetTasks(ids: string[]) {
    for (const set of this.batchSelections.values()) for (const id of ids) set.delete(id);
  }

  defaultTag(): string | null {
    return this.activeTag;
  }

  defaultList(): string | null {
    return this.filterOrLastList();
  }

  openAddModal(opts: AddModalOptions) {
    this.openContextAddModal(opts);
  }
}
