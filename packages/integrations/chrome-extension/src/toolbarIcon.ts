// The icon of the toolbar button, which the user chooses in the button's context menu
import type { Storage } from "@quiet-tasks/webextension-client/storage";
import { tr } from "./i18n";

export const ICON_KEY = "toolbarIcon";
const MENU = "icon";

/** The square is the icon in the manifest */
const ICONS = {
  square: { label: "iconSquare", path: { 16: "/icons/16.png", 32: "/icons/32.png" } },
  circle: { label: "iconCircle", path: { 16: "/icons/circle-16.png", 32: "/icons/circle-32.png" } },
  calendar: { label: "iconCalendar", path: { 16: "/icons/calendar-16.png", 32: "/icons/calendar-32.png" } },
} as const;
type IconName = keyof typeof ICONS;

const names = Object.keys(ICONS) as IconName[];
const menuId = (name: IconName) => `${MENU}-${name}`;

// @tg: implements:: [[openspec:chrome-extension#Choice of the toolbar icon]]
export function createToolbarIcon(storage: Storage) {
  const chosen = async (): Promise<IconName> => {
    const name = await storage.get<IconName>(ICON_KEY);
    return name && name in ICONS ? name : "square";
  };

  return {
    /** Chrome forgets the icon when it is closed */
    async show(): Promise<void> {
      await chrome.action.setIcon({ path: ICONS[await chosen()].path });
    },

    async addMenu(): Promise<void> {
      const current = await chosen();
      chrome.contextMenus.create({ id: MENU, title: tr("icon"), contexts: ["action"] });
      for (const name of names) {
        chrome.contextMenus.create({ id: menuId(name), parentId: MENU, type: "radio", checked: name === current, title: tr(ICONS[name].label), contexts: ["action"] });
      }
    },

    /** Returns whether the menu item was one of the icons */
    choose(menuItemId: string | number): boolean {
      const name = names.find((n) => menuId(n) === menuItemId);
      if (name) void storage.set(ICON_KEY, name).then(() => this.show());
      return name !== undefined;
    },
  };
}
