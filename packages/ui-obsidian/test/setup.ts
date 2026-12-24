import { beforeEach } from "vitest";
import { Platform } from "obsidian";
import { setLang } from "@quiet-tasks/i18n";
import { setStableSuggestPopups } from "#ui-obsidian/suggest/placement";

// The modules keep their configuration in module-level state: reset it before every test
beforeEach(() => {
  setLang("en");
  setStableSuggestPopups("on");
  Object.assign(Platform, { isMobile: false, isMacOS: false });
  document.body.replaceChildren();
});

// The helpers Obsidian adds to elements, as far as the modules use them
type Info = { cls?: string; text?: string; type?: string; value?: string; placeholder?: string; attr?: Record<string, string> };
Object.assign(Node.prototype, {
  createEl(this: Node, tag: string, o: Info = {}) {
    const el = document.createElement(tag);
    if (o.cls) el.className = o.cls;
    if (o.text !== undefined) el.textContent = o.text;
    for (const key of ["type", "value", "placeholder"] as const) if (o[key] !== undefined) Object.assign(el, { [key]: o[key] });
    for (const [name, value] of Object.entries(o.attr ?? {})) el.setAttribute(name, value);
    return this.appendChild(el);
  },
  createDiv(this: Node, cls: string) {
    return this.createEl("div", { cls });
  },
  empty(this: Node) {
    while (this.firstChild) this.removeChild(this.firstChild);
  },
  setText(this: Node, text: string) {
    this.textContent = text;
  },
});
Object.assign(Element.prototype, {
  addClass(this: Element, cls: string) {
    this.classList.add(cls);
  },
  removeClass(this: Element, cls: string) {
    this.classList.remove(cls);
  },
});
