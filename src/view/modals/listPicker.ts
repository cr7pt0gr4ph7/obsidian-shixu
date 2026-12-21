// "Move selected task to list…": Obsidian's fuzzy picker over the task lists
import { App, FuzzySuggestModal } from "obsidian";
import { tr } from "../../i18n";

/** Lets the user pick one of `names` by typing; `onPick` runs with the chosen list, nothing happens on Escape */
// @tg: implements:: [[openspec:commands#List picker]]
export class ListPickerModal extends FuzzySuggestModal<string> {
  constructor(
    app: App,
    private readonly names: string[],
    private readonly onPick: (name: string) => void
  ) {
    super(app);
    this.setPlaceholder(tr("view.chooseListPlaceholder"));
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
