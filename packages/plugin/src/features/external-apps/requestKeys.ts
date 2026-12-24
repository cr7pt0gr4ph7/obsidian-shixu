// The keys of requests that added something, so that an app which did not get the answer can send its request again
import type { DeviceStorage } from "#obsidian-plugin/utilities/deviceStorage";
import type { NodeCrypto } from "./connectedApps";
import { Refusal } from "./refusal";

const KEEP_MS = 30 * 24 * 60 * 60 * 1000;
export const KEYS_PER_APP = 1000;

interface UsedKey {
  /** What was asked and the app's key */
  key: string;
  /** Hash of the content */
  hash: string;
  at: number;
  /** Names what was added */
  result: string;
}

/** JSON text that does not depend on the order of the fields, which browsers change when they store an object */
function canonical(x: unknown): string {
  return JSON.stringify(x, (_key, v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
}

// @tg: implements:: [[openspec:external-apps#Repeated requests of an app]]
// @tg: implements:: [[decisions#New tasks sent with a key]]
export class RequestKeys {
  /** By app, the oldest first */
  private used: Record<string, UsedKey[]>;

  constructor(
    private storage: DeviceStorage,
    private crypto: Pick<NodeCrypto, "createHash">
  ) {
    const v = storage.load();
    this.used = v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, UsedKey[]>) : {};
  }

  /**
   * Do something once per key: `act` adds something and returns what names it. A repeated request gets what the first
   * returned; one with other content is refused. If `act` fails, the key stays free. Calls must not overlap
   */
  async once(appId: string, what: string, key: string, body: unknown, act: () => string | Promise<string>): Promise<{ result: string; replayed: boolean }> {
    const name = `${what} ${key}`;
    const hash = this.crypto.createHash("sha256").update(canonical(body)).digest("hex");
    const before = this.used[appId]?.find((u) => u.key === name && u.at > Date.now() - KEEP_MS);
    if (before && before.hash !== hash) throw new Refusal("idempotency-conflict", "The key was used for another request");
    if (before) return { result: before.result, replayed: true };
    const result = await act();
    const now = Date.now();
    const kept = (this.used[appId] ?? []).filter((u) => u.key !== name && u.at > now - KEEP_MS);
    this.used[appId] = [...kept, { key: name, hash, at: now, result }].slice(-KEYS_PER_APP);
    this.storage.save(this.used);
    return { result, replayed: false };
  }

  forget(appId: string) {
    delete this.used[appId];
    this.storage.save(this.used);
  }
}
