/** The part of `chrome.storage.local` the extension uses, so that tests can do without Chrome */
export interface Storage {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  /** Calls back after `key` was changed here or in another part of the extension */
  watch(key: string, callback: () => void): () => void;
}

export function chromeStorage(): Storage {
  return {
    get: async <T>(key: string) => (await chrome.storage.local.get(key))[key] as T | undefined,
    set: (key, value) => chrome.storage.local.set({ [key]: value }),
    watch: (key, callback) => {
      const listener = (changes: Record<string, unknown>) => {
        if (key in changes) callback();
      };
      chrome.storage.local.onChanged.addListener(listener);
      return () => chrome.storage.local.onChanged.removeListener(listener);
    },
  };
}

export function memoryStorage(): Storage {
  const values = new Map<string, string>();
  const watchers = new Set<{ key: string; callback: () => void }>();
  return {
    get: async <T>(key: string) => (values.has(key) ? (JSON.parse(values.get(key)!) as T) : undefined),
    set: async (key, value) => {
      values.set(key, JSON.stringify(value));
      for (const w of watchers) if (w.key === key) w.callback();
    },
    watch: (key, callback) => {
      const w = { key, callback };
      watchers.add(w);
      return () => watchers.delete(w);
    },
  };
}
