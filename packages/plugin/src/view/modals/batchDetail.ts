// The batch details dialog: the fields of the task details for several tasks at once. Unlike the details of one task it
// saves nothing while it is open; "Apply" makes all changes together, closing it any other way makes none
import { App, Platform } from "obsidian";
import type { BatchEdit } from "@quiet-tasks/task-store/batchEdit";
import type { TaskStore } from "#obsidian-plugin/store";
import BatchDetail from "./BatchDetail.svelte";
import { SvelteModal } from "@quiet-tasks/ui-obsidian/modals/svelteModal";

// @tg: implements:: [[openspec:task-detail#Batch details dialog]]
// @tg: implements:: [[decisions#Batch details apply at once]]
export class BatchDetailModal extends SvelteModal {
  constructor(
    app: App,
    private store: TaskStore,
    private ids: string[],
    private onApply: (edit: BatchEdit) => void
  ) {
    super(app);
  }

  onOpen() {
    this.modalEl.addClass("qx-detail-modal", "qx-batch-detail-modal");
    if (Platform.isMobile) this.modalEl.addClass("is-fullscreen");
    this.mountContent(BatchDetail, {
      app: this.app,
      store: this.store,
      ids: this.ids,
      scope: this.scope,
      close: () => this.close(),
      onApply: this.onApply,
    });
    // Not the list input, which Obsidian would pick: a click opens its lists only when it gains the focus
    window.setTimeout(() => this.contentEl.querySelector<HTMLElement>(".qx-batch-heading")?.focus());
  }
}
