import { App } from "obsidian";
import { tr } from "../../i18n";
import { TaskStore } from "../../store";
import AddTask, { type AddTaskOptions } from "./AddTask.svelte";
import { SvelteModal } from "./svelteModal";

/**
 * Shiguangxu-style flagship "New task" modal: auto-growing note
 * box + soft light-tinted attribute groups + multi-day start/end
 * dates + quadrants + create-and-complete.
 */
// @tg: implements:: [[openspec:new-task-dialog#Opening the dialog]]
export class AddTaskModal extends SvelteModal {
  constructor(app: App, private store: TaskStore, private opts: AddTaskOptions) {
    super(app);
  }

  onOpen() {
    this.contentEl.classList.add("sx-modal", "sx-addmodal");
    this.titleEl.setText(tr("common.newTask"));
    this.mountContent(AddTask, { app: this.app, store: this.store, opts: this.opts, modalEl: this.modalEl, close: () => this.close() });
  }
}
