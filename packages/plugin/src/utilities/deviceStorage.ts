// Obsidian's per-vault local storage: values that stay on this device and are not in data.json, which may be synced
import type { App } from "obsidian";

export interface DeviceStorage {
  /** The saved value, or null when there is none or it cannot be read */
  load(): unknown;
  /** Save a plain value; null removes it. False if it could not be kept (no storage, or it is full) */
  save(value: unknown): boolean;
}

/** The value saved under `key` on this device; an Obsidian without its own functions for it uses the window's local storage */
export function deviceStorage(app: App, key: string): DeviceStorage {
  const own = app as unknown as { loadLocalStorage?(k: string): unknown; saveLocalStorage?(k: string, v: unknown): void };
  return {
    load: () => {
      try {
        if (own.loadLocalStorage) return own.loadLocalStorage(key);
        const raw = window.localStorage?.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },
    save: (value) => {
      try {
        if (own.saveLocalStorage) own.saveLocalStorage(key, value);
        else if (value !== null) window.localStorage?.setItem(key, JSON.stringify(value));
        else window.localStorage?.removeItem(key);
        return true;
      } catch {
        // The value lasts until Obsidian closes
        return false;
      }
    },
  };
}
