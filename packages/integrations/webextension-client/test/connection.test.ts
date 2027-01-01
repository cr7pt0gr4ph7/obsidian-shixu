// The saved connection, against the mock of the plugin's server
import { pair, type Connection } from "@quiet-tasks/app-client";
import { MockServer } from "@quiet-tasks/app-client/mock";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SavedConnection } from "#webextension-client/connection";
import { localStorageOf, memoryStorage, type Storage } from "#webextension-client/storage";

let mock: MockServer;
let storage: Storage;
let saved: SavedConnection;

beforeEach(async () => {
  mock = await new MockServer({ port: 0 }).start();
  storage = memoryStorage();
  saved = new SavedConnection(storage, { ports: [mock.port] });
});
afterEach(() => mock.stop());

async function connect(): Promise<Connection> {
  const attempt = pair({ name: "Test", kind: "other", ports: [mock.port], pollMs: 5 });
  await vi.waitFor(() => expect(mock.question?.code).toBe(attempt.code));
  mock.approvePairing();
  const r = await attempt.result;
  if (r.state !== "approved") throw new Error(r.state);
  return r.connection;
}

/** Let a client learn that the vault has another name than the connection says, after `meanwhile` */
async function rename(meanwhile: (c: Connection) => Promise<void>) {
  const c = { ...(await connect()), vault: { id: "old", name: "Old name" } };
  await saved.save(c);
  const client = saved.client(c);
  await meanwhile(c);
  await client.info();
  expect(client.connection.vault.name).toBe("Mock vault");
  // The storage is written after the answer
  await new Promise((done) => setTimeout(done, 20));
}

it("saves a new name of the vault", async () => {
  await rename(async () => {});
  expect((await saved.read())?.vault.name).toBe("Mock vault");
});

it("does not bring back a connection that was forgotten in the meantime", async () => {
  await rename((c) => saved.forget(c));
  expect(await saved.read()).toBeNull();
});

it("does not overwrite or forget a connection made in the meantime", async () => {
  const later = await connect();
  await rename(async () => saved.save(later));
  expect(await saved.read()).toEqual(later);
  await saved.forget({ ...later, token: "old" });
  expect(await saved.read()).toEqual(later);
});

it("tells every page when the connection is saved or forgotten", async () => {
  const callback = vi.fn();
  const stop = saved.watch(callback);
  const c = await connect();
  await saved.save(c);
  await storage.set("other", 1);
  await saved.forget(c);
  expect(callback).toHaveBeenCalledTimes(2);
  stop();
  await saved.save(c);
  expect(callback).toHaveBeenCalledTimes(2);
});

it("reads and follows the local storage of a browser", async () => {
  const data: Record<string, unknown> = {};
  const listeners = new Set<(changes: Record<string, unknown>) => void>();
  const area = {
    get: async (key: string) => (key in data ? { [key]: data[key] } : {}),
    set: async (items: Record<string, unknown>) => {
      Object.assign(data, items);
      listeners.forEach((l) => l(items));
    },
    remove: async (key: string) => {
      delete data[key];
      listeners.forEach((l) => l({ [key]: {} }));
    },
    onChanged: { addListener: (l: (changes: Record<string, unknown>) => void) => void listeners.add(l), removeListener: (l: (changes: Record<string, unknown>) => void) => void listeners.delete(l) },
  };
  const local = localStorageOf(area);
  const callback = vi.fn();
  const stop = local.watch("a", callback);
  await local.set("a", 1);
  await local.set("b", 2);
  expect([await local.get("a"), await local.get("c")]).toEqual([1, undefined]);
  await local.remove("a");
  expect([data, callback.mock.calls.length]).toEqual([{ b: 2 }, 2]);
  stop();
  expect(listeners.size).toBe(0);
});
