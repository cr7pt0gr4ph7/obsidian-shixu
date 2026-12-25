import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FlushResult, NewTask, Outbox } from "#chrome-extension/backend/backend";
import { memoryStorage, type Storage } from "@quiet-tasks/webextension-client/storage";
import { WAITING_CHANGED } from "#chrome-extension/messages";
import { chooseIcon } from "#chrome-extension/toolbarIcon";
import { createWorker } from "#chrome-extension/worker";
import { fakeChrome } from "./chrome";
import { FakeBackend } from "./fake";

const tab = { id: 1, windowId: 7, url: "https://example.com/", title: "A page" };

let fake: ReturnType<typeof fakeChrome>;
let backend: FakeBackend;
let storage: Storage;
const running = (value: boolean) => backend.change((s) => void (s.running = value));
const send = (request: unknown) => new Promise((respond) => void fake.chrome.runtime.onMessage.fire(request, { id: "extension" }, respond));
const waiting = async () => (await backend.waiting()).map((t) => t.text);

beforeEach(async () => {
  fake = fakeChrome();
  storage = memoryStorage();
  backend = new FakeBackend(memoryStorage());
  await running(true);
});

describe("ways to capture", () => {
  beforeEach(() => createWorker(backend, storage));

  // @tg: verifies:: [[openspec:chrome-extension#Ways to capture#Shortcut]]
  it("creates a task with the shortcut", async () => {
    fake.chrome.commands.onCommand.fire("capture", tab);
    await vi.waitFor(async () => expect((await backend.read()).tasks.at(-1)?.title).toBe("A page"));
  });

  // @tg: verifies:: [[openspec:chrome-extension#Ways to capture#Context menu]]
  it("offers a menu item for the selection, and one for the page", async () => {
    fake.chrome.runtime.onInstalled.fire();
    expect(fake.chrome.contextMenus.create.mock.calls.map(([item]) => item.contexts)).toEqual([["selection"], ["page", "action"]]);
    fake.chrome.contextMenus.onClicked.fire({ selectionText: "Some text" }, tab);
    await vi.waitFor(async () => expect((await backend.read()).tasks.at(-1)?.title).toBe("Some text"));
  });

  it("opens the side panel with the toolbar button", () => {
    fake.chrome.action.onClicked.fire(tab);
    expect(fake.chrome.sidePanel.open).toHaveBeenCalledWith({ windowId: 7 });
  });

  // @tg: verifies:: [[openspec:chrome-extension#Ways to capture#No access to the page]]
  it("tells the panel if Chrome gives no access to the page", async () => {
    fake.chrome.tabs.query.mockResolvedValue([{ id: 1 }]);
    expect(await send({ type: "capture", windowId: 7 })).toBe("no-access");
    fake.chrome.tabs.query.mockResolvedValue([tab]);
    expect(await send({ type: "capture", windowId: 7 })).toBe("sent");
  });

  it("creates no task without a text on one of Chrome's own pages", async () => {
    await running(false);
    fake.chrome.commands.onCommand.fire("capture", { id: 1, windowId: 7 });
    await vi.waitFor(() => expect(fake.badge()).toBe("!"));
    expect(await waiting()).toEqual([]);
  });

  it("does not listen to other extensions", () => {
    expect(fake.chrome.runtime.onMessage.fire({ type: "waiting" }, { id: "other" }, () => {})).toEqual([false]);
  });
});

describe("tasks that wait for Obsidian", () => {
  // @tg: verifies:: [[openspec:chrome-extension#Tasks wait for Obsidian#Obsidian is not running]]
  it("keeps the task, shows the number and sends it later", async () => {
    createWorker(backend, storage);
    await running(false);
    fake.chrome.tabs.query.mockResolvedValue([tab]);
    expect(await send({ type: "capture", windowId: 7 })).toBe("waiting");
    expect([await waiting(), fake.badge(), fake.alarms.size]).toEqual([["A page"], "1", 1]);
    expect(fake.chrome.runtime.sendMessage).toHaveBeenCalledWith(WAITING_CHANGED);

    await running(true);
    fake.chrome.alarms.onAlarm.fire({ name: "send-waiting" });
    await vi.waitFor(() => expect(fake.badge()).toBe(""));
    expect([await waiting(), fake.alarms.size]).toEqual([[], 0]);
  });

  // @tg: verifies:: [[openspec:chrome-extension#Tasks wait for Obsidian#Chrome was restarted]]
  it("sets the alarm again when the worker starts", async () => {
    await backend.add({ text: "Left over" });
    createWorker(backend, storage);
    await vi.waitFor(() => expect(fake.alarms.size).toBe(1));
  });

  // @tg: verifies:: [[openspec:chrome-extension#Tasks wait for Obsidian#Discard a waiting task]]
  it("discards a waiting task", async () => {
    await running(false);
    await backend.add({ text: "One" });
    await backend.add({ text: "Two" });
    createWorker(backend, storage);
    const [{ key }] = await backend.waiting();
    await send({ type: "discard", key });
    expect([await waiting(), fake.badge()]).toEqual([["Two"], "1"]);
  });

  const outbox = (more: Partial<Outbox>): Outbox => ({
    add: async (_: NewTask) => {},
    flush: async () => ({ waiting: 0 }),
    waiting: async () => [],
    remove: async () => {},
    ...more,
  });

  // @tg: verifies:: [[openspec:chrome-extension#Notification about a waiting task#Obsidian is not running]]
  it("shows a notification that opens the panel, until the task is sent", async () => {
    let flushed: FlushResult = { waiting: 1, stopped: "unreachable" };
    createWorker(outbox({ flush: async () => flushed, waiting: async () => (flushed.waiting ? [{ key: "1", text: "A page", refused: false }] : []) }), storage);
    fake.chrome.commands.onCommand.fire("capture", tab);
    await vi.waitFor(() => expect(fake.notices.size).toBe(1));
    expect([...fake.notices.values()][0].message).toContain('"A page" is waiting');
    const [id] = fake.notices.keys();

    // A second task replaces it, and trying again shows nothing new
    fake.chrome.commands.onCommand.fire("capture", tab);
    await vi.waitFor(() => expect(fake.chrome.notifications.create).toHaveBeenCalledTimes(2));
    await send({ type: "flush" });
    expect(fake.chrome.notifications.create).toHaveBeenCalledTimes(2);
    expect(fake.notices.size).toBe(1);

    flushed = { waiting: 0 };
    await send({ type: "flush" });
    expect(fake.notices.size).toBe(0);

    fake.chrome.notifications.onClicked.fire(id);
    expect(fake.chrome.sidePanel.open).toHaveBeenCalledWith({ windowId: 7 });
    fake.chrome.sidePanel.open.mockRejectedValueOnce(new Error("No window"));
    fake.chrome.notifications.onClicked.fire(id);
    await vi.waitFor(() => expect(fake.chrome.tabs.create).toHaveBeenCalledWith({ url: "chrome-extension://extension/panel.html" }));
  });

  // @tg: verifies:: [[openspec:chrome-extension#Notification about a waiting task#Not connected yet]]
  it("shows a notification that opens the settings if the extension is not connected", async () => {
    createWorker(outbox({ flush: async () => ({ waiting: 1, stopped: "unpaired" }), waiting: async () => [{ key: "1", text: "A page", refused: false }] }), storage);
    fake.chrome.commands.onCommand.fire("capture", tab);
    await vi.waitFor(() => expect(fake.notices.size).toBe(1));
    fake.chrome.notifications.onClicked.fire([...fake.notices.keys()][0]);
    expect(fake.chrome.runtime.openOptionsPage).toHaveBeenCalled();
  });

  it("shows no notification while Obsidian is only busy", async () => {
    createWorker(outbox({ flush: async () => ({ waiting: 1, stopped: "busy" }) }), storage);
    fake.chrome.tabs.query.mockResolvedValue([tab]);
    expect(await send({ type: "capture", windowId: 7 })).toBe("waiting");
    expect(fake.chrome.notifications.create).not.toHaveBeenCalled();
  });

  // @tg: verifies:: [[openspec:chrome-extension#Tasks wait for Obsidian#Obsidian stays in the background]]
  it("brings Obsidian to the front from the same tab, but only after an action of the user", async () => {
    let openUrl = "obsidian://quiet-tasks";
    createWorker(outbox({ flush: async () => ({ waiting: 0, openUrl }) }), storage);
    fake.chrome.tabs.query.mockResolvedValue([tab]);
    await send({ type: "flush" });
    expect(fake.chrome.tabs.update).not.toHaveBeenCalled();
    await send({ type: "capture", windowId: 7 });
    expect(fake.chrome.tabs.update).toHaveBeenCalledExactlyOnceWith(1, { url: openUrl });
    openUrl = "https://example.com/";
    await send({ type: "capture", windowId: 7 });
    expect(fake.chrome.tabs.update).toHaveBeenCalledOnce();
  });

  it("does not try a refused task again, and reports one that can't be saved", async () => {
    createWorker(outbox({ waiting: async () => [{ key: "1", text: "Bad", refused: true }], add: () => Promise.reject(new Error("full")) }), storage);
    await vi.waitFor(() => expect(fake.badge()).toBe("1"));
    expect(fake.alarms.size).toBe(0);
    fake.chrome.tabs.query.mockResolvedValue([tab]);
    expect(await send({ type: "capture", windowId: 7 })).toBe("failed");
    expect(fake.badge()).toBe("!");
  });
});

describe("toolbar icon", () => {
  const shown = () => fake.chrome.action.setIcon.mock.lastCall?.[0].path[16];

  // @tg: verifies:: [[openspec:chrome-extension#Choice of the toolbar icon#Default icon]]
  it("is the square until the user chooses another one", async () => {
    createWorker(backend, storage);
    await vi.waitFor(() => expect(shown()).toBe("/icons/16.png"));
  });

  // @tg: verifies:: [[openspec:chrome-extension#Choice of the toolbar icon#Choose an icon]]
  it("is the chosen one again after Chrome was restarted", async () => {
    await chooseIcon(storage, "calendar");
    fake = fakeChrome();
    createWorker(backend, storage);
    await vi.waitFor(() => expect(shown()).toBe("/icons/calendar-16.png"));
  });
});
