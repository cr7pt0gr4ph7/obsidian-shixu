import { App, Modal } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { today } from "@quiet-tasks/utilities/dates";
import type { ListTemplate } from "@quiet-tasks/task-templates/templates";
import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
import { isImeEvent } from "@quiet-tasks/ui-controls/ime";

/**
 * The name prompt of a new list (sidebar `+`, kanban "New list" column): the name and, while list templates exist, a
 * "Template" selector with "None" first and, for a template with date placeholders, the "Start" day it is used for.
 * Built once with Obsidian's DOM helpers, like `TextPromptModal`.
 */
// @tg: implements:: [[openspec:templates#New list from a template]]
// @tg: [[constraints#Touch devices and small screens]]
export class NewListModal extends Modal {
  constructor(
    app: App,
    private opts: {
      templates: ListTemplate[];
      /** The folder the list is for, named in the title */
      folder?: string;
      onSubmit: (name: string, from: { template: ListTemplate; start: string } | null) => void | Promise<void>;
    }
  ) {
    super(app);
  }

  onOpen() {
    this.contentEl.empty();
    this.contentEl.addClass("qx-modal", "qx-newlist-modal");
    this.titleEl.setText(this.opts.folder ? tr("view.newListInFolder", { folder: this.opts.folder }) : tr("common.newList"));
    const input = this.contentEl.createEl("input", { cls: "qx-modal-input", type: "text" });

    const { templates } = this.opts;
    let select: HTMLSelectElement | null = null;
    let startInput: HTMLInputElement | null = null;
    let startRow: HTMLElement | null = null;
    const chosen = () => (select && select.value ? (templates[Number(select.value)] ?? null) : null);
    if (templates.length) {
      const row = this.contentEl.createDiv("qx-newlist-row qx-newlist-template");
      row.createSpan({ cls: "qx-newlist-label", text: tr("templates.template") });
      select = row.createEl("select", { cls: "dropdown qx-newlist-select" });
      select.createEl("option", { value: "", text: tr("templates.none") });
      templates.forEach((t, i) => select!.createEl("option", { value: String(i), text: t.name }));
      startRow = this.contentEl.createDiv("qx-newlist-row qx-newlist-start");
      startRow.createSpan({ cls: "qx-newlist-label", text: tr("templates.start") });
      startInput = startRow.createEl("input", { cls: "qx-newlist-date", type: "date", value: today() });
      const update = () => startRow!.toggleClass("qx-hidden", !chosen()?.dated);
      select.addEventListener("change", update);
      update();
    }

    const submit = async () => {
      const v = input.value.trim();
      if (!v) return;
      const template = chosen();
      this.close();
      await this.opts.onSubmit(v, template ? { template, start: (template.dated && startInput?.value) || today() } : null);
    };

    this.contentEl.addEventListener("keydown", (ev) => {
      if (isImeEvent(ev)) return;
      if (ev.key === "Enter" && ev.target instanceof HTMLInputElement) {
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
    const okText = tr("common.ok");
    const okBtn = btns.createEl("button", { cls: "qx-btn-primary", text: okText, attr: { "aria-label": withShortcut(okText, "Enter"), "data-tooltip-position": "top" } });
    okBtn.addEventListener("click", () => void submit());

    window.setTimeout(() => input.focus(), 30);
  }

  onClose() {
    this.contentEl.empty();
  }
}
