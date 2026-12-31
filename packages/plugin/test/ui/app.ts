// A fake Obsidian `App` for the UI tests: the app of packages/obsidian-browser on a vault in memory. It adds ways to look
// into the vault and to change it, and records what the plugin did
import {
  App,
  FileManager,
  MarkdownView,
  MetadataCache,
  normalizePath,
  TAbstractFile,
  TFile,
  TFolder,
  Vault,
  Workspace,
  WorkspaceLeaf,
} from "obsidian";
import { HotkeyManager, type Command } from "@quiet-tasks/obsidian-browser/workspace/hotkeys";
import type { OpenState, Side } from "@quiet-tasks/obsidian-browser/workspace/leaf";
import { parseMetadata } from "@quiet-tasks/obsidian-browser/vault/metadata";
import { MemoryStorage } from "@quiet-tasks/obsidian-browser/vault/memory";
import { isHidden } from "@quiet-tasks/obsidian-browser/vault/path";
import type { WriteOptions } from "@quiet-tasks/obsidian-browser/vault/storage";

/** The files in memory, with a record of what was written to them */
class RecordingStorage extends MemoryStorage {
  /** Paths written, in order: those the vault lists, and those in hidden folders */
  writes: string[] = [];
  hiddenWrites: string[] = [];
  /** Paths that cannot be written (to test failed writes) */
  unwritable = new Set<string>();

  async write(path: string, data: Uint8Array<ArrayBuffer>, options?: WriteOptions) {
    if (this.unwritable.has(path)) throw new Error(`EACCES: ${path}`);
    const stat = await super.write(path, data, options);
    (isHidden(path) ? this.hiddenWrites : this.writes).push(path);
    return stat;
  }
  /** Changes a file's content, but not the time it was changed */
  replace(path: string, text: string) {
    this.put(path, text, this.entries.get(path)!.mtime);
  }
  removeHidden() {
    for (const path of [...this.entries.keys()]) if (isHidden(path)) this.entries.delete(path);
  }
}

export class FakeVault extends Vault {
  declare storage: RecordingStorage;
  /** Folders created with `createFolder` */
  createdFolders: string[] = [];

  constructor() {
    super(new RecordingStorage(), "Test vault");
  }

  get writes() {
    return this.storage.writes;
  }
  set writes(paths: string[]) {
    this.storage.writes = paths;
  }
  get hiddenWrites() {
    return this.storage.hiddenWrites;
  }
  get unwritable() {
    return this.storage.unwritable;
  }
  /** The files in hidden folders, which the vault does not list: path → content */
  get hidden() {
    const files = new Map(this.storage.paths.filter(isHidden).map((p) => [p, this.storage.text(p)!]));
    files.clear = () => this.storage.removeHidden();
    return files;
  }

  async createFolder(path: string) {
    const folder = await super.createFolder(path);
    this.createdFolders.push(folder.path);
    return folder;
  }

  // ---------- Test helpers ----------

  /** Add a file (and its folders) without triggering events */
  seed(path: string, content: string, mtime = Date.now()): TFile {
    const p = normalizePath(path);
    const stat = this.storage.put(p, content, mtime);
    const file = this.getFileByPath(p) ?? this.addFile(p, stat, true);
    file.stat = stat;
    return file;
  }

  /** Add a file in a hidden folder (e.g. the plugin's folder), with its folders */
  seedHidden(path: string, content: string) {
    this.storage.put(normalizePath(path), content);
  }

  /** Content of a file in a hidden folder, or undefined */
  hiddenText(path: string): string | undefined {
    return this.storage.text(normalizePath(path));
  }

  seedFolder(path: string): TFolder {
    const p = normalizePath(path);
    this.storage.addFolder(p);
    return this.addFolder(p, true);
  }

  /** Current content of a file, or undefined */
  text(path: string): string | undefined {
    return this.storage.text(normalizePath(path));
  }

  has(path: string) {
    return this.files.has(normalizePath(path));
  }

  /** Replace an existing file's content without triggering events (a change the plugin has not seen yet) */
  setSilently(path: string, content: string) {
    if (!this.has(path)) throw new Error(`No file ${path}`);
    this.storage.replace(normalizePath(path), content);
  }

  /** Change a file's content as if edited outside the plugin, triggering "modify" */
  async externalModify(path: string, content: string) {
    const f = this.getAbstractFileByPath(path);
    if (!(f instanceof TFile)) throw new Error(`No file ${path}`);
    await this.modify(f, content);
  }
}

/**
 * Reads a note's metadata from its current text whenever it is asked for: the tests change files behind the vault's back
 * and look at the result at once
 */
export class FakeMetadataCache extends MetadataCache {
  declare protected vault: FakeVault;
  getFileCache(file: TFile) {
    const text = this.vault.text(file.path);
    return text === undefined ? null : parseMetadata(text);
  }
}

export class FakeFileManager extends FileManager {
  /** Paths moved to the trash */
  trashed: string[] = [];
  /** Obsidian's "Automatically update internal links": wikilinks to a renamed note are rewritten in every note */
  updateLinks = false;
  protected get followsLinks() {
    return this.updateLinks;
  }
  async trashFile(file: TAbstractFile) {
    this.trashed.push(file.path);
    await super.trashFile(file);
  }
}

export class FakeLeaf extends WorkspaceLeaf {
  /** Files opened in this leaf with their open state */
  opened: { path: string; state?: unknown }[] = [];
  protected createMarkdownView() {
    return new MarkdownView(this);
  }
  async openFile(file: TFile, state?: OpenState) {
    this.opened.push({ path: file.path, state });
    await super.openFile(file, state);
  }
}

export class FakeWorkspace extends Workspace {
  declare leaves: FakeLeaf[];
  declare activeLeaf: FakeLeaf | null;
  revealed: WorkspaceLeaf[] = [];
  openedLinks: { link: string; source: string }[] = [];
  layoutReady = true;

  /** Whether the right and left sidebars are collapsed */
  get rightCollapsed() {
    return this.isCollapsed("right");
  }
  get leftCollapsed() {
    return this.isCollapsed("left");
  }
  protected createLeaf(side: Side) {
    // The app is on the page once there is something to see
    if (!this.containerEl.isConnected) this.app.mount(document.body);
    return new FakeLeaf(this.app, side);
  }
  declare getLeaf: (newLeaf?: Parameters<Workspace["getLeaf"]>[0]) => FakeLeaf;
  declare getLeavesOfType: (type: string) => FakeLeaf[];
  async revealLeaf(leaf: WorkspaceLeaf) {
    this.revealed.push(leaf);
    await super.revealLeaf(leaf);
  }
  async openLinkText(link: string, source: string) {
    this.openedLinks.push({ link, source });
  }
}

/** A hotkey as Obsidian stores it */
export interface FakeHotkey {
  modifiers: string[];
  key: string;
}

/**
 * Obsidian's hotkey manager (`app.hotkeyManager`, not public API): `customKeys` holds the hotkeys the user bound in the
 * Hotkeys settings by full command id (`quiet-tasks:view-new-task`); `getHotkeys` returns them, or undefined when the user
 * never changed the command's hotkeys
 */
export class FakeHotkeyManager extends HotkeyManager {
  defaultKeys: Record<string, FakeHotkey[]> = {};
  getDefaultHotkeys(id: string): FakeHotkey[] | undefined {
    return this.defaultKeys[id] ?? super.getDefaultHotkeys(id);
  }
  /** What the Hotkeys settings do: bind `hotkeys` (e.g. "Alt+B", "Mod+Shift+F") to the command, or remove its hotkeys with none */
  bind(id: string, ...hotkeys: string[]) {
    this.customKeys[id] = hotkeys.map((h) => {
      const parts = h.split("+");
      return { modifiers: parts.slice(0, -1), key: parts[parts.length - 1] };
    });
  }
}

export class FakeApp extends App {
  declare vault: FakeVault;
  declare fileManager: FakeFileManager;
  declare metadataCache: FakeMetadataCache;
  declare workspace: FakeWorkspace;
  /** Obsidian's hotkey manager (not public API); tests set it to null for an Obsidian that has none */
  declare hotkeyManager: any;
  /** Obsidian's settings window (not public API): records which tab was opened */
  setting: any = {
    opened: false,
    tabId: null as string | null,
    open: () => {
      this.setting.opened = true;
    },
    openTabById: (id: string) => {
      this.setting.tabId = id;
    },
    /** Opens a page of a tab; tests set it for an Obsidian that has settings pages */
    openPagePath: undefined as ((id: string, path: string[]) => void) | undefined,
    addSettingTab: () => {},
    removeSettingTab: () => {},
  };

  // What the plugin registered (see `Plugin` in test/obsidian-stub.ts)
  __commands: Command[] = [];
  __ribbon: { icon: string; title: string; cb: (ev: MouseEvent) => unknown; el: HTMLElement | null }[] = [];
  __settingTabs: { display(): void; containerEl: HTMLElement }[] = [];
  /** Obsidian's status bar, with the items plugins added */
  get __statusBar(): HTMLElement {
    return this.statusBarEl;
  }
  /** `obsidian://<action>` handlers the plugin registered, by action */
  get __protocolHandlers() {
    return this.protocolHandlers;
  }
  /** Obsidian's secret storage on this device (1.11.4 and later; kept across restarts, see the harness) */
  secretStorage = {
    secrets: new Map<string, string>(),
    getSecret(id: string): string | null {
      return this.secrets.get(id) || null;
    },
    setSecret(id: string, value: string) {
      if (value) this.secrets.set(id, value);
      else this.secrets.delete(id);
    },
    listSecrets(): string[] {
      return [...this.secrets.keys()];
    },
  };
  /** Obsidian's per-vault local storage on this device (kept across restarts, see the harness) */
  __localStorage = new Map<string, unknown>();
  loadLocalStorage(key: string): any {
    const v = this.__localStorage.get(key);
    return v === undefined ? null : JSON.parse(JSON.stringify(v));
  }
  saveLocalStorage(key: string, value: unknown) {
    if (value === null || value === undefined) this.__localStorage.delete(key);
    else this.__localStorage.set(key, JSON.parse(JSON.stringify(value)));
  }
  __pluginData: { load(): Promise<unknown>; save(d: unknown): Promise<void> };


  constructor(public data: { value: unknown; saves: number }) {
    super(new FakeVault());
    this.hotkeyManager = new FakeHotkeyManager(this.commands);
    this.__pluginData = {
      load: async () => (data.value === undefined ? null : JSON.parse(JSON.stringify(data.value))),
      save: async (d) => {
        data.value = JSON.parse(JSON.stringify(d));
        data.saves++;
      },
    };
  }

  protected createMetadataCache() {
    return new FakeMetadataCache(this.vault);
  }
  protected createFileManager() {
    return new FakeFileManager(this);
  }
  protected createWorkspace() {
    return new FakeWorkspace(this);
  }
}
