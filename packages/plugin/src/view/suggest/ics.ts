import type { TFile } from "obsidian";
import { PathSuggest } from "@quiet-tasks/ui-obsidian/suggest/path";
import { sourceKind } from "@quiet-tasks/calendar/feeds";

/** The source field of a calendar feed: while the text is not an address, suggests the vault's `.ics` files */
// @tg: implements:: [[openspec:calendar-events#Feed sources]]
export class IcsFileSuggest extends PathSuggest<TFile> {
  protected candidates(query: string): TFile[] {
    if (/^[a-z]+:\/\//i.test(query) || sourceKind(query) === "url") return [];
    return this.app.vault.getFiles().filter((f) => f.extension.toLowerCase() === "ics");
  }
}
