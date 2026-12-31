// Keyboard shortcuts: scopes hold handlers, and the keymap gives each key press to the scope on top before any element
// sees it, as Obsidian's does
import { Platform } from "./platform";

export type Modifier = "Mod" | "Ctrl" | "Meta" | "Shift" | "Alt";
export type KeymapEventListener = (ev: KeyboardEvent, ctx: { modifiers: string; key: string; vkey: string }) => unknown;

export interface KeymapEventHandler {
  scope: Scope;
  /** Sorted and joined with commas; null matches any */
  modifiers: string | null;
  /** null matches any key */
  key: string | null;
  func: KeymapEventListener;
}

/** The modifiers in one spelling: `Mod` becomes Meta on a Mac and Ctrl elsewhere */
function compileModifiers(modifiers: readonly string[]): string {
  return modifiers
    .map((m) => (m === "Mod" ? (Platform.isMacOS ? "Meta" : "Ctrl") : m))
    .sort()
    .join(",");
}

function pressedModifiers(ev: KeyboardEvent): string {
  const held: string[] = [];
  if (ev.ctrlKey) held.push("Ctrl");
  if (ev.metaKey) held.push("Meta");
  if (ev.altKey) held.push("Alt");
  if (ev.shiftKey) held.push("Shift");
  return compileModifiers(held);
}

/** The key by its place on the keyboard, so that e.g. Alt+B on a Mac, which types another character, is still "B" */
function virtualKey(ev: KeyboardEvent): string {
  const m = /^(?:Key([A-Z])|Digit(\d))$/.exec(ev.code ?? "");
  return m ? (m[1] ?? m[2]) : (ev.key ?? "");
}

export class Scope {
  keys: KeymapEventHandler[] = [];
  /** While the scope is on top, the focus stays inside this element */
  tabFocusContainerEl: HTMLElement | null = null;

  constructor(public parent?: Scope) {}

  register(modifiers: readonly string[] | null, key: string | null, func: KeymapEventListener): KeymapEventHandler {
    const handler = { scope: this, modifiers: modifiers && compileModifiers(modifiers), key, func };
    this.keys.push(handler);
    return handler;
  }
  unregister(handler: KeymapEventHandler) {
    this.keys = this.keys.filter((k) => k !== handler);
  }
  setTabFocusContainerEl(el: HTMLElement) {
    this.tabFocusContainerEl = el;
  }

  /**
   * Gives a key press to the first handler that matches it, else to the parent. `false` means that the key is used up;
   * after any other value the elements get it as well
   */
  handleKey(ev: KeyboardEvent): unknown {
    const modifiers = pressedModifiers(ev);
    const vkey = virtualKey(ev);
    for (const h of [...this.keys]) {
      if (h.modifiers !== null && h.modifiers !== modifiers) continue;
      if (h.key !== null && h.key !== vkey && h.key.toLowerCase() !== ev.key?.toLowerCase()) continue;
      const result = h.func(ev, { modifiers, key: ev.key, vkey });
      // A handler for every key may leave some of them to the others
      if (result !== undefined || h.key !== null || h.modifiers !== null) return result;
    }
    return this.parent?.handleKey(ev);
  }
}

const FOCUSABLE = ["a[href]", "button", "input", "select", "textarea", '[contenteditable]:not([contenteditable="false"])', "[tabindex]"]
  .map((s) => `${s}:not([disabled]):not([tabindex="-1"])`)
  .join(",");

/** The elements in `root` that Tab stops at */
export function focusableIn(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
}

const MODIFIER_KEYS = new Set(["Control", "Shift", "Alt", "Meta", "CapsLock", "Dead", "Process"]);

export class Keymap {
  /** The scopes put on top of the base scope by menus, dialogs and fields, the newest last */
  scopes: Scope[] = [];
  private rootScope = new Scope();
  private baseScope: Scope | null = null;
  private listening = false;

  /** The scope of the app, whose handlers are its hotkeys, and the one that has the keys while nothing is on top */
  setBaseScope(base: Scope, root: Scope) {
    this.baseScope = base;
    this.rootScope = root;
    this.listen();
  }
  getRootScope(): Scope {
    return this.rootScope;
  }

  pushScope(scope: Scope) {
    this.listen();
    this.scopes = [...this.scopes.filter((s) => s !== scope), scope];
  }
  popScope(scope: Scope) {
    this.scopes = this.scopes.filter((s) => s !== scope);
  }

  static isModifier(ev: MouseEvent | TouchEvent | KeyboardEvent, modifier: Modifier): boolean {
    if (modifier === "Mod") return Platform.isMacOS ? ev.metaKey : ev.ctrlKey;
    return { Ctrl: ev.ctrlKey, Meta: ev.metaKey, Shift: ev.shiftKey, Alt: ev.altKey }[modifier];
  }
  /** Where a click opens something: false for the current tab, else in a new tab, split or window */
  static isModEvent(ev?: MouseEvent | KeyboardEvent | null): "tab" | "split" | "window" | boolean {
    if (!ev) return false;
    if (Keymap.isModifier(ev, "Mod")) return ev.altKey ? (ev.shiftKey ? "window" : "split") : "tab";
    return "button" in ev && ev.button === 1 ? "tab" : false;
  }

  private get top(): Scope {
    return this.scopes[this.scopes.length - 1] ?? this.baseScope ?? this.rootScope;
  }

  /** Listens from the first use on, not on import: the package is also loaded where there is no window */
  private listen() {
    if (this.listening || typeof window === "undefined") return;
    this.listening = true;
    window.addEventListener("keydown", (ev) => this.onKey(ev), true);
    window.addEventListener("keydown", (ev) => this.keepTabInside(ev));
    window.addEventListener("focusin", (ev) => this.keepFocusInside(ev));
  }

  private onKey(ev: KeyboardEvent) {
    if (MODIFIER_KEYS.has(ev.key)) return;
    if (this.top.handleKey(ev) !== false) return;
    ev.preventDefault();
    ev.stopPropagation();
  }

  /** In a page Tab would go on to the browser's own controls after the last element of a dialog */
  private keepTabInside(ev: KeyboardEvent) {
    const container = this.top.tabFocusContainerEl;
    if (!container || ev.key !== "Tab" || ev.defaultPrevented || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    const all = focusableIn(container);
    if (!all.length) return;
    const active = container.ownerDocument.activeElement;
    const [from, to] = ev.shiftKey ? [all[0], all[all.length - 1]] : [all[all.length - 1], all[0]];
    if (active !== from && container.contains(active) && active !== container) return;
    ev.preventDefault();
    to.focus();
  }

  private keepFocusInside(ev: FocusEvent) {
    const container = this.top.tabFocusContainerEl;
    const target = ev.target as HTMLElement;
    if (!container?.isConnected || container.contains(target)) return;
    setTimeout(() => {
      if (this.top.tabFocusContainerEl !== container || container.contains(document.activeElement)) return;
      const first = focusableIn(container)[0];
      if (first) first.focus();
      else target.blur();
    }, 0);
  }
}

/** The page's keymap. Menus and dialogs use it directly, as they don't always know the app */
export const keymap = new Keymap();
