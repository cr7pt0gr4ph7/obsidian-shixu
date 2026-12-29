// The Today panel: a second, compact view type that docks in a sidebar and shows today's tasks (see TodayPanel.svelte)
import { ItemView, Scope, WorkspaceLeaf } from "obsidian";
import { mount, unmount } from "svelte";
import { tr } from "@quiet-tasks/i18n";
import type { TaskStore } from "#obsidian-plugin/store";
import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
import { onInlineMoveKey } from "#obsidian-plugin/view/inlineKeys";
import { updateViewTitles } from "#obsidian-plugin/view/widgets";
import { TodayPanelContext } from "./context.svelte";
import TodayPanel from "./TodayPanel.svelte";
import type { FocusTimer } from "#obsidian-plugin/focus/timer";

export const VIEW_TYPE_TODAY = "quiet-tasks-today";

// @tg: implements:: [[openspec:today-panel#Today panel stays up to date]]
// @tg: implements:: [[decisions#Today panel as a second view type]]
export class TodayPanelView extends ItemView {
  readonly ctx: TodayPanelContext;
  private app_: ReturnType<typeof mount> | null = null;

  constructor(
    leaf: WorkspaceLeaf,
    store: TaskStore,
    private loadTasks: () => Promise<void>,
    saveSettings: () => Promise<void>,
    openMyDay: () => void,
    focus: FocusTimer | null = null
  ) {
    super(leaf);
    this.ctx = new TodayPanelContext(this.app, this.contentEl, store, saveSettings, openMyDay, focus);
    // The "Add task" line's keys, which Obsidian's keymap would take otherwise (as in the Quiet Tasks view): Ctrl/Cmd+Enter adds
    // the task and goes on to its subtasks (with Shift adds it as completed), Alt+Enter hands it over to the "New task" dialog,
    // Alt with the arrow keys carries it to another place. No other shortcut of the Quiet Tasks view acts here.
    this.scope = new Scope(this.app.scope);
    const inAddRow = () => {
      const active = document.activeElement;
      return active instanceof HTMLElement && active.classList.contains("qx-addrow-input") && this.contentEl.contains(active);
    };
    const onModEnter = (ev: KeyboardEvent) => {
      if (isImeEvent(ev) || !this.ctx.addRowSubmit || !inAddRow()) return;
      this.ctx.addRowSubmit(ev.shiftKey);
      return false;
    };
    this.scope.register(["Mod"], "Enter", onModEnter);
    this.scope.register(["Mod", "Shift"], "Enter", onModEnter);
    for (const key of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) {
      this.scope.register(["Alt"], key, (ev: KeyboardEvent) => (onInlineMoveKey(this.ctx, ev) ? false : undefined));
    }
    // Tab and Shift+Tab as well, while the setting "Tab and Shift+Tab indent tasks" is on
    for (const mods of [[], ["Shift"]] as const) {
      this.scope.register([...mods], "Tab", (ev: KeyboardEvent) => (onInlineMoveKey(this.ctx, ev) ? false : undefined));
    }
    this.scope.register(["Alt"], "Enter", (ev: KeyboardEvent) => {
      if (isImeEvent(ev) || !this.ctx.addRowHandOver || !inAddRow()) return;
      this.ctx.addRowHandOver();
      return false;
    });
  }

  getViewType() {
    return VIEW_TYPE_TODAY;
  }
  getDisplayText() {
    return tr("today.title");
  }
  getIcon() {
    return "sun";
  }

  async onOpen() {
    this.registerEvent(this.ctx.store.on("update", () => this.ctx.refresh()));
    // Rows of the focused task are marked here too, and their menus offer "Start focus" and "Stop focus"
    this.register(this.ctx.followFocus());
    this.registerEvent(this.ctx.store.on("day-change", () => this.ctx.refresh()));
    await this.loadTasks();
    this.contentEl.empty();
    this.contentEl.classList.add("qx-root", "qx-today-root");
    this.app_ = mount(TodayPanel, { target: this.contentEl, props: { ctx: this.ctx } });
  }

  async onClose() {
    await this.unmountApp();
  }

  /** Build the content again after a change of the interface language */
  async remount() {
    if (!this.app_) return;
    await this.unmountApp();
    this.contentEl.empty();
    this.app_ = mount(TodayPanel, { target: this.contentEl, props: { ctx: this.ctx } });
    updateViewTitles(this);
  }

  private async unmountApp() {
    this.ctx.newTasks = [];
    await this.ctx.flushPendingEdits();
    if (this.app_) {
      void unmount(this.app_);
      this.app_ = null;
    }
  }
}
