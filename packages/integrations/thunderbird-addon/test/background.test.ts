import type { MockOptions, MockServer } from "@quiet-tasks/app-client/mock";
import { afterEach, expect, it, vi } from "vitest";
import { CONNECTION_KEY } from "@quiet-tasks/webextension-client/connection";
import { MAX_WAITING, QUEUE_KEY } from "#thunderbird/client";
import { ICON_KEY } from "#thunderbird/toolbarIcon";
import { stubBrowser, type StubOptions } from "./browser-stub";
import { connectTo, startMock } from "./mock-obsidian";

const FLUSH_ALARM = "send-queued-tasks";
const mail = { subject: "Contract", headerMessageId: "html.1@example.com", external: false };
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
it("keeps a new task, shows the number and opens the popup", async () => {
  const { browser, waiting } = await load();
  await mock.stop();
  browser.messageDisplayAction.onClicked.emit(tab);
  await vi.waitFor(() => expect(browser.action.openPopup).toHaveBeenCalledWith({ windowId: 1 }));
  expect(waiting()).toEqual([expect.objectContaining({ kind: "capture", body: { title: "Send the contract", note: "", links: [{ url: "mid:html.1@example.com", title: "Contract" }] } })]);
  expect(browser.action.setBadgeText).toHaveBeenLastCalledWith({ text: "1" });
  expect(browser.messageDisplayAction.setBadgeText).toHaveBeenLastCalledWith({ text: "1" });
  expect(browser.alarms.create).toHaveBeenCalledWith(FLUSH_ALARM, { periodInMinutes: 1 });
});

// @tg: verifies:: [[openspec:thunderbird-extension#Obsidian is not running#Obsidian is started later]]
it("sends the waiting tasks once Obsidian can be reached", async () => {
  const { browser, waiting } = await load();
  await mock.stop();
  browser.messageDisplayAction.onClicked.emit(tab);
  await vi.waitFor(() => expect(browser.alarms.create).toHaveBeenCalled());

  await mock.start();
  browser.alarms.onAlarm.emit({ name: FLUSH_ALARM });
  await vi.waitFor(() => expect(browser.alarms.clear).toHaveBeenCalledWith(FLUSH_ALARM));
  expect(titles()).toEqual(["Send the contract"]);
  expect(waiting()).toEqual([]);
  expect(browser.action.setBadgeText).toHaveBeenLastCalledWith({ text: null });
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

// @tg: verifies:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks#New task before connecting]]
it("keeps a new task until the add-on is connected", async () => {
  const { browser, waiting } = await load({ connected: false });
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(browser.action.openPopup).toHaveBeenCalled());
  expect(waiting()).toHaveLength(1);
  expect(browser.alarms.create).not.toHaveBeenCalled();

  browser.data[CONNECTION_KEY] = await connectTo(mock);
  await browser.runtime.sendMessage({ type: "flush" });
  expect(titles()).toEqual(["Send the contract"]);
  expect(waiting()).toEqual([]);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks#Disconnected in Obsidian]]
it("forgets a connection that Obsidian has ended, but not the new task", async () => {
  const { browser, waiting } = await load();
  mock.revoke();
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(browser.action.openPopup).toHaveBeenCalled());
  expect(browser.data[CONNECTION_KEY]).toBeUndefined();
  expect(waiting()).toHaveLength(1);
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
