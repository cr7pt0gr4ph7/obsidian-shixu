import { App, TFile } from "obsidian";
import { linkFromText } from "@quiet-tasks/task-parser/text/links";
import type { TaskStore } from "#obsidian-plugin/store";
import { tr } from "@quiet-tasks/i18n";
import { containsWords } from "@quiet-tasks/ui-obsidian/suggest/match";
import { MAX_SUGGESTIONS, PickerSuggest } from "@quiet-tasks/ui-obsidian/suggest/picker";

/** A suggestion of the link input: a note of the vault, or what the typed text stands for */
type LinkChoice = { target: string; label: string; hint?: string };

/**
 * Suggestion input for a task's links: the notes of the vault that contain the typed words, then the typed text as a
 * link to a note that doesn't exist yet. For a typed web address or link it is the only suggestion
 */
// @tg: implements:: [[openspec:task-links#Adding links in the drawer]]
export class LinkSuggest extends PickerSuggest<LinkChoice> {
  constructor(
    app: App,
    inputEl: HTMLInputElement,
    private store: TaskStore,
    private opts: { sourcePath: () => string; onPick: (target: string) => void }
  ) {
    super(app, inputEl);
  }

  protected getSuggestions(query: string): LinkChoice[] {
    const q = query.trim();
    const typed = linkFromText(q);
    if (typed && /^https?:/i.test(q)) return [{ target: typed, label: typed, hint: tr("links.webAddress") }];
    if (typed && q.startsWith("[")) return [{ target: typed, label: typed }];
    const source = this.opts.sourcePath();
    const starts = (f: TFile) => (q && f.basename.toLowerCase().startsWith(q.toLowerCase()) ? 0 : 1);
    const notes = this.app.vault
      .getMarkdownFiles()
      .filter((f: TFile) => !q || containsWords(f.basename, q))
      .sort((a: TFile, b: TFile) => starts(a) - starts(b) || a.basename.localeCompare(b.basename));
    const out: LinkChoice[] = notes.slice(0, MAX_SUGGESTIONS).map((f) => ({
      target: `[[${this.store.deps.linkText(f.path, source)}]]`,
      label: f.basename,
      hint: f.parent && f.parent.path !== "/" ? f.parent.path : undefined,
    }));
    if (typed && !notes.some((f) => f.basename.toLowerCase() === q.toLowerCase())) out.push({ target: typed, label: q, hint: tr("links.newNote") });
    return out;
  }

  renderSuggestion(c: LinkChoice, el: HTMLElement) {
    el.addClass("qx-link-suggestion");
    el.createSpan({ cls: "qx-link-suggestion-name", text: c.label });
    if (c.hint) el.createSpan({ cls: "qx-person-suggestion-hint", text: c.hint });
  }

  selectSuggestion(c: LinkChoice, evt: MouseEvent | KeyboardEvent) {
    this.lastSelectEvent = evt;
    this.close();
    this.inputEl.value = "";
    this.opts.onPick(c.target);
  }
}
