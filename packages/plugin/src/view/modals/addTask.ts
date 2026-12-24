import { App } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { TaskStore } from "#obsidian-plugin/store";
import AddTask, { type AddTaskOptions } from "./AddTask.svelte";
import { SvelteModal } from "@quiet-tasks/ui-obsidian/modals/svelteModal";
import { hintEvents } from "#obsidian-plugin/features/hints/index";

/**
 * Shiguangxu-style flagship "New task" modal: auto-growing note
 * box + soft light-tinted attribute groups + multi-day start/end
 * dates + quadrants + create-and-complete.
 */
// @tg: implements:: [[openspec:new-task-dialog#Opening the dialog]]
export class AddTaskModal extends SvelteModal {
  /** Tasks created in this opening of the dialog */
  private created = 0;

  constructor(app: App, private store: TaskStore, private opts: AddTaskOptions) {
    super(app);
  }

  onOpen() {
    this.contentEl.classList.add("qx-modal", "qx-addmodal");
    this.titleEl.setText(this.opts.heading ?? tr("common.newTask"));
    this.created = 0;
    // Before the content mounts, so a hint this opening triggers finds the dialog's hint host
    hintEvents.trigger("newTask.opened", {});
    this.mountContent(AddTask, {
      app: this.app,
      store: this.store,
      opts: this.opts,
      modalEl: this.modalEl,
      close: () => this.close(),
      onCreated: () => this.created++,
    });
  }

  onClose() {
    hintEvents.trigger("newTask.closed", { created: this.created });
    super.onClose();
    this.opts.onClosed?.();
  }
}
