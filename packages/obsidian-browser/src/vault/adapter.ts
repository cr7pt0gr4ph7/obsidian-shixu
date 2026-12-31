// Direct access to the files by path, hidden ones included (`vault.adapter`). Changes of files that the vault lists show
// up in the vault at once
import { normalizePath } from "../util";
import { isHidden } from "./path";
import { encodeText, StorageError, type FileStat } from "./storage";
import type { Vault } from "./vault";

export class DataAdapter {
  /**
   * What was read or written last by path, null if reading failed. Files are read, changed and written as a whole here,
   * so a write is only right for the text that was read
   */
  private texts = new Map<string, string | null>();

  constructor(private vault: Vault) {}
  private get storage() {
    return this.vault.storage;
  }

  getName(): string {
    return this.vault.getName();
  }
  async exists(path: string): Promise<boolean> {
    const p = normalizePath(path);
    try {
      return !!(await this.storage.stat(p));
    } catch (e) {
      this.texts.set(p, null);
      throw e;
    }
  }
  async stat(path: string): Promise<(FileStat & { type: "file" | "folder" }) | null> {
    const s = await this.storage.stat(normalizePath(path));
    if (!s) return null;
    return s.type === "file" ? { type: s.type, ctime: s.ctime, mtime: s.mtime, size: s.size } : { type: s.type, ctime: 0, mtime: 0, size: 0 };
  }
  async list(path: string): Promise<{ files: string[]; folders: string[] }> {
    const entries = await this.storage.list(normalizePath(path));
    const paths = (type: "file" | "folder") => entries.filter((e) => e.type === type).map((e) => e.path);
    return { files: paths("file"), folders: paths("folder") };
  }
  async read(path: string): Promise<string> {
    const p = normalizePath(path);
    try {
      const text = await this.vault.readText(p);
      this.texts.set(p, text);
      return text;
    } catch (e) {
      this.texts.set(p, null);
      throw e;
    }
  }
  async readBinary(path: string): Promise<ArrayBuffer> {
    return (await this.storage.read(normalizePath(path))).buffer;
  }
  // @tg: implements:: [[decisions#Text replaces only the text it came from]]
  async write(path: string, data: string) {
    const p = normalizePath(path);
    const known = this.texts.get(p);
    if (!(await this.storage.stat(p))) {
      await this.put(p, encodeText(data), "create");
      this.texts.set(p, data);
      return;
    }
    // Refused until the file is read again
    await this.vault.processPath(
      () => p,
      (now) => {
        if (known === null) throw new StorageError("denied", p, `Not replaced, because it could not be read: ${p}`);
        if (known !== undefined && known !== now && now !== data) throw new StorageError("changed", p);
        return data;
      }
    );
    this.texts.set(p, data);
  }
  async writeBinary(path: string, data: ArrayBuffer) {
    await this.put(normalizePath(path), new Uint8Array(data));
  }
  async append(path: string, data: string) {
    await this.process(path, (text) => text + data);
  }
  async process(path: string, change: (data: string) => string): Promise<string> {
    const p = normalizePath(path);
    return this.vault.processPath(() => p, change);
  }
  async mkdir(path: string) {
    const p = normalizePath(path);
    await this.vault.inTurn(async () => {
      await this.storage.mkdir(p);
      if (!isHidden(p)) this.vault.addFolder(p);
    });
  }
  async remove(path: string) {
    const p = normalizePath(path);
    await this.vault.inTurn(async () => {
      await this.storage.remove(p);
      this.texts.delete(p);
      this.vault.removed(p);
    });
  }
  async rmdir(path: string, recursive: boolean) {
    const { files, folders } = await this.list(path);
    if (!recursive && files.length + folders.length) throw new StorageError("exists", path, `The folder is not empty: ${path}`);
    await this.remove(path);
  }
  /** Moves the file to where the storage keeps deleted files; whether it could */
  async trashSystem(path: string): Promise<boolean> {
    await this.trashLocal(path);
    return true;
  }
  async trashLocal(path: string) {
    const p = normalizePath(path);
    await this.vault.inTurn(async () => {
      await this.storage.trash(p);
      this.vault.removed(p);
    });
  }
  async rename(from: string, to: string) {
    const [a, b] = [normalizePath(from), normalizePath(to)];
    await this.vault.inTurn(() => this.vault.move(a, b));
    this.texts.delete(a);
    this.texts.delete(b);
  }
  async copy(from: string, to: string) {
    const [a, b] = [normalizePath(from), normalizePath(to)];
    await this.vault.inTurn(async () => this.vault.wrote(b, await this.storage.write(b, await this.storage.read(a), { mode: "create" })));
  }

  private put(path: string, data: Uint8Array<ArrayBuffer>, mode?: "create") {
    return this.vault.inTurn(async () => this.vault.wrote(path, await this.storage.write(path, data, { mode })));
  }
}

