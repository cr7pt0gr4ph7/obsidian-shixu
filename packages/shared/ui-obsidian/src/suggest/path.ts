import { App, type TAbstractFile } from "obsidian";
import { StableInputSuggest } from "./placement";

/** An input for the path of a file or folder: suggests those of `candidates` whose path contains the typed text, by path */
export abstract class PathSuggest<T extends TAbstractFile> extends StableInputSuggest<T> {
  constructor(
    app: App,
    private readonly inputEl: HTMLInputElement,
    private readonly onPick?: (item: T) => void
  ) {
    super(app, inputEl);
  }

  /** What can be suggested for `query` (the typed text, trimmed and in lower case) */
  protected abstract candidates(query: string): T[];

  protected getSuggestions(query: string): T[] {
    const q = query.trim().toLowerCase();
    return this.candidates(q)
      .filter((f) => f.path.toLowerCase().includes(q))
      .sort((a, b) => a.path.localeCompare(b.path));
  }

  renderSuggestion(item: T, el: HTMLElement): void {
    el.setText(item.path);
  }

  selectSuggestion(item: T): void {
    this.setValue(item.path);
    this.inputEl.trigger("input");
    this.close();
    this.onPick?.(item);
  }
}
