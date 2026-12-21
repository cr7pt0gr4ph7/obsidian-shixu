import { App } from "obsidian";
import { tr } from "../../i18n";
import { TaskStore } from "../../store";
import ListAppearance from "./ListAppearance.svelte";
import { SvelteModal } from "./svelteModal";

/** Shiguangxu-style: list icon and theme color customization modal (with live preview, 16 icons, 12 theme colors) */
// @tg: implements:: [[openspec:task-lists#List appearance dialog]]
export class ListAppearanceModal extends SvelteModal {
  constructor(app: App, private store: TaskStore, private listName: string) {
    super(app);
  }

  onOpen() {
    this.contentEl.classList.add("sx-modal", "sx-appear-modal");
    this.titleEl.setText(tr("modal.listAppearance"));
    this.mountContent(ListAppearance, { app: this.app, store: this.store, listName: this.listName, close: () => this.close() });
  }
}
