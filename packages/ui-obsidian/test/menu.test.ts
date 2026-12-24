import { type Menu, Platform } from "obsidian";
import { describe, expect, it, vi } from "vitest";
import { addSubmenu, menuShortcut, showMenu } from "#ui-obsidian/menu";

describe("menus", () => {
  it("name the keys of an entry in the desktop app only", () => {
    expect(menuShortcut("Copy", "Mod+C")).toBe("Copy (Ctrl+C)");
    (Platform as { isMobile: boolean }).isMobile = true;
    expect(menuShortcut("Copy", "Mod+C")).toBe("Copy");
  });

  it("open at the pointer or at the position of a long press", () => {
    const menu = { showAtMouseEvent: vi.fn(), showAtPosition: vi.fn() };
    const click = new MouseEvent("contextmenu");
    showMenu(menu as unknown as Menu, click);
    expect(menu.showAtMouseEvent).toHaveBeenCalledWith(click);
    showMenu(menu as unknown as Menu, { x: 3, y: 4 });
    expect(menu.showAtPosition).toHaveBeenCalledWith({ x: 3, y: 4 });
  });

  it("have a submenu only where Obsidian has them", () => {
    const sub = {};
    const fill = vi.fn();
    const menuOf = (item: object) => ({ addItem: (cb: (m: object) => void) => cb(item) }) as unknown as Menu;
    addSubmenu(menuOf({}), () => {}, fill);
    expect(fill).not.toHaveBeenCalled();
    addSubmenu(menuOf({ setSubmenu: () => sub }), () => {}, fill);
    expect(fill).toHaveBeenCalledWith(sub);
  });
});
