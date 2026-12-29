// The requests of apps and their answers, as docs/external-apps-api.md describes them
import type { App } from "obsidian";
import { API_VERSION, LIMITS, serverProof, SERVICE_NAME, type Capability, type CaptureAccepted, type Focused, type Hello, type Info, type TaskAdded, type TaskChanged, type ViewName } from "@quiet-tasks/app-client";
import { Refusal } from "@quiet-tasks/app-client/refusal";
import type { ChangeFeed } from "@quiet-tasks/app-server/changeFeed";
import type { ConnectedApp, ConnectedApps } from "@quiet-tasks/app-server/connectedApps";
import type { Pairings } from "@quiet-tasks/app-server/pairing";
import type { RequestKeys } from "@quiet-tasks/app-server/requestKeys";
import type { AppReply, AppRequest } from "@quiet-tasks/app-server/server";
import { ensureIncomingList, outsideList, rememberOutsideList } from "#obsidian-plugin/entry";
import { today } from "@quiet-tasks/utilities/dates";
import { completedBox, isOpenStatus, openBox } from "#obsidian-plugin/statuses";
import type { TaskStore } from "#obsidian-plugin/store";
import type { TaskHit, TaskNode } from "@quiet-tasks/task-parser/model";
import { SECTION_NAMES, type SectionName } from "#obsidian-plugin/view/sections";
import type { CaptureQueue } from "./captures";
import { readCapture, readNewTask, readOpen, readPairing } from "./input";
import type { AppTasks } from "./tasks";
import { listsOf, viewOf } from "./views";
import { bringToFront } from "./windowFocus";

const CAPABILITIES: Capability[] = ["captures", "tasks", "views", "undo", "open", "events"];
const VIEWS: readonly ViewName[] = ["today", "overdue", "list"];

/** What the interface needs from the plugin */
export interface AppApiHost {
  readonly app: App;
  readonly store: TaskStore;
  readonly manifest: { version: string };
  ensureTasksLoaded(): Promise<void>;
  showInView(target: { section?: SectionName; list?: string; taskId?: string }): Promise<void>;
}

export interface AppApiParts {
  apps: ConnectedApps;
  pairings: Pairings;
  keys: RequestKeys;
  captures: CaptureQueue;
  tasks: AppTasks;
  feed: ChangeFeed;
  newId(): string;
  /** Disconnect an app */
  revoke(id: string): void;
}

/** An `obsidian://` link that opens this vault, by the id Obsidian gave it on this device */
export function vaultOf(app: App): { id: string; name: string; openUrl: string } {
  const name = app.vault.getName();
  const id = (app as unknown as { appId?: string }).appId ?? name;
  return { id, name, openUrl: `obsidian://open?vault=${encodeURIComponent(id)}` };
}

export class AppApi {
  /** The latest change an app made to a task, with the undo step that takes it back */
  private undoable: { id: string; step: object } | null = null;
  private turn: Promise<unknown> = Promise.resolve();

  constructor(
    private host: AppApiHost,
    private parts: AppApiParts
  ) {}

  async answer(req: AppRequest): Promise<AppReply> {
    const [first, second, third] = req.path;
    const route = req.path.join("/");
    const { pairings, feed } = this.parts;

    if (route === "hello") {
      allow(req, "GET");
      return ok(await this.hello(req));
    }
    if (route === "pairing") {
      allow(req, "POST");
      return { status: 202, body: pairings.start(readPairing(await req.body()), req.origin) };
    }
    if (first === "pairing" && req.path.length === 2) {
      allow(req, "GET", "DELETE");
      if (req.method === "GET") return ok(pairings.state(second));
      pairings.withdraw(second);
      return { status: 204 };
    }

    const app = this.authenticate(req);
    if (route === "info") {
      allow(req, "GET");
      return ok(this.info(app));
    }
    if (route === "app") {
      allow(req, "DELETE");
      this.parts.revoke(app.id);
      return { status: 204 };
    }
    if (route === "lists") {
      allow(req, "GET");
      await this.host.ensureTasksLoaded();
      return ok(listsOf(this.host.store));
    }
    const view = req.path.length === 2 && first === "views" ? VIEWS.find((v) => v === second) : undefined;
    if (view) {
      allow(req, "GET");
      const list = view === "list" ? req.query.get("list") : null;
      if (view === "list" && list === null) throw new Refusal("invalid", '"list" is missing');
      await this.host.ensureTasksLoaded();
      const answer = viewOf(this.host.store, view, list, req.query.get("completed") === "true", (r) => this.parts.tasks.toApp(r.list, r.task));
      return ok({ ...answer, revision: feed.revision });
    }
    if (route === "events") {
      allow(req, "GET");
      await this.host.ensureTasksLoaded();
      return { stream: app.id, first: feed.ready() };
    }
    if (route === "captures") {
      allow(req, "POST");
      return this.capture(app, req);
    }
    if (route === "tasks") {
      allow(req, "POST");
      return this.addTask(app, req);
    }
    if (first === "tasks" && req.path.length === 3 && (third === "complete" || third === "reopen")) {
      allow(req, "POST");
      return ok(await this.inTurn(app, () => this.setClosed(second, third === "complete")));
    }
    if (first === "undo" && req.path.length === 2) {
      allow(req, "POST");
      return ok(await this.inTurn(app, () => this.undo(second)));
    }
    if (route === "open") {
      allow(req, "POST");
      const body = await req.body(true);
      return ok(await this.inTurn(app, () => this.open(body)));
    }
    throw new Refusal("not-found", "Unknown path");
  }

  // @tg: implements:: [[openspec:external-apps#Recognizing the server]]
  // @tg: implements:: [[decisions#Server proves itself before the token is sent]]
  private async hello({ query, port }: AppRequest): Promise<Hello> {
    const app = this.parts.apps.byId(query.get("app"));
    const nonce = query.get("nonce");
    const proof = app && nonce && nonce.length <= LIMITS.key ? await serverProof(app.tokenHash, nonce, port) : undefined;
    return { service: SERVICE_NAME, versions: [API_VERSION], server: this.parts.apps.server, ...(proof ? { proof } : {}) };
  }

  /** The app whose token the request has */
  // @tg: implements:: [[openspec:external-apps#Connected apps]]
  private authenticate({ token, origin }: AppRequest): ConnectedApp {
    const { apps, pairings } = this.parts;
    const app = token === null ? null : apps.find(token);
    if (!app) throw new Refusal("unauthorized", "Unknown token");
    if (origin !== null && origin !== app.origin) throw new Refusal("forbidden", "The token belongs to another app");
    pairings.tokenUsed(app.id);
    apps.used(app);
    return app;
  }

  // @tg: implements:: [[openspec:external-apps#Vault and lists for apps]]
  private info(app: ConnectedApp): Info {
    const { id, name, openUrl } = vaultOf(this.host.app);
    return {
      api: { version: API_VERSION, capabilities: CAPABILITIES },
      plugin: { version: this.host.manifest.version },
      vault: { id, name },
      app: { id: app.id, name: app.name },
      today: today(),
      openUrl,
    };
  }

  // @tg: implements:: [[openspec:external-apps#Capturing from an app]]
  private async capture(app: ConnectedApp, req: AppRequest): Promise<AppReply> {
    const body = await req.body();
    const { captures } = this.parts;
    const { result: id, replayed } = await this.once(app, req, body, () => captures.add(readCapture(body)));
    const state = captures.state(id);
    const answer: CaptureAccepted = { capture: { id, state }, ...(await this.focus(state !== "done")), replayed };
    return { status: 202, body: answer };
  }

  // @tg: implements:: [[openspec:external-apps#Adding a task from an app]]
  private async addTask(app: ConnectedApp, req: AppRequest): Promise<AppReply> {
    const body = await req.body();
    const { store } = this.host;
    const { tasks } = this.parts;
    const { result, replayed } = await this.once(app, req, body, async () => {
      const t = readNewTask(body);
      const target = outsideList(store, t.list);
      if (target.name === null) throw new Refusal("unknown-list", `No list "${t.list}"`);
      const list = target.incoming ? await ensureIncomingList(store) : target.name;
      if (list === null) throw new Refusal("unknown-list", "There is no list");
      const id = await store.addTask(list, t.text, undefined, t.defaults, t.literal ? "title" : false);
      // The app forgets the task once it has the answer, so it must be in the file
      await store.whenSaved();
      const hit = id && store.find(id);
      if (!hit) throw new Refusal("internal", "The task could not be saved");
      rememberOutsideList(store, list);
      return tasks.idOf(hit.list, hit.task);
    });
    let task: TaskAdded["task"] = null;
    try {
      const hit = tasks.find(result);
      task = tasks.toApp(hit.list, hit.task);
    } catch (e) {
      // Added before, and since then deleted or changed beyond recognition
      if (!(e instanceof Refusal)) throw e;
    }
    const answer: TaskAdded = { task, replayed };
    return { status: replayed ? 200 : 201, body: answer };
  }

  // @tg: implements:: [[openspec:external-apps#Closing tasks from an app]]
  private async setClosed(id: string, closed: boolean): Promise<TaskChanged> {
    const { store } = this.host;
    const { tasks } = this.parts;
    // A task checked in the view a moment ago is still shown as open there
    const isClosed = (t: TaskNode) => !isOpenStatus(t.status) || store.isCompletionHeld(t.id);
    const find = () => tasks.find(id, (t) => isClosed(t) !== closed);
    let hit: TaskHit = find();
    let undo: string | null = null;
    if (isClosed(hit.task) === closed) store.releaseHold(hit.task.id);
    else {
      const taskId = hit.task.id;
      await store.setStatus(taskId, closed ? completedBox() : openBox());
      const step = store.lastUndoStep;
      await store.whenSaved();
      const saved = store.find(taskId);
      if (!saved || isClosed(saved.task) !== closed) throw new Refusal("internal", "The change could not be saved");
      hit = saved;
      if (step) this.undoable = { id: (undo = this.parts.newId()), step };
    }
    return { task: tasks.toApp(hit.list, hit.task), undo };
  }

  /** Take back the latest change of an app, if it is still the latest of all */
  // @tg: implements:: [[openspec:external-apps#Closing tasks from an app]]
  private async undo(id: string): Promise<{ undone: true }> {
    const { store } = this.host;
    const mine = this.undoable;
    if (mine?.id !== id || store.lastUndoStep !== mine.step) throw new Refusal("undo-expired", "Something else was changed since");
    if ((await store.undo()) === null) throw new Refusal("internal", "The change could not be undone");
    this.undoable = null;
    return { undone: true };
  }

  // @tg: implements:: [[openspec:external-apps#Showing something from an app]]
  private async open(body: unknown): Promise<Focused> {
    const target = readOpen(body);
    const { store } = this.host;
    if (target.task !== undefined) {
      const { list, task } = this.parts.tasks.find(target.task);
      await this.host.showInView({ list: list.name, taskId: task.id });
    } else if (target.list !== undefined) {
      if (!store.list(target.list)) throw new Refusal("unknown-list", `No list "${target.list}"`);
      await this.host.showInView({ list: target.list });
    } else {
      const section = SECTION_NAMES.find((s) => s === target.section);
      if (target.section !== undefined && !section) throw new Refusal("not-found", `No section "${target.section}"`);
      await this.host.showInView({ section });
    }
    return this.focus();
  }

  private async focus(wanted = true): Promise<Focused> {
    const { openUrl } = vaultOf(this.host.app);
    return { focused: wanted ? await bringToFront() : false, openUrl };
  }

  /** Requests that change something run one after another, with the lists loaded */
  private inTurn<T>(app: ConnectedApp, act: () => Promise<T>): Promise<T> {
    const run = this.turn.then(async () => {
      await this.host.ensureTasksLoaded();
      // It may have been disconnected while it waited
      if (!this.parts.apps.byId(app.id)) throw new Refusal("unauthorized", "Unknown token");
      return act();
    });
    this.turn = run.catch(() => {});
    return run;
  }

  // @tg: implements:: [[openspec:external-apps#Repeated requests of an app]]
  private once(app: ConnectedApp, { key, path }: AppRequest, body: unknown, act: () => string | Promise<string>) {
    if (!key || key.length > LIMITS.key) throw new Refusal("invalid", "Idempotency-Key is missing or too long");
    return this.inTurn(app, () => this.parts.keys.once(app.id, path.join("/"), key, body, act));
  }
}

const ok = (body: unknown): AppReply => ({ status: 200, body });

function allow(req: AppRequest, ...methods: string[]) {
  if (!methods.includes(req.method)) throw new Refusal("method-not-allowed", `Use ${methods.join(" or ")}`);
}
