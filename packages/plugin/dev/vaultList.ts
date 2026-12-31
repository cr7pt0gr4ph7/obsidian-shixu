// The vaults opened before, which the browser keeps in IndexedDB together with its handles of their folders
import { APP_KEYS } from "./vaultPage";

export interface KnownVault {
  id: string;
  name: string;
  handle: FileSystemDirectoryHandle;
  /** When it was opened last */
  last: number;
}

const STORE = "vaults";

function request<T>(asked: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    asked.onsuccess = () => resolve(asked.result);
    asked.onerror = () => reject(asked.error);
  });
}
async function inStore<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const opening = indexedDB.open(APP_KEYS, 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore(STORE, { keyPath: "id" });
  const db = await request(opening);
  try {
    return await request(work(db.transaction(STORE, mode).objectStore(STORE)));
  } finally {
    db.close();
  }
}

/** The last one opened first; none if the browser keeps nothing for the site */
export async function knownVaults(): Promise<KnownVault[]> {
  try {
    return ((await inStore("readonly", (s) => s.getAll())) as KnownVault[]).sort((a, b) => b.last - a.last);
  } catch {
    return [];
  }
}

/** The entry of a folder, new if it was never opened. Tabs take turns, so that a folder has one id */
export async function remember(handle: FileSystemDirectoryHandle): Promise<KnownVault> {
  return navigator.locks.request(`${APP_KEYS}/list`, async () => {
    let vault: KnownVault | undefined;
    for (const known of await knownVaults()) if (await known.handle.isSameEntry(handle).catch(() => false)) vault = known;
    const now = { id: vault?.id ?? crypto.randomUUID(), name: handle.name, handle, last: Date.now() };
    try {
      await inStore("readwrite", (s) => s.put(now));
      return now;
    } catch {
      // Not kept: tabs then know the folder by its name, which may keep apart more than it has to
      return { ...now, id: `name-${handle.name}` };
    }
  });
}

/** Also removes what the app kept about the vault on this device, e.g. the focus timer. The files stay */
export async function forget({ id }: KnownVault) {
  await inStore("readwrite", (s) => s.delete(id));
  for (const key of Object.keys(localStorage)) if (key.startsWith(deviceKey(id))) localStorage.removeItem(key);
}

export const deviceKey = (id: string) => `${APP_KEYS}/${id}/`;

const taken = new Set<string>();

/**
 * Keeps the vault for this tab until it closes; whether it could. A folder in or above one that another tab has open is
 * the same files, so it can't be had either
 */
// @tg: implements:: [[decisions#One tab per vault]]
export async function takeVault({ id, handle }: KnownVault): Promise<boolean> {
  if (taken.has(id)) return true;
  const lock = (of: string) => `${APP_KEYS}/vault/${of}`;
  const open = new Set((await navigator.locks.query()).held?.map((l) => l.name));
  for (const other of await knownVaults()) {
    if (other.id === id || !open.has(lock(other.id))) continue;
    const isInside = await Promise.all([other.handle.resolve(handle), handle.resolve(other.handle)]).catch(() => [null]);
    if (isInside.some((path) => path !== null)) return false;
  }
  return new Promise((resolve) => {
    void navigator.locks.request(lock(id), { ifAvailable: true }, (held) => {
      if (held) taken.add(id);
      resolve(held !== null);
      // For as long as the page is there
      return held ? new Promise(() => {}) : undefined;
    });
  });
}
