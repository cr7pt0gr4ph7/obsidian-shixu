import { App, Notice, setIcon } from "obsidian";
import { StableInputSuggest } from "./placement";
import { tr } from "../../i18n";
import type { TaskStore } from "../../store";
import { listColorClass, listColorVar } from "../../lists/appearance";
import { TextPromptModal } from "../modals/prompt";
import { isImeEvent } from "../ime";
import { rankByWords } from "./match";

/** A suggestion of the list input: an existing list, or the "New list" entry (with the typed name, if any) */
export type ListChoice = { name: string; isNew: boolean };

/** At most this many lists are suggested; the "New list" entry comes after them */
const MAX_LISTS = 50;

/**
 * List input of the "New task" dialog and the detail drawer: a text input showing the chosen list's name.
 * While it has focus, existing lists are suggested (all of them until the user types, then the ones matching the
 * text word by word, ranked by rankByWords), followed by "New list". Picking a list, or leaving the input / pressing Enter with
 * the name of an existing list typed, calls onPick; any other text is reverted to the current list.
 */
// @tg: implements:: [[openspec:task-detail#List selector]] {reviewed: "fp:879c3b7519b6"}
// @tg: implements:: [[openspec:new-task-dialog#List input]] {reviewed: "fp:879c3b7519b6"}
export class ListSuggest extends StableInputSuggest<ListChoice> {
  private isOpen = false;
  private lastSelectEvent: Event | null = null;

  /**
   * @param current The list currently chosen, shown when the input isn't being edited
   * @param onPick Called with the name of the list the user chose (an existing one or one just created), never with
   *   the current list
   * @param optional The input may be left empty, which chooses no list: `current` and `onPick` then use ""
   * @param afterSelect Called after any existing list was picked from the suggestions, the current one included
   */
  constructor(
    app: App,
    private inputEl: HTMLInputElement,
    private store: TaskStore,
    private opts: { current: () => string; onPick: (name: string) => void; optional?: boolean; afterSelect?: () => void }
  ) {
    super(app, inputEl);
    this.limit = MAX_LISTS + 1;
    inputEl.addEventListener("focus", () => inputEl.select());
    inputEl.addEventListener("change", () => this.commitText());
    inputEl.addEventListener("keydown", (ev) => {
      if (isImeEvent(ev) || this.consumes(ev)) return;
      if (ev.key === "Enter") this.commitText();
      // Arrow down opens the suggestions again (e.g. after Escape closed them)
      else if (ev.key === "ArrowDown" && !ev.altKey && !ev.ctrlKey && !ev.metaKey) {
        ev.preventDefault();
        inputEl.dispatchEvent(new Event("input"));
      }
    });
  }

  /**
   * Whether this key press is handled by the suggestion list (the list is open, or this key press just picked a
   * suggestion): the outer handler should then no longer respond to Enter / Escape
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

  /** The existing list named like the typed text (ignoring case and surrounding spaces) */
  private findList(text: string): string | null {
    const q = text.trim().toLowerCase();
    if (!q) return null;
    return this.store.lists.find((l) => l.name.toLowerCase() === q)?.name ?? null;
  }

  /** Takes the typed text as the choice if it names a list (or is empty, if `optional`), otherwise shows the current list again */
  commitText() {
    if (this.opts.optional && !this.inputEl.value.trim()) {
      this.inputEl.value = "";
      if (this.opts.current()) this.opts.onPick("");
      return;
    }
    const name = this.findList(this.inputEl.value);
    const current = this.opts.current();
    this.inputEl.value = name ?? current;
    if (name && name !== current) this.opts.onPick(name);
  }

  protected getSuggestions(query: string): ListChoice[] {
    const current = this.opts.current();
    const q = query.trim();
    const names = this.store.lists.map((l) => l.name);
    // The input still shows the current list (just focused): suggest all lists
    const all = !q || q === current;
    const matches = (all ? names : rankByWords(names, q)).slice(0, MAX_LISTS).map((name) => ({ name, isNew: false }));
    const newName = all || this.findList(q) ? "" : q;
    return [...matches, { name: newName, isNew: true }];
  }

  renderSuggestion(choice: ListChoice, el: HTMLElement) {
    el.addClass("qx-list-suggestion");
    if (choice.isNew) {
      el.addClass("qx-list-suggestion-new");
      setIcon(el.createSpan({ cls: "qx-list-suggestion-ic" }), "plus");
      el.createSpan({ text: tr("common.newList") });
      if (choice.name) el.createSpan({ cls: "qx-list-suggestion-name", text: choice.name });
      return;
    }
    const color = this.store.colorOf(choice.name);
    const ic = el.createSpan({ cls: `qx-list-ic qx-list-ic-sm ${listColorClass(color)}` });
    const cssColor = listColorVar(color);
    if (cssColor) ic.style.setProperty("--qx-c", cssColor);
    setIcon(ic, this.store.iconOf(choice.name));
    el.createSpan({ text: choice.name });
  }

  selectSuggestion(choice: ListChoice, evt: MouseEvent | KeyboardEvent) {
    this.lastSelectEvent = evt;
    this.close();
    if (!choice.isNew) {
      this.inputEl.value = choice.name;
      if (choice.name !== this.opts.current()) this.opts.onPick(choice.name);
      this.opts.afterSelect?.();
      return;
    }
    this.inputEl.value = this.opts.current();
    if (choice.name) void this.createList(choice.name);
    else {
      new TextPromptModal(this.app, { title: tr("common.newList"), onSubmit: (name) => this.createList(name) }).open();
    }
  }

  // @tg: implements:: [[openspec:task-lists#Creating lists]]
  private async createList(raw: string) {
    const existing = this.findList(raw);
    if (existing) {
      if (existing !== this.opts.current()) this.opts.onPick(existing);
      return;
    }
    const name = await this.store.addList(raw.trim());
    if (!name) {
      new Notice(tr("common.aListNamedAlreadyExists", { name: raw.trim() }));
      return;
    }
    new Notice(tr("view.createdList", { name }));
    this.opts.onPick(name);
  }
}
