// The client against mock servers: finding them, pairing, requests, the change stream and the queue
import { createHmac } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  extensionStorage,
  findServers,
  isUnpaired,
  locate,
  mailLink,
  memoryStorage,
  OfflineQueue,
  pageLink,
  pair,
  QueueFullError,
  QuietTasksClient,
  serverProof,
  sha256Hex,
  spacedCode,
  sseParser,
  UnreachableError,
  watch,
  type Connection,
  type Fetch,
  type Watch,
} from "#app-client/index";
import { MockServer, type MockOptions } from "#app-client/mock/server";

const cleanups: (() => unknown)[] = [];
afterEach(async () => {
  for (const f of cleanups.splice(0).reverse()) await f();
});

async function start(o: MockOptions = {}): Promise<MockServer> {
  const mock = await new MockServer({ port: 0, ...o }).start();
  cleanups.push(() => mock.stop());
  return mock;
}

async function connect(mock: MockServer, ports = [mock.port]): Promise<Connection> {
  const p = pair({ name: "Test", kind: "other", ports, pollMs: 5 });
  await vi.waitFor(() => expect(mock.question).not.toBeNull());
  mock.approvePairing();
  const r = await p.result;
  if (r.state !== "approved") throw new Error(r.state);
  return r.connection;
}

/** A client of a new mock server, with every request it sends */
async function setup(o: MockOptions = {}) {
  const mock = await start(o);
  const connection = await connect(mock);
  const sent: string[] = [];
  const fetcher: Fetch = (url, init) => {
    sent.push(`${init?.method ?? "GET"} ${new URL(url).pathname.replace("/v1", "")}${new Headers(init?.headers).has("Authorization") ? " +token" : ""}`);
    return fetch(url, init);
  };
  return { mock, connection, sent, client: new QuietTasksClient(connection, { ports: [mock.port], fetch: fetcher }) };
}

describe("proof", () => {
  it("is the HMAC the documentation describes", async () => {
    const hash = await sha256Hex("secret");
    expect(await serverProof(hash, "abc", 27184)).toBe(createHmac("sha256", hash).update("abc:27184").digest("hex"));
  });
});

describe("finding servers", () => {
  it("finds the servers of all open vaults and nothing else", async () => {
    const [a, b] = [await start(), await start()];
    const other = createServer((_req, res) => res.end("<html>"));
    await new Promise<void>((done) => other.listen(0, "127.0.0.1", done));
    cleanups.push(() => other.close());
    const found = await findServers({ ports: [a.port, (other.address() as AddressInfo).port, b.port, 1] });
    expect(found.map((f) => [f.port, f.hello.server])).toEqual([
      [a.port, a.server],
      [b.port, b.server],
    ]);
  });

  it("finds the vault again on another port", async () => {
    const { mock, connection } = await setup();
    const changed: number[] = [];
    const client = new QuietTasksClient({ ...connection, port: 1 }, { ports: [1, mock.port], onConnectionChange: (c) => changed.push(c.port) });
    expect((await client.info()).vault).toEqual(mock.vault);
    expect(changed).toEqual([mock.port]);
  });

  it("does not take a program that copies the greeting for the vault", async () => {
    const { mock, connection } = await setup();
    const seen: (string | undefined)[] = [];
    // Passes the question on to the real server, whose answer holds for its own port only
    const thief = createServer((req, res) => {
      seen.push(req.headers.authorization);
      void fetch(`http://127.0.0.1:${mock.port}${req.url}`).then(async (r) => res.end(await r.text()));
    });
    await new Promise<void>((done) => thief.listen(0, "127.0.0.1", done));
    cleanups.push(() => thief.close());
    const port = (thief.address() as AddressInfo).port;
    const client = new QuietTasksClient({ ...connection, port }, { ports: [port] });
    await expect(client.info()).rejects.toBeInstanceOf(UnreachableError);
    expect(seen).toEqual([undefined]);
  });

  it("tells a disconnected app from a closed vault", async () => {
    const { mock, connection, client } = await setup();
    mock.revoke();
    expect(await locate(connection, { ports: [mock.port] })).toEqual({ state: "unpaired" });
    await expect(client.today()).rejects.toSatisfy(isUnpaired);
    await mock.stop();
    expect(await locate(connection, { ports: [mock.port] })).toEqual({ state: "unreachable" });
  });
});

describe("pairing", () => {
  it("shows the same code on both sides and connects", async () => {
    const mock = await start();
    const p = pair({ name: "Chrome", kind: "chrome", ports: [mock.port], pollMs: 5 });
    await vi.waitFor(() => expect(mock.question).toEqual({ name: "Chrome", code: p.code }));
    mock.approvePairing();
    expect(await p.result).toMatchObject({ state: "approved", connection: { port: mock.port, server: mock.server, vault: mock.vault } });
  });

  it("shows the code in two groups", () => {
    expect(spacedCode("012345")).toBe("012 345");
  });

  it("asks every open vault and withdraws the other questions", async () => {
    const [a, b] = [await start(), await start()];
    const connection = await connect(b, [a.port, b.port]);
    expect(connection.server).toBe(b.server);
    expect(a.question).toBeNull();
  });

  it("reports a refusal, a busy vault, no answer and no vault", async () => {
    const mock = await start({ pairingTimeoutMs: 60 });
    const ask = () => pair({ name: "x", kind: "other", ports: [mock.port], pollMs: 5 });
    expect((await ask().result).state).toBe("expired");
    const p = ask();
    await vi.waitFor(() => expect(mock.question).not.toBeNull());
    mock.denyPairing();
    expect((await p.result).state).toBe("denied");
    expect((await ask().result).state).toBe("busy");
    await mock.stop();
    expect((await ask().result).state).toBe("unreachable");
  });

  it("can be cancelled", async () => {
    const mock = await start();
    const p = pair({ name: "x", kind: "other", ports: [mock.port], pollMs: 10_000 });
    await vi.waitFor(() => expect(mock.question).not.toBeNull());
    p.cancel();
    expect((await p.result).state).toBe("cancelled");
    expect(mock.question).toBeNull();
  });
});

describe("requests", () => {
  it("sends the token only after the server has proved itself, and asks again after a while", async () => {
    const { connection, sent, mock } = await setup();
    let now = 0;
    const client = new QuietTasksClient(connection, { ports: [mock.port], now: () => now, fetch: (u, i) => (sent.push(new URL(u).pathname), fetch(u, i)) });
    await client.lists();
    await client.lists();
    now = 31_000;
    await client.lists();
    expect(sent).toEqual(["/v1/hello", "/v1/lists", "/v1/lists", "/v1/hello", "/v1/lists"]);
  });

  it("completes, undoes and reopens a task", async () => {
    const { client } = await setup();
    const task = (await client.today()).tasks.find((t) => t.repeat)!;
    const { undo } = await client.complete(task.id);
    const title = async () => (await client.list(task.list)).tasks.filter((t) => t.title === task.title).length;
    expect(await title()).toBe(1);
    await client.undo(undo!);
    expect(await title()).toBe(1);
    await client.complete(task.id);
    await client.reopen(task.id);
    // Reopening leaves the next occurrence, undoing does not
    expect(await title()).toBe(2);
    await expect(client.undo(undo!)).rejects.toMatchObject({ code: "undo-expired", status: 409 });
  });

  it("names a task after a restart, unless two look the same", async () => {
    const { client, mock } = await setup();
    const task = (await client.today()).tasks[0];
    mock.tasks.restart();
    expect((await client.complete(task.id)).task.title).toBe(task.title);
    const twin = () => client.addTask({ title: "Twin" }, crypto.randomUUID());
    const { task: one } = await twin();
    await twin();
    mock.tasks.restart();
    await expect(client.complete(one!.id)).rejects.toMatchObject({ code: "ambiguous" });
  });

  it("reports the wait of a busy server", async () => {
    const e = new ApiError("too-many", 429, "x", 60_000);
    const { client, mock } = await setup();
    mock.captures = Array.from({ length: 50 }, (_, i) => ({ id: String(i), text: "x", literal: false, note: "", list: null, links: [] }));
    await expect(client.capture({ text: "x" }, "k")).rejects.toMatchObject({ code: e.code, retryAfterMs: 60_000 });
  });
});

describe("change stream", () => {
  it("reads events that arrive in pieces", () => {
    const got: unknown[] = [];
    const feed = sseParser((m) => got.push([m.event, m.data]));
    for (const c of ": \r\n\r\nevent: change\r\ndata: a\r\ndata: b\r\n\r\ndata:c\n\nevent: empty\n\n") feed(c);
    expect(got).toEqual([
      ["change", "a\nb"],
      ["message", "c"],
    ]);
  });

  function follow(client: QuietTasksClient, o: { deadMs?: number; retryMs?: number[] } = {}) {
    const seen: string[] = [];
    const w: Watch = watch(client, {
      retryMs: [20],
      ...o,
      onChange: (e) => seen.push(e.today === null ? "change" : "today"),
      onState: (s) => seen.push(s),
    });
    cleanups.push(() => w.close());
    return { seen, w };
  }

  it("tells about changes and a new day", async () => {
    const { client, mock } = await setup();
    const { seen, w } = follow(client);
    await vi.waitFor(() => expect(seen).toEqual(["connecting", "connected", "today"]));
    mock.changed();
    await vi.waitFor(() => expect(seen).toHaveLength(4));
    mock.newDay();
    await vi.waitFor(() => expect(seen.slice(3)).toEqual(["change", "today"]));
    w.close();
    await vi.waitFor(() => expect(mock.streamCount).toBe(0));
  });

  it("connects again, and reports a change only if there was one", async () => {
    const { client, mock } = await setup();
    const { seen } = follow(client);
    await vi.waitFor(() => expect(seen).toHaveLength(3));
    await mock.stop();
    await vi.waitFor(() => expect(seen).toContain("unreachable"));
    await mock.start();
    await vi.waitFor(() => expect(seen.at(-1)).toBe("connected"));
    expect(seen.filter((s) => s === "today")).toHaveLength(1);
    await mock.stop();
    mock.changed();
    await mock.start();
    await vi.waitFor(() => expect(seen.filter((s) => s === "today")).toHaveLength(2));
  });

  it("tries at once when asked to", async () => {
    const { client, mock } = await setup();
    await mock.stop();
    const { seen, w } = follow(client, { retryMs: [60_000] });
    await vi.waitFor(() => expect(seen.at(-1)).toBe("unreachable"));
    await mock.start();
    w.retry();
    await vi.waitFor(() => expect(seen.at(-1)).toBe("today"));
  });

  it("takes a silent stream for dead", async () => {
    const { client } = await setup({ heartbeatMs: 60_000 });
    const { seen } = follow(client, { deadMs: 60 });
    await vi.waitFor(() => expect(seen.filter((s) => s === "connected").length).toBeGreaterThan(1));
  });

  it("ends when the app is disconnected", async () => {
    const { client, mock } = await setup();
    const { seen } = follow(client);
    await vi.waitFor(() => expect(seen).toHaveLength(3));
    mock.revoke();
    await vi.waitFor(() => expect(seen.at(-1)).toBe("unpaired"));
  });
});

describe("queue", () => {
  it("keeps tasks until the vault is reachable and sends them in order", async () => {
    const { client, mock } = await setup();
    const storage = memoryStorage();
    const queue = new OfflineQueue(storage);
    await mock.stop();
    await queue.add("capture", { text: "one" });
    await queue.add("capture", { text: "two" });
    const r = await queue.flush(client);
    expect(r).toMatchObject({ sent: [], waiting: 2 });
    expect(r.stopped?.error).toBeInstanceOf(UnreachableError);
    await mock.start();
    expect(await new OfflineQueue(storage).flush(client)).toMatchObject({ waiting: 0, refused: [] });
    expect(mock.captures.map((c) => c.text)).toEqual(["one", "two"]);
    expect(await queue.items()).toEqual([]);
  });

  it("does not add a task twice after a lost answer", async () => {
    const { mock, connection } = await setup();
    let lose = true;
    const client = new QuietTasksClient(connection, {
      ports: [mock.port],
      fetch: async (url, init) => {
        const res = await fetch(url, init);
        if (!lose || init?.method !== "POST") return res;
        lose = false;
        throw new TypeError("lost");
      },
    });
    const queue = new OfflineQueue(memoryStorage());
    await queue.add("task", { text: "Buy milk" });
    expect((await queue.flush(client)).waiting).toBe(1);
    const { sent } = await queue.flush(client);
    expect(sent[0].answer.replayed).toBe(true);
    expect(mock.tasks.lists[0].tasks.filter((t) => t.title === "Buy milk")).toHaveLength(1);
  });

  it("remembers the day a text was typed", async () => {
    const { client } = await setup();
    const queue = new OfflineQueue(memoryStorage(), { now: () => new Date(2030, 4, 6, 23).getTime() });
    await queue.add("task", { text: "Buy milk tomorrow" });
    const { sent } = await queue.flush(client);
    expect(sent[0].answer).toMatchObject({ task: { title: "Buy milk", date: "2030-05-07" } });
  });

  it("sets a refused task aside and goes on with the others", async () => {
    const { client } = await setup();
    const queue = new OfflineQueue(memoryStorage());
    const bad = await queue.add("task", { title: "x", list: "Gone" });
    await queue.add("task", { title: "y" });
    expect(await queue.flush(client)).toMatchObject({ refused: [{ key: bad.key, error: { code: "unknown-list" } }], sent: [{ item: { body: { title: "y" } } }], waiting: 0 });
    expect((await queue.flush(client)).refused).toEqual([]);
    await queue.retry(bad.key);
    expect((await queue.flush(client)).refused).toHaveLength(1);
    await queue.remove((await queue.items())[0].key);
    expect(await queue.items()).toEqual([]);
  });

  it("keeps everything when the app was disconnected", async () => {
    const { client, mock } = await setup();
    mock.revoke();
    const queue = new OfflineQueue(memoryStorage());
    await queue.add("capture", { text: "x" });
    const r = await queue.flush(client);
    expect(r.waiting).toBe(1);
    expect(isUnpaired(r.stopped?.error)).toBe(true);
  });

  it("sends an item once when flushed twice, and loses none added meanwhile", async () => {
    const { client, mock } = await setup();
    const queue = new OfflineQueue(memoryStorage());
    await queue.add("capture", { text: "a" });
    await Promise.all([queue.flush(client), queue.flush(client), queue.add("capture", { text: "b" })]);
    await queue.flush(client);
    expect(mock.captures.map((c) => c.text)).toEqual(["a", "b"]);
  });

  it("captures a title as it is, and a text as quick add", async () => {
    const { client, mock } = await setup();
    const queue = new OfflineQueue(memoryStorage());
    await queue.add("capture", { title: "Due tomorrow #1234", list: "Inbox" });
    await queue.add("capture", { text: "Due tomorrow #phone", list: "Inbox" });
    await queue.flush(client);
    mock.closeCapture();
    mock.closeCapture();
    const { tasks } = await client.list("Inbox");
    expect(tasks.slice(-2).map((t) => [t.title, t.date !== null, t.tags])).toEqual([
      ["Due tomorrow #1234", false, []],
      ["Due", true, ["phone"]],
    ]);
  });

  it("has a limit", async () => {
    const queue = new OfflineQueue(memoryStorage(), { maxItems: 1 });
    await queue.add("capture", { text: "a" });
    await expect(queue.add("capture", { text: "b" })).rejects.toBeInstanceOf(QueueFullError);
  });

  it("lives in an extension's storage", async () => {
    const data: Record<string, unknown> = {};
    const area = { get: async (k: string) => (k in data ? { [k]: data[k] } : {}), set: async (o: Record<string, unknown>) => void Object.assign(data, structuredClone(o)) };
    const queue = new OfflineQueue(extensionStorage(area));
    expect(await queue.items()).toEqual([]);
    const item = await queue.add("capture", { text: "a" });
    expect(data.queue).toEqual([item]);
  });
});

describe("links", () => {
  it("makes links to mails", () => {
    expect(mailLink("<a+b=/$_@example.com>", " Hello ")).toEqual({ url: "mid:a+b=/$_@example.com", title: "Hello" });
    const url = (id: string) => mailLink(id)?.url;
    for (const id of ["pct%8@example.com", "(par)[9]@example.com", "x@[192.0.2.1]", "all/7?a=b&c#d+e@example.com"]) expect(url(id)).toBe(`mid:${id}`);
    // What would end the Markdown link is encoded, and then `%` too
    expect(url("a%b)@example.com")).toBe("mid:a%25b%29@example.com");
    expect(url("a((b))@example.com")).toBe("mid:a%28%28b%29%29@example.com");
    expect(url("a]b@example.com")).toBe("mid:a%5Db@example.com");
    expect(url("a <ü>\\@example.com")).toBe("mid:a%20%3C%C3%BC%3E%5C@example.com");
    expect(mailLink("a@b")).toEqual({ url: "mid:a@b" });
    expect(mailLink("<>")).toBeNull();
  });

  it("makes links to web pages only", () => {
    expect(pageLink("https://example.com/x", "X")).toEqual({ url: "https://example.com/x", title: "X" });
    expect(pageLink("chrome://settings", "Settings")).toBeNull();
  });
});
