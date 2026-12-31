// The helpers Obsidian adds to nodes and elements, and its globals. `installDomHelpers()` adds those that are missing
// and leaves the browser's own API alone

interface ElementInfo {
  cls?: string | string[];
  text?: string | DocumentFragment;
  attr?: Record<string, string | number | boolean | null>;
  title?: string;
  value?: string;
  type?: string;
  placeholder?: string;
  href?: string;
  parent?: Node;
  prepend?: boolean;
}
type Info = ElementInfo | string;

const classes = (names: string[]) => names.flatMap((c) => c.split(/\s+/)).filter(Boolean);

function setText(node: Node, text: string | DocumentFragment) {
  if (typeof text === "string") node.textContent = text;
  else {
    node.textContent = "";
    node.appendChild(text);
  }
}

function setAttr(el: Element, name: string, value: string | number | boolean | null | undefined) {
  if (value === null || value === undefined) el.removeAttribute(name);
  else el.setAttribute(name, String(value));
}

/** Fills a new element as `createEl` describes it and puts it into its parent */
function build<T extends Element>(el: T, info: Info | undefined, parent: Node | null, cb?: (el: T) => void): T {
  const o: ElementInfo = typeof info === "string" ? { cls: info } : (info ?? {});
  if (o.cls) el.classList.add(...classes([o.cls].flat()));
  if (o.text !== undefined) setText(el, o.text);
  for (const [name, value] of Object.entries(o.attr ?? {})) if (value !== null && value !== undefined) setAttr(el, name, value);
  for (const key of ["title", "type", "value", "placeholder", "href"] as const) if (o[key] !== undefined) Object.assign(el, { [key]: o[key] });
  const into = parent ?? o.parent;
  if (into) into.insertBefore(el, o.prepend ? into.firstChild : null);
  cb?.(el);
  return el;
}

const SVG = "http://www.w3.org/2000/svg";
const docOf = (node: Node): Document => (node.nodeType === 9 ? (node as Document) : (node.ownerDocument ?? document));

/** Methods, without replacing one that is there: `this` is the node */
function add(prototype: object, methods: Record<string, (this: any, ...args: any[]) => unknown>) {
  for (const [name, value] of Object.entries(methods)) {
    if (!(name in prototype)) Object.defineProperty(prototype, name, { value, writable: true, configurable: true });
  }
}
function addGetter(prototype: object, name: string, get: (this: any) => unknown) {
  if (!(name in prototype)) Object.defineProperty(prototype, name, { get, configurable: true });
}

export function installDomHelpers() {
  add(Node.prototype, {
    createEl(this: Node, tag: string, info?: Info, cb?: (el: HTMLElement) => void) {
      return build(docOf(this).createElement(tag), info, this, cb);
    },
    createDiv(this: Node, info?: Info, cb?: (el: HTMLElement) => void) {
      return build(docOf(this).createElement("div"), info, this, cb);
    },
    createSpan(this: Node, info?: Info, cb?: (el: HTMLElement) => void) {
      return build(docOf(this).createElement("span"), info, this, cb);
    },
    createSvg(this: Node, tag: string, info?: Info, cb?: (el: SVGElement) => void) {
      return build(docOf(this).createElementNS(SVG, tag) as SVGElement, info, this, cb);
    },
    empty(this: Node) {
      while (this.lastChild) this.removeChild(this.lastChild);
    },
    detach(this: Node) {
      this.parentNode?.removeChild(this);
    },
    appendText(this: Node, text: string) {
      this.appendChild(docOf(this).createTextNode(text));
    },
    setText(this: Node, text: string | DocumentFragment) {
      setText(this, text);
    },
    insertAfter(this: Node, node: Node, child: Node | null) {
      this.insertBefore(node, child ? child.nextSibling : this.firstChild);
      return node;
    },
    instanceOf(this: Node, type: { new (): unknown }) {
      return this instanceof type;
    },
  });
  addGetter(Node.prototype, "doc", function (this: Node) {
    return docOf(this);
  });
  addGetter(Node.prototype, "win", function (this: Node) {
    return docOf(this).defaultView ?? window;
  });

  add(Element.prototype, {
    getText(this: Element) {
      return this.textContent ?? "";
    },
    addClass(this: Element, ...names: string[]) {
      this.classList.add(...classes(names));
    },
    addClasses(this: Element, names: string[]) {
      this.classList.add(...classes(names));
    },
    removeClass(this: Element, ...names: string[]) {
      this.classList.remove(...classes(names));
    },
    removeClasses(this: Element, names: string[]) {
      this.classList.remove(...classes(names));
    },
    toggleClass(this: Element, names: string | string[], on: boolean) {
      for (const name of classes([names].flat())) this.classList.toggle(name, on);
    },
    hasClass(this: Element, name: string) {
      return this.classList.contains(name);
    },
    setAttr(this: Element, name: string, value: string | number | boolean | null) {
      setAttr(this, name, value);
    },
    setAttrs(this: Element, attrs: Record<string, string | number | boolean | null>) {
      for (const [name, value] of Object.entries(attrs)) setAttr(this, name, value);
    },
    getAttr(this: Element, name: string) {
      return this.getAttribute(name);
    },
    matchParent(this: Element, selector: string, last?: Element) {
      for (let el: Element | null = this; el; el = el === last ? null : el.parentElement) if (el.matches(selector)) return el;
      return null;
    },
    find(this: Element, selector: string) {
      return this.querySelector(selector);
    },
    findAll(this: Element, selector: string) {
      return [...this.querySelectorAll(selector)];
    },
    findAllSelf(this: Element, selector: string) {
      return [...(this.matches(selector) ? [this] : []), ...this.querySelectorAll(selector)];
    },
    trigger(this: Element, type: string) {
      this.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
    },
    getCssPropertyValue(this: Element, property: string) {
      return getComputedStyle(this).getPropertyValue(property).trim();
    },
    isActiveElement(this: Element) {
      return docOf(this).activeElement === this;
    },
    setCssStyles(this: HTMLElement, styles: Partial<CSSStyleDeclaration>) {
      Object.assign(this.style, styles);
    },
    setCssProps(this: HTMLElement, props: Record<string, string>) {
      for (const [name, value] of Object.entries(props)) this.style.setProperty(name, value);
    },
  });

  add(HTMLElement.prototype, {
    show(this: HTMLElement) {
      this.style.display = this.dataset.shownDisplay ?? "";
      delete this.dataset.shownDisplay;
    },
    hide(this: HTMLElement) {
      if (this.style.display === "none") return;
      if (this.style.display) this.dataset.shownDisplay = this.style.display;
      this.style.display = "none";
    },
    toggle(this: HTMLElement & { show(): void; hide(): void }, on: boolean) {
      if (on) this.show();
      else this.hide();
    },
    toggleVisibility(this: HTMLElement, on: boolean) {
      this.style.visibility = on ? "" : "hidden";
    },
    isShown(this: HTMLElement) {
      return this.getClientRects().length > 0;
    },
    onClickEvent(this: HTMLElement, cb: (ev: MouseEvent) => unknown, options?: boolean | AddEventListenerOptions) {
      this.addEventListener("click", cb, options);
      this.addEventListener("auxclick", cb, options);
    },
  });

  const globals: Record<string, unknown> = {
    createEl: (tag: string, info?: Info, cb?: (el: HTMLElement) => void) => build(document.createElement(tag), info, null, cb),
    createDiv: (info?: Info, cb?: (el: HTMLElement) => void) => build(document.createElement("div"), info, null, cb),
    createSpan: (info?: Info, cb?: (el: HTMLElement) => void) => build(document.createElement("span"), info, null, cb),
    createSvg: (tag: string, info?: Info, cb?: (el: SVGElement) => void) => build(document.createElementNS(SVG, tag) as SVGElement, info, null, cb),
    createFragment: (cb?: (frag: DocumentFragment) => void) => {
      const frag = document.createDocumentFragment();
      cb?.(frag);
      return frag;
    },
    activeWindow: window,
    activeDocument: document,
  };
  for (const [name, value] of Object.entries(globals)) if (!(name in window)) Object.defineProperty(window, name, { value, writable: true, configurable: true });
}
