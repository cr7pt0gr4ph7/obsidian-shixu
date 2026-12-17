// Main view v3.0: minimal focused architecture · sidebar with draggable lists + list/kanban modes + green heatmap calendar with scrolling feed + single-column week + stacked multi-day day view + hourly timeline schedule + floating detail drawer
import { ItemView, Scope, MarkdownView, Notice, TFile, WorkspaceLeaf, setIcon } from "obsidian";
import { today } from "../parser/dates";
import { tr } from "../i18n";
import { AddTaskModal } from "./modals/addTask";
import { renderSmartPreview } from "./controls/smartPreview";
import { isImeEvent } from "./utils";
import { renderStatsView } from "../stats";
import type { BoardLayout, SortMode } from "../settings";
import { TaskNode, TaskStore, smartSort } from "../store";
import { Section, SECTIONS } from "./view/sections";
import type { QuadDateFilter, QuickFilter } from "./view/filters";
import { renderMemo } from "./view/boards/memo";
import { buildQuadFilterBar, renderQuadrant } from "./view/boards/quadrant";
import { renderMonthHeatmap } from "./view/boards/month";
import { renderHourlySchedule } from "./view/boards/schedule";
import { renderRepeatBoard } from "./view/boards/repeat";
import { renderMultiDayStack } from "./view/boards/day";
import { renderWeekSingleColumn } from "./view/boards/week";
import { renderFocusedAllList, renderKanbanBoard, renderSingleList } from "./view/boards/list";
import { renderUndatedInbox } from "./view/boards/undated";
import { buildDetail, captureDetailFocus, restoreDetailFocus } from "./view/task/detail";
import { applyRailAnchor, buildRail, buildRailResizer, clampRailWidth } from "./view/rail/rail";
import { captureRailSearchFocus, restoreRailSearchFocus } from "./view/rail/search";
import { buildHeader } from "./view/header/header";
import { buildActiveFilterBanner, buildFilterBar } from "./view/header/filterBar";
import { buildBatchBar } from "./view/header/batchBar";

export const VIEW_TYPE_SHIXU = "shixu-view";

export class ShixuView extends ItemView {
  store: TaskStore;
  section: Section = "day";
  draggingTaskId: string | null = null;
  activeListName: string | null = null;
  collapsedListFolders = new Set<string>();
  collapsedTagGroups = new Set<string>();
  railAnchor: { key: string; top: number } | null = null;
  railSearch: Record<"lists" | "tags", { open: boolean; query: string }> = {
    lists: { open: false, query: "" },
    tags: { open: false, query: "" },
  };
  query = "";
  quickFilter: QuickFilter = "all";
  activeTag: string | null = null;
  selectedId: string | null = null;
  focusList: string | null = null;
  focusSubtaskInput = false;
  detailQuickIndex = 0;
  expanded = new Set<string>();
  expandedDoneSubs = new Set<string>();
  collapsedGroups = new Set<string>();
  dayProgressExpanded = false;
  expandedDoneCols = new Set<string>();
  donePageLimits = new Map<string, number>();
  private statsTrendDays: 14 | 30 = 14;
  private lastRenderedDay: string = today();
  private dayTickTimer: number | null = null;
  pendingDetailFlush: (() => Promise<void>) | null = null;
  mobileNavOpen = false;
  mobileSearchOpen = false;
  expandedQuad: string | null = null;
  quadListFilter: string = ""; // "" = 全部清单
  quadDateFilter: QuadDateFilter = "all";
  quadCustomDate: string = "";
  monthCursor = new Date();
  monthSelectedDate: string = today();
  monthOnlyDone = false;
  needScrollMonthToSelected = false;
  needScrollWeekToToday = false;
  needScrollScheduleToNow = false;
  planOffset = 0;
  scheduleOffset = 0;
  lastAddList: string | null = null;
  saveSettings: () => Promise<void>;
  openSettings: () => void;

  // Batch management state
  batchMode = false;
  batchIds = new Set<string>();

  // Memo state
  memoFolder: string | null = null;
  selectedMemo: string | null = null;
  memoQuery = "";
  memoPreview = false;
  memoRenderToken = 0;
  pendingMemoFlush: (() => Promise<void>) | null = null;

  /** "Save and close" of the current detail drawer (markDone: also mark as completed) */
  detailSaveAndClose: ((markDone: boolean) => void) | null = null;

  private keyHandler = (ev: KeyboardEvent) => this.onGlobalKey(ev);

  constructor(leaf: WorkspaceLeaf, store: TaskStore, saveSettings: () => Promise<void>, openSettings: () => void) {
    super(leaf);
    this.store = store;
    this.saveSettings = saveSettings;
    this.openSettings = openSettings;
    // Ctrl/Cmd+Enter is a default Obsidian hotkey (open link in new tab); the global keymap handles and intercepts it before element listeners;
    // register it in the view's own Scope so that, when focus is inside the detail drawer, the drawer saves and closes
    this.scope = new Scope(this.app.scope);
    const onModEnter = (ev: KeyboardEvent) => {
      if (isImeEvent(ev) || !this.detailSaveAndClose) return;
      const detail = this.contentEl.querySelector(".sx-detail");
      if (!detail || !detail.contains(document.activeElement)) return;
      this.detailSaveAndClose(ev.shiftKey);
      return false;
    };
    this.scope.register(["Mod"], "Enter", onModEnter);
    this.scope.register(["Mod", "Shift"], "Enter", onModEnter);
  }

  getViewType() {
    return VIEW_TYPE_SHIXU;
  }
  getDisplayText() {
    return tr("common.shixu");
  }
  getIcon() {
    return "calendar-check";
  }

  setSection(sec: Section) {
    this.section = sec;
    if (sec === "month") this.needScrollMonthToSelected = true;
    if (sec === "week") this.needScrollWeekToToday = true;
    if (sec === "schedule") this.needScrollScheduleToNow = true;
    this.render();
  }

  async onOpen() {
    this.registerEvent(this.store.on("update", () => this.render()));
    this.contentEl.addEventListener("keydown", this.keyHandler);
    this.contentEl.tabIndex = -1;
    // Obsidian listens for Escape on window: if the current view is not a navigation view (e.g. an editor), it switches to the most recently used note tab,
    // hiding/deactivating this view. Intercept on document (before window): while this view is active, Escape is handled only by this view
    this.registerDomEvent(document, "keydown", (ev) => {
      if (ev.key !== "Escape" || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      if (this.app.workspace.getActiveViewOfType(ShixuView) !== this) return;
      // When no element has focus (e.g. after pressing Escape blurs an input), the key press doesn't pass through contentEl, so hand it to the view here
      if (ev.target === document.body && !ev.defaultPrevented) this.onGlobalKey(ev);
      ev.preventDefault();
    });
    this.lastRenderedDay = today();
    const defSec = this.store.getSettings().defaultSection as Section | undefined;
    if (defSec && SECTIONS.some((x) => x.key === defSec)) {
      this.section = defSec;
    } else {
      this.section = "day";
    }
    if (this.section === "month") this.needScrollMonthToSelected = true;
    if (this.section === "week") this.needScrollWeekToToday = true;
    if (this.section === "schedule") this.needScrollScheduleToNow = true;
    await this.store.load();
    this.render();
    // Prevent day-rollover drift in long-running sessions: every 60 seconds check for a new day to auto-postpone and refresh, and sync the schedule's current-time line
    this.dayTickTimer = window.setInterval(() => {
      const cur = today();
      if (cur !== this.lastRenderedDay) {
        const prevDay = this.lastRenderedDay;
        this.lastRenderedDay = cur;
        if (this.monthSelectedDate === prevDay) this.monthSelectedDate = cur;
        void (async () => {
          if (this.store.getSettings().autoPostpone !== false) {
            await this.store.applyAutoPostpone();
          }
          this.render();
        })();
      } else if (this.section === "schedule" && this.scheduleOffset === 0) {
        const nowLine = this.contentEl.querySelector<HTMLElement>(".sx-tl-nowline");
        if (nowLine) {
          nowLine.style.top = `${Math.round((new Date().getMinutes() / 60) * 100)}%`;
        }
      }
    }, 60000);
  }

  async onClose() {
    this.contentEl.removeEventListener("keydown", this.keyHandler);
    if (this.dayTickTimer !== null) {
      window.clearInterval(this.dayTickTimer);
      this.dayTickTimer = null;
    }
    if (this.pendingDetailFlush) {
      await this.pendingDetailFlush();
      this.pendingDetailFlush = null;
    }
    if (this.pendingMemoFlush) {
      await this.pendingMemoFlush();
      this.pendingMemoFlush = null;
    }
  }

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

  // ---------- Keyboard shortcuts ----------

  private onGlobalKey(ev: KeyboardEvent) {
    const target = ev.target as HTMLElement | null;
    const inInput = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);

    // Memos: Ctrl/Cmd + E toggles between edit and preview
    if (this.section === "memo" && (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "e") {
      ev.preventDefault();
      void (async () => {
        if (this.pendingMemoFlush) await this.pendingMemoFlush();
        this.memoPreview = !this.memoPreview;
        this.render();
      })();
      return;
    }

    if (ev.key === "Escape") {
      // While the tag suggestion list is open, Escape only closes the list
      if (ev.defaultPrevented || target?.classList.contains("is-suggesting")) return;
      if (inInput) {
        target.blur();
      } else if (this.expandedQuad) {
        this.expandedQuad = null;
        this.render();
      } else if (this.batchMode) {
        this.batchMode = false;
        this.batchIds.clear();
        this.render();
      } else if (this.selectedId) {
        void this.flushPendingEdits().then(() => {
          this.selectedId = null;
          this.render();
        });
      } else if (this.query || this.activeTag) {
        this.query = "";
        this.activeTag = null;
        this.render();
      }
      return;
    }

    if (inInput) return;

    if (ev.key === "/" && !ev.ctrlKey && !ev.metaKey) {
      const search = this.contentEl.querySelector<HTMLInputElement>(".sx-search");
      if (search) {
        ev.preventDefault();
        search.focus();
        search.select();
      }
      return;
    }

    if (ev.key.toLowerCase() === "n" && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      ev.preventDefault();
      this.openContextAddModal();
      return;
    }

    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z" && !ev.shiftKey) {
      if (this.store.canUndo) {
        ev.preventDefault();
        void this.doUndo();
      }
      return;
    }

    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      const taskEls = [...this.contentEl.querySelectorAll<HTMLElement>(".sx-task[data-id]")];
      if (!taskEls.length) return;
      ev.preventDefault();
      const idx = this.selectedId ? taskEls.findIndex((el) => el.dataset.id === this.selectedId) : -1;
      const nextIdx = ev.key === "ArrowDown" ? (idx + 1) % taskEls.length : (idx <= 0 ? taskEls.length - 1 : idx - 1);
      this.selectedId = taskEls[nextIdx].dataset.id || null;
      this.render();
      const activeEl = this.contentEl.querySelector(`.sx-task[data-id="${this.selectedId}"]`);
      activeEl?.scrollIntoView({ block: "nearest" });
      return;
    }

    if (ev.key === " " && this.selectedId && target?.tagName !== "BUTTON") {
      ev.preventDefault();
      void this.store.toggle(this.selectedId);
    }
  }

  isCoarsePointer(): boolean {
    return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  }

  /** Bind a swipe-to-close gesture to the mobile drawer (strictly requires horizontal movement to exceed vertical, never interfering with normal vertical scrolling) */
  private bindDrawerSwipeClose(el: HTMLElement, dir: "left" | "right", onClose: () => void) {
    let sx = 0;
    let sy = 0;
    let tracking = false;
    el.addEventListener("touchstart", (ev) => {
      if (ev.touches.length !== 1) return;
      sx = ev.touches[0].clientX;
      sy = ev.touches[0].clientY;
      tracking = true;
    }, { passive: true });
    el.addEventListener("touchend", (ev) => {
      if (!tracking || !ev.changedTouches.length) return;
      tracking = false;
      const dx = ev.changedTouches[0].clientX - sx;
      const dy = ev.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if ((dir === "left" && dx < -65) || (dir === "right" && dx > 65)) {
          onClose();
        }
      }
    }, { passive: true });
  }

  async doUndo() {
    const label = await this.store.undo();
    if (label) new Notice(tr("view.undone", { label }));
  }

  openContextAddModal(overrides?: {
    dateStr?: string;
    timeStr?: string;
    repeat?: string;
    important?: boolean;
    urgent?: boolean;
    defaultList?: string | null;
  }) {
    let defaultDate = overrides?.dateStr;
    if (defaultDate === undefined) {
      if (this.section === "day" || this.section === "schedule") defaultDate = today();
      else if (this.section === "month") defaultDate = this.monthSelectedDate;
      else if (this.section === "quadrant") {
        if (this.quadDateFilter === "today") defaultDate = today();
        else if (this.quadDateFilter === "custom" && this.quadCustomDate) defaultDate = this.quadCustomDate;
      }
    }
    const defaultList =
      overrides?.defaultList ??
      (this.section === "single-list" ? this.activeListName : null) ??
      (this.section === "quadrant" && this.quadListFilter ? this.quadListFilter : null) ??
      this.lastAddList;

    new AddTaskModal(this.app, this.store, {
      dateStr: defaultDate,
      timeStr: overrides?.timeStr,
      repeat: overrides?.repeat,
      important: overrides?.important,
      urgent: overrides?.urgent,
      defaultList,
      defaultTag: this.activeTag,
      onDone: (l) => (this.lastAddList = l),
    }).open();
  }

  // ---------- Saving and restoring scroll positions ----------

  private captureScroll(): {
    boardLeft: number;
    boardTop: number;
    cols: Map<string, number>;
    detailTop: number;
    detailTaskId: string | null;
    detailBodyTop: number;
    memoListTop: number;
    railTop: number;
    railLeft: number
  } {
    const rail = this.contentEl.querySelector<HTMLElement>(".sx-rail");
    const board = this.contentEl.querySelector<HTMLElement>(".sx-board");
    const cols = new Map<string, number>();
    this.contentEl.querySelectorAll<HTMLElement>("[data-scroll-key]").forEach((el) => {
      const k = el.dataset.scrollKey;
      if (k) cols.set(k, el.scrollTop);
    });
    const detail = this.contentEl.querySelector<HTMLElement>(".sx-detail");
    const detailBody = detail?.querySelector<HTMLElement>(".sx-detail-body");
    const memoList = this.contentEl.querySelector<HTMLElement>(".sx-memo-list");
    return {
      boardLeft: board?.scrollLeft || 0,
      boardTop: board?.scrollTop || 0,
      cols,
      detailTop: detail?.scrollTop || 0,
      detailTaskId: detail?.dataset.taskId ?? null,
      detailBodyTop: detailBody?.scrollTop || 0,
      memoListTop: memoList?.scrollTop || 0,
      railTop: rail?.scrollTop || 0,
      railLeft: rail?.scrollLeft || 0,
    };
  }

  private restoreScroll(snap: ReturnType<ShixuView["captureScroll"]>) {
    const board = this.contentEl.querySelector<HTMLElement>(".sx-board");
    if (board) {
      board.scrollLeft = snap.boardLeft;
      board.scrollTop = snap.boardTop;
    }
    this.contentEl.querySelectorAll<HTMLElement>("[data-scroll-key]").forEach((el) => {
      const k = el.dataset.scrollKey;
      if (k && snap.cols.has(k)) el.scrollTop = snap.cols.get(k)!;
    });
    const detail = this.contentEl.querySelector<HTMLElement>(".sx-detail");
    if (detail) detail.scrollTop = snap.detailTop;
    // Keep the scroll position after the detail drawer re-renders (e.g. after adding a tag); start from the top when switching to another task
    const detailBody = detail?.querySelector<HTMLElement>(".sx-detail-body");
    if (detail && detailBody && snap.detailTaskId !== null && detail.dataset.taskId === snap.detailTaskId) {
      detailBody.scrollTop = snap.detailBodyTop;
      // The title/note inputs only resize to their content on the next frame, so restore again then, to avoid the position being clipped by insufficient content height
      window.requestAnimationFrame(() => {
        if (detailBody.isConnected) detailBody.scrollTop = snap.detailBodyTop;
      });
    }
    const memoList = this.contentEl.querySelector<HTMLElement>(".sx-memo-list");
    if (memoList) memoList.scrollTop = snap.memoListTop;
    // Sidebar (collapsing groups, switching lists / tags etc. all redraw it entirely, so its scroll position must be preserved)
    const rail = this.contentEl.querySelector<HTMLElement>(".sx-rail");
    if (rail) {
      rail.scrollTop = snap.railTop;
      rail.scrollLeft = snap.railLeft;
      applyRailAnchor(this, rail);
    }
  }

  // ---------- Main render ----------

  render() {
    const scrollSnap = this.captureScroll();
    const focusSnap = captureDetailFocus(this);
    const focusedRailSearch = captureRailSearchFocus(this);
    const root = this.contentEl;
    root.empty();
    root.classList.add("sx-root");
    if (this.mobileNavOpen) {
      const mBack = root.createDiv("sx-mobile-backdrop");
      mBack.addEventListener("click", () => {
        this.mobileNavOpen = false;
        this.render();
      });
    }
    const railEl = root.createDiv("sx-rail" + (this.mobileNavOpen ? " is-mobile-open" : ""));
    if (this.mobileNavOpen) {
      this.bindDrawerSwipeClose(railEl, "left", () => {
        this.mobileNavOpen = false;
        this.render();
      });
    }
    buildRail(this, railEl);
    root.style.setProperty("--sx-rail-width", `${clampRailWidth(this.store.getSettings().railWidth)}px`);
    buildRailResizer(this, root.createDiv({ cls: "sx-rail-resizer", attr: { title: tr("view.resizeSidebar") } }), railEl);
    restoreRailSearchFocus(this, focusedRailSearch);

    const main = root.createDiv("sx-main");
    buildHeader(this, main.createDiv("sx-header"));

    if (this.section === "list" || this.section === "single-list") {
      buildFilterBar(this, main.createDiv("sx-filterbar"));
    } else if (this.section === "quadrant") {
      buildQuadFilterBar(this, main.createDiv("sx-filterbar sx-quad-filterbar"));
    } else if (this.section !== "memo" && this.section !== "stats" && (this.query || this.activeTag)) {
      buildActiveFilterBanner(this, main.createDiv("sx-filterbar"));
    }

    const body = main.createDiv("sx-body");
    const board = body.createDiv("sx-board");
    this.renderCurrentBoard(board);

    // Floating drawer-style detail panel (doesn't squeeze the main view)
    if (this.selectedId && this.section !== "memo" && this.section !== "stats" && !this.batchMode) {
      const hit = this.store.find(this.selectedId);
      if (hit) {
        const backdrop = body.createDiv("sx-drawer-backdrop");
        backdrop.addEventListener("click", () => {
          void this.flushPendingEdits().then(() => {
            this.selectedId = null;
            this.render();
          });
        });
        const detailEl = body.createDiv("sx-detail");
        detailEl.dataset.taskId = hit.task.id;
        this.bindDrawerSwipeClose(detailEl, "right", () => {
          void this.flushPendingEdits().then(() => {
            this.selectedId = null;
            this.render();
          });
        });
        buildDetail(this, detailEl, hit.list, hit.task);
      } else {
        this.selectedId = null;
      }
    }

    if (this.batchMode && this.section !== "memo" && this.section !== "stats") {
      buildBatchBar(this, main.createDiv("sx-batchbar"));
    }

    this.restoreScroll(scrollSnap);

    // The calendar's selected day only scrolls within the detail feed container, never pushing the heatmap calendar above off screen!
    if (this.section === "month" && this.needScrollMonthToSelected) {
      this.needScrollMonthToSelected = false;
      const stream = board.querySelector<HTMLElement>(".sx-month-stream");
      const targetDay = stream?.querySelector<HTMLElement>(`.sx-month-day-card[data-date="${this.monthSelectedDate}"]`);
      if (stream && targetDay) {
        const top = targetDay.offsetTop - Math.max(0, (stream.clientHeight - targetDay.offsetHeight) / 2);
        stream.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      }
    }
    if (this.section === "week" && this.needScrollWeekToToday) {
      this.needScrollWeekToToday = false;
      const todayCard = board.querySelector(".sx-day-card.is-today");
      if (todayCard) todayCard.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    if (this.section === "schedule" && this.needScrollScheduleToNow) {
      this.needScrollScheduleToNow = false;
      const nowRow = board.querySelector(".sx-tl-row.is-now-hour");
      if (nowRow) nowRow.scrollIntoView({ block: "center", behavior: "smooth" });
    }

    if (this.focusList) {
      const targetName = this.focusList;
      this.focusList = null;
      const col = board.querySelector(`[data-list="${CSS.escape(targetName)}"]`);
      const input = col?.querySelector<HTMLInputElement>(".sx-quickadd input, .sx-addbar input");
      if (input) input.focus();
    }

    if (this.focusSubtaskInput) {
      this.focusSubtaskInput = false;
      const subInput = body.querySelector<HTMLInputElement>(".sx-detail .sx-sub-add");
      if (subInput) subInput.focus();
    }

    restoreDetailFocus(this, focusSnap);
  }

  // ---------- Saving and restoring focus in the detail drawer (the drawer is fully redrawn on data updates; afterwards focus returns to the same control) ----------

  renderCurrentBoard(board: HTMLElement) {
    board.empty();
    board.className = "sx-board";
    switch (this.section) {
      case "list":
        if (this.boardLayout() === "kanban") renderKanbanBoard(this, board);
        else renderFocusedAllList(this, board);
        break;
      case "single-list":
        renderSingleList(this, board);
        break;
      case "undated":
        renderUndatedInbox(this, board);
        break;
      case "repeat":
        renderRepeatBoard(this, board);
        break;
      case "quadrant":
        renderQuadrant(this, board);
        break;
      case "schedule":
        renderHourlySchedule(this, board);
        break;
      case "memo":
        void renderMemo(this, board);
        break;
      case "month":
        renderMonthHeatmap(this, board);
        break;
      case "day":
        renderMultiDayStack(this, board);
        break;
      case "week":
        renderWeekSingleColumn(this, board);
        break;
      case "stats":
        renderStatsView(board, this.store, {
          trendDays: this.statsTrendDays,
          onChangeTrendDays: (d) => {
            this.statsTrendDays = d;
            this.render();
          },
        });
        break;
    }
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

  sortRows<T extends { task: TaskNode }>(rows: T[]): T[] {
    return smartSort(rows, this.sortMode());
  }

  // ---------- Top bar ----------

  // ---------- Filter logic ----------

  // ---------- 1. "All": focused list mode (default) & multi-column kanban mode ----------

  // ---------- 2. "Unscheduled (inbox)": dedicated to collecting undated tasks ----------

  // ---------- 3. "My day": Shiguangxu-style stacked focus feed of upcoming days ----------

  // ---------- 4. "My week": clean single-column vertical layout (no more 7 columns of empty space) ----------

  // ---------- 5. "My month": compact green completion heatmap calendar on the left (no lunar calendar/solar terms) + continuously scrolling detail feed on the right ----------

  // ---------- 6. "Schedule" option B: hourly timeline view (07:00–23:00) ----------

  // ---------- 7. "Quadrants" (supports enlarging a single quadrant to full screen for focus) ----------

  // ---------- 8. "Repeat" view ----------

  // ---------- 9. "Memos" (supports drag-to-categorize + Ctrl/Cmd+E to toggle preview) ----------

  // ---------- Shared task grouping, drag and drop, adding and row rendering ----------

  private async smartAdd(
    raw: string,
    opts: { date?: string; listName?: string; repeat?: string; flags?: { important?: boolean; urgent?: boolean } }
  ) {
    let target = opts.listName || this.store.lists[0]?.name || tr("common.inbox");
    let text = raw;
    const mm = /^([^:：]{1,20})[:：]\s*(.+)$/.exec(raw);
    if (mm && this.store.list(mm[1])) {
      target = mm[1];
      text = mm[2];
    }
    await this.store.addTask(target, text, undefined, {
      due: opts.date || null,
      repeat: opts.repeat || null,
      important: opts.flags?.important,
      urgent: opts.flags?.urgent,
      tags: this.activeTag ? [this.activeTag] : undefined,
    });
  }

  private buildAddBar(
    parent: HTMLElement,
    opts: { date?: string; repeat?: string; flags?: { important?: boolean; urgent?: boolean }; onAdded?: () => void } = {}
  ) {
    const outer = parent.createDiv("sx-addbar-wrap");
    const bar = outer.createDiv("sx-addbar");
    const sel = bar.createEl("select", { cls: "sx-addbar-list" });
    for (const l of this.store.lists) sel.createEl("option", { value: l.name, text: l.name });
    const preferred = this.lastAddList && this.store.list(this.lastAddList) ? this.lastAddList : this.store.lists[0]?.name;
    if (preferred) sel.value = preferred;

    setIcon(bar.createSpan("sx-quickadd-ic"), "plus");
    const input = bar.createEl("input", { type: "text", placeholder: "" });
    const preview = outer.createDiv("sx-smart-preview");
    preview.addClass("sx-hidden");

    input.addEventListener("input", () => renderSmartPreview(preview, input.value));

    const submit = async () => {
      const v = input.value.trim();
      if (!v) return;
      this.lastAddList = sel.value;
      await this.smartAdd(v, { date: opts.date, listName: sel.value, repeat: opts.repeat, flags: opts.flags });
      input.value = "";
      preview.addClass("sx-hidden");
      opts.onAdded?.();
    };

    input.addEventListener("keydown", (ev) => {
      if (isImeEvent(ev)) return;
      if (ev.key === "Enter") {
        ev.preventDefault();
        void submit();
      } else if (ev.key === "Escape") {
        input.blur();
      }
    });

    bar.addEventListener("mousedown", (ev) => {
      if (ev.target === bar) {
        ev.preventDefault();
        input.focus();
      }
    });

    return { input, sel };
  }

  openWikiLink(link: string) {
    void this.app.workspace.openLinkText(link, "");
  }

  // ---------- Floating detail drawer ----------

  openFile(path: string) {
    if (!path) return;
    const f = this.app.vault.getAbstractFileByPath(path);
    if (f instanceof TFile) void this.app.workspace.getLeaf(false).openFile(f);
  }

  /** Open the task's list file, placing the cursor on and scrolling to the task's line */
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
