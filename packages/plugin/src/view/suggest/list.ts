import { App, Notice, setIcon } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { TaskStore } from "#obsidian-plugin/store";
import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
import { TextPromptModal } from "@quiet-tasks/ui-obsidian/modals/prompt";
import { rankByWords } from "@quiet-tasks/ui-obsidian/suggest/match";
import { PickerSuggest } from "@quiet-tasks/ui-obsidian/suggest/picker";

/** A suggestion of the list input: an existing list, or the "New list" entry (with the typed name, if any) */
export type ListChoice = { name: string; isNew: boolean };

/** At most this many lists are suggested; the "New list" entry comes after them */
const MAX_LISTS = 50;

/** The existing list named like the typed text (ignoring case and surrounding spaces) */
export function listNamed(store: TaskStore, text: string): string | null {
  const q = text.trim().toLowerCase();
  if (!q) return null;
  return store.lists.find((l) => l.name.toLowerCase() === q)?.name ?? null;
}

/** Creates a list named like the typed text and says so in a notice; returns its name, or null if that failed */
// @tg: implements:: [[openspec:task-lists#Creating lists]]
export async function createList(store: TaskStore, raw: string): Promise<string | null> {
  const name = await store.addList(raw.trim());
  new Notice(name ? tr("view.createdList", { name }) : tr("common.aListNamedAlreadyExists", { name: raw.trim() }));
  return name || null;
}

/**
 * List input of the "New task" dialog and the detail drawer: a text input showing the chosen list's name.
 * While it has focus, existing lists are suggested (all of them until the user types, then the ones matching the
 * text word by word, ranked by rankByWords), followed by "New list". Picking a list, or leaving the input / pressing Enter with
 * the name of an existing list typed, calls onPick; any other text is reverted to the current list.
 */
// @tg: implements:: [[openspec:task-detail#List selector]] {reviewed: "fp:879c3b7519b6"}
// @tg: implements:: [[openspec:new-task-dialog#List input]] {reviewed: "fp:879c3b7519b6"}
export class ListSuggest extends PickerSuggest<ListChoice> {
  /**
   * @param current The list currently chosen, shown when the input isn't being edited
   * @param onPick Called with the name of the list the user chose (an existing one or one just created), never with
   *   the current list
   * @param optional The input may be left empty, which chooses no list: `current` and `onPick` then use ""
   * @param afterSelect Called after any existing list was picked from the suggestions, the current one included
   */
  constructor(
    app: App,
    inputEl: HTMLInputElement,
    private store: TaskStore,
    private opts: { current: () => string; onPick: (name: string) => void; optional?: boolean; afterSelect?: () => void }
  ) {
    super(app, inputEl, MAX_LISTS + 1);
    inputEl.addEventListener("focus", () => inputEl.select());
    inputEl.addEventListener("change", () => this.commitText());
    this.onKeysWhileClosed(() => this.commitText());
  }

  private findList(text: string): string | null {
    return listNamed(this.store, text);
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

  private async createList(raw: string) {
    const existing = this.findList(raw);
    if (existing) {
      if (existing !== this.opts.current()) this.opts.onPick(existing);
      return;
    }
    const name = await createList(this.store, raw);
    if (name) this.opts.onPick(name);
  }
}
