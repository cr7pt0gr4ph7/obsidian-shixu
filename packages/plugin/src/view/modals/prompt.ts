import { Modal, App } from "obsidian";
import { tr } from "#obsidian-plugin/i18n";
import { withShortcut } from "#obsidian-plugin/view/shortcuts";
import { isImeEvent } from "#obsidian-plugin/view/ime";

/**
 * Dialog asking for one line of text (e.g. a new list or category name)
 *
 * Unlike the other modals, this one isn't a Svelte component (see SvelteModal): it is only one text input and two buttons,
 * built once when it opens, with no state to keep in sync, so Obsidian's DOM helpers are simpler here.
 */
export class TextPromptModal extends Modal {
  constructor(
    app: App,
    private opts: {
      title: string;
      placeholder?: string;
      initial?: string;
      confirmText?: string;
      /** The input's type, e.g. "date" (default "text") */
      inputType?: string;
      onSubmit: (value: string) => void | Promise<void>;
    }
  ) {
    super(app);
  }

  onOpen() {
    this.contentEl.empty();
    this.contentEl.addClass("qx-modal");
    this.titleEl.setText(this.opts.title);

    const input = this.contentEl.createEl("input", {
      cls: "qx-modal-input",
      type: this.opts.inputType || "text",
      placeholder: this.opts.placeholder || "",
      value: this.opts.initial || "",
    });

    const submit = async () => {
      const v = input.value.trim();
      if (!v) return;
      this.close();
      await this.opts.onSubmit(v);
    };

    input.addEventListener("keydown", (ev) => {
      if (isImeEvent(ev)) return;
      if (ev.key === "Enter") {
        ev.preventDefault();
        void submit();
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        this.close();
      }
    });

    const btns = this.contentEl.createDiv("qx-modal-btns");
    const cancelBtn = btns.createEl("button", { cls: "qx-btn", text: tr("common.cancel"), attr: { "aria-label": withShortcut(tr("common.cancel"), "Esc"), "data-tooltip-position": "top" } });
    cancelBtn.addEventListener("click", () => this.close());
    const okText = this.opts.confirmText || tr("common.ok");
    const okBtn = btns.createEl("button", { cls: "qx-btn-primary", text: okText, attr: { "aria-label": withShortcut(okText, "Enter"), "data-tooltip-position": "top" } });
    okBtn.addEventListener("click", () => void submit());

    window.setTimeout(() => {
      input.focus();
      if (input.type === "text") input.select();
    }, 30);
  }

  onClose() {
    this.contentEl.empty();
  }
}
