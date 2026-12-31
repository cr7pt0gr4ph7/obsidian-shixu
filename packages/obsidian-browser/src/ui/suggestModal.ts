// Pickers: a dialog with a search field over a list
import { Chooser } from "./chooser";
import { texts } from "../texts";
import { element } from "./element";
import { Modal } from "./modal";

export interface FuzzyMatch<T> {
  item: T;
  match: { score: number; matches: [from: number, to: number][] };
}

/**
 * Finds the characters of `query` in `text` in their order, ignoring case and spaces. The score is 0 at best: every gap
 * between them lowers it, and so does a match that starts late or inside a word
 */
export function fuzzyMatch(query: string, text: string): FuzzyMatch<never>["match"] | null {
  const q = query.toLowerCase().replace(/\s+/g, "");
  const t = text.toLowerCase();
  if (!q) return { score: 0, matches: [] };
  let best: FuzzyMatch<never>["match"] | null = null;
  for (let start = t.indexOf(q[0]); start >= 0; start = t.indexOf(q[0], start + 1)) {
    const matches: [number, number][] = [];
    let at = start;
    for (const ch of q) {
      at = t.indexOf(ch, at);
      if (at < 0) break;
      const last = matches[matches.length - 1];
      if (last?.[1] === at) last[1]++;
      else matches.push([at, at + 1]);
      at++;
    }
    // Starting later leaves even less text to find the rest in
    if (at < 0) break;
    const inWord = start > 0 && /[\p{L}\p{N}]/u.test(t[start - 1]);
    const score = -(matches.length - 1) - start / 100 - (inWord ? 0.5 : 0) - t.length / 10000;
    if (!best || score > best.score) best = { score, matches };
  }
  return best;
}

export abstract class SuggestModal<T> extends Modal {
  limit = 100;
  emptyStateText = texts.noResults;
  inputEl: HTMLInputElement;
  resultContainerEl: HTMLElement;
  private instructionsEl: HTMLElement | null = null;
  protected chooser: Chooser<T>;

  constructor(app: any) {
    super(app);
    this.modalEl.classList.replace("modal", "prompt");
    this.modalEl.replaceChildren();
    this.modalEl.removeAttribute("aria-labelledby");
    this.inputEl = element("prompt-input", element("prompt-input-container", this.modalEl), "input");
    this.inputEl.type = "text";
    this.inputEl.autocapitalize = "off";
    this.inputEl.spellcheck = false;
    this.resultContainerEl = element("prompt-results", this.modalEl);
    this.chooser = new Chooser<T>(this.resultContainerEl, this.scope, {
      renderSuggestion: (value, el) => this.renderSuggestion(value, el),
      choose: (value, ev) => this.selectSuggestion(value, ev),
    });
    this.inputEl.addEventListener("input", () => void this.updateSuggestions());
  }

  setPlaceholder(placeholder: string) {
    this.inputEl.placeholder = placeholder;
  }
  setInstructions(instructions: { command: string; purpose: string }[]) {
    this.instructionsEl?.remove();
    this.instructionsEl = element("prompt-instructions", this.modalEl);
    for (const { command, purpose } of instructions) {
      const el = element("prompt-instruction", this.instructionsEl);
      element("prompt-instruction-command", el, "span").textContent = command;
      element("", el, "span").textContent = purpose;
    }
  }

  onOpen() {
    this.inputEl.value = "";
    this.inputEl.focus();
    void this.updateSuggestions();
  }

  private asked = 0;
  private async updateSuggestions() {
    const turn = ++this.asked;
    let values = this.getSuggestions(this.inputEl.value);
    if (values instanceof Promise) {
      values = await values;
      // Something else was typed meanwhile
      if (turn !== this.asked) return;
    }
    this.chooser.show(values.slice(0, this.limit));
    if (!values.length) this.onNoSuggestion();
  }
  onNoSuggestion() {
    element("suggestion-empty", this.resultContainerEl).textContent = this.emptyStateText;
  }

  selectSuggestion(value: T, ev: MouseEvent | KeyboardEvent) {
    this.close();
    this.onChooseSuggestion(value, ev);
  }
  selectActiveSuggestion(ev: MouseEvent | KeyboardEvent) {
    this.chooser.useSelected(ev);
  }

  abstract getSuggestions(query: string): T[] | Promise<T[]>;
  abstract renderSuggestion(value: T, el: HTMLElement): void;
  abstract onChooseSuggestion(item: T, ev: MouseEvent | KeyboardEvent): void;
}

export abstract class FuzzySuggestModal<T> extends SuggestModal<FuzzyMatch<T>> {
  getSuggestions(query: string): FuzzyMatch<T>[] {
    const found: FuzzyMatch<T>[] = [];
    for (const item of this.getItems()) {
      const match = fuzzyMatch(query.trim(), this.getItemText(item));
      if (match) found.push({ item, match });
    }
    // The items keep their order where they match equally well, and without a query
    return query.trim() ? found.sort((a, b) => b.match.score - a.match.score) : found;
  }

  renderSuggestion({ item, match }: FuzzyMatch<T>, el: HTMLElement) {
    const text = this.getItemText(item);
    let end = 0;
    for (const [from, to] of match.matches) {
      el.append(text.slice(end, from));
      element("suggestion-highlight", el, "span").textContent = text.slice(from, to);
      end = to;
    }
    el.append(text.slice(end));
  }

  onChooseSuggestion({ item }: FuzzyMatch<T>, ev: MouseEvent | KeyboardEvent) {
    this.onChooseItem(item, ev);
  }

  abstract getItems(): T[];
  abstract getItemText(item: T): string;
  abstract onChooseItem(item: T, ev: MouseEvent | KeyboardEvent): void;
}
