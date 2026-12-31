// A vault in a folder on the computer, through the browser's File System Access API (desktop Chromium). What the API does
// beyond its documentation was tried on real folders and is in lat.md/constraints.md ("Browsers replace files only as a whole")
/// <reference path="./browserFiles.d.ts" />
import { join, nameOf, parentPath } from "./path";
import { TRASH } from "./memory";
import { StorageError, type FileStat, type StorageEntry, type VaultStorage, type WriteOptions } from "./storage";

type Data = Uint8Array<ArrayBuffer>;
type Folder = FileSystemDirectoryHandle;

/** Why nothing in the folder can be reached: the permission was taken back, or the folder is not there */
export type Unavailable = "permission" | "gone";

/** The browser writes to this file first and then puts it in the place of the other. A crash can leave it behind */
const SWAP_FILE = /\.crswap$/;
/** A read that another program's write interrupts is started again this often */
const READ_TRIES = 4;
const READS_AT_ONCE = 32;
/** Without change notifications: the shortest time between two looks at all files */
const LOOK_AGAIN = 5_000;

const nameOfError = (e: unknown) => (e as { name?: string } | null)?.name;
/** A name as `normalizePath` has it: macOS keeps letters with accents in two parts, and puts a narrow space into the names of screenshots */
const plainName = (name: string) => name.replace(/[\u00a0\u202f]/g, " ").normalize("NFC");
const later = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const statOf = (file: File): FileStat => ({ ctime: file.lastModified, mtime: file.lastModified, size: file.size });
const isSame = (a: FileStat, b: FileStat) => a.mtime === b.mtime && a.size === b.size;
const isSameData = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((byte, i) => byte === b[i]);

export class FolderStorage implements VaultStorage {
  /** Called when the folder can no longer be reached. Until `check` finds it again, everything fails */
  onUnavailable: ((why: Unavailable) => void) | null = null;
  /** Changes that are under way, during which the page should stay open */
  changing = 0;
  /** Called when a change begins and when the last one ended */
  onChanging: (() => void) | null = null;
  /** Handles stand for a path, not for the folder that was there, so they can be kept */
  private folders = new Map<string, Folder>();
  /** The names on the disk of entries whose path has them in another form, see `plainName` */
  private names = new Map<string, string>();
  private readers = 0;
  private waiting: (() => void)[] = [];
  private watchers = new Set<(paths: string[] | null) => void>();
  /** Whether names that differ only in upper and lower case are the same file, as on Windows and usually on macOS */
  private foldsCase: Promise<boolean> | null = null;

  /** Start the change notifications of the watchers anew, which end when the folder moves away */
  private restarts = new Set<() => void>();

  /**
   * `marker` is a folder that is always in the vault, e.g. `.obsidian`. Without it the vault counts as gone: where a drive
   * was, an empty folder can remain
   */
  constructor(
    private readonly root: Folder,
    private readonly marker?: string
  ) {
    this.folders.set("/", root);
  }

  // ---------- Reading ----------

  async list(path: string): Promise<StorageEntry[]> {
    return this.run(path, async () => {
      const folder = await this.folder(path);
      const entries: Promise<StorageEntry | null>[] = [];
      const handles: (FileSystemDirectoryHandle | FileSystemFileHandle)[] = [];
      for await (const handle of folder.values()) handles.push(handle);
      const names = new Set(handles.map((h) => h.name));
      for (const handle of handles) {
        // Of two files whose names only differ in their form, one is shown
        if (plainName(handle.name) !== handle.name && names.has(plainName(handle.name))) continue;
        const at = this.spell(path, handle.name);
        if (handle.kind === "directory") {
          this.folders.set(at, handle);
          entries.push(Promise.resolve({ path: at, type: "folder" }));
        } else if (!SWAP_FILE.test(handle.name)) {
          entries.push(
            this.reading(async () => ({ path: at, type: "file" as const, ...statOf(await handle.getFile()) })).catch((e) => {
              // Deleted since it was listed. Anything else is no reason to take the file for deleted
              if (nameOfError(e) === "NotFoundError") return null;
              throw e;
            })
          );
        }
      }
      return (await Promise.all(entries)).filter((e) => e !== null);
    });
  }

  async stat(path: string): Promise<StorageEntry | null> {
    return this.run(path, () => this.entry(path));
  }

  async read(path: string): Promise<Data> {
    return this.run(path, async () => {
      const file = await this.file(path);
      if (!file) throw new StorageError("not-found", path);
      return this.reading(() => this.content(file)).then(({ data }) => data);
    });
  }

  /** What is there now, or null only if the folder it would be in was looked at and does not have it */
  private async entry(path: string): Promise<StorageEntry | null> {
    if (path === "/") {
      await this.lookAtRoot();
      return { path, type: "folder" };
    }
    let found: StorageEntry | null = null;
    try {
      const file = await this.file(path);
      found = file ? { path, type: "file", ...statOf(await file.getFile()) } : (await this.isFolder(path)) ? { path, type: "folder" } : null;
    } catch (e) {
      if (nameOfError(e) !== "NotFoundError" && !(e instanceof StorageError && e.code === "not-found")) throw e;
    }
    // A name in another spelling is not the entry that was asked for: the list has it under its own name
    if (found && !(await this.isSpelled(path))) found = null;
    // With the drive or the folder gone, every file seems to be deleted
    if (!found) await this.lookAtRoot();
    return found;
  }

  /** A file's content together with the state it belongs to */
  private async content(file: FileSystemFileHandle): Promise<{ data: Data; stat: FileStat }> {
    for (let tries = 1; ; tries++) {
      const now = await file.getFile();
      try {
        return { data: new Uint8Array(await now.arrayBuffer()), stat: statOf(now) };
      } catch (e) {
        // The file changed between the two calls
        if (nameOfError(e) !== "NotReadableError" || tries >= READ_TRIES) throw e;
        await later(20 * tries);
      }
    }
  }

  private async reading<T>(read: () => Promise<T>): Promise<T> {
    if (this.readers >= READS_AT_ONCE) await new Promise<void>((next) => this.waiting.push(next));
    else this.readers++;
    try {
      return await read();
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.readers--;
    }
  }

  // ---------- Changing ----------

  /**
   * The browser writes into a file beside the old one and exchanges them at the end, so a write that fails or is cut off
   * leaves the old file. The conditions are checked again right before the exchange
   */
  // @tg: implements:: [[decisions#Checks right before the file is exchanged]]
  async write(path: string, data: Data, { mode, unchangedSince }: WriteOptions = {}): Promise<FileStat> {
    return this.change(path, async () => {
      const folder = await this.folder(parentPath(path));
      const name = this.realName(path);
      let file = await this.file(path);
      if (!file && (await this.isFolder(path))) throw new StorageError("exists", path);
      if (file && mode === "create") throw new StorageError("exists", path);
      if (!file && mode === "replace") throw new StorageError("not-found", path);
      if (!file && unchangedSince) throw new StorageError("changed", path);
      let before: FileStat | null = null;
      if (file) {
        before = statOf(await file.getFile());
        if (unchangedSince && !isSame(before, unchangedSince)) throw new StorageError("changed", path);
      }
      const isNew = !file;
      try {
        file ??= await folder.getFileHandle(name, { create: true });
      } catch (e) {
        throw nameOfError(e) === "NotFoundError" ? new StorageError("not-found", parentPath(path)) : e;
      }
      const target = file;
      try {
        await this.exchange(target, data, async () => {
          const now = await target.getFile().catch((e) => {
            // Deleted by another program meanwhile: the exchange would bring it back
            if (nameOfError(e) === "NotFoundError") throw new StorageError("changed", path);
            throw e;
          });
          if (before ? !isSame(statOf(now), before) : now.size > 0) throw new StorageError(before ? "changed" : "exists", path);
        });
      } catch (e) {
        if (isNew) await this.removeEmpty(folder, name);
        throw e;
      }
      const after = await this.content(target);
      if (isSameData(after.data, data)) return after.stat;
      // Another program wrote right after: a state that no file has makes the vault look at it again
      setTimeout(() => this.report([path]));
      return { ctime: 0, mtime: 0, size: data.length };
    });
  }

  private async exchange(file: FileSystemFileHandle, data: Data, check: () => Promise<void>) {
    const writer = await file.createWritable({ mode: "exclusive" } as FileSystemCreateWritableOptions);
    try {
      await writer.write(data);
      await check();
    } catch (e) {
      await writer.abort().catch(() => {});
      throw e;
    }
    await writer.close();
  }

  /** The empty file that a failed write of a new one leaves */
  private async removeEmpty(folder: Folder, name: string) {
    try {
      const file = await folder.getFileHandle(name);
      if ((await file.getFile()).size === 0) await folder.removeEntry(name);
    } catch {
      // It is not there, or not reachable
    }
  }

  async mkdir(path: string) {
    await this.change(path, async () => {
      let folder = this.root;
      let at = "/";
      for (const name of path === "/" ? [] : path.split("/")) {
        at = join(at, name);
        try {
          folder = await folder.getDirectoryHandle(this.names.get(at) ?? name, { create: true });
        } catch (e) {
          throw nameOfError(e) === "TypeMismatchError" ? new StorageError("exists", at) : e;
        }
        this.folders.set(at, folder);
      }
    });
  }

  async rename(from: string, to: string) {
    await this.change(from, async () => {
      if (from === to) throw new StorageError("exists", to);
      const target = await this.folder(parentPath(to));
      if (await this.isTaken(to)) {
        if (from.toLowerCase() !== to.toLowerCase() || (await this.isSpelled(to))) throw new StorageError("exists", to);
        // The same file under another spelling: what the browser does if it moves a file onto itself is not said anywhere
        let between = `${to}.moving`;
        for (let i = 2; await this.isTaken(between); i++) between = `${to}.moving${i}`;
        await this.move(from, target, between);
        try {
          await this.move(between, target, to);
        } catch (e) {
          await this.move(between, target, from.slice(from.lastIndexOf("/") + 1)).catch(() => {});
          throw e;
        }
        return;
      }
      await this.move(from, target, to);
    });
  }

  async remove(path: string) {
    await this.change(path, async () => {
      if (!(await this.entry(path))) throw new StorageError("not-found", path);
      await this.removeAll(path);
    });
  }

  /** One by one: the browser does not show every file, and what it hides must not be deleted unseen */
  private async removeAll(path: string) {
    if (await this.isFolder(path)) {
      for (const at of await this.below(path)) await this.removeAll(at);
    }
    await (await this.folder(parentPath(path))).removeEntry(this.realName(path));
    this.forget(path);
  }

  /** A web page can't reach the system's trash, so deleted files are kept in Obsidian's own */
  // @tg: implements:: [[decisions#Deleted files stay in the vault's trash]]
  async trash(path: string) {
    await this.change(path, async () => {
      if (!(await this.entry(path))) throw new StorageError("not-found", path);
      const trash = await this.root.getDirectoryHandle(TRASH, { create: true });
      this.folders.set(TRASH, trash);
      let to = join(TRASH, nameOf(path));
      for (let i = 2; await this.isTaken(to); i++) to = join(TRASH, `${i} ${nameOf(path)}`);
      await this.move(path, trash, to);
    });
  }

  /** Whether something is at a path, in any spelling */
  private async isTaken(path: string): Promise<boolean> {
    return !!(await this.file(path)) || (await this.isFolder(path));
  }

  /** The browser moves files only. A folder is made anew and its files are moved one by one, so none is ever copied or deleted */
  private async move(from: string, target: Folder, to: string) {
    const file = await this.file(from);
    if (file) {
      await file.move(target, nameOf(to));
      return this.forget(from);
    }
    if (to === from || to.startsWith(`${from}/`)) throw new StorageError("denied", to);
    const inside = await this.below(from);
    const made = await target.getDirectoryHandle(nameOf(to), { create: true });
    for (const at of inside) await this.move(at, made, join(to, nameOf(at)));
    // Not recursive: fails if something is left that the browser does not show, such as a link
    await (await this.folder(parentPath(from))).removeEntry(this.realName(from));
    this.forget(from);
  }

  // ---------- Changes made by others ----------

  // @tg: implements:: [[decisions#Outside changes come from the browser's observer]]
  watch(onChange: (paths: string[] | null) => void): () => void {
    this.watchers.add(onChange);
    let observer: FileSystemObserver | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let isEnded = false;
    let hiddenSince = 0;

    /** All files are looked at every now and then, less often the longer it takes */
    const lookSoon = (took = 0) => {
      if (isEnded || observer) return;
      timer = setTimeout(async () => {
        const start = Date.now();
        if (document.visibilityState === "visible") await this.reported(null);
        lookSoon(Date.now() - start);
      }, Math.max(LOOK_AGAIN, took * 10));
    };
    const start = async () => {
      if (typeof FileSystemObserver === "undefined") return lookSoon();
      const made = new FileSystemObserver((records) => this.observed(records));
      try {
        await made.observe(this.root, { recursive: true });
        if (isEnded) made.disconnect();
        else observer = made;
      } catch {
        lookSoon();
      }
    };
    void start();
    const restart = () => {
      observer?.disconnect();
      observer = null;
      if (timer !== null) clearTimeout(timer);
      void start();
    };
    this.restarts.add(restart);
    // The computer may have slept, or the drive been away
    const onVisible = () => {
      if (document.visibilityState === "hidden") hiddenSince = Date.now();
      else if (hiddenSince && Date.now() - hiddenSince > 60_000) void this.reported(null);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      isEnded = true;
      this.watchers.delete(onChange);
      this.restarts.delete(restart);
      observer?.disconnect();
      if (timer !== null) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }

  private observed(records: FileSystemChangeRecord[]) {
    const paths = new Set<string>();
    for (const { type, relativePathComponents: at, relativePathMovedFrom: from } of records) {
      if (type === "unknown" || type === "errored" || !at?.length) return void this.reported(null);
      for (const parts of [from, at]) if (parts?.length && !SWAP_FILE.test(parts[parts.length - 1])) paths.add(parts.reduce((at, name) => this.spell(at, name), "/"));
    }
    if (paths.size) this.report([...paths]);
  }

  private async reported(paths: string[] | null) {
    if (await this.check()) this.report(paths);
  }
  private report(paths: string[] | null) {
    for (const watcher of [...this.watchers]) watcher(paths);
  }

  // ---------- Whether the folder is there ----------

  /** Tries to reach the folder again, and then has the watchers look at everything. Whether it could */
  async recover(): Promise<boolean> {
    if (!(await this.check())) return false;
    for (const restart of this.restarts) restart();
    this.report(null);
    return true;
  }

  /** Whether the folder can be read and written now */
  async check(): Promise<boolean> {
    try {
      await this.run("/", () => this.lookAtRoot());
      return true;
    } catch {
      return false;
    }
  }

  private async lookAtRoot() {
    if ((await this.root.queryPermission({ mode: "readwrite" })) !== "granted") throw new StorageError("unavailable", "/", "permission");
    try {
      // The first entry is enough
      for await (const _ of this.root.keys()) break;
      if (this.marker) await this.root.getDirectoryHandle(this.marker);
    } catch (e) {
      throw new StorageError("unavailable", "/", nameOfError(e) === "NotAllowedError" ? "permission" : "gone");
    }
  }

  /** Gives errors of the browser the names of the storage, and tells when the whole folder is the problem */
  private async run<T>(path: string, work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (e) {
      let error = e;
      if (!(e instanceof StorageError) || e.code === "not-found") {
        try {
          await this.lookAtRoot();
        } catch (why) {
          error = why;
        }
      }
      if (error instanceof StorageError) {
        if (error.code === "unavailable") this.onUnavailable?.(error.message as Unavailable);
        throw error;
      }
      const name = nameOfError(error);
      if (name === "NotFoundError") throw new StorageError("not-found", path);
      // A TypeError is about the name
      throw new StorageError(name === "TypeError" ? "denied" : "failed", path, `${path}: ${name}: ${(error as Error | null)?.message ?? error}`);
    }
  }

  private async change<T>(path: string, work: () => Promise<T>): Promise<T> {
    if (path === "/" || path.split("/").some((name) => !name || name === "." || name === "..")) throw new StorageError("denied", path);
    if (!this.changing++) this.onChanging?.();
    try {
      return await this.run(path, work);
    } finally {
      if (!--this.changing) this.onChanging?.();
    }
  }

  // ---------- Handles ----------

  private async folder(path: string): Promise<Folder> {
    const known = this.folders.get(path);
    if (known) return known;
    const parent = await this.folder(parentPath(path));
    try {
      const folder = await parent.getDirectoryHandle(this.realName(path));
      this.folders.set(path, folder);
      return folder;
    } catch (e) {
      if (["NotFoundError", "TypeMismatchError"].includes(nameOfError(e)!)) throw new StorageError("not-found", path);
      throw e;
    }
  }
  private async file(path: string): Promise<FileSystemFileHandle | null> {
    if (path === "/") return null;
    const folder = await this.folder(parentPath(path));
    try {
      return await folder.getFileHandle(this.realName(path));
    } catch (e) {
      if (nameOfError(e) === "TypeMismatchError") return null;
      if (nameOfError(e) !== "NotFoundError") throw e;
      // Also if the folder it would be in is gone
      return null;
    }
  }
  private async isFolder(path: string): Promise<boolean> {
    const parent = await this.folder(parentPath(path));
    try {
      await parent.getDirectoryHandle(this.realName(path));
      return true;
    } catch (e) {
      if (["NotFoundError", "TypeMismatchError"].includes(nameOfError(e)!)) return false;
      throw e;
    }
  }
  private forget(path: string) {
    for (const known of [this.folders, this.names]) for (const p of [...known.keys()]) if (p === path || p.startsWith(`${path}/`)) known.delete(p);
  }

  /** Obsidian's form of the path of an entry, for which the name on the disk is kept if it is another */
  private spell(folder: string, name: string): string {
    const path = join(folder, plainName(name));
    if (name === plainName(name)) this.names.delete(path);
    else this.names.set(path, name);
    return path;
  }
  private realName(path: string): string {
    return this.names.get(path) ?? nameOf(path);
  }
  /** The paths of all that is in a folder, before any of it is moved or deleted */
  private async below(path: string): Promise<string[]> {
    const names: string[] = [];
    for await (const name of (await this.folder(path)).keys()) names.push(name);
    if (new Set(names.map(plainName)).size < names.length) throw new StorageError("denied", path, `Two names in ${path} differ only in their form`);
    return names.map((name) => this.spell(path, name));
  }

  /** Whether the entry at a path has exactly this name. Only asked where the system finds it under other spellings too */
  private async isSpelled(path: string): Promise<boolean> {
    if (path === "/" || !(await (this.foldsCase ??= this.findsOtherCase()))) return true;
    const name = nameOf(path);
    for await (const there of (await this.folder(parentPath(path))).keys()) if (plainName(there) === name) return true;
    return false;
  }
  /** Found out without writing: by asking for a folder or file of the vault in capital letters */
  private async findsOtherCase(): Promise<boolean> {
    const names = new Set<string>();
    for await (const name of this.root.keys()) names.add(name);
    for (const name of names) {
      const other = name.toUpperCase() === name ? name.toLowerCase() : name.toUpperCase();
      if (other === name || names.has(other)) continue;
      return this.root.getDirectoryHandle(other).then(
        () => true,
        (e) => nameOfError(e) === "TypeMismatchError"
      );
    }
    return false;
  }
}
