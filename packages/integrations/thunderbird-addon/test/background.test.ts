import type { MockOptions, MockServer } from "@quiet-tasks/app-client/mock";
import { afterEach, expect, it, vi } from "vitest";
import { CONNECTION_KEY } from "@quiet-tasks/webextension-client/connection";
import { MAX_WAITING, QUEUE_KEY } from "#thunderbird/client";
import { ICON_KEY } from "#thunderbird/toolbarIcon";
import { stubBrowser, type StubOptions } from "./browser-stub";
import { connectTo, startMock } from "./mock-obsidian";

const FLUSH_ALARM = "send-queued-tasks";
const mail = { subject: "Contract", headerMessageId: "html.1@example.com", external: false };
const dialog = { tab: { windowId: 42 } };
const answer = (choice: string, askAgain = true) => ({ type: "unsent", choice, askAgain });
const tab = { id: 7, windowId: 1 };
let mock: MockServer;

/** Load the background page anew, as Thunderbird does for each event after an idle time */
async function load({ connected = true, obsidian = {}, ...options }: StubOptions & { connected?: boolean; obsidian?: MockOptions } = {}) {
  vi.resetModules();
  mock = await startMock(obsidian);
  const browser = stubBrowser({ messages: [mail], selection: "Send the contract", ...options });
  if (connected) browser.data[CONNECTION_KEY] = await connectTo(mock);
  await import("#thunderbird/background");
  return { browser, waiting: () => (browser.data[QUEUE_KEY] ?? []) as { key: string; error?: unknown }[] };
}

const titles = () => mock.captures.map((c) => c.text);

afterEach(async () => {
  vi.unstubAllGlobals();
  await mock.stop();
});

// @tg: verifies:: [[openspec:thunderbird-extension#Adding a task from a mail#Three ways to add]]
it("adds a task from the message button, the context menu and the shortcut", async () => {
  const { browser, waiting } = await load();
  browser.runtime.onInstalled.emit();
  expect(browser.menus.create).toHaveBeenCalledWith(expect.objectContaining({ id: "add-task" }));
  browser.messageDisplayAction.onClicked.emit(tab);
  await vi.waitFor(() => expect(titles()).toHaveLength(1));
  browser.menus.onClicked.emit({ menuItemId: "add-task" }, tab);
  await vi.waitFor(() => expect(titles()).toHaveLength(2));
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(titles()).toEqual(["Send the contract", "Send the contract", "Send the contract"]));
  expect(mock.captures[0]).toMatchObject({ literal: true, note: "", links: [{ label: "Contract", url: "mid:html.1@example.com" }] });
  await vi.waitFor(() => expect(waiting()).toEqual([]));
  expect(browser.action.openPopup).not.toHaveBeenCalled();
  expect(browser.tabs.create).not.toHaveBeenCalled();
});

// @tg: verifies:: [[openspec:thunderbird-extension#Adding a task from a mail#No single mail shown]]
it.each([[[]], [[mail, mail]]])("does nothing unless one mail is shown", async (messages) => {
  const { browser, waiting } = await load({ messages });
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(browser.messageDisplay.getDisplayedMessages).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r));
  expect(browser.scripting.executeScript).not.toHaveBeenCalled();
  expect(waiting()).toEqual([]);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Adding a task from a mail#Obsidian stays behind]]
it("brings Obsidian to the front if it could not do so itself", async () => {
  const { browser } = await load({ obsidian: { focused: false } });
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(browser.tabs.create).toHaveBeenCalledWith({ url: mock.openUrl, active: false }));
  expect(browser.tabs.remove).not.toHaveBeenCalled(); // too early, the link would not reach the system
  await vi.waitFor(() => expect(browser.tabs.remove).toHaveBeenCalledWith(99), 4000);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Obsidian is not running#New task while Obsidian is closed]]
it("keeps a new task, shows the number and a notification that opens the popup", async () => {
  const { browser, waiting } = await load();
  await mock.stop();
  browser.messageDisplayAction.onClicked.emit(tab);
  await vi.waitFor(() => expect(browser.notices.get("waiting")?.message).toContain("“Send the contract” is waiting"));
  expect(browser.action.openPopup).not.toHaveBeenCalled();
  expect(waiting()).toEqual([expect.objectContaining({ kind: "capture", body: { title: "Send the contract", note: "", links: [{ url: "mid:html.1@example.com", title: "Contract" }] } })]);
  expect(browser.action.setBadgeText).toHaveBeenLastCalledWith({ text: "1" });
  expect(browser.messageDisplayAction.setBadgeText).toHaveBeenLastCalledWith({ text: "1" });
  expect(browser.alarms.create).toHaveBeenCalledWith(FLUSH_ALARM, { periodInMinutes: 1 });

  browser.notifications.onClicked.emit("waiting");
  await vi.waitFor(() => expect(browser.action.openPopup).toHaveBeenCalled());
  expect(browser.notices.size).toBe(0);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Obsidian is not running#Obsidian is started later]]
it("sends the waiting tasks once Obsidian can be reached", async () => {
  const { browser, waiting } = await load();
  await mock.stop();
  browser.messageDisplayAction.onClicked.emit(tab);
  await vi.waitFor(() => expect(browser.notices.has("waiting")).toBe(true));

  await mock.start();
  browser.alarms.onAlarm.emit({ name: FLUSH_ALARM });
  await vi.waitFor(() => expect(browser.alarms.clear).toHaveBeenCalledWith(FLUSH_ALARM));
  expect(titles()).toEqual(["Send the contract"]);
  expect(waiting()).toEqual([]);
  expect(browser.action.setBadgeText).toHaveBeenLastCalledWith({ text: null });
  await vi.waitFor(() => expect(browser.notices.size).toBe(0));
});

// @tg: verifies:: [[openspec:thunderbird-extension#Obsidian is not running#Too many waiting tasks]]
it("does not take in more tasks than can wait, and opens the popup", async () => {
  const { browser, waiting } = await load();
  await mock.stop();
  browser.data[QUEUE_KEY] = Array.from({ length: MAX_WAITING }, (_, i) => ({ key: String(i), addedAt: 0, kind: "capture", body: { title: "a" } }));
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(browser.action.openPopup).toHaveBeenCalled());
  expect(waiting()).toHaveLength(MAX_WAITING);
});

// @tg: verifies:: [[openspec:thunderbird-extension#New task while not connected#Connect]]
it("asks before it keeps a new task without a connection, and sends the task once connected", async () => {
  const { browser, waiting } = await load({ connected: false });
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(Object.keys(browser.session)).toHaveLength(1));
  expect(browser.windows.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: "popup", url: "connect.html?title=Send+the+contract" }));
  expect(waiting()).toEqual([]);
  expect(browser.action.setBadgeText).not.toHaveBeenCalled();

  await browser.runtime.sendMessage(answer("connect"), dialog);
  expect(waiting()).toHaveLength(1);
  expect(browser.tabs.create).toHaveBeenCalledExactlyOnceWith({ url: "moz-extension://test/settings.html#connect", windowId: 1 });
  expect(browser.windows.remove).toHaveBeenCalledWith(42);
  await browser.runtime.sendMessage(answer("connect"), dialog);
  expect(waiting()).toHaveLength(1);
  expect(browser.notices.size).toBe(0);

  browser.data[CONNECTION_KEY] = await connectTo(mock);
  await browser.runtime.sendMessage({ type: "flush" });
  expect(titles()).toEqual(["Send the contract"]);
  expect(waiting()).toEqual([]);
});

// @tg: verifies:: [[openspec:thunderbird-extension#New task while not connected#Discard]]
it("keeps nothing of a new task when the window is closed", async () => {
  const { browser, waiting } = await load({ connected: false });
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(Object.keys(browser.session)).toHaveLength(1));
  await browser.windows.remove(42);
  await vi.waitFor(() => expect(browser.session).toEqual({}));
  expect(waiting()).toEqual([]);
});

// @tg: verifies:: [[openspec:thunderbird-extension#New task while not connected#Connect later]]
it("keeps a new task to connect later, and asks again about the next one", async () => {
  const { browser, waiting } = await load({ connected: false });
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(Object.keys(browser.session)).toHaveLength(1));
  await browser.runtime.sendMessage(answer("later"), dialog);
  expect(waiting()).toHaveLength(1);
  expect(browser.tabs.create).not.toHaveBeenCalled();
  expect(browser.windows.remove).toHaveBeenCalledWith(42);
  expect(browser.action.setBadgeText).toHaveBeenLastCalledWith({ text: "1" });
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(browser.windows.create).toHaveBeenCalledTimes(2));
  expect(browser.notices.size).toBe(0);
});

// @tg: verifies:: [[openspec:thunderbird-extension#New task while not connected#Not asked again]]
it.each(["discard", "later"])("keeps later tasks with a notification if it shall not ask again (%s)", async (choice) => {
  const { browser, waiting } = await load({ connected: false });
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(Object.keys(browser.session)).toHaveLength(1));
  await browser.runtime.sendMessage(answer(choice, false), dialog);
  const kept = choice === "later" ? 1 : 0;
  expect(waiting()).toHaveLength(kept);

  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(browser.notices.get("unconnected")?.message).toBe("“Send the contract” is waiting. Click to connect."));
  expect(waiting()).toHaveLength(kept + 1);
  expect(browser.windows.create).toHaveBeenCalledOnce();
  browser.notifications.onClicked.emit("unconnected");
  await vi.waitFor(() => expect(browser.runtime.openOptionsPage).toHaveBeenCalled());

  // Thunderbird empties the session storage when it is closed
  Object.keys(browser.session).forEach((key) => delete browser.session[key]);
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(browser.windows.create).toHaveBeenCalledTimes(2));
});

it("does not ask about a task that has no room to wait", async () => {
  const { browser, waiting } = await load({ connected: false });
  browser.data[QUEUE_KEY] = Array.from({ length: MAX_WAITING }, (_, i) => ({ key: String(i), addedAt: 0, kind: "capture", body: { title: "a" } }));
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(browser.action.openPopup).toHaveBeenCalled());
  expect(browser.windows.create).not.toHaveBeenCalled();
  expect(waiting()).toHaveLength(MAX_WAITING);
});

// @tg: verifies:: [[openspec:thunderbird-extension#New task while not connected#Disconnected in Obsidian]]
it("forgets a connection that Obsidian has ended, and asks about the new task but not about older ones", async () => {
  const { browser, waiting } = await load();
  browser.data[QUEUE_KEY] = [{ key: "old", addedAt: 0, kind: "capture", body: { title: "Older" } }];
  mock.revoke();
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(browser.windows.create).toHaveBeenCalled());
  expect(browser.data[CONNECTION_KEY]).toBeUndefined();
  expect(waiting().map((t) => t.key)).toEqual(["old"]);
  expect(browser.action.setBadgeText).toHaveBeenLastCalledWith({ text: "1" });
});

// @tg: verifies:: [[openspec:thunderbird-extension#Reminder to connect#Not connected at the start]]
// @tg: verifies:: [[openspec:thunderbird-extension#Reminder to connect#Connected]]
it("reminds of connecting when Thunderbird starts, until the add-on is connected", async () => {
  const { browser } = await load({ connected: false });
  browser.runtime.onStartup.emit();
  await vi.waitFor(() => expect(browser.notices.get("connect")?.message).toBe("Quiet Tasks isn't connected to Obsidian. Click to connect."));
  browser.notifications.onClicked.emit("connect");
  await vi.waitFor(() => expect(browser.runtime.openOptionsPage).toHaveBeenCalled());

  browser.runtime.onStartup.emit();
  await vi.waitFor(() => expect(browser.notices.size).toBe(1));
  browser.data[CONNECTION_KEY] = await connectTo(mock);
  await browser.runtime.sendMessage({ type: "flush" });
  expect(browser.notices.size).toBe(0);
  browser.notifications.create.mockClear();
  browser.runtime.onStartup.emit();
  await browser.runtime.sendMessage({ type: "flush" });
  expect(browser.notifications.create).not.toHaveBeenCalled();
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#Button in the toolbar]]
it("opens the popup from a button that has none of its own", async () => {
  const { browser } = await load();
  browser.action.onClicked.emit(tab);
  await vi.waitFor(() => expect(browser.action.openPopup).toHaveBeenCalledWith({ windowId: 1 }));
  expect(browser.action.setPopup.mock.calls).toEqual([[{ popup: "popup.html" }], [{ popup: "" }]]);
});

// @tg: verifies:: [[openspec:thunderbird-extension#New tasks that Obsidian refuses#Refused task]]
it("keeps a refused task without sending it again by itself, until it is retried or deleted", async () => {
  const { browser, waiting } = await load();
  // An empty title without a link is refused
  browser.data[QUEUE_KEY] = [{ key: "a", addedAt: 0, kind: "capture", body: { title: "" } }];
  await browser.runtime.sendMessage({ type: "flush" });
  expect(waiting()).toEqual([expect.objectContaining({ key: "a", error: expect.objectContaining({ code: "invalid" }) })]);
  expect(browser.action.setBadgeText).toHaveBeenLastCalledWith({ text: "1" });
  expect(browser.alarms.create).not.toHaveBeenCalled();

  await browser.runtime.sendMessage({ type: "retry", key: "a" });
  expect(waiting()).toHaveLength(1);
  expect(waiting()[0].key).not.toBe("a");
  await browser.runtime.sendMessage({ type: "remove", key: waiting()[0].key });
  expect(waiting()).toEqual([]);
  expect(browser.action.setBadgeText).toHaveBeenLastCalledWith({ text: null });
});

// @tg: verifies:: [[openspec:thunderbird-extension#Choice of the toolbar icon#Settings from the menu]]
it("opens the settings from the context menu of its buttons", async () => {
  const { browser, waiting } = await load();
  browser.runtime.onInstalled.emit();
  expect(browser.menus.create).toHaveBeenCalledWith({ id: "settings", title: "Settings for Quiet Tasks…", contexts: ["action", "message_display_action"] });
  browser.menus.onClicked.emit({ menuItemId: "settings" }, tab);
  await vi.waitFor(() => expect(browser.runtime.openOptionsPage).toHaveBeenCalledOnce());
  expect(waiting()).toEqual([]);
});

it.each([[undefined, "toolbar"], ["calendar", "toolbar-calendar"]])("shows the chosen icon on both buttons when it starts (%s)", async (chosen, file) => {
  const { browser } = await load();
  browser.data[ICON_KEY] = chosen;
  vi.resetModules(); // Thunderbird was restarted
  await import("#thunderbird/background");
  const icon = { path: `/icons/${file}.svg` };
  await vi.waitFor(() => expect(browser.action.setIcon).toHaveBeenLastCalledWith(icon));
  expect(browser.messageDisplayAction.setIcon).toHaveBeenLastCalledWith(icon);
});
