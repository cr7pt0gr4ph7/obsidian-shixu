import { App } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { TaskStore } from "#obsidian-plugin/store";
import ListAppearance from "./ListAppearance.svelte";
import { SvelteModal } from "@quiet-tasks/ui-obsidian/modals/svelteModal";

/** "Edit list" dialog: the list's name, its icon and theme color with a live preview, its goals and its defaults for new tasks */
// @tg: implements:: [[openspec:task-lists#List appearance dialog]]
// @tg: implements:: [[openspec:task-lists#List defaults in the list dialog]]
export class ListAppearanceModal extends SvelteModal {
  /** `rename` gives the list another name and returns the one it has now, or null if it was refused */
  constructor(app: App, private store: TaskStore, private listName: string, private rename: (to: string) => Promise<string | null>) {
    super(app);
  }

  onOpen() {
    this.contentEl.classList.add("qx-modal", "qx-appear-modal");
    this.titleEl.setText(tr("view.editList"));
    this.mountContent(ListAppearance, { store: this.store, listName: this.listName, titleEl: this.titleEl, rename: this.rename, close: () => this.close() });
    // Obsidian focuses the first field or button itself once the dialog is open
    window.setTimeout(() => {
      const name = this.contentEl.querySelector<HTMLInputElement>(".qx-list-name");
      name?.focus();
      name?.select();
    }, 30);
  }
}
