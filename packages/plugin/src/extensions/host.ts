// Loads and unloads sub-plugins. All extensions of a load are published in one step, so the order in which sub-plugins
// are loaded cannot matter
import { Component, type App } from "obsidian";
import type { TaskStore } from "#obsidian-plugin/store";
import { ExtensionRegistry, type Registration } from "./registry";
import type { ExtensionReader, SubPlugin } from "./types";

interface Loaded {
  readonly plugin: SubPlugin;
  readonly lifetime: Component;
  registrations: Registration[];
  readonly onReady: (() => void)[];
  readonly onSwitchOff: (() => Promise<void> | void)[];
}

const toError = (e: unknown) => (e instanceof Error ? e : new Error(String(e)));

// @tg: implements:: [[openspec:extension-system#Switching a feature off and on]] {confidence: partial}
// @tg: implements:: [[openspec:extension-system#Data of a feature that is off]] {confidence: partial}
// @tg: implements:: [[openspec:extension-system#Feature that fails]] {confidence: partial}
export class SubPluginHost {
  private readonly registry = new ExtensionRegistry();
  private readonly loaded = new Map<string, Loaded>();
  private readonly failures = new Map<string, Error>();
  private listsReady = false;

  constructor(
    private readonly app: App,
    private readonly store: TaskStore,
    /** A sub-plugin could not be started and was left out */
    private readonly onFailed: (plugin: SubPlugin, error: Error) => void
  ) {}

  get extensions(): ExtensionReader {
    return this.registry;
  }

  /** Why a sub-plugin could not be started, by its id */
  get failed(): ReadonlyMap<string, Error> {
    return this.failures;
  }

  /** Set up all of them, then publish their extensions in one step. One that fails is reported and left out */
  load(plugins: readonly SubPlugin[]) {
    const ready: Loaded[] = [];
    for (const plugin of plugins) {
      if (this.loaded.has(plugin.id) || ready.some((l) => l.plugin.id === plugin.id)) throw new Error(`The sub-plugin "${plugin.id}" is already loaded`);
      this.failures.delete(plugin.id);
      const l = this.setUp(plugin);
      if (l) ready.push(l);
    }
    // Two of them with the same id at a point: neither can win without depending on the load order, so both are left out
    const clashing = ready.map((l) => this.clash(l, ready));
    const publish = ready.filter((l, i) => {
      const clash = clashing[i];
      if (clash) this.fail(l, new Error(`The id "${clash.extension.id}" is used twice at the extension point "${clash.key}"`));
      return !clash;
    });
    for (const l of publish) this.loaded.set(l.plugin.id, l);
    this.registry.change(publish.flatMap((l) => l.registrations));
    if (this.listsReady) publish.forEach((l) => this.start(l));
  }

  /** The lists are loaded: run the `onReady` callbacks, now and right after every later `load` */
  ready() {
    if (this.listsReady) return;
    this.listsReady = true;
    for (const l of [...this.loaded.values()]) this.start(l);
  }

  /** Switch a sub-plugin off: run its `onSwitchOff` callbacks, remove its extensions, then unload its `lifetime` */
  async switchOff(id: string) {
    const l = this.loaded.get(id);
    if (!l) return;
    for (const callback of l.onSwitchOff.splice(0)) {
      try {
        await callback();
      } catch (e) {
        console.error(`[Quiet Tasks] "${id}" failed while it was switched off:`, e);
      }
    }
    // Closed, or switched off a second time, in the meantime
    if (this.loaded.get(id) === l) this.remove(l);
  }

  /** Unload everything, because the plugin is unloaded. Nothing is switched off, so running state is kept */
  dispose() {
    for (const l of [...this.loaded.values()].reverse()) this.remove(l);
  }

  private setUp(plugin: SubPlugin): Loaded | null {
    const lifetime = new Component();
    const l: Loaded = { plugin, lifetime, registrations: [], onReady: [], onSwitchOff: [] };
    let settingUp = true;
    lifetime.load();
    try {
      plugin.setup({
        app: this.app,
        store: this.store,
        extensions: this.registry,
        lifetime,
        register: (key, extension) => {
          if (!settingUp) throw new Error(`"${plugin.id}" registered an extension after its setup`);
          const registration: Registration = { key, extension };
          l.registrations.push(registration);
          return () => {
            if (!l.registrations.includes(registration)) return;
            l.registrations = l.registrations.filter((r) => r !== registration);
            if (this.loaded.get(plugin.id) === l) this.registry.change([], [registration]);
          };
        },
        onReady: (callback) => void l.onReady.push(callback),
        onSwitchOff: (callback) => void l.onSwitchOff.push(callback),
      });
    } catch (e) {
      this.fail(l, toError(e));
      return null;
    } finally {
      settingUp = false;
    }
    return l;
  }

  /** The first extension of `l` whose id is taken by a published one or by another one of the same load */
  private clash(l: Loaded, all: readonly Loaded[]): Registration | undefined {
    return l.registrations.find(
      (r) =>
        this.registry.get(r.key, r.extension.id) !== undefined ||
        all.some((o) => o.registrations.some((x) => x !== r && x.key === r.key && x.extension.id === r.extension.id))
    );
  }

  private start(l: Loaded) {
    try {
      for (const callback of l.onReady.splice(0)) callback();
    } catch (e) {
      this.remove(l);
      this.fail(l, toError(e));
    }
  }

  private remove(l: Loaded) {
    this.loaded.delete(l.plugin.id);
    this.registry.change([], l.registrations);
    this.unloadLifetime(l);
  }

  /** Report a sub-plugin that is not (or no longer) loaded, and release what it holds */
  private fail(l: Loaded, error: Error) {
    this.unloadLifetime(l);
    this.failures.set(l.plugin.id, error);
    console.error(`[Quiet Tasks] "${l.plugin.id}" could not be started:`, error);
    this.onFailed(l.plugin, error);
  }

  private unloadLifetime(l: Loaded) {
    try {
      l.lifetime.unload();
    } catch (e) {
      console.error(`[Quiet Tasks] "${l.plugin.id}" failed while it was unloaded:`, e);
    }
  }
}
