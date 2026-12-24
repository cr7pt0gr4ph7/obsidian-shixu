import { Modal, App } from "obsidian";
import { tr } from "#obsidian-plugin/i18n";
import { withShortcut } from "#obsidian-plugin/view/shortcuts";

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
      /** Text of the button that closes the dialog without confirming (default "Cancel") */
      cancelText?: string;
      danger?: boolean;
      onConfirm: () => void | Promise<void>;
      /** Called when the cancel button is clicked (not when the dialog is closed otherwise, e.g. with Escape) */
      onCancel?: () => void | Promise<void>;
    }
  ) {
    super(app);
  }

  onOpen() {
    this.contentEl.empty();
    this.contentEl.addClass("qx-modal");
    this.titleEl.setText(this.opts.title);
    this.contentEl.createDiv("qx-modal-msg").setText(this.opts.message);

    const btns = this.contentEl.createDiv("qx-modal-btns");
    const cancelText = this.opts.cancelText || tr("common.cancel");
    btns.createEl("button", { cls: "qx-btn", text: cancelText, attr: { "aria-label": this.opts.onCancel ? cancelText : withShortcut(cancelText, "Esc"), "data-tooltip-position": "top" } }).addEventListener("click", () => {
      this.close();
      void this.opts.onCancel?.();
    });
    const okBtn = btns.createEl("button", {
      cls: this.opts.danger ? "qx-btn qx-btn-danger-solid" : "qx-btn-primary",
      text: this.opts.confirmText || tr("common.ok"),
      // It has the focus when the dialog opens, so Enter presses it
      attr: { "aria-label": withShortcut(this.opts.confirmText || tr("common.ok"), "Enter"), "data-tooltip-position": "top" },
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
