// The requests of a paired app
import type {
  CaptureAccepted,
  CaptureRequest,
  Focused,
  Info,
  Lists,
  NewTaskRequest,
  OpenRequest,
  TaskAdded,
  TaskChanged,
  Undone,
  View,
} from "#app-client/contract";
import { locate, type Connection, type DiscoveryOptions } from "#app-client/discovery";
import { ApiError, UnreachableError } from "#app-client/errors";
import { baseUrl, defaultFetch, errorOf, headersOf, request, type Fetch, type RequestOptions } from "#app-client/transport";

export interface ClientOptions extends DiscoveryOptions {
  /** The server moved to another port or the vault was renamed: save the connection again */
  onConnectionChange?: (c: Connection) => void;
  /** After this long without an answer the server has to prove itself again before it gets the token */
  verifiedForMs?: number;
  now?: () => number;
}

export class QuietTasksClient {
  connection: Connection;
  private readonly options: ClientOptions;
  private readonly fetcher: Fetch;
  private lastAnswer: number | null = null;
  private locating: Promise<void> | null = null;

  constructor(connection: Connection, options: ClientOptions = {}) {
    this.connection = connection;
    this.options = options;
    this.fetcher = options.fetch ?? defaultFetch;
  }

  async info(): Promise<Info> {
    const info = await this.send<Info>("/info");
    const { vault, openUrl } = this.connection;
    if (vault.id !== info.vault.id || vault.name !== info.vault.name || openUrl !== info.openUrl) this.update({ vault: info.vault, openUrl: info.openUrl });
    return info;
  }

  lists(): Promise<Lists> {
    return this.send("/lists");
  }

  today(o: { completed?: boolean } = {}): Promise<View> {
    return this.view("today", { completed: o.completed });
  }

  overdue(): Promise<View> {
    return this.view("overdue", {});
  }

  list(name: string, o: { completed?: boolean } = {}): Promise<View> {
    return this.view("list", { list: name, completed: o.completed });
  }

  /** Open the prefilled "New task" dialog. `key` names the capture: a repeated request with it opens no second dialog */
  capture(body: CaptureRequest, key: string): Promise<CaptureAccepted> {
    return this.send("/captures", { method: "POST", body, key });
  }

  /** Add a task without asking. `key` names it: a repeated request with it adds no second task */
  addTask(body: NewTaskRequest, key: string): Promise<TaskAdded> {
    return this.send("/tasks", { method: "POST", body, key });
  }

  complete(id: string): Promise<TaskChanged> {
    return this.send(`/tasks/${encodeURIComponent(id)}/complete`, { method: "POST" });
  }

  reopen(id: string): Promise<TaskChanged> {
    return this.send(`/tasks/${encodeURIComponent(id)}/reopen`, { method: "POST" });
  }

  /** Take back the change that gave `undo`; fails with `undo-expired` after any later change */
  undo(undo: string): Promise<Undone> {
    return this.send(`/undo/${encodeURIComponent(undo)}`, { method: "POST" });
  }

  open(target: OpenRequest = {}): Promise<Focused> {
    return this.send("/open", { method: "POST", body: target });
  }

  /** Give up the token, as "Disconnect" in Obsidian does */
  disconnect(): Promise<void> {
    return this.send("/app", { method: "DELETE" });
  }

  /** The response of the change stream; `watch` in events.ts reads it */
  async openEvents(signal: AbortSignal): Promise<Response> {
    await this.verify();
    let res: Response;
    try {
      res = await this.fetcher(`${baseUrl(this.connection.port)}/events`, {
        headers: { ...headersOf({ token: this.connection.token }), Accept: "text/event-stream" },
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        signal,
      });
    } catch {
      this.lastAnswer = null;
      throw new UnreachableError();
    }
    if (!res.ok) throw await errorOf(res);
    return res;
  }

  private view(name: string, query: { list?: string; completed?: boolean }): Promise<View> {
    const q = new URLSearchParams();
    if (query.list !== undefined) q.set("list", query.list);
    if (query.completed) q.set("completed", "true");
    const s = q.toString();
    return this.send(`/views/${name}${s ? `?${s}` : ""}`);
  }

  private async send<T>(path: string, o: Omit<RequestOptions, "token"> = {}): Promise<T> {
    await this.verify();
    try {
      const answer = await request<T>(this.fetcher, this.connection.port, path, { ...o, token: this.connection.token });
      this.lastAnswer = this.now();
      return answer;
    } catch (e) {
      if (!(e instanceof ApiError)) this.lastAnswer = null;
      throw e;
    }
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }

  /** Before the token is sent, make sure that the paired server is the one that listens on the port */
  private verify(): Promise<void> {
    if (this.lastAnswer !== null && this.now() - this.lastAnswer < (this.options.verifiedForMs ?? 30_000)) return Promise.resolve();
    this.locating ??= this.find().finally(() => (this.locating = null));
    return this.locating;
  }

  private async find(): Promise<void> {
    const r = await locate(this.connection, this.options);
    if (r.state === "unpaired") throw new ApiError("unauthorized", 401, "The app is not connected any more");
    if (r.state === "unreachable") throw new UnreachableError();
    this.lastAnswer = this.now();
    if (r.port !== this.connection.port) this.update({ port: r.port });
  }

  private update(changes: Partial<Connection>) {
    this.connection = { ...this.connection, ...changes };
    this.options.onConnectionChange?.(this.connection);
  }
}
