// Row host of the Today panel: no batch mode, no dragging, tags and lists not clickable, and a click on a row (or
// "Edit details") opens the task's details in a dialog instead of a drawer. The panel's own state: its expanded
// done list and its collapsed cards; its day span is a setting of its own.
import type { FocusTimer } from "#obsidian-plugin/focus/timer";
import { App } from "obsidian";
import { SvelteSet } from "svelte/reactivity";
import type { TaskStore } from "#obsidian-plugin/store";
import { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { openListDialogFrom } from "#obsidian-plugin/view/rail/menus";
import { TaskDetailModal } from "#obsidian-plugin/view/modals/taskDetail";

// The row host's defaults are the panel's behavior: no batch mode, dragging or tag filters, the shelf offered, and
// new tasks without the Quiet Tasks view's tag and list filters
// @tg: implements:: [[openspec:today-panel#Task rows in the Today panel]]
// @tg: implements:: [[openspec:today-panel#Adding tasks in the Today panel]]
export class TodayPanelContext extends TaskHost {
  /** Whether today's done list is shown, apart from the one of "My day" */
  progressExpanded = $state(false);
  /** Later cards whose tasks are hidden, by date */
  readonly collapsedCards = new SvelteSet<string>();

  /** Open the Quiet Tasks view at a list; set by the plugin */
  openList: (name: string) => void = () => {};

  /** The open Quiet Tasks views, which follow a list renamed here; set by the plugin */
  openViews: () => QxViewContext[] = () => [];

  constructor(
    app: App,
    contentEl: HTMLElement,
    store: TaskStore,
    readonly saveSettings: () => Promise<void>,
    /** Open the Quiet Tasks view on "My day" */
    readonly openMyDay: () => void,
    focus: FocusTimer | null = null
  ) {
    super(app, contentEl, store, focus);
  }

  /** The number of day cards: "Today only" (1), "3 days" or "7 days" */
  daySpan(): 1 | 3 | 7 {
    const s = this.store.getSettings().todayPanelDaySpan;
    return s === 3 || s === 7 ? s : 1;
  }

  // @tg: implements:: [[openspec:today-panel#Today panel content]]
  async setDaySpan(span: 1 | 3 | 7) {
    this.store.getSettings().todayPanelDaySpan = span;
    this.refresh();
    await this.saveSettings();
  }

  showList(name: string) {
    this.openList(name);
  }

  editList(name: string) {
    openListDialogFrom(this, name, this.openViews);
  }

  /** Details open in a dialog over the workspace; the Quiet Tasks view and its selection are left as they are */
  // @tg: implements:: [[openspec:today-panel#Task details from the panel]]
  selectTask(id: string) {
    new TaskDetailModal(this.app, this.store, id).open();
  }
}
