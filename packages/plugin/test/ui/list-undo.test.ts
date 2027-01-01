// @vitest-environment jsdom
// Undoing the deletion of a list (openspec/specs/task-lists/spec.md "Undoing a list deletion")
import { describe, expect, it } from "vitest";
import { freePath, insertBack } from "@quiet-tasks/task-store/lists/undo";
import type { Harness } from "./harness";
import { settle, setup, TASKS } from "./harness";
import { flush, openSection } from "./history";

const ALL = { defaultSection: "all" as const, autoPostpone: false };
const lists = (h: Harness) => h.railLabels(".qx-rail-lists .qx-rail-item");
const entry = (h: Harness, name: string) => h.$(`.qx-rail-lists [data-rail-key="lists:list:${name}"]`)!;

async function deleteList(h: Harness, name: string) {
  await h.contextmenu(entry(h, name));
  await h.chooseMenu("Delete list");
  await h.click(h.button("Delete", h.modal.contentEl));
}

async function newList(h: Harness, name: string) {
  await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
  await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, name);
  await h.click(h.button("OK", h.modal.contentEl));
}

async function undo(h: Harness) {
  h.root.focus();
  await h.press("z", { ctrl: true }, h.root);
}

const OLD = "---\ncssclasses: wide\n---\n# Old\n\nMy own text\n\n- [ ] o1 #x\n  - [ ] sub\n* [x]  hand-written\n";

describe("undoing a list deletion", () => {
  // @tg: verifies:: [[openspec:task-lists#Undoing a list deletion#Undo brings the list back]]
  it("brings back the file byte for byte, with its color, icon, place and pin", async () => {
    const h = await setup({
      files: { Home: "", [`${TASKS}/Old.md`]: OLD, Work: "" },
      settings: {
        ...ALL,
        listOrder: ["Home", "Old", "Work"],
        listColors: { Home: "blue", Old: "rose", Work: "green" },
        listIcons: { Old: "star" },
        pinnedLists: ["Work", "Old", "Home"],
      },
    });
    await deleteList(h, "Old");
    expect(h.file("Old")).toBeUndefined();
    expect(h.saved.pinnedLists).toEqual(["Work", "Home"]);
    await undo(h);
    expect(h.file("Old")).toBe(OLD);
    expect(lists(h)).toEqual(["Home", "Old", "Work"]);
    expect(h.saved.listOrder).toEqual(["Home", "Old", "Work"]);
    expect(h.saved.pinnedLists).toEqual(["Work", "Old", "Home"]);
    expect(h.saved.listColors).toMatchObject({ Old: "rose" });
    expect(h.saved.listIcons).toEqual({ Old: "star" });
    expect(h.notices.at(-1)).toBe('Undone: delete list "Old"');
  });

  // @tg: verifies:: [[openspec:task-lists#Undoing a list deletion#Edit from outside just before]]
  it("brings back the file as it was when it was deleted, not as it was last read", async () => {
    const h = await setup({ files: { Home: "", Old: "- [ ] a" }, settings: ALL });
    const edited = "# Old\n\n- [ ] a\n- [ ] added by sync\n";
    h.store.markSelfWrite(`${TASKS}/Old.md`); // the plugin does not read the edit
    await h.vault.externalModify(`${TASKS}/Old.md`, edited);
    await deleteList(h, "Old");
    await undo(h);
    expect(h.file("Old")).toBe(edited);
  });

  // @tg: verifies:: [[openspec:task-lists#Undoing a list deletion#Earlier steps stay undoable]]
  it("goes on to the changes made in the list before", async () => {
    const h = await setup({ files: { Home: "", Old: "- [ ] a" }, settings: ALL });
    await h.click(h.$(".qx-circle", h.row("a"))!);
    await deleteList(h, "Old");
    await undo(h);
    expect(h.lines("Old")[0]).toMatch(/^- \[x\] a/);
    await undo(h);
    expect(h.lines("Old")).toEqual(["- [ ] a"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Undoing a list deletion#Another list took the name]]
  it("brings the list back under a free name when a new list has its name, and leaves that one alone", async () => {
    const h = await setup({
      files: { Home: "", Old: "- [ ] a", Work: "" },
      settings: { ...ALL, listOrder: ["Home", "Old", "Work"], listColors: { Home: "blue", Old: "rose", Work: "green" }, pinnedLists: ["Old"] },
    });
    await h.click(h.$(".qx-circle", h.row("a"))!);
    await deleteList(h, "Old");
    await newList(h, "Old");
    const color = h.saved.listColors.Old;
    await undo(h);
    expect(h.file("Old")).toBe("# Old\n\n");
    expect(h.file("Old 2")).toMatch(/^# Old 2\n\n- \[x\] a/);
    expect(lists(h)).toEqual(["Home", "Old 2", "Work", "Old"]);
    expect(h.saved.pinnedLists).toEqual(["Old 2"]);
    expect(h.saved.listColors).toMatchObject({ Old: color, "Old 2": "rose" });
    expect(h.notices.at(-1)).toBe('Undone: delete list "Old" (now named "Old 2")');
    // The steps before the deletion follow the list, and don't overwrite the new one
    await undo(h);
    expect(h.file("Old 2")).toBe("# Old 2\n\n- [ ] a\n");
    expect(h.file("Old")).toBe("# Old\n\n");
  });

  // @tg: verifies:: [[openspec:task-lists#Undoing a list deletion#Another list took the name]]
  it("tells two deleted lists of the same name apart", async () => {
    const h = await setup({ files: { Home: "", Old: "- [ ] first" }, settings: ALL });
    await deleteList(h, "Old");
    await newList(h, "Old");
    await h.store.addTask("Old", "second");
    await deleteList(h, "Old");
    await undo(h);
    expect(h.lines("Old")[0]).toContain("second");
    await undo(h); // the added task
    expect(h.lines("Old")).toEqual([]);
    await undo(h);
    expect(h.lines("Old 2")).toEqual(["- [ ] first"]);
    expect(h.lines("Old")).toEqual([]);
  });

  // @tg: verifies:: [[openspec:task-operations#Undo#Undo that cannot be written]]
  it("keeps the step when the file cannot be written, and brings the list back on the next try", async () => {
    const h = await setup({ files: { Home: "", Old: "- [ ] a" }, settings: { ...ALL, pinnedLists: ["Old"] } });
    await deleteList(h, "Old");
    const create = h.vault.create;
    h.vault.create = async () => {
      throw new Error("disk full");
    };
    await undo(h);
    expect(h.notices.at(-1)).toBe('Couldn\'t undo: delete list "Old". Nothing was lost; you can try again.');
    expect(h.store.canUndo).toBe(true);
    expect(h.saved.pinnedLists).toEqual([]);
    h.vault.create = create;
    await undo(h);
    expect(h.lines("Old")).toEqual(["- [ ] a"]);
    expect(h.saved.pinnedLists).toEqual(["Old"]);
    expect(h.store.canUndo).toBe(false);
  });

  // @tg: verifies:: [[openspec:task-lists#Deleting lists#File cannot be moved to the trash]]
  it("keeps the list and makes no undo step when the file cannot be moved to the trash", async () => {
    const h = await setup({ files: { Home: "", Old: "- [ ] a" }, settings: { ...ALL, pinnedLists: ["Old"] } });
    h.app.fileManager.trashFile = async () => {
      throw new Error("denied");
    };
    await expect(h.store.deleteList("Old")).rejects.toThrow("denied");
    await settle();
    expect(h.lines("Old")).toEqual(["- [ ] a"]);
    expect(h.settings.pinnedLists).toEqual(["Old"]);
    expect(h.store.canUndo).toBe(false);
  });

  // @tg: verifies:: [[openspec:task-lists#Undoing a list deletion#Logged]]
  it("logs the undone deletion, and its entry opens the list", async () => {
    const h = await setup({ files: { Home: "", Old: "- [ ] a" }, settings: ALL });
    await deleteList(h, "Old");
    await undo(h);
    await flush(h);
    await openSection(h, "Activity");
    const first = h.$(".qx-log-entry .qx-log-text")!;
    expect(first.textContent).toBe('Undone: delete list "Old"');
    await h.click(first);
    expect(h.$(".qx-title")!.textContent).toBe("Old");
  });
});

describe("a list's place after an undo", () => {
  // @tg: verifies:: [[openspec:task-lists#Undoing a list deletion]]
  it.each([
    [["a", "c"], ["a", "x", "b", "c"], ["a", "x", "c"]],
    [["c", "a", "n"], ["a", "x", "b", "c"], ["c", "a", "x", "n"]],
    [["n", "c"], ["a", "x", "c"], ["n", "x", "c"]],
    [["n"], ["a", "x"], ["n", "x"]],
    [[], ["x"], ["x"]],
  ])("in %j, deleted from %j: %j", (names, before, out) => {
    expect(insertBack(names, before, "x", "x")).toEqual(out);
  });

  it("finds a free path, ignoring case", () => {
    expect(freePath("T/Old.md", ["T/Home.md"])).toBe("T/Old.md");
    expect(freePath("T/Old.md", ["T/old.md", "T/Old 2.md"])).toBe("T/Old 3.md");
  });
});

describe("undoing changes from before a list was renamed", () => {
  // @tg: verifies:: [[openspec:task-lists#Renaming lists#Earlier changes can still be undone]]
  it("undoes a change in the renamed list, which keeps its new heading", async () => {
    const h = await setup({ files: { Home: "", [`${TASKS}/Old.md`]: "---\n# kept\n---\n# Old\n\n- [ ] a\n" }, settings: ALL });
    await h.click(h.$(".qx-circle", h.row("a"))!);
    await h.store.renameList("Old", "Private/New");
    await undo(h);
    expect(h.file("Old")).toBeUndefined();
    expect(h.file("Private/New")).toBe("---\n# kept\n---\n# New\n\n- [ ] a\n");
    expect(h.store.lists.map((l) => l.name).sort()).toEqual(["Home", "Private/New"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Renaming lists#Undo a move to a renamed list]]
  it("undoes a move between lists and names the new list", async () => {
    const h = await setup({ files: { Home: "- [ ] a", Old: "" }, settings: ALL });
    await h.store.moveTask(h.store.list("Home")!.tasks[0].id, "Old");
    await h.store.renameList("Old", "New");
    await undo(h);
    expect(h.lines("Home")).toEqual(["- [ ] a"]);
    expect(h.lines("New")).toEqual([]);
    expect(h.file("Old")).toBeUndefined();
    expect(h.notices.at(-1)).toContain('"New"');
  });

  // @tg: verifies:: [[openspec:task-lists#Renaming lists#New name of a deleted list]]
  it("keeps the steps of a deleted list that had the new name apart", async () => {
    const h = await setup({ files: { Home: "", New: "- [ ] other", Old: "- [ ] mine" }, settings: ALL });
    await h.click(h.$(".qx-circle", h.row("other"))!);
    await h.store.deleteList("New");
    await h.click(h.$(".qx-circle", h.row("mine"))!);
    await h.store.renameList("Old", "New");
    await undo(h);
    expect(h.lines("New")).toEqual(["- [ ] mine"]);
    expect(h.file("New 2")).toBeUndefined();
    await undo(h);
    await undo(h);
    expect(h.lines("New 2")).toEqual(["- [ ] other"]);
    expect(h.lines("New")).toEqual(["- [ ] mine"]);
  });

  it("leaves out the changes made before a list with the new name was deleted", async () => {
    const h = await setup({ files: { Home: "", New: "- [ ] other", Old: "- [ ] mine" }, settings: ALL });
    await h.click(h.$(".qx-circle", h.row("mine"))!);
    await h.store.deleteList("New");
    await h.store.renameList("Old", "New");
    while (h.store.canUndo) await h.store.undo();
    expect(h.lines("New")[0]).toMatch(/^- \[x\] mine/);
    expect(h.lines("New 2")).toEqual(["- [ ] other"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Renaming lists#Old name of a deleted list]]
  it("brings back a deleted list that had the old name under that name", async () => {
    const h = await setup({ files: { Home: "", Old: "- [ ] first" }, settings: ALL });
    await h.click(h.$(".qx-circle", h.row("first"))!);
    await h.store.deleteList("Old");
    await newList(h, "Old");
    await h.store.addTask("Old", "second");
    await h.store.renameList("Old", "New");
    await h.store.undo();
    expect(h.lines("New")).toEqual([]);
    await h.store.undo();
    await h.store.undo();
    expect(h.lines("Old")).toEqual(["- [ ] first"]);
    expect(h.lines("New")).toEqual([]);
  });

  it("puts a deleted list back beside the renamed one", async () => {
    const h = await setup({ files: { A: "", Gone: "- [ ] g", Old: "" }, settings: { ...ALL, listOrder: ["A", "Old", "Gone"], pinnedLists: ["Old", "Gone"] } });
    await h.store.deleteList("Gone");
    await h.store.renameList("Old", "New");
    await undo(h);
    expect(h.saved.listOrder).toEqual(["A", "New", "Gone"]);
    expect(h.saved.pinnedLists).toEqual(["New", "Gone"]);
  });

  it("keeps the steps when the list cannot be renamed", async () => {
    const h = await setup({ files: { Home: "", Old: "- [ ] a" }, settings: ALL });
    await h.click(h.$(".qx-circle", h.row("a"))!);
    h.app.fileManager.renameFile = async () => {
      throw new Error("in use");
    };
    await expect(h.store.renameList("Old", "New")).rejects.toThrow("in use");
    await undo(h);
    expect(h.lines("Old")).toEqual(["- [ ] a"]);
  });
});
