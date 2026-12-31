// The files of a vault that is only to be looked at, or whose first change matters
import { StorageError, type VaultStorage, type WriteOptions } from "@quiet-tasks/obsidian-browser/vault/storage";

export class GuardedStorage implements VaultStorage {
  /** Called before the first change; the change waits for it, and is not made if it fails */
  beforeFirstChange: (() => Promise<void>) | null = null;
  private first: Promise<void> | null = null;

  constructor(
    private readonly files: VaultStorage,
    /** Can be turned on later, when the vault turns out to be one that must not be changed */
    public readOnly: boolean
  ) {}

  private async allow(path: string) {
    if (this.readOnly) throw new StorageError("denied", path, `The vault is read-only: ${path}`);
    const before = this.beforeFirstChange;
    if (!before) return;
    this.first ??= before().then(
      () => void (this.beforeFirstChange = null),
      (e) => {
        this.first = null;
        throw e;
      }
    );
    await this.first;
  }

  list(folder: string) {
    return this.files.list(folder);
  }
  stat(path: string) {
    return this.files.stat(path);
  }
  read(path: string) {
    return this.files.read(path);
  }
  watch(onChange: (paths: string[] | null) => void) {
    return this.files.watch(onChange);
  }
  async write(path: string, data: Uint8Array<ArrayBuffer>, options?: WriteOptions) {
    await this.allow(path);
    return this.files.write(path, data, options);
  }
  async mkdir(path: string) {
    await this.allow(path);
    await this.files.mkdir(path);
  }
  async rename(from: string, to: string) {
    await this.allow(from);
    await this.files.rename(from, to);
  }
  async remove(path: string) {
    await this.allow(path);
    await this.files.remove(path);
  }
  async trash(path: string) {
    await this.allow(path);
    await this.files.trash(path);
  }
}
