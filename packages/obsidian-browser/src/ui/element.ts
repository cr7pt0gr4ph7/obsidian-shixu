/** Makes an element, by default a div, for the classes of this package. They work without the helpers of dom.ts */
export function element<K extends keyof HTMLElementTagNameMap = "div">(cls: string, parent?: Node | null, tag: K = "div" as K): HTMLElementTagNameMap[K] {
  const el = (parent?.ownerDocument ?? document).createElement(tag);
  if (cls) el.className = cls;
  parent?.appendChild(el);
  return el;
}

/** Sets a text, or elements given as a fragment */
export function setContent(el: HTMLElement, content: string | DocumentFragment) {
  if (typeof content === "string") el.textContent = content;
  else el.replaceChildren(content);
}
