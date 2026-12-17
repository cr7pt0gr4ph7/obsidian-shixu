// Main view v3.0: minimal focused architecture · sidebar with draggable lists + list/kanban modes + green heatmap calendar with scrolling feed + single-column week + stacked multi-day day view + hourly timeline schedule + floating detail drawer
import { ItemView, Scope, MarkdownView, Menu, Notice, TFile, WorkspaceLeaf, setIcon } from "obsidian";
import { addDays, fmtDate, fmtMonth, overdueDays, parseDateOrToday, today } from "../parser/dates";
import { tr } from "../i18n";
import { AddTaskModal } from "./modals/addTask";
import { ListAppearanceModal } from "./modals/appearance";
import { renderSmartPreview } from "./controls/smartPreview";
import { isImeEvent } from "./utils";
import { buildDailyMarkdownReport, buildMonthlyMarkdownReport, renderStatsView } from "../stats";
import type { BoardLayout, SortMode } from "../settings";
import { TaskNode, TaskStore, smartSort, taskCoversDate } from "../store";
import { Section, SECTIONS } from "./view/sections";
import { QuadDateFilter, QUICK_FILTERS, QuickFilter } from "./view/filters";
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
  private mobileSearchOpen = false;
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

  private async doUndo() {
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
    this.buildHeader(main.createDiv("sx-header"));

    if (this.section === "list" || this.section === "single-list") {
      this.buildFilterBar(main.createDiv("sx-filterbar"));
    } else if (this.section === "quadrant") {
      buildQuadFilterBar(this, main.createDiv("sx-filterbar sx-quad-filterbar"));
    } else if (this.section !== "memo" && this.section !== "stats" && (this.query || this.activeTag)) {
      this.buildActiveFilterBanner(main.createDiv("sx-filterbar"));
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
      this.buildBatchBar(main.createDiv("sx-batchbar"));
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

  private renderCurrentBoard(board: HTMLElement) {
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

  /**
   * Adds the "+" button of a section header and a right-click menu on the header
   * with a "New task" item, both running `onAdd`.
   * With `resetOrder` (day cards), the menu also gets a "Reset manual order" item,
   * disabled when no task of the day has an order field, and an icon button for it
   * is shown left of "+" while there are manually ordered tasks.
   */
  addSectionAddButton(
    head: HTMLElement,
    title: string,
    onAdd: () => void,
    resetOrder?: { enabled: boolean; onReset: () => void }
  ) {
    if (resetOrder?.enabled) {
      const resetBtn = head.createEl("button", { cls: "sx-sec-add-btn sx-reset-order-btn", title: tr("view.resetManualOrder") });
      setIcon(resetBtn, "rotate-ccw");
      resetBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        resetOrder.onReset();
      });
    }
    const btn = head.createEl("button", { cls: "sx-sec-add-btn", title });
    setIcon(btn, "plus");
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      onAdd();
    });
    head.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const menu = new Menu();
      menu.addItem((m) => m.setTitle(tr("common.newTask")).setIcon("plus").onClick(onAdd));
      if (resetOrder) {
        menu.addItem((m) => {
          m.setTitle(tr("view.resetManualOrder")).setIcon("rotate-ccw").setDisabled(!resetOrder.enabled).onClick(() => {
            if (resetOrder.enabled) resetOrder.onReset();
          });
          // MenuItem has no tooltip API; its element is the undocumented `dom` property
          const dom = (m as unknown as { dom?: HTMLElement }).dom;
          if (dom && !resetOrder.enabled) {
            dom.addClass("sx-menu-item-hint");
            dom.title = tr("view.noManuallyOrderedTasks");
          }
        });
      }
      menu.showAtMouseEvent(ev);
    });
  }

  // ---------- Reading view preferences ----------

  private hideKey(): "tasks" | "plan" | "month" {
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

  private boardLayout(): BoardLayout {
    return this.store.getSettings().boardLayout === "kanban" ? "kanban" : "list";
  }

  daySpan(): 1 | 3 | 7 {
    const s = this.store.getSettings().daySpan;
    return s === 1 || s === 7 ? s : 3;
  }

  sortRows<T extends { task: TaskNode }>(rows: T[]): T[] {
    return smartSort(rows, this.sortMode());
  }

  private sortLabel(): string {
    const m = this.sortMode();
    return m === "smart" ? tr("common.priorityFirst") : m === "time" ? tr("common.dateFirst") : tr("common.manual");
  }

  // ---------- Top bar ----------

  /** Mobile "···" overflow menu: tuck rarely used secondary actions neatly into a native menu, so the mobile top bar is always a single clean row! */
  private openMobileMoreMenu(ev: MouseEvent) {
    const menu = new Menu();

    if (this.section === "day") {
      menu.addItem((m) => m.setTitle(tr("common.previousDay")).setIcon("chevron-left").onClick(() => { this.planOffset -= 1; this.render(); }));
      menu.addItem((m) => m.setTitle(tr("common.backToToday")).setIcon("sun").onClick(() => { this.planOffset = 0; this.render(); }));
      menu.addItem((m) => m.setTitle(tr("common.nextDay")).setIcon("chevron-right").onClick(() => { this.planOffset += 1; this.render(); }));
      menu.addSeparator();
      for (const sp of [1, 3, 7] as const) {
        const lbl = sp === 1 ? tr("common.todayOnly") : tr("view.daySpan", { sp });
        menu.addItem((m) =>
          m.setTitle((this.daySpan() === sp ? "✓ " : "") + lbl).onClick(async () => {
            this.store.getSettings().daySpan = sp;
            await this.saveSettings();
            this.render();
          })
        );
      }
      menu.addSeparator();
      menu.addItem((m) => m.setTitle(tr("common.copyDailyReport")).setIcon("copy").onClick(async () => {
        try { await navigator.clipboard.writeText(buildDailyMarkdownReport(this.store)); new Notice(tr("view.dailyReportCopied")); } catch (e) { console.debug(e); }
      }));
    } else if (this.section === "week") {
      menu.addItem((m) => m.setTitle(tr("view.previousWeek")).setIcon("chevron-left").onClick(() => { this.planOffset -= 7; this.render(); }));
      menu.addItem((m) => m.setTitle(tr("view.backToThisWeek")).setIcon("calendar-days").onClick(() => { this.planOffset = 0; this.render(); }));
      menu.addItem((m) => m.setTitle(tr("view.nextWeekMenu")).setIcon("chevron-right").onClick(() => { this.planOffset += 7; this.render(); }));
    } else if (this.section === "month") {
      const y = this.monthCursor.getFullYear();
      const mIdx = this.monthCursor.getMonth();
      menu.addItem((m) => m.setTitle(tr("view.previousMonth")).setIcon("chevron-left").onClick(() => {
        this.monthCursor = new Date(y, mIdx - 1, 1); this.monthSelectedDate = fmtDate(this.monthCursor); this.needScrollMonthToSelected = true; this.render();
      }));
      menu.addItem((m) => m.setTitle(tr("view.backToThisMonth")).setIcon("calendar").onClick(() => {
        const d = new Date(); this.monthCursor = new Date(d.getFullYear(), d.getMonth(), 1); this.monthSelectedDate = today(); this.needScrollMonthToSelected = true; this.render();
      }));
      menu.addItem((m) => m.setTitle(tr("view.nextMonthMenu")).setIcon("chevron-right").onClick(() => {
        this.monthCursor = new Date(y, mIdx + 1, 1); this.monthSelectedDate = fmtDate(this.monthCursor); this.needScrollMonthToSelected = true; this.render();
      }));
      menu.addSeparator();
      menu.addItem((m) => m.setTitle(this.monthOnlyDone ? tr("view.completedOnlyChecked") : tr("view.completedOnlyMenu")).onClick(() => {
        this.monthOnlyDone = !this.monthOnlyDone; this.render();
      }));
      menu.addItem((m) => m.setTitle(tr("view.copyMonthlyReport")).setIcon("copy").onClick(async () => {
        try { await navigator.clipboard.writeText(buildMonthlyMarkdownReport(this.store, y, mIdx)); new Notice(tr("view.monthlyReportCopied")); } catch (e) { console.debug(e); }
      }));
    } else if (this.section === "schedule") {
      menu.addItem((m) => m.setTitle(tr("common.previousDay")).setIcon("chevron-left").onClick(() => { this.scheduleOffset -= 1; this.render(); }));
      menu.addItem((m) => m.setTitle(tr("common.backToToday")).setIcon("clock").onClick(() => { this.scheduleOffset = 0; this.render(); }));
      menu.addItem((m) => m.setTitle(tr("common.nextDay")).setIcon("chevron-right").onClick(() => { this.scheduleOffset += 1; this.render(); }));
    }

    if (this.section !== "month" && this.section !== "memo" && this.section !== "stats") {
      menu.addSeparator();
      menu.addItem((m) => m.setTitle(this.hideDone() ? tr("view.showCompleted") : tr("common.hideCompleted")).setIcon("eye").onClick(async () => {
        const st = this.store.getSettings();
        st.hideDoneByView = st.hideDoneByView || { tasks: true, plan: true, month: false };
        st.hideDoneByView[this.hideKey()] = !this.hideDone();
        await this.saveSettings();
        this.render();
      }));
      if (this.section !== "schedule") {
        menu.addItem((m) => m.setTitle(tr("view.changeSortCurrent", { sort: this.sortLabel() })).setIcon("arrow-up-down").onClick(async () => {
          const st = this.store.getSettings();
          const cur = this.sortMode();
          st.sortMode = cur === "smart" ? "time" : cur === "time" ? "manual" : "smart";
          await this.saveSettings();
          this.render();
        }));
        menu.addItem((m) => m.setTitle(this.batchMode ? tr("view.exitBatchMode") : tr("view.batchEdit")).setIcon("check-square").onClick(() => {
          this.batchMode = !this.batchMode;
          this.batchIds.clear();
          this.render();
        }));
      }
    }

    if (this.store.canUndo) {
      menu.addSeparator();
      menu.addItem((m) => m.setTitle(tr("view.undoLabel", { lastUndoLabel: this.store.lastUndoLabel })).setIcon("undo-2").onClick(() => void this.doUndo()));
    }
    menu.showAtMouseEvent(ev);
  }

  private buildHeader(el: HTMLElement) {
    const titleWrap = el.createDiv("sx-title-wrap");
    const menuBtn = titleWrap.createEl("button", { cls: "sx-mobile-menu-btn", title: tr("view.menu") });
    setIcon(menuBtn, "menu");
    menuBtn.addEventListener("click", () => {
      this.mobileNavOpen = !this.mobileNavOpen;
      this.render();
    });
    if (this.section === "single-list" && this.activeListName) {
      const l = this.store.list(this.activeListName);
      if (l) {
        const ic = titleWrap.createSpan("sx-list-ic c-" + this.store.colorOf(l.name));
        setIcon(ic, this.store.iconOf(l.name));
        ic.title = tr("view.changeIconColor");
        ic.addEventListener("click", () => new ListAppearanceModal(this.app, this.store, l.name).open());
        titleWrap.createDiv("sx-title").setText(l.name);
      } else {
        titleWrap.createDiv("sx-title").setText(tr("view.listTitle"));
      }
    } else {
      const s = SECTIONS.find((x) => x.key === this.section);
      titleWrap.createDiv("sx-title").setText(s ? s.label : tr("common.shixu"));
    }

    const nav = el.createDiv("sx-nav");
    const navBtn = (label: string, fn: () => void, titleTip?: string) => {
      const b = nav.createEl("button", { cls: "sx-btn", text: label });
      if (titleTip) b.title = titleTip;
      b.addEventListener("click", () => {
        fn();
        this.render();
      });
    };

    if (this.section === "list") {
      const layout = this.boardLayout();
      const sw = nav.createEl("button", { cls: "sx-btn", title: tr("view.switchBetweenListAndBoard") });
      setIcon(sw.createSpan("sx-btn-ic"), layout === "list" ? "columns" : "list");
      sw.createSpan().setText(layout === "list" ? tr("view.board") : tr("view.listLayout"));
      sw.addEventListener("click", () => {
      void (async () => {
        this.store.getSettings().boardLayout = layout === "list" ? "kanban" : "list";
        await this.saveSettings();
        this.render();

      })();
    });
    }

    if (this.section === "month") {
      const y = this.monthCursor.getFullYear();
      const m = this.monthCursor.getMonth();
      titleWrap.querySelector(".sx-title")?.setText(fmtMonth(y, m));
      navBtn("‹", () => {
        this.monthCursor = new Date(y, m - 1, 1);
        this.monthSelectedDate = fmtDate(this.monthCursor);
        this.needScrollMonthToSelected = true;
      });
      navBtn(tr("common.thisMonth"), () => {
        const d = new Date();
        this.monthCursor = new Date(d.getFullYear(), d.getMonth(), 1);
        this.monthSelectedDate = today();
        this.needScrollMonthToSelected = true;
      });
      navBtn("›", () => {
        this.monthCursor = new Date(y, m + 1, 1);
        this.monthSelectedDate = fmtDate(this.monthCursor);
        this.needScrollMonthToSelected = true;
      });
      const mRep = nav.createEl("button", { cls: "sx-btn", title: tr("view.copyMonthlyReportMarkdown") });
      setIcon(mRep.createSpan("sx-btn-ic"), "copy");
      mRep.createSpan().setText(tr("view.monthlyReportButton"));
      mRep.addEventListener("click", () => {
      void (async () => {
        try {
          await navigator.clipboard.writeText(buildMonthlyMarkdownReport(this.store, y, m));
          new Notice(tr("view.reportForCopiedToClipboard", { month: fmtMonth(y, m) }));
        } catch {
          new Notice(tr("view.monthlyReportGenerated"));
        }

      })();
    });
    }

    if (this.section === "day") {
      navBtn("‹", () => (this.planOffset -= 1));
      navBtn(tr("common.today"), () => (this.planOffset = 0));
      navBtn("›", () => (this.planOffset += 1));

      const spanWrap = nav.createDiv("sx-seg-group");
      for (const sp of [1, 3, 7] as const) {
        const b = spanWrap.createEl("button", {
          cls: "sx-seg-btn" + (this.daySpan() === sp ? " is-on" : ""),
          text: sp === 1 ? tr("common.todayOnly") : tr("view.daySpan", { sp }),
        });
        b.addEventListener("click", () => {
      void (async () => {
          this.store.getSettings().daySpan = sp;
          await this.saveSettings();
          this.render();

      })();
    });
      }

      const repBtn = nav.createEl("button", { cls: "sx-btn", title: tr("common.copyDailyReport") });
      setIcon(repBtn.createSpan("sx-btn-ic"), "copy");
      repBtn.createSpan().setText(tr("view.dailyReportButton"));
      repBtn.addEventListener("click", () => {
      void (async () => {
        try {
          await navigator.clipboard.writeText(buildDailyMarkdownReport(this.store));
          new Notice(tr("common.dailyReportCopiedToClipboard"));
        } catch {
          new Notice(tr("common.dailyReportGenerated"));
        }

      })();
    });
    }

    if (this.section === "week") {
      navBtn("‹", () => (this.planOffset -= 7));
      navBtn(tr("common.thisWeek"), () => (this.planOffset = 0));
      navBtn("›", () => (this.planOffset += 7));
    }

    if (this.section === "schedule") {
      navBtn("‹", () => (this.scheduleOffset -= 1));
      navBtn(tr("common.today"), () => (this.scheduleOffset = 0));
      navBtn("›", () => (this.scheduleOffset += 1));
    }

    const isTaskView = this.section !== "memo" && this.section !== "stats";

    if (isTaskView) {
      if (this.section !== "schedule") {
        const sb = nav.createEl("button", { cls: "sx-btn sx-sort" });
        setIcon(sb.createSpan("sx-btn-ic"), "arrow-up-down");
        sb.createSpan().setText(this.sortLabel());
        sb.addEventListener("click", () => {
      void (async () => {
          const st = this.store.getSettings();
          const cur = this.sortMode();
          st.sortMode = cur === "smart" ? "time" : cur === "time" ? "manual" : "smart";
          await this.saveSettings();
          this.render();

      })();
    });
      }

      if (this.section !== "month" && this.section !== "schedule") {
        const batchBtn = nav.createEl("button", { cls: "sx-btn" + (this.batchMode ? " is-active-btn" : "") });
        setIcon(batchBtn.createSpan("sx-btn-ic"), "check-square");
        batchBtn.createSpan().setText(this.batchMode ? tr("view.exitBatch") : tr("view.batch"));
        batchBtn.addEventListener("click", () => {
          this.batchMode = !this.batchMode;
          this.batchIds.clear();
          this.render();
        });
      }

      if (this.store.canUndo) {
        const undoBtn = nav.createEl("button", { cls: "sx-btn sx-undo-btn", title: this.store.lastUndoLabel });
        setIcon(undoBtn.createSpan("sx-btn-ic"), "undo-2");
        undoBtn.createSpan().setText(tr("view.undo"));
        undoBtn.addEventListener("click", () => void this.doUndo());
      }
    }

    const right = el.createDiv("sx-header-right");

    if (isTaskView) {
      const mSearchBtn = right.createEl("button", {
        cls: "sx-mobile-search-btn" + (this.mobileSearchOpen || this.query ? " is-on" : ""),
        title: tr("view.search"),
      });
      setIcon(mSearchBtn, "search");
      mSearchBtn.addEventListener("click", () => {
        this.mobileSearchOpen = !this.mobileSearchOpen;
        this.render();
        if (this.mobileSearchOpen) {
          const inp = this.contentEl.querySelector<HTMLInputElement>(".sx-search");
          inp?.focus();
        }
      });

      this.buildSearchBox(right, this.query, (val) => {
        this.query = val;
        const board = this.contentEl.querySelector<HTMLElement>(".sx-board");
        if (board) this.renderCurrentBoard(board);
      });

      if (this.section === "month") {
        const onlyDone = right.createEl("label", { cls: "sx-toggle" });
        const cb = onlyDone.createEl("input", { type: "checkbox" });
        cb.checked = this.monthOnlyDone;
        cb.addEventListener("change", () => {
          this.monthOnlyDone = cb.checked;
          this.render();
        });
        onlyDone.createSpan().setText(tr("view.completedOnly"));
      } else {
        const hide = right.createEl("label", { cls: "sx-toggle" });
        const cb = hide.createEl("input", { type: "checkbox" });
        cb.checked = this.hideDone();
        cb.addEventListener("change", () => {
      void (async () => {
          const st = this.store.getSettings();
          st.hideDoneByView = st.hideDoneByView || { tasks: true, plan: true, month: false };
          st.hideDoneByView[this.hideKey()] = cb.checked;
          await this.saveSettings();
          this.render();

      })();
    });
        hide.createSpan().setText(tr("common.hideCompleted"));
      }

      const mMoreBtn = right.createEl("button", { cls: "sx-mobile-more-btn", title: tr("view.moreOptions") });
      setIcon(mMoreBtn, "ellipsis");
      mMoreBtn.addEventListener("click", (ev) => this.openMobileMoreMenu(ev as MouseEvent));

      const hdrAdd = right.createEl("button", { cls: "sx-header-add", title: tr("view.newTaskN") });
      setIcon(hdrAdd, "plus");
      hdrAdd.addEventListener("click", () => this.openContextAddModal());
    } else if (this.section === "memo") {
      this.buildSearchBox(right, this.memoQuery, (val) => {
        this.memoQuery = val;
        const board = this.contentEl.querySelector<HTMLElement>(".sx-board");
        if (board) void renderMemo(this, board);
      });
    }
  }

  buildSearchBox(parent: HTMLElement, initial: string, onChange: (v: string) => void): { wrap: HTMLElement; input: HTMLInputElement } {
    const wrap = parent.createDiv("sx-search-wrap" + (this.mobileSearchOpen || initial ? " is-mobile-open" : ""));
    setIcon(wrap.createSpan("sx-search-ic"), "search");
    const input = wrap.createEl("input", { cls: "sx-search", type: "text", placeholder: "" });
    input.value = initial;
    const clearBtn = wrap.createEl("button", { cls: "sx-search-clear", text: "×", title: tr("view.clear") });
    clearBtn.toggleClass("sx-hidden", !initial);

    input.addEventListener("input", () => {
      const v = input.value.trim();
      clearBtn.toggleClass("sx-hidden", !v);
      onChange(v);
    });
    clearBtn.addEventListener("click", () => {
      input.value = "";
      clearBtn.addClass("sx-hidden");
      onChange("");
      input.focus();
    });
    wrap.addEventListener("mousedown", (ev) => {
      if (ev.target === wrap) {
        ev.preventDefault();
        input.focus();
      }
    });
    return { wrap, input };
  }

  private buildFilterBar(el: HTMLElement) {
    const current: QuickFilter = this.quickFilter === "favorites" && this.section !== "list" ? "all" : this.quickFilter;
    for (const f of QUICK_FILTERS) {
      // The "Favorites" list filter only makes sense in the "All" view
      if (f.key === "favorites" && this.section !== "list") continue;
      const pill = el.createEl("button", {
        cls: "sx-filter-pill" + (current === f.key && !this.activeTag ? " is-active" : ""),
        text: f.label,
      });
      pill.addEventListener("click", () => {
        this.quickFilter = f.key;
        this.activeTag = null;
        this.render();
      });
    }

    const tags = this.store.allTags().slice(0, 8);
    if (tags.length) {
      el.createSpan("sx-filter-sep");
      for (const item of tags) {
        const pill = el.createEl("button", {
          cls: "sx-filter-pill sx-filter-tag" + (this.activeTag === item.tag ? " is-active" : ""),
          text: `#${item.tag}`,
        });
        pill.addEventListener("click", () => {
          this.activeTag = this.activeTag === item.tag ? null : item.tag;
          this.render();
        });
      }
    }
  }

  private buildActiveFilterBanner(el: HTMLElement) {
    if (this.activeTag) {
      const p = el.createEl("button", { cls: "sx-filter-pill sx-filter-tag is-active", text: `#${this.activeTag} ×` });
      p.addEventListener("click", () => {
        this.activeTag = null;
        this.render();
      });
    }
    if (this.query) {
      const p = el.createEl("button", { cls: "sx-filter-pill is-active", text: tr("view.queryPill", { query: this.query }) });
      p.addEventListener("click", () => {
        this.query = "";
        this.render();
      });
    }
  }

  syncBatchDom() {
    this.contentEl.querySelectorAll<HTMLElement>(".sx-task[data-id]").forEach((el) => {
      const id = el.dataset.id || "";
      const on = this.batchIds.has(id);
      el.classList.toggle("is-selected", on);
      const cb = el.querySelector<HTMLInputElement>(".sx-batch-chk");
      if (cb) cb.checked = on;
    });
    const bar = this.contentEl.querySelector<HTMLElement>(".sx-batchbar");
    if (bar) {
      bar.empty();
      this.buildBatchBar(bar);
    }
  }

  private buildBatchBar(el: HTMLElement) {
    const ids = [...this.batchIds];
    el.createSpan("sx-batch-count").setText(tr("view.selectedCount", { n: ids.length }));

    const acts = el.createDiv("sx-batch-acts");
    const run = async (fn: () => Promise<number>, msg: (n: number) => string) => {
      if (!ids.length) return;
      const n = await fn();
      this.batchIds.clear();
      this.batchMode = false;
      if (n > 0) new Notice(msg(n));
    };

    acts.createEl("button", { cls: "sx-btn-primary sx-btn-xs", text: tr("common.complete") }).addEventListener("click", () =>
      void run(() => this.store.batchComplete(ids), (n) => tr("view.completedTasks", { count: n }))
    );
    acts.createEl("button", { cls: "sx-btn sx-btn-xs", text: tr("common.today") }).addEventListener("click", () =>
      void run(() => this.store.batchPostpone(ids, today()), (n) => tr("view.movedTasksToToday", { count: n }))
    );
    acts.createEl("button", { cls: "sx-btn sx-btn-xs", text: tr("common.tomorrow") }).addEventListener("click", () =>
      void run(() => this.store.batchPostpone(ids, fmtDate(addDays(parseDateOrToday(today()), 1))), (n) => tr("view.movedTasksToTomorrow", { count: n }))
    );

    const moveSel = acts.createEl("select", { cls: "sx-btn sx-btn-xs" });
    moveSel.createEl("option", { value: "", text: tr("view.moveTo") });
    for (const l of this.store.lists) moveSel.createEl("option", { value: l.name, text: l.name });
    moveSel.addEventListener("change", () => {
      if (!moveSel.value) return;
      const target = moveSel.value;
      void run(() => this.store.batchMove(ids, target), (n) => tr("view.movedTasksTo", { count: n, target }));
    });

    acts.createEl("button", { cls: "sx-btn sx-btn-xs sx-btn-danger", text: tr("common.delete") }).addEventListener("click", () =>
      void run(() => this.store.batchDelete(ids), (n) => tr("view.deletedTasks", { count: n }))
    );
  }

  // ---------- Filter logic ----------

  private hasTagDeep(t: TaskNode, tag: string): boolean {
    if ((t.tags || []).includes(tag)) return true;
    return t.children.some((c) => this.hasTagDeep(c, tag));
  }

  matchesQuery(t: TaskNode, listName?: string): boolean {
    if (this.activeTag && !this.hasTagDeep(t, this.activeTag)) return false;
    if (!this.query) return true;
    const q = this.query.toLowerCase();
    if (listName && listName.toLowerCase().includes(q)) return true;
    if (t.title.toLowerCase().includes(q)) return true;
    if ((t.tags || []).some((tag) => ("#" + tag).toLowerCase().includes(q))) return true;
    if (t.note.some((n) => n.toLowerCase().includes(q))) return true;
    return t.children.some((c) => this.matchesQuery(c, listName));
  }

  matchesQuickFilter(t: TaskNode): boolean {
    if ((this.section !== "list" && this.section !== "single-list") || this.quickFilter === "all") return true;
    const now = today();
    switch (this.quickFilter) {
      case "important":
        return t.important;
      case "urgent":
        return t.urgent;
      case "today":
        return taskCoversDate(t, now);
      case "overdue":
        return (t.postponed > 0 || overdueDays(t.due, now) > 0) && t.status === " ";
      case "repeat":
        return !!t.repeat;
      default:
        return true;
    }
  }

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
