// The server with Node's own http module and real connections on 127.0.0.1
import * as http from "node:http";
import * as net from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HEARTBEAT_MS, LIMITS } from "@quiet-tasks/app-client";
import { Refusal } from "#obsidian-plugin/features/external-apps/refusal";
import { LocalServer, type AppReply, type AppRequest, type ServerState } from "#obsidian-plugin/features/external-apps/server";

const READY = { event: "ready", data: { revision: "r", today: "2026-03-01" } } as const;
const change = (revision: string) => ({ event: "change", data: { revision } }) as const;

async function answer(r: AppRequest): Promise<AppReply> {
  switch (r.path[0]) {
    case "hello": return { status: 200, body: { hello: true } };
    case "echo": return { status: 200, body: { body: await r.body(), path: r.path, q: r.query.get("q"), token: r.token, key: r.key } };
    case "maybe": return { status: 200, body: { body: (await r.body(true)) ?? "none" } };
    case "empty": return { status: 204 };
    case "busy": throw new Refusal("too-many", "Later", 7);
    case "broken": throw new Error("secret detail");
    case "events": return { stream: r.token!, first: READY };
    default: throw new Refusal("not-found", "Unknown path");
  }
}

/** Free ports, found by listening on them */
async function freePorts(n: number): Promise<number[]> {
  const servers = await Promise.all(Array.from({ length: n }, () => listen(0)));
  const ports = servers.map((s) => (s.address() as net.AddressInfo).port);
  await Promise.all(servers.map((s) => new Promise((r) => s.close(r))));
  return ports;
}
const listen = (port: number) => new Promise<net.Server>((resolve) => {
  const s = net.createServer().listen(port, "127.0.0.1", () => resolve(s));
});

interface Answer { status: number; headers: http.IncomingHttpHeaders; text: string }
function request(port: number, method: string, path: string, headers: http.OutgoingHttpHeaders = {}, body?: string): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, method, path: `/v1${path}`, headers, agent: false }, (res) => {
      let text = "";
      res.setEncoding("utf8").on("data", (c) => (text += c)).on("end", () => resolve({ status: res.statusCode!, headers: res.headers, text }));
    });
    req.on("error", reject);
    req.end(body);
  });
}
/** Open the change stream; `text` grows with what arrives */
function stream(port: number, token = "ta") {
  const s = { text: "", status: 0, ended: false, req: null as unknown as http.ClientRequest };
  return new Promise<typeof s>((resolve, reject) => {
    s.req = http.get({ host: "127.0.0.1", port, path: "/v1/events", headers: { authorization: `Bearer ${token}` }, agent: false }, (res) => {
      s.status = res.statusCode!;
      res.setEncoding("utf8").on("data", (c) => (s.text += c)).on("close", () => (s.ended = true)).on("error", () => {});
      resolve(s);
    });
    s.req.on("error", reject);
  });
}

const auth = { authorization: "Bearer ta" };
const json = { ...auth, "content-type": "application/json" };
let ports: number[];
let servers: LocalServer[];
let states: ServerState[];
const make = (opts: Partial<ConstructorParameters<typeof LocalServer>[0]> = {}) => {
  const s = new LocalServer({ http, ports, answer, onState: (x) => states.push(x), ...opts });
  servers.push(s);
  return s;
};

beforeEach(async () => {
  ports = await freePorts(2);
  servers = [];
  states = [];
});
afterEach(() => {
  servers.forEach((s) => s.stop());
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("starting and stopping", () => {
  it("listens on the first port and frees it when stopped", async () => {
    const s = make();
    await s.start();
    expect(s.state).toEqual({ kind: "running", port: ports[0] });
    s.stop();
    expect(states.map((x) => x.kind)).toEqual(["starting", "running", "off"]);
    await expect(request(ports[0], "GET", "/hello")).rejects.toMatchObject({ code: "ECONNREFUSED" });
    await s.start();
    expect(s.state).toEqual({ kind: "running", port: ports[0] });
  });

  it("takes the next port when another vault has the first, and says when none is left", async () => {
    const [a, b, c] = [make(), make(), make()];
    await a.start();
    await b.start();
    await c.start();
    expect(b.state).toEqual({ kind: "running", port: ports[1] });
    expect(c.state).toEqual({ kind: "failed", reason: "ports-taken" });
    a.stop();
    await c.start();
    expect(c.state).toEqual({ kind: "running", port: ports[0] });
  });

  it("gives up the port when stopped while starting", async () => {
    const s = make();
    const starting = s.start();
    s.stop();
    await starting;
    expect(s.state).toEqual({ kind: "off" });
    await vi.waitFor(async () => (await listen(ports[0])).close());
  });

  it("starts once when asked twice", async () => {
    const s = make();
    await Promise.all([s.start(), s.start()]);
    expect(states.map((x) => x.kind)).toEqual(["starting", "running"]);
  });
});

describe("answering requests", () => {
  let port: number;
  beforeEach(async () => {
    await make().start();
    port = ports[0];
  });

  it("passes on what a request says", async () => {
    const r = await request(port, "POST", "/echo/a%20b?q=1", { ...json, "idempotency-key": "k" }, '{"a":"ü"}');
    expect(r.status).toBe(200);
    expect(JSON.parse(r.text)).toEqual({ body: { a: "ü" }, path: ["echo", "a b"], q: "1", token: "ta", key: "k" });
    expect(r.headers).toMatchObject({ "cache-control": "no-store", "content-type": "application/json; charset=utf-8", "x-content-type-options": "nosniff" });
    expect(await request(port, "POST", "/empty", auth)).toMatchObject({ status: 204, text: "" });
    expect((await request(port, "GET", "/%zz")).status).toBe(404);
  });

  it("refuses foreign hosts and web pages, and allows no page to read", async () => {
    expect((await request(port, "GET", "/hello", { host: "evil.example" })).status).toBe(403);
    const r = await request(port, "OPTIONS", "/echo", { origin: "https://example.com", "access-control-request-method": "POST" });
    expect(r.status).toBe(403);
    expect(Object.keys(r.headers).filter((h) => h.startsWith("access-control"))).toEqual([]);
  });

  it("refuses broken, undeclared and too large bodies, also without a declared length", async () => {
    const codeOf = (r: Answer) => [r.status, JSON.parse(r.text).error.code];
    expect(codeOf(await request(port, "POST", "/echo", json, "{"))).toEqual([400, "invalid"]);
    expect(codeOf(await request(port, "POST", "/echo", { ...json, "content-type": "text/plain" }, "{}"))).toEqual([415, "unsupported-media-type"]);
    expect(codeOf(await request(port, "POST", "/echo", auth))).toEqual([415, "unsupported-media-type"]);
    expect(JSON.parse((await request(port, "POST", "/maybe", auth)).text)).toEqual({ body: "none" });
    const big = JSON.stringify("x".repeat(LIMITS.body));
    expect(codeOf(await request(port, "POST", "/echo", { ...json, "transfer-encoding": "chunked" }, big))).toEqual([413, "too-large"]);
    expect(codeOf(await request(port, "POST", "/echo", { ...json, "content-length": big.length }, big))).toEqual([413, "too-large"]);
    expect((await request(port, "GET", "/hello")).status).toBe(200);
  });

  it("says when to try again", async () => {
    expect(await request(port, "GET", "/busy")).toMatchObject({ status: 429, headers: { "retry-after": "7" } });
  });

  it("answers 500 without details when a request fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await request(port, "GET", "/broken", auth);
    expect([r.status, JSON.parse(r.text).error.code]).toEqual([500, "internal"]);
    expect(r.text).not.toContain("secret");
    expect(log).toHaveBeenCalledOnce();
  });
});

describe("change streams", () => {
  const FIRST = `event: ready\ndata: ${JSON.stringify(READY.data)}\n\n`;

  it("sends events to every open stream and ends them when stopped", async () => {
    const s = make();
    await s.start();
    const [a, b] = [await stream(ports[0]), await stream(ports[0], "tb")];
    s.broadcast(change("1"));
    for (const x of [a, b]) await vi.waitFor(() => expect(x.text).toBe(`${FIRST}event: change\ndata: {"revision":"1"}\n\n`));
    s.stop();
    for (const x of [a, b]) await vi.waitFor(() => expect(x.ended).toBe(true));
  });

  it("ends only the streams of a disconnected app", async () => {
    const s = make();
    await s.start();
    const [a, b] = [await stream(ports[0]), await stream(ports[0], "tb")];
    s.disconnect("ta");
    await vi.waitFor(() => expect(a.ended).toBe(true));
    s.broadcast(change("2"));
    await vi.waitFor(() => expect(b.text).toContain("event: change"));
    expect(b.ended).toBe(false);
  });

  it("ends the oldest stream of an app when it opens a fifth", async () => {
    const s = make();
    await s.start();
    const other = await stream(ports[0], "tb");
    const open = [];
    for (let i = 0; i <= LIMITS.streams; i++) open.push(await stream(ports[0]));
    await vi.waitFor(() => expect(open.map((x) => x.ended)).toEqual([true, false, false, false, false]));
    expect(other.ended).toBe(false);
    open[1].req.destroy();
    await vi.waitFor(() => expect(s.streamCount).toBe(LIMITS.streams));
  });

  it("sends a heartbeat and stops it with the server", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const s = make();
    await s.start();
    const a = await stream(ports[0]);
    vi.advanceTimersByTime(HEARTBEAT_MS);
    await vi.waitFor(() => expect(a.text).toBe(`${FIRST}: \n\n`));
    s.stop();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("drops a client that does not read", async () => {
    const s = make();
    await s.start();
    const a = await stream(ports[0]);
    a.req.socket!.pause();
    const chunk = "x".repeat(1024 * 1024);
    await vi.waitFor(() => {
      s.broadcast(change(chunk));
      expect((s as unknown as { streams: Map<unknown, unknown> }).streams.size).toBe(0);
    });
  });
});
