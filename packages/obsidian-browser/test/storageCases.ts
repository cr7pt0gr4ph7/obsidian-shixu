// What every storage of a vault has to do. Each case gets an empty storage and `disk`, another program with access to the
// same files. test/storage.test.ts runs them for the memory in Node and for a folder in the browser
import { StorageError, type VaultStorage } from "#obsidian-browser/vault/storage";

export interface Disk {
  /** Writes a file, with the folders above it */
  put(path: string, text: string): Promise<void>;
  drop(path: string): Promise<void>;
  text(path: string): Promise<string | null>;
}
export type StorageCase = (storage: VaultStorage, disk: Disk) => Promise<void>;

const bytes = (text: string) => new TextEncoder().encode(text);
const read = async (storage: VaultStorage, path: string) => new TextDecoder("utf-8", { ignoreBOM: true }).decode(await storage.read(path));

function equal(actual: unknown, expected: unknown, what = "") {
  const [a, b] = [JSON.stringify(actual), JSON.stringify(expected)];
  if (a !== b) throw new Error(`${what}: expected ${b}, got ${a}`);
}
async function fails(work: Promise<unknown>, code: string, path?: string) {
  const error = await work.then(() => null, (e: unknown) => e);
  if (!(error instanceof StorageError)) throw new Error(`Expected a StorageError "${code}", got ${String(error)}`);
  equal(error.code, code, "error");
  if (path) equal(error.path, path, "error path");
}
const paths = async (storage: VaultStorage, folder: string) => (await storage.list(folder)).map((e) => e.path).sort();
async function until(test: () => boolean) {
  for (let i = 0; i < 200 && !test(); i++) await new Promise((r) => setTimeout(r, 10));
  if (!test()) throw new Error("It did not happen in time");
}
const stat = async (storage: VaultStorage, path: string) => {
  const entry = await storage.stat(path);
  if (entry?.type !== "file") throw new Error(`No file: ${path}`);
  return { ctime: entry.ctime, mtime: entry.mtime, size: entry.size };
};

export const STORAGE_CASES: Record<string, StorageCase> = {
  "lists files and folders, hidden ones included": async (storage, disk) => {
    await disk.put("Home.md", "home");
    await disk.put("Work/Plan.md", "");
    await disk.put(".obsidian/app.json", "{}");
    equal(await paths(storage, "/"), [".obsidian", "Home.md", "Work"]);
    equal(await paths(storage, "Work"), ["Work/Plan.md"]);
    equal((await storage.list("/")).find((e) => e.path === "Work"), { path: "Work", type: "folder" });
    const home = (await storage.list("/")).find((e) => e.path === "Home.md");
    equal(home, await storage.stat("Home.md"));
    equal(home?.type === "file" && home.size, 4);
    await fails(storage.list("Nope"), "not-found");
    await fails(storage.list("Home.md"), "not-found");
  },
  "tells what is at a path": async (storage, disk) => {
    await disk.put("Work/Plan.md", "x");
    equal(await storage.stat("/"), { path: "/", type: "folder" });
    equal(await storage.stat("Work"), { path: "Work", type: "folder" });
    equal(await storage.stat("Nope.md"), null);
    equal(await storage.stat("Nope/Deep.md"), null);
    equal(await storage.stat("Work/Plan.md/Deep.md"), null);
    equal(await storage.stat("work/plan.md"), null, "another spelling");
  },
  "reads and writes bytes as they are": async (storage, disk) => {
    const data = new Uint8Array([0xef, 0xbb, 0xbf, 0, 255, 13, 10, 200]);
    const written = await storage.write("Grüße 🎉.bin", data);
    equal([...(await storage.read("Grüße 🎉.bin"))], [...data]);
    equal(written, await stat(storage, "Grüße 🎉.bin"));
    await storage.write("Grüße 🎉.bin", bytes(""));
    equal(await disk.text("Grüße 🎉.bin"), "");
    await fails(storage.read("Nope.md"), "not-found");
    await storage.mkdir("Work");
    await fails(storage.read("Work"), "not-found");
  },
  "writes a new file only with create, and an old one only with replace": async (storage, disk) => {
    await storage.write("A.md", bytes("a"), { mode: "create" });
    await fails(storage.write("A.md", bytes("b"), { mode: "create" }), "exists");
    await fails(storage.write("B.md", bytes("b"), { mode: "replace" }), "not-found");
    equal([await disk.text("A.md"), await disk.text("B.md")], ["a", null]);
    await storage.write("A.md", bytes("b"), { mode: "replace" });
    equal(await disk.text("A.md"), "b");
    await storage.mkdir("Work");
    await fails(storage.write("Work", bytes("x")), "exists");
    await fails(storage.write("Nope/A.md", bytes("x")), "not-found", "Nope");
  },
  "does not write over what another program wrote": async (storage, disk) => {
    await storage.write("A.md", bytes("a"));
    const before = await stat(storage, "A.md");
    await disk.put("A.md", "theirs");
    await fails(storage.write("A.md", bytes("mine"), { mode: "replace", unchangedSince: before }), "changed");
    equal(await disk.text("A.md"), "theirs");
    await storage.write("A.md", bytes("mine"), { mode: "replace", unchangedSince: await stat(storage, "A.md") });
    equal(await disk.text("A.md"), "mine");
    const mine = await stat(storage, "A.md");
    await disk.drop("A.md");
    await fails(storage.write("A.md", bytes("back"), { unchangedSince: mine }), "changed");
    equal(await disk.text("A.md"), null);
  },
  "makes folders with those above them": async (storage, disk) => {
    await storage.mkdir("A/B/C");
    await storage.mkdir("A/B");
    equal(await paths(storage, "A/B"), ["A/B/C"]);
    await disk.put("A/File.md", "x");
    await fails(storage.mkdir("A/File.md/D"), "exists", "A/File.md");
  },
  "renames files and folders, but not onto others": async (storage, disk) => {
    await disk.put("A.md", "a");
    await disk.put("B.md", "b");
    await disk.put("Work/Deep/Plan.md", "plan");
    await disk.put("Work/Note.md", "note");
    await fails(storage.rename("A.md", "B.md"), "exists");
    await fails(storage.rename("A.md", "Work"), "exists");
    await fails(storage.rename("Nope.md", "C.md"), "not-found", "Nope.md");
    await fails(storage.rename("A.md", "Nope/A.md"), "not-found", "Nope");
    equal([await disk.text("A.md"), await disk.text("B.md")], ["a", "b"]);
    await storage.rename("A.md", "Work/A 2.md");
    equal([await disk.text("A.md"), await disk.text("Work/A 2.md")], [null, "a"]);
    await storage.rename("Work", "Job");
    equal(await storage.stat("Work"), null);
    equal([await disk.text("Job/A 2.md"), await disk.text("Job/Deep/Plan.md"), await disk.text("Job/Note.md")], ["a", "plan", "note"]);
  },
  "changes only the case of a name": async (storage) => {
    await storage.write("plan.md", bytes("x"));
    await storage.rename("plan.md", "Plan.md");
    equal(await paths(storage, "/"), ["Plan.md"]);
    equal(await read(storage, "Plan.md"), "x");
  },
  "removes files, and folders with what is in them": async (storage, disk) => {
    await disk.put("A.md", "a");
    await disk.put("Work/Deep/Plan.md", "x");
    await storage.remove("A.md");
    await storage.remove("Work");
    equal(await paths(storage, "/"), []);
    await fails(storage.remove("A.md"), "not-found");
  },
  "keeps every deleted file in the trash": async (storage, disk) => {
    for (const text of ["one", "two", "three"]) {
      await disk.put("Work/Plan.md", text);
      await storage.trash("Work/Plan.md");
    }
    equal([await disk.text(".trash/Plan.md"), await disk.text(".trash/2 Plan.md"), await disk.text(".trash/3 Plan.md")], ["one", "two", "three"]);
    await disk.put("Work/Deep/A.md", "a");
    await storage.trash("Work");
    equal(await disk.text(".trash/Work/Deep/A.md"), "a");
    await fails(storage.trash("Work"), "not-found");
  },
  "tells of its own writes no other state than it returned": async (storage) => {
    const stats: unknown[] = [];
    const stop = storage.watch(() => {});
    for (const text of ["a", "bb", "ccc"]) stats.push([await storage.write("A.md", bytes(text)), await stat(storage, "A.md")]);
    stop();
    for (const [returned, now] of stats as [unknown, unknown][]) equal(returned, now);
  },
};

/** Only for storages that others change without the storage's own doing */
export const OUTSIDE_CASES: Record<string, StorageCase> = {
  "hears of changes by other programs": async (storage, disk) => {
    await disk.put("A.md", "a");
    const heard = new Set<string>();
    const stop = storage.watch((changed) => changed?.forEach((p) => heard.add(p)));
    await new Promise((r) => setTimeout(r, 200));
    await disk.put("A.md", "b");
    await until(() => heard.has("A.md"));
    await disk.put(".obsidian/app.json", "{}");
    await until(() => [...heard].some((p) => p.startsWith(".obsidian")));
    heard.clear();
    await disk.drop("A.md");
    await until(() => heard.has("A.md"));
    stop();
    heard.clear();
    await disk.put("A.md", "c");
    await new Promise((r) => setTimeout(r, 200));
    equal([...heard], []);
  },
};
