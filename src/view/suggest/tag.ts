import { AbstractInputSuggest, App } from "obsidian";
import { TaskStore } from "../../store";

const TAG_SEPARATOR = /[\s,，]/;

// @tg: implements:: [[openspec:task-detail#Tag suggestions]]
export class TagSuggest extends AbstractInputSuggest<string> {
  private isOpen = false;
  private lastSelectEvent: Event | null = null;

  /**
   * @param multi true: the input may contain multiple tags (New task modal), completes the
   *   tag at the cursor; false: one tag at a time (detail drawer), picking one adds it via
   *   onPick
   * @param exclude Tags not to suggest anymore (tags already added)
   */
  constructor(
    app: App,
    private inputEl: HTMLInputElement,
    private store: TaskStore,
    private opts: { multi: boolean; exclude?: () => string[]; onPick?: (tag: string) => void }
  ) {
    super(app, inputEl);
    this.limit = 20;
  }

  /**
   * Whether this key press is handled by the suggestion list (the list is open, or this key
   * press just picked a suggestion): the outer handler should then no longer respond to
   * Enter / Escape
   */
  consumes(ev: KeyboardEvent): boolean {
    return this.isOpen || ev.defaultPrevented || this.lastSelectEvent === ev;
  }

  open() {
    super.open();
    this.isOpen = true;
    this.inputEl.addClass("is-suggesting");
  }

  close() {
    super.close();
    this.isOpen = false;
    this.inputEl.removeClass("is-suggesting");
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

  protected getSuggestions(): string[] {
    const raw = this.currentToken().text;
    const query = raw.replace(/^#+/, "").toLowerCase();
    // Require at least one character, or a lone "#" to list all tags
    if (!query && !raw.startsWith("#")) return [];

    const taken = new Set((this.opts.exclude?.() ?? []).map((t) => t.toLowerCase()));
    if (this.opts.multi) {
      for (const part of this.inputEl.value.split(TAG_SEPARATOR)) {
        const t = part.replace(/^#+/, "").toLowerCase();
        if (t && t !== query) taken.add(t);
      }
    }

    const prefix: string[] = [];
    const contains: string[] = [];
    for (const { tag } of this.store.allTags()) {
      const lower = tag.toLowerCase();
      if (taken.has(lower)) continue;
      if (lower.startsWith(query)) prefix.push(tag);
      else if (lower.includes(query)) contains.push(tag);
    }
    return [...prefix, ...contains];
  }

  renderSuggestion(tag: string, el: HTMLElement) {
    el.setText(`#${tag}`);
  }

  selectSuggestion(tag: string, evt: MouseEvent | KeyboardEvent) {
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
