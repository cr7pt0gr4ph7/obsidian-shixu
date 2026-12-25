// @vitest-environment jsdom
// External apps as part of the plugin: the server's life, connecting, the settings, and what apps can do with the tasks.
// The contract itself is tested in external-apps.conformance.test.ts
import * as crypto from "node:crypto";
import * as net from "node:net";
import { PORTS } from "@quiet-tasks/app-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiVersion, Platform } from "obsidian";
import { STORAGE_KEY } from "#obsidian-plugin/features/external-apps/externalApps";
import { AppClient, portOf, provideNode, send, undoNode, withApp } from "./appClient";
import { ExternalApps } from "#obsidian-plugin/features/external-apps/externalApps";
import { DEFAULT_TASK_STATUSES } from "#obsidian-plugin/statuses";
import { settle, setup, teardown, text, type Harness } from "./harness";
import { WORK } from "./helpers";
import { openSettings, settingRow } from "./settings-page";

// Ports of its own: test files run at the same time, and Obsidian may be open on the developer's computer
vi.mock("@quiet-tasks/app-client", async (original) => ({ ...(await original<object>()), PORTS: Array.from({ length: 10 }, (_, i) => 28184 + i) }));

const TOGGLE = "Allow external apps";
const ADDRESS = `127.0.0.1:${PORTS[0]}`;
const NO_APPS = "No apps are connected. Start connecting in the app.";
const PORTS_TAKEN = "External apps can't connect: the ports 27184 to 27193 are in use.";

function tab(h: Harness) {
  const el = openSettings(h, "External apps");
  return {
    row: (name: string) => [...el.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === name),
    toggle(on: boolean) {
      const box = this.row(TOGGLE)!.querySelector("input[type=checkbox]") as HTMLInputElement;
      box.checked = on;
      box.dispatchEvent(new Event("change"));
    },
    text: () => text(el),
  };
}

const hello = (port: number) => send(port, "GET", "/v1/hello");
const refused = expect.objectContaining({ code: "ECONNREFUSED" });
const code = (r: { status: number; body: { error?: { code: string } } }) => [r.status, r.body?.error?.code];

/** Take a port as another program would */
const blockers: net.Server[] = [];
const block = (port: number) => new Promise<void>((resolve) => blockers.push(net.createServer().listen(port, "127.0.0.1", () => resolve())));

beforeEach(provideNode);
afterEach(async () => {
  await teardown();
  undoNode();
  apiVersion.current = "1.12.0";
  await Promise.all(blockers.splice(0).map((s) => new Promise((r) => s.close(r))));
});

describe("local server", () => {
  // @tg: verifies:: [[openspec:external-apps#Local server for apps#Off at first]]
  it("does not run at first", async () => {
    const h = await setup({ open: false });
    expect(h.plugin.externalApps!.state.kind).toBe("off");
    for (const port of PORTS) await expect(hello(port)).rejects.toEqual(refused);
  });

  // @tg: verifies:: [[openspec:external-apps#Local server for apps#Turned on and off]]
  // @tg: verifies:: [[openspec:settings#External apps settings#Turn on]]
  it("starts and stops with the setting, which shows its address", async () => {
    const h = await setup({ open: false });
    const t = tab(h);
    expect(t.text()).not.toContain(ADDRESS);
    t.toggle(true);
    await portOf(h);
    expect(text(t.row(TOGGLE)!)).toContain(ADDRESS);
    expect(t.text()).toContain(NO_APPS);
    expect((await hello(PORTS[0])).status).toBe(200);
    const { app, token } = h.plugin.externalApps!.apps.add("Chrome");
    const events = await new AppClient(h, PORTS[0], token, app.id).events();
    t.toggle(false);
    await vi.waitFor(() => expect(events.ended).toBe(true));
    await expect(hello(PORTS[0])).rejects.toEqual(refused);
    expect(text(t.row(TOGGLE)!)).not.toContain(ADDRESS);
  });

  // @tg: verifies:: [[openspec:external-apps#Local server for apps#Plugin disabled]]
  it("stops with the plugin", async () => {
    const { h, app } = await withApp();
    const events = await app.events();
    h.plugin.onunload();
    await vi.waitFor(() => expect(events.ended).toBe(true));
    await expect(hello(app.port)).rejects.toEqual(refused);
  });

  // @tg: verifies:: [[openspec:external-apps#Local server for apps#Lists not read yet]]
  it("reads the lists for a request that comes before anything else needed them", async () => {
    const { app } = await withApp();
    const again = await app.restart();
    expect((await again.view("list?list=Inbox")).tasks.map((t) => t.title)).toEqual(["a"]);
  });

  // @tg: verifies:: [[openspec:external-apps#Server ports#Two vaults]]
  it("gives each open vault a port and an identity of its own", async () => {
    const { h, app } = await withApp();
    const values = new Map<string, unknown>();
    const vault = Object.assign(Object.create(h.app), {
      loadLocalStorage: (key: string) => values.get(key) ?? null,
      saveLocalStorage: (key: string, value: unknown) => void values.set(key, value),
    });
    const other = ExternalApps.create(Object.assign(Object.create(h.plugin), { app: vault }), () => {})!;
    try {
      await other.setEnabled(true);
      expect([app.port, other.state]).toMatchObject([PORTS[0], { kind: "running", port: PORTS[1] }]);
      const [a, b] = await Promise.all(PORTS.slice(0, 2).map((port) => hello(port)));
      expect(a.body.server).toBeTruthy();
      expect(b.body.server).toBeTruthy();
      expect(a.body.server).not.toBe(b.body.server);
    } finally {
      other.dispose();
    }
  });

  // @tg: verifies:: [[openspec:external-apps#Server ports#Port taken by another program]]
  it("takes the next port when the first is taken", async () => {
    await block(PORTS[0]);
    const h = await setup({ open: false });
    await h.plugin.externalApps!.setEnabled(true);
    expect(await portOf(h)).toBe(PORTS[1]);
  });

  // @tg: verifies:: [[openspec:external-apps#Server ports#No free port]]
  it("says so when no port is free, and tries again when turned off and on", async () => {
    await Promise.all(PORTS.map(block));
    const h = await setup({ open: false });
    await h.plugin.externalApps!.setEnabled(true);
    expect(h.notices.filter((n) => n === PORTS_TAKEN)).toHaveLength(1);
    expect(tab(h).text()).toContain(PORTS_TAKEN);
    await Promise.all(blockers.splice(0).map((s) => new Promise((r) => s.close(r))));
    await h.plugin.externalApps!.setEnabled(false);
    await h.plugin.externalApps!.setEnabled(true);
    expect(await portOf(h)).toBe(PORTS[0]);
  });
});

describe("requests of web pages", () => {
  // @tg: verifies:: [[openspec:external-apps#No access for web pages#Request of a web page]]
  it("are refused without any effect", async () => {
    const { h, app } = await withApp();
    const r = await app.request("POST", "/captures", { text: "x" }, { origin: "https://example.com", "idempotency-key": "k" });
    expect(code(r)).toEqual([403, "forbidden"]);
    expect(Object.keys(r.headers).filter((x) => x.startsWith("access-control"))).toEqual([]);
    const pair = await send(app.port, "POST", "/v1/pairing", { origin: "https://example.com", "content-type": "application/json" }, JSON.stringify({ app: { name: "x", kind: "other" }, code: "123456" }));
    expect(code(pair)).toEqual([403, "forbidden"]);
    expect(h.modals).toEqual([]);
  });

  // @tg: verifies:: [[openspec:external-apps#No access for web pages#Name that points to this computer]]
  it("are refused under another name of this computer", async () => {
    const { app } = await withApp();
    expect(code(await send(app.port, "GET", "/v1/hello", { host: `evil.example:${app.port}` }))).toEqual([403, "forbidden"]);
  });

  // @tg: verifies:: [[openspec:external-apps#No access for web pages#Browser extensions]]
  it("are told from those of extensions", async () => {
    const { app } = await withApp();
    for (const site of ["none", "same-origin"]) expect((await app.request("GET", "/info", undefined, { "sec-fetch-site": site })).status).toBe(200);
  });
});

describe("recognizing the server", () => {
  // @tg: verifies:: [[openspec:external-apps#Recognizing the server#Greeting]]
  it("greets without telling anything about the vault", async () => {
    const { app } = await withApp();
    const { body } = await hello(app.port);
    expect(body).toEqual({ service: "quiet-tasks", versions: [1], server: expect.stringMatching(/^[0-9a-f]{32}$/) });
    const again = await app.restart();
    expect((await hello(again.port)).body.server).toBe(body.server);
  });

  // @tg: verifies:: [[openspec:external-apps#Recognizing the server#Proof for a connected app]]
  // @tg: verifies:: [[openspec:external-apps#Recognizing the server#Unknown app]]
  it("proves to a connected app that it knows the token, but to no other", async () => {
    const { h, app } = await withApp();
    const path = `/v1/hello?app=${app.id}&nonce=n1`;
    const key = crypto.createHash("sha256").update(app.token).digest("hex");
    expect((await send(app.port, "GET", path)).body.proof).toBe(crypto.createHmac("sha256", key).update(`n1:${app.port}`).digest("hex"));
    h.plugin.externalApps!.revoke(app.id);
    expect((await send(app.port, "GET", path)).body).not.toHaveProperty("proof");
  });
});

describe("connecting an app", () => {
  const ask = (port: number, headers: Record<string, string> = {}, name = "Chrome") =>
    send(port, "POST", "/v1/pairing", { "content-type": "application/json", ...headers }, JSON.stringify({ app: { name, kind: "chrome" }, code: "482913" }));
  const answer = async (port: number, id: string) => (await send(port, "GET", `/v1/pairing/${id}`)).body;
  const on = async () => {
    const h = await setup({ open: false });
    await h.plugin.externalApps!.setEnabled(true);
    return { h, port: await portOf(h) };
  };

  // @tg: verifies:: [[openspec:external-apps#Connecting an app#Allow an app]]
  it("asks the user, who allows it", async () => {
    const { h, port } = await on();
    const { id, expiresIn } = (await ask(port)).body;
    expect(expiresIn).toBe(120);
    expect(text(h.modal.titleEl)).toBe('Connect "Chrome"?');
    expect(h.modal.contentEl.textContent).toContain('"Chrome" asks to read and change the tasks in the vault "');
    expect(h.modal.contentEl.textContent).toContain("shows the code 482\u00a0913.");
    await h.click(h.button("Allow", h.modal.modalEl));
    expect(h.modals).toEqual([]);
    const approved = await answer(port, id);
    expect(approved).toMatchObject({ state: "approved", app: { name: "Chrome" }, openUrl: expect.stringMatching(/^obsidian:\/\/open\?vault=/) });
    // Repeatable until the token is used
    expect(await answer(port, id)).toEqual(approved);
    expect((await send(port, "GET", "/v1/info", { authorization: `Bearer ${approved.token}` })).status).toBe(200);
    expect(await answer(port, id)).toMatchObject({ error: { code: "not-found" } });
    expect(text(tab(h).row("Chrome")!)).toContain("Last used: Today");
  });

  // @tg: verifies:: [[openspec:external-apps#Connecting an app#Refuse an app]]
  it("tells the app that the user refused, and asks no more for a minute", async () => {
    const { h, port } = await on();
    const { id } = (await ask(port)).body;
    await h.click(h.button("Don't allow", h.modal.modalEl));
    expect(await answer(port, id)).toEqual({ state: "denied" });
    const again = await ask(port);
    expect(code(again)).toEqual([429, "too-many"]);
    expect(Number(again.headers["retry-after"])).toBe(60);
    expect(h.modals).toEqual([]);
    vi.advanceTimersByTime(60_000);
    expect((await ask(port)).status).toBe(202);
    // Escape and the cross close the dialog without an answer
    h.modal.close();
    expect(h.plugin.externalApps!.apps.list).toEqual([]);
  });

  // @tg: verifies:: [[openspec:external-apps#Connecting an app#Enter pressed by accident]]
  it("gives no button the focus", async () => {
    const { h, port } = await on();
    await ask(port);
    expect(document.activeElement).toBe(h.modal.contentEl);
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(h.modals).toHaveLength(1);
    expect(h.plugin.externalApps!.apps.list).toEqual([]);
  });

  // @tg: verifies:: [[openspec:external-apps#Connecting an app#Nobody answers]]
  it("closes the dialog after two minutes", async () => {
    const { h, port } = await on();
    const { id } = (await ask(port)).body;
    vi.advanceTimersByTime(119_000);
    expect(h.modals).toHaveLength(1);
    vi.advanceTimersByTime(2_000);
    expect(h.modals).toEqual([]);
    expect(await answer(port, id)).toEqual({ state: "expired" });
    // That was no refusal
    expect((await ask(port)).status).toBe(202);
  });

  // @tg: verifies:: [[openspec:external-apps#Connecting an app#Withdrawn request]]
  it("closes the dialog when the app takes its request back", async () => {
    const { h, port } = await on();
    const { id } = (await ask(port)).body;
    expect((await send(port, "DELETE", `/v1/pairing/${id}`)).status).toBe(204);
    expect(h.modals).toEqual([]);
    expect((await ask(port)).status).toBe(202);
    // Turning the setting off takes back all
    await h.plugin.externalApps!.setEnabled(false);
    expect(h.modals).toEqual([]);
  });

  // @tg: verifies:: [[openspec:external-apps#Connecting an app#Token of another extension]]
  it("ties the token to the extension", async () => {
    const { h, port } = await on();
    const { id } = (await ask(port, { origin: "chrome-extension://aaaa" })).body;
    await h.click(h.button("Allow", h.modal.modalEl));
    const { token } = await answer(port, id);
    const info = (origin: string) => send(port, "GET", "/v1/info", { authorization: `Bearer ${token}`, origin });
    expect((await info("chrome-extension://aaaa")).status).toBe(200);
    expect(code(await info("chrome-extension://bbbb"))).toEqual([403, "forbidden"]);
  });

  it("shows a long name with line breaks as one short line", async () => {
    const { h, port } = await on();
    await ask(port, {}, `Evil\n\u202e${"x".repeat(80)}`);
    expect(h.modal.titleEl.textContent).toBe(`Connect "Evil ${"x".repeat(45)}"?`);
  });
});

describe("connected apps", () => {
  // @tg: verifies:: [[openspec:external-apps#Connected apps#No token]]
  it("are the only ones that get an answer", async () => {
    const { h, app } = await withApp();
    const r = await new AppClient(h, app.port, "", "").get("/views/today");
    expect(r.body).toEqual({ error: { code: "unauthorized", message: expect.any(String) } });
  });

  // @tg: verifies:: [[openspec:external-apps#Connected apps#Disconnect an app]]
  // @tg: verifies:: [[openspec:settings#External apps settings#Disconnect in the settings]]
  it("are disconnected at once in the settings", async () => {
    const { h, app } = await withApp();
    const events = await app.events();
    const t = tab(h);
    await h.click(h.button("Disconnect", t.row("Chrome")!));
    await vi.waitFor(() => expect(events.ended).toBe(true));
    expect(code(await app.get("/info"))).toEqual([401, "unauthorized"]);
    expect(t.row("Chrome")).toBeUndefined();
    expect(t.text()).toContain(NO_APPS);
  });

  // @tg: verifies:: [[openspec:settings#External apps settings#Connected apps on the link]]
  it("are counted on the link in the settings", async () => {
    const { h, app } = await withApp();
    const value = () => settingRow(openSettings(h), "External apps").querySelector(".qx-settings-page-value")!.textContent;
    expect(value()).toBe("On\n1 app connected");
    h.plugin.externalApps!.apps.add("Thunderbird");
    expect(value()).toBe("On\n2 apps connected");
    for (const { id } of [...h.plugin.externalApps!.apps.list]) h.plugin.externalApps!.revoke(id);
    await vi.waitFor(async () => expect((await app.get("/info")).status).toBe(401));
    expect(value()).toBe("On\nNo apps connected");
    await h.plugin.externalApps!.setEnabled(false);
    expect(value()).toBe("Off\nNo apps connected");
  });

  // @tg: verifies:: [[openspec:external-apps#Connected apps#Synced settings]]
  // @tg: verifies:: [[openspec:settings#External apps settings#Another device]]
  it("and the setting stay on the device", async () => {
    const { h, app } = await withApp();
    await app.post("/tasks", { title: "x" });
    await h.plugin.saveSettings();
    const saved = JSON.stringify(h.saved);
    for (const x of ["Chrome", app.id, app.token, STORAGE_KEY, "externalApps"]) expect(saved).not.toContain(x);
    const other = await setup({ open: false, rawData: h.saved });
    expect(other.plugin.externalApps!.apps.enabled).toBe(false);
    expect(other.plugin.externalApps!.apps.list).toEqual([]);
  });

  // @tg: verifies:: [[openspec:external-apps#Connected apps#Restart]]
  it("stay connected after a restart, and after turning the setting off and on", async () => {
    const { h, app } = await withApp();
    const again = await app.restart();
    expect((await again.get("/info")).body.app).toEqual({ id: app.id, name: "Chrome" });
    await h.plugin.externalApps!.setEnabled(false);
    await h.plugin.externalApps!.setEnabled(true);
    expect((await again.get("/info")).status).toBe(200);
  });
});

describe("settings", () => {
  // @tg: verifies:: [[openspec:settings#External apps settings]]
  it("say on the link whether external apps are allowed", async () => {
    const h = await setup({ open: false });
    const value = () => text(settingRow(openSettings(h), "External apps").querySelector(".qx-settings-page-value"));
    expect(value()).toBe("Off No apps connected");
    await h.plugin.externalApps!.setEnabled(true);
    expect(value()).toBe("On No apps connected");
  });

  it("are read again by Obsidian 1.13 after each change, also while they are closed", async () => {
    apiVersion.current = "1.13.0";
    const h = await setup({ open: false });
    const settings = h.app.__settingTabs[0];
    let read = "";
    settings.update = () => (read = JSON.stringify(settings.getSettingDefinitions()));
    const external = h.plugin.externalApps!;
    await external.setEnabled(true);
    expect(read).toContain(ADDRESS);
    const { app } = external.apps.add("Chrome");
    expect(read).toContain('"name":"Chrome"');
    external.revoke(app.id);
    expect(read).not.toContain('"name":"Chrome"');
    await external.setEnabled(false);
    expect(read).not.toContain(ADDRESS);
  });

  // @tg: verifies:: [[openspec:settings#External apps settings#Phone]]
  it("have no such page on phones", async () => {
    Platform.isMobile = true;
    const h = await setup({ open: false });
    expect(h.plugin.externalApps).toBeNull();
    expect(text(openSettings(h))).not.toContain("External apps");
  });
});

describe("lists and views", () => {
  const now = "2026-12-24T10:00";
  const titles = (tasks: { title: string }[]) => tasks.map((t) => t.title);

  // @tg: verifies:: [[openspec:external-apps#Vault and lists for apps#Lists]]
  it("gives the lists in the order of the sidebar", async () => {
    const { h, app } = await withApp({ files: { Inbox: "- [ ] a\n  - [ ] sub\n- [x] b ✅ 2026-12-01\n", "Home/Work": "" }, settings: { listOrder: ["Home/Work", "Inbox"] } });
    h.store.lastAddList = "Home/Work";
    expect((await app.get("/lists")).body).toEqual({
      lists: [{ name: "Home/Work", title: "Work", open: 0 }, { name: "Inbox", title: "Inbox", open: 1 }],
      defaultList: "Inbox",
    });
  });

  // @tg: verifies:: [[openspec:external-apps#Views for apps#Today with an overdue task]]
  // @tg: verifies:: [[openspec:external-apps#Views for apps#Overdue tasks only]]
  it("gives today's tasks as the Today panel shows them, and the overdue ones", async () => {
    const { h, app } = await withApp({ now, files: { Inbox: "- [ ] a 📅 2026-12-24\n- [ ] b 📅 2026-12-20\n- [ ] c 📅 2026-12-25\n- [ ] d ⏰ 09:00 📅 2026-12-24\n" }, settings: { autoPostpone: false } });
    const day = await app.view("today");
    expect(day.today).toBe("2026-12-24");
    expect(titles(day.tasks.filter((t) => t.overdue))).toEqual(["b"]);
    expect(titles((await app.view("overdue")).tasks)).toEqual(["b"]);
    await h.openPanel();
    const shown = [...h.$(".qx-today-card", h.panelRoot).querySelectorAll(".qx-day-card-body > .qx-task")].map((r) => text(r.querySelector(":scope > .qx-task-line .qx-title-text")));
    expect(shown).toHaveLength(3);
    expect(titles(day.tasks)).toEqual(shown);
  });

  // @tg: verifies:: [[openspec:external-apps#Views for apps#Chosen context]]
  it("narrows views by the chosen context", async () => {
    const { app } = await withApp({
      now,
      files: { Inbox: "- [ ] a #work 📅 2026-12-24\n- [ ] b #home 📅 2026-12-24\n" },
      settings: { contexts: [WORK], activeContext: { kind: "context", name: "Work" } },
    });
    for (const path of ["today", "list?list=Inbox"]) {
      const v = await app.view(path);
      expect(titles(v.tasks)).toEqual(["a"]);
      expect(v.context).toBe("Work");
    }
  });

  // @tg: verifies:: [[openspec:external-apps#Views for apps#Closed tasks]]
  it("gives the closed tasks of today only when asked for", async () => {
    const { app } = await withApp({ now, files: { Inbox: "- [x] a 📅 2026-12-24 ✅ 2026-12-24\n" } });
    const v = await app.view("today?completed=true");
    expect([titles(v.completed!), v.tasks, v.progress]).toEqual([["a"], [], { done: 1, total: 1 }]);
    expect(await app.view("today")).not.toHaveProperty("completed");
  });

  // @tg: verifies:: [[openspec:external-apps#Views for apps#Overdue task closed today]]
  it("counts an overdue task closed today among today's closed tasks", async () => {
    const { app } = await withApp({ now, files: { Inbox: "- [x] a 📅 2026-12-20 ✅ 2026-12-24\n" } });
    const v = await app.view("today?completed=true");
    expect([titles(v.completed!), v.tasks, v.progress]).toEqual([["a"], [], { done: 1, total: 1 }]);
  });

  const REVIEW = { id: "review", boxes: ["r"], symbol: "eye", label: "Review", type: "in-progress" };
  const IDEA = { id: "idea", boxes: ["i"], symbol: "", label: "Idea", type: "other" };

  // @tg: verifies:: [[openspec:external-apps#Views for apps#Statuses in views]]
  it("counts a task as open or closed by the type of its status", async () => {
    const day = (box: string, title: string, date = "2026-12-24") => `- [${box}] ${title} 📅 ${date}\n`;
    const { h, app } = await withApp({
      now,
      files: { Inbox: [day("/", "doing"), day("&", "waiting"), day("r", "review"), day("!", "unknown"), day("-", "cancelled"), day("x", "done"), day("/", "late", "2026-12-20"), day("i", "idea", "2026-12-20"), "- [/] undated\n- [-] never\n"].join("") },
      settings: { autoPostpone: false, taskStatuses: [...DEFAULT_TASK_STATUSES, REVIEW, IDEA] },
    });
    const today = await app.view("today?completed=true");
    const fields = Object.fromEntries([...today.tasks, ...today.completed!].map((t) => [t.title, [t.status, t.statusType, t.closed, t.overdue]]));
    expect(fields).toEqual({
      doing: ["in-progress", "in-progress", false, false],
      waiting: ["waiting", "waiting", false, false],
      review: ["review", "in-progress", false, false],
      unknown: ["unknown", "unknown", false, false],
      late: ["in-progress", "in-progress", false, true],
      cancelled: ["failed", "failed", true, false],
      done: ["completed", "completed", true, false],
    });
    expect(titles(today.completed!).sort()).toEqual(["cancelled", "done"]);
    expect(titles((await app.view("overdue")).tasks)).toEqual(["late"]);
    const list = await app.view("list?list=Inbox&completed=true");
    expect([list.tasks.length, titles(list.completed!).sort()]).toEqual([7, ["cancelled", "done", "never"]]);
    expect(list.tasks.find((t) => t.title === "idea")).toMatchObject({ status: "idea", statusType: "other", closed: false, overdue: false });
    expect((await app.get("/lists")).body.lists).toEqual([{ name: "Inbox", title: "Inbox", open: 7 }]);
    await h.openPanel();
    const rows = [...h.$(".qx-today-card", h.panelRoot).querySelectorAll(".qx-day-card-body > .qx-task")].map((r) => text(r.querySelector(":scope > .qx-task-line .qx-title-text")));
    expect(rows.filter((x) => titles(today.tasks).includes(x))).toEqual(titles(today.tasks));
    // Like the panel, without the waiting task
    expect(today.progress).toEqual({ done: 1, total: 5 });
    expect(text(h.$(".qx-day-progress-text", h.panelRoot))).toContain("1/5");
  });

  // @tg: verifies:: [[openspec:external-apps#Views for apps#List of a view]]
  it("knows no list by a wrong name", async () => {
    const { app } = await withApp();
    expect(code(await app.get("/views/list?list=Wrok"))).toEqual([404, "unknown-list"]);
    expect(code(await app.get("/views/list"))).toEqual([400, "invalid"]);
  });
});

describe("tasks", () => {
  // @tg: verifies:: [[openspec:external-apps#Tasks for apps#Title with a link]]
  it("have a title without link syntax and all their links", async () => {
    const { app } = await withApp({ files: { Inbox: "- [ ] Prepare [[Meeting notes|the meeting]] 🔗[Invoice](mid:a+b@example.com) 🔗[[Plan]]\n" } });
    const [t] = (await app.view("list?list=Inbox")).tasks;
    expect(t).toMatchObject({ title: "Prepare [[Meeting notes|the meeting]]", titleText: "Prepare the meeting" });
    expect(t.links).toEqual([
      { label: "Invoice", url: "mid:a+b@example.com" },
      { label: "Plan", url: null },
      { label: "the meeting", url: null },
    ]);
  });

  // @tg: verifies:: [[openspec:external-apps#Tasks for apps#Id after a change in Obsidian]]
  it("keep their id when they are renamed", async () => {
    const { h, app } = await withApp({ files: { Inbox: "- [ ] Pay rent\n" } });
    const id = await app.idOf("Pay rent");
    await h.store.edit(h.store.list("Inbox")!.tasks[0].id, { title: "Pay the rent" });
    expect((await app.post(`/tasks/${id}/complete`)).body.task).toMatchObject({ title: "Pay the rent", closed: true });
  });

  // @tg: verifies:: [[openspec:external-apps#Tasks for apps#Id after a restart]]
  it("are found by an id from before a restart", async () => {
    const { h, app } = await withApp({ files: { Inbox: "- [ ] first ^one\n- [ ] Pay rent\n" } });
    const [one, rent] = [await app.idOf("first"), await app.idOf("Pay rent")];
    const again = await app.restart();
    expect((await again.post(`/tasks/${rent}/complete`)).body.task).toMatchObject({ title: "Pay rent", closed: true });
    // By its block id also with another title
    await h.store.edit(h.store.list("Inbox")!.tasks[0].id, { title: "renamed" });
    expect((await again.post(`/tasks/${one}/complete`)).body.task).toMatchObject({ title: "renamed", closed: true });
  });

  // @tg: verifies:: [[openspec:external-apps#Tasks for apps#Two tasks fit]]
  it("are not guessed when two fit, or none", async () => {
    const { h, app } = await withApp({ files: { Work: "- [ ] Call Bob\n- [ ] Call Bob\n- [ ] gone\n" } });
    const [bob, gone] = [await app.idOf("Call Bob", "Work"), await app.idOf("gone", "Work")];
    const again = await app.restart();
    expect(code(await again.post(`/tasks/${bob}/complete`))).toEqual([409, "ambiguous"]);
    await h.store.remove(h.store.list("Work")!.tasks[2].id);
    expect(code(await again.post(`/tasks/${gone}/complete`))).toEqual([404, "not-found"]);
    expect(h.file("Work")).not.toContain("[x]");
  });

  // @tg: verifies:: [[openspec:external-apps#Tasks for apps#Only one can be completed]]
  it("are found when only one of two can be changed as asked", async () => {
    const { h, app } = await withApp({ files: { Inbox: "- [x] Call Bob ✅ 2026-12-01\n- [ ] Call Bob\n" } });
    const id = (await app.view("list?list=Inbox")).tasks[0].id;
    const again = await app.restart();
    expect((await again.post(`/tasks/${id}/complete`)).body.undo).toEqual(expect.any(String));
    expect(h.file("Inbox").match(/\[x\]/g)).toHaveLength(2);
  });
});

describe("captures", () => {
  const field = (h: Harness, selector = "input[type=text], input:not([type])") => h.modal.modalEl.querySelector<HTMLInputElement>(selector)!;
  const create = (h: Harness) => h.click(h.button("Create task", h.modal.modalEl));
  const link = (url: string, title: string) => ({ links: [{ url, title }] });

  // @tg: verifies:: [[openspec:external-apps#Capturing from an app#Text selected in a browser]]
  it("open the prefilled dialog, also when links add tasks without asking", async () => {
    const { h, app } = await withApp({ settings: { dialogs: { addingFromLinks: "add" } } });
    const r = await app.post("/captures", { text: "Read this", note: "one\ntwo", list: "Inbox", ...link("https://example.com/post", "A post") });
    expect([r.status, r.body.capture.state, r.body.replayed]).toEqual([202, "open", false]);
    expect(field(h).value).toBe("Read this");
    await create(h);
    expect(h.file("Inbox")).toContain("- [ ] Read this [link::[A post](https://example.com/post)]");
    expect(h.store.list("Inbox")!.tasks[1].note).toEqual(["one", "two"]);
  });

  // @tg: verifies:: [[openspec:external-apps#Capturing from an app#Mail]]
  it("can link to a mail", async () => {
    const { h, app } = await withApp();
    await app.post("/captures", { text: "Answer Bob", ...link("mid:abc@example.com", "Invoice") });
    await create(h);
    expect(h.store.list("Inbox")!.tasks[1].links.map((l) => l.target)).toEqual(["[Invoice](mid:abc@example.com)"]);
  });

  // @tg: verifies:: [[openspec:external-apps#Capturing from an app#Subject of a mail]]
  it("take a title literally until the user edits it", async () => {
    const { h, app } = await withApp();
    await app.post("/captures", { title: "Invoice for tomorrow #42a" });
    expect(h.modal.modalEl.querySelectorAll(".qx-smart-chip")).toHaveLength(0);
    await create(h);
    expect(h.store.list("Inbox")!.tasks[1]).toMatchObject({ title: "Invoice for tomorrow #42a", due: null });
    await app.post("/captures", { title: "Invoice for" });
    await h.type(field(h), "Invoice tomorrow");
    expect(h.modal.modalEl.querySelectorAll(".qx-smart-chip")).toHaveLength(1);
    await create(h);
    expect(h.store.list("Inbox")!.tasks[2]).toMatchObject({ title: "Invoice", due: "2026-12-06" });
  });

  // @tg: verifies:: [[openspec:external-apps#Capturing from an app#Several captures at once]]
  it("open one dialog after another", async () => {
    const { h, app } = await withApp();
    const states = [];
    for (const text of ["a1", "b1", "c1"]) states.push((await app.post("/captures", { text })).body.capture.state);
    expect(states).toEqual(["open", "waiting", "waiting"]);
    expect(h.modals).toHaveLength(1);
    expect([text(h.modal.titleEl), field(h).value]).toEqual(["New task (1 of 3)", "a1"]);
    h.modal.close();
    await settle();
    expect([text(h.modal.titleEl), field(h).value]).toEqual(["New task (1 of 2)", "b1"]);
    await create(h);
    await settle();
    expect([text(h.modal.titleEl), field(h).value]).toEqual(["New task", "c1"]);
    h.modal.close();
    await settle();
    expect(h.modals).toEqual([]);
    expect(h.store.list("Inbox")!.tasks.map((t) => t.title)).toEqual(["a", "b1"]);
  });

  // @tg: verifies:: [[openspec:external-apps#Capturing from an app#Restart with waiting captures]]
  it("are shown again after a restart, even with the setting off", async () => {
    const { h, app } = await withApp();
    for (const text of ["a1", "b1"]) await app.post("/captures", { text });
    await h.plugin.externalApps!.setEnabled(false);
    await h.restart(false);
    await vi.waitFor(() => expect([text(h.modal.titleEl), field(h).value]).toEqual(["New task (1 of 2)", "a1"]));
    h.modal.close();
    await settle();
    expect(field(h).value).toBe("b1");
    h.modal.close();
    await h.restart(false);
    await settle();
    expect(h.modals).toEqual([]);
  });

  // @tg: verifies:: [[openspec:external-apps#Capturing from an app#Unknown list]]
  it("say when their list does not exist", async () => {
    const { h, app } = await withApp();
    await app.post("/captures", { text: "x", list: "Wrok" });
    expect(h.notices).toContain('No list "Wrok"');
    await create(h);
    expect(h.file("Inbox")).toContain("- [ ] x");
  });

  it("are refused when 50 wait", async () => {
    const { app } = await withApp();
    for (let i = 0; i < 50; i++) expect((await app.post("/captures", { text: `t${i}` })).status).toBe(202);
    expect(code(await app.post("/captures", { text: "one more" }))).toEqual([429, "too-many"]);
  });

  // @tg: verifies:: [[openspec:external-apps#Repeated requests of an app#Capture sent twice]]
  it("open no dialog when they are sent again", async () => {
    const { h, app } = await withApp();
    await app.post("/captures", { text: "x" }, "again");
    h.modal.close();
    await settle();
    expect((await app.post("/captures", { text: "x" }, "again")).body).toMatchObject({ capture: { state: "done" }, focused: false, replayed: true });
    expect(h.modals).toEqual([]);
  });

  // @tg: verifies:: [[openspec:external-apps#Text and links from apps#Script as a link]]
  // @tg: verifies:: [[openspec:external-apps#Text and links from apps#Large body]]
  it("are refused with a link to a script or a large body", async () => {
    const { h, app } = await withApp();
    expect(code(await app.post("/captures", { text: "x", ...link("javascript:alert(1)", "x") }))).toEqual([400, "invalid"]);
    expect(code(await app.post("/captures", { text: "x", note: "n".repeat(100 * 1024) }))).toEqual([413, "too-large"]);
    expect(h.modals).toEqual([]);
  });
});

describe("adding tasks", () => {
  const files = { Inbox: "" };

  // @tg: verifies:: [[openspec:external-apps#Adding a task from an app#Quick add]]
  it("reads a text as quick add; other fields fill the gaps", async () => {
    const { h, app } = await withApp({ now: "2026-12-24T10:00", files });
    expect((await app.post("/tasks", { text: "Buy milk tomorrow #errand" })).status).toBe(201);
    expect(h.file("Inbox")).toContain("- [ ] Buy milk #errand 📅 2026-12-25");
    const { task } = (await app.post("/tasks", { text: "Call tomorrow #a", date: "2027-01-01", time: "09:00", tags: ["b", "A"] })).body;
    expect(task).toMatchObject({ title: "Call", date: "2026-12-25", time: "09:00", tags: ["b", "A"] });
    // One undo step, and no dialog or view
    await h.store.undo();
    expect(h.store.list("Inbox")!.tasks).toHaveLength(1);
    expect(h.modals).toEqual([]);
  });

  // @tg: verifies:: [[openspec:external-apps#Adding a task from an app#Text typed the day before]]
  it("counts days from the one the text was typed on", async () => {
    const { app } = await withApp({ now: "2026-12-24T10:00", files });
    expect((await app.post("/tasks", { text: "Buy milk tomorrow", typedOn: "2026-12-23" })).body.task.date).toBe("2026-12-24");
  });

  // @tg: verifies:: [[openspec:external-apps#Adding a task from an app#Literal title]]
  it("takes a title literally", async () => {
    const { app } = await withApp({ files });
    expect((await app.post("/tasks", { title: 'Watch "Tomorrow"', date: "2026-12-31" })).body.task).toMatchObject({ title: 'Watch "Tomorrow"', date: "2026-12-31" });
  });

  // @tg: verifies:: [[openspec:external-apps#Adding a task from an app#No list named]]
  it("creates the list for tasks from outside and leaves the previous list alone", async () => {
    const { h, app } = await withApp({ files: { Work: "" }, settings: { incomingTaskList: "Errands" } });
    h.store.lastAddList = "Work";
    expect((await app.get("/lists")).body.defaultList).toBe("Errands");
    expect((await app.post("/tasks", { title: "Buy milk" })).body.task.list).toBe("Errands");
    expect((await app.post("/tasks", { title: "Buy bread", list: "Errands" })).status).toBe(201);
    expect(h.lines("Errands")).toEqual(["- [ ] Buy milk", "- [ ] Buy bread"]);
    expect(h.store.lastAddList).toBe("Work");
  });

  // @tg: verifies:: [[openspec:external-apps#Adding a task from an app#Unknown list refused]]
  it("adds nothing to an unknown list", async () => {
    const { h, app } = await withApp({ files });
    expect(code(await app.post("/tasks", { title: "x", list: "Wrok" }))).toEqual([404, "unknown-list"]);
    expect(h.store.lists.flatMap((l) => l.tasks)).toEqual([]);
  });

  // @tg: verifies:: [[openspec:external-apps#Text and links from apps#Several lines as a title]]
  it("makes one line of several", async () => {
    const { h, app } = await withApp({ files });
    await app.post("/tasks", { title: "One\n- [ ] two" });
    expect(h.store.list("Inbox")!.tasks.map((t) => t.title)).toEqual(["One - [ ] two"]);
  });

  // @tg: verifies:: [[openspec:external-apps#Repeated requests of an app#Answer lost]]
  it("adds a task once for one key, also after a restart and at the same time", async () => {
    const { h, app } = await withApp({ files });
    const add = (a: AppClient) => a.post("/tasks", { title: "Buy milk" }, "milk");
    expect((await Promise.all([add(app), add(app)])).map((r) => r.status).sort()).toEqual([200, 201]);
    const again = await add(await app.restart());
    expect([again.status, again.body.replayed, again.body.task.title]).toEqual([200, true, "Buy milk"]);
    expect(h.store.list("Inbox")!.tasks).toHaveLength(1);
  });

  // @tg: verifies:: [[openspec:external-apps#Repeated requests of an app#Key used for something else]]
  it("refuses a key that was used for another task", async () => {
    const { h, app } = await withApp({ files });
    await app.post("/tasks", { title: "Buy milk" }, "k");
    expect(code(await app.post("/tasks", { title: "Buy bread" }, "k"))).toEqual([409, "idempotency-conflict"]);
    expect(h.store.list("Inbox")!.tasks).toHaveLength(1);
  });
});

describe("closing tasks", () => {
  // @tg: verifies:: [[openspec:external-apps#Closing tasks from an app#Complete a task]]
  it("writes the completion", async () => {
    const { h, app } = await withApp({ now: "2026-12-24T10:00", files: { Inbox: "- [ ] Pay rent 📅 2026-12-24\n" } });
    const r = await app.post(`/tasks/${await app.idOf("Pay rent")}/complete`);
    expect(r.body).toMatchObject({ task: { closed: true, completedAt: "2026-12-24" }, undo: expect.any(String) });
    expect(h.file("Inbox")).toContain("- [x] Pay rent 📅 2026-12-24 ✅ 2026-12-24");
  });

  // @tg: verifies:: [[openspec:external-apps#Closing tasks from an app#Undo a repeating task]]
  it("takes the next occurrence back when undone", async () => {
    const { h, app } = await withApp({ files: { Inbox: "- [ ] Water the plants 🔁 every day 📅 2026-12-05\n" } });
    const before = h.file("Inbox");
    const { undo } = (await app.post(`/tasks/${await app.idOf("Water the plants")}/complete`)).body;
    expect(h.store.list("Inbox")!.tasks).toHaveLength(2);
    expect((await app.post(`/undo/${undo}`)).body).toEqual({ undone: true });
    expect(h.file("Inbox")).toBe(before);
  });

  // @tg: verifies:: [[openspec:external-apps#Closing tasks from an app#Completed already]]
  it("leaves a completed task as it is", async () => {
    const { h, app } = await withApp({ files: { Inbox: "- [ ] Pay rent\n" } });
    const id = await app.idOf("Pay rent");
    await h.store.setStatus(h.store.list("Inbox")!.tasks[0].id, "x");
    const step = h.store.lastUndoStep;
    expect((await app.post(`/tasks/${id}/complete`)).body).toMatchObject({ task: { closed: true }, undo: null });
    expect(h.store.lastUndoStep).toBe(step);
  });

  // @tg: verifies:: [[openspec:external-apps#Closing tasks from an app#Task in progress]]
  it("completes a repeating task in progress, and undoing brings its status back", async () => {
    const { h, app } = await withApp({ files: { Inbox: "- [/] Water the plants 🔁 every day 📅 2026-12-05\n" } });
    const before = h.file("Inbox");
    const r = (await app.post(`/tasks/${await app.idOf("Water the plants")}/complete`)).body;
    expect(r).toMatchObject({ task: { status: "completed", closed: true }, undo: expect.any(String) });
    expect(h.file("Inbox")).toMatch(/- \[x\] Water the plants .*✅/);
    expect(h.file("Inbox")).toContain("- [ ] Water the plants");
    await app.post(`/undo/${r.undo}`);
    expect(h.file("Inbox")).toBe(before);
    // It is open already
    const id = await app.idOf("Water the plants");
    expect((await app.post(`/tasks/${id}/reopen`)).body).toMatchObject({ task: { status: "in-progress" }, undo: null });
    expect(h.file("Inbox")).toBe(before);
  });

  // @tg: verifies:: [[openspec:external-apps#Closing tasks from an app#Failed task]]
  it("leaves a failed task failed, and reopens it as to do", async () => {
    const { h, app } = await withApp({ files: { Inbox: "- [-] Learn the harp ❌ 2026-12-01\n" } });
    const id = (await app.view("list?list=Inbox&completed=true")).completed![0].id;
    expect((await app.post(`/tasks/${id}/complete`)).body).toMatchObject({ task: { status: "failed", closed: true }, undo: null });
    expect((await app.post(`/tasks/${id}/reopen`)).body).toMatchObject({ task: { status: "open", closed: false }, undo: expect.any(String) });
    expect(h.file("Inbox")).toBe(h.file("Inbox").replace("[-]", "[ ]").replace(" ❌ 2026-12-01", ""));
    expect(h.file("Inbox")).toContain("- [ ] Learn the harp\n");
  });

  // @tg: verifies:: [[openspec:external-apps#Closing tasks from an app#Status of the user]]
  it("completes with the user's first status of the type Completed", async () => {
    const shipped = { id: "shipped", boxes: ["s"], symbol: "", label: "Shipped", type: "completed" };
    const { h, app } = await withApp({ files: { Inbox: "- [ ] Release\n" }, settings: { taskStatuses: [shipped, ...DEFAULT_TASK_STATUSES] } });
    const id = await app.idOf("Release");
    expect((await app.post(`/tasks/${id}/complete`)).body.task).toMatchObject({ status: "shipped", statusType: "completed", closed: true });
    expect(h.file("Inbox")).toContain("- [s] Release ✅");
    expect((await app.post(`/tasks/${id}/complete`)).body.undo).toBeNull();
  });

  // @tg: verifies:: [[openspec:external-apps#Closing tasks from an app#Something else changed since]]
  it("does not undo once something else was changed", async () => {
    const { h, app } = await withApp({ files: { Inbox: "- [ ] a\n- [ ] b\n" } });
    const { undo } = (await app.post(`/tasks/${await app.idOf("a")}/complete`)).body;
    await h.store.edit(h.store.list("Inbox")!.tasks.find((t) => t.title === "b")!.id, { title: "b2" });
    expect(code(await app.post(`/undo/${undo}`))).toEqual([409, "undo-expired"]);
    expect(h.file("Inbox")).toMatch(/\[x\] a/);
    expect(h.file("Inbox")).toContain("[ ] b2");
  });
});

describe("showing something", () => {
  afterEach(() => {
    delete (window as unknown as { electronWindow?: unknown }).electronWindow;
  });

  // @tg: verifies:: [[openspec:external-apps#Showing something from an app#Show a task]]
  it("shows a task and brings the window to the front", async () => {
    const { h, app } = await withApp({ files: { Inbox: "- [ ] Pay rent\n" } });
    const calls: string[] = [];
    const own = { isMinimized: () => true, isFocused: () => calls.includes("focus"), restore: () => calls.push("restore"), show: () => calls.push("show"), focus: () => calls.push("focus") };
    (window as unknown as { electronWindow: unknown }).electronWindow = own;
    const r = await app.post("/open", { task: await app.idOf("Pay rent") });
    expect(r.body).toEqual({ focused: true, openUrl: expect.stringMatching(/^obsidian:/) });
    expect(calls).toEqual(["restore", "show", "focus"]);
    await settle();
    expect(h.$<HTMLTextAreaElement>(".qx-detail textarea").value).toBe("Pay rent");
  });

  it("says when the desktop does not give the window the focus", async () => {
    const { app } = await withApp();
    (window as unknown as { electronWindow: unknown }).electronWindow = { isMinimized: () => false, isFocused: () => false, restore() {}, show() {}, focus() {} };
    let r: Awaited<ReturnType<typeof app.post>> | null = null;
    void app.post("/open", {}).then((x) => (r = x));
    await vi.waitFor(() => expect(r?.body.focused).toBe(false));
  });

  // @tg: verifies:: [[openspec:external-apps#Showing something from an app#Unknown section]]
  it("shows nothing for an unknown section", async () => {
    const { h, app } = await withApp();
    expect(code(await app.post("/open", { section: "nonsense" }))).toEqual([404, "not-found"]);
    expect(h.leaf).toBeNull();
  });
});

describe("change stream", () => {
  const revision = (s: string) => [...s.matchAll(/"revision":"([^"]+)"/g)].pop()![1];

  // @tg: verifies:: [[openspec:external-apps#Change stream for apps#Change in the editor]]
  it("tells about a change of a file", async () => {
    const { h, app } = await withApp();
    const events = await app.events();
    await vi.waitFor(() => expect(events.count("ready")).toBe(1));
    expect(revision(events.text)).toBe((await app.view("today")).revision);
    await h.vault.modify(h.vault.getAbstractFileByPath("Projects/Tasks/Inbox.md") as never, "- [ ] a\n- [ ] from the editor\n");
    await vi.waitFor(() => expect(events.count("change")).toBe(1));
    const v = await app.view("list?list=Inbox");
    expect(v.tasks.map((t) => t.title)).toContain("from the editor");
    expect(revision(events.text)).toBe(v.revision);
  });

  // @tg: verifies:: [[openspec:external-apps#Change stream for apps#Other context]]
  it("tells about another context, but not about settings that views do not depend on", async () => {
    const { h, app } = await withApp({ settings: { contexts: [WORK] } });
    const events = await app.events();
    await vi.waitFor(() => expect(events.count("ready")).toBe(1));
    h.settings.replaceSelectionWithLink = !h.settings.replaceSelectionWithLink;
    await h.plugin.saveSettings();
    await vi.advanceTimersByTimeAsync(1000);
    h.settings.activeContext = { kind: "context", name: "Work" };
    await h.plugin.saveSettings();
    await vi.waitFor(() => expect(events.count("change")).toBe(1));
    expect(revision(events.text)).toBe((await app.view("today")).revision);
  });

  // @tg: verifies:: [[openspec:external-apps#Change stream for apps#Changed status]]
  it("tells about another type of a status", async () => {
    const { h, app } = await withApp({ files: { Inbox: "- [/] a\n" } });
    const events = await app.events();
    await vi.waitFor(() => expect(events.count("ready")).toBe(1));
    const other = DEFAULT_TASK_STATUSES.map((s) => (s.id === "in-progress" ? { ...s, type: "waiting" } : s));
    h.data.value = { ...(h.saved as object), taskStatuses: other };
    await h.plugin.onExternalSettingsChange();
    await vi.waitFor(() => expect(events.count("change")).toBeGreaterThan(0));
    const v = await app.view("list?list=Inbox");
    expect(v.tasks[0]).toMatchObject({ status: "in-progress", statusType: "waiting" });
    expect(revision(events.text)).toBe(v.revision);
  });

  // @tg: verifies:: [[openspec:external-apps#Change stream for apps#Midnight]]
  it("tells about a new day", async () => {
    const { app } = await withApp({ now: "2026-12-24T23:59" });
    const events = await app.events();
    await vi.advanceTimersByTimeAsync(3 * 60_000);
    await vi.waitFor(() => expect(events.text).toMatch(/event: day\ndata: .*"today":"2026-12-25"/));
  });

  // @tg: verifies:: [[openspec:external-apps#Change stream for apps#Many changes at once]]
  it("tells about many changes with one event", async () => {
    const { h, app } = await withApp({ files: { Inbox: Array.from({ length: 30 }, (_, i) => `- [ ] t${i}\n`).join("") } });
    const events = await app.events();
    await vi.waitFor(() => expect(events.count("ready")).toBe(1));
    for (const t of [...h.store.list("Inbox")!.tasks]) await h.store.setStatus(t.id, "x");
    await vi.waitFor(() => expect(events.count("change")).toBeGreaterThan(0));
    await vi.advanceTimersByTimeAsync(1000);
    const v = await app.view("today");
    await vi.waitFor(() => expect(revision(events.text)).toBe(v.revision));
    expect(events.count("change")).toBeLessThanOrEqual(4);
  });
});

describe("stability", () => {
  // @tg: verifies:: [[openspec:external-apps#Stability of the interface#Unknown path]]
  it("answers an unknown path with the documented error", async () => {
    const { app } = await withApp();
    const r = await app.get("/nothing");
    expect([r.status, r.body]).toEqual([404, { error: { code: "not-found", message: expect.any(String) } }]);
    expect(code(await send(app.port, "GET", "/v2/hello"))).toEqual([404, "not-found"]);
  });
});
