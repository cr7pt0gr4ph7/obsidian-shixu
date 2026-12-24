import { App } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { TaskStore } from "#obsidian-plugin/store";
import ListAppearance from "./ListAppearance.svelte";
import { SvelteModal } from "@quiet-tasks/ui-obsidian/modals/svelteModal";

/** Shiguangxu-style: list icon and theme color customization modal (with live preview, 16 icons, 12 theme colors) */
// @tg: implements:: [[openspec:task-lists#List appearance dialog]]
export class ListAppearanceModal extends SvelteModal {
  /** `at` "defaults": open at the section "New tasks" with the focus on the default date */
  constructor(app: App, private store: TaskStore, private listName: string, private at?: "defaults") {
    super(app);
  }

  onOpen() {
    this.contentEl.classList.add("qx-modal", "qx-appear-modal");
    this.titleEl.setText(tr("modal.listDetails"));
    this.mountContent(ListAppearance, { store: this.store, listName: this.listName, close: () => this.close() });
    // Obsidian focuses the first button once the dialog is open
    if (this.at === "defaults") window.setTimeout(() => this.showDefaults(), 30);
  }

  // @tg: implements:: [[openspec:task-lists#List defaults in the list dialog]]
  private showDefaults() {
    const section = this.contentEl.querySelector<HTMLElement>(".qx-appear-defaults");
    section?.scrollIntoView({ block: "nearest" });
    // The field that holds the default: the date field for a calendar date, else the selected pill
    const date = section?.querySelector<HTMLInputElement>(".qx-appear-default-day");
    (date?.value ? date : section?.querySelector<HTMLElement>('.qx-appear-default-date [tabindex="0"]'))?.focus();
  }
}
