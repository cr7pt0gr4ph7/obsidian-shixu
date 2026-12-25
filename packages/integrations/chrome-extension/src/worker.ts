import { wakeWhileWaiting } from "@quiet-tasks/webextension-client/alarm";
import type { Storage } from "@quiet-tasks/webextension-client/storage";
import type { FlushResult, NewTask, Outbox } from "./backend/backend";
import { captureTab } from "./capture/captureTab";
import { tr } from "./i18n";
import { clearNotice, noticeClicked, tellWaiting } from "./notice";
import { WAITING_CHANGED, type Answers, type CaptureAnswer, type Request } from "./messages";
import { showIcon } from "./toolbarIcon";

const ALARM = "send-waiting";
const RED = "#ef4444";
const BLUE = "#0071e3";

/** Registers all listeners at once: Chrome only wakes the worker for those that exist after its first run */
export function createWorker(outbox: Outbox, storage: Storage) {
  /** Show how many tasks wait, and try again every minute while some do */
  const showWaiting = async () => {
    const all = await outbox.waiting();
    const count = all.length;
    await chrome.action.setBadgeBackgroundColor({ color: BLUE });
    await chrome.action.setBadgeText({ text: count ? String(count) : "" });
    await chrome.action.setTitle({ title: count ? tr("badgeWaiting", { count }) : tr("extName") });
    const sendable = all.some((t) => !t.refused);
    await wakeWhileWaiting(chrome.alarms, ALARM, sendable);
    if (!sendable) await clearNotice();
    // Fails if no panel is open
    await chrome.runtime.sendMessage(WAITING_CHANGED).catch(() => undefined);
  };

  const flush = async (): Promise<FlushResult> => {
    try {
      return await outbox.flush();
    } finally {
      await showWaiting();
    }
  };

  const showFailure = async (title: string) => {
    await chrome.action.setBadgeBackgroundColor({ color: RED });
    await chrome.action.setBadgeText({ text: "!" });
    await chrome.action.setTitle({ title });
  };

  // @tg: implements:: [[openspec:chrome-extension#Tasks wait for Obsidian]]
  const create = async (task: NewTask, tab: chrome.tabs.Tab): Promise<CaptureAnswer> => {
    // Chrome tells nothing about its own pages
    if (!task.text) {
      await showFailure(tr("badgeNothing"));
      return "no-access";
    }
    try {
      await outbox.add(task);
    } catch {
      await showFailure(tr("badgeFailed"));
      return "failed";
    }
    const { waiting, openUrl, stopped } = await flush();
    // The task is saved, so its answer does not depend on the notification
    if (stopped === "unpaired" || stopped === "unreachable") await tellWaiting(task.text, stopped, tab.windowId).catch(() => undefined);
    // Going to an address of another app leaves the tab on its page and opens no new one
    if (openUrl?.startsWith("obsidian:") && tab.id !== undefined) await chrome.tabs.update(tab.id, { url: openUrl });
    return waiting ? "waiting" : "sent";
  };

  const capture = async (tab: chrome.tabs.Tab, menu?: chrome.contextMenus.OnClickData) => create(await captureTab(tab, menu), tab);

  const answer = async (request: Request): Promise<Answers[Request["type"]]> => {
    switch (request.type) {
      case "capture": {
        const [tab] = await chrome.tabs.query({ active: true, windowId: request.windowId });
        // Chrome tells the address only with access to the page
        return tab?.url ? capture(tab) : "no-access";
      }
      case "waiting":
        return outbox.waiting();
      case "flush":
        await flush();
        return null;
      case "discard":
        await outbox.remove(request.key);
        await showWaiting();
        return null;
    }
  };

  // @tg: implements:: [[openspec:chrome-extension#Ways to capture]]
  chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.removeAll(() => {
      chrome.contextMenus.create({ id: "selection", title: tr("menuSelection"), contexts: ["selection"] });
      chrome.contextMenus.create({ id: "page", title: tr("menuPage"), contexts: ["page", "action"] });
    });
  });
  chrome.contextMenus.onClicked.addListener((menu, tab) => {
    if (tab) void capture(tab, menu);
  });
  chrome.commands.onCommand.addListener((command, tab) => {
    if (command === "capture" && tab) void capture(tab);
  });
  // Opened here and not by Chrome itself (`openPanelOnActionClick`), which would not give access to the page
  chrome.action.onClicked.addListener((tab) => void chrome.sidePanel.open({ windowId: tab.windowId }));

  chrome.notifications.onClicked.addListener(noticeClicked);

  // Scripts in web pages, which the storage is open to by default, must not see the tasks or the token.
  // Needs Chrome 140, the minimum in the manifest
  void chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
  // Chrome may drop alarms when it is restarted or updated
  void showWaiting();
  void showIcon(storage);

  chrome.runtime.onStartup.addListener(() => void flush());
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM) void flush();
  });
  chrome.runtime.onMessage.addListener((request: Request, sender, respond) => {
    if (sender.id !== chrome.runtime.id) return false;
    void answer(request).then(respond, () => respond(request.type === "capture" ? "failed" : null));
    return true;
  });
}
