import { App, setIcon } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { hasTag, isValidTag } from "@quiet-tasks/task-parser/text/tags";
import { TaskStore } from "#obsidian-plugin/store";
import { PickerSuggest } from "@quiet-tasks/ui-obsidian/suggest/picker";
import { prefixFirst } from "@quiet-tasks/ui-obsidian/suggest/match";

const TAG_SEPARATOR = /[\s,，]/;

/** A suggestion of a tag input: an existing tag, or the "Add tag" entry with the typed one */
export type TagChoice = { tag: string; isNew: boolean };

/** At most this many tags are suggested; the "Add tag" entry comes after them */
const MAX_TAGS = 20;

// @tg: implements:: [[openspec:task-detail#Tag suggestions]] {reviewed: "fp:47b7703e3080"}
export class TagSuggest extends PickerSuggest<TagChoice> {
  /**
   * @param multi true: the input may contain multiple tags (New task modal), completes the
   *   tag at the cursor; false: one tag at a time (detail drawer), picking one adds it via
   *   onPick
   * @param exclude Tags not to suggest anymore (tags already added)
   * @param parents Also suggest the parents of nested tags (`a` and `a/b` for `a/b/c`), for inputs where a tag also
   *   matches the tags nested below it (grouping rules in the settings)
   * @param current The tag being edited: as long as the input holds just it, nothing is suggested, so that Enter
   *   doesn't replace it with a suggestion
   * @param existingOnly No "Add tag" entry, for inputs that don't add a tag: those that name one to look for
   *   (settings) or replace one (a tag edited in its chip)
   */
  constructor(
    app: App,
    inputEl: HTMLInputElement,
    private store: TaskStore,
    private opts: { multi: boolean; exclude?: () => string[]; onPick?: (tag: string) => void; parents?: boolean; current?: string; existingOnly?: boolean }
  ) {
    super(app, inputEl, MAX_TAGS + 1);
  }

  /** Start and end of the tag fragment under the cursor */
  private currentToken(): { start: number; end: number; text: string } {
    const value = this.inputEl.value;
    if (!this.opts.multi) return { start: 0, end: value.length, text: value.trim() };
    const caret = this.inputEl.selectionStart ?? value.length;
    let start = caret;
    while (start > 0 && !TAG_SEPARATOR.test(value[start - 1])) start--;
    let end = caret;
    while (end < value.length && !TAG_SEPARATOR.test(value[end])) end++;
    return { start, end, text: value.slice(start, end) };
  }

  protected getSuggestions(): TagChoice[] {
    const raw = this.currentToken().text;
    const typed = raw.replace(/^#+/, "");
    const query = typed.toLowerCase();
    // Require at least one character, or a lone "#" to list all tags
    if (!query && !raw.startsWith("#")) return [];
    if (query && query === this.opts.current?.toLowerCase()) return [];

    const taken = new Set((this.opts.exclude?.() ?? []).map((t) => t.toLowerCase()));
    if (this.opts.multi) {
      for (const part of this.inputEl.value.split(TAG_SEPARATOR)) {
        const t = part.replace(/^#+/, "").toLowerCase();
        if (t && t !== query) taken.add(t);
      }
    }

    const known = this.candidates();
    const free = known.filter((tag) => !taken.has(tag.toLowerCase()));
    const choices = prefixFirst(free, query, (tag) => tag).slice(0, MAX_TAGS).map((tag) => ({ tag, isNew: false }));
    const isNew = !this.opts.existingOnly && isValidTag(typed) && !taken.has(query) && !hasTag(known, typed);
    return isNew ? [...choices, { tag: typed, isNew }] : choices;
  }

  /** Existing tags, most used first; with `parents`, each preceded by its parents that are not tags themselves */
  private candidates(): string[] {
    const tags = this.store.allTags().map((t) => t.tag);
    if (!this.opts.parents) return tags;
    const spellings = this.store.tagSpellings();
    const seen = new Set(tags.map((t) => t.toLowerCase()));
    const out: string[] = [];
    for (const tag of tags) {
      const parts = tag.split("/");
      for (let i = 1; i < parts.length; i++) {
        const parent = parts.slice(0, i).join("/");
        if (!parent || seen.has(parent.toLowerCase())) continue;
        seen.add(parent.toLowerCase());
        out.push(spellings.get(parent.toLowerCase()) ?? parent);
      }
      out.push(tag);
    }
    return out;
  }

  renderSuggestion({ tag, isNew }: TagChoice, el: HTMLElement) {
    if (isNew) {
      // Looks like "New list" in the list input
      el.addClasses(["qx-list-suggestion", "qx-list-suggestion-new"]);
      setIcon(el.createSpan({ cls: "qx-list-suggestion-ic" }), "plus");
      el.createSpan({ text: tr("view.addContextTag") });
      el.createSpan({ cls: "qx-list-suggestion-name", text: `#${tag}` });
      return;
    }
    el.setText(`#${tag}`);
  }

  selectSuggestion({ tag }: TagChoice, evt: MouseEvent | KeyboardEvent) {
    this.lastSelectEvent = evt;
    if (this.opts.multi) {
      const value = this.inputEl.value;
      const { start, end } = this.currentToken();
      const rest = value.slice(end).replace(/^[\s,，]+/, "");
      const inserted = `#${tag} `;
      this.inputEl.value = value.slice(0, start) + inserted + rest;
      const caret = start + inserted.length;
      this.inputEl.setSelectionRange(caret, caret);
    } else {
      this.inputEl.value = "";
      this.opts.onPick?.(tag);
    }
    this.close();
  }
}
