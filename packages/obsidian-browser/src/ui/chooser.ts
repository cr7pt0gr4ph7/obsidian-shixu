// The list of suggestions shared by the pickers and the suggestions of a text field: one item is selected, with the
// pointer or the keys
import type { Scope } from "../keymap";
import { element } from "./element";

export class Chooser<T> {
  values: T[] = [];
  selected = 0;

  constructor(
    readonly listEl: HTMLElement,
    scope: Scope,
    private owner: { renderSuggestion(value: T, el: HTMLElement): void; choose(value: T, ev: MouseEvent | KeyboardEvent): void }
  ) {
    const step = (key: string, modifiers: string[], to: () => number) =>
      scope.register(modifiers, key, (ev) => {
        if (ev.isComposing || !this.values.length) return;
        this.select(to());
        return false;
      });
    const wrap = (i: number) => (i + this.values.length) % this.values.length;
    step("ArrowDown", [], () => wrap(this.selected + 1));
    step("ArrowUp", [], () => wrap(this.selected - 1));
    step("PageDown", [], () => Math.min(this.selected + 10, this.values.length - 1));
    step("PageUp", [], () => Math.max(this.selected - 10, 0));
    scope.register([], "Enter", (ev) => {
      if (ev.isComposing || !this.values.length) return;
      this.useSelected(ev);
      return false;
    });
    // The focus stays in the text field
    listEl.addEventListener("mousedown", (ev) => ev.preventDefault());
    listEl.addEventListener("click", (ev) => {
      const i = this.indexOf(ev.target as Node);
      if (i >= 0) this.owner.choose(this.values[i], ev);
    });
    listEl.addEventListener("mousemove", (ev) => {
      const i = this.indexOf(ev.target as Node);
      if (i >= 0 && i !== this.selected) this.select(i, false);
    });
  }

  private get itemEls(): Element[] {
    return [...this.listEl.querySelectorAll(":scope > .suggestion-item")];
  }
  private indexOf(node: Node): number {
    return this.itemEls.findIndex((el) => el.contains(node));
  }

  show(values: T[]) {
    this.values = values;
    this.selected = 0;
    this.listEl.replaceChildren();
    for (const value of values) this.owner.renderSuggestion(value, element("suggestion-item", this.listEl));
    if (values.length) this.select(0);
  }

  select(index: number, scroll = true) {
    this.selected = index;
    this.itemEls.forEach((el, i) => el.classList.toggle("is-selected", i === index));
    if (scroll) this.itemEls[index]?.scrollIntoView?.({ block: "nearest" });
  }

  useSelected(ev: MouseEvent | KeyboardEvent) {
    const value = this.values[this.selected];
    if (value !== undefined) this.owner.choose(value, ev);
  }
}
