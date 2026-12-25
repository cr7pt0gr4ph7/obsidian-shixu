// The icon of the add-on's buttons, which the user chooses in the settings
import { addonStorage } from "./client";
import type { MessageKey } from "./dom";

export const ICON_KEY = "toolbarIcon";

/** The circle is the icon in the manifest */
export const ICONS = {
  square: { label: "iconSquare", path: "/icons/toolbar-square.svg" },
  circle: { label: "iconCircle", path: "/icons/toolbar.svg" },
  calendar: { label: "iconCalendar", path: "/icons/toolbar-calendar.svg" },
} as const satisfies Record<string, { label: MessageKey; path: string }>;
export type IconName = keyof typeof ICONS;

export const iconNames = Object.keys(ICONS) as IconName[];

export async function chosenIcon(): Promise<IconName> {
  const name = await addonStorage().get<IconName>(ICON_KEY);
  return name && name in ICONS ? name : "circle";
}

/** Thunderbird forgets the icon when it is closed. While no mail is shown, this may never resolve, though the icon is set */
// @tg: implements:: [[openspec:thunderbird-extension#Choice of the toolbar icon]]
export async function showIcon(): Promise<void> {
  const { path } = ICONS[await chosenIcon()];
  await Promise.all([browser.action.setIcon({ path }), browser.messageDisplayAction.setIcon({ path })]);
}

export async function chooseIcon(name: IconName): Promise<void> {
  await addonStorage().set(ICON_KEY, name);
  await showIcon();
}
