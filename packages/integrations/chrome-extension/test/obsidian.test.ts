// @vitest-environment node
// The connection to Obsidian, against the mock of the plugin's server
import { LIMITS } from "@quiet-tasks/app-client";
import { MockServer, type MockOptions } from "@quiet-tasks/app-client/mock";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ConnectionState } from "#chrome-extension/backend/backend";
import { ObsidianBackend, ObsidianOutbox, type Options } from "#chrome-extension/backend/obsidian";
import { memoryStorage } from "@quiet-tasks/webextension-client/storage";

const cleanups: (() => unknown)[] = [];
afterEach(async () => {
  for (const f of cleanups.splice(0).reverse()) await f();
});

/** The panel's and the worker's part over one storage, as in Chrome */
async function setup(o: MockOptions & { paired?: boolean } = {}) {
  const { paired = true, ...mockOptions } = o;
  const mock = await new MockServer({ port: 0, denyPauseMs: 0, ...mockOptions }).start();
  cleanups.push(() => mock.stop());
  const storage = memoryStorage();
  const area = { get: async (key: string) => ({ [key]: await storage.get(key) }), set: async (items: Record<string, unknown>) => void (await Promise.all(Object.entries(items).map(([k, v]) => storage.set(k, v)))) };
  const options: Options = { ports: [mock.port], pollMs: 5, retryMs: [20] };
  const backend = new ObsidianBackend(storage, options);
  const newOutbox = () => new ObsidianOutbox(storage, area, options);
  const connect = async () => {
    const attempt = backend.pair();
    await vi.waitFor(() => expect(mock.question?.code).toBe(attempt.code));
    mock.approvePairing();
    expect(await attempt.result).toBe("approved");
  };
  if (paired) await connect();
  const follow = () => {
    const states: ConnectionState[] = [];
    const onChange = vi.fn();
    const subscription = backend.subscribe({ onChange, onState: (s) => states.push(s) });
    cleanups.push(() => subscription.close());
    return { states, onChange, subscription, until: (s: ConnectionState) => vi.waitFor(() => expect(states.at(-1)).toBe(s)) };
  };
  return { mock, backend, outbox: newOutbox(), newOutbox, connect, follow };
}

const link = { url: "https://example.com/#:~:text=bees", title: "Bees" };

describe("pairing", () => {
  // @tg: verifies:: [[openspec:chrome-extension#Connecting to Obsidian#Pair]]
  it("shows the code of Obsidian and connects the open panel", async () => {
    const { mock, backend, connect, follow } = await setup({ paired: false });
    const { until } = follow();
    await until("unpaired");
    await expect(backend.lists()).rejects.toMatchObject({ reason: "unpaired" });
    await connect();
    await until("connected");
    expect(await backend.vault()).toEqual({ name: "Mock vault", openUrl: mock.openUrl });
    expect(mock.apps).toMatchObject([{ name: "Chrome", kind: "chrome" }]);
  });

  it("tells about a refusal, a cancelled question and an Obsidian that is not there", async () => {
    const { mock, backend } = await setup({ paired: false });
    const denied = backend.pair();
    await vi.waitFor(() => expect(mock.question).not.toBeNull());
    mock.denyPairing();
    expect(await denied.result).toBe("denied");
    const cancelled = backend.pair();
    await vi.waitFor(() => expect(mock.question?.code).toBe(cancelled.code));
    cancelled.cancel();
    expect(await cancelled.result).toBe("cancelled");
    expect(mock.question).toBeNull();
    await mock.stop();
    expect(await backend.pair().result).toBe("unreachable");
    expect(await backend.vault()).toBeNull();
  });

  it("gives up its token when it is disconnected", async () => {
    const { mock, backend, follow } = await setup();
    const { until } = follow();
    await until("connected");
    await backend.disconnect();
    await until("unpaired");
    expect(mock.apps).toEqual([]);
    expect(await backend.vault()).toBeNull();
  });

  it("can be disconnected while Obsidian is closed", async () => {
    const { mock, backend, follow } = await setup();
    await mock.stop();
    const { until } = follow();
    await until("unreachable");
    await backend.disconnect();
    await until("unpaired");
  });
});

describe("tasks", () => {
  it("shows lists and views", async () => {
    const { mock, backend } = await setup();
    expect(await backend.lists()).toContainEqual({ name: "Projects/Garden", title: "Garden" });
    const today = await backend.view({ kind: "today" });
    expect(today.today).toBe(mock.today());
    expect(today.open.find((t) => t.title === "Pay the electricity bill")).toMatchObject({ list: "Inbox", overdue: true, important: true, status: "open" });
    // Without the Markdown of its links
    expect(today.open.find((t) => t.title === "Prepare the slides for the meeting")).toMatchObject({ status: "open", progress: "in-progress", subtasks: { done: 0, total: 2 } });
    expect(today.closed).toMatchObject([{ title: "Send the report", status: "done" }]);
    expect((await backend.view({ kind: "list", list: "Projects/Garden" })).open).toMatchObject([{ title: "Order seeds", list: "Garden" }]);
  });

  it("tells lists of the same name apart by their folder", async () => {
    const { mock, backend } = await setup();
    mock.tasks.lists.push({ name: "Home/Garden", tasks: [] });
    const titles = (await backend.lists()).map((l) => l.title);
    expect(titles).toEqual(expect.arrayContaining(["Inbox", "Projects/Garden", "Home/Garden"]));
  });

  // @tg: verifies:: [[openspec:chrome-extension#Complete and reopen#Reopen a repeating task]]
  it("takes back the completion of a repeating task with its next occurrence", async () => {
    const { backend } = await setup();
    const plants = async () => {
      const v = await backend.view({ kind: "list", list: "Work" });
      return { open: v.open.filter((t) => t.repeats), closed: v.closed.filter((t) => t.title === "Water the plants") };
    };
    const [task] = (await plants()).open;
    await backend.complete(task.id);
    const after = await plants();
    expect(after.closed).toHaveLength(1);
    await backend.reopen(after.closed[0].id);
    expect(await plants()).toMatchObject({ open: [{ title: "Water the plants" }], closed: [] });
  });

  it("takes back an overdue task, which leaves today when completed, also after a later change", async () => {
    const { backend } = await setup();
    const today = () => backend.view({ kind: "today" });
    const bill = async () => (await today()).open.find((t) => t.title === "Pay the electricity bill");
    const done = await backend.complete((await bill())!.id);
    expect(await bill()).toBeUndefined();
    await backend.complete((await today()).open[0].id);
    await backend.reopen(done);
    expect(await bill()).toMatchObject({ overdue: true });
  });

  it("reopens a task after later changes, and one completed elsewhere", async () => {
    const { backend } = await setup();
    const list = { kind: "list", list: "Work" } as const;
    const idOf = async (title: string) => {
      const v = await backend.view(list);
      return [...v.open, ...v.closed].find((t) => t.title === title)!.id;
    };
    await backend.complete(await idOf("Call Anna"));
    await backend.complete(await idOf("Prepare the slides for the meeting"));
    await backend.reopen(await idOf("Call Anna"));
    await backend.reopen(await idOf("Send the report"));
    const { open } = await backend.view(list);
    expect(open.map((t) => t.title)).toEqual(expect.arrayContaining(["Call Anna", "Send the report"]));
  });

  // @tg: verifies:: [[openspec:chrome-extension#Tasks in the side panel#Changed in Obsidian]]
  it("follows changes, also after Obsidian was closed", async () => {
    const { mock, backend, follow } = await setup();
    const { until, onChange, states } = follow();
    await until("connected");
    await vi.waitFor(() => expect(onChange).toHaveBeenCalled());
    onChange.mockClear();
    mock.changed();
    await vi.waitFor(() => expect(onChange).toHaveBeenCalled());
    await mock.stop();
    await until("unreachable");
    await expect(backend.lists()).rejects.toMatchObject({ reason: "unreachable" });
    // Attempts in between don't make the panel flicker
    await new Promise((r) => setTimeout(r, 100));
    expect(states).toEqual(["connecting", "connected", "unreachable"]);
    await mock.start();
    await until("connected");
  });

  it("offers to connect again after it was disconnected in Obsidian", async () => {
    const { mock, connect, follow } = await setup();
    const { until } = follow();
    await until("connected");
    mock.revoke();
    await until("unpaired");
    await connect();
    await until("connected");
  });
});

describe("new tasks", () => {
  it("sends the title as it is, with note and link", async () => {
    const { mock, outbox } = await setup();
    await outbox.add({ text: "Order tomorrow #bees !!", note: "Order tomorrow #bees !!\nsoon", link });
    expect(await outbox.flush()).toEqual({ waiting: 0, openUrl: undefined });
    expect(mock.captures).toMatchObject([{ text: "Order tomorrow #bees !!", literal: true, note: "Order tomorrow #bees !!\nsoon", links: [{ url: link.url, label: "Bees" }] }]);
  });

  // @tg: verifies:: [[openspec:chrome-extension#Tasks wait for Obsidian#Chrome was restarted]]
  it("keeps tasks while Obsidian is closed, also when the worker is started again", async () => {
    const { mock, outbox, newOutbox } = await setup();
    await mock.stop();
    await outbox.add({ text: "One" });
    await outbox.add({ text: "Two" });
    expect(await outbox.flush()).toMatchObject({ waiting: 2, stopped: "unreachable" });
    await mock.start();
    const later = newOutbox();
    expect(await later.waiting()).toMatchObject([{ text: "One", refused: false }, { text: "Two" }]);
    expect(await later.flush()).toMatchObject({ waiting: 0 });
    expect(mock.captures.map((c) => c.text)).toEqual(["One", "Two"]);
  });

  it("keeps tasks until the extension is connected", async () => {
    const { mock, outbox, connect } = await setup({ paired: false });
    await outbox.add({ text: "One" });
    expect(await outbox.flush()).toEqual({ waiting: 1, stopped: "unpaired" });
    await connect();
    expect(await outbox.flush()).toMatchObject({ waiting: 0 });
    mock.revoke();
    await outbox.add({ text: "Two" });
    expect(await outbox.flush()).toMatchObject({ waiting: 1, stopped: "unpaired" });
  });

  it("sends tasks added while others are being sent", async () => {
    const { mock, outbox } = await setup();
    await Promise.all(["One", "Two", "Three"].map(async (text) => (await outbox.add({ text }), outbox.flush())));
    expect(mock.captures.map((c) => c.text)).toEqual(["One", "Two", "Three"]);
    expect(await outbox.waiting()).toEqual([]);
  });

  it("tells how to open Obsidian if its window stayed in the background", async () => {
    const { mock, outbox } = await setup({ focused: false });
    await outbox.add({ text: "One" });
    expect(await outbox.flush()).toEqual({ waiting: 0, openUrl: mock.openUrl });
  });

  it("does not let a refused task hold up the others", async () => {
    const { mock, outbox } = await setup();
    await outbox.add({ text: "Bad", link: { url: `https://example.com/${"x".repeat(LIMITS.url)}`, title: "" } });
    await outbox.add({ text: "Good" });
    expect(await outbox.flush()).toMatchObject({ waiting: 0 });
    expect(mock.captures.map((c) => c.text)).toEqual(["Good"]);
    const [bad] = await outbox.waiting();
    expect(bad).toMatchObject({ text: "Bad", refused: true });
    await outbox.remove(bad.key);
    expect(await outbox.waiting()).toEqual([]);
  });
});
