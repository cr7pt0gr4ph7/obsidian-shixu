import { App, Modal } from "obsidian";
import { tr } from "#obsidian-plugin/i18n";
import { isImeEvent } from "#obsidian-plugin/view/ime";
import { sourceKind } from "#obsidian-plugin/calendar/feeds";
import { IcsFileSuggest } from "#obsidian-plugin/view/suggest/ics";

/**
 * "Add calendar" and "Change source": the feed's name (when adding) and its source, an address or a vault `.ics` file.
 * A source that is neither is marked as invalid and cannot be saved.
 *
 * Like `TextPromptModal`, built once with Obsidian's DOM helpers: two fields and two buttons, no state to keep in sync.
 */
// @tg: implements:: [[openspec:calendar-events#Calendar feeds]]
// @tg: implements:: [[openspec:calendar-events#Feed sources]]
export class CalendarFeedModal extends Modal {
  constructor(
    app: App,
    private opts: {
      title: string;
      /** The name field's initial value; null: no name field */
      name: string | null;
      source: string;
      confirmText: string;
      onSubmit: (value: { name: string; source: string }) => void | Promise<void>;
    }
  ) {
    super(app);
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("qx-modal", "qx-feed-modal");
    this.titleEl.setText(this.opts.title);

    let nameInput: HTMLInputElement | null = null;
    if (this.opts.name !== null) {
      contentEl.createDiv({ cls: "qx-feed-modal-label", text: tr("calendar.name") });
      nameInput = contentEl.createEl("input", { cls: "qx-modal-input qx-feed-name", type: "text", placeholder: tr("calendar.namePlaceholder"), value: this.opts.name });
    }
    contentEl.createDiv({ cls: "qx-feed-modal-label", text: tr("calendar.source") });
    const sourceInput = contentEl.createEl("input", { cls: "qx-modal-input qx-feed-source", type: "text", placeholder: tr("calendar.sourcePlaceholder"), value: this.opts.source });
    const hint = contentEl.createDiv({ cls: "qx-feed-hint", text: tr("calendar.sourceHint") });

    const btns = contentEl.createDiv("qx-modal-btns");
    const cancel = btns.createEl("button", { cls: "qx-btn", text: tr("common.cancel") });
    cancel.addEventListener("click", () => this.close());
    const ok = btns.createEl("button", { cls: "mod-cta qx-feed-save", text: this.opts.confirmText });

    const valid = () => sourceKind(sourceInput.value) !== null;
    const validate = () => {
      const bad = !!sourceInput.value.trim() && !valid();
      sourceInput.toggleClass("is-invalid", bad);
      hint.toggleClass("is-invalid", bad);
      hint.setText(bad ? tr("calendar.sourceInvalid") : tr("calendar.sourceHint"));
      ok.toggleAttribute("disabled", !valid());
    };
    sourceInput.addEventListener("input", validate);
    new IcsFileSuggest(this.app, sourceInput, () => validate());
    validate();

    const submit = async () => {
      if (!valid()) {
        validate();
        sourceInput.addClass("is-invalid");
        return;
      }
      this.close();
      await this.opts.onSubmit({ name: (nameInput?.value ?? "").trim(), source: sourceInput.value.trim() });
    };
    ok.addEventListener("click", () => void submit());
    for (const input of [nameInput, sourceInput]) {
      input?.addEventListener("keydown", (ev) => {
        if (isImeEvent(ev) || ev.key !== "Enter") return;
        ev.preventDefault();
        void submit();
      });
    }
    window.setTimeout(() => (nameInput ?? sourceInput).focus(), 0);
  }

  onClose() {
    this.contentEl.empty();
  }
}
