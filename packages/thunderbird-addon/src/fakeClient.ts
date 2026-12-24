// A stand-in for Obsidian until the shared client package exists: tasks, queue and connection live in the add-on's
// storage, which the background page and the popup share. Nothing is sent anywhere.
import { localDate } from "./tasks";
import type { ClientStatus, Connection, NewTask, Task, TaskClient } from "./taskClient";

export const FAKE_KEY = "fakeObsidian";

export interface FakeState {
  connection: Connection;
  tasks: Task[];
  queue: NewTask[];
}

/** The part of `browser.storage` the stand-in uses */
export interface FakeStorage {
  local: {
    get(key: string): Promise<Record<string, unknown>>;
    set(items: Record<string, unknown>): Promise<void>;
  };
  onChanged: {
    addListener(callback: (changes: Record<string, unknown>) => void): void;
    removeListener(callback: (changes: Record<string, unknown>) => void): void;
  };
}

export function sampleState(now: Date): FakeState {
  const day = (offset: number) => localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset));
  const task = (title: string, list: string, date: string | null, more: Partial<Task> = {}): Task => ({ ref: `${list}#${title}`, title, list, status: "open", date, time: null, important: false, ...more });
  return {
    connection: "connected",
    queue: [],
    tasks: [
      task("Send the travel receipts", "Work", day(-2)),
      task("Review the office contract", "Work", day(0), { important: true }),
      task("Call Anna", "Inbox", day(0), { time: "15:00" }),
      task("Prepare the agenda", "Work", day(3)),
      task("Look for a new desk lamp", "Home", null),
    ],
  };
}

export function createFakeClient(storage: FakeStorage): TaskClient {
  const read = async () => ((await storage.local.get(FAKE_KEY))[FAKE_KEY] as FakeState | undefined) ?? sampleState(new Date());
  const write = (state: FakeState) => storage.local.set({ [FAKE_KEY]: state });

  const readConnected = async () => {
    const state = await read();
    if (state.connection !== "connected") throw new Error("Obsidian can't be reached");
    return state;
  };
  const setStatus = async (ref: string, status: Task["status"]) => {
    const state = await readConnected();
    const task = state.tasks.find((t) => t.ref === ref);
    if (!task) throw new Error(`Unknown task: ${ref}`);
    task.status = status;
    await write(state);
    return task;
  };
  const toTask = (n: NewTask): Task => ({ ref: `Inbox#${n.title}`, title: n.title, list: "Inbox", status: "open", date: localDate(new Date()), time: null, important: false });

  return {
    async status(): Promise<ClientStatus> {
      const { connection, queue } = await read();
      return { connection, queued: queue.length };
    },
    async connect() {
      await write({ ...(await read()), connection: "connected" });
    },
    list: async () => (await readConnected()).tasks.filter((t) => t.status === "open"),
    complete: (ref) => setStatus(ref, "done"),
    reopen: (ref) => setStatus(ref, "open"),
    async create(task) {
      const state = await read();
      const sent = state.connection === "connected";
      if (sent) state.tasks.push(toTask(task));
      else state.queue.push(task);
      await write(state);
      return sent ? "sent" : "queued";
    },
    async flush() {
      const state = await read();
      if (state.connection !== "connected" || !state.queue.length) return state.queue.length;
      await write({ ...state, tasks: [...state.tasks, ...state.queue.map(toTask)], queue: [] });
      return 0;
    },
    subscribe(changed) {
      const listener = (changes: Record<string, unknown>) => {
        if (FAKE_KEY in changes) changed();
      };
      storage.onChanged.addListener(listener);
      return () => storage.onChanged.removeListener(listener);
    },
  };
}
