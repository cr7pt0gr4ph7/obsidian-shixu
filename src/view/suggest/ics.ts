import { App, TFile } from "obsidian";
import { StableInputSuggest } from "./placement";
import { sourceKind } from "../../calendar/feeds";

/** The source field of a calendar feed: while the text is not an address, suggests the vault's `.ics` files */
// @tg: implements:: [[openspec:calendar-events#Feed sources]]
export class IcsFileSuggest extends StableInputSuggest<TFile> {
  constructor(
    app: App,
    private readonly inputEl: HTMLInputElement,
    private readonly onPick?: (file: TFile) => void
  ) {
    super(app, inputEl);
  }

  protected getSuggestions(query: string): TFile[] {
    const q = query.trim().toLowerCase();
    if (/^[a-z]+:\/\//i.test(q) || sourceKind(q) === "url") return [];
    return this.app.vault
      .getFiles()
      .filter((f) => f.extension.toLowerCase() === "ics" && f.path.toLowerCase().includes(q))
      .sort((a, b) => a.path.localeCompare(b.path));
  }

  renderSuggestion(file: TFile, el: HTMLElement): void {
    el.setText(file.path);
  }

  selectSuggestion(file: TFile): void {
    this.setValue(file.path);
    this.inputEl.trigger("input");
    this.close();
    this.onPick?.(file);
  }
}
