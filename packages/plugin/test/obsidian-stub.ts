// Minimal runtime stand-ins for the "obsidian" package, which only ships type declarations.
// The parser and store tests (Node) only need the first few; the UI tests (jsdom, test/ui/) use the rest.
// Nothing here touches `document` at import time, so the Node tests keep working.

import momentLib from "moment";

/** Obsidian's copy of Moment.js, in English as in the tests' Obsidian */
export const moment = momentLib;

/**
 * Obsidian's API version check. The stub reports an Obsidian older than 1.13, so settings tabs are rendered through
 * their `display()`; tests can set `apiVersion.current` to compare with.
 */
export const apiVersion = { current: "1.12.0" };
export function requireApiVersion(version: string) {
  const a = apiVersion.current.split(".").map(Number);
  const b = version.split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return true;
}

/**
 * Obsidian's `requestUrl`: tests answer requests with `requestUrlMock.respond` (an address → status and text, or a
 * function, which may return a promise to answer late); every requested address is recorded in `calls`. Without an answer the request fails like an offline
 * device, with the address in the error's message as Electron's network errors have it.
 */
type Res = { status: number; text: string };
export const requestUrlMock = {
  calls: [] as string[],
  /** The headers of each request, in the order of `calls` */
  headers: [] as Record<string, string>[],
  responses: new Map<string, Res | (() => Res | Promise<Res>)>(),
  offline: false,
  respond(url: string, text: string, status = 200) {
    this.responses.set(url, { status, text });
  },
  reset() {
    this.calls.length = 0;
    this.headers.length = 0;
    this.responses.clear();
    this.offline = false;
  },
};
export function requestUrl(req: string | { url: string; throw?: boolean; headers?: Record<string, string> }) {
  const url = typeof req === "string" ? req : req.url;
  requestUrlMock.calls.push(url);
  requestUrlMock.headers.push(typeof req === "string" ? {} : (req.headers ?? {}));
  const r = requestUrlMock.offline ? undefined : requestUrlMock.responses.get(url);
  if (!r) return Promise.reject(new Error(`net::ERR_INTERNET_DISCONNECTED ${url}`));
  return Promise.resolve(typeof r === "function" ? r() : r).then((res) => ({ status: res.status, text: res.text, headers: {}, arrayBuffer: new ArrayBuffer(0), json: null }));
}

export function normalizePath(p: string) {
  return p.replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/|\/$/g, "");
}

export class TAbstractFile {
  path = "";
  name = "";
  parent: TFolder | null = null;
  // Set by the fake vault of the UI tests
  vault: unknown = null;
}

export class TFile extends TAbstractFile {
  basename = "";
  extension = "md";
  stat = { ctime: 0, mtime: 0, size: 0 };
}

export class TFolder extends TAbstractFile {
  children: TAbstractFile[] = [];
  isRoot() {
    return this.path === "/" || this.path === "";
  }
}

type Handler = { name: string; fn: (...args: unknown[]) => unknown; ctx?: unknown; owner?: Events };

/** Working event emitter (Obsidian's `Events`): the store's "update" event drives the view's re-render. */
export class Events {
  private _handlers: Handler[] = [];
  on(name: string, fn: (...args: any[]) => unknown, ctx?: unknown) {
    const ref = { name, fn, ctx, owner: this };
    this._handlers.push(ref);
    return ref;
  }
  off(name: string, fn: (...args: any[]) => unknown) {
    this._handlers = this._handlers.filter((h) => !(h.name === name && h.fn === fn));
  }
  offref(ref: unknown) {
    this._handlers = this._handlers.filter((h) => h !== ref);
  }
  trigger(name: string, ...args: unknown[]) {
    for (const h of [...this._handlers]) if (h.name === name) h.fn.apply(h.ctx, args);
  }
  tryTrigger(evt: { name: string; fn: (...args: unknown[]) => unknown; ctx?: unknown }, args: unknown[]) {
    evt.fn.apply(evt.ctx, args);
  }
  registerEvent() {}
}

// ---------- Components ----------

export class Component {
  private _cleanups: (() => void)[] = [];
  load() {}
  onload() {}
  unload() {
    for (const c of this._cleanups.splice(0)) c();
  }
  onunload() {}
  register(cb: () => void) {
    this._cleanups.push(cb);
  }
  registerEvent(ref: unknown) {
    this._cleanups.push(() => {
      // Events refs from the store / vault
      const r = ref as { name?: string; fn?: (...a: unknown[]) => unknown; owner?: Events };
      r.owner?.offref(ref);
    });
  }
  registerDomEvent(el: EventTarget, type: string, cb: (ev: any) => unknown, opts?: AddEventListenerOptions | boolean) {
    el.addEventListener(type, cb as EventListener, opts);
    this._cleanups.push(() => el.removeEventListener(type, cb as EventListener, opts));
  }
  registerInterval(id: number) {
    this._cleanups.push(() => clearInterval(id));
    return id;
  }
  addChild<T extends Component>(c: T) {
    return c;
  }
}

/** Keyboard scope: records registered hotkeys; the UI test harness dispatches matching key presses to them. */
export class Scope {
  keys: { modifiers: string[]; key: string; func: (ev: KeyboardEvent) => unknown }[] = [];
  constructor(public parent?: Scope) {}
  register(modifiers: string[] | null, key: string | null, func: (ev: KeyboardEvent) => unknown) {
    const k = { modifiers: modifiers ?? [], key: key ?? "", func };
    this.keys.push(k);
    return k;
  }
  unregister(handler: unknown) {
    this.keys = this.keys.filter((k) => k !== handler);
  }
  /**
   * Test helper: run the handler matching a key press, like Obsidian's keymap does before element listeners. Returns
   * true if one handled it: a handler that returns `false` handles the key (and prevents its default); with any other
   * value the key goes on to the element listeners, e.g. to a focused text field.
   */
  handle(ev: KeyboardEvent): boolean {
    const mods: string[] = [];
    if (ev.ctrlKey || ev.metaKey) mods.push("Mod");
    if (ev.shiftKey) mods.push("Shift");
    if (ev.altKey) mods.push("Alt");
    const hit = this.keys.find(
      (k) => k.key.toLowerCase() === ev.key.toLowerCase() && k.modifiers.length === mods.length && k.modifiers.every((m) => mods.includes(m))
    );
    if (!hit) return false;
    const r = hit.func(ev);
    if (r !== false) return false;
    ev.preventDefault();
    return true;
  }
}

// ---------- Icons, notices, menus ----------

export function setIcon(el: HTMLElement, icon: string) {
  el.setAttribute("data-icon", icon);
}

/** Obsidian's icon set: the ids `addIcon()` registered, with their SVG content (tests can preset "built-in" icons) */
export const iconRegistry = new Map<string, string>();

export function addIcon(iconId: string, svgContent: string) {
  iconRegistry.set(iconId, svgContent);
}

export function getIcon(iconId: string): SVGSVGElement | null {
  return iconRegistry.has(iconId) ? ({} as SVGSVGElement) : null;
}

export function removeIcon(iconId: string) {
  iconRegistry.delete(iconId);
}

export function setTooltip(el: HTMLElement, tooltip: string) {
  el.setAttribute("aria-label", tooltip);
}

export class Notice {
  static shown: string[] = [];
  /** Every notice created, newest last */
  static instances: Notice[] = [];
  noticeEl: { setText: (s: string) => void; setAttribute: (name: string, value: string) => void; attrs: Record<string, string> } = {
    setText: () => {},
    attrs: {},
    setAttribute(name: string, value: string) {
      this.attrs[name] = value;
    },
  };
  message: string;
  /** The message's element, when the message was a fragment */
  messageEl: HTMLElement | null = null;
  hidden = false;
  constructor(
    message: string | DocumentFragment,
    public duration?: number,
  ) {
    this.message = typeof message === "string" ? message : (message.textContent ?? "");
    // A fragment keeps its elements (buttons and their listeners), as in Obsidian since 1.8.7
    if (typeof message !== "string" && typeof document !== "undefined") {
      this.messageEl = document.createElement("div");
      this.messageEl.append(message);
    }
    Notice.shown.push(this.message);
    Notice.instances.push(this);
  }
  setMessage(message: string) {
    Notice.shown.push(message);
    return this;
  }
  hide() {
    this.hidden = true;
  }
}

export class MenuItem {
  title = "";
  icon: string | null = null;
  disabled = false;
  checked = false;
  isLabel = false;
  isSeparator = false;
  isLabel = false;
  submenu: Menu | null = null;
  callback: ((ev?: unknown) => unknown) | null = null;
  /** Undocumented element of a menu item, used by the plugin for a tooltip */
  dom: HTMLElement | null = typeof document !== "undefined" ? document.createElement("div") : null;
  setTitle(title: string | DocumentFragment) {
    this.title = typeof title === "string" ? title : (title.textContent ?? "");
    return this;
  }
  setIcon(icon: string | null) {
    this.icon = icon;
    return this;
  }
  setDisabled(disabled: boolean) {
    this.disabled = disabled;
    return this;
  }
  setChecked(checked: boolean | null) {
    this.checked = !!checked;
    return this;
  }
  setSection() {
    return this;
  }
  setIsLabel(isLabel: boolean) {
    this.isLabel = isLabel;
    return this;
  }
  setWarning() {
    return this;
  }
  setIsLabel(isLabel: boolean) {
    this.isLabel = isLabel;
    return this;
  }
  onClick(cb: (ev?: unknown) => unknown) {
    this.callback = cb;
    return this;
  }
  setSubmenu() {
    this.submenu = new Menu();
    return this.submenu;
  }
}

/** Menu: records its items; the last shown menu is `Menu.last`, so tests can pick an item by its title. */
export class Menu {
  static last: Menu | null = null;
  items: MenuItem[] = [];
  shownAt: unknown = null;
  addItem(cb: (item: MenuItem) => unknown) {
    const item = new MenuItem();
    cb(item);
    this.items.push(item);
    return this;
  }
  addSeparator() {
    const item = new MenuItem();
    item.isSeparator = true;
    this.items.push(item);
    return this;
  }
  showAtMouseEvent(ev: unknown) {
    this.shownAt = ev;
    Menu.last = this;
    return this;
  }
  showAtPosition(pos: unknown) {
    this.shownAt = pos;
    Menu.last = this;
    return this;
  }
  hide() {
    if (Menu.last === this) Menu.last = null;
    return this;
  }
  close() {
    return this.hide();
  }
  onHide() {}
  setNoIcon() {
    return this;
  }
  setUseNativeMenu() {
    return this;
  }
  /** Titles of the (non-separator) items */
  titles(): string[] {
    return this.items.filter((i) => !i.isSeparator).map((i) => i.title);
  }
  /** Titles of the items, with "---" for each separator */
  layout(): string[] {
    return this.items.map((i) => (i.isSeparator ? "---" : i.title));
  }
}

// ---------- Modals ----------

export class Modal {
  static openModals: Modal[] = [];
  app: unknown;
  containerEl!: HTMLElement;
  modalEl!: HTMLElement;
  titleEl!: HTMLElement;
  contentEl!: HTMLElement;
  scope = new Scope();
  shouldRestoreSelection = false;
  constructor(app: unknown) {
    this.app = app;
    if (typeof document !== "undefined") {
      this.containerEl = document.createElement("div");
      this.containerEl.className = "modal-container";
      this.modalEl = document.createElement("div");
      this.modalEl.className = "modal";
      this.titleEl = document.createElement("div");
      this.titleEl.className = "modal-title";
      this.contentEl = document.createElement("div");
      this.contentEl.className = "modal-content";
      this.modalEl.append(this.titleEl, this.contentEl);
      this.containerEl.append(this.modalEl);
    }
  }
  open() {
    document.body.appendChild(this.containerEl);
    Modal.openModals.push(this);
    this.onOpen();
  }
  close() {
    const i = Modal.openModals.indexOf(this);
    if (i < 0) return;
    Modal.openModals.splice(i, 1);
    this.onClose();
    this.containerEl.remove();
  }
  setTitle(title: string) {
    this.titleEl.textContent = title;
    return this;
  }
  setContent(content: string) {
    this.contentEl.textContent = content;
    return this;
  }
  onOpen() {}
  onClose() {}
}

/**
 * Obsidian's fuzzy picker: a search field over a list of items. Typing narrows the items to those whose text contains
 * the typed characters in order (case-insensitive); Enter chooses the first shown item, a click the clicked one, and
 * Escape closes the picker. Choosing closes the picker first, then calls `onChooseItem`, as in Obsidian.
 */
export abstract class FuzzySuggestModal<T> extends Modal {
  limit = 100;
  emptyStateText = "No results found.";
  inputEl!: HTMLInputElement;
  resultContainerEl!: HTMLElement;
  constructor(app: unknown) {
    super(app);
    this.modalEl.classList.add("prompt");
    this.inputEl = document.createElement("input");
    this.inputEl.className = "prompt-input";
    this.resultContainerEl = document.createElement("div");
    this.resultContainerEl.className = "prompt-results";
    this.modalEl.prepend(this.inputEl, this.resultContainerEl);
    this.inputEl.addEventListener("input", () => this.renderResults());
    this.inputEl.addEventListener("keydown", (ev) => {
      if (this.scope.handle(ev)) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        this.close();
      } else if (ev.key === "Enter" && !ev.shiftKey) {
        ev.preventDefault();
        const first = this.matches()[0];
        if (first !== undefined) this.choose(first, ev);
      }
    });
  }
  setPlaceholder(placeholder: string) {
    this.inputEl.placeholder = placeholder;
  }
  abstract getItems(): T[];
  abstract getItemText(item: T): string;
  abstract onChooseItem(item: T, evt: MouseEvent | KeyboardEvent): void;
  /** Test helper: the texts of the shown items */
  get shownTexts(): string[] {
    return [...this.resultContainerEl.querySelectorAll(".suggestion-item")].map((el) => el.textContent ?? "");
  }
  open() {
    super.open();
    this.renderResults();
    this.inputEl.focus();
  }
  private matches(): T[] {
    const q = this.inputEl.value.toLowerCase();
    return this.getItems()
      .filter((item) => {
        const text = this.getItemText(item).toLowerCase();
        let i = 0;
        for (const ch of text) if (ch === q[i]) i++;
        return i >= q.length;
      })
      .slice(0, this.limit);
  }
  private renderResults() {
    this.resultContainerEl.replaceChildren();
    const items = this.matches();
    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "suggestion-empty";
      empty.textContent = this.emptyStateText;
      this.resultContainerEl.append(empty);
    }
    for (const item of items) {
      const el = document.createElement("div");
      el.className = "suggestion-item";
      el.textContent = this.getItemText(item);
      el.addEventListener("click", (ev) => this.choose(item, ev));
      this.resultContainerEl.append(el);
    }
  }
  private choose(item: T, ev: MouseEvent | KeyboardEvent) {
    this.close();
    this.onChooseItem(item, ev);
  }
}

// ---------- Suggestions ----------

/**
 * Input suggestions: computes suggestions on "input", shows them in a popup appended to the body, and handles
 * ArrowUp/ArrowDown/Enter/Escape in a capturing document listener, i.e. before the input's own key handlers, like
 * Obsidian's keymap does.
 */
export class AbstractInputSuggest<T> {
  app: unknown;
  limit = 100;
  scope = new Scope();
  suggestEl: HTMLElement | null = null;
  protected textInputEl: HTMLInputElement | HTMLDivElement;
  private _items: T[] = [];
  private _selected = 0;
  private _open = false;
  private _onSelect: ((value: T, evt: MouseEvent | KeyboardEvent) => unknown) | null = null;

  constructor(app: unknown, textInputEl: HTMLInputElement | HTMLDivElement) {
    this.app = app;
    this.textInputEl = textInputEl;
    textInputEl.addEventListener("input", () => this._refresh());
    textInputEl.addEventListener("focus", () => this._refresh());
    textInputEl.addEventListener("blur", () => {
      if (this._open) this.close();
    });
    textInputEl.ownerDocument.addEventListener(
      "keydown",
      (ev: KeyboardEvent) => {
        if (ev.target !== textInputEl || !this._open) return;
        if (this.scope.handle(ev)) {
          ev.stopImmediatePropagation();
          return;
        }
        if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
          ev.preventDefault();
          const n = this._items.length;
          this._selected = (this._selected + (ev.key === "ArrowDown" ? 1 : n - 1)) % n;
          this._render();
        } else if (ev.key === "Enter" && !ev.ctrlKey && !ev.metaKey) {
          ev.preventDefault();
          const item = this._items[this._selected];
          if (item !== undefined) this._choose(item, ev);
        } else if (ev.key === "Escape") {
          ev.preventDefault();
          this.close();
        }
      },
      true
    );
  }

  getValue(): string {
    return (this.textInputEl as HTMLInputElement).value ?? this.textInputEl.textContent ?? "";
  }
  setValue(value: string) {
    if ("value" in this.textInputEl) (this.textInputEl as HTMLInputElement).value = value;
    else (this.textInputEl as HTMLDivElement).textContent = value;
  }
  onSelect(cb: (value: T, evt: MouseEvent | KeyboardEvent) => unknown) {
    this._onSelect = cb;
    return this;
  }
  open() {
    this._open = true;
    if (!this.suggestEl) {
      this.suggestEl = document.createElement("div");
      this.suggestEl.className = "suggestion-container";
      document.body.appendChild(this.suggestEl);
    }
  }
  close() {
    this._open = false;
    this.suggestEl?.remove();
    this.suggestEl = null;
  }
  protected getSuggestions(_query: string): T[] | Promise<T[]> {
    return [];
  }
  renderSuggestion(_value: T, _el: HTMLElement) {}
  selectSuggestion(value: T, evt: MouseEvent | KeyboardEvent) {
    this._onSelect?.(value, evt);
  }

  /** Test helper: the rendered suggestion texts */
  get shownSuggestions(): string[] {
    return this._open ? this._items.map((_, i) => this.suggestEl?.children[i]?.textContent ?? "") : [];
  }

  private _choose(item: T, evt: MouseEvent | KeyboardEvent) {
    this.selectSuggestion(item, evt);
  }

  private async _refresh() {
    const items = await this.getSuggestions(this.getValue());
    this._items = items.slice(0, this.limit);
    this._selected = 0;
    if (!this._items.length) {
      if (this._open) this.close();
      return;
    }
    if (!this._open) this.open();
    this._render();
  }

  private _render() {
    if (!this.suggestEl) return;
    this.suggestEl.replaceChildren();
    this._items.forEach((item, i) => {
      const el = document.createElement("div");
      el.className = "suggestion-item" + (i === this._selected ? " is-selected" : "");
      this.renderSuggestion(item, el);
      el.addEventListener("mousedown", (ev) => {
        ev.preventDefault();
        this._choose(item, ev);
      });
      this.suggestEl!.appendChild(el);
    });
  }
}

// ---------- Views and plugins ----------

export class View extends Component {
  app: any;
  leaf: any;
  containerEl!: HTMLElement;
  scope: Scope | null = null;
  icon = "";
  navigation = false;
  constructor(leaf: any) {
    super();
    this.leaf = leaf;
    this.app = leaf.app;
    if (typeof document !== "undefined") {
      this.containerEl = document.createElement("div");
      this.containerEl.className = "workspace-leaf-content";
    }
  }
  getViewType() {
    return "";
  }
  getDisplayText() {
    return "";
  }
  getIcon() {
    return this.icon;
  }
  async onOpen() {}
  async onClose() {}
}

export class ItemView extends View {
  contentEl!: HTMLElement;
  /** Not in the public API: the title in the pane's header */
  titleEl!: HTMLElement;
  constructor(leaf: any) {
    super(leaf);
    if (typeof document !== "undefined") {
      const header = document.createElement("div");
      header.className = "view-header";
      this.titleEl = document.createElement("div");
      this.titleEl.className = "view-header-title";
      header.append(this.titleEl);
      this.contentEl = document.createElement("div");
      this.contentEl.className = "view-content";
      this.containerEl.append(header, this.contentEl);
    }
  }
}

type EditorPos = { line: number; ch: number };

/**
 * Obsidian's editor of a Markdown view, over a text: the cursor and one selection (`anchor`, `head`), reading lines and
 * ranges, `replaceRange` as one undoable change, and `undo`
 */
export class FakeEditor {
  text = "";
  cursor: EditorPos | null = null;
  anchor: EditorPos = { line: 0, ch: 0 };
  head: EditorPos = { line: 0, ch: 0 };
  scrolledTo: unknown = null;
  focused = false;
  /** The texts before each change, for `undo` */
  history: string[] = [];
  /** The changes made with `replaceRange`, in order */
  changes: { text: string; from: EditorPos; to: EditorPos }[] = [];
  setValue(text: string) {
    this.text = text;
  }
  getValue() {
    return this.text;
  }
  lineCount() {
    return this.text.split("\n").length;
  }
  getLine(line: number) {
    return this.text.split("\n")[line] ?? "";
  }
  private offset(pos: EditorPos) {
    const lines = this.text.split("\n");
    let o = 0;
    for (let i = 0; i < pos.line; i++) o += lines[i].length + 1;
    return o + pos.ch;
  }
  private order(): [EditorPos, EditorPos] {
    return this.offset(this.anchor) <= this.offset(this.head) ? [this.anchor, this.head] : [this.head, this.anchor];
  }
  getCursor(which: "from" | "to" | "head" | "anchor" = "head"): EditorPos {
    if (which === "from") return { ...this.order()[0] };
    if (which === "to") return { ...this.order()[1] };
    return { ...(which === "anchor" ? this.anchor : this.head) };
  }
  setCursor(pos: EditorPos) {
    this.cursor = pos;
    this.anchor = { ...pos };
    this.head = { ...pos };
  }
  setSelection(anchor: EditorPos, head: EditorPos = anchor) {
    this.anchor = { ...anchor };
    this.head = { ...head };
  }
  somethingSelected() {
    return this.offset(this.anchor) !== this.offset(this.head);
  }
  getSelection() {
    const [a, b] = this.order();
    return this.text.slice(this.offset(a), this.offset(b));
  }
  getRange(from: EditorPos, to: EditorPos) {
    return this.text.slice(this.offset(from), this.offset(to));
  }
  replaceRange(replacement: string, from: EditorPos, to: EditorPos = from) {
    this.history.push(this.text);
    this.changes.push({ text: replacement, from, to });
    this.text = this.text.slice(0, this.offset(from)) + replacement + this.text.slice(this.offset(to));
  }
  undo() {
    const prev = this.history.pop();
    if (prev !== undefined) this.text = prev;
  }
  scrollIntoView(range: unknown) {
    this.scrolledTo = range;
  }
  focus() {
    this.focused = true;
  }
}

export class MarkdownView extends ItemView {
  file: TFile | null = null;
  mode = "source";
  editor = new FakeEditor();
  getMode() {
    return this.mode;
  }
  getViewType() {
    return "markdown";
  }
}

export class WorkspaceLeaf {}

export class Plugin extends Component {
  app: any;
  manifest: any;
  constructor(app: any, manifest: any) {
    super();
    this.app = app;
    this.manifest = manifest;
  }
  async loadData(): Promise<unknown> {
    return this.app.__pluginData?.load();
  }
  async saveData(data: unknown) {
    await this.app.__pluginData?.save(data);
  }
  addRibbonIcon(icon: string, title: string, cb: (ev: MouseEvent) => unknown) {
    const el = typeof document !== "undefined" ? document.createElement("div") : null;
    if (el) el.setAttribute("aria-label", title);
    this.app.__ribbon?.push({ icon, title, cb, el });
    return el;
  }
  /** An item in the status bar: a div in `app.__statusBar`, removed again when the plugin unloads */
  addStatusBarItem() {
    const el = document.createElement("div");
    el.className = "status-bar-item";
    this.app.__statusBar?.appendChild(el);
    this.register(() => el.remove());
    return el;
  }
  addCommand(cmd: { id: string; name: string; callback?: () => unknown; checkCallback?: (checking: boolean) => boolean | void }) {
    this.app.__commands?.push(cmd);
    return cmd;
  }
  removeCommand(id: string) {
    const commands: { id: string }[] | undefined = this.app.__commands;
    const i = commands?.findIndex((c) => c.id === id) ?? -1;
    if (i >= 0) commands!.splice(i, 1);
  }
  registerView(type: string, factory: (leaf: unknown) => View) {
    this.app.__viewFactories?.set(type, factory);
  }
  addSettingTab(tab: PluginSettingTab) {
    this.app.__settingTabs?.push(tab);
  }
  /** `obsidian://<action>` handlers, in `app.__protocolHandlers` by action */
  registerObsidianProtocolHandler(action: string, handler: (params: Record<string, string>) => unknown) {
    this.app.__protocolHandlers?.set(action, handler);
  }
}

export class PluginSettingTab {
  app: any;
  plugin: unknown;
  containerEl: HTMLElement;
  constructor(app: any, plugin: unknown) {
    this.app = app;
    this.plugin = plugin;
    this.containerEl = document.createElement("div");
  }
  display() {}
  hide() {}
  getSettingDefinitions(): unknown[] {
    return [];
  }
  update() {}
}

// ---------- Settings components ----------

class BaseComponent {
  disabled = false;
  setDisabled(d: boolean) {
    this.disabled = d;
    return this;
  }
}

class ValueComponent<T> extends BaseComponent {
  protected changeCb: ((v: T) => unknown) | null = null;
  onChange(cb: (v: T) => unknown) {
    this.changeCb = cb;
    return this;
  }
}

export class TextComponent extends ValueComponent<string> {
  inputEl: HTMLInputElement;
  constructor(containerEl: HTMLElement) {
    super();
    this.inputEl = containerEl.ownerDocument.createElement("input");
    this.inputEl.type = "text";
    containerEl.appendChild(this.inputEl);
    this.inputEl.addEventListener("input", () => void this.changeCb?.(this.inputEl.value));
  }
  getValue() {
    return this.inputEl.value;
  }
  setValue(v: string) {
    this.inputEl.value = v;
    return this;
  }
  setPlaceholder(p: string) {
    this.inputEl.placeholder = p;
    return this;
  }
}

export class SearchComponent extends TextComponent {
  constructor(containerEl: HTMLElement) {
    super(containerEl);
    this.inputEl.type = "search";
  }
}

export class DropdownComponent extends ValueComponent<string> {
  selectEl: HTMLSelectElement;
  constructor(containerEl: HTMLElement) {
    super();
    this.selectEl = containerEl.ownerDocument.createElement("select");
    containerEl.appendChild(this.selectEl);
    this.selectEl.addEventListener("change", () => void this.changeCb?.(this.selectEl.value));
  }
  setDisabled(d: boolean) {
    this.disabled = d;
    this.selectEl.disabled = d;
    return this;
  }
  addOption(value: string, display: string) {
    const o = this.selectEl.ownerDocument.createElement("option");
    o.value = value;
    o.textContent = display;
    this.selectEl.appendChild(o);
    return this;
  }
  getValue() {
    return this.selectEl.value;
  }
  setValue(v: string) {
    this.selectEl.value = v;
    return this;
  }
}

export class ToggleComponent extends ValueComponent<boolean> {
  toggleEl: HTMLInputElement;
  constructor(containerEl: HTMLElement) {
    super();
    this.toggleEl = containerEl.ownerDocument.createElement("input");
    this.toggleEl.type = "checkbox";
    this.toggleEl.className = "checkbox-container";
    containerEl.appendChild(this.toggleEl);
    this.toggleEl.addEventListener("change", () => void this.changeCb?.(this.toggleEl.checked));
  }
  setDisabled(d: boolean) {
    this.disabled = d;
    this.toggleEl.disabled = d;
    return this;
  }
  getValue() {
    return this.toggleEl.checked;
  }
  setValue(v: boolean) {
    this.toggleEl.checked = v;
    return this;
  }
  setTooltip(t: string) {
    this.toggleEl.setAttribute("aria-label", t);
    return this;
  }
}

export class ButtonComponent extends BaseComponent {
  buttonEl: HTMLButtonElement;
  constructor(containerEl: HTMLElement) {
    super();
    this.buttonEl = containerEl.ownerDocument.createElement("button");
    containerEl.appendChild(this.buttonEl);
  }
  setButtonText(t: string) {
    this.buttonEl.textContent = t;
    return this;
  }
  setIcon(icon: string) {
    this.buttonEl.setAttribute("data-icon", icon);
    return this;
  }
  setTooltip(t: string) {
    this.buttonEl.setAttribute("aria-label", t);
    return this;
  }
  setDisabled(d: boolean) {
    this.disabled = d;
    this.buttonEl.disabled = d;
    return this;
  }
  setClass(cls: string) {
    this.buttonEl.classList.add(cls);
    return this;
  }
  setCta() {
    return this;
  }
  setWarning() {
    return this;
  }
  onClick(cb: (ev: MouseEvent) => unknown) {
    this.buttonEl.addEventListener("click", (ev) => void cb(ev));
    return this;
  }
}

export class Setting {
  settingEl: HTMLElement;
  infoEl: HTMLElement;
  nameEl: HTMLElement;
  descEl: HTMLElement;
  controlEl: HTMLElement;
  constructor(containerEl: HTMLElement) {
    const doc = containerEl.ownerDocument;
    this.settingEl = doc.createElement("div");
    this.settingEl.className = "setting-item";
    this.infoEl = doc.createElement("div");
    this.infoEl.className = "setting-item-info";
    this.nameEl = doc.createElement("div");
    this.nameEl.className = "setting-item-name";
    this.descEl = doc.createElement("div");
    this.descEl.className = "setting-item-description";
    this.controlEl = doc.createElement("div");
    this.controlEl.className = "setting-item-control";
    this.infoEl.append(this.nameEl, this.descEl);
    this.settingEl.append(this.infoEl, this.controlEl);
    containerEl.appendChild(this.settingEl);
  }
  setName(name: string) {
    this.nameEl.textContent = name;
    return this;
  }
  setDesc(desc: string | DocumentFragment) {
    if (typeof desc === "string") this.descEl.textContent = desc;
    else {
      this.descEl.textContent = "";
      this.descEl.appendChild(desc);
    }
    return this;
  }
  setHeading() {
    this.settingEl.classList.add("setting-item-heading");
    return this;
  }
  setClass(cls: string) {
    this.settingEl.classList.add(cls);
    return this;
  }
  addText(cb: (c: TextComponent) => unknown) {
    cb(new TextComponent(this.controlEl));
    return this;
  }
  addSearch(cb: (c: SearchComponent) => unknown) {
    cb(new SearchComponent(this.controlEl));
    return this;
  }
  addDropdown(cb: (c: DropdownComponent) => unknown) {
    cb(new DropdownComponent(this.controlEl));
    return this;
  }
  addToggle(cb: (c: ToggleComponent) => unknown) {
    cb(new ToggleComponent(this.controlEl));
    return this;
  }
  addButton(cb: (c: ButtonComponent) => unknown) {
    cb(new ButtonComponent(this.controlEl));
    return this;
  }
}

export const Platform = { isMobile: false, isDesktop: true, isMobileApp: false, isDesktopApp: true, isMacOS: false };

/**
 * Minimal stand-in for Obsidian's `parseYaml` (js-yaml): top-level `key: value` pairs with plain, single- or
 * double-quoted scalars, `#` comments, and nested or list values (kept as objects/arrays of strings). Throws on lines
 * that are not `key: value`, like the real parser on invalid YAML.
 */
export function parseYaml(text: string): unknown {
  const out: Record<string, unknown> = {};
  let last: string | null = null;
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    if (/^\s/.test(raw)) {
      // Indented: part of the previous key's block value
      if (last === null) throw new Error(`Invalid YAML: ${raw}`);
      const item = /^\s*-\s*(.*)$/.exec(raw);
      if (item) out[last] = [...(Array.isArray(out[last]) ? (out[last] as unknown[]) : []), scalar(item[1])];
      else out[last] = typeof out[last] === "object" && out[last] ? out[last] : {};
      continue;
    }
    const m = /^([^:#][^:]*?)\s*:(?:\s+(.*))?$/.exec(raw);
    if (!m) throw new Error(`Invalid YAML: ${raw}`);
    last = m[1];
    out[m[1]] = m[2] === undefined ? null : scalar(m[2]);
  }
  return out;
}

function scalar(v: string): unknown {
  const s = v.trim();
  const dq = /^"((?:[^"\\]|\\.)*)"\s*(?:#.*)?$/.exec(s);
  if (dq) return dq[1].replace(/\\(.)/g, "$1");
  const sq = /^'((?:[^']|'')*)'\s*(?:#.*)?$/.exec(s);
  if (sq) return sq[1].replace(/''/g, "'");
  const plain = s.replace(/(^|\s)#.*$/, "").trim();
  if (plain === "" || plain === "~" || plain === "null") return null;
  if (/^\[.*\]$/.test(plain)) return plain.slice(1, -1).split(",").map((x) => scalar(x)).filter((x) => x !== null);
  if (plain === "true" || plain === "false") return plain === "true";
  if (/^-?\d+(\.\d+)?$/.test(plain)) return Number(plain);
  return plain;
}
