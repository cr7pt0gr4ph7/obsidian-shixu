// @vitest-environment jsdom
// The menu of a folder in "My lists" (openspec/specs/sidebar/spec.md "Folder menu") and what its entries change
// (openspec/specs/task-lists/spec.md "Renaming folders")
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { settle, setup, TASKS } from "./harness";
import { flush, openSection } from "./history";

const TREE = { defaultSection: "all" as const, autoPostpone: false, listTreeView: true };
const rows = (h: Harness) => h.railLabels(".qx-rail-lists .qx-rail-item");
const folder = (h: Harness, path: string) => h.$(`.qx-rail-lists [data-rail-folder="${path}"]`)!;
const entry = (h: Harness, name: string) => h.$(`.qx-rail-lists [data-rail-key="lists:list:${name}"]`)!;
const menuTitles = (h: Harness) => h.menu.items.map((i) => i.title).filter(Boolean);

async function choose(h: Harness, path: string, item: string) {
  await h.contextmenu(folder(h, path));
  await h.chooseMenu(item);
  await settle();
}

async function fillIn(h: Harness, text: string) {
  await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, text);
  await h.click(h.button("OK", h.modal.contentEl));
  await settle();
}

async function renameFolder(h: Harness, path: string, name: string) {
  await choose(h, path, "Rename folder");
  await fillIn(h, name);
}

async function undo(h: Harness) {
  h.root.focus();
  await h.press("z", { ctrl: true }, h.root);
}

describe("the menu of a folder", () => {
  // @tg: verifies:: [[openspec:sidebar#Folder menu#Menu entries]]
  it("opens on a right-click and from the ⋯ button, and doesn't collapse the folder", async () => {
    const h = await setup({ files: { Home: "", "Work/Plan": "- [ ] a" }, settings: TREE });
    await h.contextmenu(folder(h, "Work"));
    expect(menuTitles(h)).toEqual(["Add list", "Rename folder", "Delete folder"]);
    const titles = menuTitles(h);
    await h.click(h.$(".qx-rail-more", folder(h, "Work"))!);
    expect(menuTitles(h)).toEqual(titles);
    expect(rows(h)).toEqual(["Home", "Work", "Plan"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Folder menu#Add a list]]
  it("adds a list in the folder and shows it there", async () => {
    const h = await setup({ files: { Home: "", "Work/Plan": "" }, settings: TREE });
    await h.click(folder(h, "Work"));
    expect(rows(h)).toEqual(["Home", "Work"]);
    await choose(h, "Work", "Add list");
    expect(h.modal.titleEl.textContent).toBe('New list in "Work"');
    await fillIn(h, "Ideas");
    expect(h.file("Work/Ideas")).toBe("# Ideas\n\n");
    expect(rows(h)).toEqual(["Home", "Work", "Plan", "Ideas"]);
    expect(h.notices.at(-1)).toBe('Created "Work/Ideas"');
  });

  // @tg: verifies:: [[openspec:sidebar#Folder menu#Add a list whose name is taken]]
  it("doesn't add a list with the name of another one in the folder", async () => {
    const h = await setup({ files: { Plan: "", "Work/Plan": "- [ ] a" }, settings: TREE });
    await choose(h, "Work", "Add list");
    await fillIn(h, "Plan");
    expect(h.notices.at(-1)).toBe('A list named "Work/Plan" already exists');
    expect(h.lines("Work/Plan")).toEqual(["- [ ] a"]);
  });
});

describe("renaming a folder", () => {
  // @tg: verifies:: [[openspec:task-lists#Renaming folders#Rename a folder]]
  it("renames the folder in the vault and keeps everything the settings hold about its lists", async () => {
    const h = await setup({
      files: { Home: "", "Work/Plan": "- [ ] a", "Work/Admin/Tax": "- [ ] b", "Workshop/Tools": "" },
      settings: {
        ...TREE,
        listOrder: ["Work/Plan", "Home", "Work/Admin/Tax", "Workshop/Tools"],
        listColors: { "Work/Plan": "rose", "Workshop/Tools": "blue" },
        listIcons: { "Work/Admin/Tax": "star" },
        pinnedLists: ["Work/Admin/Tax", "Home"],
        contexts: [{ name: "Office", tags: ["office"], defaultList: "Work/Plan" }],
        incomingTaskList: "Work/Plan",
      } as never,
    });
    await choose(h, "Work", "Rename folder");
    expect((h.modal.contentEl.querySelector("input") as HTMLInputElement).value).toBe("Work");
    await fillIn(h, "Job");
    expect(h.file("Job/Plan")).toContain("- [ ] a");
    expect(h.file("Job/Admin/Tax")).toContain("- [ ] b");
    expect(h.file("Work/Plan")).toBeUndefined();
    expect(h.vault.getAbstractFileByPath(`${TASKS}/Work`)).toBeNull();
    expect(h.file("Workshop/Tools")).toBeDefined();
    expect(rows(h)).toEqual(["Home", "Job", "Plan", "Admin", "Tax", "Workshop", "Tools"]);
    expect(h.saved.listOrder).toEqual(["Job/Plan", "Home", "Job/Admin/Tax", "Workshop/Tools"]);
    expect(h.saved.listColors).toMatchObject({ "Job/Plan": "rose", "Workshop/Tools": "blue" });
    expect(h.saved.listColors).not.toHaveProperty("Work/Plan");
    expect(h.saved.listIcons).toEqual({ "Job/Admin/Tax": "star" });
    expect(h.saved.pinnedLists).toEqual(["Job/Admin/Tax", "Home"]);
    expect(h.saved.contexts[0].defaultList).toBe("Job/Plan");
    expect(h.saved.incomingTaskList).toBe("Job/Plan");
    expect(h.notices.at(-1)).toBe('Renamed to "Job"');
  });

  // @tg: verifies:: [[openspec:task-lists#Renaming folders#Rename a folder inside a folder]]
  it("leaves a folder inside another one where it is, and takes / as part of the name", async () => {
    const h = await setup({ files: { Home: "", "Work/Admin/Tax": "", "Work/Plan": "" }, settings: TREE });
    await choose(h, "Work/Admin", "Rename folder");
    expect((h.modal.contentEl.querySelector("input") as HTMLInputElement).value).toBe("Admin");
    await fillIn(h, "Office/2026");
    expect(h.file("Work/Office_2026/Tax")).toBeDefined();
    expect(h.file("Work/Plan")).toBeDefined();
  });

  // @tg: verifies:: [[openspec:task-lists#Renaming folders#View follows the folder]]
  it("keeps the shown list, the filters and the collapsed folders", async () => {
    const h = await setup({ files: { Home: "", "Work/Plan": "- [ ] a", "Work/Admin/Tax": "- [ ] b" }, settings: TREE });
    await h.click(entry(h, "Work/Plan"));
    await h.click(h.row("a"));
    const id = h.view.ctx.selectedId;
    h.view.ctx.filters = [{ kind: "list", value: "Work/Admin/Tax", negated: true }];
    await h.click(folder(h, "Work/Admin"));
    await renameFolder(h, "Work", "Job");
    expect(h.view.ctx.section).toBe("single-list");
    expect(h.view.ctx.activeListName).toBe("Job/Plan");
    expect(h.view.ctx.selectedId).toBe(id);
    expect(h.view.ctx.filters).toEqual([{ kind: "list", value: "Job/Admin/Tax", negated: true }]);
    expect(rows(h)).toEqual(["Home", "Job", "Plan", "Admin"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Renaming folders#Name is taken]]
  it("refuses the name of another folder, in any case, and changes nothing", async () => {
    const h = await setup({ files: { "Work/Plan": "- [ ] a", "Job/Plan": "- [ ] b" }, settings: TREE });
    await renameFolder(h, "Work", "job");
    expect(h.notices.at(-1)).toBe('A folder or file named "job" already exists');
    expect(h.lines("Work/Plan")).toEqual(["- [ ] a"]);
    expect(h.lines("Job/Plan")).toEqual(["- [ ] b"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Renaming folders#List with the folder's name]]
  it("leaves a list beside the folder alone that has its name", async () => {
    const h = await setup({
      files: { Work: "- [ ] a", "Work/Plan": "" },
      settings: { ...TREE, listColors: { Work: "rose", "Work/Plan": "blue" }, pinnedLists: ["Work"] },
    });
    await h.click(entry(h, "Work"));
    await renameFolder(h, "Work", "Job");
    expect(h.lines("Work")).toEqual(["- [ ] a"]);
    expect(h.saved.listColors).toMatchObject({ Work: "rose", "Job/Plan": "blue" });
    expect(h.saved.pinnedLists).toEqual(["Work"]);
    expect(h.view.ctx.activeListName).toBe("Work");
  });

  it("changes only the case of the name", async () => {
    const h = await setup({ files: { Home: "", "work/Plan": "- [ ] a" }, settings: TREE });
    await renameFolder(h, "work", "Work");
    expect(h.lines("Work/Plan")).toEqual(["- [ ] a"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Renaming folders#Other files in the folder]]
  it("takes other files along, with the settings that lead to them", async () => {
    const h = await setup({
      files: { Home: "", "Work/Plan": "", [`${TASKS}/Work/plan.png`]: "x", [`${TASKS}/Work/Memos/Idea.md`]: "idea" },
      settings: { ...TREE, memoFolder: `${TASKS}/Work/Memos`, focusLogFile: `${TASKS}/Work/Focus.md` },
    });
    await renameFolder(h, "Work", "Job");
    expect(h.vault.getAbstractFileByPath(`${TASKS}/Job/plan.png`)).not.toBeNull();
    expect(h.saved.memoFolder).toBe(`${TASKS}/Job/Memos`);
    expect(h.saved.focusLogFile).toBe(`${TASKS}/Job/Focus.md`);
    expect(h.store.lists.map((l) => l.name)).toEqual(["Home", "Job/Plan"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Renaming folders#Earlier changes can still be undone]]
  it("undoes changes from before in the renamed folder, a deleted list included", async () => {
    const h = await setup({ files: { Home: "", "Work/Plan": "- [ ] a", "Work/Old": "- [ ] b" }, settings: { ...TREE, listOrder: ["Work/Old", "Home", "Work/Plan"] } });
    await h.click(h.$(".qx-circle", h.row("a"))!);
    await h.store.deleteList("Work/Old");
    await renameFolder(h, "Work", "Job");
    await undo(h);
    expect(h.notices.at(-1)).toBe('Undone: delete list "Job/Old"');
    expect(h.lines("Job/Old")).toEqual(["- [ ] b"]);
    expect(h.saved.listOrder).toEqual(["Job/Old", "Home", "Job/Plan"]);
    await undo(h);
    expect(h.lines("Job/Plan")).toEqual(["- [ ] a"]);
    expect(h.vault.getAbstractFileByPath(`${TASKS}/Work`)).toBeNull();
  });

  it("doesn't undo a change of a renamed list in a deleted one that had its new name", async () => {
    const h = await setup({ files: { Home: "", "Work/Plan": "- [ ] mine", "Job/Plan": "- [ ] other" }, settings: TREE });
    await h.click(h.$(".qx-circle", h.row("mine"))!);
    await h.store.deleteList("Job/Plan");
    await h.vault.delete(h.vault.getAbstractFileByPath(`${TASKS}/Job`)!);
    await renameFolder(h, "Work", "Job");
    while (h.store.canUndo) await h.store.undo();
    expect(h.lines("Job/Plan")[0]).toMatch(/^- \[x\] mine/);
    expect(h.lines("Job/Plan 2")).toEqual(["- [ ] other"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Renaming folders#Folder cannot be renamed]]
  it("keeps the settings and tells the user when the folder cannot be renamed", async () => {
    const h = await setup({ files: { Home: "", "Work/Plan": "- [ ] a" }, settings: { ...TREE, pinnedLists: ["Work/Plan"], memoFolder: `${TASKS}/Work/Memos` } });
    h.app.fileManager.renameFile = async () => {
      throw new Error("in use");
    };
    await renameFolder(h, "Work", "Job");
    expect(h.notices.at(-1)).toBe('Couldn\'t change the folder "Work": in use');
    expect(h.lines("Work/Plan")).toEqual(["- [ ] a"]);
    expect(h.saved.pinnedLists).toEqual(["Work/Plan"]);
    expect(h.saved.memoFolder).toBe(`${TASKS}/Work/Memos`);
  });

  // @tg: verifies:: [[openspec:task-lists#Renaming folders#Logged]]
  // @tg: verifies:: [[openspec:activity-log#Lists renamed since#Folder renamed]]
  it("is logged, and a task deleted before goes back to its list", async () => {
    const h = await setup({ files: { Home: "", "Work/Plan": "- [ ] a\n- [ ] b" }, settings: TREE });
    await h.store.remove(h.store.list("Work/Plan")!.tasks[0].id);
    await renameFolder(h, "Work", "Job");
    await flush(h);
    await openSection(h, "Activity");
    expect(h.$(".qx-log-entry .qx-log-text")!.textContent).toBe('Renamed folder "Work" to "Job"');
    await openSection(h, "Recently deleted");
    await h.click(h.$$("button").find((b) => /Restore/.test(b.getAttribute("aria-label") ?? b.textContent ?? ""))!);
    await settle();
    expect(h.lines("Job/Plan")).toHaveLength(2);
  });
});

describe("moving a folder", () => {
  const offered = (h: Harness) => h.picker.getItems().map((f) => h.picker.getItemText(f));
  async function moveFolder(h: Harness, path: string, target: string) {
    await choose(h, path, "Move folder");
    h.picker.onChooseItem(h.picker.getItems().find((f) => h.picker.getItemText(f) === target)!, {} as never);
    await settle();
  }

  // @tg: verifies:: [[openspec:task-lists#Moving folders#Folders offered]]
  it("offers the top level and the other folders, but not the folder's own or those in it", async () => {
    const h = await setup({ files: { Home: "", "Work/Admin/Tax/2026": "", "Work/Plan": "", "Archive/Old/Notes": "", "Work 2/x": "" }, settings: TREE });
    await choose(h, "Work/Admin", "Move folder");
    expect(offered(h)).toEqual(["Top level (no folder)", "Archive", "Archive/Old", "Work 2"]);
    await choose(h, "Work", "Move folder");
    expect(offered(h)).toEqual(["Archive", "Archive/Old", "Work 2"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Moving folders#Move a folder into another one]]
  it("moves the folder with its lists, which keep their settings, and shows it", async () => {
    const h = await setup({
      files: { Home: "", "Work/Plan": "- [ ] a", "Archive/Old": "" },
      settings: { ...TREE, listOrder: ["Home", "Work/Plan", "Archive/Old"], listColors: { "Work/Plan": "rose" }, pinnedLists: ["Work/Plan"] },
    });
    await h.click(entry(h, "Work/Plan"));
    await h.click(folder(h, "Archive"));
    await moveFolder(h, "Work", "Archive");
    expect(h.lines("Archive/Work/Plan")).toEqual(["- [ ] a"]);
    expect(h.vault.getAbstractFileByPath(`${TASKS}/Work`)).toBeNull();
    expect(h.saved.listColors).toMatchObject({ "Archive/Work/Plan": "rose" });
    expect(h.saved.pinnedLists).toEqual(["Archive/Work/Plan"]);
    expect(h.view.ctx.activeListName).toBe("Archive/Work/Plan");
    expect(rows(h)).toEqual(expect.arrayContaining(["Archive", "Work", "Plan", "Old"]));
    expect(h.notices.at(-1)).toBe('Moved "Work" to "Archive"');
  });

  // @tg: verifies:: [[openspec:task-lists#Moving folders#Move a folder to the top level]]
  // @tg: verifies:: [[openspec:task-lists#Moving folders#Logged]]
  it("moves a folder out of another one, and logs it as moved", async () => {
    const h = await setup({ files: { Home: "", "Work/Admin/Tax": "- [ ] a", "Work/Plan": "" }, settings: TREE });
    await moveFolder(h, "Work/Admin", "Top level (no folder)");
    expect(h.lines("Admin/Tax")).toEqual(["- [ ] a"]);
    expect(h.file("Work/Plan")).toBeDefined();
    expect(h.notices.at(-1)).toBe('Moved "Admin" to the top level');
    await moveFolder(h, "Admin", "Work");
    await flush(h);
    await openSection(h, "Activity");
    expect(h.$$(".qx-log-entry .qx-log-text").map((e) => e.textContent)).toEqual(['Moved folder "Admin" to "Work"', 'Moved folder "Work/Admin" to the top level']);
  });

  // @tg: verifies:: [[openspec:task-lists#Moving folders#Target has a folder of that name]]
  it("refuses a folder that already holds one of that name", async () => {
    const h = await setup({ files: { "Work/Plan": "- [ ] a", "Archive/Work/Plan": "- [ ] b" }, settings: TREE });
    await moveFolder(h, "Work", "Archive");
    expect(h.notices.at(-1)).toBe('A folder or file named "Archive/Work" already exists');
    expect(h.lines("Work/Plan")).toEqual(["- [ ] a"]);
    expect(h.lines("Archive/Work/Plan")).toEqual(["- [ ] b"]);
  });
});

describe("deleting a folder", () => {
  const text = (title: string, line: string) => `# ${title}\n\nMy own text\n\n${line}\n`;
  const at = (h: Harness, path: string) => h.vault.getAbstractFileByPath(`${TASKS}/${path}`);
  async function deleteFolder(h: Harness, path: string) {
    await choose(h, path, "Delete folder");
    await h.click(h.button("Delete", h.modal.contentEl));
    await settle();
  }
  const FILES = { Home: "", [`${TASKS}/Work/Plan.md`]: text("Plan", "- [ ] a"), [`${TASKS}/Work/Admin/Tax.md`]: text("Tax", "- [ ] b"), Zoo: "- [ ] z" };
  const SETTINGS = {
    ...TREE,
    listOrder: ["Home", "Work/Plan", "Work/Admin/Tax", "Zoo"],
    listColors: { Home: "blue", "Work/Plan": "rose", "Work/Admin/Tax": "green", Zoo: "teal" },
    listIcons: { "Work/Admin/Tax": "star" },
    pinnedLists: ["Zoo", "Work/Admin/Tax", "Work/Plan", "Home"],
  };

  // @tg: verifies:: [[openspec:task-lists#Deleting folders#Delete the folder of the open list]]
  it("asks first, then moves the folder to the trash and shows all tasks", async () => {
    const h = await setup({ files: FILES, settings: SETTINGS });
    await h.click(entry(h, "Work/Plan"));
    h.view.ctx.filters = [{ kind: "list", value: "Work/Admin/Tax", negated: true }];
    await choose(h, "Work", "Delete folder");
    expect(h.modal.contentEl.querySelector(".qx-modal-msg")!.textContent).toBe('Delete the folder "Work" with 2 lists and 2 tasks?');
    expect(at(h, "Work")).not.toBeNull();
    await h.click(h.button("Delete", h.modal.contentEl));
    await settle();
    expect((h.app.fileManager as unknown as { trashed: string[] }).trashed).toEqual([`${TASKS}/Work`]);
    expect(at(h, "Work")).toBeNull();
    expect(rows(h)).toEqual(["Home", "Zoo"]);
    expect(h.saved.listOrder).toEqual(["Home", "Zoo"]);
    expect(h.saved.pinnedLists).toEqual(["Zoo", "Home"]);
    expect(h.saved.listColors).not.toHaveProperty("Work/Plan");
    expect(h.view.ctx.section).toBe("all");
    expect(h.view.ctx.filters).toEqual([]);
    expect(h.notices.at(-1)).toBe('Deleted "Work"');
  });

  // @tg: verifies:: [[openspec:task-lists#Deleting folders#Cancel deleting]]
  it("keeps the folder when the dialog is cancelled", async () => {
    const h = await setup({ files: FILES, settings: SETTINGS });
    await choose(h, "Work", "Delete folder");
    await h.click(h.button("Cancel", h.modal.contentEl));
    expect(at(h, "Work/Plan.md")).not.toBeNull();
  });

  // @tg: verifies:: [[openspec:task-lists#Deleting folders#Other files in the folder]]
  it("leaves other files in the folder where they are, hidden ones too", async () => {
    const h = await setup({
      files: { ...FILES, [`${TASKS}/Work/Admin/scan.png`]: "x", [`${TASKS}/Work/Done/Old.md`]: "", [`${TASKS}/Work/Repo/Code.md`]: "" },
      settings: TREE,
    });
    const { adapter } = h.app.vault;
    await adapter.write(`${TASKS}/Work/Done/.DS_Store`, "x");
    await adapter.mkdir(`${TASKS}/Work/Repo/.git`);
    await adapter.write(`${TASKS}/Work/Repo/.git/config`, "x");
    await deleteFolder(h, "Work");
    expect(h.store.lists.map((l) => l.name)).toEqual(["Home", "Zoo"]);
    expect(at(h, "Work/Admin/scan.png")).not.toBeNull();
    expect(await h.app.vault.adapter.exists(`${TASKS}/Work/Repo/.git/config`)).toBe(true);
    expect((h.app.fileManager as unknown as { trashed: string[] }).trashed.sort()).toEqual([`${TASKS}/Work/Admin/Tax.md`, `${TASKS}/Work/Done`, `${TASKS}/Work/Plan.md`, `${TASKS}/Work/Repo/Code.md`]);
  });

  // @tg: verifies:: [[openspec:task-lists#Deleting folders#List with the folder's name]]
  it("leaves a list beside the folder alone that has its name", async () => {
    const h = await setup({ files: { Work: "- [ ] a", "Work/Plan": "", "Workshop/Tools": "" }, settings: TREE });
    await deleteFolder(h, "Work");
    expect(h.store.lists.map((l) => l.name).sort()).toEqual(["Work", "Workshop/Tools"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Deleting folders#Something cannot be moved to the trash]]
  it("brings back the lists that are gone already when another one can't be moved to the trash", async () => {
    const h = await setup({ files: { ...FILES, [`${TASKS}/Work/plan.png`]: "x" }, settings: SETTINGS });
    const trash = h.app.fileManager.trashFile.bind(h.app.fileManager);
    let calls = 0;
    h.app.fileManager.trashFile = async (file) => {
      if (++calls === 2) throw new Error("denied");
      await trash(file);
    };
    await deleteFolder(h, "Work");
    expect(calls).toBe(2);
    expect(h.notices.at(-1)).toBe('Couldn\'t change the folder "Work": denied');
    expect(h.file("Work/Plan")).toBe(FILES[`${TASKS}/Work/Plan.md`]);
    expect(h.file("Work/Admin/Tax")).toBe(FILES[`${TASKS}/Work/Admin/Tax.md`]);
    expect(h.saved.listOrder).toEqual(SETTINGS.listOrder);
    expect(h.saved.pinnedLists).toEqual(SETTINGS.pinnedLists);
    expect(h.saved.listColors).toMatchObject(SETTINGS.listColors);
    expect(h.store.canUndo).toBe(false);
  });

  // @tg: verifies:: [[openspec:task-lists#Undoing a folder deletion#Undo brings the folder back]]
  it("is one undo step, which brings back every list byte for byte with its settings", async () => {
    const h = await setup({ files: FILES, settings: SETTINGS });
    await h.click(h.$(".qx-circle", h.row("a"))!);
    const changed = h.file("Work/Plan");
    await deleteFolder(h, "Work");
    await undo(h);
    expect(h.notices.at(-1)).toBe('Undone: delete folder "Work"');
    expect(h.file("Work/Plan")).toBe(changed);
    expect(h.file("Work/Admin/Tax")).toBe(FILES[`${TASKS}/Work/Admin/Tax.md`]);
    expect(h.saved.listOrder).toEqual(SETTINGS.listOrder);
    expect(h.saved.pinnedLists).toEqual(SETTINGS.pinnedLists);
    expect(h.saved.listColors).toMatchObject(SETTINGS.listColors);
    expect(h.saved.listIcons).toEqual(SETTINGS.listIcons);
    expect(rows(h)).toEqual(["Home", "Zoo", "Work", "Plan", "Admin", "Tax"]);
    await undo(h);
    expect(h.file("Work/Plan")).toBe(FILES[`${TASKS}/Work/Plan.md`]);
    expect(h.store.canUndo).toBe(false);
  });

  // @tg: verifies:: [[openspec:task-lists#Undoing a folder deletion#A new list took a name]]
  it("gives a list a free name when a new one has its name, also one that no other deleted list had", async () => {
    const h = await setup({ files: { Home: "", "Work/Plan": "- [ ] a", "Work/Plan 2": "- [ ] b" }, settings: TREE });
    await h.click(h.$(".qx-circle", h.row("a"))!);
    await deleteFolder(h, "Work");
    await h.store.addList("Work/Plan");
    await undo(h); // the deletion: adding a list is no step
    expect(h.notices.at(-1)).toBe('Undone: delete folder "Work" (renamed: Work/Plan 3)');
    expect(h.file("Work/Plan")).toBe("# Plan\n\n");
    expect(h.lines("Work/Plan 2")).toEqual(["- [ ] b"]);
    expect(h.lines("Work/Plan 3")[0]).toMatch(/^- \[x\] a/);
    await undo(h);
    expect(h.lines("Work/Plan 3")).toEqual(["- [ ] a"]);
    expect(h.file("Work/Plan")).toBe("# Plan\n\n");
  });

  // @tg: verifies:: [[openspec:task-lists#Undoing a folder deletion#Undo that stops halfway]]
  it("goes on with the lists still missing when a file couldn't be written", async () => {
    const h = await setup({ files: FILES, settings: SETTINGS });
    await deleteFolder(h, "Work");
    const create = h.vault.create.bind(h.vault);
    let calls = 0;
    h.vault.create = async (path: string, data: string) => {
      if (++calls === 2) throw new Error("disk full");
      return create(path, data);
    };
    await undo(h);
    expect(h.notices.at(-1)).toBe('Couldn\'t undo: delete folder "Work". Nothing was lost; you can try again.');
    await undo(h);
    expect(h.store.lists.map((l) => l.name)).toEqual(["Home", "Work/Plan", "Work/Admin/Tax", "Zoo"]);
    expect(h.saved.pinnedLists).toEqual(SETTINGS.pinnedLists);
    expect(h.store.canUndo).toBe(false);
  });

  // @tg: verifies:: [[openspec:task-lists#Undoing a folder deletion#Folder above renamed since]]
  it("comes back in the folder above it after that was renamed", async () => {
    const h = await setup({ files: FILES, settings: SETTINGS });
    await deleteFolder(h, "Work/Admin");
    await renameFolder(h, "Work", "Job");
    await undo(h);
    expect(h.notices.at(-1)).toBe('Undone: delete folder "Job/Admin"');
    expect(h.file("Job/Admin/Tax")).toBe(FILES[`${TASKS}/Work/Admin/Tax.md`]);
    expect(h.saved.listOrder).toEqual(["Home", "Job/Plan", "Job/Admin/Tax", "Zoo"]);
    expect(at(h, "Work")).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-lists#Deleting folders#Logged]]
  it("is logged, and a renamed list can be opened from the entry of its undo", async () => {
    const h = await setup({ files: { Home: "", "Work/Plan": "- [ ] a", "Work/Tax": "" }, settings: TREE });
    await deleteFolder(h, "Work");
    await h.store.addList("Work/Plan");
    await undo(h);
    await flush(h);
    await openSection(h, "Activity");
    expect(h.$$(".qx-log-entry .qx-log-text").map((e) => e.textContent)).toEqual(['Undone: delete folder "Work"', 'Created list "Work/Plan"', 'Deleted folder "Work" (2 lists)']);
    await h.click(h.$(".qx-log-toggle")!);
    await h.click(h.$(".qx-log-task .qx-log-open")!);
    expect(h.view.ctx.activeListName).toBe("Work/Plan 2");
  });

  // @tg: verifies:: [[openspec:activity-log#Lists renamed since#Folder deleted and brought back]]
  it("leads a task deleted before to its list under the new name", async () => {
    const h = await setup({ files: { Home: "", "Work/Plan": "- [ ] a\n- [ ] b" }, settings: TREE });
    await h.store.remove(h.store.list("Work/Plan")!.tasks[0].id);
    await deleteFolder(h, "Work");
    await h.store.addList("Work/Plan");
    await undo(h);
    await flush(h);
    await openSection(h, "Recently deleted");
    await h.click(h.$$("button").find((b) => /Restore/.test(b.getAttribute("aria-label") ?? b.textContent ?? ""))!);
    await settle();
    expect(h.lines("Work/Plan 2")).toHaveLength(2);
    expect(h.lines("Work/Plan")).toEqual([]);
  });
});
