// Main view v3.0: minimal focused architecture · sidebar with draggable lists + list/kanban modes + green heatmap calendar with scrolling feed + single-column week + stacked multi-day day view + hourly timeline schedule + floating detail drawer
import { SORT_KEY } from "@quiet-tasks/ui-controls/sortable";
import { ItemView, Scope, WorkspaceLeaf } from "obsidian";
import { mount, unmount } from "svelte";
import QxApp from "./QxApp.svelte";
import { tr } from "@quiet-tasks/i18n";
import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
import { SEARCH_KEY_EVENT } from "@quiet-tasks/ui-obsidian/suggest/picker";
import type { TaskStore } from "#obsidian-plugin/store";
import { Section, SECTIONS } from "./sections";
import { QxViewContext } from "./context.svelte";
import { onAltArrowKey, onGlobalKey, onSearchKey, onTabKey } from "./keyboard";
import { onInlineMoveKey } from "./inlineKeys";
import { watchMenus } from "./menuWatch";
import { onPointerTypeChange } from "@quiet-tasks/ui-controls/touch";
import { checkCut, endCut, onClipboardEvent } from "./task/clipboard";
import { takeTextDrops } from "./task/textDrop";
import { negateKey } from "./filters";
import { updateViewTitles } from "./widgets";
import type { FocusTimer } from "#obsidian-plugin/focus/timer";

export const VIEW_TYPE_QX = "quiet-tasks-view";

const CLIPBOARD_EVENTS = ["copy", "cut", "paste"] as const;

export class QxView extends ItemView {
  /** State and helpers shared with the sidebar, header, boards and task widgets */
  readonly ctx: QxViewContext;
  private minuteTimer: number | null = null;
  private app_: ReturnType<typeof mount> | null = null;

  private keyHandler = (ev: KeyboardEvent) => onGlobalKey(this.ctx, ev);
  // Ctrl/Cmd+F while a field's suggestion list is open: the list's Scope has the key then, not the view's
  private searchKeyHandler = (ev: Event) => {
    if (onSearchKey(this.ctx, (ev as CustomEvent<KeyboardEvent>).detail)) ev.preventDefault();
  };
  private endTextDrops: (() => void) | null = null;
  private clipboardHandler = (ev: ClipboardEvent) => onClipboardEvent(this.ctx, ev);

  constructor(
    leaf: WorkspaceLeaf,
    store: TaskStore,
    private loadTasks: () => Promise<void>,
    saveSettings: () => Promise<void>,
    openSettings: (page?: string) => void,
    focus: FocusTimer | null = null
  ) {
    super(leaf);
    this.ctx = new QxViewContext(this.app, this.contentEl, store, saveSettings, openSettings, focus);
    this.ctx.reveal = async () => {
      await this.app.workspace.revealLeaf(leaf);
      this.app.workspace.setActiveLeaf(leaf, { focus: true });
    };
    // Ctrl/Cmd+Enter is a default Obsidian hotkey (open link in new tab); the global keymap handles and intercepts it before element listeners;
    // register it in the view's own Scope so that, when focus is inside the detail drawer, the drawer saves and closes,
    // and in an "Add task" field the task is added
    this.scope = new Scope(this.app.scope);
    const onModEnter = (ev: KeyboardEvent) => {
      const ctx = this.ctx;
      if (isImeEvent(ev)) return;
      // An "Add task" field: Ctrl/Cmd+Enter adds the task and goes on to its subtasks (or back), with Shift adds it as completed
      const active = document.activeElement;
      if (ctx.addRowSubmit && active instanceof HTMLElement && active.classList.contains("qx-addrow-input") && this.contentEl.contains(active)) {
        ctx.addRowSubmit(ev.shiftKey);
        return false;
      }
      if (!ctx.detailSaveAndClose) return;
      const detail = this.contentEl.querySelector(".qx-detail");
      if (!detail || !detail.contains(document.activeElement)) return;
      ctx.detailSaveAndClose(ev.shiftKey);
      return false;
    };
    this.scope.register(["Mod"], "Enter", onModEnter);
    this.scope.register(["Mod", "Shift"], "Enter", onModEnter);
    // @tg: implements:: [[openspec:task-operations#Moving tasks with the keyboard]]
    // @tg: implements:: [[openspec:task-operations#Indenting tasks with the keyboard]]
    // Alt+↑/↓ move the selected task. Obsidian has no default hotkey on them, but they are often bound to "Move line
    // up/down", and Obsidian's keymap would run that command before the view sees the key; a focused text field keeps them, except
    // for the title field of a row and the "Add task" fields (see `inlineKeys.ts`)
    const onMoveKey = (ev: KeyboardEvent) => {
      const active = document.activeElement;
      if (isImeEvent(ev) || !(active instanceof HTMLElement) || !this.contentEl.contains(active)) return;
      if (onInlineMoveKey(this.ctx, ev)) return false;
      // Ticking a row in batch mode leaves the focus on its checkbox, which has no use for these keys
      const field = active.tagName === "INPUT" && !active.matches(".qx-batch-chk");
      if (field || active.tagName === "TEXTAREA" || active.tagName === "SELECT" || active.isContentEditable) return;
      // On a subtask's or link's button in the drawer, the keys move that row (see sortable.ts in ui-controls)
      if (active.closest(`[${SORT_KEY}]`)) return;
      if (ev.key === "Tab") return onTabKey(this.ctx, ev) ? false : undefined;
      onAltArrowKey(this.ctx, ev);
      return false;
    };
    this.scope.register(["Alt"], "ArrowUp", onMoveKey);
    this.scope.register(["Alt"], "ArrowDown", onMoveKey);
    // Alt+→ and Alt+← make the selected task a subtask and a top-level task again
    this.scope.register(["Alt"], "ArrowRight", onMoveKey);
    this.scope.register(["Alt"], "ArrowLeft", onMoveKey);
    // Tab and Shift+Tab do the same while the setting "Tab and Shift+Tab indent tasks" is on
    this.scope.register([], "Tab", onMoveKey);
    this.scope.register(["Shift"], "Tab", onMoveKey);
    // Alt+Enter is Obsidian's "Follow link": in an "Add task" field it opens the "New task" dialog instead
    this.scope.register(["Alt"], "Enter", (ev: KeyboardEvent) => {
      const active = document.activeElement;
      if (isImeEvent(ev) || !this.ctx.addRowHandOver || !(active instanceof HTMLElement)) return;
      if (!active.classList.contains("qx-addrow-input") || !this.contentEl.contains(active)) return;
      this.ctx.addRowHandOver();
      return false;
    });
    // @tg: implements:: [[openspec:main-view#Focusing the search with Ctrl+F]]
    // Ctrl/Cmd+F is Obsidian's "Search current file", which has nothing to search here: it focuses the header's search
    // box, also from a text field. A focused element outside the view keeps the key
    this.scope.register(["Mod"], "F", (ev: KeyboardEvent) => {
      const active = document.activeElement;
      if (active && active !== document.body && !this.contentEl.contains(active)) return;
      if (onSearchKey(this.ctx, ev)) return false;
    });
  }

  getViewType() {
    return VIEW_TYPE_QX;
  }
  getDisplayText() {
    return tr("common.pluginName");
  }
  getIcon() {
    return "calendar-check";
  }

  setSection(sec: Section) {
    this.ctx.setSection(sec);
  }

  // @tg: implements:: [[openspec:main-view#Opening the view]] {reviewed: "fp:83711110a73c"}
  // @tg: implements:: [[openspec:main-view#Day rollover]] {reviewed: "fp:83711110a73c"}
  async onOpen() {
    this.registerEvent(
      this.ctx.store.on("update", () => {
        checkCut(this.ctx);
        this.render();
        // After the writes the change started, so the history files are read as they end up
        void this.ctx.store.whenHistorySaved().then(() => this.ctx.loadHistory());
      })
    );
    // Calendar events: the boards follow every change of the feeds
    if (this.ctx.calendar) this.registerEvent(this.ctx.calendar.on("update", () => this.render()));
    // The focus timer belongs to the plugin: the view follows its changes, and only the chip follows its ticks
    this.register(this.ctx.followFocus());
    // Row swipes follow the pointer: attach or drop them when a touch screen becomes the primary pointer or stops being it
    this.register(onPointerTypeChange(() => this.ctx.refresh()));
    // The plugin checks for a new day (and postpones overdue tasks); the view only follows it
    this.registerEvent(this.ctx.store.on("day-change", (prevDay: string, cur: string) => this.onDayChange(prevDay, cur)));
    this.contentEl.tabIndex = -1;
    const menus = (this.ctx.menuWatch = watchMenus(this.contentEl.ownerDocument));
    this.register(() => menus.stop());
    // @tg: implements:: [[openspec:main-view#Shortcuts in tooltips]]
    // Hotkeys change only in Obsidian's settings: look them up again when the view becomes active
    this.ctx.refreshHotkeys();
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", (leaf) => {
        if (leaf === this.leaf) this.ctx.refreshHotkeys();
      })
    );
    this.registerDomEvent(document, "keydown", (ev) => {
      if (this.app.workspace.getActiveViewOfType(QxView) !== this) return;
      const plainEscape = ev.key === "Escape" && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.shiftKey;
      // When no element has focus, the key press doesn't pass through contentEl: hand it to the view here. That happens
      // after opening the view by a command, after Escape blurs an input, and when the focused element goes away,
      // e.g. the checkbox of a task row that completing it hides (Ctrl/Cmd+Z must still undo that). While a dialog is
      // open the keys are the dialog's, also after a click on an empty place in it, when nothing has focus
      if (ev.target === document.body && !ev.defaultPrevented && !menus.dialogClosing()) onGlobalKey(this.ctx, ev);
      // Obsidian listens for Escape on window: if the current view is not a navigation view (e.g. an editor), it switches to the most recently used note tab,
      // hiding/deactivating this view. Intercept on document (before window): while this view is active, Escape is handled only by this view
      if (plainEscape) ev.preventDefault();
    });
    // Cut, copy and paste with nothing focused: the event goes to the body, not through contentEl
    for (const type of CLIPBOARD_EVENTS) {
      this.registerDomEvent(document, type, (ev: ClipboardEvent) => {
        if (this.app.workspace.getActiveViewOfType(QxView) !== this || ev.target !== document.body || menus.dialogClosing()) return;
        onClipboardEvent(this.ctx, ev);
      });
    }
    // @tg: implements:: [[openspec:main-view#Filtering from a task row]] {reviewed: "fp:ff26096aebb5"}
    // Holding Ctrl/Cmd turns the tag and list names of task rows into negative filters: track it for their hover style
    const win = this.contentEl.ownerDocument.defaultView ?? window;
    const trackNegate = (ev: KeyboardEvent) => (this.ctx.negateHeld = negateKey(ev));
    this.registerDomEvent(win, "keydown", trackNegate);
    this.registerDomEvent(win, "keyup", trackNegate);
    this.registerDomEvent(win, "blur", () => (this.ctx.negateHeld = false));
    const defSec = this.ctx.store.getSettings().defaultSection as Section | undefined;
    if (defSec && SECTIONS.some((x) => x.key === defSec)) {
      this.ctx.section = defSec;
    } else {
      this.ctx.section = "day";
    }
    if (this.ctx.section === "month") this.ctx.needScrollMonthToSelected = true;
    if (this.ctx.section === "day" || this.ctx.section === "week") this.ctx.needScrollToToday = true;
    if (this.ctx.section === "schedule") this.ctx.needScrollScheduleToNow = true;
    await this.loadTasks();
    await this.ctx.loadHistory();
    this.contentEl.empty();
    this.contentEl.classList.add("qx-root");
    this.mountApp();
    // Every minute, move the schedule's current-time line and let components that depend on the time update
    this.minuteTimer = window.setInterval(() => {
      this.ctx.clock = Date.now();
      if (this.ctx.section === "schedule" && this.ctx.scheduleOffset === 0) {
        const nowLine = this.contentEl.querySelector<HTMLElement>(".qx-tl-nowline");
        if (nowLine) {
          nowLine.style.top = `${Math.round((new Date().getMinutes() / 60) * 100)}%`;
        }
      }
    }, 60000);
  }

  async onClose() {
    // A pending cut lives in the view: closing it ends the cut
    endCut(this.ctx);
    this.ctx.discardNotice?.hide();
    if (this.minuteTimer !== null) {
      window.clearInterval(this.minuteTimer);
      this.minuteTimer = null;
    }
    await this.unmountApp();
  }

  /**
   * Build the view's content again, on the same board and with the same filters: after a change of the interface
   * language, so that every text is translated anew. Unsaved edits in the detail drawer or a memo are saved first.
   */
  // @tg: implements:: [[openspec:localization#Language setting]]
  async remount() {
    if (!this.app_) return;
    await this.unmountApp();
    this.contentEl.empty();
    this.mountApp();
    updateViewTitles(this);
  }

  private mountApp() {
    this.ctx.deferRowsUntilPainted();
    this.app_ = mount(QxApp, { target: this.contentEl, props: { ctx: this.ctx } });
    // Svelte handles component events with listeners on this same element (event delegation): add the view's
    // shortcuts after mounting, so that component handlers run first and can stop them (see onGlobalKey)
    this.contentEl.addEventListener("keydown", this.keyHandler);
    this.contentEl.addEventListener(SEARCH_KEY_EVENT, this.searchKeyHandler);
    for (const type of CLIPBOARD_EVENTS) this.contentEl.addEventListener(type, this.clipboardHandler);
    this.endTextDrops = takeTextDrops(this.ctx);
  }

  /** Stop listening, save unsaved edits of the detail drawer and memo editor, then unmount the Svelte app */
  private async unmountApp() {
    this.contentEl.removeEventListener("keydown", this.keyHandler);
    this.contentEl.removeEventListener(SEARCH_KEY_EVENT, this.searchKeyHandler);
    for (const type of CLIPBOARD_EVENTS) this.contentEl.removeEventListener(type, this.clipboardHandler);
    this.endTextDrops?.();
    // No notice for them: the user didn't finish anything, the view goes
    this.ctx.newTasks = [];
    await this.ctx.flushPendingEdits();
    if (this.app_) {
      void unmount(this.app_);
      this.app_ = null;
    }
  }

  /** Show the new day: "My month"'s selection follows it if it was on the previous day */
  // @tg: implements:: [[openspec:main-view#Day rollover]] {reviewed: "fp:753d742af673"}
  private onDayChange(prevDay: string, cur: string) {
    if (this.ctx.monthSelectedDate === prevDay) this.ctx.monthSelectedDate = cur;
    // Relative dates of the search ("date:today") follow the new day
    this.ctx.queryDay = cur;
    this.render();
  }

  /** Show changes to the store or settings */
  render() {
    this.ctx.refresh();
  }
}
