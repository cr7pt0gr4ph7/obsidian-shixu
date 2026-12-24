// The published extensions, sorted and cached per extension point
import type { Dispose, Extension, ExtensionKey, ExtensionMap, ExtensionReader } from "./types";

/** One extension at one point */
export interface Registration {
  readonly key: ExtensionKey;
  readonly extension: Extension;
}

const NONE: readonly never[] = Object.freeze<never[]>([]);

const byOrder = (a: Extension, b: Extension) => (a.order ?? 0) - (b.order ?? 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// @tg: implements:: [[openspec:extension-system#Stable order]]
export class ExtensionRegistry implements ExtensionReader {
  private readonly points = new Map<ExtensionKey, readonly Extension[]>();
  private readonly listeners = new Set<(changed: ReadonlySet<ExtensionKey>) => void>();

  all<K extends ExtensionKey>(key: K): readonly ExtensionMap[K][] {
    return (this.points.get(key) as readonly ExtensionMap[K][] | undefined) ?? NONE;
  }

  get<K extends ExtensionKey>(key: K, id: string): ExtensionMap[K] | undefined {
    return this.all(key).find((e) => e.id === id);
  }

  onChange(callback: (changed: ReadonlySet<ExtensionKey>) => void): Dispose {
    this.listeners.add(callback);
    return () => void this.listeners.delete(callback);
  }

  /** Remove and add extensions in one step; listeners are told once. An id that is taken throws, and nothing changes */
  change(add: readonly Registration[], remove: readonly Registration[] = []) {
    const gone = new Set(remove.map((r) => r.extension));
    const changed = new Set([...remove, ...add].map((r) => r.key));
    const next = new Map<ExtensionKey, readonly Extension[]>();
    for (const key of changed) {
      const kept = (this.points.get(key) ?? NONE).filter((e) => !gone.has(e));
      const list = [...kept, ...add.filter((r) => r.key === key).map((r) => r.extension)].sort(byOrder);
      const ids = new Set<string>();
      for (const e of list) {
        if (ids.has(e.id)) throw new Error(`The id "${e.id}" is used twice at the extension point "${key}"`);
        ids.add(e.id);
      }
      next.set(key, list);
    }
    if (!next.size) return;
    for (const [key, list] of next) this.points.set(key, list);
    for (const listener of [...this.listeners]) listener(changed);
  }
}
