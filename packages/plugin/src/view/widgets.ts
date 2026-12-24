// Small building blocks shared by the boards
import { Menu, type MenuItem, Platform, setIcon, type ItemView } from "obsidian";
import { tr } from "#obsidian-plugin/i18n";
import { withShortcut } from "./shortcuts";

/**
 * Shows the view's title (getDisplayText) again on its tab and in its own header, after a change of the language.
 * Neither is in Obsidian's public API, so only if they exist
 */
// @tg: implements:: [[openspec:localization#Language setting]]
export function updateViewTitles(view: ItemView) {
  (view.leaf as { updateHeader?: () => void }).updateHeader?.();
  (view as { titleEl?: HTMLElement }).titleEl?.setText(view.getDisplayText());
}

export interface ResetOrder {
  /** Whether any task of the day has a manual order */
  enabled: boolean;
  onReset: () => void;
}

/**
 * Right-click menu of a section header with a "New task" item running `onAdd`.
 * With `resetOrder` (day cards), the menu also gets a "Reset manual order" item,
 * disabled when no task of the day has an order field. With `onPaste` (day cards, the days of "My month" and
 * quadrants), it gets "Paste".
 */
// @tg: implements:: [[openspec:task-clipboard#Clipboard controls]]
export function openSectionMenu(ev: MouseEvent, onAdd: () => void, resetOrder?: ResetOrder, onPaste?: () => void) {
  ev.preventDefault();
  ev.stopPropagation();
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(tr("common.newTask")).setIcon("plus").onClick(onAdd));
  if (resetOrder) {
    menu.addItem((m) => {
      m.setTitle(tr("view.resetManualOrder")).setIcon("rotate-ccw").setDisabled(!resetOrder.enabled).onClick(() => {
        if (resetOrder.enabled) resetOrder.onReset();
      });
      // MenuItem has no tooltip API; its element is the undocumented `dom` property
      const dom = (m as unknown as { dom?: HTMLElement }).dom;
      if (dom && !resetOrder.enabled) {
        dom.addClass("qx-menu-item-hint");
        dom.setAttribute("aria-label", tr("view.noManuallyOrderedTasks"));
        dom.setAttribute("data-tooltip-position", "right");
      }
    });
  }
  if (onPaste) menu.addItem((m) => m.setTitle(menuShortcut(tr("view.paste"), "Mod+V")).setIcon("clipboard-paste").onClick(onPaste));
  menu.showAtMouseEvent(ev);
}

/** A menu entry's text with its keys in the desktop app, e.g. "Copy (Ctrl+C)"; on phones and tablets the text alone */
// @tg: implements:: [[openspec:task-clipboard#Clipboard controls]]
export function menuShortcut(label: string, keys: string): string {
  return Platform.isMobile ? label : withShortcut(label, keys);
}

/** A key handler for an element with the role of a button: Enter and Space do what a click does */
export function onButtonKey(press: (ev: KeyboardEvent) => void) {
  return (ev: KeyboardEvent) => {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    ev.preventDefault();
    press(ev);
  };
}

/** Adds an entry, described by `entry`, with a submenu, which `fill` fills. Submenus are not in Obsidian's public API, so only where they exist */
export function addSubmenu(menu: Menu, entry: (m: MenuItem) => unknown, fill: (sub: Menu) => void) {
  menu.addItem((m) => {
    entry(m);
    const sub = (m as MenuItem & { setSubmenu?: () => Menu }).setSubmenu?.();
    if (sub) fill(sub);
  });
}

/** Shows a menu at the pointer of the event that asked for it, or at the position of a long press */
export function showMenu(menu: Menu, at: MouseEvent | { x: number; y: number }) {
  if ("pageX" in at) menu.showAtMouseEvent(at);
  else menu.showAtPosition(at);
}
