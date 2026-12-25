import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdapterError, type Task } from "../src/core/adapter.js";
import { FakeAdapter } from "./fake-adapter.js";
import { TaskModel } from "../src/core/model.js";
import { parseQueue } from "../src/core/queue.js";

const task = (title: string, more: Partial<Task> = {}): Task => ({
  ref: `Inbox#${title}`,
  title,
  closed: false,
  overdue: false,
  list: "Inbox",
  time: null,
  status: null,
  ...more,
});

let model: TaskModel;
let stored: string;
let rejected: string[];
let told: string[];

function start(adapter: FakeAdapter, queue = "[]") {
  stored = queue;
  rejected = [];
  told = [];
  let id = 0;
  model = new TaskModel({
    adapter,
    queue,
    saveQueue: (json) => (stored = json),
    newId: () => `id${++id}`,
    onChange: () => {},
    onRejected: (action) => rejected.push(action),
    onWaiting: (text, connection) => told.push(`${connection}: ${text}`),
  });
  model.start();
  return settle();
}

const settle = () => vi.advanceTimersByTimeAsync(0);
const titles = () => ({ overdue: model.groups.overdue.map((t) => t.title), today: model.groups.today.map((t) => t.title) });
const twoTasks = () => [task("Old", { overdue: true }), task("New")];

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 24, 10, 0, 0) });
});
afterEach(() => {
  model.stop();
  vi.useRealTimers();
});

describe("tasks", () => {
  // @tg: verifies:: [[openspec:gnome-extension#Today's tasks in the top bar#Overdue and today]]
  it("shows overdue tasks apart from today's and counts both", async () => {
    await start(new FakeAdapter({ tasks: twoTasks() }));
    expect(titles()).toEqual({ overdue: ["Old"], today: ["New"] });
    expect(model.count).toBe(2);
  });

  it("keeps completed rows in their place", async () => {
    const tasks = ["A", "B", "C", "D"].map((t) => task(t));
    await start(new FakeAdapter({ tasks }));
    await model.toggle("Inbox#C");
    await model.toggle("Inbox#A");
    await settle();
    expect(titles().today).toEqual(["A", "B", "C", "D"]);
    expect(model.count).toBe(2);
  });

  it("follows changes made in Obsidian", async () => {
    const adapter = new FakeAdapter({ tasks: twoTasks() });
    await start(adapter);
    adapter.change([task("Other")]);
    await settle();
    expect(titles()).toEqual({ overdue: [], today: ["Other"] });
  });
});

describe("completing", () => {
  // @tg: verifies:: [[openspec:gnome-extension#Completing tasks#Complete and reopen]]
  it("keeps a completed task until the menu closes, and reopens it", async () => {
    const adapter = new FakeAdapter({ tasks: twoTasks() });
    await start(adapter);
    await model.toggle("Inbox#Old");
    await settle();
    expect(adapter.tasks[0].closed).toBe(true);
    expect(model.groups.overdue).toMatchObject([{ title: "Old", closed: true }]);
    expect(model.count).toBe(1);

    await model.toggle("Inbox#Old");
    await settle();
    expect(adapter.tasks[0].closed).toBe(false);
    expect(adapter.undone).toEqual(["undo Inbox#Old"]);
    expect(model.groups.overdue).toMatchObject([{ title: "Old", closed: false }]);
    expect(model.count).toBe(2);

    await model.toggle("Inbox#Old");
    model.menuClosed();
    expect(titles()).toEqual({ overdue: [], today: ["New"] });
  });

  // @tg: verifies:: [[openspec:gnome-extension#Completing tasks#Refused]]
  it("takes the check mark back when Obsidian refuses", async () => {
    const adapter = new FakeAdapter({ tasks: twoTasks() });
    await start(adapter);
    adapter.failNext = "rejected";
    await model.toggle("Inbox#New");
    expect(model.groups.today).toMatchObject([{ title: "New", closed: false }]);
    expect(rejected).toEqual(["complete"]);
  });
});

describe("adding", () => {
  // @tg: verifies:: [[openspec:gnome-extension#Adding tasks#Obsidian is running]]
  it("sends a new task at once", async () => {
    const adapter = new FakeAdapter({ tasks: [] });
    await start(adapter);
    model.add("  Buy milk ");
    await settle();
    expect(adapter.tasks.map((t) => t.title)).toEqual(["Buy milk"]);
    expect(stored).toBe("[]");
    expect(model.addedTo).toBe("Inbox");
    model.menuClosed();
    expect(model.addedTo).toBeNull();
  });

  it("ignores empty text", async () => {
    await start(new FakeAdapter({ tasks: [], online: false }));
    model.add("   ");
    expect(model.queue).toEqual([]);
  });

  // @tg: verifies:: [[openspec:gnome-extension#Adding tasks#Obsidian is not running]]
  it("keeps tasks while Obsidian is away and sends them in order, with the day they were typed", async () => {
    const adapter = new FakeAdapter({ tasks: [], online: false });
    const create = vi.spyOn(adapter, "create");
    await start(adapter);
    model.add("First tomorrow");
    model.add("Second");
    expect(parseQueue(stored).map((e) => e.text)).toEqual(["First tomorrow", "Second"]);

    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);
    expect(create).not.toHaveBeenCalled();
    adapter.setOnline(true);
    await vi.advanceTimersByTimeAsync(60 * 1000);
    expect(create.mock.calls.map(([t]) => t)).toEqual([
      { id: "id1", text: "First tomorrow", typedOn: "2026-12-24" },
      { id: "id2", text: "Second", typedOn: "2026-12-24" },
    ]);
    expect(stored).toBe("[]");
  });

  it("sends tasks left from an earlier session", async () => {
    const adapter = new FakeAdapter({ tasks: [] });
    await start(adapter, JSON.stringify([{ id: "a", text: "Left over", typedOn: "2026-12-23" }]));
    expect(adapter.tasks.map((t) => t.title)).toEqual(["Left over"]);
  });

  // @tg: verifies:: [[openspec:gnome-extension#Adding tasks#Refused by Obsidian]]
  it("keeps a refused task, sends the others, and gives its text back", async () => {
    const adapter = new FakeAdapter({ tasks: [] });
    await start(adapter);
    adapter.failNext = "rejected";
    model.add("Bad");
    model.add("Good");
    await settle();
    expect(adapter.tasks.map((t) => t.title)).toEqual(["Good"]);
    expect(model.queue).toMatchObject([{ text: "Bad", rejected: true }]);
    expect(rejected).toEqual(["add"]);
    expect(model.takeBack("id1")).toBe("Bad");
    expect(stored).toBe("[]");
  });
});

describe("connection", () => {
  it("sends a task again later when Obsidian is busy", async () => {
    const adapter = new FakeAdapter({ tasks: [] });
    await start(adapter);
    adapter.failNext = "busy";
    model.add("Buy milk");
    await settle();
    expect(model.connection).toBe("online");
    expect(model.queue).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(adapter.tasks.map((t) => t.title)).toEqual(["Buy milk"]);
    expect(rejected).toEqual([]);
  });

  it("waits as long as Obsidian asks for", async () => {
    const adapter = new FakeAdapter({ tasks: [] });
    await start(adapter);
    const create = vi.spyOn(adapter, "create").mockRejectedValueOnce(new AdapterError("busy", "busy", 5000));
    model.add("Buy milk");
    await vi.advanceTimersByTimeAsync(4900);
    expect(create).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(200);
    expect(create).toHaveBeenCalledTimes(2);
    expect(model.queue).toEqual([]);
  });

  // @tg: verifies:: [[openspec:gnome-extension#Starting Obsidian#Obsidian starts slowly]]
  it("tries every second for a minute while Obsidian starts", async () => {
    const adapter = new FakeAdapter({ tasks: twoTasks(), online: false });
    await start(adapter);
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
    model.expectObsidian();
    await vi.advanceTimersByTimeAsync(20_000);
    adapter.setOnline(true);
    await vi.advanceTimersByTimeAsync(1000);
    expect(model.connection).toBe("online");
  });

  it("asks a server that takes connections but fails to answer less and less often", async () => {
    const adapter = new FakeAdapter({ tasks: twoTasks() });
    const today = vi.spyOn(adapter, "today").mockRejectedValue(new Error("broken"));
    await start(adapter);
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
    expect(today.mock.calls.length).toBeLessThan(18);
  });

  // @tg: verifies:: [[openspec:gnome-extension#Connection to Obsidian#Obsidian is closed and started again]]
  it("waits longer between attempts, up to a minute, and connects again", async () => {
    const adapter = new FakeAdapter({ tasks: twoTasks(), online: false });
    const subscribe = vi.spyOn(adapter, "subscribe");
    await start(adapter);
    expect(model.connection).toBe("offline");
    expect(model.count).toBeNull();
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
    expect(subscribe.mock.calls.length).toBeLessThan(18);

    adapter.setOnline(true);
    await vi.advanceTimersByTimeAsync(60 * 1000);
    expect(model.connection).toBe("online");
    expect(model.count).toBe(2);
  });

  // @tg: verifies:: [[openspec:gnome-extension#Connection to Obsidian#Opening the menu]]
  it("tries at once when the menu is opened", async () => {
    const adapter = new FakeAdapter({ tasks: twoTasks(), online: false });
    await start(adapter);
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
    adapter.setOnline(true);
    model.wake();
    await settle();
    expect(model.connection).toBe("online");
  });

  it("does not retry on its own without a pairing", async () => {
    const adapter = new FakeAdapter({ tasks: twoTasks() });
    await start(adapter);
    adapter.revoke();
    const subscribe = vi.spyOn(adapter, "subscribe");
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
    expect(model.connection).toBe("unpaired");
    expect(subscribe).not.toHaveBeenCalled();
  });

  // @tg: verifies:: [[openspec:gnome-extension#Connection to Obsidian#Screen lock]]
  it("leaves no timer behind and reports nothing after stop", async () => {
    const adapter = new FakeAdapter({ tasks: twoTasks() });
    await start(adapter);
    const toggled = model.toggle("Inbox#New");
    model.stop();
    await toggled;
    expect(rejected).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("notification about a waiting task", () => {
  // @tg: verifies:: [[openspec:gnome-extension#Notification about a waiting task#Obsidian is not running]]
  it("is shown once for each new task while Obsidian is closed", async () => {
    const adapter = new FakeAdapter({ tasks: [], online: false });
    await start(adapter, JSON.stringify([{ id: "old", text: "Old", typedOn: "2026-12-23" }]));
    expect(told).toEqual([]);
    model.add("One");
    model.add("Two");
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
    expect(told).toEqual(["offline: One", "offline: Two"]);
    expect(model.hasWaiting).toBe(true);
    adapter.setOnline(true);
    await vi.advanceTimersByTimeAsync(60 * 1000);
    expect(model.hasWaiting).toBe(false);
  });

  // @tg: verifies:: [[openspec:gnome-extension#Notification about a waiting task#Not connected yet]]
  it("tells apart that the extension is not connected", async () => {
    const adapter = new FakeAdapter({ tasks: [] });
    adapter.paired = false;
    await start(adapter);
    model.add("One");
    expect(told).toEqual(["unpaired: One"]);
  });

  it("waits until it is known whether Obsidian can be reached", async () => {
    const adapter = new FakeAdapter({ tasks: [], online: false });
    const started = start(adapter);
    model.add("One");
    expect(told).toEqual([]);
    await started;
    expect(told).toEqual(["offline: One"]);
  });

  it("is shown if the connection breaks while the task is sent, but not after it was sent", async () => {
    const adapter = new FakeAdapter({ tasks: [] });
    await start(adapter);
    model.add("One");
    await settle();
    adapter.setOnline(false);
    await settle();
    expect(told).toEqual([]);
    adapter.setOnline(true);
    await vi.advanceTimersByTimeAsync(60 * 1000);
    vi.spyOn(adapter, "create").mockRejectedValueOnce(new Error("broken"));
    model.add("Two");
    await settle();
    expect(told).toEqual(["offline: Two"]);
  });
});
