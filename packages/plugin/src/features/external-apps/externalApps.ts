// Letting programs on this computer use the tasks: ties the local server to the plugin's life, the switch in the settings
// and the connected apps. Desktop only: Obsidian on phones has no Node.
import { Notice, Platform } from "obsidian";
import { PORTS } from "@quiet-tasks/app-client";
import { ChangeFeed } from "@quiet-tasks/app-server/changeFeed";
import { ConnectedApps } from "@quiet-tasks/app-server/connectedApps";
import type { DeviceStorage } from "@quiet-tasks/app-server/deviceStorage";
import { Pairings } from "@quiet-tasks/app-server/pairing";
import { RequestKeys } from "@quiet-tasks/app-server/requestKeys";
import { LocalServer, type ServerState } from "@quiet-tasks/app-server/server";
import { tr } from "@quiet-tasks/i18n";
import { today } from "@quiet-tasks/utilities/dates";
import { deviceStorage } from "#obsidian-plugin/utilities/deviceStorage";
import { ConnectAppModal } from "#obsidian-plugin/view/modals/connectApp";
import { AppApi, vaultOf, type AppApiHost } from "./appApi";
import { CaptureQueue } from "./captures";
import { AppTasks } from "./tasks";
import { todayProgress } from "./views";
import { bringToFront } from "./windowFocus";

/** Where the switch and the connected apps, the waiting captures and the used keys are kept on the device */
export const STORAGE_KEY = "quiet-tasks-external-apps";
export const CAPTURES_KEY = `${STORAGE_KEY}-captures`;
export const REQUESTS_KEY = `${STORAGE_KEY}-requests`;

/** Node's modules, or null where there are none. Not imported: an import would run, and fail, on phones too */
// @tg: implements:: [[decisions#Node modules loaded only on desktop]]
function nodeModules() {
  const load = (window as unknown as { require?: (id: string) => unknown }).require;
  // Not `isDesktopApp`: it stays true while Obsidian emulates a phone
  if (Platform.isMobile || !load) return null;
  return {
    http: load("http") as typeof import("http"),
    crypto: load("crypto") as typeof import("crypto"),
  };
}

// @tg: implements:: [[openspec:external-apps#Local server for apps]]
export class ExternalApps {
  readonly apps: ConnectedApps;
  private keys: RequestKeys;
  private pairings: Pairings;
  private captures: CaptureQueue;
  private feed: ChangeFeed;
  private server: LocalServer;
  private offStore: () => void;
  private disposed = false;

  /** Null on phones. `onChange` is called when the server's state or the connected apps changed */
  static create(host: AppApiHost, onChange: () => void): ExternalApps | null {
    const node = nodeModules();
    return node && new ExternalApps(host, node, onChange);
  }

  private constructor(
    private host: AppApiHost,
    node: NonNullable<ReturnType<typeof nodeModules>>,
    onChange: () => void
  ) {
    const { app, store } = host;
    const changed = () => {
      if (!this.disposed) onChange();
    };
    const newId = () => node.crypto.randomBytes(16).toString("hex");
    const run = node.crypto.randomBytes(4).toString("hex");
    const access = deviceStorage(app, STORAGE_KEY);
    const observed: DeviceStorage = {
      load: access.load,
      save: (value) => {
        const saved = access.save(value);
        changed();
        return saved;
      },
    };
    this.apps = new ConnectedApps(observed, node.crypto, () => today());
    this.keys = new RequestKeys(deviceStorage(app, REQUESTS_KEY), node.crypto);
    this.captures = new CaptureQueue(app, store, deviceStorage(app, CAPTURES_KEY), newId);
    this.pairings = new Pairings({
      newId,
      ask: (request, answer) => {
        const modal = new ConnectAppModal(app, { name: request.app.name, code: request.code, vault: vaultOf(app).name, answer });
        modal.open();
        void bringToFront();
        return () => modal.dismiss();
      },
      connect: ({ app: { name, kind } }, origin) => {
        const { app: added, token } = this.apps.add(name, kind, origin);
        const { openUrl, ...vault } = vaultOf(app);
        return { state: "approved", app: { id: added.id, name: added.name }, token, vault, openUrl };
      },
    });
    this.feed = new ChangeFeed(
      {
        state: () => this.visibleState(),
        today: () => today(),
        heard: () => this.server.streamCount > 0,
        send: (event) => this.server.broadcast(event),
      },
      run
    );
    const api = new AppApi(host, {
      apps: this.apps,
      pairings: this.pairings,
      keys: this.keys,
      captures: this.captures,
      tasks: new AppTasks(store, run),
      feed: this.feed,
      newId,
      revoke: (id) => this.revoke(id),
    });
    this.server = new LocalServer({
      http: node.http,
      ports: PORTS,
      answer: (request) => api.answer(request),
      onState: (state) => {
        // @tg: implements:: [[openspec:external-apps#Server ports]]
        if (state.kind === "failed" && state.reason === "ports-taken") new Notice(tr("externalApps.portsTaken"));
        changed();
      },
    });
    const refs = [store.on("update", () => this.feed.check()), store.on("day-change", () => this.feed.newDay())];
    this.offStore = () => refs.forEach((ref) => store.offref(ref));
  }

  get state(): ServerState {
    return this.server.state;
  }

  /** Once Obsidian has loaded the workspace: start the server if the user turned it on, and show the captures left from before */
  async start() {
    if (this.apps.enabled) await this.server.start();
    if (!this.captures.length) return;
    await this.host.ensureTasksLoaded();
    this.captures.showNext();
  }

  async setEnabled(on: boolean) {
    this.apps.enabled = on;
    if (on) return this.server.start();
    this.pairings.cancel();
    this.server.stop();
  }

  revoke(id: string) {
    this.apps.revoke(id);
    this.keys.forget(id);
    this.server.disconnect(id);
  }

  /** The settings were saved: some of them decide what views show */
  settingsChanged() {
    this.feed.check();
  }

  dispose() {
    this.disposed = true;
    this.offStore();
    this.feed.dispose();
    this.pairings.cancel();
    this.captures.dispose();
    this.server.stop();
  }

  /** Everything that decides what a view shows, as one text */
  private visibleState(): string {
    const { store } = this.host;
    const { activeContext, contexts, sortMode, listSort, dayOffTag, taskStatuses } = store.getSettings();
    return JSON.stringify([store.revision, store.heldCompletions, today(), activeContext, contexts, sortMode, listSort, dayOffTag, taskStatuses, todayProgress(store)]);
  }
}
