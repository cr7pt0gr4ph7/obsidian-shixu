import { App, TFolder } from "obsidian";
import { StableInputSuggest } from "./placement";

/**
 * Folder input in the settings page: fuzzy-matches existing vault folders by path
 * while typing, calls onPick on selection
 */
// @tg: implements:: [[openspec:settings#Folder settings]]
export class FolderSuggest extends StableInputSuggest<TFolder> {
  constructor(
    app: App,
    private readonly inputEl: HTMLInputElement,
    private readonly onPick?: (folder: TFolder) => void
  ) {
    super(app, inputEl);
  }

  protected getSuggestions(query: string): TFolder[] {
    const q = query.trim().toLowerCase();
    return this.app.vault
      .getAllFolders(true)
      .filter((f) => f.path.toLowerCase().includes(q))
      .sort((a, b) => a.path.localeCompare(b.path));
  }

  renderSuggestion(folder: TFolder, el: HTMLElement): void {
    el.setText(folder.path);
  }

  selectSuggestion(folder: TFolder): void {
    this.setValue(folder.path);
    this.inputEl.trigger("input");
    this.close();
    this.onPick?.(folder);
  }
}
