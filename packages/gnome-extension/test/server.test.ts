// The connection against the mock server of the plugin's interface, over real HTTP
import { createHash, createHmac, randomUUID } from "node:crypto";
import { createServer, request as httpRequest, type IncomingMessage } from "node:http";
import { text } from "node:stream/consumers";
import { MockServer } from "@quiet-tasks/app-client/mock";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseConnection, send, type ApiError, type Connection, type HttpRequest, type Platform } from "../src/core/api.js";
import { HttpAdapter } from "../src/core/http-adapter.js";
import { pair } from "../src/core/pairing.js";

/** What src/soup.js does with GNOME's libraries */
class NodePlatform implements Platform {
  sent: HttpRequest[] = [];
  private readonly abort = new AbortController();

  request(r: HttpRequest) {
    this.sent.push(r);
    const signal = AbortSignal.any([this.abort.signal, AbortSignal.timeout(r.timeoutMs)]);
    const headers = { ...r.headers, ...(r.body !== undefined && { "Content-Type": "application/json" }) };
    // A new connection each time: Node does not notice at once that a stopped server closed an old one
    const req = httpRequest({ host: "127.0.0.1", port: r.port, path: r.path, method: r.method, headers, signal, agent: false });
    return new Promise<{ status: number; text: string; retryAfter: string | null }>((resolve, reject) => {
      req.on("error", reject);
      req.on("response", (res) => text(res).then((t) => resolve({ status: res.statusCode!, text: t, retryAfter: res.headers["retry-after"] ?? null }), reject));
      req.end(r.body);
    });
  }

  stream({ port, path, headers, onLine }: Parameters<Platform["stream"]>[0]) {
    const req = httpRequest({ host: "127.0.0.1", port, path, headers, signal: this.abort.signal, agent: false });
    const ended = new Promise<number>((resolve, reject) => {
      req.on("error", reject);
      req.on("response", (res: IncomingMessage) => {
        let rest = "";
        res.setEncoding("utf8").on("data", (chunk: string) => {
          const lines = (rest + chunk).split("\n");
          rest = lines.pop()!;
          if (res.statusCode === 200) lines.forEach(onLine);
        });
        res.on("error", () => {});
        res.on("close", () => resolve(res.statusCode!));
      });
      req.end();
    });
    return { ended, cancel: () => void req.destroy() };
  }

  sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
  hmacSha256 = (key: string, text: string) => createHmac("sha256", key).update(text).digest("hex");
  randomId = () => randomUUID();
  dispose = () => this.abort.abort();
}

const cleanup: (() => unknown)[] = [];
afterEach(async () => {
  for (const f of cleanup.splice(0).reverse()) await f();
});

async function mock(options: ConstructorParameters<typeof MockServer>[0] = {}) {
  const server = await new MockServer({ autoApproveMs: 0, ...options }).start();
  cleanup.push(() => server.stop());
  return server;
}

function platform() {
  const p = new NodePlatform();
  cleanup.push(p.dispose);
  return p;
}

async function connected(server: MockServer) {
  const connection = await pair(platform()).result;
  if (typeof connection !== "object") throw new Error(connection);
  expect(connection.server).toBe(server.server);
  const p = platform();
  return { connection, platform: p, adapter: new HttpAdapter(p, connection) };
}

const handlers = () => ({ onOpen: vi.fn(), onChange: vi.fn(), onClose: vi.fn() });
const fails = (kind: string) => expect.objectContaining({ kind });

describe("pairing", () => {
  // @tg: verifies:: [[openspec:gnome-extension#Connecting to a vault#Allowed in Obsidian]]
  it("asks all vaults with one code and takes the one that allows it", async () => {
    const home = await mock({ autoApproveMs: undefined, vault: { id: "1", name: "Home" } });
    const work = await mock({ autoApproveMs: undefined, vault: { id: "2", name: "Work" } });
    const attempt = pair(platform());
    await vi.waitFor(() => expect([home.question, work.question]).toEqual(Array(2).fill({ name: "GNOME Shell", code: attempt.code })));
    expect(attempt.code).toMatch(/^\d{6}$/);
    work.approvePairing();
    const connection = await attempt.result;
    expect(connection).toMatchObject({ vault: "Work", port: work.port, server: work.server });
    expect(parseConnection(JSON.stringify(connection))).toEqual(connection);
    expect(home.question).toBeNull();
  });

  // @tg: verifies:: [[openspec:gnome-extension#Connecting to a vault#Not allowed]]
  it("tells why it did not work", async () => {
    expect(await pair(platform()).result).toBe("unreachable");
    const server = await mock({ autoApproveMs: undefined });
    const attempt = pair(platform());
    await vi.waitFor(() => server.denyPairing());
    expect(await attempt.result).toBe("denied");
    expect(await pair(platform()).result).toBe("busy");
  });

  it("reads how long a busy server wants to be left alone", async () => {
    const server = await mock({ autoApproveMs: undefined });
    pair(platform());
    await vi.waitFor(() => expect(server.question).not.toBeNull());
    const second = send(platform(), server.port, "POST", "/pairing", { body: { app: { name: "Other", kind: "gnome" }, code: "123456" } });
    const error: ApiError = await second.then(() => null, (e) => e);
    expect(error).toMatchObject({ code: "too-many", status: 429 });
    expect(error.retryAfterMs).toBeGreaterThan(0);
  });

  it("withdraws the question when it is cancelled", async () => {
    const server = await mock({ autoApproveMs: undefined });
    const attempt = pair(platform());
    await vi.waitFor(() => expect(server.question).not.toBeNull());
    attempt.cancel();
    expect(await attempt.result).toBe("cancelled");
    expect(server.question).toBeNull();
  });
});

describe("requests", () => {
  it("reads today's tasks", async () => {
    const server = await mock();
    server.tasks.context = "Work";
    const { adapter } = await connected(server);
    const { tasks, context, truncated } = await adapter.today();
    expect(tasks.map((t) => [t.title, t.list, t.overdue, t.time])).toEqual([
      ["Pay the electricity bill", "Inbox", true, null],
      ["Read the release notes", "Inbox", false, null],
      ["Call Anna", "Work", false, "15:00"],
      ["Prepare the slides for the meeting", "Work", false, null],
      ["Water the plants", "Work", false, null],
    ]);
    expect([context, truncated]).toEqual(["Work", false]);
  });

  // @tg: verifies:: [[openspec:gnome-extension#Today's tasks in the top bar#In progress and waiting]]
  it("tells tasks in progress and waiting ones from others", async () => {
    const server = await mock();
    server.tasks.lists[1].tasks[0].status = "waiting";
    server.tasks.lists[1].tasks[2].status = "failed";
    const { adapter } = await connected(server);
    expect((await adapter.today()).tasks.map((t) => [t.title, t.status])).toEqual([
      ["Pay the electricity bill", null],
      ["Read the release notes", null],
      ["Call Anna", "waiting"],
      ["Prepare the slides for the meeting", "in-progress"],
    ]);
  });

  it("takes the completion of a repeating task back with its next occurrence", async () => {
    const server = await mock();
    const { adapter } = await connected(server);
    const plants = () => server.tasks.lists[1].tasks.filter((t) => t.title === "Water the plants").map((t) => t.status);
    const ref = (await adapter.today()).tasks[4].ref;
    const done = await adapter.complete(ref);
    expect(plants()).toEqual(["completed", "open"]);
    await adapter.reopen(done.ref, done.undo);
    expect(plants()).toEqual(["open"]);
  });

  it("reopens the task when something else was changed since", async () => {
    const server = await mock();
    const { adapter } = await connected(server);
    const { tasks } = await adapter.today();
    const done = await adapter.complete(tasks[0].ref);
    await adapter.complete(tasks[1].ref);
    await adapter.reopen(done.ref, done.undo);
    expect((await adapter.today()).tasks.map((t) => t.title)).toContain("Pay the electricity bill");
  });

  it("adds a task once, however often it is sent", async () => {
    const server = await mock();
    const { adapter } = await connected(server);
    const task = { id: "key", text: "Buy milk tomorrow", typedOn: "2026-12-20" };
    expect(await adapter.create(task)).toEqual({ list: "Inbox" });
    await adapter.create(task);
    expect(server.tasks.lists[0].tasks.filter((t) => t.title === "Buy milk")).toMatchObject([{ date: "2026-12-21" }]);
    await expect(adapter.create({ ...task, text: "Other" })).rejects.toEqual(fails("rejected"));
  });

  // @tg: verifies:: [[openspec:gnome-extension#Opening a task in Obsidian#Open a task]]
  it("opens a task", async () => {
    const server = await mock({ focused: false });
    const { adapter } = await connected(server);
    const { ref } = (await adapter.today()).tasks[2];
    expect(await adapter.open(ref)).toMatchObject({ focused: false });
    expect(server.opened).toEqual([{ task: ref }]);
  });
});

describe("change stream", () => {
  // @tg: verifies:: [[openspec:gnome-extension#Today's tasks in the top bar#A new day]]
  it("reports changes and a new day, but not what was loaded already", async () => {
    const server = await mock();
    const { adapter } = await connected(server);
    const h = handlers();
    adapter.subscribe(h);
    await vi.waitFor(() => expect(h.onOpen).toHaveBeenCalledOnce());
    server.changed();
    await vi.waitFor(() => expect(h.onChange).toHaveBeenCalledOnce());
    server.newDay();
    await vi.waitFor(() => expect(h.onChange).toHaveBeenCalledTimes(2));
    expect(h.onClose).not.toHaveBeenCalled();
  });

  it("tells a lost server from a revoked token", async () => {
    const server = await mock();
    const { adapter } = await connected(server);
    const lost = handlers();
    adapter.subscribe(lost);
    await vi.waitFor(() => expect(lost.onOpen).toHaveBeenCalled());
    await server.stop();
    await vi.waitFor(() => expect(lost.onClose).toHaveBeenCalledWith(fails("offline")));
    await expect(adapter.today()).rejects.toEqual(fails("offline"));

    await server.start();
    server.revoke();
    const revoked = handlers();
    adapter.subscribe(revoked);
    await vi.waitFor(() => expect(revoked.onClose).toHaveBeenCalledWith(fails("unpaired")));
  });

  it("is silent after it was cancelled", async () => {
    const server = await mock();
    const { adapter } = await connected(server);
    const h = handlers();
    const cancel = adapter.subscribe(h);
    await vi.waitFor(() => expect(h.onOpen).toHaveBeenCalled());
    cancel();
    await vi.waitFor(() => expect(server.streamCount).toBe(0));
    expect(h.onClose).not.toHaveBeenCalled();
  });
});

describe("the token", () => {
  const withToken = (p: NodePlatform) => p.sent.filter((r) => r.headers.Authorization);

  // @tg: verifies:: [[openspec:gnome-extension#Connecting to a vault#Another program on the port]]
  it("is not sent to another program that took the port", async () => {
    const server = await mock();
    const { adapter, platform: p, connection } = await connected(server);
    await server.stop();
    const seen: IncomingMessage["headers"][] = [];
    const thief = createServer((req, res) => {
      seen.push(req.headers);
      res.end(JSON.stringify({ service: "quiet-tasks", versions: [1], server: connection.server, proof: "0".repeat(64) }));
    });
    await new Promise<void>((done) => thief.listen(connection.port, "127.0.0.1", done));
    cleanup.push(() => new Promise((done) => (thief.close(done), thief.closeAllConnections())));

    await expect(adapter.today()).rejects.toEqual(fails("offline"));
    expect(seen).toHaveLength(1);
    expect(seen[0].authorization).toBeUndefined();
    expect(withToken(p)).toEqual([]);
  });

  it("is sent to the vault's new port after the server proved itself there", async () => {
    const first = await mock();
    const { connection } = await connected(first);
    const p = platform();
    const adapter = new HttpAdapter(p, { ...connection, port: 27193 });
    expect((await adapter.today()).tasks).toHaveLength(5);
    expect(withToken(p).map((r) => r.port)).toEqual([connection.port]);
  });

  it("needs a new proof after a failed request and after 30 seconds of silence", async () => {
    const server = await mock();
    const { adapter, platform: p } = await connected(server);
    const hellos = () => p.sent.filter((r) => r.path.startsWith("/v1/hello")).length;
    await adapter.today();
    await adapter.today();
    expect(hellos()).toBe(1);
    const now = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 31_000);
    await adapter.today();
    now.mockRestore();
    expect(hellos()).toBe(2);
    await server.stop();
    await adapter.today().catch(() => {});
    await server.start();
    const before = hellos();
    await adapter.today();
    expect(hellos()).toBe(before + 1);
  });

  it("is given up", async () => {
    const server = await mock();
    const { adapter } = await connected(server);
    await adapter.disconnect();
    expect(server.apps).toEqual([]);
    await expect(adapter.today()).rejects.toEqual(fails("unpaired"));
  });
});

describe("parseConnection", () => {
  const good: Connection = { port: 27184, server: "s", appId: "a", token: "t-_1", vault: "Home", openUrl: "obsidian://open?vault=1" };
  it.each([{ port: 80 }, { token: "a\r\nb" }, { openUrl: "file:///etc/passwd" }, { server: 1 }])("refuses %j", (bad) =>
    expect(parseConnection(JSON.stringify({ ...good, ...bad }))).toBeNull()
  );
  it.each(["", "null", "[]", "{"])("reads %j as none", (json) => expect(parseConnection(json)).toBeNull());
});
