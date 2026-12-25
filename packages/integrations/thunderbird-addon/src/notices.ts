// Notifications of the system, which open the part of the add-on that helps
import { t } from "./dom";

/** Shown again under the same name, a notification replaces the earlier one */
const CONNECT = "connect";
const WAITING = "waiting";

const show = (id: string, title: string, message: string) => browser.notifications.create(id, { type: "basic", iconUrl: "icons/icon.svg", title, message });

// @tg: implements:: [[openspec:thunderbird-extension#Reminder to connect]]
export const remindToConnect = () => show(CONNECT, t("extensionName"), t("connectNotice"));

// @tg: implements:: [[openspec:thunderbird-extension#Obsidian is not running]] {confidence: partial, note: "the notification"}
export const tellWaiting = (title: string) => show(WAITING, t("waitingNoticeTitle"), t("waitingNotice", title));

/** Take back notifications that are no longer true */
export async function clearNotices(done: { connected: boolean; sent: boolean }): Promise<void> {
  if (done.connected) await browser.notifications.clear(CONNECT);
  if (done.sent) await browser.notifications.clear(WAITING);
}

export async function noticeClicked(id: string, showPopup: () => Promise<unknown>): Promise<void> {
  await browser.notifications.clear(id);
  if (id === CONNECT) await browser.runtime.openOptionsPage();
  if (id === WAITING) await showPopup();
}
