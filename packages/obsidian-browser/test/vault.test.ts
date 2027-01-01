// The vault and its metadata on a storage that takes time and that other programs change as well
import { describe, expect, it } from "vitest";
import type { TAbstractFile, TFile } from "#obsidian-browser/vault/files";
import { FileManager } from "#obsidian-browser/vault/fileManager";
import { MemoryStorage } from "#obsidian-browser/vault/memory";
import { MetadataCache } from "#obsidian-browser/vault/metadataCache";
import { StorageError, type WriteOptions } from "#obsidian-browser/vault/storage";
import { inFormOf } from "#obsidian-browser/vault/textForm";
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
    // The cache's first read takes longer than its second. The very first read is that of `modify`, for the form of the file
    const read = storage.read.bind(storage);
    let first = true;
    let reads = 0;
    storage.read = async (path) => {
      const isModify = ++reads === 1;
      const data = await read(path);
      if (first && !isModify) {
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

// @tg: [[decisions#Files keep their form]]
describe("the form of files", () => {
  const bytes = (text: string) => new TextEncoder().encode(text);
  const inForm = (before: string, text: string) => new TextDecoder("utf-8", { ignoreBOM: true }).decode(inFormOf(bytes(before), text, "A.md"));

  it("keeps a byte order mark, line endings and the missing end of the last line", () => {
    expect(inForm("\uFEFFa\r\nb", "a\nc")).toBe("\uFEFFa\r\nc");
    expect(inForm("a\nb\n", "a\nb\nc\n")).toBe("a\nb\nc\n");
    expect(inForm("a\r\nb\r\n", "a\nnew\nb\n")).toBe("a\r\nnew\r\nb\r\n");
  });
  it("leaves the endings of other lines alone where both occur", () => {
    expect(inForm("a\r\nb\nc\r\nd\r\n", "a\nb\nx\nd\n")).toBe("a\r\nb\nx\r\nd\r\n");
  });
  it("refuses to write a file that is not UTF-8", () => {
    expect(() => inFormOf(new Uint8Array([0x61, 0xe9, 0x0a]), "a", "A.md")).toThrow("Not a UTF-8 text file");
  });
  it("is kept by every way to change a file", async () => {
    const { storage, vault, file } = await open({ "A.md": "\uFEFFa\r\nb" });
    const raw = async () => new TextDecoder("utf-8", { ignoreBOM: true }).decode(await storage.read("A.md"));
    await vault.process(file("A.md"), (text) => text.replace("a", "x"));
    expect(await raw()).toBe("\uFEFFx\r\nb");
    await vault.modify(file("A.md"), "y\nb");
    expect(await raw()).toBe("\uFEFFy\r\nb");
  });
});

// @tg: [[decisions#Text replaces only the text it came from]]
describe("replacing a text", () => {
  it("fails if the file has another one, also if it changed at the last moment", async () => {
    const { storage, vault, file } = await open({ "A.md": "one" });
    await expect(vault.replaceText(file("A.md"), "other", "two")).rejects.toMatchObject({ code: "changed", path: "A.md" });
    storage.beforeWrite = () => storage.put("A.md", "theirs");
    await expect(vault.replaceText(file("A.md"), "one", "two")).rejects.toMatchObject({ code: "changed" });
    expect(await vault.read(file("A.md"))).toBe("theirs");
    await vault.replaceText(file("A.md"), "theirs", "two");
    expect(await vault.read(file("A.md"))).toBe("two");
  });
});

// @tg: [[decisions#Links follow a renamed note in every form]]
describe("links to a renamed note", () => {
  async function rename(files: Record<string, string>, from: string, to: string) {
    const t = await open(files);
    const metadataCache = new MetadataCache(t.vault);
    await metadataCache.load();
    const manager = new FileManager({ vault: t.vault, metadataCache });
    const left: string[] = [];
    manager.onLinksLeft = (paths) => left.push(...paths);
    await manager.renameFile(t.vault.getAbstractFileByPath(from)!, to);
    return { ...t, left };
  }

  it("follow it in Markdown links, properties, embeds and canvases, but not in code", async () => {
    const { vault, file, left } = await rename(
      {
        "Lists/Old list.md": "",
        "A.md": "---\nlist: \"[[Old list]]\"\n---\n![[Old list#Part|x]] [y](Lists/Old%20list.md#Part) [z](<Lists/Old list.md>) `[[Old list]]`\n```\n[[Old list]]\n```\n[[Older list]] [w](https://example.org/Old%20list.md)",
        "Lists/B.md": "[b](Old%20list.md)",
        "C.canvas": '{"nodes":[{"file":"Lists/Old list.md"},{"text":"Lists/Old list.md"}]}',
      },
      "Lists/Old list.md",
      "Lists/New (1).md"
    );
    expect(await vault.read(file("A.md"))).toBe(
      "---\nlist: \"[[New (1)]]\"\n---\n![[New (1)#Part|x]] [y](Lists/New%20%281%29.md#Part) [z](<Lists/New (1).md>) `[[Old list]]`\n```\n[[Old list]]\n```\n[[Older list]] [w](https://example.org/Old%20list.md)"
    );
    expect(await vault.read(file("Lists/B.md"))).toBe("[b](New%20%281%29.md)");
    expect(await vault.read(file("C.canvas"))).toBe('{"nodes":[{"file":"Lists/New (1).md"},{"text":"Lists/Old list.md"}]}');
    expect(left).toEqual([]);
  });
  it("are named if their file can't be changed", async () => {
    const storage = new MemoryStorage({ "Old.md": "", "A.md": "[[Old]]" });
    storage.write = async (path) => {
      throw new StorageError("denied", path);
    };
    const vault = new Vault(storage);
    await vault.load();
    const metadataCache = new MetadataCache(vault);
    await metadataCache.load();
    const manager = new FileManager({ vault, metadataCache });
    let left: string[] = [];
    manager.onLinksLeft = (paths) => (left = paths);
    await manager.renameFile(vault.getFileByPath("Old.md")!, "New.md");
    expect(left).toEqual(["A.md"]);
  });
  it("follow it in tables, quoted properties and after code in lists", async () => {
    const lines = ["---", "a: '[[Old]]'", 'b: "[[Old|x]]"', "c: ['[[Old]]', \"[[Old]]\"]", "---", "| [[Old\\|x]] |", "- ```js", "  [[Old]]", "  ```", "[[Old]]", "```x``` is code [[Old]]", "> ```", "> [[Old]]", "after [[Old]]"];
    const { vault, file } = await rename({ "Old.md": "", "A.md": lines.join("\n") }, "Old.md", "It's.md");
    expect((await vault.read(file("A.md"))).split("\n")).toEqual(["---", "a: '[[It''s]]'", 'b: "[[It\'s|x]]"', "c: ['[[It''s]]', \"[[It's]]\"]", "---", "| [[It's\\|x]] |", "- ```js", "  [[Old]]", "  ```", "[[It's]]", "```x``` is code [[It's]]", "> ```", "> [[Old]]", "after [[It's]]"]);
    const back = await rename({ "It's.md": "", "A.md": "---\na: '[[It''s]]'\n---" }, "It's.md", 'Say "hi".md');
    expect(await back.vault.read(back.file("A.md"))).toBe("---\na: '[[Say \"hi\"]]'\n---");
  });
  it("follow all notes of a renamed folder, in the notes inside it too", async () => {
    const { vault, file, left } = await rename(
      {
        "Lists/Work/Plan.md": "[[Tax]] [[Work/Admin/Tax]] [t](Admin/Tax.md) [r](/Lists/Work/Admin/Tax.md) [h](../Home.md) [[Home]]",
        "Lists/Work/Admin/Tax.md": "[p](../Plan.md) [h](../../Home.md)",
        "Lists/Workshop/Tools.md": "",
        "Lists/Home.md": "[[Plan]] [[Lists/Work/Plan#A|x]] [p](Work/Plan.md) [t](Workshop/Tools.md) [[Workshop/Tools]] ![](Work/a%20b.png)",
        "Lists/Work/a b.png": "",
        "Archive/Old.md": "",
        "C.canvas": '{"nodes":[{"file":"Lists/Work/Plan.md"},{"file":"Lists/Workshop/Tools.md"}]}',
      },
      "Lists/Work",
      "Archive/Job"
    );
    expect(await vault.read(file("Lists/Home.md"))).toBe(
      "[[Plan]] [[Archive/Job/Plan#A|x]] [p](../Archive/Job/Plan.md) [t](Workshop/Tools.md) [[Workshop/Tools]] ![](../Archive/Job/a%20b.png)"
    );
    expect(await vault.read(file("Archive/Job/Plan.md"))).toBe(
      "[[Tax]] [[Archive/Job/Admin/Tax]] [t](Admin/Tax.md) [r](/Archive/Job/Admin/Tax.md) [h](../../Lists/Home.md) [[Home]]"
    );
    expect(await vault.read(file("Archive/Job/Admin/Tax.md"))).toBe("[p](../Plan.md) [h](../../../Lists/Home.md)");
    expect(await vault.read(file("C.canvas"))).toBe('{"nodes":[{"file":"Archive/Job/Plan.md"},{"file":"Lists/Workshop/Tools.md"}]}');
    expect(left).toEqual([]);
  });
  it("are left alone and named if they could mean another note", async () => {
    const { vault, file, left } = await rename({ "A/Note.md": "", "B/Note.md": "", "B/x.md": "[[Note]] [[A/Note]]", "C.md": "[[Other]]" }, "A/Note.md", "A/New.md");
    expect(await vault.read(file("B/x.md"))).toBe("[[Note]] [[A/New]]");
    expect(left).toEqual(["B/x.md"]);
  });
});

describe("changes by others that a change of the vault itself comes across", () => {
  // @tg: [[decisions#Outside changes end the undo steps of a file]]
  it("are told, although the list is up to date afterwards", async () => {
    const { storage, vault, file } = await open({ "A.md": "one" });
    const outside: string[] = [];
    vault.on("outside", (path: string) => outside.push(path));
    await vault.process(file("A.md"), (text) => `${text}!`);
    expect(outside).toEqual([]);
    storage.beforeWrite = () => storage.put("A.md", "one, theirs", Date.now() + 5000);
    await vault.process(file("A.md"), (text) => `${text}?`);
    expect(await vault.read(file("A.md"))).toBe("one, theirs?");
    expect(outside).toContain("A.md");
  });
  it("are not seen in a renamed file that has another form than its text", async () => {
    const { vault, file } = await open({ "A.md": "abc" });
    await vault.modify(file("A.md"), "abc\n");
    await vault.rename(file("A.md"), "B.md");
    await vault.replaceText(file("B.md"), "abc\n", "abc\nd");
    expect(await vault.read(file("B.md"))).toBe("abc\nd");
  });
});
