// The app: the vault, the workspace on the page and the plugins
import { keymap, Scope } from "../keymap";
import { element } from "../ui/element";
import { FileManager } from "../vault/fileManager";
import { MetadataCache } from "../vault/metadataCache";
import type { Vault } from "../vault/vault";
import { Commands, HotkeyManager, hotkeyScope } from "./hotkeys";
import type { WorkspaceLeaf } from "./leaf";
import type { Plugin, PluginManifest } from "./plugin";
import { SettingsWindow } from "./settingsWindow";
import type { View } from "./view";
import { Workspace } from "./workspace";

export class App {
  vault: Vault;
  metadataCache: MetadataCache;
  fileManager: FileManager;
  workspace: Workspace;
  keymap = keymap;
  /** The hotkeys: the scope under those of the views */
  scope: Scope;
  commands: Commands;
  hotkeyManager: HotkeyManager;
  setting: SettingsWindow;
  plugins: { plugins: Record<string, Plugin> } = { plugins: {} };
  /** The views that plugins registered, by type */
  viewRegistry = new Map<string, (leaf: WorkspaceLeaf) => View>();
  protocolHandlers = new Map<string, (params: Record<string, string>) => unknown>();
  private bars: { ribbon: HTMLElement; status: HTMLElement } | null = null;

  constructor(vault: Vault) {
    this.vault = vault;
    this.metadataCache = this.createMetadataCache();
    this.fileManager = this.createFileManager();
    this.workspace = this.createWorkspace();
    this.commands = new Commands();
    this.hotkeyManager = new HotkeyManager(this.commands);
    this.scope = hotkeyScope(this.hotkeyManager);
    this.setting = new SettingsWindow(this);
    keymap.setBaseScope(new ActiveViewScope(this), this.scope);
  }

  // Overridden where a part of the app is more than the class here
  protected createMetadataCache() {
    return new MetadataCache(this.vault);
  }
  protected createFileManager() {
    return new FileManager(this);
  }
  protected createWorkspace() {
    return new Workspace(this);
  }

  /** Not in the vault, which may be shared between devices, but in this browser */
  private storageKey(key: string): string {
    return `${this.vault.getName()}-${key}`;
  }
  loadLocalStorage(key: string): any {
    const value = window.localStorage.getItem(this.storageKey(key));
    return value === null ? null : JSON.parse(value);
  }
  saveLocalStorage(key: string, value: unknown) {
    if (value === null || value === undefined) window.localStorage.removeItem(this.storageKey(key));
    else window.localStorage.setItem(this.storageKey(key), JSON.stringify(value));
  }

  // ---------- The page ----------

  private get barEls() {
    return (this.bars ??= { ribbon: element("workspace-ribbon side-dock-ribbon mod-left"), status: element("status-bar") });
  }
  get ribbonEl(): HTMLElement {
    return this.barEls.ribbon;
  }
  get statusBarEl(): HTMLElement {
    return this.barEls.status;
  }

  /** Shows the app in an element of the page */
  mount(parent: HTMLElement) {
    const el = element("app-container", parent);
    const main = element("horizontal-main-container", el);
    main.append(this.ribbonEl, this.workspace.containerEl);
    el.append(this.statusBarEl);
  }

  /** Reads the vault. Plugins are enabled before, after or while it does */
  async load() {
    await this.vault.load();
    await this.metadataCache.load();
    try {
      Object.assign(this.hotkeyManager.customKeys, JSON.parse(await this.vault.adapter.read(`${this.vault.configDir}/hotkeys.json`)));
    } catch {
      // The user changed no hotkeys
    }
    this.workspace.setLayoutReady();
  }

  async enablePlugin(PluginClass: new (app: App, manifest: PluginManifest) => Plugin, manifest: PluginManifest): Promise<Plugin> {
    const plugin = new PluginClass(this, manifest);
    this.plugins.plugins[manifest.id] = plugin;
    await plugin.load();
    return plugin;
  }
  disablePlugin(id: string) {
    this.plugins.plugins[id]?.unload();
    delete this.plugins.plugins[id];
  }

  /** Does what Obsidian does for an `obsidian://` link; whether a plugin takes it */
  openProtocolLink(url: string): boolean {
    const { host, searchParams } = new URL(url);
    const handler = this.protocolHandlers.get(host);
    handler?.({ action: host, ...Object.fromEntries(searchParams) });
    return !!handler;
  }
}

/** Gives the keys to the active view, whose scope leads on to the hotkeys */
class ActiveViewScope extends Scope {
  constructor(private app: App) {
    super(app.scope);
  }
  handleKey(ev: KeyboardEvent): unknown {
    return (this.app.workspace.activeLeaf?.view?.scope ?? this.app.scope).handleKey(ev);
  }
}
