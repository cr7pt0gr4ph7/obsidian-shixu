// The connection to the plugin's server through the shared client
import {
  ApiError,
  extensionStorage,
  isUnpaired,
  OfflineQueue,
  pair,
  QuietTasksClient,
  UnreachableError,
  watch,
  type ClientOptions,
  type Connection,
  type PairingOptions,
  type StorageArea,
  type Task,
  type Watch,
  type WatchOptions,
} from "@quiet-tasks/app-client";
import type { ConnectionState, FlushResult, ListChoice, NewTask, Outbox, PairingAttempt, PanelTask, Subscription, TaskBackend, TaskView, ViewChoice, WaitingTask } from "./backend";
import { BackendError } from "./backend";
import type { Storage } from "./storage";

const CONNECTION = "connection";

/** Ports and waiting times, for tests */
export type Options = Pick<ClientOptions, "ports"> & Pick<PairingOptions, "pollMs"> & Pick<WatchOptions, "retryMs">;

/** The saved connection, which panel and worker share, and the client for it */
class SavedConnection {
  private current: QuietTasksClient | null = null;

  constructor(
    readonly storage: Storage,
    private readonly options: Options,
  ) {}

  async read(): Promise<Connection | null> {
    return (await this.storage.get<Connection | null>(CONNECTION)) ?? null;
  }

  save(c: Connection | null): Promise<void> {
    return this.storage.set(CONNECTION, c);
  }

  /** null if the extension is not paired */
  async client(): Promise<QuietTasksClient | null> {
    const saved = await this.read();
    if (saved?.token !== this.current?.connection.token) {
      this.current = saved && new QuietTasksClient(saved, { ports: this.options.ports, onConnectionChange: (c) => void this.update(c) });
    }
    return this.current;
  }

  /** The port or the vault's name changed; not if the user has disconnected or paired again since */
  private async update(c: Connection) {
    if ((await this.read())?.token === c.token) await this.save(c);
  }
}

const reasonOf = (e: unknown) => (isUnpaired(e) ? "unpaired" : e instanceof UnreachableError ? "unreachable" : "refused");

const toPanelTask = (t: Task): PanelTask => ({
  id: t.id,
  title: t.titleText,
  list: t.list.split("/").pop()!,
  status: !t.closed ? "open" : t.statusType === "failed" ? "failed" : "done",
  progress: t.statusType === "in-progress" || t.statusType === "waiting" ? t.statusType : null,
  date: t.date,
  time: t.time,
  overdue: t.overdue,
  important: t.important,
  urgent: t.urgent,
  repeats: t.repeat !== null,
  tags: t.tags,
  subtasks: { done: t.subtasks.filter((s) => s.closed).length, total: t.subtasks.length },
});

// @tg: implements:: [[chrome#The panel holds the connection]]
export class ObsidianBackend implements TaskBackend {
  private readonly saved: SavedConnection;
  /** How to take back a completion, by the id of the task */
  private readonly undo = new Map<string, string>();

  constructor(
    storage: Storage,
    private readonly options: Options = {},
  ) {
    this.saved = new SavedConnection(storage, options);
  }

  private async send<T>(f: (c: QuietTasksClient) => Promise<T>): Promise<T> {
    const client = await this.saved.client();
    if (!client) throw new BackendError("unpaired");
    try {
      return await f(client);
    } catch (e) {
      throw e instanceof ApiError || e instanceof UnreachableError ? new BackendError(reasonOf(e)) : e;
    }
  }

  async lists(): Promise<ListChoice[]> {
    const { lists } = await this.send((c) => c.lists());
    // Lists of the same name in different folders
    const same = (title: string) => lists.filter((l) => l.title === title).length > 1;
    return lists.map(({ name, title }) => ({ name, title: same(title) ? name : title }));
  }

  async view(choice: ViewChoice): Promise<TaskView> {
    const v = await this.send((c) => (choice.kind === "list" ? c.list(choice.list, { completed: true }) : c.today({ completed: true })));
    const { today, progress, context, truncated } = v;
    return { today, progress, context, truncated, open: v.tasks.map(toPanelTask), closed: (v.completed ?? []).map(toPanelTask) };
  }

  async complete(id: string): Promise<string> {
    const { task, undo } = await this.send((c) => c.complete(id));
    if (undo) this.undo.set(task.id, undo);
    return task.id;
  }

  async reopen(id: string): Promise<void> {
    const undo = this.undo.get(id);
    await this.send(async (c) => {
      try {
        if (undo) return await c.undo(undo);
      } catch (e) {
        if (!(e instanceof ApiError) || isUnpaired(e)) throw e;
      }
      return c.reopen(id);
    });
    this.undo.delete(id);
  }

  subscribe(on: { onChange: () => void; onState: (s: ConnectionState) => void }): Subscription {
    let closed = false;
    let token: string | null | undefined;
    let current: Watch | undefined;
    let state: ConnectionState | undefined;
    const setState = (s: ConnectionState) => {
      // Attempts after a lost connection go on behind "not running"
      if (closed || s === state || (s === "connecting" && state === "unreachable")) return;
      state = s;
      on.onState(s);
    };
    const start = async () => {
      const client = await this.saved.client();
      const now = client?.connection.token ?? null;
      // Only the port or the name of the vault may have changed
      if (closed || now === token) return;
      token = now;
      current?.close();
      current = undefined;
      // A new connection is worth telling, unlike a further attempt
      if (state === "unreachable") state = undefined;
      if (!client) return setState("unpaired");
      const mine = (current = watch(client, {
        retryMs: this.options.retryMs,
        onChange: () => current === mine && on.onChange(),
        onState: (s) => {
          if (current && current !== mine) return;
          setState(s);
          // Learns a new name of the vault
          if (s === "connected") client.info().catch(() => undefined);
        },
      }));
    };
    setState("connecting");
    const stop = this.saved.storage.watch(CONNECTION, () => void start());
    void start();
    return {
      close: () => {
        closed = true;
        stop();
        current?.close();
      },
      retry: () => current?.retry(),
    };
  }

  async vault() {
    const c = await this.saved.read();
    return c && { name: c.vault.name, openUrl: c.openUrl };
  }

  pair(): PairingAttempt {
    const { code, result, cancel } = pair({ name: "Chrome", kind: "chrome", ports: this.options.ports, pollMs: this.options.pollMs });
    const saved = result.then(async (r) => {
      if (r.state === "approved") await this.saved.save(r.connection);
      return r.state;
    });
    return { code, result: saved, cancel };
  }

  async disconnect(): Promise<void> {
    const client = await this.saved.client();
    // Without Obsidian the token stays valid there, but nobody has it any more
    await client?.disconnect().catch(() => undefined);
    await this.saved.save(null);
  }
}

export class ObsidianOutbox implements Outbox {
  private readonly saved: SavedConnection;
  private readonly queue: OfflineQueue;

  constructor(storage: Storage, area: StorageArea, options: Options = {}) {
    this.saved = new SavedConnection(storage, options);
    this.queue = new OfflineQueue(extensionStorage(area));
  }

  async add({ text, note, link }: NewTask): Promise<void> {
    // `title` is taken as it is: a page's text is no quick add
    await this.queue.add("capture", { title: text, note, links: link ? [link] : [] });
  }

  async flush(): Promise<FlushResult> {
    const client = await this.saved.client();
    if (!client) {
      const waiting = (await this.waiting()).filter((t) => !t.refused).length;
      return waiting ? { waiting, stopped: "unpaired" } : { waiting };
    }
    let openUrl: string | undefined;
    for (;;) {
      const { sent, waiting, stopped } = await this.queue.flush(client);
      const last = sent.at(-1)?.answer;
      if (last && "focused" in last) openUrl = last.focused ? undefined : last.openUrl;
      const reason = stopped && reasonOf(stopped.error);
      if (stopped) return { waiting, openUrl, stopped: reason === "refused" ? "busy" : reason };
      // A task added while an earlier flush was ending may have been left out
      if (!waiting) return { waiting, openUrl };
    }
  }

  async waiting(): Promise<WaitingTask[]> {
    const items = await this.queue.items();
    return items.map(({ key, body, error }) => ({ key, text: body.title ?? "", refused: !!error }));
  }

  remove(key: string): Promise<void> {
    return this.queue.remove(key);
  }
}
