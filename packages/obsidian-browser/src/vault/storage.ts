// Where the files of a vault are. The vault keeps a list of them and reads and writes them only through this interface,
// so it works the same on files in memory, in a folder on disk or on a server

export interface FileStat {
  ctime: number;
  mtime: number;
  size: number;
}

export type StorageEntry = { path: string; type: "folder" } | ({ path: string; type: "file" } & FileStat);

export interface WriteOptions {
  /**
   * `create`: only if there is nothing at the path, `replace`: only if the file is there; without it either. So a new
   * note never overwrites one that another program made in the meantime
   */
  mode?: "create" | "replace";
  /** Only if the file still is as it was at this point, else fail with `changed` */
  unchangedSince?: FileStat;
}

/**
 * Why the storage did not do what it was asked for. `denied`: it never will. `failed`: it may later, e.g. when another
 * program no longer uses the file. `unavailable`: nothing can be reached, so no file counts as deleted
 */
export type StorageErrorCode = "not-found" | "exists" | "changed" | "denied" | "failed" | "unavailable";

export class StorageError extends Error {
  constructor(
    readonly code: StorageErrorCode,
    readonly path: string,
    message = `${code}: ${path}`
  ) {
    super(message);
    this.name = "StorageError";
  }
}

/**
 * All paths are relative to the root of the vault, which is "/", with `/` between the names and none at the ends. They
 * include those of hidden files and folders, whose names start with a dot. What fails, fails with a `StorageError` where
 * one of its codes says why.
 *
 * The files may be changed by others at any time. So the storage checks its conditions itself, at the moment it writes,
 * instead of trusting what the vault found before.
 */
export interface VaultStorage {
  /** The files and folders directly in a folder */
  list(folder: string): Promise<StorageEntry[]>;
  /** What is at a path, or null */
  stat(path: string): Promise<StorageEntry | null>;
  read(path: string): Promise<Uint8Array<ArrayBuffer>>;
  /** Writes a file in a folder that is there, and returns its new state, by which `watch` recognizes this change */
  write(path: string, data: Uint8Array<ArrayBuffer>, options?: WriteOptions): Promise<FileStat>;
  /** Makes a folder and those above it; one that is there already is fine */
  mkdir(path: string): Promise<void>;
  /** Moves a file, or a folder with everything in it. Fails with `exists` if there is something at `to` */
  rename(from: string, to: string): Promise<void>;
  /** Deletes a file, or a folder with everything in it, for good */
  remove(path: string): Promise<void>;
  /** Deletes a file or folder so that the user can get it back */
  trash(path: string): Promise<void>;
  /**
   * Calls `onChange` with the paths where something may have changed, or with null if it can't tell where. It may name
   * paths that did not change, and those the vault wrote itself: the vault looks what is there now. Returns a function
   * that ends the watching. A storage that nobody else changes needs not call it
   */
  watch(onChange: (paths: string[] | null) => void): () => void;
}

export const encodeText = (text: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(text);
export const decodeText = (data: Uint8Array): string => new TextDecoder().decode(data);
