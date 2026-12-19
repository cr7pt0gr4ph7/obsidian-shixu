// Main view v3.0: minimal focused architecture · sidebar with draggable lists + list/kanban modes + green heatmap calendar with scrolling feed + single-column week + stacked multi-day day view + hourly timeline schedule + floating detail drawer
import { ItemView, Scope, WorkspaceLeaf } from "obsidian";
import { mount, unmount } from "svelte";
import ShixuApp from "./ShixuApp.svelte";
import { today } from "../parser/dates";
import { tr } from "../i18n";
import { isImeEvent } from "./ime";
import type { TaskStore } from "../store";
import { Section, SECTIONS } from "./sections";
import { ShixuViewContext } from "./context.svelte";
import { onGlobalKey } from "./keyboard";
import { negateKey } from "./filters";

export const VIEW_TYPE_SHIXU = "shixu-view";

export class ShixuView extends ItemView {
  /** State and helpers shared with the sidebar, header, boards and task widgets */
  readonly ctx: ShixuViewContext;
  private lastRenderedDay: string = today();
  private dayTickTimer: number | null = null;
  private app_: ReturnType<typeof mount> | null = null;

  private keyHandler = (ev: KeyboardEvent) => onGlobalKey(this.ctx, ev);

  constructor(leaf: WorkspaceLeaf, store: TaskStore, saveSettings: () => Promise<void>, openSettings: () => void) {
    super(leaf);
    this.ctx = new ShixuViewContext(this.app, this.contentEl, store, saveSettings, openSettings);
    // Ctrl/Cmd+Enter is a default Obsidian hotkey (open link in new tab); the global keymap handles and intercepts it before element listeners;
    // register it in the view's own Scope so that, when focus is inside the detail drawer, the drawer saves and closes,
    // and in an "Add task" field the task is added
    this.scope = new Scope(this.app.scope);
    const onModEnter = (ev: KeyboardEvent) => {
      const ctx = this.ctx;
      if (isImeEvent(ev)) return;
      // An "Add task" field: Ctrl/Cmd+Enter adds the task, with Shift as completed
      const active = document.activeElement;
      if (ctx.addRowSubmit && active instanceof HTMLElement && active.classList.contains("sx-addrow-input") && this.contentEl.contains(active)) {
        ctx.addRowSubmit(ev.shiftKey);
        return false;
      }
      if (!ctx.detailSaveAndClose) return;
      const detail = this.contentEl.querySelector(".sx-detail");
      if (!detail || !detail.contains(document.activeElement)) return;
      ctx.detailSaveAndClose(ev.shiftKey);
      return false;
    };
    this.scope.register(["Mod"], "Enter", onModEnter);
    this.scope.register(["Mod", "Shift"], "Enter", onModEnter);
    // Alt+Enter is Obsidian's "Follow link": in an "Add task" field it opens the "New task" dialog instead
    this.scope.register(["Alt"], "Enter", (ev: KeyboardEvent) => {
      const active = document.activeElement;
      if (isImeEvent(ev) || !this.ctx.addRowHandOver || !(active instanceof HTMLElement)) return;
      if (!active.classList.contains("sx-addrow-input") || !this.contentEl.contains(active)) return;
      this.ctx.addRowHandOver();
      return false;
    });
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
    this.ctx.setSection(sec);
  }

  // @tg: implements:: [[openspec:main-view#Opening the view]] {reviewed: "fp:3144ee1ec2f0"}
  // @tg: implements:: [[openspec:main-view#Day rollover]] {reviewed: "fp:3144ee1ec2f0"}
  async onOpen() {
    this.registerEvent(this.ctx.store.on("update", () => this.render()));
    this.contentEl.tabIndex = -1;
    // Obsidian listens for Escape on window: if the current view is not a navigation view (e.g. an editor), it switches to the most recently used note tab,
    // hiding/deactivating this view. Intercept on document (before window): while this view is active, Escape is handled only by this view
    this.registerDomEvent(document, "keydown", (ev) => {
      if (ev.key !== "Escape" || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      if (this.app.workspace.getActiveViewOfType(ShixuView) !== this) return;
      // When no element has focus (e.g. after pressing Escape blurs an input), the key press doesn't pass through contentEl, so hand it to the view here
      if (ev.target === document.body && !ev.defaultPrevented) onGlobalKey(this.ctx, ev);
      ev.preventDefault();
    });
    // @tg: implements:: [[openspec:main-view#Filtering from a task row]] {reviewed: "fp:054324d01222"}
    // Holding Ctrl/Cmd turns the tag and list names of task rows into negative filters: track it for their hover style
    const win = this.contentEl.ownerDocument.defaultView ?? window;
    const trackNegate = (ev: KeyboardEvent) => (this.ctx.negateHeld = negateKey(ev));
    this.registerDomEvent(win, "keydown", trackNegate);
    this.registerDomEvent(win, "keyup", trackNegate);
    this.registerDomEvent(win, "blur", () => (this.ctx.negateHeld = false));
    this.lastRenderedDay = today();
    const defSec = this.ctx.store.getSettings().defaultSection as Section | undefined;
    if (defSec && SECTIONS.some((x) => x.key === defSec)) {
      this.ctx.section = defSec;
    } else {
      this.ctx.section = "day";
    }
    if (this.ctx.section === "month") this.ctx.needScrollMonthToSelected = true;
    if (this.ctx.section === "day" || this.ctx.section === "week") this.ctx.needScrollToToday = true;
    if (this.ctx.section === "schedule") this.ctx.needScrollScheduleToNow = true;
    await this.ctx.store.load();
    this.contentEl.empty();
    this.contentEl.classList.add("sx-root");
    this.ctx.deferRowsUntilPainted();
    this.app_ = mount(ShixuApp, { target: this.contentEl, props: { ctx: this.ctx } });
    // Svelte handles component events with listeners on this same element (event delegation): add the view's
    // shortcuts after mounting, so that component handlers run first and can stop them (see onGlobalKey)
    this.contentEl.addEventListener("keydown", this.keyHandler);
    // Prevent day-rollover drift in long-running sessions: every 60 seconds check for a new day to auto-postpone and refresh, and sync the schedule's current-time line
    this.dayTickTimer = window.setInterval(() => {
      const cur = today();
      if (cur !== this.lastRenderedDay) {
        const prevDay = this.lastRenderedDay;
        this.lastRenderedDay = cur;
        if (this.ctx.monthSelectedDate === prevDay) this.ctx.monthSelectedDate = cur;
        void (async () => {
          if (this.ctx.store.getSettings().autoPostpone !== false) {
            await this.ctx.store.applyAutoPostpone();
          }
          this.render();
        })();
      } else if (this.ctx.section === "schedule" && this.ctx.scheduleOffset === 0) {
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
    if (this.ctx.pendingDetailFlush) {
      await this.ctx.pendingDetailFlush();
      this.ctx.pendingDetailFlush = null;
    }
    if (this.ctx.pendingMemoFlush) {
      await this.ctx.pendingMemoFlush();
      this.ctx.pendingMemoFlush = null;
    }
    if (this.app_) {
      void unmount(this.app_);
      this.app_ = null;
    }
  }

  /** Show changes to the store or settings */
  render() {
    this.ctx.refresh();
  }
}
