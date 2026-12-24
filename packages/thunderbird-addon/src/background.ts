// The add-on's background page: adds the open mail to Quiet Tasks from the message button, the context menu and the
// shortcut. Thunderbird ends this page when it is idle and starts it for the next event, so it keeps no state, and
// every listener is added while the script loads.
import { createClient } from "./client";
import { taskFromMail } from "./mail";
import { FLUSH_ALARM, flushQueue, showQueued } from "./queue";

const MENU_ID = "add-task";
const client = createClient();

/** The text selected in the mail a tab shows, as the user sees it */
async function selectedText(tabId: number): Promise<string> {
  const [frame] = await browser.scripting.executeScript({ target: { tabId }, func: () => window.getSelection()?.toString() ?? "" });
  return typeof frame?.result === "string" ? frame.result : "";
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
  if ((await client.create(task)) === "sent") return;

  await showQueued((await client.status()).queued);
  // The popup says that the task waits and can start Obsidian. A window without the button only shows the number
  await browser.action.openPopup({ windowId: tab.windowId }).catch(() => {});
}

const run = (work: Promise<void>) => void work.catch((e) => console.error("Quiet Tasks:", e));

browser.runtime.onInstalled.addListener(() => {
  browser.menus.create({ id: MENU_ID, title: browser.i18n.getMessage("addToQuietTasks"), contexts: ["page", "selection", "link", "image"] });
  run(flushQueue(client));
});
browser.runtime.onStartup.addListener(() => run(flushQueue(client)));
browser.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === FLUSH_ALARM) run(flushQueue(client));
});
browser.menus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_ID) run(addTask(tab));
});
browser.messageDisplayAction.onClicked.addListener((tab) => run(addTask(tab)));
browser.commands.onCommand.addListener((command, tab) => {
  if (command === "add-task") run(addTask(tab));
});
