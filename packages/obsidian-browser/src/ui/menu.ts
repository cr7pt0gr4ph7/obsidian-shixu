// Context menus, which open at the pointer or at a position, with submenus
import { Component } from "../events";
import { setIcon } from "../icons";
import { keymap, Scope } from "../keymap";
import { Platform } from "../platform";
import { texts } from "../texts";
import { element, setContent } from "./element";

const SUBMENU_DELAY = 250;

export class MenuItem {
  dom: HTMLElement;
  titleEl: HTMLElement;
  iconEl: HTMLElement;
  disabled = false;
  checked: boolean | null = null;
  section = "";
  submenu: Menu | null = null;
  callback: ((ev: MouseEvent | KeyboardEvent) => unknown) | null = null;

  constructor(public menu: Menu) {
    this.dom = element("menu-item tappable");
    this.dom.setAttribute("role", "menuitem");
    this.iconEl = element("menu-item-icon", this.dom);
    this.titleEl = element("menu-item-title", this.dom);
    this.dom.addEventListener("click", (ev) => this.handleEvent(ev));
  }

  setTitle(title: string | DocumentFragment): this {
    setContent(this.titleEl, title);
    return this;
  }
  setIcon(icon: string | null): this {
    if (icon) setIcon(this.iconEl, icon);
    else this.iconEl.replaceChildren();
    return this;
  }
  setChecked(checked: boolean | null): this {
    this.checked = checked;
    this.dom.classList.toggle("mod-checked", !!checked);
    this.dom.querySelector(":scope > .menu-item-icon.mod-checked")?.remove();
    if (checked) setIcon(element("menu-item-icon mod-checked", this.dom), "lucide-check");
    return this;
  }
  setDisabled(disabled: boolean): this {
    this.disabled = disabled;
    this.dom.classList.toggle("is-disabled", disabled);
    this.dom.setAttribute("aria-disabled", String(disabled));
    return this;
  }
  setWarning(warning: boolean): this {
    this.dom.classList.toggle("is-warning", warning);
    return this;
  }
  /** A label is a heading in the menu, not something to choose */
  setIsLabel(isLabel: boolean): this {
    this.dom.classList.toggle("tappable", !isLabel);
    this.dom.classList.toggle("is-label", isLabel);
    return this;
  }
  setSection(section: string): this {
    this.section = section;
    this.dom.setAttribute("data-section", section);
    return this;
  }
  setSubmenu(): Menu {
    if (!this.submenu) {
      this.submenu = this.menu.createSubmenu();
      this.dom.classList.add("has-submenu");
      this.dom.setAttribute("aria-haspopup", "menu");
      setIcon(element("menu-item-icon mod-submenu", this.dom), "lucide-chevron-right");
    }
    return this.submenu;
  }
  onClick(callback: (ev: MouseEvent | KeyboardEvent) => unknown): this {
    this.callback = callback;
    return this;
  }

  /** Whether the keyboard stops at the item */
  get selectable(): boolean {
    return !this.disabled && !this.dom.classList.contains("is-label");
  }

  /** Chooses the item: opens its submenu, or runs it and closes the menus. Returns what the callback returned */
  handleEvent(ev: MouseEvent | KeyboardEvent): unknown {
    if (!this.selectable) {
      ev.preventDefault();
      return;
    }
    if (this.submenu) {
      ev.preventDefault();
      this.menu.openSubmenu(this);
      return;
    }
    const result = this.callback?.(ev);
    this.menu.root.hide();
    return result;
  }
}

export class MenuSeparator {
  readonly isSeparator = true;
  dom = element("menu-separator");
}

type Entry = MenuItem | MenuSeparator;
export interface MenuPosition {
  x: number;
  y: number;
  /** The width of the element the menu belongs to: the menu opens beside it */
  width?: number;
  overlap?: boolean;
  left?: boolean;
}

/** The menu that is open; there is at most one, with its submenus */
let openMenu: Menu | null = null;

export function closeOpenMenu() {
  openMenu?.hide();
}

export class Menu extends Component {
  dom: HTMLElement;
  scrollEl: HTMLElement;
  scope = new Scope(keymap.getRootScope());
  items: Entry[] = [];
  parentMenu: Menu | null = null;
  private currentSubmenu: { menu: Menu; item: MenuItem } | null = null;
  private selected = -1;
  private parentEl: HTMLElement | null = null;
  /** On phones: what darkens the page behind the menu */
  private backdropEl: HTMLElement | null = null;
  private hideCallback: (() => unknown) | null = null;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private submenuTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super();
    this.dom = element("menu");
    this.dom.setAttribute("role", "menu");
    this.scrollEl = element("menu-scroll", this.dom);
    // The focus stays where it is, e.g. in a text field
    this.dom.addEventListener("mousedown", (ev) => {
      if (ev.button === 0) ev.preventDefault();
    });
    this.dom.addEventListener("pointerover", (ev) => this.onPointerOver(ev));
    const key = (name: string, run: (ev: KeyboardEvent) => unknown) =>
      this.scope.register([], name, (ev) => {
        run(ev);
        return false;
      });
    key("ArrowDown", () => this.move(1));
    key("ArrowUp", () => this.move(-1));
    key("ArrowRight", () => {
      const item = this.items[this.selected];
      if (item instanceof MenuItem && item.submenu) this.openSubmenu(item, true);
    });
    key("ArrowLeft", () => {
      if (this.parentMenu) this.hide();
    });
    key("Enter", (ev) => {
      const item = this.items[this.selected];
      if (!(item instanceof MenuItem)) return;
      if (item.submenu) this.openSubmenu(item, true);
      else item.handleEvent(ev);
    });
    // Like Obsidian's: closes the menu, and the key goes on
    this.scope.register([], "Escape", () => void this.hide());
  }

  /** The menu that the chain of submenus started from */
  get root(): Menu {
    return this.parentMenu?.root ?? this;
  }
  /** Overridden where menus are more than this class */
  createSubmenu(): Menu {
    const sub = new (this.constructor as new () => Menu)();
    sub.parentMenu = this;
    return sub;
  }

  // ---------- Content ----------

  protected createItem(): MenuItem {
    return new MenuItem(this);
  }
  addItem(cb: (item: MenuItem) => unknown): this {
    const item = this.createItem();
    this.items.push(item);
    cb(item);
    return this;
  }
  addSeparator(): this {
    this.items.push(new MenuSeparator());
    return this;
  }
  setNoIcon(): this {
    this.dom.classList.add("mod-no-icon");
    return this;
  }
  /** A page has no menus of the system */
  setUseNativeMenu(_use: boolean): this {
    return this;
  }
  setParentElement(el: HTMLElement): this {
    this.parentEl?.classList.remove("has-active-menu");
    this.parentEl = el;
    return this;
  }
  onHide(callback: () => unknown) {
    this.hideCallback = callback;
  }

  /** Puts the items of each section together, in the order the sections first appear, with a line between sections */
  private arrange() {
    const bySection = new Map<string, Entry[]>();
    for (const item of this.items) {
      const section = item instanceof MenuItem ? item.section : "";
      bySection.set(section, [...(bySection.get(section) ?? []), item]);
    }
    if (bySection.size > 1) this.items = [...bySection.values()].flatMap((items, i) => (i ? [new MenuSeparator(), ...items] : items));
    while (this.items[this.items.length - 1] instanceof MenuSeparator) this.items.pop();
    this.scrollEl.replaceChildren();
    let group: HTMLElement | null = null;
    for (const item of this.items) {
      if (item instanceof MenuItem) (group ??= element("menu-group", this.scrollEl)).append(item.dom);
      else {
        group = null;
        this.scrollEl.append(item.dom);
      }
    }
  }

  // ---------- Showing ----------

  showAtMouseEvent(ev: MouseEvent): this {
    return this.showAtPosition({ x: ev.clientX, y: ev.clientY });
  }

  showAtPosition(position: MenuPosition, doc: Document = document): this {
    if (!this.items.length) return this;
    if (this.isShowing) this.hide();
    if (!this.parentMenu) {
      closeOpenMenu();
      openMenu = this;
      this.parentEl?.classList.add("has-active-menu");
    }
    this.arrange();
    doc.body.append(this.dom);
    if (Platform.isPhone) this.showAsSheet();
    else this.place(position, doc);
    // Not yet for the click or key press that opened the menu
    this.later(() => void this.load(), 0);
    return this;
  }

  private get isShowing(): boolean {
    return this.dom.isConnected;
  }

  /**
   * On phones a menu comes up from the lower edge, whole and in reach of the thumb. A submenu takes the place of its
   * menu, with its item on top as the way back
   */
  private showAsSheet() {
    this.dom.classList.add("mod-sheet");
    if (this.parentMenu) {
      const item = this.parentMenu.items.find((i) => i instanceof MenuItem && i.submenu === this) as MenuItem | undefined;
      const backEl = element("menu-item tappable mod-back");
      backEl.setAttribute("role", "menuitem");
      setIcon(element("menu-item-icon", backEl), "lucide-chevron-left");
      element("menu-item-title", backEl).textContent = item?.titleEl.textContent || texts.back;
      backEl.addEventListener("click", () => this.hide());
      this.scrollEl.prepend(backEl);
    } else {
      this.backdropEl = element("menu-backdrop");
      // Safari on iOS sends no mouse events for a tap on an element without a listener of its own
      this.backdropEl.addEventListener("click", () => this.hide());
      this.dom.before(this.backdropEl);
    }
  }

  /** Right of the position, or left of it where there is no room; moved up from the lower edge */
  private place(at: MenuPosition, doc: Document) {
    const { offsetWidth: width, offsetHeight: height } = this.dom;
    const { clientWidth, clientHeight } = doc.documentElement;
    let right = at.x + 2;
    let left = at.x - 2;
    if (at.width) [right, left] = at.overlap ? [at.x, at.x + at.width] : [at.x + at.width, at.x];
    const fitsRight = right + width <= clientWidth;
    const toLeft = !fitsRight || (at.left && left - width >= 0);
    this.dom.style.left = `${toLeft ? Math.max(0, left - width) : right}px`;
    this.dom.style.top = `${Math.max(0, Math.min(at.y + 2, clientHeight - height))}px`;
  }

  onload() {
    const win = this.dom.ownerDocument.defaultView ?? window;
    const outside = (ev: Event) => {
      if (!this.root.contains(ev.target as Node)) this.root.hide();
    };
    if (!this.parentMenu) {
      // Not capturing, as in Obsidian: a button that opened the menu while it was held down keeps the click that follows
      // to itself, and the menu stays
      this.registerDomEvent(win, "mousedown", (ev: Event) => {
        if (!this.parentEl?.contains(ev.target as Node)) outside(ev);
      });
      this.registerDomEvent(win, "click", outside);
      this.registerDomEvent(win, "contextmenu", outside);
      this.registerDomEvent(win, "resize", () => this.hide());
      this.registerDomEvent(win, "blur", (ev: Event) => {
        if (ev.target === win) this.hide();
      });
    }
    keymap.pushScope(this.scope);
  }
  onunload() {
    keymap.popScope(this.scope);
  }

  /** Whether a node is in this menu or one of its open submenus */
  private contains(node: Node): boolean {
    return this.dom.contains(node) || !!this.currentSubmenu?.menu.contains(node);
  }

  hide(): this {
    if (!this.isShowing) return this;
    this.clearTimers();
    this.closeSubmenu();
    this.unload();
    this.select(-1);
    this.dom.remove();
    this.backdropEl?.remove();
    this.backdropEl = null;
    if (openMenu === this) openMenu = null;
    if (this.parentMenu?.currentSubmenu?.menu === this) this.parentMenu.currentSubmenu = null;
    this.parentEl?.classList.remove("has-active-menu");
    const callback = this.hideCallback;
    this.hideCallback = null;
    callback?.();
    return this;
  }
  close() {
    this.hide();
  }

  private later(run: () => void, ms: number) {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      run();
    }, ms);
    this.timers.add(timer);
    return timer;
  }
  private clearTimers() {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
  }

  // ---------- Selection and submenus ----------

  private select(index: number) {
    this.items[this.selected]?.dom.classList.remove("selected");
    this.selected = index;
    const item = this.items[index];
    item?.dom.classList.add("selected");
    return item;
  }

  private move(step: 1 | -1) {
    const n = this.items.length;
    let i = this.selected < 0 && step < 0 ? n : this.selected;
    for (let tried = 0; tried < n; tried++) {
      i = (i + step + n) % n;
      const item = this.items[i];
      if (!(item instanceof MenuItem) || !item.selectable) continue;
      this.select(i);
      item.dom.scrollIntoView?.({ block: "nearest" });
      return;
    }
  }

  private onPointerOver(ev: Event) {
    const i = this.items.findIndex((item) => item.dom.contains(ev.target as Node));
    const item = this.items[i];
    if (!(item instanceof MenuItem)) return;
    this.select(i);
    if (this.submenuTimer !== null) clearTimeout(this.submenuTimer);
    // The pointer may pass over other items on its way into the open submenu
    if (item !== this.currentSubmenu?.item) this.submenuTimer = this.later(() => (item.submenu ? this.openSubmenu(item) : this.closeSubmenu()), SUBMENU_DELAY);
  }

  /** `withKeyboard` selects the first item of the submenu */
  openSubmenu(item: MenuItem, withKeyboard = false) {
    if (this.submenuTimer !== null) clearTimeout(this.submenuTimer);
    const menu = item.submenu;
    if (!menu || !item.selectable) return;
    this.select(this.items.indexOf(item));
    if (this.currentSubmenu?.menu !== menu) {
      this.closeSubmenu();
      const { left, top, width } = item.dom.getBoundingClientRect();
      menu.showAtPosition({ x: left, y: top - 2, width }, this.dom.ownerDocument);
      if (!menu.isShowing) return;
      this.currentSubmenu = { menu, item };
    }
    if (withKeyboard && menu.selected < 0) menu.move(1);
  }
  private closeSubmenu() {
    this.currentSubmenu?.menu.hide();
    this.currentSubmenu = null;
  }
}
