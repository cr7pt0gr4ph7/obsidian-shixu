// The vault: the list of its files and folders, which is there at once, and their contents, which the storage reads and
// writes. Its events tell of every change, made here or by another program
import { Events } from "../events";
import { normalizePath } from "../util";
import { DataAdapter } from "./adapter";
import { TAbstractFile, TFile, TFolder } from "./files";
import { isHidden, isInside, parentPath } from "./path";
import { decodeText, encodeText, StorageError, type FileStat, type StorageEntry, type VaultStorage } from "./storage";

const sameFile = (a: FileStat, b: FileStat) => a.mtime === b.mtime && a.size === b.size;

/** How often `process` starts again when another program writes the file at the same time */
const PROCESS_TRIES = 5;

export class Vault extends Events {
  /** Obsidian's folder for the settings of the vault */
  configDir = ".obsidian";
  /** Obsidian's own settings, from `app.json` in that folder */
  config: Record<string, unknown> = { useTab: true };
  adapter: DataAdapter;
  protected root = new TFolder();
  protected files = new Map<string, TAbstractFile>();
  private stopWatching: (() => void) | null = null;
  /** The end of the last change; changes run one after the other */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    readonly storage: VaultStorage,
    private name = "Vault"
  ) {
    super();
    this.adapter = new DataAdapter(this);
    this.root.vault = this;
    this.root.setPath("/");
    this.files.set("/", this.root);
  }

  /** Lists the files and starts following changes made by others. Until then the vault is empty */
  async load() {
    this.stopWatching ??= this.storage.watch((paths) => void this.inTurn(() => (paths ? this.lookAt(paths) : this.lookAtAll())));
    await this.inTurn(async () => {
      for (const entry of await this.listBelow("/")) this.addEntry(entry);
    });
    try {
      Object.assign(this.config, JSON.parse(await this.adapter.read(`${this.configDir}/app.json`)));
    } catch {
      // A vault without settings
    }
  }
  unload() {
    this.stopWatching?.();
    this.stopWatching = null;
  }

  // ---------- The list of files ----------

  getName(): string {
    return this.name;
  }
  /** Not in Obsidian's public API */
  getConfig?(key: string): unknown {
    return this.config[key];
  }
  getRoot(): TFolder {
    return this.root;
  }
  getAbstractFileByPath(path: string): TAbstractFile | null {
    return this.files.get(normalizePath(path)) ?? null;
  }
  getFileByPath(path: string): TFile | null {
    const f = this.getAbstractFileByPath(path);
    return f instanceof TFile ? f : null;
  }
  getFolderByPath(path: string): TFolder | null {
    const f = this.getAbstractFileByPath(path);
    return f instanceof TFolder ? f : null;
  }
  getAllLoadedFiles(): TAbstractFile[] {
    return [...this.files.values()];
  }
  getFiles(): TFile[] {
    return this.getAllLoadedFiles().filter((f): f is TFile => f instanceof TFile);
  }
  getMarkdownFiles(): TFile[] {
    return this.getFiles().filter((f) => f.extension === "md");
  }
  getAllFolders(includeRoot = false): TFolder[] {
    return this.getAllLoadedFiles().filter((f): f is TFolder => f instanceof TFolder && (includeRoot || f !== this.root));
  }
  static recurseChildren(root: TFolder, cb: (file: TAbstractFile) => unknown) {
    cb(root);
    for (const child of root.children) {
      if (child instanceof TFolder) Vault.recurseChildren(child, cb);
      else cb(child);
    }
  }

  // ---------- Reading and changing files ----------

  async read(file: TFile): Promise<string> {
    return decodeText(new Uint8Array(await this.readBinary(file)));
  }
  async cachedRead(file: TFile): Promise<string> {
    return this.read(file);
  }
  async readBinary(file: TFile): Promise<ArrayBuffer> {
    return (await this.told(file.path, this.storage.read(file.path))).buffer;
  }

  create(path: string, data: string): Promise<TFile> {
    return this.createBinary(path, encodeText(data).buffer);
  }
  createBinary(path: string, data: ArrayBuffer): Promise<TFile> {
    const p = normalizePath(path);
    return this.inTurn(async () => {
      if (this.files.has(p)) throw new Error("File already exists.");
      this.wrote(p, await this.told(p, this.storage.write(p, new Uint8Array(data), { mode: "create" })));
      return this.files.get(p) as TFile;
    });
  }
  createFolder(path: string): Promise<TFolder> {
    const p = normalizePath(path);
    return this.inTurn(async () => {
      if (this.files.has(p)) throw new Error("Folder already exists.");
      await this.told(p, this.storage.mkdir(p));
      return this.addFolder(p);
    });
  }

  modify(file: TFile, data: string): Promise<void> {
    return this.modifyBinary(file, encodeText(data).buffer);
  }
  modifyBinary(file: TFile, data: ArrayBuffer): Promise<void> {
    return this.inTurn(async () => {
      this.wrote(file.path, await this.told(file.path, this.storage.write(file.path, new Uint8Array(data), { mode: "replace" })));
    });
  }
  async append(file: TFile, data: string) {
    await this.process(file, (text) => text + data);
  }
  /**
   * Changes a file's text without losing what others write to it at the same time: if the file changed after it was
   * read, `change` gets the new text
   */
  process(file: TFile, change: (data: string) => string): Promise<string> {
    return this.processPath(() => file.path, change);
  }
  /** `process` for the adapter as well. The path is asked for when it is the change's turn: the file may have moved until then */
  processPath(pathNow: () => string, change: (data: string) => string): Promise<string> {
    return this.inTurn(async () => {
      for (let tries = 1; ; tries++) {
        const path = pathNow();
        const before = await this.told(path, this.storage.stat(path));
        if (before?.type !== "file") throw new Error(`File not found: ${path}`);
        const next = change(decodeText(await this.told(path, this.storage.read(path))));
        try {
          this.wrote(path, await this.storage.write(path, encodeText(next), { mode: "replace", unchangedSince: before }));
          return next;
        } catch (e) {
          if (!(e instanceof StorageError && e.code === "changed" && tries < PROCESS_TRIES)) throw explained(e, path);
        }
      }
    });
  }

  rename(file: TAbstractFile, newPath: string): Promise<void> {
    const to = normalizePath(newPath);
    return this.inTurn(async () => {
      if (this.files.has(to)) throw new Error("Destination file already exists!");
      await this.move(file.path, to);
    });
  }
  delete(file: TAbstractFile, _force?: boolean): Promise<void> {
    return this.inTurn(async () => {
      await this.told(file.path, this.storage.remove(file.path));
      this.removed(file.path);
    });
  }
  /** Deletes a file so that the user can get it back; the storage knows one place for that, the system's trash or its own */
  trash(file: TAbstractFile, _system?: boolean): Promise<void> {
    return this.inTurn(async () => {
      await this.told(file.path, this.storage.trash(file.path));
      this.removed(file.path);
    });
  }
  async copy(file: TFile, newPath: string): Promise<TFile> {
    return this.createBinary(newPath, await this.readBinary(file));
  }

  // ---------- For the adapter and the vault itself: changing the list after the storage was changed ----------

  /** Runs changes one after the other, so that each sees the files and the list as the one before left them */
  inTurn<T>(change: () => Promise<T>): Promise<T> {
    const run = this.queue.then(change);
    this.queue = run.catch(() => {});
    return run;
  }

  /** The messages of Obsidian for the errors of the storage */
  private async told<T>(path: string, work: Promise<T>): Promise<T> {
    try {
      return await work;
    } catch (e) {
      throw explained(e, path);
    }
  }

  /** A file was written, new or not */
  wrote(path: string, stat: FileStat) {
    if (isHidden(path)) return this.trigger("raw", path);
    const file = this.files.get(path);
    if (file instanceof TFile) {
      file.stat = stat;
      this.trigger("modify", file);
    } else this.trigger("create", this.addFile(path, stat));
  }

  /** Lists a folder and those above it that are new */
  addFolder(path: string, silent = false): TFolder {
    const there = this.files.get(path);
    if (there instanceof TFolder) return there;
    const parent = this.addFolder(parentPath(path), silent);
    const folder = new TFolder();
    this.insert(folder, path, parent);
    if (!silent) this.trigger("create", folder);
    return folder;
  }
  protected addFile(path: string, stat: FileStat, silent = false): TFile {
    const file = new TFile();
    file.stat = stat;
    this.insert(file, path, this.addFolder(parentPath(path), silent));
    return file;
  }
  private insert(file: TAbstractFile, path: string, parent: TFolder) {
    file.vault = this;
    file.parent = parent;
    file.setPath(path);
    parent.children.push(file);
    this.files.set(path, file);
  }
  private addEntry(entry: StorageEntry) {
    if (entry.type === "folder") this.addFolder(entry.path, true);
    else if (!this.files.has(entry.path)) this.addFile(entry.path, statOf(entry), true);
  }

  /** A file or folder is gone, and what was in it */
  removed(path: string) {
    const gone = this.files.get(path);
    if (!gone) return isHidden(path) ? this.trigger("raw", path) : undefined;
    if (gone instanceof TFolder) for (const child of [...gone.children]) this.removed(child.path);
    const siblings = gone.parent?.children;
    siblings?.splice(siblings.indexOf(gone), 1);
    gone.parent = null;
    gone.deleted = true;
    this.files.delete(path);
    this.trigger("delete", gone);
  }

  /** Moves a file or folder in the storage and in the list; into or out of a hidden folder it is a deletion or a new file */
  async move(from: string, to: string) {
    await this.told(from, this.storage.rename(from, to));
    const file = this.files.get(from);
    if (!file || isHidden(to)) {
      this.removed(from);
      await this.lookAt([to]);
      return;
    }
    const siblings = file.parent!.children;
    siblings.splice(siblings.indexOf(file), 1);
    file.parent = this.addFolder(parentPath(to));
    file.parent.children.push(file);
    const moved: [TAbstractFile, string][] = [];
    const move = (f: TAbstractFile, path: string) => {
      moved.push([f, f.path]);
      this.files.delete(f.path);
      f.setPath(path);
      this.files.set(path, f);
      if (f instanceof TFolder) for (const child of f.children) move(child, `${path}/${child.name}`);
    };
    move(file, to);
    for (const [f, oldPath] of moved) this.trigger("rename", f, oldPath);
  }

  // ---------- Changes made by others ----------

  /** Everything below a folder that the vault lists */
  private async listBelow(folder: string): Promise<StorageEntry[]> {
    const entries = (await this.storage.list(folder)).filter((e) => !isHidden(e.path));
    const below = await Promise.all(entries.map((e) => (e.type === "folder" ? this.listBelow(e.path) : [])));
    return entries.flatMap((e, i) => [e, ...below[i]]);
  }

  /** Compares the list with what is at some paths now */
  private async lookAt(paths: string[]) {
    for (const path of paths.map(normalizePath)) {
      if (isHidden(path)) {
        this.trigger("raw", path);
        continue;
      }
      const now = await this.storage.stat(path);
      this.compare(path, now);
      if (now?.type !== "folder") continue;
      const inside = await this.listBelow(path);
      const there = new Set(inside.map((e) => e.path));
      for (const old of [...this.files.keys()]) if (old !== path && old !== "/" && isInside(old, path) && !there.has(old)) this.removed(old);
      for (const entry of inside) this.compare(entry.path, entry);
    }
  }
  private lookAtAll() {
    return this.lookAt(["/"]);
  }

  private compare(path: string, now: StorageEntry | null) {
    const listed = this.files.get(path);
    if (listed && (!now || listed instanceof TFolder !== (now.type === "folder"))) this.removed(path);
    if (now?.type === "folder") this.addFolder(path);
    // The vault's own writes are in the list already
    else if (now && !(listed instanceof TFile && sameFile(listed.stat, now))) this.wrote(path, statOf(now));
  }
}

const statOf = ({ ctime, mtime, size }: StorageEntry & { type: "file" }): FileStat => ({ ctime, mtime, size });

function explained(e: unknown, path: string): unknown {
  if (!(e instanceof StorageError)) return e;
  if (e.code === "exists") return new Error("File already exists.");
  if (e.code === "not-found") return new Error(e.path === path ? `File not found: ${path}` : `Parent folder does not exist: ${e.path}`);
  return e;
}
