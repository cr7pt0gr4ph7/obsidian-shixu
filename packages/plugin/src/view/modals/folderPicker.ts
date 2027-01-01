// The picker of "Move folder": Obsidian's fuzzy picker over the folders of "My lists"
import { App, FuzzySuggestModal } from "obsidian";
import { tr } from "@quiet-tasks/i18n";

/** Lets the user pick one of `folders`, paths relative to the task folder; "" is the top level, which belongs to no folder */
// @tg: implements:: [[openspec:task-lists#Moving folders]]
export class FolderPickerModal extends FuzzySuggestModal<string> {
  constructor(
    app: App,
    private readonly folders: string[],
    private readonly onPick: (folder: string) => void
  ) {
    super(app);
    this.setPlaceholder(tr("view.chooseFolderPlaceholder"));
    this.emptyStateText = tr("view.noMatchingFolder");
  }

  getItems(): string[] {
    return this.folders;
  }

  getItemText(folder: string): string {
    return folder || tr("view.topLevel");
  }

  onChooseItem(folder: string): void {
    this.onPick(folder);
  }
}
