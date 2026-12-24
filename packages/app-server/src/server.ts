// The HTTP server on 127.0.0.1 that apps talk to: starting and stopping, reading requests, sending answers and open change
// streams. What it answers comes from `AppApi`.
import type { IncomingMessage, Server, ServerResponse } from "http";
import { API_VERSION, ERROR_STATUS, HEARTBEAT_MS, LIMITS, type StreamEvent } from "@quiet-tasks/app-client";
import { bearerToken, senderOrigin } from "./guard";
import { Refusal } from "@quiet-tasks/app-client/refusal";

export interface AppRequest {
  method: string;
  /** The parts of the path after the version, decoded */
  path: string[];
  query: URLSearchParams;
  /** The origin of the browser extension that sent it, if it said so */
  origin: string | null;
  token: string | null;
  /** The `Idempotency-Key` */
  key: string | null;
  port: number;
  /** Read the JSON body; undefined if it is empty and may be */
  body(mayBeEmpty?: boolean): Promise<unknown>;
}

export type AppReply =
  | { status: number; body?: unknown }
  /** Keep the response open as a change stream of this app, which starts with `first` */
  | { stream: string; first: StreamEvent };

export type ServerState = { kind: "off" } | { kind: "starting" } | { kind: "running"; port: number } | { kind: "failed"; reason: "ports-taken" | "error" };

export interface ServerOptions {
  http: Pick<typeof import("http"), "createServer">;
  /** Tried in this order: each open vault needs a port of its own */
  ports: readonly number[];
  answer(request: AppRequest): Promise<AppReply>;
  onState?(state: ServerState): void;
}

/** A stream whose client has this much unread is closed; the client connects again */
const MAX_UNREAD_BYTES = 64 * 1024;

const HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

const sse = (e: StreamEvent) => `event: ${e.event}\ndata: ${JSON.stringify(e.data)}\n\n`;

// @tg: implements:: [[openspec:external-apps#Local server for apps]]
// @tg: implements:: [[openspec:external-apps#Server ports]]
// @tg: implements:: [[openspec:external-apps#Stability of the interface]]
// @tg: implements:: [[decisions#Own local server for external apps]]
export class LocalServer {
  private current: ServerState = { kind: "off" };
  private server: Server | null = null;
  /** The open streams with their app, the oldest first */
  private streams = new Map<ServerResponse, string>();
  private heartbeat: ReturnType<typeof setInterval> | null = null;
  /** Raised by every start and stop, so that a start overtaken by a stop gives up its port */
  private run = 0;

  constructor(private opts: ServerOptions) {}

  get state(): ServerState {
    return this.current;
  }

  get streamCount(): number {
    return this.streams.size;
  }

  /** Listen on the first free port. Resolves once it listens or failed; see `state` */
  async start(): Promise<void> {
    if (this.current.kind === "starting" || this.current.kind === "running") return;
    const run = ++this.run;
    this.setState({ kind: "starting" });
    for (const port of this.opts.ports) {
      const server = this.opts.http.createServer((req, res) => void this.handle(port, req, res));
      const error = await new Promise<NodeJS.ErrnoException | null>((resolve) => {
        server.once("error", resolve);
        server.listen(port, "127.0.0.1", () => resolve(null));
      });
      if (run !== this.run) {
        if (!error) server.close();
        return;
      }
      if (!error) {
        server.on("error", (e) => console.error("[Quiet Tasks] Local server:", e));
        this.server = server;
        this.heartbeat = setInterval(() => this.write(": \n\n"), HEARTBEAT_MS);
        this.setState({ kind: "running", port });
        return;
      }
      // EACCES: Windows reserves ranges of ports
      if (error.code !== "EADDRINUSE" && error.code !== "EACCES") {
        console.error("[Quiet Tasks] The local server could not start:", error);
        this.setState({ kind: "failed", reason: "error" });
        return;
      }
    }
    this.setState({ kind: "failed", reason: "ports-taken" });
  }

  /** Stop at once: open streams end, and the port is free again */
  stop() {
    this.run++;
    if (this.heartbeat !== null) clearInterval(this.heartbeat);
    this.heartbeat = null;
    for (const res of this.streams.keys()) res.end();
    this.streams.clear();
    // `close` alone waits for open connections
    this.server?.close();
    this.server?.closeAllConnections?.();
    this.server = null;
    this.setState({ kind: "off" });
  }

  /** Send an event to every open stream */
  broadcast(event: StreamEvent) {
    this.write(sse(event));
  }

  /** End the streams of an app that was disconnected */
  disconnect(appId: string) {
    for (const [res, id] of this.streams) if (id === appId) this.endStream(res);
  }

  private write(text: string) {
    for (const res of this.streams.keys()) {
      if (res.writableLength > MAX_UNREAD_BYTES) {
        this.streams.delete(res);
        res.destroy();
      } else res.write(text);
    }
  }

  private endStream(res: ServerResponse) {
    this.streams.delete(res);
    res.end();
  }

  private setState(state: ServerState) {
    if (state.kind === "off" && this.current.kind === "off") return;
    this.current = state;
    this.opts.onState?.(state);
  }

  private async handle(port: number, req: IncomingMessage, res: ServerResponse) {
    // A connection lost while answering
    req.on("error", () => {});
    res.on("error", () => {});
    try {
      const reply = await this.opts.answer(readRequest(port, req));
      if ("stream" in reply) this.openStream(res, reply.stream, reply.first);
      else this.reply(res, reply.status, reply.body);
    } catch (e) {
      if (res.headersSent) return void res.destroy();
      if (!(e instanceof Refusal)) console.error("[Quiet Tasks] A request of an app failed:", e);
      const { code, message, retryAfter } = e instanceof Refusal ? e : new Refusal("internal", "Quiet Tasks failed to answer; the developer console has the details");
      if (retryAfter) res.setHeader("Retry-After", String(retryAfter));
      // The rest of a refused body is not read
      if (!req.complete) res.setHeader("Connection", "close");
      this.reply(res, ERROR_STATUS[code], { error: { code, message } });
    }
  }

  // @tg: implements:: [[openspec:external-apps#Change stream for apps]]
  private openStream(res: ServerResponse, app: string, first: StreamEvent) {
    // The client is gone already, or the server was stopped meanwhile
    if (res.destroyed || this.current.kind !== "running") return void res.destroy();
    const mine = [...this.streams].filter(([, id]) => id === app).map(([r]) => r);
    if (mine.length >= LIMITS.streams) this.endStream(mine[0]);
    res.writeHead(200, { ...HEADERS, "Content-Type": "text/event-stream; charset=utf-8" });
    res.on("close", () => this.streams.delete(res));
    this.streams.set(res, app);
    res.write(sse(first));
  }

  private reply(res: ServerResponse, status: number, body?: unknown) {
    if (body === undefined) return void res.writeHead(status, HEADERS).end();
    res.writeHead(status, { ...HEADERS, "Content-Type": "application/json; charset=utf-8" }).end(JSON.stringify(body));
  }
}

/** The parts of a request, or a refusal of one that may come from a web page or has an unknown version */
function readRequest(port: number, req: IncomingMessage): AppRequest {
  // Before anything else is looked at
  const origin = senderOrigin(req.headers, port);
  let path: string[];
  let query: URLSearchParams;
  try {
    const url = new URL(`http://127.0.0.1${req.url}`);
    path = url.pathname.split("/").slice(1).map(decodeURIComponent);
    query = url.searchParams;
  } catch {
    throw new Refusal("not-found", "Unknown path");
  }
  if (path.shift() !== `v${API_VERSION}`) throw new Refusal("not-found", "Unknown path");
  const key = req.headers["idempotency-key"];
  return { method: req.method ?? "", path, query, origin, token: bearerToken(req.headers), key: typeof key === "string" ? key : null, port, body: (mayBeEmpty) => readJson(req, mayBeEmpty) };
}

// @tg: implements:: [[openspec:external-apps#Text and links from apps]]
async function readJson(req: IncomingMessage, mayBeEmpty = false): Promise<unknown> {
  const type = (req.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
  const length = Number(req.headers["content-length"] ?? 0);
  const empty = !length && req.headers["transfer-encoding"] === undefined;
  if (mayBeEmpty && empty) return undefined;
  // A web page cannot declare JSON without asking first (a CORS preflight)
  if (type !== "application/json") throw new Refusal("unsupported-media-type", "Send application/json");
  if (length > LIMITS.body) throw new Refusal("too-large", "The body is too large");
  const text = await readText(req);
  try {
    return JSON.parse(text);
  } catch {
    throw new Refusal("invalid", "The body is not JSON");
  }
}

function readText(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size <= LIMITS.body) return void chunks.push(chunk);
      // The rest is read and dropped until the answer is sent, so that the client gets to see it
      reject(new Refusal("too-large", "The body is too large"));
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("close", () => reject(new Refusal("invalid", "The connection was closed")));
  });
}
