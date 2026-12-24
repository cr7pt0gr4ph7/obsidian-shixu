// The details dialog: a task's details in an Obsidian modal, for the Today panel. It has a row host of its own, so the
// Quiet Tasks view's selection and drawer are left as they are; both read the store, so edits show in both at once.
import { App, Modal, Platform } from "obsidian";
import { mount, unmount } from "svelte";
import type { TaskStore } from "#obsidian-plugin/store";
import { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
import DetailDialog from "./DetailDialog.svelte";

/** The row host of a details dialog: closing the details closes the dialog, "Open file" closes it first */
class DialogHost extends TaskHost {
  constructor(
    app: App,
    contentEl: HTMLElement,
    store: TaskStore,
    private readonly closeDialog: () => void
  ) {
    super(app, contentEl, store);
  }

  async openTaskInFile(id: string) {
    this.closeDialog();
    await super.openTaskInFile(id);
  }
}

// @tg: implements:: [[openspec:task-detail#Details dialog]]
// @tg: implements:: [[decisions#Details open in a dialog from the panel]]
export class TaskDetailModal extends Modal {
  readonly host: DialogHost;
  private content: ReturnType<typeof mount> | null = null;
  private offUpdate: (() => void) | null = null;
  private closing = false;

  constructor(app: App, store: TaskStore, taskId: string) {
    super(app);
    this.host = new DialogHost(app, this.contentEl, store, () => this.close());
    this.host.selectedId = taskId;
  }

  onOpen() {
    this.modalEl.addClass("qx-detail-modal");
    if (Platform.isMobile) this.modalEl.addClass("is-fullscreen");
    this.contentEl.empty();
    const ref = this.host.store.on("update", () => this.host.refresh());
    this.offUpdate = () => this.host.store.offref(ref);
    // Obsidian's keymap handles keys before element listeners: claim them in the modal's scope, as the Quiet Tasks view's
    // scope does for the drawer. Escape closes (saving first, in onClose); fields that handle Escape themselves
    // (suggestion lists) push scopes of their own above this one.
    const onModEnter = (ev: KeyboardEvent) => {
      if (isImeEvent(ev) || !this.host.detailSaveAndClose) return;
      this.host.detailSaveAndClose(ev.shiftKey);
      return false;
    };
    this.scope.register(["Mod"], "Enter", onModEnter);
    this.scope.register(["Mod", "Shift"], "Enter", onModEnter);
    this.scope.register([], "Escape", (ev: KeyboardEvent) => {
      if (isImeEvent(ev)) return;
      this.close();
      return false;
    });
    this.content = mount(DetailDialog, { target: this.contentEl, props: { host: this.host, close: () => this.close() } });
  }

  onClose() {
    if (this.closing) return;
    this.closing = true;
    // Save what is still being edited (the focused field, the note) before the component goes away
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.contentEl.contains(active) && active.matches("input, textarea")) active.blur();
    void this.host.flushPendingEdits();
    this.offUpdate?.();
    this.offUpdate = null;
    if (this.content) void unmount(this.content);
    this.content = null;
    this.contentEl.empty();
  }
}
