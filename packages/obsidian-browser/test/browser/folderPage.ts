// Runs in the browser, for test/storage.test.ts: the cases on folders in the browser's own file system, which have the same
// functions as folders on disk
import { FolderStorage } from "#obsidian-browser/vault/folder";
import { StorageError, type FileStat } from "#obsidian-browser/vault/storage";
import { Vault } from "#obsidian-browser/vault/vault";
import { OUTSIDE_CASES, STORAGE_CASES, type Disk } from "../storageCases";

type Folder = FileSystemDirectoryHandle;

function diskIn(root: Folder): Disk {
  const folderOf = async (path: string, create = false) => {
    let folder = root;
    for (const name of path.split("/").slice(0, -1)) folder = await folder.getDirectoryHandle(name, { create });
    return folder;
  };
  const nameOf = (path: string) => path.split("/").pop()!;
  return {
    async put(path, text) {
      const file = await (await folderOf(path, true)).getFileHandle(nameOf(path), { create: true });
      // Two changes in the same millisecond look the same if the size is the same, too
      await new Promise((r) => setTimeout(r, 3));
      const writer = await file.createWritable();
      await writer.write(text);
      await writer.close();
    },
    async drop(path) {
      await (await folderOf(path)).removeEntry(nameOf(path), { recursive: true });
    },
    async text(path) {
      try {
        return await (await (await (await folderOf(path)).getFileHandle(nameOf(path))).getFile()).text();
      } catch {
        return null;
      }
    },
  };
}

let made = 0;
async function makeFolder(): Promise<Folder> {
  const top = await navigator.storage.getDirectory();
  return top.getDirectoryHandle(`vault-${Date.now()}-${made++}`, { create: true });
}

const bytes = (text: string) => new TextEncoder().encode(text);
const codeOf = (work: Promise<unknown>) => work.then(() => "done", (e: unknown) => (e instanceof StorageError ? `${e.code} ${e.message}` : String(e)));

const folderCases: Record<string, () => Promise<unknown>> = {
  /** Another program writes after the storage looked at the file, right before the browser exchanges it */
  async lateChange() {
    const root = await makeFolder();
    const [storage, disk] = [new FolderStorage(root), diskIn(root)];
    await storage.write("A.md", bytes("a"));
    const before = await storage.stat("A.md");
    const { getFile, createWritable } = FileSystemFileHandle.prototype;
    // The writer keeps other pages out of the file, so the change of another program is only pretended here.
    // test/browser/realFolder.mjs makes a real one
    FileSystemFileHandle.prototype.createWritable = function (options) {
      FileSystemFileHandle.prototype.getFile = async () => new File(["theirs"], "A.md", { lastModified: Date.now() + 1000 });
      return createWritable.call(this, options);
    };
    const result = await codeOf(storage.write("A.md", bytes("mine"), { mode: "replace", unchangedSince: before as FileStat }));
    Object.assign(FileSystemFileHandle.prototype, { getFile, createWritable });
    return [result.split(" ")[0], await disk.text("A.md")];
  },
  /** The write itself fails, e.g. because the disk is full */
  async failedWrite() {
    const root = await makeFolder();
    const [storage, disk] = [new FolderStorage(root), diskIn(root)];
    await storage.write("Old.md", bytes("old"));
    const { createWritable } = FileSystemFileHandle.prototype;
    FileSystemFileHandle.prototype.createWritable = async function (options) {
      const writer = await createWritable.call(this, options);
      writer.write = () => Promise.reject(new DOMException("Full", "QuotaExceededError"));
      return writer;
    };
    const results = [await codeOf(storage.write("Old.md", bytes("new"))), await codeOf(storage.write("New.md", bytes("new")))];
    FileSystemFileHandle.prototype.createWritable = createWritable;
    const names: string[] = [];
    for await (const name of root.keys()) names.push(name);
    return [results.map((r) => r.split(" ")[0]), await disk.text("Old.md"), names, storage.changing];
  },
  /** With the folder gone, nothing is empty or deleted: everything fails */
  async goneFolder() {
    const root = await makeFolder();
    const disk = diskIn(root);
    await disk.put("Home.md", "home");
    await disk.put("Work/Plan.md", "plan");
    const storage = new FolderStorage(root);
    const why: string[] = [];
    storage.onUnavailable = (w) => why.push(w);
    const vault = new Vault(storage, "Test");
    await vault.load();
    const { removeEntry } = FileSystemDirectoryHandle.prototype;
    await removeEntry.call(await navigator.storage.getDirectory(), root.name, { recursive: true });
    await new Promise((r) => setTimeout(r, 300));
    const results = await Promise.all([
      codeOf(storage.stat("Home.md")),
      codeOf(storage.list("/")),
      codeOf(storage.list("Work")),
      codeOf(storage.read("Home.md")),
      codeOf(storage.write("Home.md", bytes("x"))),
      codeOf(storage.mkdir("New")),
    ]);
    return [results, [...new Set(why)], vault.getFiles().map((f) => f.path).sort()];
  },
  async withdrawnPermission() {
    const root = await makeFolder();
    await diskIn(root).put("Home.md", "home");
    const storage = new FolderStorage(root);
    const vault = new Vault(storage, "Test");
    await vault.load();
    const refuse = () => Promise.reject(new DOMException("No", "NotAllowedError"));
    Object.assign(root, { queryPermission: async () => "prompt", getFileHandle: refuse, getDirectoryHandle: refuse });
    storage.watch(() => {});
    const results = [await codeOf(storage.stat("Home.md")), await codeOf(storage.read("Home.md")), String(await storage.check())];
    return [results, vault.getFiles().map((f) => f.path)];
  },
  /** Names as macOS writes them: with accents as letters of their own, and a narrow space in screenshots */
  async otherForms() {
    const root = await makeFolder();
    const disk = diskIn(root);
    const [folder, file] = ["Bu\u0308ro", "Gru\u0308n\u202f1.md"];
    await disk.put(`${folder}/${file}`, "old");
    const storage = new FolderStorage(root);
    const vault = new Vault(storage, "Test");
    await vault.load();
    const listed = vault.getFiles().map((f) => f.path);
    const note = vault.getFileByPath("B\u00fcro/Gr\u00fcn 1.md")!;
    await vault.modify(note, "new");
    await vault.create("B\u00fcro/Other.md", "other");
    const kept = await disk.text(`${folder}/${file}`);
    await vault.rename(note, "B\u00fcro/Blue.md");
    const names = async (of: Folder) => {
      const found: string[] = [];
      for await (const name of of.keys()) found.push(name);
      return found.sort();
    };
    const inside = await names(await root.getDirectoryHandle(folder));
    await vault.trash(vault.getFolderByPath("B\u00fcro")!);
    return [listed, kept, inside, await names(root)];
  },
  /** Changing only upper and lower case takes two moves; if the second fails, the note has its old name again */
  async failedCaseChange() {
    const root = await makeFolder();
    const [storage, disk] = [new FolderStorage(root), diskIn(root)];
    await disk.put("note.md", "text");
    // As on Windows, where both names are the same file
    Object.assign(storage, { isTaken: async (path: string) => path === "Note.md", isSpelled: async () => false });
    const { move } = FileSystemFileHandle.prototype;
    FileSystemFileHandle.prototype.move = function (this: FileSystemFileHandle, ...args: [any, any]) {
      return args[1] === "Note.md" ? Promise.reject(new DOMException("In use", "NoModificationAllowedError")) : move.apply(this, args);
    } as typeof move;
    const result = await codeOf(storage.rename("note.md", "Note.md"));
    FileSystemFileHandle.prototype.move = move;
    return [result.split(" ")[0], await disk.text("note.md")];
  },
  /** Paths that lead elsewhere */
  async refusedNames() {
    const root = await makeFolder();
    const storage = new FolderStorage(root);
    const results: string[] = [];
    for (const name of ["..", "x/../y.md", "./y.md", "x//y.md", "/"]) results.push((await codeOf(storage.write(name, bytes("x")))).split(" ")[0]);
    const names: string[] = [];
    for await (const name of root.keys()) names.push(name);
    return [results, names];
  },
};

Object.assign(globalThis, {
  async runCase(name: string) {
    const root = await makeFolder();
    await (STORAGE_CASES[name] ?? OUTSIDE_CASES[name])(new FolderStorage(root), diskIn(root));
  },
  FolderStorage,
  STORAGE_CASES,
  OUTSIDE_CASES,
  diskIn,
  runFolderCase: (name: string) => folderCases[name](),
});
