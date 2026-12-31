// A fake Obsidian `App` for the UI tests: an in-memory vault, the file manager, and a workspace with leaves
// that host the real QxView. Only what the plugin calls is implemented.
import { Events, MarkdownView, normalizePath, Scope, TAbstractFile, TFile, TFolder, View } from "obsidian";

/** Whether a path lies in a hidden folder (one whose name starts with a dot), which the vault does not index */
function isHidden(path: string): boolean {
  return path.split("/").some((seg) => seg.startsWith("."));
}

/** A path above the first hidden folder (the vault root or a visible folder), which exists for the adapter */
function isHiddenRoot(path: string): boolean {
  return !isHidden(path);
}

function parentPath(path: string): string {
  const i = path.lastIndexOf("/");
  return i < 0 ? "/" : path.slice(0, i);
}

export class FakeVault extends Events {
  private root: TFolder;
  private entries = new Map<string, TAbstractFile>();
  private contents = new Map<string, string>();
  /** Paths written by `modify`/`create`, in order */
  writes: string[] = [];
  /** Folders created with `createFolder` */
  createdFolders: string[] = [];

  constructor() {
    super();
    this.root = new TFolder();
    this.root.path = "/";
    this.root.name = "";
    this.entries.set("/", this.root);
  }

  /** Obsidian's configuration folder; files in it (and in other hidden folders) are only reached through the adapter */
  configDir = ".obsidian";
  /** Obsidian's own settings (not public API), e.g. `useTab` */
  config: Record<string, unknown> = { useTab: true };
  /** Not public API; undefined: an Obsidian version without it */
  getConfig?: (key: string) => unknown = (key) => this.config[key];
  /** Files and folders in hidden folders, which the vault does not index: path → content (null for a folder) */
  hidden = new Map<string, string | null>();
  /** When each file in a hidden folder was written last */
  hiddenTimes = new Map<string, number>();
  /** Paths in hidden folders written by the adapter, in order */
  hiddenWrites: string[] = [];
  /** Paths the adapter cannot write (to test failed writes) */
  unwritable = new Set<string>();

  adapter = {
    exists: async (p: string) => {
      const path = normalizePath(p) || "/";
      return this.entries.has(path) || this.hidden.has(path);
    },
    read: async (p: string) => {
      const path = normalizePath(p);
      if (isHidden(path)) {
        const c = this.hidden.get(path);
        if (c === undefined || c === null) throw new Error(`ENOENT: ${path}`);
        return c;
      }
      const c = this.contents.get(path);
      if (c === undefined) throw new Error(`ENOENT: ${path}`);
      return c;
    },
    write: async (p: string, data: string) => {
      const path = normalizePath(p);
      if (this.unwritable.has(path)) throw new Error(`EACCES: ${path}`);
      if (isHidden(path)) {
        if (this.hidden.get(parentPath(path)) !== null && !isHiddenRoot(parentPath(path))) throw new Error(`ENOENT: ${parentPath(path)}`);
        this.hidden.set(path, data);
        this.hiddenTimes.set(path, Date.now());
        this.hiddenWrites.push(path);
        return;
      }
      // Like Obsidian's file watcher: the vault picks up the change and triggers its events
      const f = this.entries.get(path);
      if (f instanceof TFile) await this.modify(f, data);
      else await this.create(path, data);
    },
    mkdir: async (p: string) => {
      const path = normalizePath(p);
      if (isHidden(path)) {
        let cur = "";
        for (const seg of path.split("/")) {
          cur = cur ? `${cur}/${seg}` : seg;
          if (!this.hidden.has(cur)) this.hidden.set(cur, null);
        }
        return;
      }
      this.ensureFolder(path);
    },
    // Only for hidden folders, where the plugin keeps the backups of its settings
    stat: async (p: string) => {
      const path = normalizePath(p);
      const c = this.hidden.get(path);
      return typeof c === "string" ? { type: "file" as const, ctime: 0, mtime: this.hiddenTimes.get(path) ?? 0, size: c.length } : null;
    },
    rename: async (from: string, to: string) => {
      const [a, b] = [normalizePath(from), normalizePath(to)];
      const c = this.hidden.get(a);
      if (typeof c !== "string") throw new Error(`ENOENT: ${a}`);
      if (this.hidden.has(b)) throw new Error("Destination file already exists!");
      this.hidden.set(b, c);
      this.hiddenTimes.set(b, this.hiddenTimes.get(a) ?? 0);
      this.hidden.delete(a);
      this.hiddenTimes.delete(a);
    },
    // The calendar cache deletes its files in the plugin's folder
    remove: async (p: string) => {
      const path = normalizePath(p);
      if (isHidden(path)) this.hidden.delete(path);
      else {
        const f = this.entries.get(path);
        if (f) await this.delete(f);
      }
    },
  };

  getRoot() {
    return this.root;
  }
  getName() {
    return "Test vault";
  }

  getAbstractFileByPath(path: string): TAbstractFile | null {
    const p = normalizePath(path) || "/";
    return this.entries.get(p) ?? null;
  }

  getMarkdownFiles(): TFile[] {
    return [...this.entries.values()].filter((f): f is TFile => f instanceof TFile && f.extension === "md");
  }

  getFiles(): TFile[] {
    return [...this.entries.values()].filter((f): f is TFile => f instanceof TFile);
  }

  getAllFolders(includeRoot = false): TFolder[] {
    return [...this.entries.values()].filter((f): f is TFolder => f instanceof TFolder && (includeRoot || f !== this.root));
  }

  async read(file: TFile): Promise<string> {
    const c = this.contents.get(file.path);
    if (c === undefined) throw new Error(`File not found: ${file.path}`);
    return c;
  }
  async cachedRead(file: TFile) {
    return this.read(file);
  }

  async modify(file: TFile, content: string) {
    if (!this.contents.has(file.path)) throw new Error(`File not found: ${file.path}`);
    this.contents.set(file.path, content);
    file.stat.mtime = Date.now();
    file.stat.size = content.length;
    this.writes.push(file.path);
    this.trigger("modify", file);
  }

  /** Obsidian's atomic read-modify-write: `fn` gets the file's text and returns the new one */
  async process(file: TFile, fn: (data: string) => string): Promise<string> {
    const data = await this.read(file);
    const next = fn(data);
    await this.modify(file, next);
    return next;
  }

  async create(path: string, content: string): Promise<TFile> {
    const p = normalizePath(path);
    if (this.entries.has(p)) throw new Error("File already exists.");
    const parent = this.entries.get(parentPath(p));
    if (!(parent instanceof TFolder)) throw new Error(`Parent folder does not exist: ${parentPath(p)}`);
    const f = this.addFileEntry(p, content);
    this.writes.push(p);
    this.trigger("create", f);
    return f;
  }

  async createFolder(path: string): Promise<TFolder> {
    const p = normalizePath(path);
    if (this.entries.has(p)) throw new Error("Folder already exists.");
    const f = this.ensureFolder(p);
    this.createdFolders.push(p);
    this.trigger("create", f);
    return f;
  }

  async rename(file: TAbstractFile, newPath: string) {
    const p = normalizePath(newPath);
    if (this.entries.has(p)) throw new Error("Destination file already exists!");
    const parent = this.entries.get(parentPath(p));
    if (!(parent instanceof TFolder)) throw new Error(`Parent folder does not exist: ${parentPath(p)}`);
    const oldPath = file.path;
    const moveEntry = (entry: TAbstractFile, from: string, to: string) => {
      this.entries.delete(from);
      entry.path = to;
      this.entries.set(to, entry);
      if (entry instanceof TFile) {
        const c = this.contents.get(from);
        this.contents.delete(from);
        if (c !== undefined) this.contents.set(to, c);
      } else if (entry instanceof TFolder) {
        for (const ch of entry.children) moveEntry(ch, ch.path, `${to}/${ch.name}`);
      }
    };
    this.detachFromParent(file);
    const name = p.slice(p.lastIndexOf("/") + 1);
    file.name = name;
    if (file instanceof TFile) {
      file.basename = name.replace(/\.[^.]+$/, "");
      file.extension = name.includes(".") ? name.slice(name.lastIndexOf(".") + 1) : "";
    }
    moveEntry(file, oldPath, p);
    file.parent = parent;
    parent.children.push(file);
    this.trigger("rename", file, oldPath);
  }

  async delete(file: TAbstractFile) {
    this.removeEntry(file);
    this.trigger("delete", file);
  }

  // ---------- Test helpers ----------

  /** Add a file (and its folders) without triggering events */
  seed(path: string, content: string, mtime = Date.now()) {
    const f = this.addFileEntry(normalizePath(path), content);
    f.stat.mtime = mtime;
    return f;
  }

  /** Add a file in a hidden folder (e.g. the plugin's folder), with its folders */
  seedHidden(path: string, content: string) {
    const p = normalizePath(path);
    const parent = parentPath(p);
    if (isHidden(parent)) void this.adapter.mkdir(parent);
    this.hidden.set(p, content);
    this.hiddenTimes.set(p, Date.now());
  }

  /** Content of a file in a hidden folder, or undefined */
  hiddenText(path: string): string | undefined {
    return this.hidden.get(normalizePath(path)) ?? undefined;
  }

  seedFolder(path: string) {
    return this.ensureFolder(normalizePath(path));
  }

  /** Current content of a file, or undefined */
  text(path: string): string | undefined {
    return this.contents.get(normalizePath(path));
  }

  has(path: string) {
    return this.entries.has(normalizePath(path) || "/");
  }

  /** Replace an existing file's content without triggering events (a change the plugin has not seen yet) */
  setSilently(path: string, content: string) {
    const p = normalizePath(path);
    if (!this.contents.has(p)) throw new Error(`No file ${path}`);
    this.contents.set(p, content);
  }

  /** Change a file's content as if edited outside the plugin, triggering "modify" */
  async externalModify(path: string, content: string) {
    const f = this.getAbstractFileByPath(path);
    if (!(f instanceof TFile)) throw new Error(`No file ${path}`);
    await this.modify(f, content);
  }

  private ensureFolder(p: string): TFolder {
    if (!p || p === "/") return this.root;
    const existing = this.entries.get(p);
    if (existing instanceof TFolder) return existing;
    const parent = this.ensureFolder(parentPath(p));
    const f = new TFolder();
    f.path = p;
    f.name = p.slice(p.lastIndexOf("/") + 1);
    f.parent = parent;
    f.vault = this;
    parent.children.push(f);
    this.entries.set(p, f);
    return f;
  }

  private addFileEntry(p: string, content: string): TFile {
    const parent = this.ensureFolder(parentPath(p));
    const f = new TFile();
    f.path = p;
    f.name = p.slice(p.lastIndexOf("/") + 1);
    f.basename = f.name.replace(/\.[^.]+$/, "");
    f.extension = f.name.includes(".") ? f.name.slice(f.name.lastIndexOf(".") + 1) : "";
    f.parent = parent;
    f.vault = this;
    f.stat = { ctime: Date.now(), mtime: Date.now(), size: content.length };
    parent.children.push(f);
    this.entries.set(p, f);
    this.contents.set(p, content);
    return f;
  }

  private detachFromParent(file: TAbstractFile) {
    const parent = file.parent;
    if (parent) parent.children = parent.children.filter((c) => c !== file);
  }

  private removeEntry(file: TAbstractFile) {
    this.detachFromParent(file);
    this.entries.delete(file.path);
    this.contents.delete(file.path);
    if (file instanceof TFolder) for (const ch of [...file.children]) this.removeEntry(ch);
  }
}

type FakeListItem = { task?: string; parent: number; position: { start: { line: number; col: number; offset: number }; end: { line: number; col: number; offset: number } } };
type FakeBlock = { id: string; position: FakeListItem["position"] };

/**
 * Obsidian's metadata cache, as far as the plugin uses it. Link resolution: a link text is a path from the vault root
 * (with or without `.md`), else the name of a note (the one with the shortest path wins). A file's cache, computed from
 * the fake vault's text on demand, holds its list items (with their task character) and its block ids (lowercase keys,
 * as in Obsidian); "changed" is triggered after a file is modified or created.
 */
export class FakeMetadataCache extends Events {
  constructor(private vault: FakeVault) {
    super();
    vault.on("modify", (f: TAbstractFile) => this.trigger("changed", f, "", this.getFileCache(f as TFile)));
    vault.on("create", (f: TAbstractFile) => {
      if (f instanceof TFile) this.trigger("changed", f, "", this.getFileCache(f));
    });
  }

  getFirstLinkpathDest(linkpath: string, _sourcePath: string): TFile | null {
    const p = linkpath.trim();
    if (!p) return null;
    const files = this.vault.getMarkdownFiles();
    const withMd = /\.md$/i.test(p) ? p : `${p}.md`;
    const exact = files.find((f) => f.path.toLowerCase() === withMd.toLowerCase());
    if (exact) return exact;
    const name = withMd.slice(withMd.lastIndexOf("/") + 1).toLowerCase();
    const byName = files.filter((f) => f.name.toLowerCase() === name && (!p.includes("/") || f.path.toLowerCase().endsWith("/" + withMd.toLowerCase())));
    return byName.sort((a, b) => a.path.length - b.path.length)[0] ?? null;
  }
  /** The shortest link text that resolves to the file: its name if no other note has it, else its path */
  fileToLinktext(file: TFile, _sourcePath: string, omitMdExtension = true): string {
    const same = this.vault.getMarkdownFiles().filter((f) => f.name.toLowerCase() === file.name.toLowerCase());
    const text = same.length > 1 ? file.path : file.name;
    return omitMdExtension ? text.replace(/\.md$/i, "") : text;
  }

  getFileCache(file: TFile): { listItems?: FakeListItem[]; blocks?: Record<string, FakeBlock> } | null {
    const content = this.vault.text(file.path);
    if (content === undefined) return null;
    const listItems: FakeListItem[] = [];
    const blocks: Record<string, FakeBlock> = {};
    content.split("\n").forEach((line, i) => {
      const position = { start: { line: i, col: 0, offset: 0 }, end: { line: i, col: line.length, offset: 0 } };
      const m = /^\s*(?:[-*+]|\d+[.)])\s+(?:\[(.)\])?/.exec(line);
      if (m) listItems.push({ task: m[1], parent: -1, position });
      const b = /\s\^([A-Za-z0-9-]+)\s*$/.exec(line);
      if (b) blocks[b[1].toLowerCase()] = { id: b[1], position };
    });
    return { listItems: listItems.length ? listItems : undefined, blocks: Object.keys(blocks).length ? blocks : undefined };
  }
}

export class FakeFileManager {
  /** Paths moved to the trash */
  trashed: string[] = [];
  /** Obsidian's "Automatically update internal links": wikilinks to a renamed note are rewritten in every note */
  updateLinks = false;
  constructor(private vault: FakeVault) {}
  async renameFile(file: TAbstractFile, newPath: string) {
    const oldPath = file.path;
    await this.vault.rename(file, newPath);
    if (!this.updateLinks || !(file instanceof TFile)) return;
    const oldNoExt = oldPath.replace(/\.md$/i, "");
    const oldName = oldNoExt.slice(oldNoExt.lastIndexOf("/") + 1);
    const newNoExt = file.path.replace(/\.md$/i, "");
    const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\[\\[(${esc(oldNoExt)}|${esc(oldName)})(?=[|#^\\]])`, "gi");
    for (const f of this.vault.getMarkdownFiles()) {
      const text = this.vault.text(f.path) ?? "";
      const next = text.replace(re, (_m, target: string) => `[[${target.includes("/") ? newNoExt : file.basename}`);
      if (next !== text) await this.vault.modify(f, next);
    }
  }
  async trashFile(file: TAbstractFile) {
    this.trashed.push(file.path);
    await this.vault.delete(file);
  }
}

/** A workspace leaf holding one view; `openFile` puts a fake Markdown view in it */
export class FakeLeaf {
  view: View | null = null;
  /** Where the leaf is: a tab in the main area, or the left or right sidebar */
  side: "main" | "left" | "right" = "main";
  /** Files opened in this leaf with their open state */
  opened: { path: string; state?: unknown }[] = [];
  constructor(public app: FakeApp) {}

  async setViewState(state: { type: string; active?: boolean }) {
    if (state.type === "empty") {
      await this.detachView();
      return;
    }
    const factory = this.app.__viewFactories.get(state.type);
    if (!factory) throw new Error(`No view registered for ${state.type}`);
    if (this.view) await this.detachView();
    const view = factory(this) as View & { contentEl?: HTMLElement };
    this.view = view;
    document.body.appendChild(view.containerEl);
    await view.onOpen();
    if (state.active) this.app.workspace.setActiveLeaf(this, { focus: true });
  }

  async openFile(file: TFile, state?: { active?: boolean; eState?: unknown }) {
    if (this.view) await this.detachView();
    const md = new MarkdownView(this);
    md.file = file;
    this.view = md;
    this.opened.push({ path: file.path, state });
    if (state?.active) this.app.workspace.setActiveLeaf(this, { focus: true });
  }

  getViewState() {
    return { type: this.view?.getViewType() ?? "empty" };
  }

  /** Close the leaf, running the view's onClose */
  async detach() {
    await this.detachView();
    this.app.workspace.leaves = this.app.workspace.leaves.filter((l) => l !== this);
    if (this.app.workspace.activeLeaf === this) this.app.workspace.activeLeaf = null;
  }

  private async detachView() {
    const view = this.view;
    if (!view) return;
    this.view = null;
    await view.onClose();
    view.unload();
    view.containerEl.remove();
  }
}

export class FakeWorkspace extends Events {
  leaves: FakeLeaf[] = [];
  activeLeaf: FakeLeaf | null = null;
  revealed: FakeLeaf[] = [];
  openedLinks: { link: string; source: string }[] = [];
  constructor(private app: FakeApp) {
    super();
  }
  getLeavesOfType(type: string) {
    return this.leaves.filter((l) => l.view?.getViewType() === type);
  }
  getLeaf(_newLeaf?: boolean | string) {
    if (_newLeaf === "tab" || _newLeaf === true || !this.activeLeaf) {
      const leaf = new FakeLeaf(this.app);
      this.leaves.push(leaf);
      return leaf;
    }
    return this.activeLeaf;
  }
  /** Whether the right and left sidebars are collapsed */
  rightCollapsed = true;
  leftCollapsed = true;
  /** A new leaf in the right sidebar (`getRightLeaf(false)`) */
  getRightLeaf(_split: boolean) {
    const leaf = new FakeLeaf(this.app);
    leaf.side = "right";
    this.leaves.push(leaf);
    return leaf;
  }
  /** Brings the leaf to the front and expands the sidebar it is in */
  async revealLeaf(leaf: FakeLeaf) {
    this.revealed.push(leaf);
    if (leaf.side === "right") this.rightCollapsed = false;
    if (leaf.side === "left") this.leftCollapsed = false;
  }
  setActiveLeaf(leaf: FakeLeaf, _opts?: { focus?: boolean }) {
    const changed = this.activeLeaf !== leaf;
    this.activeLeaf = leaf;
    const el = (leaf.view as unknown as { contentEl?: HTMLElement })?.contentEl;
    if (_opts?.focus && el) el.focus();
    if (changed) this.trigger("active-leaf-change", leaf);
  }
  getActiveViewOfType<T>(type: abstract new (...args: never[]) => T): T | null {
    const v = this.activeLeaf?.view;
    return v instanceof (type as never) ? (v as T) : null;
  }
  async openLinkText(link: string, source: string) {
    this.openedLinks.push({ link, source });
  }
  onLayoutReady(cb: () => void) {
    cb();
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
export class FakeHotkeyManager {
  customKeys: Record<string, FakeHotkey[]> = {};
  defaultKeys: Record<string, FakeHotkey[]> = {};
  getHotkeys(id: string): FakeHotkey[] | undefined {
    return this.customKeys[id];
  }
  getDefaultHotkeys(id: string): FakeHotkey[] | undefined {
    return this.defaultKeys[id];
  }
  /** What the Hotkeys settings do: bind `hotkeys` (e.g. "Alt+B", "Mod+Shift+F") to the command, or remove its hotkeys with none */
  bind(id: string, ...hotkeys: string[]) {
    this.customKeys[id] = hotkeys.map((h) => {
      const parts = h.split("+");
      return { modifiers: parts.slice(0, -1), key: parts[parts.length - 1] };
    });
  }
}

export class FakeApp {
  vault = new FakeVault();
  fileManager = new FakeFileManager(this.vault);
  metadataCache = new FakeMetadataCache(this.vault);
  workspace: FakeWorkspace;
  scope = new Scope();
  /** The scopes pushed on top of those of the view or dialog; the harness hands key presses to the last one */
  keymap = {
    scopes: [] as Scope[],
    pushScope(scope: Scope) {
      this.scopes = [...this.scopes.filter((s) => s !== scope), scope];
    },
    popScope(scope: Scope) {
      this.scopes = this.scopes.filter((s) => s !== scope);
    },
  };
  /** Obsidian's settings window (not public API): records which tab was opened */
  setting = {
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
  };

  /** Obsidian's hotkey manager (not public API); tests set it to null for an Obsidian that has none */
  hotkeyManager: FakeHotkeyManager | null = new FakeHotkeyManager();

  // Plugin registrations (see the Plugin stand-in in test/obsidian-stub.ts)
  __viewFactories = new Map<string, (leaf: unknown) => View>();
  __commands: { id: string; name: string; callback?: () => unknown; checkCallback?: (checking: boolean) => boolean | void; hotkeys?: unknown[] }[] = [];
  __ribbon: { icon: string; title: string; cb: (ev: MouseEvent) => unknown; el: HTMLElement | null }[] = [];
  /** Obsidian's status bar, with the items plugins added */
  __statusBar: HTMLElement | null = typeof document !== "undefined" ? document.createElement("div") : null;
  __settingTabs: { display(): void; containerEl: HTMLElement }[] = [];
  /** `obsidian://<action>` handlers the plugin registered, by action */
  __protocolHandlers = new Map<string, (params: Record<string, string>) => unknown>();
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
  loadLocalStorage(key: string): unknown {
    const v = this.__localStorage.get(key);
    return v === undefined ? null : JSON.parse(JSON.stringify(v));
  }
  saveLocalStorage(key: string, value: unknown) {
    if (value === null || value === undefined) this.__localStorage.delete(key);
    else this.__localStorage.set(key, JSON.parse(JSON.stringify(value)));
  }
  __pluginData: { load(): Promise<unknown>; save(d: unknown): Promise<void> };

  constructor(public data: { value: unknown; saves: number }) {
    this.workspace = new FakeWorkspace(this);
    this.__pluginData = {
      load: async () => (data.value === undefined ? null : JSON.parse(JSON.stringify(data.value))),
      save: async (d) => {
        data.value = JSON.parse(JSON.stringify(d));
        data.saves++;
      },
    };
  }
}
