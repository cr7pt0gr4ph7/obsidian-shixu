// "Move to list…" in the task menu and "Move selected task to list…": Obsidian's fuzzy picker over the task lists
import { App, FuzzySuggestModal } from "obsidian";
import { tr } from "@quiet-tasks/i18n";

/** Lets the user pick one of `names` by typing; `onPick` runs with the chosen list, nothing happens on Escape */
// @tg: implements:: [[openspec:commands#List picker]] {reviewed: "fp:32d5220c441c"}
export class ListPickerModal extends FuzzySuggestModal<string> {
  constructor(
    app: App,
    private readonly names: string[],
    private readonly onPick: (name: string) => void,
    /** Text of the search field, which says what the list is chosen for (default "Choose a list…") */
    placeholder?: string
  ) {
    super(app);
    this.setPlaceholder(placeholder ?? tr("view.chooseListPlaceholder"));
    this.emptyStateText = tr("view.noMatchingList");
  }

  getItems(): string[] {
    return this.names;
  }

  getItemText(name: string): string {
    return name;
  }

  onChooseItem(name: string): void {
    this.onPick(name);
  }
}
