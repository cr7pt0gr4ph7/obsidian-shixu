// The suggestions of a text field, in a popup at the field. The field keeps the focus; the keys that move through the
// list go to the popup's scope while it is open
import { keymap, Scope } from "../keymap";
import { Chooser } from "./chooser";
import { element } from "./element";

/** Room between the popup and the field, and between the popup and the edges of the window */
const GAP = 5;
const MARGIN = 10;

export abstract class PopoverSuggest<T> {
  scope: Scope;
  suggestEl: HTMLElement;
  suggestInnerEl: HTMLElement;
  protected isOpen = false;
  protected suggestions: Chooser<T>;

  constructor(
    public app: any,
    scope?: Scope
  ) {
    this.scope = new Scope(scope ?? app?.scope);
    this.suggestEl = element("suggestion-container");
    this.suggestInnerEl = element("suggestion", this.suggestEl);
    this.suggestions = new Chooser<T>(this.suggestInnerEl, this.scope, {
      renderSuggestion: (value, el) => this.renderSuggestion(value, el),
      choose: (value, ev) => this.selectSuggestion(value, ev),
    });
    this.scope.register([], "Escape", () => {
      this.close();
      return false;
    });
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    keymap.pushScope(this.scope);
    document.body.append(this.suggestEl);
  }
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    keymap.popScope(this.scope);
    this.suggestions.show([]);
    this.suggestEl.remove();
  }

  /** Below `rect`, or above it where there is more room; no higher than the room there is */
  reposition(rect: DOMRect) {
    const { clientWidth, clientHeight } = document.documentElement;
    const { style } = this.suggestEl;
    style.maxHeight = "";
    const { offsetWidth: width, offsetHeight: height } = this.suggestEl;
    const below = clientHeight - rect.bottom - GAP - MARGIN;
    const above = rect.top - GAP - MARGIN;
    const isBelow = height <= below || below >= above;
    const room = Math.max(0, isBelow ? below : above);
    if (height > room) style.maxHeight = `${room}px`;
    style.top = `${isBelow ? rect.bottom + GAP : rect.top - GAP - Math.min(height, room)}px`;
    style.left = `${Math.max(MARGIN, Math.min(rect.left, clientWidth - MARGIN - width))}px`;
  }

  abstract renderSuggestion(value: T, el: HTMLElement): void;
  abstract selectSuggestion(value: T, ev: MouseEvent | KeyboardEvent): void;
}

export abstract class AbstractInputSuggest<T> extends PopoverSuggest<T> {
  limit = 100;
  private onSelectCb: ((value: T, ev: MouseEvent | KeyboardEvent) => unknown) | null = null;
  private asked = 0;
  private readonly followScroll = (ev: Event) => {
    if (!this.suggestEl.contains(ev.target as Node)) this.reposition(this.textInputEl.getBoundingClientRect());
  };

  constructor(
    app: any,
    protected textInputEl: HTMLInputElement | HTMLDivElement
  ) {
    super(app);
    const update = () => void this.updateSuggestions();
    textInputEl.addEventListener("input", update);
    textInputEl.addEventListener("focus", update);
    textInputEl.addEventListener("blur", () => {
      this.asked++;
      this.close();
    });
  }

  getValue(): string {
    return this.textInputEl instanceof HTMLInputElement ? this.textInputEl.value : (this.textInputEl.textContent ?? "");
  }
  setValue(value: string) {
    if (this.textInputEl instanceof HTMLInputElement) this.textInputEl.value = value;
    else this.textInputEl.textContent = value;
  }

  open() {
    super.open();
    window.addEventListener("scroll", this.followScroll, true);
    this.reposition(this.textInputEl.getBoundingClientRect());
  }
  close() {
    window.removeEventListener("scroll", this.followScroll, true);
    super.close();
  }

  private async updateSuggestions() {
    if (this.textInputEl.ownerDocument.activeElement !== this.textInputEl) return;
    const turn = ++this.asked;
    let values = this.getSuggestions(this.getValue());
    if (values instanceof Promise) {
      values = await values;
      // Something else was typed, or the field was left, meanwhile
      if (turn !== this.asked) return;
    }
    if (!values.length) return this.close();
    // Filled before it is placed, which depends on its size
    this.suggestions.show(values.slice(0, this.limit));
    if (this.isOpen) this.reposition(this.textInputEl.getBoundingClientRect());
    else this.open();
  }

  onSelect(callback: (value: T, ev: MouseEvent | KeyboardEvent) => unknown): this {
    this.onSelectCb = callback;
    return this;
  }
  selectSuggestion(value: T, ev: MouseEvent | KeyboardEvent) {
    this.onSelectCb?.(value, ev);
  }

  protected abstract getSuggestions(query: string): T[] | Promise<T[]>;
}
