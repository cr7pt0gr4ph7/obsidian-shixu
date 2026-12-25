// The icon of the toolbar button, which the user chooses in the settings
import type { Storage } from "@quiet-tasks/webextension-client/storage";

const ICON_KEY = "toolbarIcon";

/** The square is the icon in the manifest */
export const ICONS = {
  square: { label: "iconSquare", path: { 16: "/icons/16.png", 32: "/icons/32.png" } },
  circle: { label: "iconCircle", path: { 16: "/icons/circle-16.png", 32: "/icons/circle-32.png" } },
  calendar: { label: "iconCalendar", path: { 16: "/icons/calendar-16.png", 32: "/icons/calendar-32.png" } },
} as const;
export type IconName = keyof typeof ICONS;

export const iconNames = Object.keys(ICONS) as IconName[];

export async function chosenIcon(storage: Storage): Promise<IconName> {
  const name = await storage.get<IconName>(ICON_KEY);
  return name && name in ICONS ? name : "square";
}

/** Chrome forgets the icon when it is closed */
// @tg: implements:: [[openspec:chrome-extension#Choice of the toolbar icon]]
export async function showIcon(storage: Storage): Promise<void> {
  await chrome.action.setIcon({ path: ICONS[await chosenIcon(storage)].path });
}

export async function chooseIcon(storage: Storage, name: IconName): Promise<void> {
  await storage.set(ICON_KEY, name);
  await showIcon(storage);
}
