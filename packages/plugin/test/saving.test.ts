// Saving in the background: the store updates the view at once, writes list files in a queue, and rolls a list back
// to its file when a write fails or finds the file changed
import { describe, expect, it, vi } from "vitest";
import { TFile } from "obsidian";
import { DEFAULT_SETTINGS } from "#obsidian-plugin/settings/index";
import { TaskStore } from "#obsidian-plugin/store";

/** A vault over `files` whose writes can be held back (`gate`) or made to fail (`failing`) */
function makeVault(files: Record<string, string>) {
  const contents = new Map(Object.entries(files));
  const writes: string[] = [];
  const failing = new Set<string>();
  let gate: Promise<void> | null = null;
  const file = (path: string) => Object.assign(new TFile(), { path, basename: path.replace(/^.*\/|\.md$/g, "") });
  const vault = {
    getAbstractFileByPath: (p: string) => (contents.has(p) ? file(p) : null),
    getMarkdownFiles: () => [...contents.keys()].map(file),
    getFiles: () => [...contents.keys()].map(file),
    createFolder: async () => {},
    create: async (p: string, t: string) => {
      contents.set(p, t);
      writes.push(p);
      return file(p);
    },
    read: async (f: TFile) => contents.get(f.path) ?? "",
    cachedRead: async (f: TFile) => contents.get(f.path) ?? "",
    modify: async (f: TFile, t: string) => void contents.set(f.path, t),
    process: async (f: TFile, fn: (data: string) => string) => {
      if (gate) await gate;
      if (failing.has(f.path)) throw new Error("disk full");
      const next = fn(contents.get(f.path) ?? "");
      contents.set(f.path, next);
      writes.push(f.path);
      return next;
    },
  };
  /** Hold every write back until the returned function is called */
  const hold = () => {
    let open!: () => void;
    gate = new Promise((resolve) => (open = resolve));
    return () => {
      gate = null;
      open();
    };
  };
  return { vault, contents, writes, failing, hold };
}

async function setup(files: Record<string, string>) {
  const v = makeVault(files);
  const app = { vault: v.vault, fileManager: {}, metadataCache: { getFileCache: () => null } };
  const settings = { ...DEFAULT_SETTINGS, folder: "T", memoFolder: "M", autoPostpone: false };
  const store = new TaskStore(app as never, () => settings);
  await store.load();
  const updates = vi.fn();
  const failures: [string, boolean][] = [];
  store.on("update", updates);
  store.on("save-failed", (list: string, conflict: boolean) => failures.push([list, conflict]));
  const id = (title: string) => store.lists.flatMap((l) => l.tasks).find((t) => t.title === title)!.id;
  const status = (title: string) => store.lists.flatMap((l) => l.tasks).find((t) => t.title === title)?.status;
  const undoSteps = () => (store as unknown as { undoStack: { label: string }[] }).undoStack.length;
  return { ...v, store, updates, failures, id, status, undoSteps };
}

describe("saving in the background", () => {
  // @tg: verifies:: [[openspec:task-lists#Saving in the background#The view changes before the file]]
  it("updates the view before the file is written, and writes it afterwards", async () => {
    const t = await setup({ "T/Home.md": "# Home\n\n- [ ] a\n" });
    const release = t.hold();
    await t.store.toggle(t.id("a"));
    expect(t.updates).toHaveBeenCalledTimes(1);
    expect(t.status("a")).toBe("x");
    expect(t.contents.get("T/Home.md")).toBe("# Home\n\n- [ ] a\n");
    release();
    await t.store.whenSaved();
    expect(t.contents.get("T/Home.md")).toMatch(/^# Home\n\n- \[x\] a ✅ /);
  });

  // @tg: verifies:: [[openspec:task-lists#Saving in the background#Changes in quick succession]]
  it("writes changes made while a write is running together, newest last", async () => {
    const t = await setup({ "T/Home.md": "# Home\n\n- [ ] a\n- [ ] b\n- [ ] c\n" });
    const release = t.hold();
    await t.store.toggle(t.id("a"));
    await t.store.toggle(t.id("b"));
    await t.store.toggle(t.id("c"));
    release();
    await t.store.whenSaved();
    expect(t.writes).toEqual(["T/Home.md", "T/Home.md"]);
    expect(t.contents.get("T/Home.md")!.match(/- \[x\]/g)).toHaveLength(3);
    // Each change is still its own undo step
    expect(t.undoSteps()).toBe(3);
    await t.store.undo();
    expect(t.contents.get("T/Home.md")!.match(/- \[x\]/g)).toHaveLength(2);
  });

  // @tg: verifies:: [[openspec:task-lists#Failed saves#Write error]]
  it("undoes a change whose write fails, and drops its undo step", async () => {
    const t = await setup({ "T/Home.md": "# Home\n\n- [ ] a\n" });
    t.failing.add("T/Home.md");
    const before = t.id("a");
    await t.store.toggle(before);
    expect(t.status("a")).toBe("x");
    await t.store.whenSaved();
    expect(t.status("a")).toBe(" ");
    expect(t.id("a")).toBe(before);
    expect(t.failures).toEqual([["Home", false]]);
    expect(t.undoSteps()).toBe(0);
    expect(t.contents.get("T/Home.md")).toBe("# Home\n\n- [ ] a\n");
  });

  // @tg: verifies:: [[openspec:task-lists#Failed saves#Changed outside the plugin]]
  it("keeps a file changed outside the plugin and undoes the change it would overwrite", async () => {
    const t = await setup({ "T/Home.md": "# Home\n\n- [ ] a\n" });
    const release = t.hold();
    await t.store.toggle(t.id("a"));
    t.contents.set("T/Home.md", "# Home\n\n- [ ] a\n- [ ] typed elsewhere\n");
    release();
    await t.store.whenSaved();
    expect(t.contents.get("T/Home.md")).toBe("# Home\n\n- [ ] a\n- [ ] typed elsewhere\n");
    expect(t.store.lists[0].tasks.map((x) => [x.title, x.status])).toEqual([
      ["a", " "],
      ["typed elsewhere", " "],
    ]);
    expect(t.failures).toEqual([["Home", true]]);
    // The next change is saved on top of the file as it is now
    await t.store.toggle(t.id("typed elsewhere"));
    await t.store.whenSaved();
    expect(t.contents.get("T/Home.md")).toMatch(/^# Home\n\n- \[ \] a\n- \[x\] typed elsewhere ✅ /);
  });

  // @tg: verifies:: [[openspec:task-lists#Failed saves#Only the failed list]]
  it("rolls back only the list whose write failed; undo still takes back the other one", async () => {
    const t = await setup({ "T/A.md": "# A\n\n- [ ] a\n", "T/B.md": "# B\n\n- [ ] b\n" });
    t.failing.add("T/B.md");
    await t.store.batchComplete([t.id("a"), t.id("b")]);
    await t.store.whenSaved();
    expect(t.status("a")).toBe("x");
    expect(t.status("b")).toBe(" ");
    expect(t.failures).toEqual([["B", false]]);
    expect(t.undoSteps()).toBe(1);
    t.failing.clear();
    await t.store.undo();
    expect(t.contents.get("T/A.md")).toBe("# A\n\n- [ ] a\n");
    expect(t.contents.get("T/B.md")).toBe("# B\n\n- [ ] b\n");
  });

  // @tg: verifies:: [[openspec:task-lists#Saving in the background#Reloading waits for saves]]
  it("re-reads the files only after queued writes, so no change is lost", async () => {
    const t = await setup({ "T/Home.md": "# Home\n\n- [ ] a\n" });
    const release = t.hold();
    await t.store.toggle(t.id("a"));
    const loaded = t.store.load();
    release();
    await loaded;
    expect(t.status("a")).toBe("x");
    expect(t.contents.get("T/Home.md")).toMatch(/- \[x\] a/);
  });
});

describe("completions shown as open", () => {
  // @tg: verifies:: [[openspec:task-rows#Checking animation#Pop before completing]]
  it("saves the completion at once and shows the task as open until it is released", async () => {
    const t = await setup({ "T/Home.md": "# Home\n\n- [ ] a\n" });
    await t.store.toggle(t.id("a"), false, undefined, 1000);
    await t.store.whenSaved();
    expect(t.contents.get("T/Home.md")).toMatch(/- \[x\] a ✅ /);
    expect(t.status("a")).toBe(" ");
    expect(t.store.isCompletionHeld(t.id("a"))).toBe(true);
    t.store.releaseHold(t.id("a"));
    expect(t.status("a")).toBe("x");
    expect(t.store.isCompletionHeld(t.id("a"))).toBe(false);
  });

  it("shows the completion after the time limit at the latest", async () => {
    vi.useFakeTimers();
    try {
      const t = await setup({ "T/Home.md": "# Home\n\n- [ ] a\n" });
      await t.store.toggle(t.id("a"), false, undefined, 1000);
      await vi.advanceTimersByTimeAsync(999);
      expect(t.status("a")).toBe(" ");
      await vi.advanceTimersByTimeAsync(1);
      expect(t.status("a")).toBe("x");
    } finally {
      vi.useRealTimers();
    }
  });

  // @tg: verifies:: [[openspec:task-rows#Checking animation]]
  it("keeps the task completed when it is toggled while shown as open (e.g. from its menu)", async () => {
    const t = await setup({ "T/Home.md": "# Home\n\n- [ ] a\n" });
    await t.store.toggle(t.id("a"), false, undefined, 1000);
    await t.store.toggle(t.id("a"));
    await t.store.whenSaved();
    expect(t.status("a")).toBe("x");
    expect(t.contents.get("T/Home.md")).toMatch(/^# Home\n\n- \[x\] a ✅ /);
  });

  // @tg: verifies:: [[openspec:task-rows#Checking animation]]
  it("never writes the task back as open when its list is saved again while it is shown as open", async () => {
    const t = await setup({ "T/Home.md": "# Home\n\n- [ ] a\n- [ ] b\n" });
    await t.store.toggle(t.id("a"), false, undefined, 1000);
    await t.store.update(t.id("b"), { title: "b2" });
    await t.store.whenSaved();
    expect(t.status("a")).toBe("x");
    expect(t.contents.get("T/Home.md")).toMatch(/^# Home\n\n- \[x\] a ✅ \S+\n- \[ \] b2\n$/);
  });

  // @tg: verifies:: [[openspec:task-lists#Failed saves#Write error]]
  it("shows the task as open again when the completion fails to save", async () => {
    const t = await setup({ "T/Home.md": "# Home\n\n- [ ] a\n" });
    t.failing.add("T/Home.md");
    await t.store.toggle(t.id("a"), false, undefined, 1000);
    await t.store.whenSaved();
    expect(t.store.isCompletionHeld(t.id("a"))).toBe(false);
    t.store.releaseHold(t.id("a"));
    expect(t.status("a")).toBe(" ");
  });
});
