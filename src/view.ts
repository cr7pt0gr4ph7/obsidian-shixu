// Main view v3.0: minimal focused architecture · sidebar with draggable lists + list/kanban modes + green heatmap calendar with scrolling feed + single-column week + stacked multi-day day view + hourly timeline schedule + floating detail drawer
import { ItemView, Scope, MarkdownView, Menu, MenuItem, Notice, TFile, TFolder, WorkspaceLeaf, normalizePath, setIcon } from "obsidian";
import { WEEKDAYS, addDays, canonicalRepeat, diffDays, fmtDate, fmtMonth, fmtMonthDay, humanDate, humanRepeat, overdueDays, pad, parseDate, parseDateOrToday, today } from "./parser/dates";
import { lang, tr } from "./i18n";
import { AddTaskModal } from "./ui/modals/addTask";
import { ListAppearanceModal } from "./ui/modals/appearance";
import { ConfirmModal } from "./ui/modals/confirm";
import { createPillLabel, initPillGroup, syncPillGroup } from "./ui/controls/pills";
import { initToolbarGroup } from "./ui/controls/toolbar";
import { renderSmartPreview } from "./ui/controls/smartPreview";
import { autoSizeTextarea } from "./ui/controls/textarea";
import { isImeEvent } from "./ui/utils";
import { TextPromptModal } from "./ui/modals/prompt";
import { buildDailyMarkdownReport, buildMonthlyMarkdownReport, renderStatsView } from "./stats";
import { BoardLayout, DEFAULT_SETTINGS, RailGroupKey, SortMode } from "./settings";
import { ListInfo, TaskNode, TaskStore, getFolder, isRootFolder, smartSort, sortByDayOrder, taskCoversDate } from "./store";
import { TagSuggest } from "./suggest";
import { isValidTag } from "./tags";

export const VIEW_TYPE_SHIXU = "shixu-view";

/** Internal key for the memo root folder category (also compatible with legacy subfolders named "未分类") */
const UNCATEGORIZED = "未分类";

type QuadDateFilter = "all" | "today" | "week" | "month" | "overdue" | "dated" | "undated" | "custom";
interface SubmenuCapableItem { setSubmenu?: () => Menu; }

export type Section = "list" | "single-list" | "quadrant" | "schedule" | "undated" | "repeat" | "memo" | "day" | "week" | "month" | "stats";
type QuickFilter = "all" | "favorites" | "important" | "urgent" | "today" | "overdue" | "repeat";

const SECTIONS: { key: Section; label: string; group: string; icon: string }[] = [
  { key: "list", label: tr("common.all"), group: tr("common.tasks"), icon: "inbox" },
  { key: "quadrant", label: tr("common.matrix"), group: tr("common.tasks"), icon: "layout-grid" },
  { key: "schedule", label: tr("common.schedule"), group: tr("common.tasks"), icon: "clock" },
  { key: "undated", label: tr("common.unscheduled"), group: tr("common.tasks"), icon: "archive" },
  { key: "repeat", label: tr("common.recurring"), group: tr("common.tasks"), icon: "repeat" },
  { key: "memo", label: tr("common.memos"), group: tr("view.notes"), icon: "sticky-note" },
  { key: "day", label: tr("common.myDay"), group: tr("common.planning"), icon: "sun" },
  { key: "week", label: tr("common.myWeek"), group: tr("common.planning"), icon: "calendar-days" },
  { key: "month", label: tr("common.myMonth"), group: tr("common.planning"), icon: "calendar" },
  { key: "stats", label: tr("common.statistics"), group: tr("view.insights"), icon: "bar-chart-3" },
];

const QUICK_FILTERS: { key: QuickFilter; label: string }[] = [
  { key: "all", label: tr("common.all") },
  { key: "today", label: tr("common.today") },
  { key: "overdue", label: tr("common.postponed") },
  { key: "important", label: tr("common.important") },
  { key: "urgent", label: tr("common.urgent") },
  { key: "repeat", label: tr("common.recurring") },
  { key: "favorites", label: tr("common.favorites") },
];

function renderLinkedText(container: HTMLElement, text: string, onOpenLink: (link: string) => void) {
  container.empty();
  const re = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  let lastIdx = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > lastIdx) container.appendText(text.slice(lastIdx, m.index));
    const target = m[1].trim();
    const display = (m[2] || m[1]).trim();
    const a = container.createSpan("sx-wikilink");
    a.setText(display);
    a.title = target;
    a.addEventListener("click", (ev) => {
      ev.stopPropagation();
      onOpenLink(target);
    });
    lastIdx = m.index + m[0].length;
  }
  if (lastIdx < text.length) container.appendText(text.slice(lastIdx));
}

function renderMarkdownPreview(container: HTMLElement, md: string) {
  container.empty();
  const lines = md.split(/\r?\n/);
  let inCode = false;
  let codeLines: string[] = [];

  const appendInline = (el: HTMLElement, text: string) => {
    const re = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      if (m.index > last) el.appendText(text.slice(last, m.index));
      const tok = m[0];
      if (tok.startsWith("`")) el.createEl("code", { text: tok.slice(1, -1) });
      else if (tok.startsWith("**")) el.createEl("strong", { text: tok.slice(2, -2) });
      else el.createEl("em", { text: tok.slice(1, -1) });
      last = m.index + tok.length;
    }
    if (last < text.length) el.appendText(text.slice(last));
  };

  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        inCode = false;
        container.createEl("pre").createEl("code", { text: codeLines.join("\n") });
      }
      continue;
    }
    if (inCode) {
      codeLines.push(line);
      continue;
    }
    if (!line.trim()) {
      container.createDiv("sx-md-sp");
      continue;
    }
    const hm = /^(#{1,4})\s+(.+)$/.exec(line);
    if (hm) {
      const h = container.createEl(`h${hm[1].length}` as keyof HTMLElementTagNameMap);
      appendInline(h, hm[2]);
      continue;
    }
    if (/^>\s?/.test(line)) {
      const bq = container.createEl("blockquote");
      appendInline(bq, line.replace(/^>\s?/, ""));
      continue;
    }
    const tm = /^\s*-\s+\[([ xX])\]\s+(.+)$/.exec(line);
    if (tm) {
      const row = container.createDiv("sx-md-check" + (tm[1] !== " " ? " is-done" : ""));
      row.createSpan("sx-md-box").setText(tm[1] !== " " ? "☑" : "☐");
      const sp = row.createSpan();
      appendInline(sp, tm[2]);
      continue;
    }
    const lm = /^\s*[-*]\s+(.+)$/.exec(line);
    if (lm) {
      const row = container.createDiv("sx-md-li");
      row.createSpan("sx-md-bullet").setText("•");
      const sp = row.createSpan();
      appendInline(sp, lm[1]);
      continue;
    }
    const p = container.createEl("p");
    appendInline(p, line);
  }
}

export class ShixuView extends ItemView {
  private store: TaskStore;
  private section: Section = "day";
  private draggingTaskId: string | null = null;
  private activeListName: string | null = null;
  private collapsedListFolders = new Set<string>();
  private collapsedTagGroups = new Set<string>();
  private railAnchor: { key: string; top: number } | null = null;
  private railSearch: Record<"lists" | "tags", { open: boolean; query: string }> = {
    lists: { open: false, query: "" },
    tags: { open: false, query: "" },
  };
  private query = "";
  private quickFilter: QuickFilter = "all";
  private activeTag: string | null = null;
  private selectedId: string | null = null;
  private focusList: string | null = null;
  private focusSubtaskInput = false;
  private detailQuickIndex = 0;
  private expanded = new Set<string>();
  private expandedDoneSubs = new Set<string>();
  private collapsedGroups = new Set<string>();
  private dayProgressExpanded = false;
  private expandedDoneCols = new Set<string>();
  private donePageLimits = new Map<string, number>();
  private statsTrendDays: 14 | 30 = 14;
  private lastRenderedDay: string = today();
  private dayTickTimer: number | null = null;
  private pendingDetailFlush: (() => Promise<void>) | null = null;
  private mobileNavOpen = false;
  private mobileSearchOpen = false;
  private expandedQuad: string | null = null;
  private quadListFilter: string = ""; // "" = 全部清单
  private quadDateFilter: QuadDateFilter = "all";
  private quadCustomDate: string = "";
  private monthCursor = new Date();
  private monthSelectedDate: string = today();
  private monthOnlyDone = false;
  private needScrollMonthToSelected = false;
  private needScrollWeekToToday = false;
  private needScrollScheduleToNow = false;
  private planOffset = 0;
  private scheduleOffset = 0;
  private lastAddList: string | null = null;
  private saveSettings: () => Promise<void>;
  private openSettings: () => void;

  // Batch management state
  private batchMode = false;
  private batchIds = new Set<string>();

  // Memo state
  private memoFolder: string | null = null;
  private selectedMemo: string | null = null;
  private memoQuery = "";
  private memoPreview = false;
  private memoRenderToken = 0;
  private pendingMemoFlush: (() => Promise<void>) | null = null;

  /** "Save and close" of the current detail drawer (markDone: also mark as completed) */
  private detailSaveAndClose: ((markDone: boolean) => void) | null = null;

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

  private async flushPendingEdits() {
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

  private isCoarsePointer(): boolean {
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

  private openContextAddModal(overrides?: {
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
      this.applyRailAnchor(rail);
    }
  }

  /**
   * Record the current screen position of an entry in the sidebar (subsequent redraws keep it in place).
   * Only recorded when the sidebar is currently scrollable (has a scrollbar); otherwise the entry moves naturally with the content.
   */
  private anchorRailRow(row: HTMLElement | null) {
    const key = row?.dataset.railKey;
    const rail = row?.closest<HTMLElement>(".sx-rail");
    const scrollable = !!rail && rail.scrollHeight > rail.clientHeight;
    this.railAnchor = row && key && scrollable ? { key, top: row.getBoundingClientRect().top } : null;
  }

  /** After the height of "My favorites" changes, adjust the sidebar scroll so the recorded entry keeps its original screen position; if the entry no longer exists, keep the original scroll position */
  private applyRailAnchor(rail: HTMLElement) {
    const anchor = this.railAnchor;
    if (!anchor) return;
    this.railAnchor = null;
    const row = Array.from(rail.querySelectorAll<HTMLElement>("[data-rail-key]")).find((r) => r.dataset.railKey === anchor.key);
    if (row) rail.scrollTop += row.getBoundingClientRect().top - anchor.top;
  }

  /** Returns the sidebar entry if the menu was triggered from one, otherwise (e.g. the menu of a board column header) null */
  private railRowOf(ev: MouseEvent): HTMLElement | null {
    const target = ev.target instanceof HTMLElement ? ev.target : null;
    const row = target?.closest<HTMLElement>("[data-rail-key]") || null;
    return row && row.closest(".sx-rail") ? row : null;
  }

  /** If the sidebar search box had focus before a full redraw, remember its position so typing can continue after the redraw */
  private captureRailSearchFocus(): { key: string; start: number | null; end: number | null } | null {
    const active = document.activeElement;
    if (!(active instanceof HTMLInputElement) || !this.contentEl.contains(active)) return null;
    const key = active.closest<HTMLElement>(".sx-rail-search")?.dataset.railSearch;
    return key ? { key, start: active.selectionStart, end: active.selectionEnd } : null;
  }

  private restoreRailSearchFocus(snap: ReturnType<ShixuView["captureRailSearchFocus"]>) {
    if (!snap) return;
    const input = this.contentEl.querySelector<HTMLInputElement>(`.sx-rail-search[data-rail-search="${snap.key}"] input`);
    if (!input) return;
    input.focus();
    if (snap.start !== null && snap.end !== null) input.setSelectionRange(snap.start, snap.end);
  }

  // ---------- Main render ----------

  private render() {
    const scrollSnap = this.captureScroll();
    const focusSnap = this.captureDetailFocus();
    const focusedRailSearch = this.captureRailSearchFocus();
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
    this.buildRail(railEl);
    root.style.setProperty("--sx-rail-width", `${this.clampRailWidth(this.store.getSettings().railWidth)}px`);
    this.buildRailResizer(root.createDiv({ cls: "sx-rail-resizer", attr: { title: tr("view.resizeSidebar") } }), railEl);
    this.restoreRailSearchFocus(focusedRailSearch);

    const main = root.createDiv("sx-main");
    this.buildHeader(main.createDiv("sx-header"));

    if (this.section === "list" || this.section === "single-list") {
      this.buildFilterBar(main.createDiv("sx-filterbar"));
    } else if (this.section === "quadrant") {
      this.buildQuadFilterBar(main.createDiv("sx-filterbar sx-quad-filterbar"));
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
        this.buildDetail(detailEl, hit.list, hit.task);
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

    this.restoreDetailFocus(focusSnap);
  }

  // ---------- Saving and restoring focus in the detail drawer (the drawer is fully redrawn on data updates; afterwards focus returns to the same control) ----------

  private captureDetailFocus(): { taskId: string; key: string; group: string | null; selStart: number | null; selEnd: number | null } | null {
    const detail = this.contentEl.querySelector<HTMLElement>(".sx-detail");
    const active = document.activeElement;
    if (!detail?.dataset.taskId || !(active instanceof HTMLElement) || !detail.contains(active)) return null;
    const key = active.dataset.focusKey;
    if (!key) return null;
    let selStart: number | null = null;
    let selEnd: number | null = null;
    if (active instanceof HTMLTextAreaElement || (active instanceof HTMLInputElement && active.type === "text")) {
      selStart = active.selectionStart;
      selEnd = active.selectionEnd;
    }
    return { taskId: detail.dataset.taskId, key, group: active.dataset.focusGroup ?? null, selStart, selEnd };
  }

  private restoreDetailFocus(snap: ReturnType<ShixuView["captureDetailFocus"]>) {
    if (!snap) return;
    const detail = this.contentEl.querySelector<HTMLElement>(".sx-detail");
    if (!detail || detail.dataset.taskId !== snap.taskId) return;
    // Don't override if other logic has already put focus inside the drawer (e.g. the input after adding a subtask)
    if (document.activeElement instanceof HTMLElement && detail.contains(document.activeElement)) return;
    let target = detail.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(snap.key)}"]`);
    if (!target && snap.group) {
      // The original control is gone (e.g. "Clear"): return to the group's current Tab stop
      const sel = `[data-focus-group="${CSS.escape(snap.group)}"]`;
      target = detail.querySelector<HTMLElement>(`${sel}[tabindex="0"]`) ?? detail.querySelector<HTMLElement>(sel);
    }
    if (!target) return;
    target.focus({ preventScroll: true });
    if (snap.selStart !== null && (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement)) {
      try {
        target.setSelectionRange(snap.selStart, snap.selEnd ?? snap.selStart);
      } catch {
        // Non-text inputs don't support setting the cursor position
      }
    }
  }

  private renderCurrentBoard(board: HTMLElement) {
    board.empty();
    board.className = "sx-board";
    switch (this.section) {
      case "list":
        if (this.boardLayout() === "kanban") this.renderKanbanBoard(board);
        else this.renderFocusedAllList(board);
        break;
      case "single-list":
        this.renderSingleList(board);
        break;
      case "undated":
        this.renderUndatedInbox(board);
        break;
      case "repeat":
        this.renderRepeatBoard(board);
        break;
      case "quadrant":
        this.renderQuadrant(board);
        break;
      case "schedule":
        this.renderHourlySchedule(board);
        break;
      case "memo":
        void this.renderMemo(board);
        break;
      case "month":
        this.renderMonthHeatmap(board);
        break;
      case "day":
        this.renderMultiDayStack(board);
        break;
      case "week":
        this.renderWeekSingleColumn(board);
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

  // ---------- Left navigation sidebar (including drag-sortable "My lists") ----------

  private static readonly RAIL_MIN_WIDTH = 150;
  private static readonly RAIL_MAX_WIDTH = 480;
  private static readonly RAIL_DEFAULT_WIDTH = 196;

  private clampRailWidth(w: unknown): number {
    const n = typeof w === "number" && isFinite(w) ? w : ShixuView.RAIL_DEFAULT_WIDTH;
    return Math.round(Math.min(ShixuView.RAIL_MAX_WIDTH, Math.max(ShixuView.RAIL_MIN_WIDTH, n)));
  }

  /** Drag the sidebar's right border to resize; width is saved to settings, double-click restores the default */
  private buildRailResizer(handle: HTMLElement, railEl: HTMLElement) {
    const root = this.contentEl;
    const apply = (w: number) => root.style.setProperty("--sx-rail-width", `${w}px`);
    const commit = (w: number) => {
      const st = this.store.getSettings();
      if (st.railWidth === w) return;
      st.railWidth = w;
      void this.saveSettings();
    };
    handle.addEventListener("pointerdown", (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      ev.preventDefault();
      const startX = ev.clientX;
      const startW = railEl.getBoundingClientRect().width;
      let cur = this.clampRailWidth(startW);
      handle.setPointerCapture(ev.pointerId);
      handle.addClass("is-dragging");
      root.addClass("sx-rail-resizing");
      const onMove = (e: PointerEvent) => {
        cur = this.clampRailWidth(startW + (e.clientX - startX));
        apply(cur);
      };
      const onUp = (e: PointerEvent) => {
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", onUp);
        handle.removeEventListener("pointercancel", onUp);
        if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
        handle.removeClass("is-dragging");
        root.removeClass("sx-rail-resizing");
        commit(cur);
      };
      handle.addEventListener("pointermove", onMove);
      handle.addEventListener("pointerup", onUp);
      handle.addEventListener("pointercancel", onUp);
    });
    handle.addEventListener("dblclick", () => {
      apply(ShixuView.RAIL_DEFAULT_WIDTH);
      commit(ShixuView.RAIL_DEFAULT_WIDTH);
    });
  }

  private buildRail(el: HTMLElement) {
    const logo = el.createDiv("sx-logo");
    setIcon(logo.createSpan("sx-logo-icon"), "calendar-check");
    logo.createSpan("sx-logo-text").setText(tr("common.shixu"));
    const addQuick = logo.createEl("button", { cls: "sx-logo-add", title: tr("common.newTask") });
    setIcon(addQuick, "plus");
    addQuick.addEventListener("click", () => {
      new AddTaskModal(this.app, this.store, {
        defaultList: this.activeListName || this.lastAddList,
        onDone: (l) => (this.lastAddList = l),
      }).open();
    });

    let lastGroup = "";
    for (const s of SECTIONS) {
      if (s.group && s.group !== lastGroup) {
        lastGroup = s.group;
        el.createDiv("sx-rail-group").setText(s.group);
      }
      const item = el.createDiv("sx-rail-item" + (this.section === s.key ? " is-active" : ""));
      const left = item.createDiv("sx-rail-left");
      setIcon(left.createSpan("sx-rail-icon"), s.icon);
      left.createSpan("sx-rail-label").setText(s.label);
      const cnt = this.railCount(s.key);
      if (cnt !== null && cnt > 0) item.createSpan("sx-rail-badge").setText(String(cnt));
      item.addEventListener("click", () => {
      void (async () => {
        if (this.pendingMemoFlush) {
          await this.pendingMemoFlush();
          this.pendingMemoFlush = null;
        }
        this.mobileNavOpen = false;
        this.section = s.key;
        if (s.key === "month") this.needScrollMonthToSelected = true;
        if (s.key === "week") this.needScrollWeekToToday = true;
        if (s.key === "schedule") this.needScrollScheduleToNow = true;
        this.render();

      })();
    });
    }

    // My favorites: pinned lists (first) and pinned tags (after)
    this.buildRailFavorites(el);

    // My lists (shown directly in the sidebar, freely reorderable by dragging up and down!)
    const listsCollapsed = this.isRailGroupCollapsed("lists");
    const listGroupHead = this.buildRailGroupHead(el, "lists", tr("view.myLists"));
    const listActions = listGroupHead.createDiv("sx-rail-group-actions");
    this.buildRailSearchToggle(listActions, "lists");
    const treeOn = this.store.getSettings().listTreeView === true;
    const treeToggle = listActions.createEl("button", {
      cls: "sx-rail-plus sx-rail-tree-toggle" + (treeOn ? " is-active" : ""),
      title: treeOn ? tr("view.showListsFlat") : tr("view.showListsAsTree"),
      attr: { "aria-pressed": String(treeOn) },
    });
    setIcon(treeToggle, "folder-tree");
    treeToggle.addEventListener("click", () => {
      void (async () => {
        this.store.getSettings().listTreeView = !treeOn;
        await this.saveSettings();
        this.render();
      })();
    });
    const addListIcon = listActions.createEl("button", { cls: "sx-rail-plus", title: tr("common.newList") });
    setIcon(addListIcon, "plus");
    addListIcon.addEventListener("click", () => this.promptNewList());

    if (!listsCollapsed) {
      this.buildRailSearchBox(el, "lists", () => listWrap);
      const listWrap = el.createDiv("sx-rail-lists");
      this.renderRailLists(listWrap);
    }

    // Tags overview entry (always shown; both the desktop sidebar & mobile ☰ drawer can filter all tasks by #tag in one click)
    const allTags = this.store.allTags();
    const tagsCollapsed = this.isRailGroupCollapsed("tags");
    const tagHead = this.buildRailGroupHead(el, "tags", tr("common.tags"));
    const tagActions = tagHead.createDiv("sx-rail-group-actions");
    this.buildRailSearchToggle(tagActions, "tags");
    const tagTreeOn = this.store.getSettings().tagTreeView === true;
    const tagTreeToggle = tagActions.createEl("button", {
      cls: "sx-rail-plus sx-rail-tree-toggle" + (tagTreeOn ? " is-active" : ""),
      title: tagTreeOn ? tr("view.showListsFlat") : tr("view.showListsAsTree"),
      attr: { "aria-pressed": String(tagTreeOn) },
    });
    setIcon(tagTreeToggle, "folder-tree");
    tagTreeToggle.addEventListener("click", () => {
      void (async () => {
        this.store.getSettings().tagTreeView = !tagTreeOn;
        await this.saveSettings();
        this.render();
      })();
    });

    if (this.activeTag) {
      const clr = tagHead.createEl("button", { cls: "sx-rail-tag-clear", title: tr("view.clearTagFilter") });
      setIcon(clr, "x");
      clr.addEventListener("click", () => {
        this.activeTag = null;
        this.mobileNavOpen = false;
        this.render();
      });
    }
    if (!tagsCollapsed) {
      this.buildRailSearchBox(el, "tags", () => tagWrap);
      const tagWrap = el.createDiv("sx-rail-tags");
      this.renderRailTags(tagWrap, allTags);
    }

    // Gear at the bottom right of the sidebar: opens this plugin's settings page (sticky at the bottom, always visible however long the list is)
    el.createDiv("sx-rail-spacer");
    const foot = el.createDiv("sx-rail-foot");
    const settingsBtn = foot.createEl("button", { cls: "sx-rail-settings", title: tr("view.openSettings") });
    setIcon(settingsBtn, "settings");
    settingsBtn.addEventListener("click", () => {
      if (this.mobileNavOpen) {
        this.mobileNavOpen = false;
        this.render();
      }
      this.openSettings();
    });
  }

  /** Search button in the "My lists" / "Tags" header: expands or collapses the search box below it (collapsing clears the filter) */
  private buildRailSearchToggle(parent: HTMLElement, key: "lists" | "tags") {
    const state = this.railSearch[key];
    const collapsed = this.isRailGroupCollapsed(key);
    // While the group is collapsed, the search box isn't shown and the button isn't shown as open
    const shown = state.open && !collapsed;
    const btn = parent.createEl("button", {
      cls: "sx-rail-plus sx-rail-search-toggle" + (shown ? " is-active" : ""),
      title: tr("view.search"),
      attr: { "aria-pressed": String(shown) },
    });
    setIcon(btn, "search");
    btn.addEventListener("click", () => {
      void (async () => {
        state.open = !shown;
        state.query = "";
        // When opening search on a collapsed group, expand the group first
        if (state.open && collapsed) {
          const st = this.store.getSettings();
          st.collapsedRailGroups = { ...DEFAULT_SETTINGS.collapsedRailGroups, ...st.collapsedRailGroups, [key]: false };
          await this.saveSettings();
        }
        this.render();
        if (state.open) {
          this.contentEl.querySelector<HTMLInputElement>(`.sx-rail-search[data-rail-search="${key}"] input`)?.focus();
        }
      })();
    });
  }

  /** Sidebar search box: typing only redraws the corresponding lists / tags area, keeping the input focused */
  private buildRailSearchBox(parent: HTMLElement, key: "lists" | "tags", target: () => HTMLElement) {
    const state = this.railSearch[key];
    if (!state.open) return;
    const rerender = () => {
      const wrap = target();
      wrap.empty();
      if (key === "lists") this.renderRailLists(wrap);
      else this.renderRailTags(wrap, this.store.allTags());
    };
    const { wrap, input } = this.buildSearchBox(parent, state.query, (val) => {
      state.query = val;
      rerender();
    });
    wrap.addClass("sx-rail-search");
    wrap.dataset.railSearch = key;
    input.placeholder = key === "lists" ? tr("view.searchLists") : tr("view.searchTags");
    input.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      state.open = false;
      state.query = "";
      this.render();
    });
  }

  /** Match a name against the input in the sidebar search box (case-insensitive) */
  private railSearchMatches(key: "lists" | "tags", name: string): boolean {
    const q = this.railSearch[key].query.toLowerCase();
    return !q || name.toLowerCase().includes(q);
  }

  /**
   * Placeholder row when the sidebar search has no results: same row structure and height as a regular entry,
   * so when it replaces the last entry, the content below doesn't jump up or down.
   * The empty .sx-rail-trail is as tall as the button area on the right of regular entries (if that area has a minimum height, the placeholder row matches it)
   */
  private renderRailNoMatch(el: HTMLElement, text: string) {
    const row = el.createDiv("sx-rail-item sx-rail-no-match");
    row.createDiv("sx-rail-left").createSpan("sx-rail-label").setText(text);
    row.createSpan("sx-rail-trail");
  }

  /** "Tags": shown flat or as a tree, filtered by the input in the search box */
  private renderRailTags(el: HTMLElement, allTags: { tag: string; count: number }[]) {
    if (!allTags.length) {
      el.createDiv("sx-rail-empty-tag").setText(tr("view.noTagsYetTypeTagIn"));
      return;
    }
    const treeOn = this.store.getSettings().tagTreeView === true;
    const matched = allTags.filter((t) => this.railSearchMatches("tags", t.tag));
    if (!matched.length) {
      this.renderRailNoMatch(el, tr("view.noMatchingTags"));
      return;
    }
    if (treeOn) {
      // In tree mode, keep the parent tags of matches so they still appear at their original level
      const tags = this.railSearch.tags.query
        ? allTags.filter((t) => matched.some((m) => m.tag === t.tag || m.tag.startsWith(t.tag.replace(/\/+$/, "") + "/")))
        : allTags;
      this.renderRailTagTree(el, tags);
    } else {
      for (const item of matched) {
        this.renderRailTagItem(el, item.tag, item.tag, item.count, 0);
      }
    }
  }

  /** Sidebar "My favorites": pinned lists first, then pinned tags, each in the order they were pinned */
  private buildRailFavorites(el: HTMLElement) {
    this.buildRailGroupHead(el, "favorites", tr("view.myFavorites"));
    if (this.isRailGroupCollapsed("favorites")) return;
    const st = this.store.getSettings();
    const lists = (st.pinnedLists || [])
      .map((name) => this.store.lists.find((l) => l.name === name))
      .filter((l): l is ListInfo => !!l);
    const tagCounts = new Map(this.store.allTags().map((t) => [t.tag, t.count]));
    const tags = (st.pinnedTags || []).filter((tag) => tagCounts.has(tag));
    if (!lists.length && !tags.length) {
      el.createDiv("sx-rail-empty-tag").setText(tr("view.noFavoritesYet"));
      return;
    }
    for (const l of lists) this.renderRailListItem(el, l, l.name, 0, "favorites");
    for (const tag of tags) this.renderRailTagItem(el, tag, tag, tagCounts.get(tag) || 0, 0, undefined, "favorites");
  }

  /**
   * Pin button at the end of sidebar list / tag rows: pinned entries always show, displaying the "unpin" icon on hover;
   * unpinned entries show the "pin" icon only on hover; clicking toggles pinning to "My favorites"
   */
  private renderRailPinButton(row: HTMLElement, trail: HTMLElement, pinned: boolean, toggle: () => Promise<void>) {
    if (pinned) row.addClass("is-pinned");
    const btn = trail.createEl("button", {
      cls: "sx-rail-pin clickable-icon",
      title: pinned ? tr("view.unpinFromFavorites") : tr("view.pinToFavorites"),
      attr: { "aria-pressed": String(pinned) },
    });
    // Pinned: normally shows the "pin" icon, switching to the "unpin" icon on hover; unpinned: shows the "pin" icon on hover
    setIcon(btn.createSpan("sx-rail-pin-idle"), "pin");
    if (pinned) setIcon(btn.createSpan("sx-rail-pin-hover"), "pin-off");
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      this.anchorRailRow(row);
      void toggle();
    });
  }

  private openTagMenu(ev: MouseEvent, tag: string) {
    const menu = new Menu();
    const railRow = this.railRowOf(ev);
    const pinned = this.store.isTagPinned(tag);
    menu.addItem((m) =>
      m
        .setTitle(pinned ? tr("view.unpinFromFavorites") : tr("view.pinToFavorites"))
        .setIcon(pinned ? "pin-off" : "pin")
        .onClick(() => {
          this.anchorRailRow(railRow);
          void this.store.setTagPinned(tag, !pinned);
        })
    );
    menu.showAtMouseEvent(ev);
  }

  private isRailGroupCollapsed(key: RailGroupKey): boolean {
    return !!this.store.getSettings().collapsedRailGroups?.[key];
  }

  /** Sidebar group heading: clicking the heading (including the collapse arrow) collapses / expands the group; state is saved in settings */
  private buildRailGroupHead(el: HTMLElement, key: RailGroupKey, label: string): HTMLElement {
    const collapsed = this.isRailGroupCollapsed(key);
    const head = el.createDiv("sx-rail-group sx-rail-group-row" + (collapsed ? " is-collapsed" : ""));
    const toggle = head.createEl("button", {
      cls: "sx-rail-group-toggle",
      attr: { "aria-expanded": String(!collapsed) },
      title: collapsed ? tr("common.expand") : tr("common.collapse"),
    });
    toggle.createSpan().setText(label);
    setIcon(toggle.createSpan("sx-rail-group-chevron"), collapsed ? "chevron-right" : "chevron-down");
    toggle.addEventListener("click", () => {
      void (async () => {
        const st = this.store.getSettings();
        st.collapsedRailGroups = { ...DEFAULT_SETTINGS.collapsedRailGroups, ...st.collapsedRailGroups, [key]: !collapsed };
        await this.saveSettings();
        this.render();
      })();
    });
    return head;
  }

  /**
   * Adds the "+" button of a section header and a right-click menu on the header
   * with a "New task" item, both running `onAdd`.
   * With `resetOrder` (day cards), the menu also gets a "Reset manual order" item,
   * disabled when no task of the day has an order field, and an icon button for it
   * is shown left of "+" while there are manually ordered tasks.
   */
  private addSectionAddButton(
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

  /** A tag entry in the sidebar: click to filter by that #tag, click again to clear; may have a collapse arrow (in tree mode when it has child tags) */
  private renderRailTagItem(
    el: HTMLElement,
    tag: string,
    label: string,
    count: number,
    depth: number,
    /** Passed in tree mode: a collapse arrow if there are child tags, otherwise null (leaving an equal-width gap for alignment) */
    toggle?: { collapsed: boolean; onToggle: () => void } | null,
    /** The sidebar group it belongs to: the same tag may appear both in "My favorites" and in "Tags" */
    group: RailGroupKey = "tags"
  ) {
    const isOn = tag && this.activeTag === tag;
    const row = el.createDiv("sx-rail-item sx-rail-tag-item" + (toggle ? " sx-rail-tag-group" : "") + (isOn ? " is-active" : ""));
    if (tag) row.dataset.railKey = `${group}:tag:${tag}`;
    if (label !== tag) row.title = `#${tag}`;
    const left = row.createDiv("sx-rail-left");
    left.style.setProperty("--sx-depth", String(depth));
    if (toggle) {
      const chev = left.createSpan("sx-rail-tag-chevron");
      setIcon(chev, toggle.collapsed ? "chevron-right" : "chevron-down");
      chev.addEventListener("click", (ev) => {
        ev.stopPropagation();
        toggle.onToggle();
      });
    } else {
      left.createSpan("sx-rail-hash").setText("#");
    }
    left.createSpan("sx-rail-label").setText(label);
    if (tag) {
      // On hover the "More" button (⋯) replaces the incomplete count badge, consistent with lists
      row.addClass("sx-rail-has-more");
      const trail = row.createSpan("sx-rail-trail");
      const tagPinned = this.store.isTagPinned(tag);
      this.renderRailPinButton(row, trail, tagPinned, () => this.store.setTagPinned(tag, !tagPinned));
      // The badge and the "More" button are stacked in the same cell, so the width stays the same when hovering toggles them, avoiding layout jumps
      const slot = trail.createSpan("sx-rail-slot");
      if (count > 0) slot.createSpan("sx-rail-badge").setText(String(count));
      const moreBtn = slot.createEl("button", { cls: "sx-rail-more clickable-icon" });
      setIcon(moreBtn, "ellipsis");
      moreBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.openTagMenu(ev, tag);
      });
      row.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        this.openTagMenu(ev, tag);
      });
    } else if (count > 0) {
      row.createSpan("sx-rail-badge").setText(String(count));
    }
    row.addEventListener("click", () => {
      void (async () => {
        if (this.pendingMemoFlush) {
          await this.pendingMemoFlush();
          this.pendingMemoFlush = null;
        }
        this.activeTag = this.activeTag === tag ? null : tag;
        if (this.activeTag && (this.section === "memo" || this.section === "stats")) {
          this.section = "list";
        }
        this.mobileNavOpen = false;
        this.render();
      })();
    });
  }

  /**
   * Tree display of "Tags": layered by #parent/child path.
   * Within one level, tags without children come first and groups with children after (consistent with the list tree), each keeping the tags' original order.
   * Parents that only appear as a path and aren't used themselves are shown as group rows; clicking collapses / expands them.
   */
  private renderRailTagTree(el: HTMLElement, allTags: { tag: string; count: number }[]) {
    interface TagNode {
      path: string;
      name: string;
      /** The original tag and incomplete count when this path itself is used as a tag, otherwise null (pure group) */
      tag: string | null;
      count: number | null;
      children: Map<string, TagNode>;
    }
    const root: TagNode = { path: "", name: "", tag: null, count: null, children: new Map() };
    for (const { tag, count } of allTags) {
      let node = root;
      for (const seg of tag.split("/")) {
        if (!seg) continue;
        let child = node.children.get(seg);
        if (!child) {
          child = { path: node.path ? `${node.path}/${seg}` : seg, name: seg, tag: null, count: null, children: new Map() };
          node.children.set(seg, child);
        }
        node = child;
      }
      // When forms like "a/" or "a//b" equal the normalized path, keep the original tag that appeared first (with more incomplete tasks)
      if (node !== root && node.tag === null) {
        node.tag = tag;
        node.count = count;
      }
    }

    const renderNode = (node: TagNode, depth: number) => {
      const kids = [...node.children.values()];
      const leaves = kids.filter((c) => !c.children.size);
      const groups = kids.filter((c) => c.children.size);
      for (const child of [...leaves, ...groups]) {
        if (!child.children.size) {
          this.renderRailTagItem(el, child.tag!, child.name, child.count || 0, depth, null);
          continue;
        }
        const collapsed = !this.railSearch.tags.query && this.collapsedTagGroups.has(child.path);
        const onToggle = () => {
          if (collapsed) this.collapsedTagGroups.delete(child.path);
          else this.collapsedTagGroups.add(child.path);
          this.render();
        };
        this.renderRailTagItem(el, child.tag, child.name, child.count || 0, depth, { collapsed, onToggle });
        if (!collapsed) renderNode(child, depth + 1);
      }
    };
    renderNode(root, 0);
  }

  /** A list entry in the sidebar: click to open, context menu, drag to reorder, and accept dropped tasks */
  private renderRailListItem(el: HTMLElement, l: ListInfo, label: string, depth: number, group: RailGroupKey = "lists") {
    const isAct = this.section === "single-list" && this.activeListName === l.name;
    const item = el.createDiv("sx-rail-item sx-rail-list-item" + (isAct ? " is-active" : ""));
    item.dataset.railKey = `${group}:list:${l.name}`;
    item.draggable = true;

    // Drag to reorder lists in the sidebar
    item.addEventListener("dragstart", (ev) => {
      ev.dataTransfer?.setData("text/shixu-col", l.name);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      item.classList.add("is-dragging");
    });
    item.addEventListener("dragend", () => {
      item.classList.remove("is-dragging");
      el.querySelectorAll(".is-drop-before, .is-drag-over").forEach((x) => x.classList.remove("is-drop-before", "is-drag-over"));
    });
    item.addEventListener("dragover", (ev) => {
      if (ev.dataTransfer?.types.includes("text/shixu-col")) {
        ev.preventDefault();
        item.classList.add("is-drop-before");
      } else if (ev.dataTransfer?.types.includes("text/shixu-task")) {
        ev.preventDefault();
        item.classList.add("is-drag-over");
      }
    });
    item.addEventListener("dragleave", () => {
      item.classList.remove("is-drop-before");
      item.classList.remove("is-drag-over");
    });
    item.addEventListener("drop", (ev) => {
    void (async () => {
      item.classList.remove("is-drop-before");
      item.classList.remove("is-drag-over");
      const fromList = ev.dataTransfer?.getData("text/shixu-col");
      if (fromList && fromList !== l.name) {
        ev.preventDefault();
        await this.store.reorderList(fromList, l.name);
        return;
      }
      const taskId = ev.dataTransfer?.getData("text/shixu-task");
      if (taskId) {
        ev.preventDefault();
        await this.store.moveTask(taskId, l.name);
        new Notice(tr("view.movedToList", { name: l.name }));
      }

    })();
  });

    const left = item.createDiv("sx-rail-left");
    left.style.setProperty("--sx-depth", String(depth));
    if (depth > 0) item.title = l.name;
    const ic = left.createSpan("sx-list-ic sx-list-ic-xs c-" + this.store.colorOf(l.name));
    setIcon(ic, this.store.iconOf(l.name));
    ic.title = tr("common.iconColor");
    ic.addEventListener("click", (ev) => {
      ev.stopPropagation();
      new ListAppearanceModal(this.app, this.store, l.name).open();
    });
    left.createSpan("sx-rail-label").setText(label);
    const openCnt = l.tasks.filter((t) => t.status === " ").length;
    const trail = item.createSpan("sx-rail-trail");
    const listPinned = this.store.isListPinned(l.name);
    this.renderRailPinButton(item, trail, listPinned, () => this.store.setListPinned(l.name, !listPinned));
    const slot = trail.createSpan("sx-rail-slot");
    if (openCnt > 0) slot.createSpan("sx-rail-badge").setText(String(openCnt));
    const moreBtn = slot.createEl("button", { cls: "sx-rail-more clickable-icon" });
    setIcon(moreBtn, "ellipsis");
    moreBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      this.openListMenu(ev, l);
    });

    item.addEventListener("click", () => {
    void (async () => {
      if (this.pendingMemoFlush) {
        await this.pendingMemoFlush();
        this.pendingMemoFlush = null;
      }
      this.mobileNavOpen = false;
      this.activeListName = l.name;
      this.section = "single-list";
      this.render();

    })();
  });
    item.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
      this.openListMenu(ev, l);
    });
  }

  /** "My lists": shows all lists flat, or as a tree by the subfolder path in the list name; filtered by the input in the search box */
  private renderRailLists(el: HTMLElement) {
    const lists = this.store.lists.filter((l) => this.railSearchMatches("lists", l.name));
    if (!lists.length && this.railSearch.lists.query) {
      this.renderRailNoMatch(el, tr("view.noMatchingLists"));
      return;
    }
    if (!this.store.getSettings().listTreeView) {
      for (const l of lists) this.renderRailListItem(el, l, l.name, 0);
      return;
    }

    // Build the tree in list order; within one level lists come before folders, and folders are ordered by their first list
    interface FolderNode {
      path: string;
      name: string;
      children: (FolderNode | ListInfo)[];
      folders: Map<string, FolderNode>;
    }
    const root: FolderNode = { path: "", name: "", children: [], folders: new Map() };
    for (const l of lists) {
      const segments = l.name.split("/");
      let node = root;
      for (const seg of segments.slice(0, -1)) {
        let child = node.folders.get(seg);
        if (!child) {
          child = { path: node.path ? `${node.path}/${seg}` : seg, name: seg, children: [], folders: new Map() };
          node.folders.set(seg, child);
          node.children.push(child);
        }
        node = child;
      }
      node.children.push(l);
    }

    const openCount = (node: FolderNode): number =>
      node.children.reduce((n, c) => n + ("folders" in c ? openCount(c) : c.tasks.filter((t) => t.status === " ").length), 0);

    const renderNode = (node: FolderNode, depth: number) => {
      const lists = node.children.filter((c): c is ListInfo => !("folders" in c));
      const folders = node.children.filter((c): c is FolderNode => "folders" in c);
      for (const child of [...lists, ...folders]) {
        if (!("folders" in child)) {
          this.renderRailListItem(el, child, child.name.slice(child.name.lastIndexOf("/") + 1), depth);
          continue;
        }
        const collapsed = !this.railSearch.lists.query && this.collapsedListFolders.has(child.path);
        const row = el.createDiv("sx-rail-item sx-rail-folder-item");
        row.title = child.path;
        const left = row.createDiv("sx-rail-left");
        left.style.setProperty("--sx-depth", String(depth));
        setIcon(left.createSpan("sx-rail-icon"), collapsed ? "chevron-right" : "chevron-down");
        left.createSpan("sx-rail-label").setText(child.name);
        const cnt = openCount(child);
        if (cnt > 0) row.createSpan("sx-rail-badge").setText(String(cnt));
        row.addEventListener("click", () => {
          if (collapsed) this.collapsedListFolders.delete(child.path);
          else this.collapsedListFolders.add(child.path);
          this.render();
        });
        if (!collapsed) renderNode(child, depth + 1);
      }
    };
    renderNode(root, 0);
  }

  /** Reset-order options for the header of the day card of `d` */
  private dayResetOrder(d: string, isToday: boolean): { enabled: boolean; onReset: () => void } {
    const ids = this.rowsForDay(d, isToday)
      .filter((r) => r.task.order !== null && r.task.order !== undefined)
      .map((r) => r.task.id);
    return { enabled: ids.length > 0, onReset: () => void this.store.clearOrder(ids) };
  }

  private openListMenu(ev: MouseEvent, l: ListInfo) {
    const railRow = this.railRowOf(ev);
    const menu = new Menu();
    menu.addItem((m) => m.setTitle(tr("common.newTask")).setIcon("plus").onClick(() => this.openContextAddModal({ defaultList: l.name })));
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(tr("common.iconColor")).setIcon("palette").onClick(() => new ListAppearanceModal(this.app, this.store, l.name).open()));
    menu.addItem((m) => m.setTitle(tr("view.renameList")).setIcon("pencil").onClick(() => this.promptRenameList(l.name)));
    menu.addItem((m) => m.setTitle(tr("view.moveUpLeft")).setIcon("arrow-up").onClick(() => this.store.moveList(l.name, -1)));
    menu.addItem((m) => m.setTitle(tr("view.moveDownRight")).setIcon("arrow-down").onClick(() => this.store.moveList(l.name, 1)));
    const pinned = this.store.isListPinned(l.name);
    menu.addItem((m) =>
      m
        .setTitle(pinned ? tr("view.unpinFromFavorites") : tr("view.pinToFavorites"))
        .setIcon(pinned ? "pin-off" : "pin")
        .onClick(() => {
          this.anchorRailRow(railRow);
          void this.store.setListPinned(l.name, !pinned);
        })
    );
    menu.addItem((m) => m.setTitle(tr("common.openFile")).setIcon("file-text").onClick(() => this.openFile(l.path)));
    menu.addSeparator();
    menu.addItem((m) =>
      m.setTitle(tr("common.deleteList")).setIcon("trash-2").onClick(() => {
        new ConfirmModal(this.app, {
          title: tr("common.deleteList"),
          message: tr("view.deleteTheListAndItsTasks", { count: l.tasks.length, name: l.name }),
          confirmText: tr("common.delete"),
          danger: true,
          onConfirm: async () => {
            await this.store.deleteList(l.name);
            if (this.activeListName === l.name) {
              this.activeListName = null;
              this.section = "list";
            }
            new Notice(tr("view.deletedList", { name: l.name }));
          },
        }).open();
      })
    );
    menu.showAtMouseEvent(ev);
  }

  private railCount(key: Section): number | null {
    const now = today();
    let n = 0;
    if (key === "list") {
      for (const l of this.store.lists) for (const t of l.tasks) if (t.status === " ") n++;
      return n;
    }
    if (key === "quadrant") {
      for (const l of this.store.lists) for (const t of l.tasks) if (t.status === " " && (t.important || t.urgent)) n++;
      return n;
    }
    if (key === "schedule") {
      for (const l of this.store.lists) for (const t of l.tasks) if (t.status === " " && taskCoversDate(t, now) && t.time) n++;
      return n;
    }
    if (key === "undated") {
      for (const l of this.store.lists) for (const t of l.tasks) if (t.status === " " && !t.due && !t.startDate) n++;
      return n;
    }
    if (key === "day") {
      for (const l of this.store.lists) for (const t of l.tasks) if (t.status === " " && (taskCoversDate(t, now) || (t.due && t.due < now))) n++;
      return n;
    }
    if (key === "repeat") {
      for (const l of this.store.lists) for (const t of l.tasks) if (t.status === " " && t.repeat) n++;
      return n;
    }
    if (key === "memo") {
      return this.store.memoFiles().length;
    }
    return null;
  }

  // ---------- Reading view preferences ----------

  private hideKey(): "tasks" | "plan" | "month" {
    if (this.section === "month") return "month";
    if (this.section === "day" || this.section === "week") return "plan";
    return "tasks";
  }

  private hideDone(): boolean {
    const v = this.store.getSettings().hideDoneByView;
    return !v || v[this.hideKey()] !== false;
  }

  private sortMode(): SortMode {
    const m = this.store.getSettings().sortMode;
    return m === "time" || m === "manual" ? m : "smart";
  }

  private boardLayout(): BoardLayout {
    return this.store.getSettings().boardLayout === "kanban" ? "kanban" : "list";
  }

  private daySpan(): 1 | 3 | 7 {
    const s = this.store.getSettings().daySpan;
    return s === 1 || s === 7 ? s : 3;
  }

  private sortRows<T extends { task: TaskNode }>(rows: T[]): T[] {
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
        if (board) void this.renderMemo(board);
      });
    }
  }

  private buildSearchBox(parent: HTMLElement, initial: string, onChange: (v: string) => void): { wrap: HTMLElement; input: HTMLInputElement } {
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

  /** Quadrant-specific multi-dimensional filter bar: by list, date range, whether a date is set, a specific day */
  private buildQuadFilterBar(el: HTMLElement) {
    // 1. List dropdown filter
    const sel = el.createEl("select", { cls: "sx-quad-filter-sel" });
    const allOpt = sel.createEl("option", { text: tr("view.allLists") });
    allOpt.value = "";
    for (const l of this.store.lists) {
      const opt = sel.createEl("option", { text: l.name });
      opt.value = l.name;
    }
    sel.value = this.quadListFilter && this.store.list(this.quadListFilter) ? this.quadListFilter : "";
    sel.addEventListener("change", () => {
      this.quadListFilter = sel.value;
      this.render();
    });

    const quadTags = this.store.allTags();
    if (quadTags.length) {
      const tagSel = el.createEl("select", { cls: "sx-quad-filter-sel" });
      const allTagOpt = tagSel.createEl("option", { text: tr("view.allTags") });
      allTagOpt.value = "";
      for (const tg of quadTags) {
        const opt = tagSel.createEl("option", { text: `#${tg.tag} (${tg.count})` });
        opt.value = tg.tag;
      }
      tagSel.value = this.activeTag || "";
      tagSel.addEventListener("change", () => {
        this.activeTag = tagSel.value || null;
        this.render();
      });
    }

    el.createSpan("sx-filter-sep");

    // 2. Date and scheduling status pills
    const dateOpts: { key: QuadDateFilter; label: string }[] = [
      { key: "all", label: tr("common.all") },
      { key: "today", label: tr("common.today") },
      { key: "week", label: tr("common.thisWeek") },
      { key: "month", label: tr("common.thisMonth") },
      { key: "overdue", label: tr("common.postponed") },
      { key: "dated", label: tr("view.dated") },
      { key: "undated", label: tr("common.noDate") },
    ];
    for (const o of dateOpts) {
      const p = el.createEl("button", {
        cls: "sx-filter-pill" + (this.quadDateFilter === o.key ? " is-active" : ""),
        text: o.label,
      });
      p.addEventListener("click", () => {
        this.quadDateFilter = o.key;
        this.quadCustomDate = "";
        this.render();
      });
    }

    el.createSpan("sx-filter-sep");

    // 3. Specific date picker
    const dateInp = el.createEl("input", {
      cls: "sx-quad-date-input" + (this.quadDateFilter === "custom" ? " is-active" : ""),
      type: "date",
      value: this.quadCustomDate,
      title: tr("view.filterByDate"),
    });
    dateInp.addEventListener("change", () => {
      if (dateInp.value) {
        this.quadCustomDate = dateInp.value;
        this.quadDateFilter = "custom";
      } else {
        this.quadCustomDate = "";
        this.quadDateFilter = "all";
      }
      this.render();
    });

    // When any filter is active, show one-click reset + match count
    if (this.quadListFilter || this.quadDateFilter !== "all" || this.activeTag) {
      const reset = el.createEl("button", { cls: "sx-filter-pill sx-filter-reset", text: tr("view.reset") });
      reset.addEventListener("click", () => {
        this.quadListFilter = "";
        this.quadDateFilter = "all";
        this.quadCustomDate = "";
        this.activeTag = null;
        this.render();
      });
      const hideDone = !this.query && this.hideDone();
      let matched = 0;
      for (const l of this.store.lists) {
        if (this.quadListFilter && l.name !== this.quadListFilter) continue;
        for (const t of l.tasks) {
          if ((!hideDone || t.status === " ") && this.matchesQuadDateFilter(t) && this.matchesQuery(t, l.name)) matched++;
        }
      }
      el.createSpan("sx-quad-match-cnt").setText(tr("view.matchedTasks", { count: matched }));
    }
  }

  private matchesQuadDateFilter(t: TaskNode): boolean {
    if (this.quadDateFilter === "all") return true;
    const now = today();
    const nowObj = parseDateOrToday(now);
    switch (this.quadDateFilter) {
      case "today":
        return taskCoversDate(t, now) || !!(t.due && t.due < now && t.status === " ");
      case "week": {
        const mon = fmtDate(addDays(nowObj, -((nowObj.getDay() + 6) % 7)));
        const sun = fmtDate(addDays(parseDateOrToday(mon), 6));
        const s = t.startDate || t.due;
        const e = t.due || t.startDate;
        return !!(s && e && ((s <= sun && e >= mon) || (e < mon && t.status === " ")));
      }
      case "month": {
        const prefix = now.slice(0, 7);
        const mStart = `${prefix}-01`;
        const mEnd = `${prefix}-31`;
        const s = t.startDate || t.due;
        const e = t.due || t.startDate;
        return !!(s && e && s <= mEnd && e >= mStart);
      }
      case "overdue":
        return t.status === " " && (t.postponed > 0 || overdueDays(t.due, now) > 0);
      case "dated":
        return !!(t.due || t.startDate);
      case "undated":
        return !t.due && !t.startDate;
      case "custom":
        return !!this.quadCustomDate && taskCoversDate(t, this.quadCustomDate);
      default:
        return true;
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

  private syncBatchDom() {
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

  private matchesQuery(t: TaskNode, listName?: string): boolean {
    if (this.activeTag && !this.hasTagDeep(t, this.activeTag)) return false;
    if (!this.query) return true;
    const q = this.query.toLowerCase();
    if (listName && listName.toLowerCase().includes(q)) return true;
    if (t.title.toLowerCase().includes(q)) return true;
    if ((t.tags || []).some((tag) => ("#" + tag).toLowerCase().includes(q))) return true;
    if (t.note.some((n) => n.toLowerCase().includes(q))) return true;
    return t.children.some((c) => this.matchesQuery(c, listName));
  }

  private matchesQuickFilter(t: TaskNode): boolean {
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

  /** "Favorites" quick filter: in the "All" view, only show pinned lists */
  private boardLists(): ListInfo[] {
    if (this.section !== "list" || this.quickFilter !== "favorites") return this.store.lists;
    return this.store.lists.filter((l) => this.store.isListPinned(l.name));
  }

  /** Show an empty state when there are no pinned lists under the "Favorites" filter; returns whether it was rendered */
  private renderNoPinnedLists(board: HTMLElement): boolean {
    if (this.section !== "list" || this.quickFilter !== "favorites" || this.boardLists().length) return false;
    board.classList.add("sx-single-col-board");
    this.renderEmpty(board.createDiv("sx-stream-wrap"), tr("view.noPinnedLists"), "pin");
    return true;
  }

  private visibleInBoard(t: TaskNode, listName?: string): boolean {
    if (!this.query && this.hideDone() && t.status !== " ") return false;
    if (!this.matchesQuickFilter(t)) return false;
    return this.matchesQuery(t, listName);
  }

  // ---------- 1. "All": focused list mode (default) & multi-column kanban mode ----------

  private renderFocusedAllList(board: HTMLElement) {
    if (this.renderNoPinnedLists(board)) return;
    board.classList.add("sx-single-col-board");
    const wrap = board.createDiv("sx-stream-wrap");
    wrap.dataset.scrollKey = "all:list";

    for (const l of this.boardLists()) {
      const ordered = this.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => this.visibleInBoard(r.task, l.name));
      const openCount = ordered.filter((r) => r.task.status === " ").length;
      if ((this.query || this.activeTag || (this.quickFilter !== "all" && this.quickFilter !== "favorites")) && !ordered.length) continue;

      const sec = wrap.createDiv("sx-list-section");
      sec.dataset.list = l.name;
      this.bindListDropTarget(sec, l.name);

      const collapsed = this.collapsedGroups.has(`all:${l.name}`);
      const head = sec.createDiv("sx-list-sec-head");
      const chev = head.createSpan("sx-agenda-chev");
      setIcon(chev, collapsed ? "chevron-right" : "chevron-down");

      const ic = head.createSpan("sx-list-ic c-" + this.store.colorOf(l.name));
      setIcon(ic, this.store.iconOf(l.name));
      ic.addEventListener("click", (ev) => {
        ev.stopPropagation();
        new ListAppearanceModal(this.app, this.store, l.name).open();
      });

      head.createSpan("sx-col-name").setText(l.name);
      this.colCount(head, openCount);

      this.addSectionAddButton(head, tr("common.newTaskIn", { name: l.name }), () =>
        this.openContextAddModal({ defaultList: l.name })
      );

      const more = head.createSpan("sx-col-more");
      setIcon(more, "ellipsis");
      more.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.openListMenu(ev, l);
      });

      head.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        this.openListMenu(ev, l);
      });

      head.addEventListener("click", () => {
        if (this.collapsedGroups.has(`all:${l.name}`)) this.collapsedGroups.delete(`all:${l.name}`);
        else this.collapsedGroups.add(`all:${l.name}`);
        this.render();
      });

      if (!collapsed) {
        const body = sec.createDiv("sx-list-sec-body");
        this.renderTaskGroup(body, ordered, `all:${l.name}`, l.name);
      }
    }
  }

  private renderSingleList(board: HTMLElement) {
    board.classList.add("sx-single-col-board");
    const l = (this.activeListName && this.store.list(this.activeListName)) || this.store.lists[0];
    if (!l) return;
    this.activeListName = l.name;

    const wrap = board.createDiv("sx-stream-wrap");
    wrap.dataset.scrollKey = `single:${l.name}`;

    const card = wrap.createDiv("sx-list-section");
    card.dataset.list = l.name;

    const ordered = this.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => this.visibleInBoard(r.task, l.name));
    const body = card.createDiv("sx-list-sec-body");
    this.renderTaskGroup(body, ordered, `single:${l.name}`, l.name);
  }

  private renderKanbanBoard(board: HTMLElement) {
    if (this.renderNoPinnedLists(board)) return;
    // Summary column
    const allItems: { list: ListInfo; task: TaskNode }[] = [];
    const lists = this.boardLists();
    for (const l of lists) {
      for (const t of l.tasks) {
        if (this.visibleInBoard(t)) allItems.push({ list: l, task: t });
      }
    }
    const sortedAll = this.sortRows(allItems);
    const allCol = board.createDiv("sx-col sx-col-all");
    const allHead = allCol.createDiv("sx-col-head");
    setIcon(allHead.createSpan("sx-col-head-ic"), "layers");
    allHead.createSpan("sx-col-name").setText(tr("common.all"));
    this.colCount(allHead, sortedAll.filter((it) => it.task.status === " ").length);
    const allBody = allCol.createDiv("sx-col-body");
    allBody.dataset.scrollKey = "col:__all__";
    this.renderTaskGroup(allBody, sortedAll, "col:__all__");

    for (const l of lists) {
      const col = board.createDiv("sx-col");
      col.dataset.list = l.name;
      this.bindListDropTarget(col, l.name);

      const head = col.createDiv("sx-col-head");
      head.draggable = true;
      this.bindColumnDrag(head, col, l.name);

      const iconBadge = head.createSpan("sx-list-ic c-" + this.store.colorOf(l.name));
      setIcon(iconBadge, this.store.iconOf(l.name));
      iconBadge.addEventListener("click", (ev) => {
        ev.stopPropagation();
        new ListAppearanceModal(this.app, this.store, l.name).open();
      });

      head.createSpan("sx-col-name").setText(l.name);
      const ordered = this.sortRows(l.tasks.map((task) => ({ list: l, task }))).filter((r) => this.visibleInBoard(r.task));
      this.colCount(head, ordered.filter((r) => r.task.status === " ").length);

      this.addSectionAddButton(head, tr("common.newTaskIn", { name: l.name }), () =>
        this.openContextAddModal({ defaultList: l.name })
      );

      const more = head.createSpan("sx-col-more");
      setIcon(more, "ellipsis");
      more.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.openListMenu(ev, l);
      });

      const listEl = col.createDiv("sx-col-body");
      listEl.dataset.scrollKey = `col:${l.name}`;
      this.renderTaskGroup(listEl, ordered, `col:${l.name}`, l.name);
    }

    const addCol = board.createDiv("sx-col sx-col-add");
    setIcon(addCol.createSpan("sx-add-ic"), "plus");
    addCol.createSpan().setText(tr("common.newList"));
    addCol.addEventListener("click", () => this.promptNewList());
  }

  // ---------- 2. "Unscheduled (inbox)": dedicated to collecting undated tasks ----------

  private renderUndatedInbox(board: HTMLElement) {
    board.classList.add("sx-single-col-board");
    const hideDone = !this.query && this.hideDone();
    const wrap = board.createDiv("sx-stream-wrap");
    wrap.dataset.scrollKey = "undated:main";

    let totalShown = 0;
    for (const l of this.store.lists) {
      const rows = this.sortRows(
        l.tasks
          .filter((t) => !t.due && (!hideDone || t.status === " ") && this.matchesQuery(t, l.name))
          .map((task) => ({ list: l, task }))
      );
      if (!rows.length) continue;
      totalShown += rows.length;

      const sec = wrap.createDiv("sx-list-section");
      const head = sec.createDiv("sx-list-sec-head");
      const ic = head.createSpan("sx-list-ic c-" + this.store.colorOf(l.name));
      setIcon(ic, this.store.iconOf(l.name));
      head.createSpan("sx-col-name").setText(l.name);
      this.colCount(head, rows.filter((r) => r.task.status === " ").length);
      head.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        this.openListMenu(ev, l);
      });

      const body = sec.createDiv("sx-list-sec-body");
      this.renderTaskGroup(body, rows, `undated:${l.name}`, l.name);
    }
    if (!totalShown) this.renderEmpty(wrap, tr("view.noUnscheduledTasks"));
  }

  // ---------- 3. "My day": Shiguangxu-style stacked focus feed of upcoming days ----------

  private renderMultiDayStack(board: HTMLElement) {
    board.classList.add("sx-single-col-board");
    const wrap = board.createDiv("sx-stream-wrap");
    wrap.dataset.scrollKey = "day:stack";

    const todayStr = today();
    const base = addDays(parseDateOrToday(todayStr), this.planOffset);
    const span = this.daySpan();
    const hideDone = this.hideDone();

    for (let i = 0; i < span; i++) {
      const dateObj = addDays(base, i);
      const d = fmtDate(dateObj);
      const isToday = d === todayStr;

      const allForDay = this.rowsForDay(d, isToday).filter((r) => this.matchesQuery(r.task));
      const dayIds = this.dayOrderIds(d, isToday);

      const openCount = allForDay.filter((r) => r.task.status === " ").length;
      const doneCount = allForDay.filter((r) => r.task.status === "x").length;
      const totalCount = allForDay.length;
      const visibleRows = this.sortDayRows(allForDay.filter((r) => !hideDone || r.task.status === " "));

      const card = wrap.createDiv("sx-day-card" + (isToday ? " is-today" : "") + (i === 0 ? " is-primary-day" : ""));
      this.bindDateDropTarget(card, d, dayIds);

      const collapsed = i > 0 && this.collapsedGroups.has(`day:${d}`);
      const head = card.createDiv("sx-day-card-head");
      if (i > 0) {
        const chev = head.createSpan("sx-agenda-chev");
        setIcon(chev, collapsed ? "chevron-right" : "chevron-down");
        head.addClass("is-clickable");
        head.addEventListener("click", () => {
          if (this.collapsedGroups.has(`day:${d}`)) this.collapsedGroups.delete(`day:${d}`);
          else this.collapsedGroups.add(`day:${d}`);
          this.render();
        });
      }

      const md = fmtMonthDay(dateObj);
      const rel =
        d === todayStr
          ? tr("common.today")
          : diffDays(todayStr, d) === 1
            ? tr("common.tomorrow")
            : diffDays(todayStr, d) === 2
              ? tr("common.in2Days")
              : "";
      const dayDate = `${md} ${WEEKDAYS[dateObj.getDay()]}`;
      const dayTitle = rel ? `${rel} · ${dayDate}` : `${dayDate}`;
      head.createSpan("sx-day-card-title").setText(dayTitle);
      this.colCount(head, openCount);
      this.addSectionAddButton(
        head,
        tr("common.newTaskOn", { d }),
        () => this.openContextAddModal({ dateStr: d }),
        this.dayResetOrder(d, isToday)
      );

      if (i === 0 && totalCount > 0) {
        const pct = Math.round((doneCount / totalCount) * 100);
        const prog = card.createDiv("sx-day-progress");
        const bar = prog.createDiv("sx-day-progress-bar");
        bar.createDiv("sx-day-progress-fill").style.width = `${pct}%`;
        prog.createSpan("sx-day-progress-text").setText(`${doneCount}/${totalCount} (${pct}%)`);

        const doneRows = this.sortRows(allForDay.filter((r) => r.task.status === "x" || r.task.status === "-"));
        const doneList = card.createDiv("sx-day-done-list");
        if (!doneRows.length) doneList.createDiv("sx-day-done-empty").setText(tr("common.noCompletedTasks"));
        for (const r of doneRows) {
          const failed = r.task.status === "-";
          const item = doneList.createDiv("sx-day-done-item" + (failed ? " is-fail" : ""));
          setIcon(item.createSpan("sx-day-done-ic"), failed ? "x" : "check");
          item.createSpan("sx-day-done-title").setText(r.task.title);
          item.createSpan("sx-day-done-list-name").setText(r.list.name);
          if (r.task.id === this.selectedId) item.addClass("is-selected");
          item.addEventListener("click", (ev) => {
            ev.stopPropagation();
            this.selectedId = r.task.id;
            this.render();
          });
        }

        prog.addClass("is-clickable");
        prog.setAttr("role", "button");
        prog.setAttr("tabindex", "0");
        prog.setAttr("title", `${dayTitle} · ${tr("common.tasksCompleted", { done: doneCount, count: totalCount, pct })}`);
        const applyExpanded = () => {
          prog.toggleClass("is-expanded", this.dayProgressExpanded);
          prog.setAttr("aria-expanded", String(this.dayProgressExpanded));
          doneList.toggleClass("is-hidden", !this.dayProgressExpanded);
        };
        applyExpanded();
        const toggle = () => {
          this.dayProgressExpanded = !this.dayProgressExpanded;
          applyExpanded();
        };
        prog.addEventListener("click", toggle);
        prog.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            toggle();
          }
        });
      }

      if (!collapsed) {
        const body = card.createDiv("sx-day-card-body");
        if (!visibleRows.length) body.createDiv("sx-empty sx-empty-compact").setText(tr("common.noTasks"));
        else for (const r of visibleRows) this.buildTask(body, r.list, r.task, 0, undefined, d, dayIds);
      }
    }
  }

  /** All top-level tasks covering a given day (today additionally includes overdue incomplete tasks), unaffected by search and "hide completed" */
  private rowsForDay(d: string, isToday: boolean): { list: ListInfo; task: TaskNode }[] {
    const rows: { list: ListInfo; task: TaskNode }[] = [];
    for (const l of this.store.lists) {
      for (const t of l.tasks) {
        if (taskCoversDate(t, d)) rows.push({ list: l, task: t });
        else if (isToday && t.due && t.due < d && t.status === " ") rows.push({ list: l, task: t });
      }
    }
    return rows;
  }

  /** Day view sort: by the `[order::n]` field in manual sort mode, otherwise by the current sort mode */
  private sortDayRows<T extends { task: TaskNode }>(rows: T[]): T[] {
    return this.sortMode() === "manual" ? sortByDayOrder(rows) : this.sortRows(rows);
  }

  /** Drag-sortable incomplete tasks of a day, in the current display order (renumbered accordingly after dragging) */
  private dayOrderIds(d: string, isToday: boolean): string[] {
    return this.sortDayRows(this.rowsForDay(d, isToday).filter((r) => r.task.status === " ")).map((r) => r.task.id);
  }

  /** Drag to sort within a day: switch to manual sort and rewrite the `[order::n]` indices of that day's tasks */
  private async reorderWithinDay(dayIds: string[], draggedId: string, beforeId: string | null) {
    const st = this.store.getSettings();
    if (st.sortMode !== "manual") {
      st.sortMode = "manual";
      await this.saveSettings();
    }
    // On success reorderDay triggers an update event and re-render; if the order didn't change the sort mode switch still needs to be reflected
    if (!(await this.store.reorderDay(dayIds, draggedId, beforeId))) this.render();
  }

  /** Task row in a day card: dropping another task of the same day places it before this task; tasks from other dates are left to the day card (reschedule) */
  private bindDayReorderTarget(row: HTMLElement, taskId: string, dayIds: string[]) {
    const accepts = () => !!this.draggingTaskId && this.draggingTaskId !== taskId && dayIds.includes(this.draggingTaskId);
    row.addEventListener("dragover", (ev) => {
      if (!accepts()) return;
      ev.preventDefault();
      ev.stopPropagation();
      row.classList.add("is-drop-before");
    });
    row.addEventListener("dragleave", () => row.classList.remove("is-drop-before"));
    row.addEventListener("drop", (ev) => {
      row.classList.remove("is-drop-before");
      if (!accepts()) return;
      const draggedId = this.draggingTaskId!;
      ev.preventDefault();
      ev.stopPropagation();
      void this.reorderWithinDay(dayIds, draggedId, taskId);
    });
  }

  // ---------- 4. "My week": clean single-column vertical layout (no more 7 columns of empty space) ----------

  private renderWeekSingleColumn(board: HTMLElement) {
    board.classList.add("sx-single-col-board");
    const wrap = board.createDiv("sx-stream-wrap");
    wrap.dataset.scrollKey = "week:stream";

    const todayStr = today();
    const base = addDays(parseDateOrToday(todayStr), this.planOffset);
    const monday = addDays(base, -((base.getDay() + 6) % 7));
    const hideDone = this.hideDone();

    for (let i = 0; i < 7; i++) {
      const dateObj = addDays(monday, i);
      const d = fmtDate(dateObj);
      const isToday = d === todayStr;

      const rows = this.rowsForDay(d, isToday).filter((r) => this.matchesQuery(r.task) && (!hideDone || r.task.status === " "));
      const sorted = this.sortDayRows(rows);
      const dayIds = this.dayOrderIds(d, isToday);
      const openCount = sorted.filter((r) => r.task.status === " ").length;

      const card = wrap.createDiv("sx-day-card" + (isToday ? " is-today" : ""));
      this.bindDateDropTarget(card, d, dayIds);

      const head = card.createDiv("sx-day-card-head");
      const md = fmtMonthDay(dateObj);
      head.createSpan("sx-day-card-title").setText(`${WEEKDAYS[dateObj.getDay()]} · ${md}${isToday ? tr("view.todaySuffix") : ""}`);
      this.colCount(head, openCount);
      this.addSectionAddButton(
        head,
        tr("common.newTaskOn", { d }),
        () => this.openContextAddModal({ dateStr: d }),
        this.dayResetOrder(d, isToday)
      );

      const body = card.createDiv("sx-day-card-body");
      if (!sorted.length) body.createDiv("sx-empty sx-empty-compact").setText(tr("common.noTasks"));
      else for (const r of sorted) this.buildTask(body, r.list, r.task, 0, undefined, d, dayIds);
    }
  }

  // ---------- 5. "My month": compact green completion heatmap calendar on the left (no lunar calendar/solar terms) + continuously scrolling detail feed on the right ----------

  private renderMonthHeatmap(board: HTMLElement) {
    board.classList.add("sx-month-board");
    const y = this.monthCursor.getFullYear();
    const m = this.monthCursor.getMonth();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const offset = (new Date(y, m, 1).getDay() + 6) % 7;
    const todayStr = today();

    // Ensure monthSelectedDate lies within the month being shown
    const monthPrefix = `${y}-${pad(m + 1)}-`;
    if (!this.monthSelectedDate.startsWith(monthPrefix)) {
      this.monthSelectedDate = todayStr.startsWith(monthPrefix) ? todayStr : `${monthPrefix}01`;
    }

    // Group the month's tasks by date (completion records go under completedAt first, incomplete tasks under due)
    const byDay = new Map<string, { list: ListInfo; task: TaskNode }[]>();
    const doneCountByDay = new Map<string, number>();
    const openCountByDay = new Map<string, number>();
    let monthDoneTotal = 0;
    let activeDays = 0;

    for (const l of this.store.lists) {
      for (const t of l.tasks) {
        if (!this.matchesQuery(t)) continue;
        if (t.status === "x") {
          const bucketDate = t.completedAt || t.due;
          if (!bucketDate || !bucketDate.startsWith(monthPrefix)) continue;
          if (!byDay.has(bucketDate)) byDay.set(bucketDate, []);
          byDay.get(bucketDate)?.push({ list: l, task: t });
          doneCountByDay.set(bucketDate, (doneCountByDay.get(bucketDate) || 0) + 1);
          monthDoneTotal++;
        } else if (t.status === " " && t.startDate && t.due && t.startDate < t.due) {
          for (let dd = 1; dd <= daysInMonth; dd++) {
            const ds = `${y}-${pad(m + 1)}-${pad(dd)}`;
            if (ds >= t.startDate && ds <= t.due) {
              if (!byDay.has(ds)) byDay.set(ds, []);
              byDay.get(ds)?.push({ list: l, task: t });
              openCountByDay.set(ds, (openCountByDay.get(ds) || 0) + 1);
            }
          }
        } else {
          const bucketDate = t.due || t.startDate;
          if (!bucketDate || !bucketDate.startsWith(monthPrefix)) continue;
          if (!byDay.has(bucketDate)) byDay.set(bucketDate, []);
          byDay.get(bucketDate)?.push({ list: l, task: t });
          if (t.status === " ") {
            openCountByDay.set(bucketDate, (openCountByDay.get(bucketDate) || 0) + 1);
          }
        }
      }
    }
    for (const c of doneCountByDay.values()) if (c > 0) activeDays++;

    const split = board.createDiv("sx-month-split");

    // Left: compact green heatmap calendar panel (lunar calendar and solar terms not shown)
    const left = split.createDiv("sx-hm-panel");
    const summary = left.createDiv("sx-hm-summary");
    const sumLeft = summary.createDiv("sx-hm-sum-left");
    sumLeft.createDiv("sx-hm-stat").setText(tr("view.doneThisMonth", { monthDoneTotal }));
    sumLeft.createDiv("sx-hm-stat-sub").setText(tr("view.activeDays", { count: activeDays }));
    const mNav = summary.createDiv("sx-hm-mobile-nav");
    mNav.createEl("button", { cls: "sx-hm-mnav-btn", text: "‹" }).addEventListener("click", () => {
      this.monthCursor = new Date(y, m - 1, 1); this.monthSelectedDate = fmtDate(this.monthCursor); this.needScrollMonthToSelected = true; this.render();
    });
    mNav.createEl("button", { cls: "sx-hm-mnav-btn", text: tr("common.thisMonth") }).addEventListener("click", () => {
      const d = new Date(); this.monthCursor = new Date(d.getFullYear(), d.getMonth(), 1); this.monthSelectedDate = today(); this.needScrollMonthToSelected = true; this.render();
    });
    mNav.createEl("button", { cls: "sx-hm-mnav-btn", text: "›" }).addEventListener("click", () => {
      this.monthCursor = new Date(y, m + 1, 1); this.monthSelectedDate = fmtDate(this.monthCursor); this.needScrollMonthToSelected = true; this.render();
    });

    const calGrid = left.createDiv("sx-hm-grid");
    for (const w of tr("date.weekdaysMin", { returnObjects: true })) {
      calGrid.createDiv("sx-hm-wd").setText(w);
    }
    for (let i = 0; i < offset; i++) calGrid.createDiv("sx-hm-cell is-blank");

    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${y}-${pad(m + 1)}-${pad(d)}`;
      const doneN = doneCountByDay.get(ds) || 0;
      const openN = openCountByDay.get(ds) || 0;
      const level = doneN === 0 ? 0 : doneN === 1 ? 1 : doneN === 2 ? 2 : doneN <= 4 ? 3 : 4;

      const cell = calGrid.createDiv(
        `sx-hm-cell hm-${level}` +
          (ds === todayStr ? " is-today" : "") +
          (ds === this.monthSelectedDate ? " is-selected" : "")
      );
      cell.title = tr("view.heatmapTooltip", { ds, doneN, openN });
      this.bindDateDropTarget(cell, ds);

      cell.createSpan("sx-hm-num").setText(String(d));
      if (openN > 0) cell.createSpan("sx-hm-open-dot");

      cell.addEventListener("click", () => {
        this.monthSelectedDate = ds;
        this.needScrollMonthToSelected = true;
        this.render();
      });
    }

    // Heatmap legend
    const legend = left.createDiv("sx-hm-legend");
    legend.createSpan().setText(tr("view.heatmapLess"));
    for (let lv = 0; lv <= 4; lv++) legend.createSpan(`sx-hm-leg-box hm-${lv}`);
    legend.createSpan().setText(tr("view.heatmapMore"));

    // Right: continuously scrolling detail feed for the whole month (selected day centered, previous day above, next day below)
    const right = split.createDiv("sx-month-stream");
    right.dataset.scrollKey = `month-stream:${y}-${m}`;

    const selDateObj = parseDateOrToday(this.monthSelectedDate);
    const prevDs = fmtDate(addDays(selDateObj, -1));
    const nextDs = fmtDate(addDays(selDateObj, 1));

    // Render the whole month by day: all dates this month with tasks + the selected day and the two days around it, keeping the context above and below continuous
    const renderDates: string[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${y}-${pad(m + 1)}-${pad(d)}`;
      if (byDay.has(ds) || ds === this.monthSelectedDate || ds === prevDs || ds === nextDs) {
        renderDates.push(ds);
      }
    }

    for (const ds of renderDates) {
      const dObj = parseDateOrToday(ds);
      const rawRows = byDay.get(ds) || [];
      const rows = this.sortRows(this.monthOnlyDone ? rawRows.filter((r) => r.task.status === "x") : rawRows);
      const doneN = rows.filter((r) => r.task.status === "x").length;
      const openN = rows.filter((r) => r.task.status === " ").length;
      const isSelected = ds === this.monthSelectedDate;

      const card = right.createDiv("sx-month-day-card" + (isSelected ? " is-active-day" : "") + (ds === todayStr ? " is-today" : ""));
      card.dataset.date = ds;
      this.bindDateDropTarget(card, ds);

      const head = card.createDiv("sx-day-card-head");
      head.createSpan("sx-day-card-title").setText(`${fmtMonthDay(dObj)} ${WEEKDAYS[dObj.getDay()]}${ds === todayStr ? tr("common.todaySuffix") : ""}`);
      const badgeText =
        doneN > 0
          ? tr("view.badgeDone", { doneN }) + (openN > 0 ? tr("view.badgeOpenSuffix", { openN }) : "")
          : openN > 0
            ? tr("view.badgeOpen", { openN })
            : tr("view.free");
      this.colCount(head, rows.length, badgeText);
      this.addSectionAddButton(head, tr("view.newTaskOn", { ds }), () =>
        this.openContextAddModal({ dateStr: ds })
      );

      const body = card.createDiv("sx-day-card-body");
      if (!rows.length) {
        body.createDiv("sx-empty sx-empty-compact").setText(tr("view.noTasksOnThisDay"));
      } else {
        for (const r of rows) this.buildTask(body, r.list, r.task, 0, undefined, ds);
      }
    }
  }

  // ---------- 6. "Schedule" option B: hourly timeline view (07:00–23:00) ----------

  private renderHourlySchedule(board: HTMLElement) {
    board.classList.add("sx-single-col-board");
    const wrap = board.createDiv("sx-timeline-wrap");
    wrap.dataset.scrollKey = "schedule:timeline";

    const todayStr = today();
    const dateObj = addDays(parseDateOrToday(todayStr), this.scheduleOffset);
    const dStr = fmtDate(dateObj);
    const isToday = dStr === todayStr;
    const hideDone = this.hideDone();

    const dayHead = wrap.createDiv("sx-timeline-datebar");
    dayHead.createSpan("sx-timeline-date").setText(`${dStr} ${WEEKDAYS[dateObj.getDay()]}${isToday ? tr("common.todaySuffix") : ""}`);

    const allDayRows: { list: ListInfo; task: TaskNode }[] = [];
    const byHour = new Map<number, { list: ListInfo; task: TaskNode }[]>();

    for (const l of this.store.lists) {
      for (const t of l.tasks) {
        if (hideDone && t.status !== " ") continue;
        if (!this.matchesQuery(t)) continue;
        const matchDay = taskCoversDate(t, dStr) || (isToday && t.due && t.due < dStr && t.status === " ");
        if (!matchDay) continue;
        if (t.time) {
          const h = Math.max(7, Math.min(23, Number(t.time.split(":")[0]) || 9));
          if (!byHour.has(h)) byHour.set(h, []);
          byHour.get(h)?.push({ list: l, task: t });
        } else {
          allDayRows.push({ list: l, task: t });
        }
      }
    }

    // All-day / no specific time area (can be dragged to an hour slot below to set the time automatically)
    const allDayCard = wrap.createDiv("sx-timeline-allday");
    const adHead = allDayCard.createDiv("sx-timeline-allday-head");
    adHead.createSpan().setText(tr("view.allDayNoTime"));
    this.colCount(adHead, allDayRows.length);
    if (allDayRows.length) {
      const adBody = allDayCard.createDiv("sx-timeline-allday-body");
      for (const r of this.sortRows(allDayRows)) this.buildTask(adBody, r.list, r.task, 0, undefined, dStr);
    }

    // 07:00 - 23:00 hourly timeline
    const grid = wrap.createDiv("sx-timeline-grid");
    const nowHour = new Date().getHours();
    const nowMin = new Date().getMinutes();

    for (let h = 7; h <= 23; h++) {
      const hourStr = `${pad(h)}:00`;
      const row = grid.createDiv("sx-tl-row" + (isToday && h === nowHour ? " is-now-hour" : ""));
      row.createDiv("sx-tl-label").setText(hourStr);

      const slot = row.createDiv("sx-tl-slot");
      if (isToday && h === nowHour) {
        const line = slot.createDiv("sx-tl-nowline");
        line.style.top = `${Math.round((nowMin / 60) * 100)}%`;
      }

      // Drag a task onto this hour slot → automatically set to this date + HH:00
      slot.addEventListener("dragover", (ev) => {
        if (ev.dataTransfer?.types.includes("text/shixu-task")) {
          ev.preventDefault();
          slot.classList.add("is-drag-over");
        }
      });
      slot.addEventListener("dragleave", () => slot.classList.remove("is-drag-over"));
      slot.addEventListener("drop", (ev) => {
      void (async () => {
        slot.classList.remove("is-drag-over");
        const taskId = ev.dataTransfer?.getData("text/shixu-task");
        if (taskId) {
          ev.preventDefault();
          await this.store.update(taskId, { due: dStr, time: hourStr });
          new Notice(tr("view.scheduledFor", { hourStr }));
        }

      })();
    });

      // Click an empty slot to create an event at that time directly
      slot.addEventListener("click", (ev) => {
        if (ev.target !== slot) return;
        new AddTaskModal(this.app, this.store, {
          dateStr: dStr,
          timeStr: hourStr,
          defaultList: this.lastAddList,
          onDone: (ln) => (this.lastAddList = ln),
        }).open();
      });

      const items = (byHour.get(h) || []).sort((a, b) => (a.task.time || "").localeCompare(b.task.time || ""));
      for (const r of items) {
        const block = slot.createDiv(
          "sx-tl-event c-" + this.store.colorOf(r.list.name) + (r.task.status !== " " ? " is-done" : "")
        );
        this.bindTaskDrag(block, r.task.id);
        const chk = block.createEl("button", { cls: "sx-circle c-" + this.store.colorOf(r.list.name) });
        chk.setText(r.task.status === "x" ? "✓" : r.task.status === "-" ? "✕" : "");
        chk.addEventListener("click", (ev) => {
          ev.stopPropagation();
          void this.store.toggle(r.task.id);
        });
        block.createSpan("sx-tl-time").setText(r.task.time || hourStr);
        block.createSpan("sx-tl-title").setText(r.task.title);
        block.addEventListener("click", (ev) => {
          ev.stopPropagation();
          this.selectedId = r.task.id;
          this.render();
        });
      }
    }
  }

  // ---------- 7. "Quadrants" (supports enlarging a single quadrant to full screen for focus) ----------

  private renderQuadrant(board: HTMLElement) {
    const hideDone = !this.query && this.hideDone();
    const quads: { title: string; idx: string; cls: string; test: (t: TaskNode) => boolean; imp: boolean; urg: boolean }[] = [
      { title: tr("common.importantUrgent"), idx: "Ⅰ", cls: "q1", imp: true, urg: true, test: (t) => t.important && t.urgent },
      { title: tr("view.importantNotUrgent"), idx: "Ⅱ", cls: "q2", imp: true, urg: false, test: (t) => t.important && !t.urgent },
      { title: tr("view.urgentNotImportant"), idx: "Ⅲ", cls: "q3", imp: false, urg: true, test: (t) => !t.important && t.urgent },
      { title: tr("view.neitherImportantNorUrgent"), idx: "Ⅳ", cls: "q4", imp: false, urg: false, test: (t) => !t.important && !t.urgent },
    ];
    const grid = board.createDiv("sx-quad-grid" + (this.expandedQuad ? " is-zoomed" : ""));
    for (const q of quads) {
      if (this.expandedQuad && this.expandedQuad !== q.cls) continue;
      const card = grid.createDiv("sx-quad-card " + q.cls);
      card.addEventListener("dragover", (ev) => {
        if (ev.dataTransfer?.types.includes("text/shixu-task")) {
          ev.preventDefault();
          card.classList.add("is-drag-over");
        }
      });
      card.addEventListener("dragleave", (ev) => {
        if (!card.contains(ev.relatedTarget as Node)) card.classList.remove("is-drag-over");
      });
      card.addEventListener("drop", (ev) => {
      void (async () => {
        card.classList.remove("is-drag-over");
        const taskId = ev.dataTransfer?.getData("text/shixu-task");
        if (taskId) {
          ev.preventDefault();
          await this.store.update(taskId, { important: q.imp, urgent: q.urg });
          new Notice(tr("view.movedToQuadrant", { title: q.title }));
        }

      })();
    });

      const head = card.createDiv("sx-quad-head");
      head.createSpan("sx-quad-idx").setText(q.idx);
      head.createSpan("sx-quad-title").setText(q.title);

      const rows: { list: ListInfo; task: TaskNode }[] = [];
      for (const l of this.store.lists) {
        if (this.quadListFilter && l.name !== this.quadListFilter) continue;
        for (const t of l.tasks) {
          if ((!hideDone || t.status === " ") && q.test(t) && this.matchesQuadDateFilter(t) && this.matchesQuery(t)) {
            rows.push({ list: l, task: t });
          }
        }
      }
      const sorted = this.sortRows(rows);
      this.colCount(head, sorted.filter((r) => r.task.status === " ").length);

      const addDefaultDate = this.quadDateFilter === "today" ? today() : this.quadDateFilter === "custom" ? this.quadCustomDate : undefined;
      this.addSectionAddButton(head, tr("view.newTaskInQuadrant", { title: q.title }), () =>
        this.openContextAddModal({
          dateStr: addDefaultDate,
          important: q.imp,
          urgent: q.urg,
          defaultList: this.quadListFilter || null,
        })
      );

      const zoomBtn = head.createEl("button", { cls: "sx-icon-btn sx-quad-zoom", title: this.expandedQuad ? tr("view.backTo2x2") : tr("view.focusThisQuadrant") });
      setIcon(zoomBtn, this.expandedQuad ? "minimize-2" : "maximize-2");
      zoomBtn.addEventListener("click", () => {
        this.expandedQuad = this.expandedQuad === q.cls ? null : q.cls;
        this.render();
      });

      const body = card.createDiv("sx-quad-body");
      body.dataset.scrollKey = `quad:${q.cls}`;
      if (!sorted.length) this.renderEmpty(body, tr("common.noTasks"));
      else for (const r of sorted) this.buildTask(body, r.list, r.task, 0);
    }
  }

  // ---------- 8. "Repeat" view ----------

  private renderRepeatBoard(board: HTMLElement) {
    const hideDone = this.hideDone();
    // key is the standard repeat rule (custom rules go under "custom"), label is the display name
    const buckets: { key: string; label: string; icon: string; items: { list: ListInfo; task: TaskNode }[] }[] = [
      { key: "every day", label: humanRepeat("every day"), icon: "sun", items: [] },
      { key: "every weekday", label: humanRepeat("every weekday"), icon: "briefcase", items: [] },
      { key: "every week", label: humanRepeat("every week"), icon: "calendar-days", items: [] },
      { key: "every month", label: humanRepeat("every month"), icon: "calendar", items: [] },
      { key: "every year", label: humanRepeat("every year"), icon: "sparkles", items: [] },
      { key: "custom", label: tr("view.custom"), icon: "sliders", items: [] },
    ];

    for (const l of this.store.lists) {
      for (const t of l.tasks) {
        if (!t.repeat) continue;
        if (hideDone && t.status !== " ") continue;
        if (!this.matchesQuery(t)) continue;
        const r = canonicalRepeat(t.repeat);
        const bucket = buckets.find((b) => b.key === r) || buckets[buckets.length - 1];
        bucket.items.push({ list: l, task: t });
      }
    }

    for (const b of buckets) {
      if (b.key === "every year" && !b.items.length) continue;
      const col = board.createDiv("sx-col");
      const head = col.createDiv("sx-col-head");
      setIcon(head.createSpan("sx-col-head-ic"), b.icon);
      head.createSpan("sx-col-name").setText(b.label);
      this.colCount(head, b.items.filter((x) => x.task.status === " ").length);

      if (b.key !== "custom") {
        this.addSectionAddButton(head, tr("view.newRecurringTask", { label: b.label }), () =>
          this.openContextAddModal({ dateStr: today(), repeat: b.key })
        );
      }

      const body = col.createDiv("sx-col-body");
      body.dataset.scrollKey = `repeat:${b.key}`;
      this.renderTaskGroup(body, this.sortRows(b.items), `repeat:${b.key}`);
    }
  }

  // ---------- 9. "Memos" (supports drag-to-categorize + Ctrl/Cmd+E to toggle preview) ----------

  /** Memo categories: memos in the root folder go under the internal key UNCATEGORIZED (see memoCategoryLabel for the display name) */
  private memoCategory(f: TFile): string {
    const folder = this.store.memoFolder;
    return f.parent?.path === folder ? UNCATEGORIZED : f.parent?.name || UNCATEGORIZED;
  }

  private memoCategoryLabel(c: string): string {
    return c === UNCATEGORIZED ? tr("view.uncategorized") : c;
  }

  private getMemoSubfolders(): string[] {
    const folder = this.store.memoFolder;
    const rootFolder = getFolder(this.app.vault, folder);
    const names = new Set<string>();
    if (rootFolder) {
      for (const ch of rootFolder.children) {
        if (ch instanceof TFolder && ch.path !== this.store.folder) names.add(ch.name);
      }
    }
    return [...names];
  }

  private async renderMemo(board: HTMLElement) {
    const token = ++this.memoRenderToken;
    board.empty();
    const folder = this.store.memoFolder;
    const files = this.store.memoFiles();
    const catSet = new Set<string>([...files.map((f) => this.memoCategory(f)), ...this.getMemoSubfolders()]);
    const categories = [...catSet].sort((a, b) => (a === UNCATEGORIZED ? 1 : b === UNCATEGORIZED ? -1 : a.localeCompare(b, "zh")));

    const wrap = board.createDiv("sx-memo");
    const side = wrap.createDiv("sx-memo-side");

    const mk = (label: string, value: string | null, count: number) => {
      const it = side.createDiv("sx-rail-item" + (this.memoFolder === value ? " is-active" : ""));
      it.createSpan().setText(label);
      it.createSpan("sx-col-count").setText(String(count));

      // Support dragging memos onto categories on the left to categorize them
      if (value !== null) {
        it.addEventListener("dragover", (ev) => {
          if (ev.dataTransfer?.types.includes("text/shixu-memo")) {
            ev.preventDefault();
            it.classList.add("is-drag-over");
          }
        });
        it.addEventListener("dragleave", () => it.classList.remove("is-drag-over"));
        it.addEventListener("drop", (ev) => {
      void (async () => {
          it.classList.remove("is-drag-over");
          const memoPath = ev.dataTransfer?.getData("text/shixu-memo");
          if (!memoPath) return;
          ev.preventDefault();
          const f = this.app.vault.getAbstractFileByPath(memoPath);
          if (!(f instanceof TFile)) return;
          if (this.pendingMemoFlush) await this.pendingMemoFlush();
          const dir = value === UNCATEGORIZED ? folder : `${folder}/${value}`;
          if (!isRootFolder(normalizePath(dir))) await this.app.vault.createFolder(normalizePath(dir)).catch(() => {});
          const target = normalizePath(`${dir}/${f.name}`);
          if (target === f.path) return;
          await this.app.fileManager.renameFile(f, target);
          if (this.selectedMemo === f.path) this.selectedMemo = target;
          new Notice(tr("view.movedToCategory", { category: this.memoCategoryLabel(value) }));
          this.render();

      })();
    });
      }

      it.addEventListener("click", () => {
      void (async () => {
        if (this.pendingMemoFlush) {
          await this.pendingMemoFlush();
          this.pendingMemoFlush = null;
        }
        this.memoFolder = value;
        this.selectedMemo = null;
        this.render();

      })();
    });
    };

    mk(tr("common.all"), null, files.length);
    for (const c of categories) mk(this.memoCategoryLabel(c), c, files.filter((x) => this.memoCategory(x) === c).length);

    const addCat = side.createDiv("sx-rail-item sx-rail-add");
    addCat.setText(tr("view.newCategory"));
    addCat.addEventListener("click", () => {
      new TextPromptModal(this.app, {
        title: tr("view.newMemoCategory"),
        onSubmit: async (name) => {
          const safe = name.replace(/[\\/:*?"<>|]/g, "_");
          await this.app.vault.createFolder(normalizePath(`${folder}/${safe}`)).catch(() => {});
          this.memoFolder = safe;
          this.selectedMemo = null;
          this.render();
        },
      }).open();
    });

    const listEl = wrap.createDiv("sx-memo-list");
    listEl.dataset.scrollKey = "memo:list";
    const q = this.memoQuery.toLowerCase();
    const shown = files
      .filter((f) => (this.memoFolder === null || this.memoCategory(f) === this.memoFolder) && (!q || f.basename.toLowerCase().includes(q)))
      .sort((a, b) => b.stat.mtime - a.stat.mtime);

    const addBtn = listEl.createDiv("sx-memo-add");
    setIcon(addBtn.createSpan("sx-btn-ic"), "plus");
    addBtn.createSpan().setText(tr("common.newMemo"));
    addBtn.addEventListener("click", () => this.createMemo());

    if (!shown.length) {
      this.renderEmpty(listEl, tr("view.noMemos"));
    } else {
      for (const f of shown) {
        const it = listEl.createDiv("sx-memo-item" + (this.selectedMemo === f.path ? " is-selected" : ""));
        it.draggable = true;
        it.addEventListener("dragstart", (ev) => {
          ev.dataTransfer?.setData("text/shixu-memo", f.path);
          if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
        });
        it.createDiv("sx-memo-title").setText(f.basename);
        it.createDiv("sx-memo-meta").setText(this.memoCategoryLabel(this.memoCategory(f)) + " · " + humanDate(fmtDate(new Date(f.stat.mtime))));
        it.addEventListener("click", () => {
      void (async () => {
          if (this.pendingMemoFlush) {
            await this.pendingMemoFlush();
            this.pendingMemoFlush = null;
          }
          this.selectedMemo = f.path;
          this.render();

      })();
    });
      }
    }

    const detail = wrap.createDiv("sx-memo-detail");
    const file = shown.find((f) => f.path === this.selectedMemo) || shown[0];
    if (!file) {
      this.renderEmpty(detail, tr("view.selectOrCreateAMemo"));
      return;
    }
    this.selectedMemo = file.path;

    let content = "";
    try {
      content = await this.app.vault.read(file);
    } catch {
      return;
    }
    if (token !== this.memoRenderToken || !detail.isConnected) return;

    const headRow = detail.createDiv("sx-memo-head");
    const title = headRow.createEl("input", { cls: "sx-detail-title", type: "text", value: file.basename });
    title.addEventListener("change", () => {
      void (async () => {
      const v = title.value.trim().replace(/[\\/:*?"<>|]/g, "_");
      if (!v || v === file.basename) {
        title.value = file.basename;
        return;
      }
      const parentPath = file.parent ? file.parent.path : "";
      const target = normalizePath(parentPath ? `${parentPath}/${v}.md` : `${v}.md`);
      if (this.app.vault.getAbstractFileByPath(target)) {
        new Notice(tr("common.aMemoWithThisNameAlready"));
        title.value = file.basename;
        return;
      }
      await this.app.fileManager.renameFile(file, target);
      this.selectedMemo = target;
      this.render();
      })();
    });

    const modeBtn = headRow.createEl("button", { cls: "sx-btn sx-btn-xs", text: this.memoPreview ? tr("view.memoEdit") : tr("view.preview"), title: "Ctrl/Cmd + E" });
    modeBtn.addEventListener("click", () => {
      void (async () => {
      if (this.pendingMemoFlush) await this.pendingMemoFlush();
      this.memoPreview = !this.memoPreview;
      this.render();

      })();
    });

    let saveTimer: number | null = null;
    let dirty = false;
    let currentVal = content;

    const foot = detail.createDiv("sx-memo-foot");
    const statusEl = foot.createSpan("sx-memo-status");
    const updateCount = (txt: string, suffix = tr("view.memoSynced")) => {
      // Count characters for Chinese, words for other languages
      const count = lang() === "zh" ? txt.replace(/\s/g, "").length : txt.trim() ? txt.trim().split(/\s+/).length : 0;
      statusEl.setText(tr("view.memoLength", { count, status: suffix }));
    };

    const flushSave = async () => {
      if (saveTimer !== null) {
        window.clearTimeout(saveTimer);
        saveTimer = null;
      }
      if (!dirty) return;
      dirty = false;
      await this.app.vault.modify(file, currentVal);
      const nowD = new Date();
      const hm = `${String(nowD.getHours()).padStart(2, "0")}:${String(nowD.getMinutes()).padStart(2, "0")}`;
      if (statusEl.isConnected) updateCount(currentVal, tr("view.memoSaved", { hm }));
    };
    this.pendingMemoFlush = flushSave;

    if (this.memoPreview) {
      const prevEl = detail.createDiv("sx-memo-preview");
      renderMarkdownPreview(prevEl, content);
      detail.insertBefore(prevEl, foot);
    } else {
      const ta = detail.createEl("textarea", { cls: "sx-memo-content" });
      ta.value = content;
      ta.addEventListener("input", () => {
        currentVal = ta.value;
        dirty = true;
        updateCount(currentVal, tr("view.memoSaving"));
        if (saveTimer !== null) window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(() => void flushSave(), 600);
      });
      detail.insertBefore(ta, foot);
    }
    updateCount(content);

    const btns = foot.createDiv("sx-detail-btns");
    const others = categories.filter((c) => c !== this.memoCategory(file));
    if (others.length) {
      const sel = btns.createEl("select", { cls: "sx-btn" });
      sel.createEl("option", { text: tr("view.moveToCategory"), value: "" });
      for (const o of others) sel.createEl("option", { value: o, text: this.memoCategoryLabel(o) });
      sel.addEventListener("change", () => {
      void (async () => {
        if (!sel.value) return;
        await flushSave();
        const dir = sel.value === UNCATEGORIZED ? folder : `${folder}/${sel.value}`;
        if (!isRootFolder(normalizePath(dir))) await this.app.vault.createFolder(normalizePath(dir)).catch(() => {});
        const target = normalizePath(`${dir}/${file.name}`);
        await this.app.fileManager.renameFile(file, target);
        this.selectedMemo = target;
        this.render();

      })();
    });
    }
    btns.createEl("button", { cls: "sx-btn", text: tr("view.openNote") }).addEventListener("click", () => {
      void (async () => {
      await flushSave();
      this.openFile(file.path);

      })();
    });
    btns.createEl("button", { cls: "sx-btn sx-btn-danger", text: tr("common.delete") }).addEventListener("click", () => {
      new ConfirmModal(this.app, {
        title: tr("view.deleteMemo"),
        message: tr("view.deleteTheMemo", { basename: file.basename }),
        confirmText: tr("common.delete"),
        danger: true,
        onConfirm: async () => {
          dirty = false;
          if (saveTimer !== null) window.clearTimeout(saveTimer);
          await this.app.fileManager.trashFile(file);
          this.selectedMemo = null;
          this.render();
          new Notice(tr("common.deleted"));
        },
      }).open();
    });
  }

  private createMemo() {
    const folder = this.store.memoFolder;
    const dir = this.memoFolder === null || this.memoFolder === UNCATEGORIZED ? folder : `${folder}/${this.memoFolder}`;
    new TextPromptModal(this.app, {
      title: tr("common.newMemo"),
      onSubmit: async (name) => {
        const safe = name.replace(/[\\/:*?"<>|]/g, "_").slice(0, 80);
        if (!safe) return;
        if (!isRootFolder(normalizePath(dir))) await this.app.vault.createFolder(normalizePath(dir)).catch(() => {});
        const target = normalizePath(`${dir}/${safe}.md`);
        if (this.app.vault.getAbstractFileByPath(target)) {
          new Notice(tr("common.aMemoWithThisNameAlready"));
          return;
        }
        const f = await this.app.vault.create(target, "");
        this.selectedMemo = f.path;
        this.memoPreview = false;
        this.render();
      },
    }).open();
  }

  // ---------- Shared task grouping, drag and drop, adding and row rendering ----------

  private renderTaskGroup(container: HTMLElement, rows: { list: ListInfo; task: TaskNode }[], colKey: string, allowInlineDropList?: string) {
    const openRows = rows.filter((r) => r.task.status === " ");
    const doneRows = rows.filter((r) => r.task.status !== " ");

    if (!openRows.length && !doneRows.length) {
      this.renderEmpty(container, tr("common.noTasks"));
      return;
    }

    for (const r of openRows) this.buildTask(container, r.list, r.task, 0, allowInlineDropList);
    if (allowInlineDropList && openRows.length) this.bindTaskDropEnd(container.createDiv("sx-task-drop-end"), allowInlineDropList);

    if (doneRows.length) {
      const expanded = !!this.query || this.expandedDoneCols.has(colKey);
      const sec = container.createDiv("sx-done-group");
      const head = sec.createDiv("sx-done-head");
      setIcon(head.createSpan("sx-done-chev"), expanded ? "chevron-down" : "chevron-right");
      head.createSpan().setText(tr("view.completedCount", { n: doneRows.length }));
      head.addEventListener("click", () => {
        if (this.expandedDoneCols.has(colKey)) this.expandedDoneCols.delete(colKey);
        else this.expandedDoneCols.add(colKey);
        this.render();
      });
      if (expanded) {
        const sortedDone = [...doneRows].sort((a, b) => (b.task.completedAt || b.task.due || "").localeCompare(a.task.completedAt || a.task.due || ""));
        const limit = this.donePageLimits.get(colKey) || 20;
        const slice = sortedDone.slice(0, limit);
        for (const r of slice) this.buildTask(sec, r.list, r.task, 0);
        if (sortedDone.length > limit) {
          const remain = sortedDone.length - limit;
          const moreBtn = sec.createEl("button", { cls: "sx-load-more-btn", text: tr("view.loadMoreLeft", { remain }) });
          moreBtn.addEventListener("click", () => {
            this.donePageLimits.set(colKey, limit + 30);
            this.render();
          });
        }
      }
    }
  }

  private bindTaskDrag(row: HTMLElement, taskId: string, inlineListName?: string) {
    if (this.isCoarsePointer()) return;
    row.draggable = true;
    row.addEventListener("dragstart", (ev) => {
      ev.stopPropagation();
      ev.dataTransfer?.setData("text/shixu-task", taskId);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      this.draggingTaskId = taskId;
      row.classList.add("is-dragging");
    });
    row.addEventListener("dragend", () => {
      this.draggingTaskId = null;
      row.classList.remove("is-dragging");
      this.contentEl.querySelectorAll(".is-drag-over, .is-drop-before").forEach((el) => el.classList.remove("is-drag-over", "is-drop-before"));
    });

    if (inlineListName) {
      row.addEventListener("dragover", (ev) => {
        if (!ev.dataTransfer?.types.includes("text/shixu-task")) return;
        ev.preventDefault();
        ev.stopPropagation();
        row.classList.add("is-drop-before");
      });
      row.addEventListener("dragleave", () => row.classList.remove("is-drop-before"));
      row.addEventListener("drop", (ev) => {
      void (async () => {
        row.classList.remove("is-drop-before");
        const draggedId = ev.dataTransfer?.getData("text/shixu-task");
        if (!draggedId || draggedId === taskId) return;
        ev.preventDefault();
        ev.stopPropagation();
        const st = this.store.getSettings();
        if (st.sortMode !== "manual") {
          st.sortMode = "manual";
          await this.saveSettings();
        }
        await this.store.moveTask(draggedId, inlineListName, taskId);

      })();
    });
    }
  }

  /** Drop zone at the end of a list: dragging a task here moves it to the end of that list (also within the same list) */
  private bindTaskDropEnd(zone: HTMLElement, listName: string) {
    if (this.isCoarsePointer()) return;
    zone.addEventListener("dragover", (ev) => {
      if (!ev.dataTransfer?.types.includes("text/shixu-task")) return;
      ev.preventDefault();
      ev.stopPropagation();
      zone.classList.add("is-drop-before");
    });
    zone.addEventListener("dragleave", () => zone.classList.remove("is-drop-before"));
    zone.addEventListener("drop", (ev) => {
      zone.classList.remove("is-drop-before");
      const draggedId = ev.dataTransfer?.getData("text/shixu-task");
      if (!draggedId) return;
      ev.preventDefault();
      ev.stopPropagation();
      void (async () => {
        const st = this.store.getSettings();
        if (st.sortMode !== "manual") {
          st.sortMode = "manual";
          await this.saveSettings();
        }
        await this.store.moveTask(draggedId, listName, null, true);
      })();
    });
  }

  private bindListDropTarget(col: HTMLElement, listName: string) {
    col.addEventListener("dragover", (ev) => {
      if (ev.dataTransfer?.types.includes("text/shixu-task") || ev.dataTransfer?.types.includes("text/shixu-col")) {
        ev.preventDefault();
        col.classList.add("is-drag-over");
      }
    });
    col.addEventListener("dragleave", (ev) => {
      if (!col.contains(ev.relatedTarget as Node)) col.classList.remove("is-drag-over");
    });
    col.addEventListener("drop", (ev) => {
      void (async () => {
      col.classList.remove("is-drag-over");
      const taskId = ev.dataTransfer?.getData("text/shixu-task");
      if (taskId) {
        ev.preventDefault();
        await this.store.moveTask(taskId, listName);
        return;
      }
      const fromList = ev.dataTransfer?.getData("text/shixu-col");
      if (fromList && fromList !== listName) {
        ev.preventDefault();
        await this.store.reorderList(fromList, listName);
      }

      })();
    });
  }

  private bindColumnDrag(head: HTMLElement, col: HTMLElement, listName: string) {
    head.addEventListener("dragstart", (ev) => {
      ev.dataTransfer?.setData("text/shixu-col", listName);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      col.classList.add("is-dragging");
    });
    head.addEventListener("dragend", () => {
      col.classList.remove("is-dragging");
      this.contentEl.querySelectorAll(".is-drag-over").forEach((el) => el.classList.remove("is-drag-over"));
    });
  }

  /** Append a `.sx-col-count` badge showing `text` (default: `n`), with an "<n> tasks" tooltip. */
  private colCount(parent: HTMLElement, n: number, text: string = String(n)) {
    parent.createSpan({ cls: "sx-col-count", text, attr: { title: tr("view.numTasks", { count: n }) } });
  }

  /** Date drop target: tasks dragged in from other dates are rescheduled; tasks in `dayIds` (already on this day) are moved to the end of the day */
  private bindDateDropTarget(el: HTMLElement, dateStr: string, dayIds?: string[]) {

    el.addEventListener("dragover", (ev) => {
      if (ev.dataTransfer?.types.includes("text/shixu-task")) {
        ev.preventDefault();
        el.classList.add("is-drag-over");
      }
    });
    el.addEventListener("dragleave", (ev) => {
      if (!el.contains(ev.relatedTarget as Node)) el.classList.remove("is-drag-over");
    });
    el.addEventListener("drop", (ev) => {
      void (async () => {
      el.classList.remove("is-drag-over");
      const taskId = ev.dataTransfer?.getData("text/shixu-task");
      if (taskId && dayIds?.includes(taskId)) {
        ev.preventDefault();
        await this.reorderWithinDay(dayIds, taskId, null);
      } else if (taskId) {
        ev.preventDefault();
        await this.store.postpone(taskId, dateStr);
        new Notice(tr("view.rescheduledTo", { date: humanDate(dateStr) }));
      }

      })();
    });
  }

  private buildQuickAdd(col: HTMLElement, listName: string) {
    const wrap = col.createDiv("sx-quickadd");
    const box = wrap.createDiv("sx-quickadd-box");
    setIcon(box.createSpan("sx-quickadd-ic"), "plus");
    const input = box.createEl("input", { type: "text", placeholder: "" });
    const preview = wrap.createDiv("sx-smart-preview");
    preview.addClass("sx-hidden");

    box.addEventListener("mousedown", (ev) => {
      if (ev.target === box) {
        ev.preventDefault();
        input.focus();
      }
    });
    input.addEventListener("input", () => renderSmartPreview(preview, input.value));
    input.addEventListener("keydown", (ev) => {
      void (async () => {
      if (isImeEvent(ev)) return;
      if (ev.key === "Enter") {
        const v = input.value.trim();
        if (!v) return;
        this.focusList = listName;
        await this.store.addTask(listName, v, undefined, this.activeTag ? { tags: [this.activeTag] } : undefined);
        input.value = "";
        preview.addClass("sx-hidden");
      } else if (ev.key === "Escape") {
        input.blur();
      }

      })();
    });
  }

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

  private renderEmpty(parent: HTMLElement, text: string, icon = "check-circle-2") {
    const empty = parent.createDiv("sx-empty");
    setIcon(empty.createDiv("sx-empty-ic"), icon);
    empty.createDiv("sx-empty-text").setText(text);
  }

  private openWikiLink(link: string) {
    void this.app.workspace.openLinkText(link, "");
  }

  private buildTask(parent: HTMLElement, list: ListInfo, t: TaskNode, depth = 0, inlineDropList?: string, contextDate?: string, dayIds?: string[]) {
    const pr = (t.important ? 2 : 0) + (t.urgent ? 1 : 0);
    const isBatchChecked = this.batchMode && this.batchIds.has(t.id);
    const depthCls = depth > 0 ? ` sx-is-subtask sx-depth-${Math.min(depth, 4)}` : "";
    const row = parent.createDiv(
      "sx-task" +
        depthCls +
        (t.status !== " " ? " is-done" : "") +
        (t.status === "-" ? " is-fail" : "") +
        (pr && t.status === " " ? ` sx-p${pr}` : "") +
        (t.id === this.selectedId || isBatchChecked ? " is-selected" : "")
    );
    row.dataset.id = t.id;
    if (!this.batchMode) this.bindTaskDrag(row, t.id, depth === 0 ? inlineDropList : undefined);
    if (!this.batchMode && depth === 0 && dayIds?.includes(t.id) && !this.isCoarsePointer()) this.bindDayReorderTarget(row, t.id, dayIds);

    const line = row.createDiv("sx-task-line");

    if (this.batchMode && depth === 0) {
      const chk = line.createEl("input", { cls: "sx-batch-chk", type: "checkbox" });
      chk.checked = isBatchChecked;
      chk.addEventListener("click", (ev) => ev.stopPropagation());
      chk.addEventListener("change", () => {
        if (chk.checked) this.batchIds.add(t.id);
        else this.batchIds.delete(t.id);
        this.syncBatchDom();
      });
    } else {
      const circle = line.createEl("button", { cls: "sx-circle c-" + this.store.colorOf(list.name) });
      circle.setText(t.status === "x" ? "✓" : t.status === "-" ? "✕" : "");
      circle.addEventListener("click", (ev) => {
        ev.stopPropagation();
        void this.store.toggle(t.id);
      });
      circle.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        this.taskMenu(ev, t, list);
      });
    }

    const text = line.createDiv("sx-task-text");
    const title = text.createDiv("sx-task-title");
    const titleSpan = title.createSpan("sx-title-text");
    renderLinkedText(titleSpan, t.title, (link) => this.openWikiLink(link));

    titleSpan.addEventListener("dblclick", (ev) => {
      if (this.batchMode) return;
      ev.stopPropagation();
      const inp = title.createEl("input", { cls: "sx-inline-edit", type: "text", value: t.title });
      titleSpan.replaceWith(inp);
      inp.focus();
      inp.select();
      inp.addEventListener("click", (cev) => cev.stopPropagation());
      let done = false;
      const commit = async (save: boolean) => {
        if (done) return;
        done = true;
        const v = inp.value.trim();
        if (save && v && v !== t.title) await this.store.update(t.id, { title: v });
        else this.render();
      };
      inp.addEventListener("keydown", (kev) => {
        if (isImeEvent(kev)) return;
        if (kev.key === "Enter") void commit(true);
        else if (kev.key === "Escape") void commit(false);
      });
      inp.addEventListener("blur", () => void commit(true));
    });

    if (t.children.length) {
      const done = t.children.filter((c) => c.status !== " ").length;
      title.createSpan("sx-task-prog").setText(`${done}/${t.children.length}`);
    }

    // Symmetric single-row layout: all secondary info (note icon, tags, repeat, date, postponed) is right-aligned, so all task rows have exactly the same height
    const meta = line.createDiv("sx-task-meta");
    if (t.note.length) {
      const noteIc = meta.createSpan("sx-meta-note-ic");
      setIcon(noteIc, "sticky-note");
      noteIc.title = t.note.join("\n");
    }
    if (t.status === " ") {
      for (const tg of t.tags || []) {
        const chip = meta.createSpan("sx-task-tag");
        chip.setText("#" + tg);
        chip.addEventListener("click", (ev) => {
          ev.stopPropagation();
          this.activeTag = this.activeTag === tg ? null : tg;
          this.render();
        });
      }
      if (t.repeat) meta.createSpan("sx-meta-rep").setText("↻ " + humanRepeat(t.repeat));
      const od = t.postponed || overdueDays(t.due);
      const isOverdue = overdueDays(t.due) > 0;
      if (t.startDate && t.due && t.startDate < t.due) {
        const totalDays = diffDays(t.startDate, t.due) + 1;
        const sObj = parseDate(t.startDate);
        const eObj = parseDate(t.due);
        const rangeTxt = sObj && eObj
          ? `${sObj.getMonth() + 1}/${sObj.getDate()}~${eObj.getMonth() + 1}/${eObj.getDate()}`
          : `${t.startDate}~${t.due}`;
        const dayIdx = contextDate && contextDate >= t.startDate && contextDate <= t.due
          ? diffDays(t.startDate, contextDate) + 1
          : 0;
        const spanTxt =
          dayIdx > 0
            ? tr("view.spanDayOf", { rangeTxt, dayIdx, totalDays })
            : tr("view.spanTotalDays", { rangeTxt, totalDays });
        meta.createSpan("sx-meta-span" + (isOverdue ? " is-overdue" : "")).setText(spanTxt + (t.time ? ` ${t.time}` : ""));
      } else if (t.due) {
        meta
          .createSpan("sx-meta-due" + (isOverdue ? " is-overdue" : ""))
          .setText(humanDate(t.due) + (t.time ? ` ${t.time}` : ""));
      } else if (t.startDate) {
        meta.createSpan("sx-meta-span").setText(tr("view.from", { date: humanDate(t.startDate) }) + (t.time ? ` ${t.time}` : ""));
      } else if (t.time) {
        meta.createSpan("sx-meta-due").setText(t.time);
      }
      if (od > 0) meta.createSpan("sx-meta-od").setText(tr("view.postponedDays", { count: od }));
    } else {
      const d = parseDate(t.completedAt);
      const wd = d ? " " + WEEKDAYS[d.getDay()] : "";
      meta.createSpan().setText((t.status === "x" ? tr("view.completedPrefix") : tr("view.failedPrefix")) + (t.completedAt ? `${t.completedAt}${wd}` : ""));
    }
    if (!meta.childElementCount && !meta.textContent) meta.remove();

    if (t.children.length) {
      const open = this.expanded.has(t.id);
      const chev = line.createEl("button", { cls: "sx-chevron" + (open ? " is-open" : "") });
      setIcon(chev, open ? "chevron-down" : "chevron-right");
      chev.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (this.expanded.has(t.id)) this.expanded.delete(t.id);
        else this.expanded.add(t.id);
        this.render();
      });
    }

    line.addEventListener("click", () => {
      if (this.batchMode && depth === 0) {
        if (this.batchIds.has(t.id)) this.batchIds.delete(t.id);
        else this.batchIds.add(t.id);
        this.syncBatchDom();
        return;
      }
      this.selectedId = t.id;
      this.render();
    });
    line.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
      this.taskMenu(ev, t, list);
    });

    // Mobile long-press (500ms) opens a quick menu (replacing right-click; cancelled automatically if the finger moves more than 10px, never interfering with vertical swiping)
    let lpTimer: number | null = null;
    let lpX = 0;
    let lpY = 0;
    let lpFired = false;
    line.addEventListener("touchstart", (ev) => {
      if (ev.touches.length !== 1) return;
      lpFired = false;
      lpX = ev.touches[0].clientX;
      lpY = ev.touches[0].clientY;
      lpTimer = window.setTimeout(() => {
        lpTimer = null;
        lpFired = true;
        try {
          if ("vibrate" in navigator && typeof navigator.vibrate === "function") {
            navigator.vibrate(15);
          }
        } catch (e) {
          console.debug(e);
        }
        this.taskMenu({ x: lpX, y: lpY }, t, list);
      }, 500);
    }, { passive: true });
    line.addEventListener("touchmove", (ev) => {
      if (lpTimer === null || !ev.touches.length) return;
      if (Math.hypot(ev.touches[0].clientX - lpX, ev.touches[0].clientY - lpY) > 10) {
        window.clearTimeout(lpTimer);
        lpTimer = null;
      }
    }, { passive: true });
    const cancelLp = () => {
      if (lpTimer !== null) {
        window.clearTimeout(lpTimer);
        lpTimer = null;
      }
    };
    line.addEventListener("touchend", (ev) => {
      cancelLp();
      if (lpFired) ev.preventDefault();
    });
    line.addEventListener("touchcancel", cancelLp, { passive: true });

    if (this.expanded.has(t.id)) {
      const openSubs = t.children.filter((c) => c.status === " ");
      const doneSubs = t.children.filter((c) => c.status !== " ");
      for (const c of openSubs) this.buildTask(row, list, c, depth + 1, undefined, contextDate);
      if (doneSubs.length) {
        const showDoneSubs = !!this.query || this.expandedDoneSubs.has(t.id);
        const subToggle = row.createDiv(`sx-sub-done-toggle sx-depth-${Math.min(depth + 1, 4)}`);
        setIcon(subToggle.createSpan("sx-done-chev"), showDoneSubs ? "chevron-down" : "chevron-right");
        subToggle.createSpan().setText(tr("common.completedSubtasks", { n: doneSubs.length }));
        subToggle.addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (this.expandedDoneSubs.has(t.id)) this.expandedDoneSubs.delete(t.id);
          else this.expandedDoneSubs.add(t.id);
          this.render();
        });
        if (showDoneSubs) {
          for (const c of doneSubs) this.buildTask(row, list, c, depth + 1, undefined, contextDate);
        }
      }
    }
  }

  private taskMenu(ev: MouseEvent | { x: number; y: number }, t: TaskNode, list: ListInfo) {
    const menu = new Menu();
    menu.addItem((m) => m.setTitle(t.status === " " ? tr("view.markComplete") : tr("common.reopen")).setIcon("check").onClick(() => this.store.toggle(t.id)));
    if (t.status === " ") {
      menu.addItem((m) => m.setTitle(tr("view.markFailed")).setIcon("x").onClick(() => this.store.toggle(t.id, true)));
    }
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(tr("view.moveToToday")).setIcon("sun").onClick(() => this.store.postpone(t.id, today())));
    menu.addItem((m) => m.setTitle(tr("view.moveToTomorrow")).setIcon("sunrise").onClick(() => this.store.postpone(t.id, fmtDate(addDays(parseDateOrToday(today()), 1)))));
    menu.addItem((m) => m.setTitle(tr("view.postponeOneWeek")).setIcon("calendar-plus").onClick(() => this.store.postpone(t.id, fmtDate(addDays(parseDateOrToday(today()), 7)))));

    const others = this.store.lists.filter((l) => l.name !== list.name);
    if (others.length) {
      menu.addSeparator();
      menu.addItem((m) => {
        m.setTitle(tr("view.moveToList")).setIcon("folder-input");
        const sub = (m as SubmenuCapableItem).setSubmenu?.();
        if (sub) {
          for (const l of others) {
            sub.addItem((s: MenuItem) => s.setTitle(l.name).onClick(() => void this.store.moveTask(t.id, l.name)));
          }
        }
      });
    }

    menu.addSeparator();
    menu.addItem((m) =>
      m.setTitle(tr("view.editDetails")).setIcon("edit-3").onClick(() => {
        this.selectedId = t.id;
        this.render();
      })
    );
    menu.addItem((m) => m.setTitle(tr("common.openFile")).setIcon("file-text").onClick(() => void this.openTaskInFile(t.id)));
    menu.addItem((m) =>
      m.setTitle(tr("common.delete")).setIcon("trash-2").onClick(async () => {
        await this.store.remove(t.id);
        if (this.selectedId === t.id) this.selectedId = null;
        new Notice(tr("common.deleted"));
      })
    );
    if ("pageX" in ev) {
      menu.showAtMouseEvent(ev);
    } else {
      menu.showAtPosition(ev);
    }
  }

  // ---------- Floating detail drawer ----------

  private buildDetail(el: HTMLElement, list: ListInfo, t: TaskNode) {
    const head = el.createDiv("sx-detail-head");
    const backBtn = head.createEl("button", { cls: "sx-mobile-back-btn", text: tr("view.back"), attr: { "data-focus-key": "back" } });
    backBtn.addEventListener("click", () => {
      void this.flushPendingEdits().then(() => {
        this.selectedId = null;
        this.render();
      });
    });

    // The list pill at the top left can be clicked to change the task's list directly (with theme-colored background + icon + dropdown arrow)
    const listColor = this.store.colorOf(list.name);
    const listPill = head.createDiv(`sx-detail-listpill sx-detail-list-picker c-${listColor}`);
    listPill.title = tr("view.clickToChangeList");
    const ic = listPill.createSpan(`sx-list-ic sx-list-ic-sm c-${listColor}`);
    setIcon(ic, this.store.iconOf(list.name));
    const ls = listPill.createEl("select", { cls: "sx-detail-list-select", title: tr("view.changeList"), attr: { "data-focus-key": "list" } });
    for (const l of this.store.lists) {
      const opt = ls.createEl("option", { text: l.name });
      opt.value = l.name;
    }
    ls.value = list.name;
    ls.addEventListener("change", () => {
      const targetName = ls.value;
      if (!targetName || targetName === list.name) return;
      void (async () => {
        await this.flushPendingEdits();
        const movedId = await this.store.moveTask(t.id, targetName);
        if (movedId) {
          this.selectedId = movedId;
          new Notice(tr("view.movedToListDetail", { targetName }));
        }
      })();
    });
    const listChev = listPill.createSpan("sx-detail-list-chev");
    setIcon(listChev, "chevron-down");

    const close = head.createEl("button", { cls: "sx-icon-btn", title: tr("view.close"), attr: { "data-focus-key": "close" } });
    setIcon(close, "x");
    close.addEventListener("click", () => {
      this.selectedId = null;
      this.render();
    });

    const body = el.createDiv("sx-detail-body");
    const title = body.createEl("textarea", { cls: "sx-detail-title sx-auto-ta", placeholder: tr("view.taskName"), attr: { "data-focus-key": "title" } });
    title.rows = 1;
    title.value = t.title;
    const resizeTitle = () => autoSizeTextarea(title, 36, 220);
    window.requestAnimationFrame(resizeTitle);
    window.setTimeout(() => {
      if (title.isConnected) resizeTitle();
    }, 60);
    title.addEventListener("input", () => {
      if (/[\r\n]/.test(title.value)) {
        const pos = title.selectionStart ?? title.value.length;
        title.value = title.value.replace(/[\r\n]+/g, " ");
        title.setSelectionRange(pos, pos);
      }
      resizeTitle();
    });
    title.addEventListener("change", () => {
      const v = title.value.replace(/[\r\n]+/g, " ").trim();
      if (!v) {
        title.value = t.title;
        resizeTitle();
      } else if (v !== t.title) {
        void this.store.update(t.id, { title: v });
      }
    });
    title.addEventListener("keydown", (ev) => {
      if (!isImeEvent(ev) && ev.key === "Enter") {
        ev.preventDefault();
        title.blur();
      }
    });

    // Note area (auto-adjusts its height to the text content)
    body.createDiv("sx-detail-label").setText(tr("view.note"));
    const note = body.createEl("textarea", { cls: "sx-detail-note sx-auto-ta", placeholder: tr("view.addANote"), attr: { "data-focus-key": "note" } });
    note.rows = 1;
    note.value = t.note.join("\n");
    window.requestAnimationFrame(() => autoSizeTextarea(note, 38, 320));
    let noteTimer: number | null = null;
    let noteDirty = false;
    const flushNote = async (emit = false) => {
      if (noteTimer !== null) {
        window.clearTimeout(noteTimer);
        noteTimer = null;
      }
      if (!noteDirty) return;
      noteDirty = false;
      const nextNote = note.value.split(/\r?\n/).filter((x) => x.trim());
      if (nextNote.join("\n") !== t.note.join("\n")) {
        await this.store.update(t.id, { note: nextNote }, emit);
      }
    };
    // While editing, date/time inputs only note the change; it is saved when leaving the input (or closing the drawer, Ctrl+Enter), see saveOnLeave
    const pendingFieldSaves: (() => void)[] = [];
    this.pendingDetailFlush = async () => {
      for (const save of pendingFieldSaves) save();
      await flushNote(false);
    };
    note.addEventListener("input", () => {
      autoSizeTextarea(note, 38, 320);
      noteDirty = true;
      if (noteTimer !== null) window.clearTimeout(noteTimer);
      noteTimer = window.setTimeout(() => void flushNote(false), 600);
    });
    note.addEventListener("blur", () => {
      void flushNote(true);
    });

    const subHead = body.createDiv("sx-detail-subhead");
    subHead.createDiv("sx-detail-label").setText(tr("view.subtasks"));
    if (t.children.length) {
      const done = t.children.filter((c) => c.status !== " ").length;
      this.colCount(subHead, t.children.length, `${done}/${t.children.length}`);
    }

    const renderDetailSub = (c: TaskNode) => {
      const r = body.createDiv("sx-subtask" + (c.status !== " " ? " is-done" : ""));
      const cb = r.createEl("input", { type: "checkbox", attr: { "data-focus-key": `sub-done:${c.id}` } });
      cb.checked = c.status !== " ";
      cb.addEventListener("change", () => void this.store.toggle(c.id));
      const ti = r.createEl("input", { type: "text", value: c.title, attr: { "data-focus-key": `sub-title:${c.id}` } });
      ti.addEventListener("change", () => {
        if (ti.value.trim()) void this.store.update(c.id, { title: ti.value.trim() });
        else ti.value = c.title;
      });
      const del = r.createEl("button", { text: "×", attr: { "data-focus-key": `sub-del:${c.id}` } });
      del.addEventListener("click", () => void this.store.remove(c.id));
    };
    const openDetailSubs = t.children.filter((c) => c.status === " ");
    const doneDetailSubs = t.children.filter((c) => c.status !== " ");
    for (const c of openDetailSubs) renderDetailSub(c);
    if (doneDetailSubs.length) {
      const dKey = "detail:" + t.id;
      const showDone = this.expandedDoneSubs.has(dKey);
      const tog = body.createDiv("sx-sub-done-toggle sx-sub-done-detail");
      setIcon(tog.createSpan("sx-done-chev"), showDone ? "chevron-down" : "chevron-right");
      tog.createSpan().setText(tr("common.completedSubtasks", { n: doneDetailSubs.length }));
      tog.addEventListener("click", () => {
        if (this.expandedDoneSubs.has(dKey)) this.expandedDoneSubs.delete(dKey);
        else this.expandedDoneSubs.add(dKey);
        this.render();
      });
      if (showDone) {
        for (const c of doneDetailSubs) renderDetailSub(c);
      }
    }

    const addSubBox = body.createDiv("sx-quickadd-box sx-sub-add-box");
    setIcon(addSubBox.createSpan("sx-quickadd-ic"), "plus");
    const addSub = addSubBox.createEl("input", { cls: "sx-sub-add", type: "text", placeholder: "", attr: { "data-focus-key": "sub-add" } });
    addSub.addEventListener("keydown", (ev) => {
      void (async () => {
      if (isImeEvent(ev)) return;
      if (ev.key === "Enter" && addSub.value.trim()) {
        ev.preventDefault();
        this.focusSubtaskInput = true;
        await this.store.addTask(list.name, addSub.value.trim(), t.id);
        addSub.value = "";
      }

      })();
    });


    // Grouped card for date, time and repeat attributes (soft light tint)
    const schedCard = body.createDiv("sx-detail-sec sx-prop-group sx-prop-date");
    const dateHead = schedCard.createDiv("sx-detail-date-head");
    dateHead.createSpan("sx-detail-label").setText(tr("view.dateRepeat"));
    if (t.startDate && t.due && t.startDate < t.due) {
      dateHead.createSpan("sx-add-span-badge").setText(tr("common.durationDays", { days: diffDays(t.startDate, t.due) + 1 }));
    }
    const spanRow = schedCard.createDiv("sx-detail-row sx-detail-pair");
    const startWrap = spanRow.createDiv("sx-add-field-col");
    startWrap.createSpan("sx-add-field-cap").setText(tr("common.startDateOptionalMultiDay"));
    const startInp = startWrap.createEl("input", { cls: "sx-field-date", type: "date", value: t.startDate || "", title: tr("view.startDateOptionalForMultiDay"), attr: { "data-focus-key": "start" } });
    /**
     * Date/time inputs: typing segment by segment fires change for every segment; saving immediately would redraw the drawer mid-input,
     * interrupting the input and storing an incomplete date (e.g. year 0002). So while focused only the change is noted, and it is saved on leaving the input;
     * changes made without focus (e.g. programmatically or via a touch picker) are still saved immediately.
     */
    const saveOnLeave = (inp: HTMLInputElement, save: () => void) => {
      let dirty = false;
      // Track focus ourselves: when typing segment by segment, Chromium reports document.activeElement as body in the change event
      let focused = false;
      const flush = () => {
        if (!dirty) return;
        dirty = false;
        save();
      };
      inp.addEventListener("focus", () => (focused = true));
      inp.addEventListener("blur", () => {
        focused = false;
        flush();
      });
      inp.addEventListener("change", () => {
        if (focused) dirty = true;
        else save();
      });
      pendingFieldSaves.push(flush);
    };
    saveOnLeave(startInp, () => {
      const nextStart = startInp.value || null;
      if (nextStart === (t.startDate || null)) return;
      const patch: Partial<TaskNode> = { startDate: nextStart };
      if (nextStart && !t.due) patch.due = nextStart;
      void this.store.update(t.id, patch);
    });
    const dueWrap = spanRow.createDiv("sx-add-field-col");
    dueWrap.createSpan("sx-add-field-cap").setText(tr("common.dueDate"));
    const due = dueWrap.createEl("input", { cls: "sx-field-date", type: "date", value: t.due || "", title: tr("common.dueDate"), attr: { "data-focus-key": "due" } });
    saveOnLeave(due, () => {
      if ((due.value || null) !== (t.due || null)) void this.store.update(t.id, { due: due.value || null });
    });

    const metaRow = schedCard.createDiv("sx-detail-row sx-detail-pair");
    const timeWrap = metaRow.createDiv("sx-add-field-col");
    timeWrap.createSpan("sx-add-field-cap").setText(tr("view.time"));
    const time = timeWrap.createEl("input", { cls: "sx-field-date", type: "time", value: t.time || "", title: tr("view.timeOptional"), attr: { "data-focus-key": "time" } });
    saveOnLeave(time, () => {
      if ((time.value || null) !== (t.time || null)) void this.store.update(t.id, { time: time.value || null });
    });

    const repWrap = metaRow.createDiv("sx-add-field-col");
    repWrap.createSpan("sx-add-field-cap").setText(tr("view.repeat"));
    const rep = repWrap.createEl("select", { cls: "sx-field-repeat", attr: { "data-focus-key": "repeat" } });
    const options = ["", "every day", "every weekday", "every week", "every month", "every year"];
    for (const o of options) {
      const opt = rep.createEl("option", { text: o ? humanRepeat(o) : tr("common.noRepeat") });
      opt.value = o;
    }
    if (t.repeat && !options.includes(t.repeat)) {
      const opt = rep.createEl("option", { text: humanRepeat(t.repeat) });
      opt.value = t.repeat;
    }
    rep.value = t.repeat || "";
    rep.addEventListener("change", () => void this.store.update(t.id, { repeat: rep.value || null }));

    if (t.status === " ") {
      const base = parseDateOrToday(today());
      const quickRow = schedCard.createDiv("sx-detail-row sx-detail-quick");
      const quickBtns: HTMLButtonElement[] = [];
      const q = (label: string, dateStr: string | null) => {
        const btn = quickRow.createEl("button", { cls: "sx-btn sx-btn-xs", text: label, attr: { "data-focus-key": `quick:${label}`, "data-focus-group": "quick" } });
        btn.addEventListener("click", () => {
          if (dateStr === null) void this.store.update(t.id, { due: null, startDate: null });
          else void this.store.postpone(t.id, dateStr);
        });
      }
      q(tr("common.today"), today());
      q(tr("common.tomorrow"), fmtDate(addDays(base, 1)));
      q(tr("view.weekend"), fmtDate(addDays(base, (6 - base.getDay() + 7) % 7 || 6)));
      q(tr("view.nextWeek"), fmtDate(addDays(base, 7)));
      q(tr("view.nextMonth"), fmtDate(new Date(base.getFullYear(), base.getMonth() + 1, Math.min(base.getDate(), new Date(base.getFullYear(), base.getMonth() + 2, 0).getDate()))));
      if (t.due || t.startDate) q(tr("common.clear"), null);
      initToolbarGroup(quickRow, quickBtns, this.detailQuickIndex, (i) => (this.detailQuickIndex = i));
    }

    // Priority: colored quadrant pills consistent with the "New task" modal
    const priHead = body.createDiv("sx-detail-date-head sx-detail-pri-head");
    priHead.createSpan("sx-detail-label").setText(tr("common.priority"));
    if (t.postponed > 0) priHead.createSpan("sx-detail-od-badge").setText(tr("view.postponedBadge", { count: t.postponed }));
    const priPills = body.createDiv("sx-detail-pri-pills");
    initPillGroup(priPills);
    const priOpts = [
      { label: tr("common.importantUrgent"), imp: true, urg: true, cls: "is-q1" },
      { label: tr("common.important"), imp: true, urg: false, cls: "is-q2" },
      { label: tr("common.urgent"), imp: false, urg: true, cls: "is-q3" },
      { label: tr("common.normal"), imp: false, urg: false, cls: "is-q4" },
    ];
    const priBtns: HTMLButtonElement[] = [];
    for (const o of priOpts) {
      const active = t.important === o.imp && t.urgent === o.urg;
      const b = priPills.createEl("button", { cls: `sx-add-pill sx-pri-pill ${o.cls}`, attr: { "data-focus-key": `pri:${o.label}`, "data-focus-group": "pri" } });
      b.createSpan("sx-pri-dot");
      createPillLabel(b, o.label);
      b.addEventListener("click", () => {
        if (active) return;
        void this.store.update(t.id, { important: o.imp, urgent: o.urg });
      });
      priBtns.push(b);
    }
    syncPillGroup(priBtns, (i) => t.important === priOpts[i].imp && t.urgent === priOpts[i].urg);

    // Tags area (soft light cyan background)
    body.createDiv("sx-detail-label").setText(tr("common.tags"));
    const tagRow = body.createDiv("sx-detail-tags sx-field-tag-box");
    for (const tg of t.tags || []) {
      const pill = tagRow.createSpan("sx-detail-tag-pill");
      pill.createSpan().setText("#" + tg);
      const rm = pill.createSpan("sx-tag-rm");
      rm.setText("×");
      rm.addEventListener("click", () => {
        void this.store.update(t.id, { tags: (t.tags || []).filter((x) => x !== tg) });
      });
    }
    const tagInput = tagRow.createEl("input", { cls: "sx-tag-input", type: "text", placeholder: tr("view.addTag"), attr: { "data-focus-key": "tag-input" } });
    const addTag = (raw: string) => {
      const clean = raw.trim().replace(/^#+/, "").replace(/\s+/g, "");
      if (clean && !isValidTag(clean)) {
        new Notice(tr("view.invalidTag"));
        return;
      }
      if (clean && !(t.tags || []).includes(clean)) {
        void this.store.update(t.id, { tags: [...(t.tags || []), clean] });
      }
    };
    const tagSuggest = new TagSuggest(this.app, tagInput, this.store, {
      multi: false,
      exclude: () => t.tags || [],
      onPick: addTag,
    });
    tagInput.addEventListener("keydown", (ev) => {
      if (isImeEvent(ev)) return;
      const plainEnter = ev.key === "Enter" && !ev.ctrlKey && !ev.metaKey;
      // While the suggestion list is open, Enter / Escape are handled by the list and no tag is added
      if ((plainEnter || ev.key === "Escape") && tagSuggest.consumes(ev)) return;
      if (ev.key === "Enter") {
        addTag(tagInput.value);
        tagInput.value = "";
      }
    });

    // Save and close via keyboard: Enter in a single-line input (and the title) commits that field and closes the drawer;
    // Ctrl/Cmd+Enter anywhere saves and closes, Ctrl/Cmd+Shift+Enter saves, completes and closes
    const saveAndClose = (markDone: boolean) => {
      const active = document.activeElement;
      // First blur the current input to trigger its change/blur save
      if (active instanceof HTMLElement && el.contains(active) && active.matches("input, textarea")) active.blur();
      void this.flushPendingEdits().then(async () => {
        if (markDone && t.status === " ") await this.store.toggle(t.id);
        if (this.selectedId === t.id) {
          this.selectedId = null;
          this.render();
        }
      });
    };
    this.detailSaveAndClose = saveAndClose;
    // While the tag suggestion list is open, key presses are handled by the list's own Scope: let Ctrl/Cmd(+Shift)+Enter save and close there too
    const onSuggestModEnter = (ev: KeyboardEvent) => {
      if (isImeEvent(ev)) return;
      tagSuggest.close();
      saveAndClose(ev.shiftKey);
      return false;
    };
    tagSuggest.scope.register(["Mod"], "Enter", onSuggestModEnter);
    tagSuggest.scope.register(["Mod", "Shift"], "Enter", onSuggestModEnter);
    el.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter" || isImeEvent(ev) || ev.altKey) return;
      const target = ev.target as HTMLElement;
      if (!(ev.ctrlKey || ev.metaKey)) {
        if (ev.shiftKey) return;
        const isTitle = target === title;
        if (!isTitle) {
          if (!(target instanceof HTMLInputElement)) return;
          if (!["text", "date", "time"].includes(target.type)) return;
          if (target.matches(".sx-sub-add, .sx-tag-input")) return;
        }
        ev.preventDefault();
        saveAndClose(false);
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      saveAndClose(ev.shiftKey);
    });

    const btns = el.createDiv("sx-detail-btns");
    const doneBtn = btns.createEl("button", { cls: "sx-btn-primary", text: t.status === " " ? tr("common.complete") : tr("common.reopen"), attr: { "data-focus-key": "btn:done", "data-focus-group": "bottom" } });
    doneBtn.addEventListener("click", () => void this.store.toggle(t.id));
    if (t.status === " ") {
      const failBtn = btns.createEl("button", { cls: "sx-btn", text: tr("view.failed"), attr: { "data-focus-key": "btn:fail", "data-focus-group": "bottom" } });
      failBtn.addEventListener("click", () => void this.store.toggle(t.id, true));
    }
    const openBtn = btns.createEl("button", { cls: "sx-btn", text: tr("common.openFile"), attr: { "data-focus-key": "btn:open", "data-focus-group": "bottom" } });
    openBtn.addEventListener("click", () => {
      void this.flushPendingEdits().then(() => this.openTaskInFile(t.id));
    });
    const delBtn = btns.createEl("button", { cls: "sx-btn sx-btn-danger", text: tr("common.delete"), attr: { "data-focus-key": "btn:delete", "data-focus-group": "bottom" } });
    delBtn.addEventListener("click", () => {
      void (async () => {
      await this.store.remove(t.id);
      this.selectedId = null;
      this.render();
      new Notice(tr("common.deleted"));

      })();
    });
  }

  private openFile(path: string) {
    if (!path) return;
    const f = this.app.vault.getAbstractFileByPath(path);
    if (f instanceof TFile) void this.app.workspace.getLeaf(false).openFile(f);
  }

  /** Open the task's list file, placing the cursor on and scrolling to the task's line */
  private async openTaskInFile(id: string) {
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

  private promptNewList() {
    new TextPromptModal(this.app, {
      title: tr("common.newList"),
      onSubmit: async (name) => {
        if (this.store.list(name)) {
          new Notice(tr("common.aListNamedAlreadyExists", { name }));
          return;
        }
        await this.store.addList(name);
        new Notice(tr("view.createdList", { name }));
      },
    }).open();
  }

  private promptRenameList(oldName: string) {
    new TextPromptModal(this.app, {
      title: tr("view.renameTitle", { oldName }),
      initial: oldName,
      onSubmit: async (name) => {
        if (name === oldName) return;
        if (this.store.list(name)) {
          new Notice(tr("common.aListNamedAlreadyExists", { name }));
          return;
        }
        await this.store.renameList(oldName, name);
        if (this.activeListName === oldName) this.activeListName = name;
        if (this.quadListFilter === oldName) this.quadListFilter = name;
        if (this.lastAddList === oldName) this.lastAddList = name;
        new Notice(tr("view.renamedTo", { name }));
      },
    }).open();
  }
}
