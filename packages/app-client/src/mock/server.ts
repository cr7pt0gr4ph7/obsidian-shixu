// A stand-in for the server of the plugin, to develop and test clients without Obsidian. It follows the contract with its
// security rules; tasks, dialogs and the question while pairing are only imitated and are answered through its methods.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import {
  API_VERSION,
  ERROR_STATUS,
  HEARTBEAT_MS,
  LIMITS,
  PAIRING_TIMEOUT_MS,
  PORTS,
  SERVICE_NAME,
  type Capability,
  type CaptureState,
  type PairingApproved,
  type PairingState,
  type StreamEvent,
} from "#app-client/contract";
import { serverProof } from "#app-client/proof";
import { readCapture, readNewTask, readOpen, readPairing, type Capture } from "#app-client/mock/input";
import { Refusal } from "#app-client/mock/refusal";
import { MockTasks, readQuickAdd } from "#app-client/mock/tasks";

const CAPABILITIES: Capability[] = ["captures", "tasks", "views", "undo", "open", "events"];
const EXTENSION_ORIGIN = /^(?:chrome|moz)-extension:\/\/[a-z0-9-]+$/i;
/** The sections `POST /v1/open` knows here; the plugin knows all of its own */
const SECTIONS = ["all", "day", "week", "month", "matrix", "unscheduled", "goals"];

export interface MockApp {
  id: string;
  name: string;
  kind: string;
  tokenHash: string;
  /** The extension that paired; requests from another extension are refused */
  origin: string | null;
}

interface Pairing {
  id: string;
  name: string;
  kind: string;
  code: string;
  origin: string | null;
  expires: number;
  state: "pending" | "approved" | "denied" | "expired";
  approved?: PairingApproved;
}

export interface QueuedCapture extends Capture {
  id: string;
}

export interface MockOptions {
  /** Default: the first free one of the plugin's ports; 0 for any free port */
  port?: number;
  vault?: { id: string; name: string };
  /** Answer a pairing request after so many milliseconds; default: wait for `approvePairing` or `denyPairing` */
  autoApproveMs?: number;
  /** The plugin's current day; default: today */
  today?: () => string;
  /** Whether Obsidian's window comes to the front when asked */
  focused?: boolean;
  /** Told about requests and what Obsidian would show */
  log?: (line: string) => void;
  heartbeatMs?: number;
  pairingTimeoutMs?: number;
  /** Refuse new pairing requests for so long after a "Deny" */
  denyPauseMs?: number;
}

const sha256 = (s: string | Buffer) => createHash("sha256").update(s).digest("hex");
const id = (bytes = 16) => randomBytes(bytes).toString("hex");
const localDay = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

export class MockServer {
  readonly server = id();
  readonly vault: { id: string; name: string };
  readonly tasks: MockTasks;
  /** The captures whose dialog is open (the first) or waiting */
  captures: QueuedCapture[] = [];
  apps: MockApp[] = [];
  /** What `POST /v1/open` was asked to show */
  opened: unknown[] = [];
  port = 0;
  private readonly o: MockOptions;
  private http: Server | null = null;
  private pairing: Pairing | null = null;
  private deniedUntil = 0;
  private revision = 1;
  private readonly run = id(4);
  private streams: { app: string; res: ServerResponse }[] = [];
  private readonly keys = new Map<string, { hash: string; replay: () => unknown }>();
  private heartbeat: ReturnType<typeof setInterval> | undefined;

  constructor(options: MockOptions = {}) {
    this.o = options;
    this.vault = options.vault ?? { id: "0123456789abcdef", name: "Mock vault" };
    this.tasks = new MockTasks(() => this.today());
  }

  today(): string {
    return (this.o.today ?? localDay)();
  }

  get openUrl(): string {
    return `obsidian://open?vault=${encodeURIComponent(this.vault.id)}`;
  }

  /** Start listening; after `stop` on the same port again */
  async start(): Promise<this> {
    const ports = this.port ? [this.port] : this.o.port !== undefined ? [this.o.port] : PORTS;
    for (const port of ports) {
      const server = createServer((req, res) => void this.handle(req, res));
      try {
        await new Promise<void>((done, fail) => server.once("error", fail).listen(port, "127.0.0.1", done));
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "EADDRINUSE") continue;
        throw e;
      }
      this.http = server;
      this.port = (server.address() as AddressInfo).port;
      this.heartbeat = setInterval(() => this.streams.forEach((s) => s.res.write(": \n\n")), this.o.heartbeatMs ?? HEARTBEAT_MS);
      return this;
    }
    throw new Error("No free port");
  }

  /** As when Obsidian is closed */
  async stop(): Promise<void> {
    const server = this.http;
    this.http = null;
    clearInterval(this.heartbeat);
    this.streams = [];
    if (!server) return;
    await new Promise((done) => {
      server.close(done);
      server.closeAllConnections();
    });
  }

  /** The question that Obsidian shows now */
  get question(): { name: string; code: string } | null {
    const p = this.pendingPairing();
    return p && { name: p.name, code: p.code };
  }

  approvePairing(): void {
    const p = this.pendingPairing();
    if (!p) throw new Error("Nothing asks to be connected");
    const token = randomBytes(32).toString("base64url");
    const app: MockApp = { id: id(), name: p.name, kind: p.kind, tokenHash: sha256(token), origin: p.origin };
    this.apps.push(app);
    p.state = "approved";
    p.approved = { state: "approved", app: { id: app.id, name: app.name }, token, vault: this.vault, openUrl: this.openUrl };
    this.log(`Connected "${app.name}"`);
  }

  denyPairing(): void {
    const p = this.pendingPairing();
    if (!p) throw new Error("Nothing asks to be connected");
    p.state = "denied";
    this.deniedUntil = Date.now() + (this.o.denyPauseMs ?? 60_000);
    this.log(`Refused "${p.name}"`);
  }

  /** As "Disconnect" in the settings; without an id for every app */
  revoke(appId?: string): void {
    const gone = this.apps.filter((a) => appId === undefined || a.id === appId).map((a) => a.id);
    this.apps = this.apps.filter((a) => !gone.includes(a.id));
    this.streams = this.streams.filter((s) => {
      if (!gone.includes(s.app)) return true;
      s.res.end();
      return false;
    });
  }

  /** Close the dialog that is open, creating its task or not; the next one opens */
  closeCapture(create = true): void {
    const c = this.captures.shift();
    if (!c) return;
    if (create) {
      const known = c.list !== null && this.tasks.lists.some((l) => l.name === c.list);
      const title = c.text || c.links[0].label;
      this.tasks.add({ ...toFields(c.literal ? { title, tags: [] } : readQuickAdd(title, this.today())), note: c.note, links: c.links }, known ? c.list : null);
      this.changed();
    }
    if (this.captures.length) this.log(`Dialog "New task (1 of ${this.captures.length})": ${this.captures[0].text}`);
  }

  /** Tell the clients that something has changed; for changes made to `tasks` directly */
  changed(): void {
    this.revision++;
    this.send({ event: "change", data: { revision: this.revisionId } });
  }

  /** Tell the clients that a new day has begun */
  newDay(): void {
    this.revision++;
    this.send({ event: "day", data: { revision: this.revisionId, today: this.today() } });
  }

  get streamCount(): number {
    return this.streams.length;
  }

  private get revisionId(): string {
    return `${this.run}-${this.revision}`;
  }

  private log(line: string) {
    this.o.log?.(line);
  }

  private send(e: StreamEvent, to = this.streams) {
    for (const { res } of to) res.write(`event: ${e.event}\ndata: ${JSON.stringify(e.data)}\n\n`);
  }

  private pendingPairing(): Pairing | null {
    if (this.pairing?.state === "pending" && this.pairing.expires <= Date.now()) this.pairing.state = "expired";
    return this.pairing?.state === "pending" ? this.pairing : null;
  }

  private async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      const [status, body] = await this.answer(req, res);
      if (status) this.reply(res, status, body);
      this.log(`${req.method} ${req.url} ${status || 200}`);
    } catch (e) {
      const r = e instanceof Refusal ? e : new Refusal("internal", String(e));
      const headers: Record<string, string> = r.retryAfter ? { "Retry-After": String(r.retryAfter) } : {};
      // What is left of the body is not read
      if (!req.complete) headers.Connection = "close";
      this.reply(res, ERROR_STATUS[r.code], { error: { code: r.code, message: r.message } }, headers);
      this.log(`${req.method} ${req.url} ${ERROR_STATUS[r.code]} ${r.code}: ${r.message}`);
    }
  }

  private reply(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
    const common = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers };
    if (status === 204) res.writeHead(204, common).end();
    else res.writeHead(status, { ...common, "Content-Type": "application/json; charset=utf-8" }).end(JSON.stringify(body));
  }

  /** The status and body of the answer; status 0 for a stream, which has been started */
  private async answer(req: IncomingMessage, res: ServerResponse): Promise<[number, unknown?]> {
    const origin = this.checkSender(req);
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const parts = url.pathname.split("/").slice(1).map(decode);
    if (parts.shift() !== `v${API_VERSION}`) throw new Refusal("not-found", "Unknown path");
    const route = parts.join("/");
    const method = (...allowed: string[]) => {
      if (!allowed.includes(req.method ?? "")) throw new Refusal("method-not-allowed", `Use ${allowed.join(" or ")}`);
    };

    if (route === "hello") {
      method("GET");
      const app = this.apps.find((a) => a.id === url.searchParams.get("app"));
      const nonce = url.searchParams.get("nonce");
      const proof = app && nonce && nonce.length <= LIMITS.key ? await serverProof(app.tokenHash, nonce, this.port) : undefined;
      return [200, { service: SERVICE_NAME, versions: [API_VERSION], server: this.server, ...(proof ? { proof } : {}) }];
    }
    if (route === "pairing") {
      method("POST");
      return [202, this.startPairing(readPairing(json(await body(req))), origin)];
    }
    if (parts[0] === "pairing" && parts.length === 2) {
      method("GET", "DELETE");
      const p = this.pairing;
      this.pendingPairing();
      if (!p || p.id !== parts[1]) throw new Refusal("not-found", "No such request");
      if (req.method === "DELETE") {
        if (p.state === "pending") this.pairing = null;
        return [204];
      }
      const state: PairingState = p.approved ?? { state: p.state as "pending" };
      return [200, state];
    }

    const app = this.authenticate(req, origin);
    // The token was received, so it need not be handed out again
    if (this.pairing?.approved?.app.id === app.id) this.pairing = null;

    if (route === "info") {
      method("GET");
      const info = { api: { version: API_VERSION, capabilities: CAPABILITIES }, plugin: { version: "0.0.0-mock" }, vault: this.vault };
      return [200, { ...info, app: { id: app.id, name: app.name }, today: this.today(), openUrl: this.openUrl }];
    }
    if (route === "app") {
      method("DELETE");
      this.revoke(app.id);
      return [204];
    }
    if (route === "lists") {
      method("GET");
      return [200, { lists: this.tasks.listEntries(), defaultList: this.tasks.lists[0]?.name ?? null }];
    }
    if (parts[0] === "views" && ["today", "overdue", "list"].includes(parts[1]) && parts.length === 2) {
      method("GET");
      const list = parts[1] === "list" ? url.searchParams.get("list") : null;
      if (parts[1] === "list" && list === null) throw new Refusal("invalid", '"list" is missing');
      const view = this.tasks.view(parts[1], list, url.searchParams.get("completed") === "true");
      return [200, { view: parts[1], ...view, revision: this.revisionId }];
    }
    if (route === "captures") {
      method("POST");
      const raw = await body(req);
      const { answer, replayed } = this.once(app, req, raw, () => {
        const c: QueuedCapture = { ...readCapture(json(raw)), id: id() };
        if (this.captures.length >= LIMITS.captures) throw new Refusal("too-many", "Too many captures are waiting", 60);
        this.captures.push(c);
        if (this.captures.length === 1) this.log(`Dialog "New task": ${c.text}`);
        return () => ({ id: c.id, state: this.captureState(c) });
      });
      return [202, { capture: answer, ...this.focus(), replayed }];
    }
    if (route === "tasks") {
      method("POST");
      const raw = await body(req);
      const { answer, replayed } = this.once(app, req, raw, () => {
        const { text, typedOn, title, list, ...f } = readNewTask(json(raw));
        const q = text === undefined ? { title: title!, tags: [] } : readQuickAdd(text, typedOn ?? this.today());
        const task = this.tasks.add({ ...toFields({ ...f, ...q }), tags: [...new Set([...q.tags, ...f.tags])], links: f.links }, list ?? null);
        this.changed();
        return () => {
          try {
            const { l, t } = this.tasks.find(task.id);
            return this.tasks.wire(l, t);
          } catch {
            return null;
          }
        };
      });
      return [replayed ? 200 : 201, { task: answer, replayed }];
    }
    if (parts[0] === "tasks" && parts.length === 3 && ["complete", "reopen"].includes(parts[2])) {
      method("POST");
      const changed = this.tasks.setClosed(parts[1], parts[2] === "complete");
      if (changed.undo) this.changed();
      return [200, changed];
    }
    if (parts[0] === "undo" && parts.length === 2) {
      method("POST");
      this.tasks.takeBack(parts[1]);
      this.changed();
      return [200, { undone: true }];
    }
    if (route === "open") {
      method("POST");
      const raw = await body(req, true);
      const target = readOpen(raw.length ? json(raw) : {});
      if (target.task !== undefined) this.tasks.find(target.task);
      if (target.list !== undefined) this.tasks.list(target.list);
      if (target.section !== undefined && !SECTIONS.includes(target.section)) throw new Refusal("not-found", `No section "${target.section}"`);
      this.opened.push(target);
      return [200, this.focus()];
    }
    if (route === "events") {
      method("GET");
      this.startStream(app, res);
      return [0];
    }
    throw new Refusal("not-found", "Unknown path");
  }

  /** Refuse what a web page could send, before anything else is looked at. Returns the origin of an extension */
  private checkSender(req: IncomingMessage): string | null {
    if (req.headers.host !== `127.0.0.1:${this.port}`) throw new Refusal("forbidden", "Wrong Host");
    // Extensions send "none" (Chrome) or "same-origin" (Thunderbird); this server has no pages that could send the latter
    const site = req.headers["sec-fetch-site"];
    if (site !== undefined && site !== "none" && site !== "same-origin") throw new Refusal("forbidden", "Web pages have no access");
    const origin = req.headers.origin;
    if (origin !== undefined && !EXTENSION_ORIGIN.test(origin)) throw new Refusal("forbidden", "Web pages have no access");
    return origin ?? null;
  }

  private authenticate(req: IncomingMessage, origin: string | null): MockApp {
    const token = /^Bearer ([\w-]{1,200})$/.exec(req.headers.authorization ?? "")?.[1];
    const hash = Buffer.from(sha256(token ?? ""));
    const app = token && this.apps.find((a) => timingSafeEqual(Buffer.from(a.tokenHash), hash));
    if (!app) throw new Refusal("unauthorized", "Unknown token");
    if (origin && origin !== app.origin) throw new Refusal("forbidden", "The token belongs to another app");
    return app;
  }

  private startPairing(r: ReturnType<typeof readPairing>, origin: string | null) {
    const pending = this.pendingPairing();
    if (pending) throw new Refusal("too-many", "Another app is asking", Math.ceil((pending.expires - Date.now()) / 1000));
    if (this.deniedUntil > Date.now()) throw new Refusal("too-many", "The last request was refused", Math.ceil((this.deniedUntil - Date.now()) / 1000));
    const ms = this.o.pairingTimeoutMs ?? PAIRING_TIMEOUT_MS;
    const p: Pairing = { id: id(), name: r.app.name, kind: r.app.kind, code: r.code, origin, expires: Date.now() + ms, state: "pending" };
    this.pairing = p;
    this.log(`Dialog: allow "${p.name}" to use the tasks of "${this.vault.name}"? Code ${p.code}`);
    if (this.o.autoApproveMs !== undefined) setTimeout(() => this.pendingPairing() === p && this.approvePairing(), this.o.autoApproveMs);
    return { id: p.id, expiresIn: Math.ceil(ms / 1000) };
  }

  /** Do something once per key of an app; a repeated request gets what became of the first. Errors are not remembered */
  private once<T>(app: MockApp, req: IncomingMessage, raw: Buffer, act: () => () => T): { answer: T; replayed: boolean } {
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || !key || key.length > LIMITS.key) throw new Refusal("invalid", "Idempotency-Key is missing or too long");
    const name = `${app.id} ${req.url} ${key}`;
    const before = this.keys.get(name);
    const hash = sha256(canonical(json(raw)));
    if (before && before.hash !== hash) throw new Refusal("idempotency-conflict", "The key was used for another request");
    if (before) return { answer: before.replay() as T, replayed: true };
    const replay = act();
    this.keys.set(name, { hash, replay });
    return { answer: replay(), replayed: false };
  }

  private captureState(c: QueuedCapture): CaptureState {
    const i = this.captures.indexOf(c);
    return i < 0 ? "done" : i === 0 ? "open" : "waiting";
  }

  private focus() {
    return { focused: this.o.focused ?? true, openUrl: this.openUrl };
  }

  private startStream(app: MockApp, res: ServerResponse) {
    const mine = this.streams.filter((s) => s.app === app.id);
    if (mine.length >= LIMITS.streams) mine[0].res.end();
    const stream = { app: app.id, res };
    res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    res.on("close", () => (this.streams = this.streams.filter((s) => s !== stream)));
    this.streams.push(stream);
    this.send({ event: "ready", data: { revision: this.revisionId, today: this.today() } }, [stream]);
  }
}

/** The fields of a new task with null for those not given */
function toFields(f: { title: string } & Partial<Record<"date" | "startDate" | "deadline" | "time" | "repeat" | "note", string>> & { important?: boolean; urgent?: boolean; tags?: string[] }) {
  return {
    title: f.title,
    date: f.date ?? null,
    startDate: f.startDate ?? null,
    deadline: f.deadline ?? null,
    time: f.time ?? null,
    repeat: f.repeat ?? null,
    important: f.important ?? false,
    urgent: f.urgent ?? false,
    tags: f.tags ?? [],
    note: f.note ?? "",
  };
}

function decode(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    throw new Refusal("not-found", "Unknown path");
  }
}

async function body(req: IncomingMessage, mayBeEmpty = false): Promise<Buffer> {
  const type = (req.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
  const empty = !Number(req.headers["content-length"]) && req.headers["transfer-encoding"] === undefined;
  if (type !== "application/json" && !(mayBeEmpty && empty)) throw new Refusal("unsupported-media-type", "Send application/json");
  if (Number(req.headers["content-length"]) > LIMITS.body) throw new Refusal("too-large", "The body is too large");
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > LIMITS.body) throw new Refusal("too-large", "The body is too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** JSON text that does not depend on the order of the fields, which browsers change when they store an object */
function canonical(x: unknown): string {
  return JSON.stringify(x, (_key, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
}

function json(raw: Buffer): unknown {
  try {
    return JSON.parse(raw.toString("utf8"));
  } catch {
    throw new Refusal("invalid", "The body is not JSON");
  }
}
