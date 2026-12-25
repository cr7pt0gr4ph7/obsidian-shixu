// The add-on's background page: adds the open mail to Quiet Tasks from the message button, the context menu and the
// shortcut. Thunderbird ends this page when it is idle and starts it for the next event, so it keeps no state, and
// every listener is added while the script loads.
import { startUrl } from "./client";
import { taskFromMail } from "./mail";
import { FLUSH_ALARM, flushQueue, handleRequest, sendTask, type QueueRequest } from "./queue";
import { showIcon } from "./toolbarIcon";

const MENU_ID = "add-task";
const SETTINGS_MENU_ID = "settings";

/** The text selected in the mail a tab shows, as the user sees it */
async function selectedText(tabId: number): Promise<string> {
  const [frame] = await browser.scripting.executeScript({ target: { tabId }, func: () => window.getSelection()?.toString() ?? "" });
  return typeof frame?.result === "string" ? frame.result : "";
}

/** The tab must stay for about 100 ms until the system has the link (measured on Linux); this leaves time for slower computers */
const HAND_OVER_MS = 2000;

/** Bring Obsidian to the front. An empty tab hands the link to the system: only a page could do it otherwise, after a click */
async function showObsidian(openUrl: string): Promise<void> {
  const { id } = await browser.tabs.create({ url: startUrl(openUrl), active: false });
  await new Promise((done) => setTimeout(done, HAND_OVER_MS));
  if (id !== undefined) await browser.tabs.remove(id);
}

// @tg: implements:: [[openspec:thunderbird-extension#Adding a task from a mail]]
async function addTask(tab: browser.tabs.Tab | undefined): Promise<void> {
  if (tab?.id === undefined) return;
  // Empty in tabs that show no mail; several when several mails are selected in the list
  const displayed: unknown = await browser.messageDisplay.getDisplayedMessages(tab.id);
  const { messages } = displayed as browser.messages.MessageList; // the type describes Manifest V2, which gives an array
  if (messages.length !== 1) return;
  const [{ subject, headerMessageId, external }] = messages;
  const task = taskFromMail({ subject, headerMessageId, external }, await selectedText(tab.id), browser.i18n.getMessage("mailWithoutSubject"));
  const answer = await sendTask(task);
  if (!answer) {
    // The popup says why the task was not sent and what to do. A window without the button only shows the number
    await browser.action.openPopup({ windowId: tab.windowId }).catch(() => {});
  } else if (!answer.focused) await showObsidian(answer.openUrl);
}

const run = (work: Promise<unknown>) => void work.catch((e) => console.error("Quiet Tasks:", e));

browser.runtime.onInstalled.addListener(() => {
  browser.menus.create({ id: MENU_ID, title: browser.i18n.getMessage("addToQuietTasks"), contexts: ["page", "selection", "link", "image"] });
  browser.menus.create({ id: SETTINGS_MENU_ID, title: browser.i18n.getMessage("settingsOfQuietTasks"), contexts: ["action", "message_display_action"] });
  run(flushQueue());
});
browser.runtime.onStartup.addListener(() => run(flushQueue()));
browser.runtime.onMessage.addListener((request: QueueRequest) => handleRequest(request));
browser.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === FLUSH_ALARM) run(flushQueue());
});
browser.menus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_ID) run(addTask(tab));
  else if (info.menuItemId === SETTINGS_MENU_ID) run(browser.runtime.openOptionsPage());
});
browser.messageDisplayAction.onClicked.addListener((tab) => run(addTask(tab)));
browser.commands.onCommand.addListener((command, tab) => {
  if (command === "add-task") run(addTask(tab));
});
run(showIcon());
