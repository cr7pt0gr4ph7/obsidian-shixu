// The vault and its metadata on a storage that takes time and that other programs change as well
import { describe, expect, it } from "vitest";
import type { TAbstractFile, TFile } from "#obsidian-browser/vault/files";
import { FileManager } from "#obsidian-browser/vault/fileManager";
import { MemoryStorage } from "#obsidian-browser/vault/memory";
import { MetadataCache } from "#obsidian-browser/vault/metadataCache";
import type { WriteOptions } from "#obsidian-browser/vault/storage";
import { Vault } from "#obsidian-browser/vault/vault";

const later = (ms = 1) => new Promise((r) => setTimeout(r, ms));

/** Answers later, as a disk does; `beforeWrite` runs between the vault's decision to write and the write */
class SlowStorage extends MemoryStorage {
  beforeWrite: (() => void) | null = null;
  async list(folder: string) {
    await later();
    return super.list(folder);
  }
  async stat(path: string) {
    await later();
    return super.stat(path);
  }
  async read(path: string) {
    await later();
    return super.read(path);
  }
  async write(path: string, data: Uint8Array<ArrayBuffer>, options?: WriteOptions) {
    await later();
    const run = this.beforeWrite;
    this.beforeWrite = null;
    run?.();
    return super.write(path, data, options);
  }
}

async function open(files: Record<string, string>) {
  const storage = new SlowStorage(files);
  const vault = new Vault(storage);
  await vault.load();
  const events: string[] = [];
  for (const name of ["create", "modify", "delete"]) vault.on(name, (f: TAbstractFile) => events.push(`${name} ${f.path}`));
  vault.on("rename", (f: TAbstractFile, old: string) => events.push(`rename ${old} → ${f.path}`));
  const paths = () => vault.getAllLoadedFiles().map((f) => f.path).sort();
  /** The vault has dealt with everything it was told before */
  const idle = () => vault.inTurn(async () => {});
  const file = (path: string) => vault.getFileByPath(path) as TFile;
  return { storage, vault, events, paths, idle, file };
}

describe("reading and changing files", () => {
  it("lists files and folders, but not hidden ones", async () => {
    const { paths, file } = await open({ "Home.md": "a", "Work/Plan.md": "b", ".obsidian/app.json": "{}", "Work/.hidden/x.md": "" });
    expect(paths()).toEqual(["/", "Home.md", "Work", "Work/Plan.md"]);
    expect(file("Work/Plan.md")).toMatchObject({ name: "Plan.md", basename: "Plan", extension: "md", stat: { size: 1 } });
    expect(file("Work/Plan.md").parent?.path).toBe("Work");
  });

  it("creates, changes, renames and deletes files, each with one event", async () => {
    const { storage, vault, events, file, paths, idle } = await open({ "Home.md": "a" });
    await vault.createFolder("New/Deep");
    const f = await vault.create("New/Deep/Note.md", "one");
    await vault.modify(f, "two");
    expect(await vault.read(f)).toBe("two");
    await vault.rename(vault.getAbstractFileByPath("New")!, "Old");
    expect(file("Old/Deep/Note.md")).toBe(f);
    await vault.delete(vault.getAbstractFileByPath("Old")!);
    // A storage may report the vault's own changes, too
    storage.report(["Old/Deep/Note.md", "Home.md"]);
    await idle();
    expect(paths()).toEqual(["/", "Home.md"]);
    expect(storage.paths).toEqual(["Home.md"]);
    expect(events).toEqual([
      "create New",
      "create New/Deep",
      "create New/Deep/Note.md",
      "modify New/Deep/Note.md",
      "rename New → Old",
      "rename New/Deep → Old/Deep",
      "rename New/Deep/Note.md → Old/Deep/Note.md",
      "delete Old/Deep/Note.md",
      "delete Old/Deep",
      "delete Old",
    ]);
  });

  it("keeps what is in the trash", async () => {
    const { storage, vault, file, paths } = await open({ "A/Home.md": "a", "Home.md": "b" });
    await vault.trash(file("A/Home.md"));
    await vault.trash(file("Home.md"));
    expect(paths()).toEqual(["/", "A"]);
    expect([storage.text(".trash/Home.md"), storage.text(".trash/2 Home.md")]).toEqual(["a", "b"]);
  });

  it("refuses to overwrite a file, also one that another program just made", async () => {
    const { storage, vault, file } = await open({ "Home.md": "a", "Work.md": "b" });
    await expect(vault.create("Home.md", "")).rejects.toThrow("File already exists.");
    await expect(vault.rename(file("Work.md"), "Home.md")).rejects.toThrow("Destination file already exists!");
    storage.beforeWrite = () => storage.put("New.md", "theirs");
    await expect(vault.create("New.md", "ours")).rejects.toThrow("File already exists.");
    expect(storage.text("New.md")).toBe("theirs");
    await expect(vault.create("Nowhere/New.md", "")).rejects.toThrow("Parent folder does not exist");
  });

  it("runs changes made at once one after the other", async () => {
    const { storage, vault, file } = await open({ "Home.md": "" });
    await Promise.all(["a", "b", "c"].map((x) => vault.process(file("Home.md"), (text) => text + x)));
    expect(storage.text("Home.md")).toBe("abc");
    const [renamed] = await Promise.all([vault.rename(file("Home.md"), "New.md"), vault.append(file("Home.md"), "d")]);
    expect(renamed).toBeUndefined();
    expect(storage.text("New.md")).toBe("abcd");
  });
});

describe("changes by other programs", () => {
  it("tells of files that were added, changed and deleted, and of nothing else", async () => {
    const { storage, events, file, paths, idle } = await open({ "Home.md": "a", "Gone/x.md": "", "Same.md": "" });
    storage.change({ "Home.md": "b", "New/Note.md": "n", Gone: null });
    storage.report(["Same.md"]);
    await idle();
    expect(events.sort()).toEqual(["create New", "create New/Note.md", "delete Gone", "delete Gone/x.md", "modify Home.md"]);
    expect(paths()).toEqual(["/", "Home.md", "New", "New/Note.md", "Same.md"]);
    expect(file("Home.md").stat.size).toBe(1);
  });

  it("looks everywhere when the storage can't tell what changed", async () => {
    const { storage, events, idle } = await open({ "Home.md": "a", "Work/Old.md": "" });
    storage.put("Work/New.md", "n");
    await storage.remove("Work/Old.md");
    storage.report(null);
    await idle();
    expect(events.sort()).toEqual(["create Work/New.md", "delete Work/Old.md"]);
  });

  it("applies a change to what another program wrote in the meantime", async () => {
    const { storage, vault, file } = await open({ "Home.md": "a", ".obsidian/data.json": "1" });
    storage.beforeWrite = () => storage.change({ "Home.md": "theirs" });
    expect(await vault.process(file("Home.md"), (text) => `${text} and ours`)).toBe("theirs and ours");
    storage.beforeWrite = () => storage.change({ ".obsidian/data.json": "22" });
    await vault.adapter.process(".obsidian/data.json", (text) => `${text}3`);
    expect([storage.text("Home.md"), storage.text(".obsidian/data.json")]).toEqual(["theirs and ours", "223"]);
  });

  it("stops listening when the vault is closed", async () => {
    const { storage, vault, events, idle } = await open({ "Home.md": "a" });
    vault.unload();
    storage.change({ "Home.md": "b" });
    await idle();
    expect(events).toEqual([]);
  });
});

describe("the adapter", () => {
  it("reaches hidden files, and shows other changes in the vault", async () => {
    const { vault, events } = await open({ "Home.md": "a" });
    const { adapter } = vault;
    await adapter.mkdir(".obsidian/plugins/x");
    await adapter.write(".obsidian/plugins/x/data.json", "{}");
    expect(await adapter.list(".obsidian/plugins/x")).toEqual({ files: [".obsidian/plugins/x/data.json"], folders: [] });
    await expect(adapter.rmdir(".obsidian/plugins", false)).rejects.toThrow("not empty");
    await adapter.rmdir(".obsidian/plugins", true);
    expect(await adapter.exists(".obsidian/plugins/x/data.json")).toBe(false);
    expect(events).toEqual([]);
    await adapter.write("Home.md", "b");
    await adapter.rename("Home.md", ".hidden.md");
    await adapter.rename(".hidden.md", "Back.md");
    expect(events).toEqual(["modify Home.md", "delete Home.md", "create Back.md"]);
  });
});

describe("metadata", () => {
  async function openCache(files: Record<string, string>) {
    const v = await open(files);
    const cache = new MetadataCache(v.vault);
    await cache.load();
    return { ...v, cache };
  }

  it("reads properties, headings, links, tags, block ids and list items", async () => {
    const { cache } = await openCache({
      "Home.md": "---\nlabels: [a, b]\n---\n# Head\n- [x] done #tag/sub ^id1\n  - [ ] open [[Work#Part|w]]\n\n```\n# no heading #no\n```\n",
    });
    const c = cache.getCache("Home.md")!;
    expect(c.frontmatter).toEqual({ labels: ["a", "b"] });
    expect(c.headings?.map((h) => [h.level, h.heading, h.position.start.line])).toEqual([[1, "Head", 3]]);
    expect(c.links?.map((l) => [l.link, l.displayText])).toEqual([["Work#Part", "w"]]);
    expect(c.tags?.map((t) => t.tag)).toEqual(["#tag/sub"]);
    expect(Object.keys(c.blocks ?? {})).toEqual(["id1"]);
    expect(c.listItems?.map((i) => [i.task, i.parent])).toEqual([
      ["x", -4],
      [" ", 4],
    ]);
  });

  it("follows changes, and ends with the newest text", async () => {
    const { vault, storage, cache, file } = await openCache({ "Home.md": "# One" });
    const seen: string[] = [];
    cache.on("changed", (_f: TFile, text: string) => seen.push(text));
    // The first read takes longer than the second
    const read = storage.read.bind(storage);
    let first = true;
    storage.read = async (path) => {
      const data = await read(path);
      if (first) {
        first = false;
        await later(20);
      }
      return data;
    };
    await vault.modify(file("Home.md"), "# Two");
    await later(5);
    await vault.modify(file("Home.md"), "# Three");
    await later(40);
    expect(seen).toEqual(["# Three"]);
    expect(cache.getCache("Home.md")?.headings?.[0].heading).toBe("Three");
  });

  it("finds notes by link, and renames the links with a note", async () => {
    const { vault, storage, cache, file } = await openCache({ "Home.md": "[[plan]] [[Work/Plan#A|x]] [[Other]]", "Work/Plan.md": "", "Work/Deep/Plan.md": "", "Dr. Who.md": "" });
    expect(cache.getFirstLinkpathDest("plan", "Home.md")?.path).toBe("Work/Plan.md");
    expect(cache.getFirstLinkpathDest("Dr. Who", "Home.md")?.path).toBe("Dr. Who.md");
    expect(cache.getFirstLinkpathDest("Nope", "Home.md")).toBeNull();
    expect(cache.fileToLinktext(file("Work/Plan.md"), "")).toBe("Work/Plan");
    await new FileManager({ vault, metadataCache: cache }).renameFile(file("Work/Plan.md"), "Work/Goal.md");
    expect(storage.text("Home.md")).toBe("[[Goal]] [[Work/Goal#A|x]] [[Other]]");
  });
});
