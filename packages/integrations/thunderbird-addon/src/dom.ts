// Helpers of the add-on's pages. Everything is built from DOM nodes and text, never from HTML, because titles can come
// from mails.
import type en from "../static/_locales/en/messages.json";

export type MessageKey = keyof typeof en;

/** A text in Thunderbird's language */
// @tg: implements:: [[openspec:thunderbird-extension#Language and look]] {confidence: partial, note: "the texts; the colors are in static/common.css"}
export const t = (key: MessageKey, substitution?: string): string => browser.i18n.getMessage(key, substitution);

export type Child = Node | string | null | false;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]>, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c): c is Node | string => c !== null && c !== false));
  return node;
}

/** A button that keeps the focus when the page is drawn again, which finds it by its `key` */
export function button(key: string, label: string, onClick: () => unknown, props: Partial<HTMLButtonElement> = {}): HTMLButtonElement {
  const node = el("button", { type: "button", ...props }, label);
  node.dataset.key = key;
  node.addEventListener("click", () => void onClick());
  return node;
}

/** What the user has to do to connect the add-on */
export const connectSteps = (): HTMLElement => el("ol", { className: "steps" }, el("li", {}, t("stepOpen")), el("li", {}, t("stepAllow")), el("li", {}, t("stepConnect")));

/** Replace what a page shows and keep the focus where it was */
export function draw(root: HTMLElement, ...children: Child[]): void {
  const focused = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.key : undefined;
  root.replaceChildren(...children.filter((c): c is Node | string => c !== null && c !== false));
  if (focused) [...root.querySelectorAll<HTMLElement>("[data-key]")].find((n) => n.dataset.key === focused)?.focus();
}
