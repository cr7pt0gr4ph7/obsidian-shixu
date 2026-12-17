// Main view v3.0: minimal focused architecture · sidebar with draggable lists + list/kanban modes + green heatmap calendar with scrolling feed + single-column week + stacked multi-day day view + hourly timeline schedule + floating detail drawer
import { ItemView, Scope, MarkdownView, Notice, TFile, WorkspaceLeaf, setIcon } from "obsidian";
import { today } from "../parser/dates";
import { tr } from "../i18n";
import { AddTaskModal } from "./modals/addTask";
import { renderSmartPreview } from "./controls/smartPreview";
import { isImeEvent } from "./utils";
import type { BoardLayout, SortMode } from "../settings";
import { TaskNode, TaskStore, smartSort } from "../store";
import { Section, SECTIONS } from "./view/sections";
import type { QuadDateFilter, QuickFilter } from "./view/filters";
import { onGlobalKey } from "./view/keyboard";
import { renderView } from "./view/render";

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
  statsTrendDays: 14 | 30 = 14;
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

  private keyHandler = (ev: KeyboardEvent) => onGlobalKey(this, ev);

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
      if (ev.target === document.body && !ev.defaultPrevented) onGlobalKey(this, ev);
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

  render() {
    renderView(this);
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

  // ---------- Adding tasks ----------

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
