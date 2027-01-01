/** The part of an extension's local storage that the apps use, so that tests can do without a browser */
export interface Storage {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  remove(key: string): Promise<void>;
  /** Calls back after `key` was changed here or in another part of the extension */
  watch(key: string, callback: () => void): () => void;
}

type Listener = (changes: Record<string, unknown>) => void;

/** What `chrome.storage.local` and `browser.storage.local` have in common */
export interface LocalArea {
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(key: string): Promise<void>;
  onChanged: { addListener(l: Listener): void; removeListener(l: Listener): void };
}

export function localStorageOf(area: LocalArea): Storage {
  return {
    get: async <T>(key: string) => (await area.get(key))[key] as T | undefined,
    set: (key, value) => area.set({ [key]: value }),
    remove: (key) => area.remove(key),
    watch: (key, callback) => {
      const listener: Listener = (changes) => {
        if (key in changes) callback();
      };
      area.onChanged.addListener(listener);
      return () => area.onChanged.removeListener(listener);
    },
  };
}

/** For tests */
export function memoryStorage(): Storage {
  const values = new Map<string, string>();
  const watchers = new Set<{ key: string; callback: () => void }>();
  const changed = (key: string) => {
    for (const w of watchers) if (w.key === key) w.callback();
  };
  return {
    get: async <T>(key: string) => (values.has(key) ? (JSON.parse(values.get(key)!) as T) : undefined),
    set: async (key, value) => {
      values.set(key, JSON.stringify(value));
      changed(key);
    },
    remove: async (key) => {
      if (values.delete(key)) changed(key);
    },
    watch: (key, callback) => {
      const w = { key, callback };
      watchers.add(w);
      return () => watchers.delete(w);
    },
  };
}
