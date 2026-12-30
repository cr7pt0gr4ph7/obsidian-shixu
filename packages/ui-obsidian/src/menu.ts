import { type Menu, type MenuItem, Platform } from "obsidian";
import { withShortcut } from "./shortcuts";

/** A menu entry's text with its keys in the desktop app, e.g. "Copy (Ctrl+C)"; on phones and tablets the text alone */
// @tg: implements:: [[openspec:task-clipboard#Clipboard controls]]
export function menuShortcut(label: string, keys: string): string {
  return Platform.isMobile ? label : withShortcut(label, keys);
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

/** Makes a menu item a label with muted and small styling */
export function makeLabel(item: MenuItem, title: string) {
  item.setTitle(title).setIsLabel(true);
  (item as unknown as { dom?: HTMLElement }).dom?.addClass("qx-menu-heading");
  // (item as unknown as { titleEl?: HTMLElement }).titleEl?.addClass("u-muted", "u-small");
}
