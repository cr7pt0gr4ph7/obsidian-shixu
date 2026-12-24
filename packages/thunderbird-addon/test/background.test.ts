import { afterEach, expect, it, vi } from "vitest";
import { FAKE_KEY, sampleState, type FakeState } from "#thunderbird/fakeClient";
import { FLUSH_ALARM } from "#thunderbird/queue";
import type { Connection } from "#thunderbird/taskClient";
import { stubBrowser, type StubOptions } from "./browser-stub";

const mail = { subject: "Contract", headerMessageId: "html.1@example.com", external: false };
const tab = { id: 7, windowId: 1 };

/** Load the background page anew, as Thunderbird does for each event after an idle time */
async function load(connection: Connection, options: StubOptions = {}) {
  vi.resetModules();
  const browser = stubBrowser({ messages: [mail], selection: "Send the contract", ...options });
  browser.data[FAKE_KEY] = { ...sampleState(new Date()), tasks: [], connection };
  await import("#thunderbird/background");
  const state = () => browser.data[FAKE_KEY] as FakeState;
  return { browser, state, titles: () => state().tasks.map((t) => t.title) };
}

afterEach(() => vi.unstubAllGlobals());

// @tg: verifies:: [[openspec:thunderbird-extension#Adding a task from a mail#Three ways to add]]
it("adds a task from the message button, the context menu and the shortcut", async () => {
  const { browser, titles } = await load("connected");
  browser.runtime.onInstalled.emit();
  expect(browser.menus.create).toHaveBeenCalledWith(expect.objectContaining({ id: "add-task" }));
  browser.messageDisplayAction.onClicked.emit(tab);
  await vi.waitFor(() => expect(titles()).toHaveLength(1));
  browser.menus.onClicked.emit({ menuItemId: "add-task" }, tab);
  await vi.waitFor(() => expect(titles()).toHaveLength(2));
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(titles()).toEqual(["Send the contract", "Send the contract", "Send the contract"]));
  expect(browser.action.openPopup).not.toHaveBeenCalled();
});

// @tg: verifies:: [[openspec:thunderbird-extension#Adding a task from a mail#No single mail shown]]
it.each([[[]], [[mail, mail]]])("does nothing unless one mail is shown", async (messages) => {
  const { browser, titles } = await load("connected", { messages });
  browser.commands.onCommand.emit("add-task", tab);
  await vi.waitFor(() => expect(browser.messageDisplay.getDisplayedMessages).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r));
  expect(browser.scripting.executeScript).not.toHaveBeenCalled();
  expect(titles()).toEqual([]);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Obsidian is not running#New task while Obsidian is closed]]
it("keeps a new task, shows the number and opens the popup", async () => {
  const { browser, state } = await load("unreachable");
  browser.messageDisplayAction.onClicked.emit(tab);
  await vi.waitFor(() => expect(browser.action.openPopup).toHaveBeenCalledWith({ windowId: 1 }));
  expect(state().queue).toEqual([{ title: "Send the contract", note: "", link: { url: "mid:html.1@example.com", title: "Contract" } }]);
  expect(browser.action.setBadgeText).toHaveBeenLastCalledWith({ text: "1" });
  expect(browser.messageDisplayAction.setBadgeText).toHaveBeenLastCalledWith({ text: "1" });
  expect(browser.alarms.create).toHaveBeenCalledWith(FLUSH_ALARM, { periodInMinutes: 1 });
});

// @tg: verifies:: [[openspec:thunderbird-extension#Obsidian is not running#Obsidian is started later]]
it("sends the waiting tasks once Obsidian can be reached", async () => {
  const { browser, state, titles } = await load("unreachable");
  browser.messageDisplayAction.onClicked.emit(tab);
  await vi.waitFor(() => expect(browser.alarms.create).toHaveBeenCalled());

  browser.alarms.onAlarm.emit({ name: FLUSH_ALARM });
  await new Promise((r) => setTimeout(r));
  expect(state().queue).toHaveLength(1);

  browser.data[FAKE_KEY] = { ...state(), connection: "connected" };
  browser.alarms.onAlarm.emit({ name: FLUSH_ALARM });
  await vi.waitFor(() => expect(browser.alarms.clear).toHaveBeenCalledWith(FLUSH_ALARM));
  expect(titles()).toEqual(["Send the contract"]);
  expect(browser.action.setBadgeText).toHaveBeenLastCalledWith({ text: null });
});
