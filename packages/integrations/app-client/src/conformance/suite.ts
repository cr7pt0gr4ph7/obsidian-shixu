// Checks that a server follows the contract. They run against the mock server in this package and are meant to run against
// the plugin in a test vault too: they add tasks, answer the plugin's dialogs through `ConformanceTarget` and depend on no
// test framework.
import { strict as assert } from "node:assert";
import { request as httpRequest, type IncomingHttpHeaders } from "node:http";
import { LIMITS, type CaptureAccepted, type ErrorCode, type Hello, type Info, type Lists, type PairingApproved, type PairingStarted, type PairingState, type Task, type TaskAdded, type TaskChanged, type View } from "#app-client/contract";
import { sseParser, type SseMessage } from "#app-client/events";
import { randomHex, serverProof, sha256Hex } from "#app-client/proof";

/** The server under test, with what a user does in Obsidian */
export interface ConformanceTarget {
  port: number;
  /** Answer the open pairing question with "Allow" */
  approve(): void | Promise<void>;
  /** Close the open "New task" dialog without creating a task */
  closeCapture(): void | Promise<void>;
  /** Disconnect the app in the settings */
  revoke(appId: string): void | Promise<void>;
}

export interface ConformanceTest {
  name: string;
  run(t: ConformanceTarget): Promise<void>;
}

interface Answer<T> {
  status: number;
  headers: IncomingHttpHeaders;
  body: T;
}

interface Call {
  method?: string;
  body?: unknown;
  raw?: string;
  headers?: Record<string, string>;
}

/** A request with any headers, also those `fetch` would not send */
function call<T = never>(t: ConformanceTarget, path: string, c: Call = {}): Promise<Answer<T>> {
  const text = c.raw ?? (c.body === undefined ? undefined : JSON.stringify(c.body));
  const headers: Record<string, string> = { ...(text === undefined ? {} : { "Content-Type": "application/json", "Content-Length": String(Buffer.byteLength(text)) }), ...c.headers };
  return new Promise((done, fail) => {
    const req = httpRequest({ host: "127.0.0.1", port: t.port, path: `/v1${path}`, method: c.method ?? "GET", headers, agent: false }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (d) => chunks.push(d));
      res.on("error", fail);
      res.on("end", () => {
        const s = Buffer.concat(chunks).toString();
        try {
          done({ status: res.statusCode ?? 0, headers: res.headers, body: s ? JSON.parse(s) : null });
        } catch (e) {
          fail(e as Error);
        }
      });
    });
    req.on("error", fail);
    req.end(text);
  });
}

function refused(a: Answer<unknown>, status: number, code: ErrorCode) {
  assert.equal(a.status, status);
  assert.equal((a.body as { error?: { code?: string } }).error?.code, code);
}

async function pairApp(t: ConformanceTarget, headers: Record<string, string> = {}): Promise<PairingApproved> {
  const started = await call<PairingStarted>(t, "/pairing", { method: "POST", body: { app: { name: "Conformance", kind: "other" }, code: "123456" }, headers });
  assert.equal(started.status, 202);
  const state = () => call<PairingState>(t, `/pairing/${started.body.id}`);
  assert.deepEqual((await state()).body, { state: "pending" });
  await t.approve();
  for (let i = 0; i < 50; i++) {
    const { body } = await state();
    if (body.state === "approved") return body;
    assert.equal(body.state, "pending");
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("The request was not approved");
}

const paired = new WeakMap<ConformanceTarget, Promise<PairingApproved>>();

/** The app most tests share */
async function app(t: ConformanceTarget) {
  let p = paired.get(t);
  if (!p) paired.set(t, (p = pairApp(t)));
  const { token } = await p;
  const auth = { Authorization: `Bearer ${token}` };
  return {
    token,
    get: <T>(path: string) => call<T>(t, path, { headers: auth }),
    post: <T>(path: string, body?: unknown, headers: Record<string, string> = {}) => call<T>(t, path, { method: "POST", body, headers: { ...auth, ...headers } }),
  };
}

async function addTask(t: ConformanceTarget, body: object): Promise<Task> {
  const r = await (await app(t)).post<TaskAdded>("/tasks", body, { "Idempotency-Key": randomHex() });
  assert.equal(r.status, 201);
  assert.ok(r.body.task);
  return r.body.task;
}

const title = (s: string) => `${s} ${randomHex(3)}`;

/** Open a change stream; `next` waits for the next event */
async function stream(t: ConformanceTarget, token: string) {
  const messages: SseMessage[] = [];
  let ended = false;
  let wake = () => {};
  const req = httpRequest({ host: "127.0.0.1", port: t.port, path: "/v1/events", headers: { Authorization: `Bearer ${token}` }, agent: false });
  const status = await new Promise<number>((done, fail) => {
    req.on("error", (e) => (fail(e), (ended = true), wake()));
    req.on("response", (res) => {
      res.setEncoding("utf8");
      const feed = sseParser((m) => (messages.push(m), wake()));
      res.on("data", feed);
      res.on("close", () => ((ended = true), wake()));
      done(res.statusCode ?? 0);
    });
    req.end();
  });
  assert.equal(status, 200);
  const until = async (ok: () => boolean) => {
    const limit = Date.now() + 5000;
    while (!ok()) {
      assert.ok(Date.now() < limit, "Nothing arrived on the change stream");
      await new Promise<void>((r) => {
        wake = r;
        setTimeout(r, 200);
      });
    }
  };
  return {
    next: async (event: string) => {
      await until(() => messages.some((m) => m.event === event));
      return JSON.parse(messages.splice(0, messages.findIndex((m) => m.event === event) + 1).pop()!.data) as { revision: string; today?: string };
    },
    end: () => until(() => ended),
    close: () => req.destroy(),
  };
}

export const conformanceTests: ConformanceTest[] = [
  {
    name: "hello says nothing about the vault",
    async run(t) {
      const r = await call<Hello>(t, "/hello");
      assert.equal(r.status, 200);
      assert.deepEqual(Object.keys(r.body).sort(), ["server", "service", "versions"]);
      assert.equal(r.body.service, "quiet-tasks");
      assert.ok(r.body.versions.includes(1));
    },
  },
  {
    name: "hello proves that the server knows the token",
    async run(t) {
      const p = await pairApp(t);
      const nonce = randomHex();
      const r = await call<Hello>(t, `/hello?app=${p.app.id}&nonce=${nonce}`);
      assert.equal(r.body.proof, await serverProof(await sha256Hex(p.token), nonce, t.port));
      assert.equal((await call<Hello>(t, `/hello?app=unknown&nonce=${nonce}`)).body.proof, undefined);
    },
  },
  {
    name: "requests of web pages are refused",
    async run(t) {
      const { token } = await app(t);
      const auth = { Authorization: `Bearer ${token}` };
      refused(await call(t, "/hello", { headers: { Host: `example.com:${t.port}` } }), 403, "forbidden");
      refused(await call(t, "/hello", { headers: { Host: `localhost:${t.port}` } }), 403, "forbidden");
      for (const site of ["cross-site", "same-site"]) refused(await call(t, "/info", { headers: { ...auth, "Sec-Fetch-Site": site } }), 403, "forbidden");
      for (const origin of ["https://example.com", `http://127.0.0.1:${t.port}`, "null"]) refused(await call(t, "/info", { headers: { ...auth, Origin: origin } }), 403, "forbidden");
      for (const site of ["none", "same-origin"]) assert.equal((await call(t, "/info", { headers: { ...auth, "Sec-Fetch-Site": site } })).status, 200);
    },
  },
  {
    name: "no answer allows a web page to read it",
    async run(t) {
      const origin = { Origin: "https://example.com", "Access-Control-Request-Method": "POST" };
      for (const r of [await call(t, "/pairing", { method: "OPTIONS", headers: origin }), await call(t, "/hello", { headers: origin }), await call(t, "/hello")]) {
        assert.equal(Object.keys(r.headers).some((h) => h.startsWith("access-control-")), false);
        assert.equal(r.headers["x-content-type-options"], "nosniff");
      }
      assert.ok((await call(t, "/pairing", { method: "OPTIONS" })).status >= 400);
    },
  },
  {
    name: "a token works only for the extension that paired",
    async run(t) {
      const p = await pairApp(t, { Origin: "chrome-extension://aaaa" });
      const auth = { Authorization: `Bearer ${p.token}` };
      assert.equal((await call(t, "/info", { headers: { ...auth, Origin: "chrome-extension://aaaa" } })).status, 200);
      // A GET of an extension has no Origin
      assert.equal((await call(t, "/info", { headers: auth })).status, 200);
      refused(await call(t, "/info", { headers: { ...auth, Origin: "chrome-extension://bbbb" } }), 403, "forbidden");
    },
  },
  {
    name: "everything else needs a token",
    async run(t) {
      const gets = ["/info", "/lists", "/views/today", "/events"];
      for (const path of gets) refused(await call(t, path), 401, "unauthorized");
      refused(await call(t, "/info", { headers: { Authorization: "Bearer wrong" } }), 401, "unauthorized");
      for (const path of ["/captures", "/tasks", "/tasks/x/complete", "/undo/x", "/open"]) refused(await call(t, path, { method: "POST", body: { text: "x" } }), 401, "unauthorized");
    },
  },
  {
    name: "one pairing request at a time, and it can be withdrawn",
    async run(t) {
      const body = { app: { name: "Conformance", kind: "other" }, code: "123456" };
      const first = await call<PairingStarted>(t, "/pairing", { method: "POST", body });
      const second = await call(t, "/pairing", { method: "POST", body });
      refused(second, 429, "too-many");
      assert.ok(Number(second.headers["retry-after"]) > 0);
      assert.equal((await call(t, `/pairing/${first.body.id}`, { method: "DELETE" })).status, 204);
      refused(await call(t, `/pairing/${first.body.id}`), 404, "not-found");
    },
  },
  {
    name: "a pairing request names the app and has a code of six digits",
    async run(t) {
      for (const body of [{}, { app: { name: " ", kind: "other" }, code: "123456" }, { app: { name: "x", kind: "other" }, code: "12" }]) {
        refused(await call(t, "/pairing", { method: "POST", body }), 400, "invalid");
      }
    },
  },
  {
    name: "revoking ends the change stream and the access",
    async run(t) {
      const p = await pairApp(t);
      const events = await stream(t, p.token);
      await events.next("ready");
      await t.revoke(p.app.id);
      await events.end();
      refused(await call(t, "/info", { headers: { Authorization: `Bearer ${p.token}` } }), 401, "unauthorized");
      assert.equal((await call<Hello>(t, `/hello?app=${p.app.id}&nonce=1`)).body.proof, undefined);
    },
  },
  {
    name: "an app can disconnect itself",
    async run(t) {
      const p = await pairApp(t);
      const headers = { Authorization: `Bearer ${p.token}` };
      assert.equal((await call(t, "/app", { method: "DELETE", headers })).status, 204);
      refused(await call(t, "/info", { headers }), 401, "unauthorized");
    },
  },
  {
    name: "info and lists",
    async run(t) {
      const a = await app(t);
      const info = (await a.get<Info>("/info")).body;
      assert.equal(info.api.version, 1);
      assert.ok(info.api.capabilities.includes("captures"));
      assert.match(info.today, /^\d{4}-\d\d-\d\d$/);
      assert.match(info.openUrl, /^obsidian:\/\//);
      const { lists, defaultList } = (await a.get<Lists>("/lists")).body;
      assert.ok(Array.isArray(lists));
      // It need not be in `lists` yet, but a task without a list goes there
      assert.equal(typeof defaultList, "string");
      assert.equal((await addTask(t, { title: title("Without a list") })).list, defaultList);
    },
  },
  {
    name: "wrong requests",
    async run(t) {
      const a = await app(t);
      const auth = { Authorization: `Bearer ${a.token}`, "Idempotency-Key": randomHex() };
      const post = (c: Call) => call(t, "/captures", { method: "POST", ...c, headers: { ...auth, ...c.headers } });
      refused(await a.get("/nothing"), 404, "not-found");
      refused(await a.get("/captures"), 405, "method-not-allowed");
      refused(await post({ raw: "{}", headers: { "Content-Type": "text/plain" } }), 415, "unsupported-media-type");
      refused(await post({ raw: "{" }), 400, "invalid");
      refused(await post({ body: {} }), 400, "invalid");
      refused(await post({ body: { text: "x", note: "x".repeat(LIMITS.body) } }), 413, "too-large");
      refused(await a.post("/captures", { text: "x" }), 400, "invalid");
      refused(await a.post("/captures", { text: "x", title: "x" }, { "Idempotency-Key": "both" }), 400, "invalid");
      refused(await a.post("/captures", { note: "x" }, { "Idempotency-Key": "neither" }), 400, "invalid");
      refused(await a.post("/captures", { title: "x", links: [{ url: `https://example.com/${"a".repeat(LIMITS.url)}` }] }, { "Idempotency-Key": "long" }), 400, "invalid");
      refused(await a.get("/views/list?list=" + randomHex()), 404, "unknown-list");
      refused(await a.post("/tasks", { text: "x", title: "x" }, { "Idempotency-Key": randomHex() }), 400, "invalid");
      refused(await a.post("/tasks", { title: "x", date: "2026-02-30" }, { "Idempotency-Key": randomHex() }), 400, "invalid");
    },
  },
  {
    name: "a task from fields is taken literally",
    async run(t) {
      const name = title("Buy milk tomorrow");
      const task = await addTask(t, { title: name, date: "2030-05-06", time: "09:30", important: true, tags: ["errand"], note: "one\ntwo" });
      assert.deepEqual([task.title, task.date, task.time, task.important, task.tags, task.note], [name, "2030-05-06", "09:30", true, ["errand"], "one\ntwo"]);
      assert.deepEqual([task.status, task.statusType, task.closed, task.overdue], ["open", "open", false, false]);
    },
  },
  {
    name: "a task from text is read by quick add, from the day it was typed",
    async run(t) {
      const name = title("Buy milk");
      const task = await addTask(t, { text: `${name} tomorrow #errand`, typedOn: "2030-05-06" });
      assert.deepEqual([task.title, task.date, task.tags], [name, "2030-05-07", ["errand"]]);
    },
  },
  {
    name: "text is cleaned",
    async run(t) {
      const name = title("One");
      const task = await addTask(t, { title: `${name}\n- [ ] two\u202e ^block`, note: "a\n\n  b" });
      assert.deepEqual([task.title, task.note], [`${name} - [ ] two`, "a\nb"]);
      assert.ok((await addTask(t, { title: "x".repeat(LIMITS.text + 50) })).title.length <= LIMITS.text);
    },
  },
  {
    name: "links to pages and mails, no others",
    async run(t) {
      const links = [{ url: "https://example.com/a", title: "Page" }, { url: "mid:a+b=c%d(e)/?#@[192.0.2.1]", title: "Mail" }, { url: `https://example.com/#:~:text=${"a".repeat(8000)}`, title: "Long" }];
      const task = await addTask(t, { title: title("Links"), links });
      assert.deepEqual(task.links, links.map((l) => ({ label: l.title, url: l.url })));
      for (const url of ["javascript:alert(1)", "file:///etc/passwd", "obsidian://open", "message:x", "https://a b"]) {
        refused(await (await app(t)).post("/tasks", { title: "x", links: [{ url }] }, { "Idempotency-Key": randomHex() }), 400, "invalid");
      }
    },
  },
  {
    name: "addresses a Markdown link cannot hold are encoded",
    async run(t) {
      const stored = {
        "https://e.com/a_(b)": "https://e.com/a_(b)",
        "https://e.com/?x[]=(1)": "https://e.com/?x%5B%5D=%281%29",
        "https://e.com/a_(b": "https://e.com/a_%28b",
        "https://e.com/((a))": "https://e.com/%28%28a%29%29",
        "mid:a(b@[192.0.2.1]": "mid:a%28b@[192.0.2.1]",
      };
      const links = Object.keys(stored).map((url, i) => ({ url, title: `Link ${i}` }));
      const task = await addTask(t, { title: title("Encoded"), links });
      assert.deepEqual(task.links.map((l) => l.url), Object.values(stored));
    },
  },
  {
    name: "a repeated key adds one task",
    async run(t) {
      const a = await app(t);
      const headers = { "Idempotency-Key": randomHex() };
      const name = title("Once");
      const first = await a.post<TaskAdded>("/tasks", { title: name, note: "n" }, headers);
      const again = await a.post<TaskAdded>("/tasks", { note: "n", title: name }, headers);
      assert.deepEqual([first.status, first.body.replayed, again.status, again.body.replayed], [201, false, 200, true]);
      assert.equal(again.body.task?.id, first.body.task?.id);
      refused(await a.post("/tasks", { title: "other" }, headers), 409, "idempotency-conflict");
    },
  },
  {
    name: "a refused request leaves its key free",
    async run(t) {
      const a = await app(t);
      const headers = { "Idempotency-Key": randomHex() };
      refused(await a.post("/tasks", { title: "x", list: randomHex() }, headers), 404, "unknown-list");
      assert.equal((await a.post("/tasks", { title: title("Free") }, headers)).status, 201);
    },
  },
  {
    name: "captures open one dialog after another",
    async run(t) {
      const a = await app(t);
      const send = async (key: string) => (await a.post<CaptureAccepted>("/captures", { text: `Capture ${key}` }, { "Idempotency-Key": key })).body;
      const [one, two] = [randomHex(), randomHex()];
      const first = await send(one);
      assert.deepEqual([first.capture.state, first.replayed], ["open", false]);
      assert.equal(typeof first.focused, "boolean");
      assert.equal((await send(two)).capture.state, "waiting");
      const again = await send(one);
      assert.deepEqual([again.capture, again.replayed], [first.capture, true]);
      await t.closeCapture();
      assert.deepEqual([(await send(one)).capture.state, (await send(two)).capture.state], ["done", "open"]);
      await t.closeCapture();
      assert.equal((await send(two)).capture.state, "done");
    },
  },
  {
    name: "views",
    async run(t) {
      const a = await app(t);
      const { today } = (await a.get<Info>("/info")).body;
      const task = await addTask(t, { title: title("On today"), date: today });
      const old = await addTask(t, { title: title("Overdue"), date: "2020-01-01" });
      const has = (v: View, x: Task) => v.tasks.some((y) => y.title === x.title);
      const [day, overdue, list] = await Promise.all(["today", "overdue", `list?list=${encodeURIComponent(task.list)}`].map(async (v) => (await a.get<View>(`/views/${v}`)).body));
      assert.deepEqual([has(day, task), has(day, old)], [true, true]);
      assert.deepEqual([has(overdue, task), has(overdue, old)], [false, true]);
      assert.deepEqual([list.list, has(list, task)], [task.list, true]);
      assert.equal(day.completed, undefined);
      assert.equal(overdue.tasks.find((x) => x.title === old.title)?.overdue, true);
      await a.post(`/tasks/${old.id}/complete`);
    },
  },
  {
    name: "complete, undo and reopen",
    async run(t) {
      const a = await app(t);
      const { id } = await addTask(t, { title: title("Change") });
      const done = (await a.post<TaskChanged>(`/tasks/${id}/complete`)).body;
      assert.deepEqual([done.task.closed, done.task.status, typeof done.undo], [true, "completed", "string"]);
      const again = (await a.post<TaskChanged>(`/tasks/${id}/complete`)).body;
      assert.deepEqual([again.task.closed, again.undo], [true, null]);
      assert.equal((await a.post(`/undo/${done.undo}`)).status, 200);
      refused(await a.post(`/undo/${done.undo}`), 409, "undo-expired");
      const undone = (await a.post<TaskChanged>(`/tasks/${id}/reopen`)).body;
      assert.deepEqual([undone.task.closed, undone.undo], [false, null]);
      const twice = (await a.post<TaskChanged>(`/tasks/${id}/complete`)).body;
      await addTask(t, { title: title("Later change") });
      refused(await a.post(`/undo/${twice.undo}`), 409, "undo-expired");
      assert.equal((await a.post<TaskChanged>(`/tasks/${id}/reopen`)).body.task.closed, false);
      refused(await a.post("/tasks/nonsense/complete"), 400, "invalid");
    },
  },
  {
    name: "completed tasks of today",
    async run(t) {
      const a = await app(t);
      const { today } = (await a.get<Info>("/info")).body;
      const task = await addTask(t, { title: title("Done today"), date: today });
      const before = (await a.get<View>("/views/today")).body.progress;
      await a.post(`/tasks/${task.id}/complete`);
      const v = (await a.get<View>("/views/today?completed=true")).body;
      assert.ok(v.completed?.some((x) => x.title === task.title && x.closed));
      assert.equal(v.tasks.some((x) => x.title === task.title), false);
      assert.deepEqual(v.progress, { done: before.done + 1, total: before.total });
    },
  },
  {
    name: "open shows a task, a list or a section",
    async run(t) {
      const a = await app(t);
      const task = await addTask(t, { title: title("Shown") });
      for (const body of [{}, { task: task.id }, { list: task.list }, { section: "day" }]) assert.equal((await a.post("/open", body)).status, 200);
      refused(await a.post("/open", { section: "nonsense" }), 404, "not-found");
      refused(await a.post("/open", { list: "a", section: "day" }), 400, "invalid");
    },
  },
  {
    name: "the change stream tells about a change",
    async run(t) {
      const a = await app(t);
      const events = await stream(t, a.token);
      try {
        const ready = await events.next("ready");
        assert.equal(ready.revision, (await a.get<View>("/views/today")).body.revision);
        assert.match(ready.today ?? "", /^\d{4}-\d\d-\d\d$/);
        await addTask(t, { title: title("Announced") });
        assert.notEqual((await events.next("change")).revision, ready.revision);
      } finally {
        events.close();
      }
    },
  },
];
