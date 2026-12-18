import { Modal, App } from "obsidian";
import { tr } from "../../i18n";

/**
 * Confirmation dialog (e.g. before deleting a list or memo)
 *
 * Unlike the other modals, this one isn't a Svelte component (see SvelteModal): it is only a message and two buttons,
 * built once when it opens, with no state to keep in sync, so Obsidian's DOM helpers are simpler here.
 */
export class ConfirmModal extends Modal {
  constructor(
    app: App,
    private opts: {
      title: string;
      message: string;
      confirmText?: string;
      danger?: boolean;
      onConfirm: () => void | Promise<void>;
    }
  ) {
    super(app);
  }

  onOpen() {
    this.contentEl.empty();
    this.contentEl.addClass("sx-modal");
    this.titleEl.setText(this.opts.title);
    this.contentEl.createDiv("sx-modal-msg").setText(this.opts.message);

    const btns = this.contentEl.createDiv("sx-modal-btns");
    btns.createEl("button", { cls: "sx-btn", text: tr("common.cancel") }).addEventListener("click", () => this.close());
    const okBtn = btns.createEl("button", {
      cls: this.opts.danger ? "sx-btn sx-btn-danger-solid" : "sx-btn-primary",
      text: this.opts.confirmText || tr("common.ok"),
    });
    okBtn.addEventListener("click", () => {
      this.close();
      void this.opts.onConfirm();
    });
    window.setTimeout(() => okBtn.focus(), 30);
  }

  onClose() {
    this.contentEl.empty();
  }
}
