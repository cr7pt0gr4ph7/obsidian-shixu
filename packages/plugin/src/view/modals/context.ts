import { App } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { TaskStore } from "#obsidian-plugin/store";
import ContextEditor from "./ContextEditor.svelte";
import { SvelteModal } from "@quiet-tasks/ui-obsidian/modals/svelteModal";

/** "New context" (`name` null) or "Edit context" dialog: the context's name and its tags; `onSaved` runs after the settings changed */
// @tg: implements:: [[openspec:contexts#Context dialog]]
export class ContextModal extends SvelteModal {
  constructor(
    app: App,
    private store: TaskStore,
    private name: string | null,
    private onSaved: () => void | Promise<void>
  ) {
    super(app);
  }

  onOpen() {
    this.contentEl.classList.add("qx-modal", "qx-context-modal");
    this.titleEl.setText(this.name === null ? tr("view.newContext") : tr("view.editContext"));
    this.mountContent(ContextEditor, {
      app: this.app,
      store: this.store,
      name: this.name,
      titleEl: this.titleEl,
      onSaved: this.onSaved,
      close: () => this.close(),
    });
  }
}
