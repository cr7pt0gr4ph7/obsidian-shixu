// What Chromium has beyond the standard library's types: files of a folder on disk
type FolderPermission = { mode?: "read" | "readwrite" };

interface FileSystemHandle {
  queryPermission(descriptor?: FolderPermission): Promise<PermissionState>;
  requestPermission(descriptor?: FolderPermission): Promise<PermissionState>;
}

interface FileSystemFileHandle {
  /** Moves the file, and replaces what is there without asking */
  move(name: string): Promise<void>;
  move(folder: FileSystemDirectoryHandle, name: string): Promise<void>;
}

interface FileSystemChangeRecord {
  readonly type: "appeared" | "disappeared" | "errored" | "modified" | "moved" | "unknown";
  readonly relativePathComponents: readonly string[] | null;
  readonly relativePathMovedFrom: readonly string[] | null;
}

declare class FileSystemObserver {
  constructor(callback: (records: FileSystemChangeRecord[]) => void);
  observe(handle: FileSystemHandle, options?: { recursive?: boolean }): Promise<void>;
  disconnect(): void;
}

interface Window {
  showDirectoryPicker?(options?: { id?: string; mode?: "read" | "readwrite" }): Promise<FileSystemDirectoryHandle>;
}
