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
const menuTitles = (h: Harness) => h.menu.items.map((i) => (i.separator ? "-" : i.title));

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
    expect(menuTitles(h).slice(0, 1)).toEqual(["Add list"]);
    expect(menuTitles(h)).toContain("Rename folder");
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
