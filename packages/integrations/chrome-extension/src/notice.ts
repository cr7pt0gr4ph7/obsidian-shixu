// The notification about a new task that has to wait for Obsidian
import { tr } from "./i18n";

const UNPAIRED = "unpaired";
/** Followed by the id of the window the task was made in */
const UNREACHABLE = "unreachable-";

// @tg: implements:: [[openspec:chrome-extension#Notification about a waiting task]]
export async function tellWaiting(title: string, why: "unpaired" | "unreachable", windowId: number): Promise<void> {
  const unpaired = why === "unpaired";
  await clearNotice();
  await chrome.notifications.create(unpaired ? UNPAIRED : UNREACHABLE + windowId, {
    type: "basic",
    iconUrl: chrome.runtime.getURL("icons/128.png"),
    title: tr(unpaired ? "noticeUnpaired" : "noticeUnreachable"),
    message: tr(unpaired ? "noticeUnpairedText" : "noticeUnreachableText", { title }),
  });
}

/** An extension only sees its own notifications, and this is the only kind */
export async function clearNotice(): Promise<void> {
  const shown = await chrome.notifications.getAll();
  await Promise.all(Object.keys(shown).map((id) => chrome.notifications.clear(id)));
}

export function noticeClicked(id: string): void {
  if (id === UNPAIRED) void chrome.runtime.openOptionsPage();
  else {
    // At once, because Chrome opens the panel only while it handles the click. The window may be gone
    const opened = chrome.sidePanel.open({ windowId: Number(id.slice(UNREACHABLE.length)) });
    void opened.catch(() => chrome.tabs.create({ url: chrome.runtime.getURL("panel.html") }));
  }
  void chrome.notifications.clear(id);
}
