// The "obsidian" module of the tests: that of packages/obsidian-browser, with what the tests need on top. It records what
// was shown (menus, notices, dialogs), notes the names of icons, answers requests, and has an editor for notes.
// Nothing here touches `document` at import time, so the Node tests of the parser and the store work, too.

import * as browser from "@quiet-tasks/obsidian-browser/module";
import { customIcons } from "@quiet-tasks/obsidian-browser/icons";
import { keymap } from "@quiet-tasks/obsidian-browser/keymap";

export * from "@quiet-tasks/obsidian-browser/module";

// The tests run as in the desktop app on Windows or Linux
Object.assign(browser.Platform, { isMobile: false, isDesktop: true, isMobileApp: false, isDesktopApp: true, isMacOS: false });

/** Forgets the scopes that are on top and the app that has the keys under them */
export function resetKeymap() {
  keymap.scopes = [];
  keymap.setBaseScope(new browser.Scope(), new browser.Scope());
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

// ---------- Icons ----------

/** The icons the plugin registered: id → content of the svg */
export const iconRegistry = customIcons;

/** Notes the icon's name in `data-icon`: the tests have no icon set, and look at names rather than pictures */
export function setIcon(el: HTMLElement, icon: string) {
  el.setAttribute("data-icon", icon);
  browser.setIcon(el, icon);
  // The plugin has to add icons here that Obsidian brings along, and an added one has its bare id as a class: "menu"
  const svg = [...el.children].find((c) => c.classList.contains("svg-icon"));
  if (svg?.classList.contains(icon)) svg.classList.replace(icon, `lucide-${icon}`);
}

/** Only tells whether the plugin registered the icon; drawing it needs a document */
export function getIcon(iconId: string): SVGSVGElement | null {
  return iconRegistry.has(iconId) ? ({} as SVGSVGElement) : null;
}

export class ButtonComponent extends browser.ButtonComponent {
  setIcon(icon: string) {
    this.buttonEl.setAttribute("data-icon", icon);
    return super.setIcon(icon);
  }
}
export class Setting extends browser.Setting {
  addButton(cb: (component: browser.ButtonComponent) => unknown) {
    return this.addComponent((el) => {
      const button = new ButtonComponent(el);
      cb(button);
      return button;
    });
  }
}

// ---------- Notices, menus and dialogs ----------

/** A notice where there is no document: only what was set */
class NoticeWithoutPage {
  containerEl = null;
  messageEl = null;
  noticeEl = {
    attrs: {} as Record<string, string>,
    setAttribute(name: string, value: string) {
      this.attrs[name] = value;
    },
  };
  constructor(_message: string | DocumentFragment, _duration?: number) {}
  setMessage(_message: string | DocumentFragment) {
    return this;
  }
  hide() {}
}
const BaseNotice = typeof document === "undefined" ? (NoticeWithoutPage as unknown as typeof browser.Notice) : browser.Notice;

const textOf = (content: string | DocumentFragment) => (typeof content === "string" ? content : (content.textContent ?? ""));

export class Notice extends BaseNotice {
  /** The texts of all notices, and those they were changed to */
  static shown: string[] = [];
  /** Every notice created, newest last */
  static instances: Notice[] = [];
  message: string;
  hidden = false;
  constructor(
    message: string | DocumentFragment,
    public duration?: number
  ) {
    // The base class moves the content of a fragment into the notice
    const text = textOf(message);
    super(message, duration);
    this.message = text;
    Notice.shown.push(text);
    Notice.instances.push(this);
  }
  setMessage(message: string | DocumentFragment) {
    // Undefined while the base class makes the notice
    if (this.message !== undefined) Notice.shown.push(textOf(message));
    return super.setMessage(message);
  }
  hide() {
    this.hidden = true;
    super.hide();
  }
}

export class MenuItem extends browser.MenuItem {
  declare menu: Menu;
  declare submenu: Menu | null;
  readonly isSeparator = false;
  icon: string | null = null;
  isLabel = false;
  get title(): string {
    return this.titleEl.textContent ?? "";
  }
  setIcon(icon: string | null) {
    this.icon = icon;
    return super.setIcon(icon);
  }
  setChecked(checked: boolean | null) {
    return super.setChecked(!!checked);
  }
  setIsLabel(isLabel: boolean) {
    this.isLabel = isLabel;
    return super.setIsLabel(isLabel);
  }
  setSubmenu(): Menu {
    return super.setSubmenu() as Menu;
  }
}

/** The last shown menu is `Menu.last`, so tests can pick an item by its title */
export class Menu extends browser.Menu {
  static last: Menu | null = null;
  declare items: (MenuItem | browser.MenuSeparator)[];
  shownAt: unknown = null;
  protected createItem() {
    return new MenuItem(this);
  }
  showAtPosition(position: Parameters<browser.Menu["showAtPosition"]>[0], doc?: Document) {
    this.shownAt = position;
    if (!this.parentMenu) Menu.last = this;
    return super.showAtPosition(position, doc);
  }
  hide() {
    if (Menu.last === this) Menu.last = null;
    return super.hide();
  }
  /** Titles of the (non-separator) items */
  titles(): string[] {
    return this.items.flatMap((i) => (i.isSeparator ? [] : [i.title]));
  }
  /** Titles of the items, with "---" for each separator */
  layout(): string[] {
    return this.items.map((i) => (i.isSeparator ? "---" : i.title));
  }
}

/** The open dialogs, the topmost last; also those of `FuzzySuggestModal` */
const openModals: browser.Modal[] = [];

export class Modal extends browser.Modal {
  static openModals = openModals;
  open() {
    if (!openModals.includes(this)) openModals.push(this);
    super.open();
  }
  close() {
    if (openModals.includes(this)) openModals.splice(openModals.indexOf(this), 1);
    super.close();
  }
}

export abstract class FuzzySuggestModal<T> extends browser.FuzzySuggestModal<T> {
  open() {
    if (!openModals.includes(this)) openModals.push(this);
    super.open();
  }
  close() {
    if (openModals.includes(this)) openModals.splice(openModals.indexOf(this), 1);
    super.close();
  }
  /** The texts of the shown items, without what the picker adds to them */
  get shownTexts(): string[] {
    return this.chooser.values.map(({ item }) => this.getItemText(item));
  }
}

export abstract class AbstractInputSuggest<T> extends browser.AbstractInputSuggest<T> {
  /** The texts of the shown suggestions */
  get shownSuggestions(): string[] {
    return this.suggestEl.isConnected ? [...this.suggestInnerEl.children].map((el) => el.textContent ?? "") : [];
  }
}

// ---------- Views and plugins ----------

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

/** A note with an editor; the mode is set by the tests */
export class MarkdownView extends browser.MarkdownView {
  mode = "source";
  editor = new FakeEditor();
  getMode() {
    return this.mode;
  }
}

/** What a plugin registered is noted in the app (test/ui/app.ts), and its settings are those of the test */
export abstract class Plugin extends browser.Plugin {
  declare app: any;
  async loadData(): Promise<any> {
    return this.app.__pluginData?.load();
  }
  async saveData(data: unknown) {
    await this.app.__pluginData?.save(data);
  }
  addRibbonIcon(icon: string, title: string, cb: (ev: MouseEvent) => unknown) {
    const el = super.addRibbonIcon(icon, title, cb);
    this.app.__ribbon.push({ icon, title, cb, el });
    return el;
  }
  addCommand(cmd: Parameters<browser.Plugin["addCommand"]>[0]) {
    this.app.__commands.push(cmd);
    return super.addCommand(cmd);
  }
  removeCommand(id: string) {
    this.app.__commands = this.app.__commands.filter((c: { id: string }) => c.id !== id);
    super.removeCommand(id);
  }
  addSettingTab(tab: browser.PluginSettingTab) {
    this.app.__settingTabs.push(tab);
    super.addSettingTab(tab);
  }
}
