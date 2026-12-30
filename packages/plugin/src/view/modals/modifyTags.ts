// "Modify tags…" in the task menu: the tags of one task or of a batch selection in a small dialog
import { App } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { SetEdit } from "@quiet-tasks/task-store/batchEdit";
import { SvelteModal } from "@quiet-tasks/ui-obsidian/modals/svelteModal";
import type { TaskStore } from "#obsidian-plugin/store";
import ModifyTags from "./ModifyTags.svelte";

// @tg: implements:: [[openspec:task-detail#Modify tags dialog]]
// @tg: implements:: [[decisions#Tags dialog in the task menu]]
export class ModifyTagsModal extends SvelteModal {
  constructor(
    app: App,
    private store: TaskStore,
    private ids: string[],
    private onApply: (tags: SetEdit) => void
  ) {
    super(app);
  }

  onOpen() {
    this.contentEl.classList.add("qx-modal", "qx-tags-modal");
    this.titleEl.setText(tr("view.modifyTagsTitle", { count: this.ids.length }));
    this.mountContent(ModifyTags, {
      app: this.app,
      store: this.store,
      ids: this.ids,
      scope: this.scope,
      close: () => this.close(),
      onApply: this.onApply,
    });
    // Obsidian focuses the first field or button itself, which can be the button of a tag
    window.setTimeout(() => this.contentEl.querySelector<HTMLElement>(".qx-tag-input")?.focus(), 30);
  }
}
