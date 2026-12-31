// A vault in memory, e.g. a copy of the example vault. What others would do to the files is done with `change`
import { isInside, join, nameOf, parentPath } from "./path";
import { decodeText, encodeText, StorageError, type FileStat, type StorageEntry, type VaultStorage, type WriteOptions } from "./storage";

type Data = Uint8Array<ArrayBuffer>;
interface MemoryFile extends FileStat {
  data: Data;
}

/** The folder that deleted files are moved to, as with Obsidian's setting "Move to Obsidian trash" */
export const TRASH = ".trash";

/** Every file and folder in their order: null for a folder, else its content with `mtime` and `ctime`. It can be kept as JSON */
export type MemorySnapshot = [path: string, file: null | [content: string | { base64: string }, mtime: number, ctime: number]][];

export class MemoryStorage implements VaultStorage {
  /** Called after each change of a file's content, and after files and folders were added, moved or deleted */
  onChange: (() => void) | null = null;
  /** The files, and null for each folder, by path */
  protected entries = new Map<string, MemoryFile | null>([["/", null]]);
  private watchers = new Set<(paths: string[] | null) => void>();

  constructor(files: Record<string, string | Data> = {}) {
    for (const [path, data] of Object.entries(files)) this.put(path, data);
  }

  // ---------- For whoever owns the files: at once, and without conditions ----------

  /** Puts a file there with the folders above it. The vault doesn't hear of it */
  put(path: string, data: string | Data, mtime = Date.now()): FileStat {
    this.addFolder(parentPath(path));
    const bytes = typeof data === "string" ? encodeText(data) : data;
    const before = this.entries.get(path);
    const file: MemoryFile = { data: bytes, size: bytes.length, mtime, ctime: before?.ctime ?? mtime };
    this.entries.set(path, file);
    if (!before || !sameData(before.data, bytes)) this.onChange?.();
    return stat(file);
  }
  /** The text of a file, or undefined */
  text(path: string): string | undefined {
    const file = this.entries.get(path);
    return file ? decodeText(file.data) : undefined;
  }
  has(path: string): boolean {
    return this.entries.has(path);
  }
  /** The paths of all files */
  get paths(): string[] {
    return [...this.entries].filter(([, file]) => file).map(([path]) => path);
  }
  /** All files and folders as they are now, for `restore` */
  snapshot(): MemorySnapshot {
    return [...this.entries].filter(([path]) => path !== "/").map(([path, file]) => [path, file && [encodeData(file.data), file.mtime, file.ctime]]);
  }
  /** A storage with the files of a snapshot. Fails if it is none, e.g. because it was damaged where it was kept */
  static restore(snapshot: MemorySnapshot): MemoryStorage {
    const storage = new MemoryStorage();
    for (const [path, file] of snapshot) {
      if (typeof path !== "string") throw new TypeError("Not a path");
      if (file === null) {
        storage.addFolder(path);
        continue;
      }
      const [content, mtime, ctime] = file;
      if (typeof mtime !== "number" || typeof ctime !== "number") throw new TypeError(`Not a file: ${path}`);
      storage.put(path, decodeData(content), mtime);
      storage.entries.get(path)!.ctime = ctime;
    }
    return storage;
  }
  /** Changes, adds or (with null) deletes files as another program does, and tells the vault */
  change(files: Record<string, string | null>) {
    for (const [path, text] of Object.entries(files)) {
      if (text === null) this.drop(path);
      // A change within the same millisecond has to be seen, too
      else this.put(path, text, Math.max(Date.now(), (this.entries.get(path)?.mtime ?? 0) + 1));
    }
    this.report(Object.keys(files));
  }
  report(paths: string[] | null) {
    for (const watcher of [...this.watchers]) watcher(paths);
  }

  addFolder(path: string) {
    if (this.entries.has(path)) return;
    for (let p = path; !this.entries.has(p); p = parentPath(p)) this.entries.set(p, null);
    this.onChange?.();
  }
  private drop(path: string) {
    for (const p of [...this.entries.keys()]) if (p !== "/" && (p === path || isInside(p, path))) this.entries.delete(p);
    this.onChange?.();
  }
  private move(from: string, to: string) {
    for (const [p, entry] of [...this.entries]) {
      if (p !== from && !isInside(p, from)) continue;
      this.entries.delete(p);
      this.entries.set(to + p.slice(from.length), entry);
    }
    this.onChange?.();
  }

  // ---------- For the vault ----------

  async list(folder: string): Promise<StorageEntry[]> {
    if (this.entries.get(folder) !== null) throw new StorageError("not-found", folder);
    return [...this.entries.keys()].filter((p) => p !== "/" && parentPath(p) === folder).map((p) => this.entry(p)!);
  }
  async stat(path: string): Promise<StorageEntry | null> {
    return this.entry(path);
  }
  async read(path: string): Promise<Data> {
    return this.file(path).data.slice();
  }
  async write(path: string, data: Data, { mode, unchangedSince }: WriteOptions = {}): Promise<FileStat> {
    const there = this.entries.get(path);
    if (there === null || (there && mode === "create")) throw new StorageError("exists", path);
    if (!there && mode === "replace") throw new StorageError("not-found", path);
    if (unchangedSince && (there?.mtime !== unchangedSince.mtime || there.size !== unchangedSince.size)) throw new StorageError("changed", path);
    if (this.entries.get(parentPath(path)) !== null) throw new StorageError("not-found", parentPath(path));
    return this.put(path, data.slice());
  }
  async mkdir(path: string) {
    for (let p = path; p !== "/"; p = parentPath(p)) if (this.entries.get(p)) throw new StorageError("exists", p);
    this.addFolder(path);
  }
  async rename(from: string, to: string) {
    if (!this.entries.has(from)) throw new StorageError("not-found", from);
    if (this.entries.has(to)) throw new StorageError("exists", to);
    if (this.entries.get(parentPath(to)) !== null) throw new StorageError("not-found", parentPath(to));
    this.move(from, to);
  }
  async remove(path: string) {
    if (!this.entries.has(path)) throw new StorageError("not-found", path);
    this.drop(path);
  }
  async trash(path: string) {
    if (!this.entries.has(path)) throw new StorageError("not-found", path);
    this.addFolder(TRASH);
    let to = join(TRASH, nameOf(path));
    for (let i = 2; this.entries.has(to); i++) to = join(TRASH, `${i} ${nameOf(path)}`);
    this.move(path, to);
  }
  watch(onChange: (paths: string[] | null) => void): () => void {
    this.watchers.add(onChange);
    return () => this.watchers.delete(onChange);
  }

  private file(path: string): MemoryFile {
    const file = this.entries.get(path);
    if (!file) throw new StorageError("not-found", path);
    return file;
  }
  private entry(path: string): StorageEntry | null {
    const file = this.entries.get(path);
    return file === undefined ? null : file ? { path, type: "file", ...stat(file) } : { path, type: "folder" };
  }
}

const stat = ({ ctime, mtime, size }: MemoryFile): FileStat => ({ ctime, mtime, size });

const sameData = (a: Data, b: Data) => a.length === b.length && a.every((byte, i) => byte === b[i]);

/** Text as it is, so that notes take little space, and anything else in Base64 */
function encodeData(data: Data): string | { base64: string } {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data);
  } catch {
    return { base64: btoa(Array.from(data, (byte) => String.fromCharCode(byte)).join("")) };
  }
}
function decodeData(content: string | { base64: string }): Data {
  return typeof content === "string" ? encodeText(content) : Uint8Array.from(atob(content.base64), (c) => c.charCodeAt(0));
}
