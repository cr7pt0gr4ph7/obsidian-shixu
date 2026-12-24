// The apps the user let connect, each with a token of its own that can be revoked. Kept on this device only and with the
// hash of the token, so neither synced settings nor the storage itself give access.
import type { AppKind } from "@quiet-tasks/app-client";
import type { DeviceStorage } from "#obsidian-plugin/utilities/deviceStorage";

export interface ConnectedApp {
  id: string;
  /** The name it gave when it connected */
  name: string;
  kind: AppKind;
  /** The extension that connected; requests of another extension are refused */
  origin: string | null;
  /** SHA-256 of its token, in hex */
  tokenHash: string;
  /** Days (`YYYY-MM-DD`) */
  connectedOn: string;
  lastUsedOn: string | null;
}

export type NodeCrypto = Pick<typeof import("crypto"), "randomBytes" | "createHash">;

interface Saved {
  enabled: boolean;
  /** Random id of this vault's server on this device */
  server: string;
  apps: ConnectedApp[];
}

const isApp = (v: unknown): v is ConnectedApp => {
  const a = v as ConnectedApp | null;
  return !!a && typeof a === "object" && [a.id, a.name, a.tokenHash, a.connectedOn].every((x) => typeof x === "string") && /^[0-9a-f]{64}$/.test(a.tokenHash);
};

/** Whether the server is on for this device, and the apps that may use it */
// @tg: implements:: [[openspec:external-apps#Connected apps]]
// @tg: implements:: [[decisions#Access of other applications kept on the device]]
export class ConnectedApps {
  private state: Saved;

  constructor(
    private storage: DeviceStorage,
    private crypto: NodeCrypto,
    private today: () => string
  ) {
    const v = storage.load() as Partial<Saved> | null;
    this.state = {
      enabled: v?.enabled === true,
      server: typeof v?.server === "string" ? v.server : crypto.randomBytes(16).toString("hex"),
      apps: Array.isArray(v?.apps) ? v.apps.filter(isApp) : [],
    };
  }

  get enabled() {
    return this.state.enabled;
  }
  set enabled(on: boolean) {
    this.state.enabled = on;
    this.save();
  }

  get server() {
    return this.state.server;
  }

  get list(): readonly ConnectedApp[] {
    return this.state.apps;
  }

  byId(id: string | null): ConnectedApp | null {
    return this.state.apps.find((a) => a.id === id) ?? null;
  }

  /** Let an app connect; its token is returned only here */
  add(name: string, kind: AppKind = "other", origin: string | null = null): { app: ConnectedApp; token: string } {
    const token = this.crypto.randomBytes(32).toString("base64url");
    const app: ConnectedApp = { id: this.crypto.randomBytes(16).toString("hex"), name, kind, origin, tokenHash: this.hash(token), connectedOn: this.today(), lastUsedOn: null };
    this.state.apps.push(app);
    this.save();
    return { app, token };
  }

  revoke(id: string) {
    this.state.apps = this.state.apps.filter((a) => a.id !== id);
    this.save();
  }

  /** The app a token belongs to, or null */
  find(token: string): ConnectedApp | null {
    const hash = this.hash(token);
    return this.state.apps.find((a) => a.tokenHash === hash) ?? null;
  }

  /** Note that an app was used today */
  used(app: ConnectedApp) {
    if (app.lastUsedOn === this.today()) return;
    app.lastUsedOn = this.today();
    this.save();
  }

  private hash(token: string) {
    return this.crypto.createHash("sha256").update(token).digest("hex");
  }

  private save() {
    this.storage.save(this.state);
  }
}
