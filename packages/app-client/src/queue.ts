// New tasks that wait until Obsidian is reachable. Each has a key that the server remembers, so sending one again after a
// lost answer adds nothing twice.
import type { CaptureAccepted, CaptureRequest, NewTaskRequest, TaskAdded } from "#app-client/contract";
import type { QuietTasksClient } from "#app-client/client";
import { ApiError } from "#app-client/errors";
import { randomHex } from "#app-client/proof";

export type QueueItem = {
  key: string;
  /** Milliseconds since 1970 */
  addedAt: number;
  /** Why the server refused the item for good; it is not sent again until `retry` */
  error?: { code: string; message: string };
} & ({ kind: "capture"; body: CaptureRequest } | { kind: "task"; body: NewTaskRequest });

export interface QueueStorage {
  load(): Promise<QueueItem[]>;
  save(items: QueueItem[]): Promise<void>;
}

/** For tests, and for clients that give up the queue when they end */
export function memoryStorage(items: QueueItem[] = []): QueueStorage {
  let saved = JSON.stringify(items);
  return { load: async () => JSON.parse(saved), save: async (i) => void (saved = JSON.stringify(i)) };
}

/** The part of `chrome.storage.local` and `browser.storage.local` that the queue uses */
export interface StorageArea {
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

/** Keeps the queue in an extension's local storage */
export function extensionStorage(area: StorageArea, key = "queue"): QueueStorage {
  return {
    load: async () => {
      const items = (await area.get(key))[key];
      return Array.isArray(items) ? (items as QueueItem[]) : [];
    },
    save: (items) => area.set({ [key]: items }),
  };
}

/** Why a flush ended with items left to send */
export type FlushStop = { error: unknown };

export interface FlushResult {
  sent: { item: QueueItem; answer: CaptureAccepted | TaskAdded }[];
  /** Items the server refused for good, now with `error` */
  refused: QueueItem[];
  /** Items left to send */
  waiting: number;
  /** Set if sending ended early: Obsidian is not reachable, the app is not paired any more, or the server is busy */
  stopped?: FlushStop;
}

export class QueueFullError extends Error {
  constructor() {
    super("Too many tasks are waiting");
    this.name = "QueueFullError";
  }
}

/** The day of a time where the user is, as `YYYY-MM-DD` */
function localDay(ms: number): string {
  const d = new Date(ms);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

/** Errors of the request itself: sending it again would fail again */
const PERMANENT = ["invalid", "unknown-list", "too-large", "idempotency-conflict", "not-found", "ambiguous"];

/** Only one place of a client may own the queue (e.g. the background script); two would overwrite each other's changes */
// @tg: implements:: [[decisions#New tasks sent with a key]]
export class OfflineQueue {
  private readonly storage: QueueStorage;
  private readonly maxItems: number;
  private readonly now: () => number;
  private last: Promise<unknown> = Promise.resolve();
  private flushing: Promise<FlushResult> | null = null;

  constructor(storage: QueueStorage, o: { maxItems?: number; now?: () => number } = {}) {
    this.storage = storage;
    this.maxItems = o.maxItems ?? 100;
    this.now = o.now ?? Date.now;
  }

  items(): Promise<QueueItem[]> {
    return this.locked(() => this.storage.load());
  }

  /** Save a new task before the first attempt to send it, so that it survives whatever happens then */
  add(kind: "capture", body: CaptureRequest): Promise<QueueItem>;
  add(kind: "task", body: NewTaskRequest): Promise<QueueItem>;
  add(kind: QueueItem["kind"], body: CaptureRequest | NewTaskRequest): Promise<QueueItem> {
    return this.locked(async () => {
      const items = await this.storage.load();
      if (items.length >= this.maxItems) throw new QueueFullError();
      // "tomorrow" means the day after it was typed, however long the task waits
      const dated = kind === "task" && "text" in body && body.text !== undefined ? { typedOn: localDay(this.now()), ...body } : body;
      const item = { key: randomHex(), addedAt: this.now(), kind, body: dated } as QueueItem;
      await this.storage.save([...items, item]);
      return item;
    });
  }

  remove(key: string): Promise<void> {
    return this.change((items) => items.filter((i) => i.key !== key));
  }

  /** Let a refused item be sent again. It gets a new key, so that the server does not hold the first request against it */
  retry(key: string): Promise<void> {
    return this.change((items) =>
      items.map((i) => {
        if (i.key !== key || !i.error) return i;
        const { error: _, ...item } = i;
        return { ...item, key: randomHex() } as QueueItem;
      })
    );
  }

  /** Send the waiting items in their order. Calls while one runs share its result */
  flush(client: Pick<QuietTasksClient, "capture" | "addTask">): Promise<FlushResult> {
    this.flushing ??= this.run(client).finally(() => (this.flushing = null));
    return this.flushing;
  }

  private async run(client: Pick<QuietTasksClient, "capture" | "addTask">): Promise<FlushResult> {
    const result: FlushResult = { sent: [], refused: [], waiting: 0 };
    for (;;) {
      const item = (await this.items()).find((i) => !i.error);
      if (!item) break;
      try {
        const answer = item.kind === "capture" ? await client.capture(item.body, item.key) : await client.addTask(item.body, item.key);
        await this.remove(item.key);
        result.sent.push({ item, answer });
      } catch (e) {
        if (!(e instanceof ApiError) || !PERMANENT.includes(e.code)) {
          result.stopped = { error: e };
          break;
        }
        const refused = { ...item, error: { code: e.code, message: e.message } };
        await this.change((items) => items.map((i) => (i.key === item.key ? refused : i)));
        result.refused.push(refused);
      }
    }
    result.waiting = (await this.items()).filter((i) => !i.error).length;
    return result;
  }

  private change(f: (items: QueueItem[]) => QueueItem[]): Promise<void> {
    return this.locked(async () => this.storage.save(f(await this.storage.load())));
  }

  /** Run after every earlier use of the storage, so that no change is lost between a load and its save */
  private locked<T>(f: () => Promise<T>): Promise<T> {
    const next = this.last.then(f, f);
    this.last = next.catch(() => undefined);
    return next;
  }
}
