import { App, Modal } from "obsidian";
import { tr } from "../../i18n";
import { withShortcut } from "../shortcuts";
import { isImeEvent } from "../ime";
import type { TaskStore } from "../../store";
import { BlockerSuggest, PersonSuggest } from "../suggest/blocker";

/**
 * "Blocked by…": a dialog with one suggestion input that lists the tasks the task can be blocked by. Picking one adds
 * it as a blocker and closes the dialog. Built with Obsidian's DOM helpers, like the text prompt: one input, no state.
 */
// @tg: implements:: [[openspec:task-dependencies#Choosing blockers]]
export class BlockedByModal extends Modal {
  private suggest: BlockerSuggest | null = null;

  constructor(
    app: App,
    private store: TaskStore,
    private taskId: string
  ) {
    super(app);
  }

  onOpen() {
    const hit = this.store.find(this.taskId);
    this.contentEl.empty();
    this.contentEl.addClass("sx-modal", "sx-dep-modal");
    this.titleEl.setText(tr("view.blockedByTitle", { title: hit?.task.title ?? "" }));
    const input = this.contentEl.createEl("input", { cls: "sx-modal-input sx-blocker-input", type: "text", placeholder: tr("view.searchTasks") });
    this.suggest = new BlockerSuggest(this.app, input, this.store, {
      taskId: () => this.taskId,
      onPick: (blockerId) => {
        this.close();
        void this.store.addBlocker(this.taskId, blockerId);
      },
    });
    input.addEventListener("keydown", (ev) => {
      if (isImeEvent(ev) || this.suggest?.consumes(ev)) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        this.close();
      }
    });
    const btns = this.contentEl.createDiv("sx-modal-btns");
    const cancel = btns.createEl("button", { cls: "sx-btn", text: tr("common.cancel"), attr: { "aria-label": withShortcut(tr("common.cancel"), "Esc"), "data-tooltip-position": "top" } });
    cancel.addEventListener("click", () => this.close());
    window.setTimeout(() => input.focus(), 30);
  }

  onClose() {
    this.suggest?.close();
    this.contentEl.empty();
  }
}

/**
 * "Waiting for…": a dialog with one suggestion input for a person (people other tasks wait for, notes, or the typed
 * name). Picking a suggestion, or confirming the typed name, adds the person and closes the dialog.
 */
// @tg: implements:: [[openspec:waiting-for#Marking a task as waiting]]
export class WaitingForModal extends Modal {
  private suggest: PersonSuggest | null = null;

  constructor(
    app: App,
    private store: TaskStore,
    private taskId: string,
    private add: (entry: string) => void
  ) {
    super(app);
  }

  onOpen() {
    const hit = this.store.find(this.taskId);
    this.contentEl.empty();
    this.contentEl.addClass("sx-modal", "sx-dep-modal");
    this.titleEl.setText(tr("view.waitingForTitle", { title: hit?.task.title ?? "" }));
    const input = this.contentEl.createEl("input", { cls: "sx-modal-input sx-person-input", type: "text", placeholder: tr("view.personPlaceholder") });
    const pick = (entry: string) => {
      this.close();
      this.add(entry);
    };
    this.suggest = new PersonSuggest(this.app, input, this.store, {
      sourcePath: () => this.store.find(this.taskId)?.list.path ?? "",
      current: () => this.store.find(this.taskId)?.task.waiting ?? [],
      onPick: pick,
    });
    input.addEventListener("keydown", (ev) => {
      if (isImeEvent(ev) || this.suggest?.consumes(ev)) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        this.close();
      }
    });
    const btns = this.contentEl.createDiv("sx-modal-btns");
    const cancel = btns.createEl("button", { cls: "sx-btn", text: tr("common.cancel"), attr: { "aria-label": withShortcut(tr("common.cancel"), "Esc"), "data-tooltip-position": "top" } });
    cancel.addEventListener("click", () => this.close());
    const ok = btns.createEl("button", { cls: "sx-btn-primary", text: tr("common.add"), attr: { "aria-label": withShortcut(tr("common.add"), "Enter"), "data-tooltip-position": "top" } });
    ok.addEventListener("click", () => this.suggest?.commitText());
    window.setTimeout(() => input.focus(), 30);
  }

  onClose() {
    this.suggest?.close();
    this.contentEl.empty();
  }
}
