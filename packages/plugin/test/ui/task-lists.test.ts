// @vitest-environment jsdom
// UI tests for openspec/specs/task-lists/spec.md
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Harness } from "./harness";
import { MEMOS, settle, setup, text, TASKS } from "./harness";
import { deletedFile } from "./history";

const ALL = { defaultSection: "all" as const };
/** "Store list appearance in frontmatter" turned on */
const FM = { ...ALL, storeListAppearanceInFrontmatter: true };
const listLabels = (h: Harness) => h.railLabels(".qx-rail-lists .qx-rail-item");
const railEntry = (h: Harness, name: string) => h.$(`.qx-rail-lists [data-rail-key="lists:list:${name}"]`)!;
async function prompt(h: Harness, value: string) {
  await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, value);
  await h.click(h.button("OK", h.modal.contentEl));
}
async function rename(h: Harness, name: string) {
  await h.type(h.modal.contentEl.querySelector(".qx-list-name") as HTMLInputElement, name);
  await h.click(h.button("Apply", h.modal.contentEl));
}
async function listMenu(h: Harness, name: string, ...path: string[]) {
  await h.contextmenu(railEntry(h, name));
  await h.chooseMenu(...path);
}
function favorites(h: Harness): string[] {
  const out: string[] = [];
  let el = h.byText(".qx-rail-group-row", "My favorites").nextElementSibling as HTMLElement | null;
  while (el && !el.classList.contains("qx-rail-group-row")) {
    if (el.classList.contains("qx-rail-item")) out.push(text(el.querySelector(".qx-rail-label")));
    el = el.nextElementSibling as HTMLElement | null;
  }
  return out;
}

/** The names of a new installation's lists in an Obsidian set to `language`; the default settings follow it when their module loads, so the plugin is loaded anew */
async function newInstallLists(language: "en" | "zh", files: Record<string, string>) {
  localStorage.setItem("language", language);
  vi.resetModules();
  try {
    const fresh: typeof import("./harness") = await import("./harness");
    const h = await fresh.setup({ lang: language, files, rawData: undefined });
    try {
      return h.store.lists.map((l) => l.name);
    } finally {
      for (const leaf of [...h.app.workspace.leaves]) await leaf.detach();
      h.plugin.onunload();
    }
  } finally {
    localStorage.removeItem("language");
    vi.resetModules();
  }
}

describe("task lists", () => {
  describe("discovery", () => {
    // @tg: verifies:: [[openspec:task-lists#List discovery#Default task folder]]
    // @tg: verifies:: [[openspec:task-lists#List discovery#Chinese default task folder]]
    it.each([
      { language: "en" as const, folder: "Projects/Tasks", list: "English" },
      { language: "zh" as const, folder: "项目/事项", list: "Chinese" },
    ])("reads the lists of a new installation from $folder when Obsidian is set to $language", async ({ language, list }) => {
      const files = { "Projects/Tasks/English.md": "# English\n", "项目/事项/Chinese.md": "# Chinese\n" };
      expect(await newInstallLists(language, files)).toEqual([list]);
    });

    // @tg: verifies:: [[openspec:task-lists#List discovery#Vault root as task folder]]
    it("reads every note of the vault as a list when the task folder is /", async () => {
      const h = await setup({ files: { "Inbox.md": "# Inbox\n", "Work/Projects.md": "# Projects\n" }, settings: { ...ALL, folder: "/" } });
      expect(listLabels(h)).toHaveLength(2);
      expect(h.store.lists.map((l) => l.name)).toEqual(["Inbox", "Work/Projects"]);
    });

    // @tg: verifies:: [[openspec:task-lists#List discovery#Other files are not lists]]
    it("ignores notes outside the task folder and files that are not Markdown", async () => {
      const files = { "Notes/idea.md": "- [ ] x", "Tasks/image.png": "", "Tasks/Home.md": "# Home\n" };
      const h = await setup({ files, settings: { ...ALL, folder: "Tasks" } });
      expect(h.store.lists.map((l) => l.name)).toEqual(["Home"]);
      expect(listLabels(h)).toEqual(["Home"]);
    });

    // @tg: verifies:: [[openspec:task-lists#List discovery#Lists in subfolders]]
    it("names lists by their path relative to the task folder", async () => {
      const h = await setup({ files: { "Tasks/Inbox.md": "# Inbox\n", "Tasks/Work/Projects.md": "# Projects\n" }, settings: { ...ALL, folder: "Tasks" } });
      expect(h.store.lists.map((l) => l.name)).toEqual(["Inbox", "Work/Projects"]);
      expect(h.$$(".qx-list-section").map((s) => s.dataset.list)).toEqual(["Inbox", "Work/Projects"]);
    });

    // @tg: verifies:: [[openspec:task-lists#List discovery#Memo folder nested in the task folder]]
    it("does not treat memos as lists when the task folder is the vault root", async () => {
      const h = await setup({ files: { "Inbox.md": "# Inbox\n", "Memos/idea.md": "text" }, settings: { ...ALL, folder: "/", memoFolder: "Memos" } });
      expect(h.store.lists.map((l) => l.name)).toEqual(["Inbox"]);
    });

    // @tg: verifies:: [[openspec:task-lists#List discovery]]
    it("ignores Markdown files outside the task folder", async () => {
      const h = await setup({ files: { Home: "", "Elsewhere/note.md": "- [ ] not a task" }, settings: ALL });
      expect(h.store.lists.map((l) => l.name)).toEqual(["Home"]);
      expect(h.queryRow("not a task")).toBeNull();
    });
  });

  describe("placeholder inbox", () => {
    // @tg: verifies:: [[openspec:task-lists#Placeholder inbox#First task in a new vault]]
    it("creates the task folder and Inbox.md with the first task", async () => {
      const h = await setup({ files: {}, settings: ALL });
      expect(h.vault.has(TASKS)).toBe(false);
      expect(listLabels(h)).toEqual(["Inbox"]);
      await h.click(h.$(".qx-header-add")!);
      await h.type(h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement, "first");
      await h.click(h.button("Create task", h.modal.contentEl));
      expect(h.vault.has(TASKS)).toBe(true);
      expect(h.lines("Inbox")).toEqual(["- [ ] first"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Placeholder inbox#Placeholder without a file]]
    it("shows one empty list Inbox in an empty vault and creates no file", async () => {
      const h = await setup({ files: {}, settings: ALL });
      expect(listLabels(h)).toEqual(["Inbox"]);
      expect(h.$$(".qx-list-section").map((s) => s.dataset.list)).toEqual(["Inbox"]);
      expect(h.titles()).toEqual([]);
      expect(h.vault.writes).toEqual([]);
      expect(h.vault.getFiles()).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-lists#Placeholder inbox]]
    // @tg: verifies:: [[openspec:task-lists#Placeholder inbox#Chinese placeholder]]
    it("offers the localized inbox without creating a file", async () => {
      const h = await setup({ files: {}, settings: ALL, lang: "zh" });
      expect(h.store.lists.map((l) => l.name)).toEqual(["收件箱"]);
      expect(h.vault.writes).toEqual([]);
    });
  });

  describe("order", () => {
    // @tg: verifies:: [[openspec:task-lists#List order#Drag a list in the sidebar]]
    it("reorders lists by dragging in the sidebar and keeps the order after a restart", async () => {
      const h = await setup({ files: { A: "", B: "", C: "" }, settings: ALL });
      await h.drag(railEntry(h, "C"), railEntry(h, "A"));
      expect(listLabels(h)).toEqual(["C", "A", "B"]);
      expect(h.saved.listOrder).toEqual(["C", "A", "B"]);
      await h.restart();
      expect(listLabels(h)).toEqual(["C", "A", "B"]);
    });

    // @tg: verifies:: [[openspec:task-lists#List order#Drag a list down]]
    it("places a list dragged down after the one it is dropped on", async () => {
      const h = await setup({ files: { A: "", B: "", C: "" }, settings: ALL });
      await h.drag(railEntry(h, "A"), railEntry(h, "B"));
      expect(listLabels(h)).toEqual(["B", "A", "C"]);
    });

    // @tg: verifies:: [[openspec:task-lists#List order]]
    it("puts lists missing from the saved order after it by name and moves lists with the menu", async () => {
      const h = await setup({ files: { A: "", B: "", C: "", D: "" }, settings: { ...ALL, listOrder: ["C", "A"] } });
      expect(listLabels(h)).toEqual(["C", "A", "B", "D"]);
      await listMenu(h, "B", "Move up / left");
      expect(listLabels(h)).toEqual(["C", "B", "A", "D"]);
      await listMenu(h, "C", "Move down / right");
      expect(listLabels(h)).toEqual(["B", "C", "A", "D"]);
      expect(h.saved.listOrder).toEqual(["B", "C", "A", "D"]);
    });

    // @tg: verifies:: [[openspec:task-lists#List order#Lists not in the saved order]]
    it("lists the saved order first and the other lists after it by name", async () => {
      const h = await setup({ files: { Zoo: "", Home: "", Errands: "", Work: "" }, settings: { ...ALL, listOrder: ["Work", "Home"] } });
      expect(listLabels(h)).toEqual(["Work", "Home", "Errands", "Zoo"]);
    });

    // @tg: verifies:: [[openspec:task-lists#List order#Move with the list menu]]
    it("moves a list by one place with Move up / left and Move down / right", async () => {
      const h = await setup({ files: { A: "", B: "", C: "" }, settings: ALL });
      await listMenu(h, "C", "Move up / left");
      expect(listLabels(h)).toEqual(["A", "C", "B"]);
      await listMenu(h, "A", "Move down / right");
      expect(listLabels(h)).toEqual(["C", "A", "B"]);
    });
  });

  describe("creating lists", () => {
    // @tg: verifies:: [[openspec:task-lists#Creating lists#New list in a subfolder]]
    it("creates Work/Q1_Plan.md with its heading", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await prompt(h, "Work/Q1:Plan");
      expect(h.vault.text(`${TASKS}/Work/Q1_Plan.md`)).toMatch(/^# Q1_Plan\n*$/);
      expect(h.store.list("Work/Q1_Plan")).toBeTruthy();
    });

    // @tg: verifies:: [[openspec:task-lists#Creating lists#From the list suggestions]]
    it("creates a list from New list in the list suggestions of the New task dialog", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.click(h.$(".qx-header-add")!);
      await h.advance(30);
      await h.type(h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement, "Garden");
      await h.click(document.querySelector<HTMLElement>(".suggestion-container .qx-list-suggestion-new")!);
      expect(h.vault.text(`${TASKS}/Garden.md`)).toMatch(/^# Garden\n*$/);
      expect(listLabels(h)).toContain("Garden");
    });

    // @tg: verifies:: [[openspec:task-lists#Creating lists#From the sidebar]]
    it("creates a list from + in the heading of My lists", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.click(h.$(".qx-rail-plus[aria-label='New list']", h.byText(".qx-rail-group-row", "My lists"))!);
      await prompt(h, "Garden");
      expect(h.vault.has(`${TASKS}/Garden.md`)).toBe(true);
      expect(listLabels(h)).toContain("Garden");
    });

    // @tg: verifies:: [[openspec:task-lists#Creating lists#From the kanban board]]
    it("creates a list from the New list column of the kanban board", async () => {
      const h = await setup({ files: { Home: "" }, settings: { ...ALL, boardLayout: "kanban" } });
      await h.click(h.byText(".qx-col-add", "New list"));
      await prompt(h, "Garden");
      expect(h.vault.has(`${TASKS}/Garden.md`)).toBe(true);
      expect(listLabels(h)).toContain("Garden");
    });

    // @tg: verifies:: [[openspec:task-lists#Creating lists#Name trimmed and segments dropped]]
    it("trims the name and drops empty, . and .. segments", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await prompt(h, "  Work//./../Admin  ");
      expect(h.vault.getMarkdownFiles().map((f) => f.path).sort()).toEqual([`${TASKS}/Home.md`, `${TASKS}/Work/Admin.md`]);
    });

    // @tg: verifies:: [[openspec:task-lists#Creating lists]]
    it("trims the name, replaces forbidden characters, drops empty and dot segments, and works from the kanban column", async () => {
      const h = await setup({ files: { Home: "" }, settings: { ...ALL, boardLayout: "kanban" } });
      await h.click(h.$(".qx-col-add")!);
      await prompt(h, '  ./a//../b*c?"d<e>f|g\\h  ');
      expect(h.vault.has(`${TASKS}/a/b_c__d_e_f_g_h.md`)).toBe(true);
      expect(h.notices.at(-1)).toMatch(/^Created "/);
    });
  });

  describe("duplicate and new list files", () => {
    // @tg: verifies:: [[openspec:task-lists#Duplicate and new list files#Duplicate name]]
    it("shows a notice and changes no file for an existing name", async () => {
      const h = await setup({ files: { Home: "- [ ] keep" }, settings: ALL });
      const writes = h.vault.writes.length;
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await prompt(h, "Home");
      expect(h.notices.at(-1)).toBe('A list named "Home" already exists');
      expect(h.vault.writes.length).toBe(writes);
      expect(h.lines("Home")).toEqual(["- [ ] keep"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Duplicate and new list files#New list file]]
    it("shows a new list before the others, also when their order was never saved", async () => {
      const h = await setup({ files: { Inbox: "", Work: "" }, settings: ALL });
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await prompt(h, "Garden");
      expect(listLabels(h)).toEqual(["Garden", "Inbox", "Work"]);
      expect(h.file("Garden")).toMatch(/^# Garden\n*$/);
      expect(h.saved.listColors.Garden).toBeTruthy();
    });

    // @tg: verifies:: [[openspec:task-lists#Duplicate and new list files#New list file from a template]]
    it("starts a new list with the tasks of the chosen list template", async () => {
      const h = await setup({ files: { Inbox: "", Work: "", "Projects/Templates/Lists/Project.md": "# Project\n\n- [ ] Design\n" }, settings: ALL });
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await h.type(h.modal.contentEl.querySelector(".qx-modal-input") as HTMLInputElement, "Shop");
      await h.change(h.modal.contentEl.querySelector(".qx-newlist-select") as HTMLSelectElement, "0");
      await h.click(h.button("OK", h.modal.contentEl));
      expect(h.file("Shop")).toBe("# Shop\n\n- [ ] Design\n");
      expect(listLabels(h)).toEqual(["Shop", "Inbox", "Work"]);
      expect(h.saved.listColors.Shop).toBeTruthy();
    });

    // @tg: verifies:: [[openspec:task-lists#Duplicate and new list files]]
    it("gives a new list a color and puts it on top of the list order", async () => {
      const h = await setup({ files: { B: "", A: "" }, settings: { ...ALL, listOrder: ["B", "A"] } });
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await prompt(h, "Zebra");
      expect(listLabels(h)).toEqual(["Zebra", "B", "A"]);
      expect(h.saved.listOrder).toEqual(["Zebra", "B", "A"]);
      expect(h.saved.listColors.Zebra).toBeTruthy();
    });

    // @tg: verifies:: [[openspec:task-lists#Duplicate and new list files#New list in an existing folder]]
    it("puts a new list on top of its folder and leaves the folder in its place", async () => {
      const h = await setup({ files: { "Home/x": "", "Work/a": "", Inbox: "" }, settings: { ...ALL, listOrder: ["Inbox", "Home/x"], listTreeView: true } });
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await prompt(h, "Work/z");
      expect(h.saved.listOrder).toEqual(["Inbox", "Home/x", "Work/z", "Work/a"]);
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["Inbox", "Home", "x", "Work", "z", "a"]);
    });

    // @tg: verifies:: [[openspec:task-lists#List order#List file added outside the plugin]]
    it("shows a list file added to the vault after the ordered lists", async () => {
      const h = await setup({ files: { B: "" }, settings: { ...ALL, listOrder: ["B"] } });
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await prompt(h, "Zebra");
      await h.vault.create(`${TASKS}/Aardvark.md`, "# Aardvark\n");
      await h.restart();
      expect(listLabels(h)).toEqual(["Zebra", "B", "Aardvark"]);
    });
  });

  describe("renaming", () => {
    // @tg: verifies:: [[openspec:task-lists#Renaming lists#Rename keeps appearance]]
    // @tg: verifies:: [[openspec:task-lists#Renaming lists#Rename keeps the icon]]
    it("moves the file, replaces the heading and keeps color, icon, position and pin", async () => {
      const h = await setup({
        files: { A: "", Home: "- [ ] dishes" },
        settings: { ...ALL, listColors: { Home: "green", A: "blue" }, listIcons: { Home: "star" }, pinnedLists: ["Home"], listOrder: ["Home", "A"] },
      });
      await listMenu(h, "Home", "Edit list");
      expect((h.modal.contentEl.querySelector("input") as HTMLInputElement).value).toBe("Home");
      await rename(h, "Family");
      expect(h.vault.has(`${TASKS}/Home.md`)).toBe(false);
      expect(h.file("Family")).toBe("# Family\n\n- [ ] dishes\n");
      expect(h.saved.listColors.Family).toBe("green");
      expect(h.saved.listIcons.Family).toBe("star");
      expect(h.saved.pinnedLists).toEqual(["Family"]);
      expect(listLabels(h)).toEqual(["Family", "A"]);
      expect(favorites(h)).toEqual(["Family"]);
      expect(h.notices.at(-1)).toBe('Renamed to "Family"');
    });

    // @tg: verifies:: [[openspec:task-lists#Renaming lists]]
    it("creates folders for the new path and refuses an existing target", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: ALL });
      await listMenu(h, "Home", "Edit list");
      await rename(h, "Private/Home");
      expect(h.file("Private/Home")).toMatch(/^# Home\n*$/);
      await listMenu(h, "Work", "Edit list");
      await rename(h, "Private/Home");
      expect(h.notices.at(-1)).toBe('A list named "Private/Home" already exists');
      expect(h.vault.has(`${TASKS}/Work.md`)).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-lists#Renaming lists#Rename into a subfolder]]
    it("creates the folder of the new name and keeps the list's position", async () => {
      const h = await setup({ files: { A: "", Home: "- [ ] dishes", Z: "" }, settings: { ...ALL, listOrder: ["Z", "Home", "A"] } });
      expect(h.vault.has(`${TASKS}/Private`)).toBe(false);
      await listMenu(h, "Home", "Edit list");
      await rename(h, "Private/Home");
      expect(h.vault.has(`${TASKS}/Private`)).toBe(true);
      expect(h.vault.has(`${TASKS}/Home.md`)).toBe(false);
      expect(h.file("Private/Home")).toBe("# Home\n\n- [ ] dishes\n");
      expect(h.store.lists.map((l) => l.name)).toEqual(["Z", "Private/Home", "A"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Renaming lists#Target exists]]
    it("shows a notice and changes no file when a list with the new name exists", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Family: "- [ ] f" }, settings: ALL });
      const before = [h.file("Home"), h.file("Family")];
      const writes = h.vault.writes.length;
      await listMenu(h, "Home", "Edit list");
      await rename(h, "Family");
      expect(h.notices.at(-1)).toBe('A list named "Family" already exists');
      expect([h.file("Home"), h.file("Family")]).toEqual(before);
      expect(h.vault.writes.length).toBe(writes);
    });

    // @tg: verifies:: [[openspec:task-lists#Renaming lists#Refused name]]
    it("keeps the dialog open and saves nothing when the name is taken or empty", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Family: "" }, settings: FM });
      const before = h.file("Home");
      await listMenu(h, "Home", "Edit list");
      const m = h.modal.contentEl;
      await h.click(m.querySelector(".qx-appear-swatch.c-teal")!);
      await rename(h, "Family");
      expect(h.modal.contentEl).toBe(m);
      await rename(h, "  ");
      expect(h.notices.at(-1)).toBe("Give the list a name");
      expect(h.file("Home")).toBe(before);
      await rename(h, "Home 2");
      expect(h.file("Home 2")).toBe("---\ncolor: teal\n---\n# Home 2\n\n- [ ] h\n");
    });

    // @tg: verifies:: [[openspec:task-lists#Renaming lists#Rename with other changes]]
    it("saves a new name together with the appearance and the defaults", async () => {
      const h = await setup({ files: { Misc: "- [ ] a" }, settings: FM });
      await listMenu(h, "Misc", "Edit list");
      const m = h.modal.contentEl;
      await h.click(m.querySelector(".qx-appear-swatch.c-teal")!);
      await h.type(m.querySelector(".qx-appear-default-tags") as HTMLInputElement, "#out");
      await rename(h, "Errands");
      expect(h.vault.has(`${TASKS}/Misc.md`)).toBe(false);
      expect(h.file("Errands")).toBe("---\ncolor: teal\ndefault-tags: [out]\n---\n# Errands\n\n- [ ] a\n");
    });

    // @tg: verifies:: [[openspec:task-lists#Renaming lists#Default icon of the old name]]
    it("keeps the icon shown in the dialog when the new name has another default icon", async () => {
      const h = await setup({ files: { Misc: "" }, settings: ALL });
      await listMenu(h, "Misc", "Edit list");
      await rename(h, "Fitness");
      expect(railEntry(h, "Fitness").querySelector(".qx-list-ic")!.getAttribute("data-icon")).toBe("folder");
      expect(h.saved.listIcons.Fitness).toBe("folder");
    });

    // @tg: verifies:: [[openspec:task-lists#Renaming lists#Characters a file name can't have]]
    it("keeps showing a renamed list whose name was cleaned up for the file system", async () => {
      const h = await setup({ files: { Home: "", Work: "- [ ] w" }, settings: ALL });
      await h.click(h.railItem("Work"));
      await listMenu(h, "Work", "Edit list");
      await rename(h, "Work: 2027");
      expect(text(h.$(".qx-title"))).toBe("Work_ 2027");
      expect(h.titles()).toEqual(["w"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Renaming lists#Name field]]
    it("focuses the name with its text selected, previews what is typed and applies on Enter", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await listMenu(h, "Home", "Edit list");
      await h.advance(50);
      const input = h.modal.contentEl.querySelector(".qx-list-name") as HTMLInputElement;
      expect(document.activeElement).toBe(input);
      expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4]);
      await h.type(input, "Family");
      expect(text(h.modal.contentEl.querySelector(".qx-appear-name"))).toBe("Family");
      await h.press("Enter", {}, input);
      expect(h.file("Family")).toMatch(/^# Family\n*$/);
    });
  });

  describe("filters on a renamed or deleted list", () => {
    const files = { Home: "- [ ] h 📅 2026-12-05", Work: "- [ ] w 📅 2026-12-05" };
    const pills = (h: Harness) => h.$$(".qx-filterbar .qx-filter-pill.is-active").map(text);

    // @tg: verifies:: [[openspec:main-view#List filter#Filtered list renamed]]
    it("renames the list filter with the list", async () => {
      const h = await setup({ files, settings: { daySpan: 1 } });
      h.ctx.filters = [{ kind: "list", value: "Work", negated: false }];
      h.ctx.render();
      await listMenu(h, "Work", "Edit list");
      await rename(h, "Job");
      expect(pills(h)).toEqual(["Job ×"]);
      expect(h.titles()).toEqual(["w"]);
    });

    // @tg: verifies:: [[openspec:main-view#List filter#Filtered list deleted]]
    it("drops the filters of a deleted list", async () => {
      const h = await setup({ files, settings: { defaultSection: "matrix" } });
      h.ctx.filters = [{ kind: "list", value: "Work", negated: false }];
      h.ctx.quadListFilter = "Work";
      h.ctx.render();
      await listMenu(h, "Work", "Delete list");
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(h.ctx.filters).toEqual([]);
      expect(h.ctx.quadListFilter).toBe("");
      expect(h.titles()).toEqual(["h"]);
    });

    // @tg: verifies:: [[openspec:main-view#List filter#Filtered list gone from the vault]]
    it("ignores a filter on a list that no longer exists", async () => {
      const h = await setup({ files, settings: { daySpan: 1 } });
      h.ctx.filters = [{ kind: "list", value: "Work", negated: false }];
      h.ctx.render();
      expect(h.titles()).toEqual(["w"]);
      await h.store.renameList("Work", "Job");
      h.ctx.render();
      expect(h.titles().sort()).toEqual(["h", "w"]);
    });
  });

  // @tg: verifies:: [[openspec:task-lists#Renaming lists#Rename the open list]]
  it("keeps showing a list renamed on its own page", async () => {
    const h = await setup({ files: { Home: "- [ ] h", Work: "- [ ] w" }, settings: ALL });
    await h.click(h.railItem("Work"));
    await listMenu(h, "Work", "Edit list");
    await rename(h, "Job");
    expect(text(h.$(".qx-title"))).toBe("Job");
    expect(h.titles()).toEqual(["w"]);
  });

  describe("deleting", () => {
    // @tg: verifies:: [[openspec:task-lists#Deleting lists#Delete the open list]]
    it("trashes the shown list after confirmation, notifies and shows All", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Old: "- [ ] o1\n- [ ] o2" }, settings: ALL });
      await h.click(h.railItem("Old"));
      await listMenu(h, "Old", "Delete list");
      expect(h.modal.contentEl.textContent).toContain('Delete the list "Old" and its 2 tasks?');
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(h.app.fileManager.trashed).toEqual([`${TASKS}/Old.md`]);
      expect(h.notices.at(-1)).toBe('Deleted "Old"');
      expect(h.railItem("All").classList).toContain("is-active");
      expect(text(h.$(".qx-title"))).toBe("All");
    });

    // @tg: verifies:: [[openspec:task-lists#Deleting lists]]
    it("removes the list's color, icon, order entry and pin", async () => {
      const h = await setup({
        files: { Home: "", Old: "" },
        settings: { ...ALL, listColors: { Old: "rose", Home: "blue" }, listIcons: { Old: "star" }, pinnedLists: ["Old"], listOrder: ["Old", "Home"] },
      });
      await listMenu(h, "Old", "Delete list");
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(h.saved.listColors.Old).toBeUndefined();
      expect(h.saved.listIcons.Old).toBeUndefined();
      expect(h.saved.pinnedLists).toEqual([]);
      expect(h.saved.listOrder).toEqual(["Home"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Deleting lists#Confirmation dialog]]
    // @tg: verifies:: [[openspec:task-lists#Deleting lists#Cancel deleting]]
    it("names the list and its number of tasks in the question, and keeps the list on Cancel", async () => {
      const h = await setup({ files: { Home: "", Old: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
      await listMenu(h, "Old", "Delete list");
      expect(h.modal.contentEl.textContent).toContain('Delete the list "Old" and its 3 tasks?');
      await h.click(h.button("Cancel", h.modal.contentEl));
      expect(h.modals).toHaveLength(0);
      expect(h.app.fileManager.trashed).toEqual([]);
      expect(h.lines("Old")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
      expect(listLabels(h)).toContain("Old");
    });

    // @tg: verifies:: [[openspec:task-lists#Deleting lists#Appearance and pin removed]]
    it("takes the list out of the favorites and gives a new list of that name a default color and icon", async () => {
      const h = await setup({ files: { Home: "", Old: "" }, settings: { ...ALL, listColors: { Old: "rose", Home: "blue" }, listIcons: { Old: "star" }, pinnedLists: ["Old"] } });
      const icon = () => railEntry(h, "Old").querySelector(".qx-list-ic")!;
      expect(favorites(h)).toEqual(["Old"]);
      expect([icon().getAttribute("data-icon"), icon().classList.contains("c-rose")]).toEqual(["star", true]);
      await listMenu(h, "Old", "Delete list");
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(favorites(h)).toEqual([]);
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await prompt(h, "Old");
      expect(favorites(h)).toEqual([]);
      expect([icon().getAttribute("data-icon"), icon().classList.contains("c-green")]).toEqual(["folder", true]);
    });

    // @tg: verifies:: [[openspec:task-lists#Deleting lists#Delete another list]]
    it("keeps Matrix open when a list is deleted from the sidebar", async () => {
      const h = await setup({ files: { Home: "", Old: "" }, settings: { defaultSection: "matrix" } });
      expect(text(h.$(".qx-title"))).toBe("Matrix");
      await listMenu(h, "Old", "Delete list");
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(listLabels(h)).toEqual(["Home"]);
      expect(text(h.$(".qx-title"))).toBe("Matrix");
      expect(h.railItem("Matrix").classList).toContain("is-active");
    });
  });

  describe("color and icon", () => {
    // @tg: verifies:: [[openspec:task-lists#List color and icon#Default color]]
    it("gives a new list purple when blue and green are used", async () => {
      const h = await setup({ files: { A: "", B: "" }, settings: { ...ALL, listColors: { A: "blue", B: "green" } } });
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await prompt(h, "C");
      expect(h.saved.listColors.C).toBe("purple");
      expect(railEntry(h, "C").querySelector(".qx-list-ic")!.classList).toContain("c-purple");
      expect(h.file("C")).toBe("# C\n\n");
    });

    // @tg: verifies:: [[openspec:task-lists#List color and icon]]
    // @tg: verifies:: [[openspec:task-lists#List color and icon#Colors and icons offered]]
    it("offers 12 colors and 48 icons on three pages, assigns and saves colors for lists without one, cycling when all are used", async () => {
      const colors = ["blue", "green", "purple", "orange", "teal", "rose", "indigo", "amber", "pink", "sky", "emerald", "slate"];
      const files = Object.fromEntries(colors.map((_, i) => [`L${String(i).padStart(2, "0")}`, ""]));
      const h = await setup({ files: { ...files, Z: "" }, settings: ALL });
      const saved = h.saved.listColors;
      expect(colors.map((_, i) => saved[`L${String(i).padStart(2, "0")}`])).toEqual(colors);
      expect(colors).toContain(saved.Z);

      await h.contextmenu(railEntry(h, "Z"));
      await h.chooseMenu("Edit list");
      expect(h.modal.contentEl.querySelectorAll(".qx-appear-swatch:not(.qx-appear-custom)")).toHaveLength(12);
      const ids = new Set<string>();
      for (let page = 0; page < 3; page++) {
        const icons = [...h.modal.contentEl.querySelectorAll<HTMLElement>(".qx-appear-icon-btn")];
        expect(icons).toHaveLength(16);
        for (const ic of icons) ids.add(ic.dataset.icon!);
        await h.click(h.modal.contentEl.querySelector(".qx-appear-page[aria-label='More icons']")!);
      }
      expect(ids.size).toBe(48);
    });

    // @tg: verifies:: [[openspec:task-lists#Swipes on the icons#Swipe to the next page and back]]
    // @tg: verifies:: [[openspec:task-lists#Swipes on the icons#Scroll, short swipe or no page]]
    it("turns the pages of icons with swipes, but not on a scroll, a short swipe or past the ends", async () => {
      const h = await setup({ files: { Work: "" }, settings: ALL });
      await h.contextmenu(railEntry(h, "Work"));
      await h.chooseMenu("Edit list");
      const icons = () => [...h.modal.contentEl.querySelectorAll<HTMLElement>(".qx-appear-icon-btn")];
      const chosen = () => h.modal.contentEl.querySelector<HTMLElement>(".qx-appear-badge")!.dataset.icon;
      /** Swipe over the icons from the middle of the screen, then the first icon shown */
      const swipe = async (dx: number, dy = 0, x = 400) => {
        const moves = await h.swipe(icons()[5], [{ x, y: 300 }, { x: x + dx, y: 300 + dy }]);
        return [icons()[0].dataset.icon, moves.some((m) => m.defaultPrevented)];
      };
      expect(await swipe(80)).toEqual(["folder", true]);
      expect(await swipe(-30)).toEqual(["folder", true]);
      expect(await swipe(-60, 100)).toEqual(["folder", false]);
      expect(await swipe(80, 0, 10)).toEqual(["folder", false]);
      expect(await swipe(-80)).toEqual(["car-front", true]);
      expect(await swipe(-80)).toEqual(["basketball", true]);
      expect(await swipe(-80)).toEqual(["basketball", true]);
      expect(await swipe(80)).toEqual(["car-front", true]);
      expect(await swipe(80)).toEqual(["folder", true]);
      expect(chosen()).toBe("briefcase");
    });

    // @tg: verifies:: [[openspec:task-lists#List color and icon#Palette cycles]]
    it("starts again with blue for a new list when all 12 colors are used", async () => {
      const colors = ["blue", "green", "purple", "orange", "teal", "rose", "indigo", "amber", "pink", "sky", "emerald", "slate"];
      const h = await setup({ files: Object.fromEntries(colors.map((c) => [`L-${c}`, ""])), settings: { ...ALL, listColors: Object.fromEntries(colors.map((c) => [`L-${c}`, c])) } });
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await prompt(h, "New");
      expect(h.saved.listColors.New).toBe("blue");
    });

    // @tg: verifies:: [[openspec:task-lists#List color and icon#Default color is saved]]
    it("keeps an assigned color after another list is deleted and Obsidian restarts", async () => {
      const h = await setup({ files: { A: "", B: "" }, settings: { ...ALL, listColors: { A: "blue" } } });
      const color = () => railEntry(h, "B").querySelector(".qx-list-ic")!.className.match(/\bc-(\w+)/)![1];
      expect(color()).toBe("green");
      await listMenu(h, "A", "Delete list");
      await h.click(h.button("Delete", h.modal.contentEl));
      await h.restart();
      expect(color()).toBe("green");
    });
  });

  describe("default list icon", () => {
    // @tg: verifies:: [[openspec:task-lists#Default list icon#Default icon from the name]]
    it("shows the heart icon for Fitness until another is picked", async () => {
      const h = await setup({ files: { Fitness: "" }, settings: ALL });
      const icon = () => railEntry(h, "Fitness").querySelector(".qx-list-ic")!.getAttribute("data-icon");
      expect(icon()).toBe("heart");
      await h.contextmenu(railEntry(h, "Fitness"));
      await h.chooseMenu("Edit list");
      await h.click(h.modal.contentEl.querySelector(".qx-appear-icon-btn[data-icon='star']")!);
      await h.click(h.button("Apply", h.modal.contentEl));
      expect(icon()).toBe("star");
    });

    // @tg: verifies:: [[openspec:task-lists#Default list icon]]
    // @tg: verifies:: [[openspec:task-lists#Default list icon#Icons from English names]]
    it("derives icons from English and Chinese keywords", async () => {
      const names = { "Side project": "rocket", Work: "briefcase", Reading: "book-open", Family: "home", Investing: "trending-up", Hobbies: "flame", Misc: "folder", 学习: "book-open", 工作: "briefcase" };
      const h = await setup({ files: Object.fromEntries(Object.keys(names).map((n) => [n, ""])), settings: ALL });
      const got = Object.fromEntries(Object.keys(names).map((n) => [n, railEntry(h, n).querySelector(".qx-list-ic")!.getAttribute("data-icon")]));
      expect(got).toEqual(names);
    });

    // @tg: verifies:: [[openspec:task-lists#Default list icon#Icons of the later pages from names]]
    // @tg: verifies:: [[openspec:task-lists#Default list icon#Keyword inside a word]]
    it("derives the icons of the later pages from whole words, after the older keywords", async () => {
      const names = { "Travel 2027": "plane", Groceries: "shopping-cart", Car: "car-front", "Chess tournament": "award", 音乐: "eighth-notes", "Work trip": "briefcase", Cards: "folder", Startup: "folder" };
      const h = await setup({ files: Object.fromEntries(Object.keys(names).map((n) => [n, ""])), settings: ALL });
      const got = Object.fromEntries(Object.keys(names).map((n) => [n, railEntry(h, n).querySelector(".qx-list-ic")!.getAttribute("data-icon")]));
      expect(got).toEqual(names);
    });

    // @tg: verifies:: [[openspec:task-lists#Default list icon#Icons from Chinese names]]
    it("derives icons from Chinese names", async () => {
      const names = { 项目: "rocket", 工作: "briefcase", 学习: "book-open", 家庭: "home", 理财: "trending-up", 兴趣: "flame", 健身: "heart" };
      const h = await setup({ files: Object.fromEntries(Object.keys(names).map((n) => [n, ""])), settings: ALL });
      const got = Object.fromEntries(Object.keys(names).map((n) => [n, railEntry(h, n).querySelector(".qx-list-ic")!.getAttribute("data-icon")]));
      expect(got).toEqual(names);
    });
  });

  describe("list appearance dialog", () => {
    // @tg: verifies:: [[openspec:task-lists#List appearance dialog#Apply appearance]]
    it("applies teal and the star icon everywhere and saves them", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: FM });
      await h.click(h.$(".qx-list-section[data-list='Home'] .qx-list-ic")!);
      expect(h.modal.titleEl.textContent).toBe("Edit list");
      await h.click(h.modal.contentEl.querySelector(".qx-appear-swatch.c-teal")!);
      await h.click(h.modal.contentEl.querySelector(".qx-appear-icon-btn[data-icon='star']")!);
      await h.click(h.button("Apply", h.modal.contentEl));
      expect(h.file("Home")).toBe("---\nicon: star\ncolor: teal\n---\n# Home\n\n- [ ] a\n");
      expect(h.saved.listColors.Home).toBeUndefined();
      expect(h.saved.listIcons.Home).toBeUndefined();
      for (const ic of [railEntry(h, "Home").querySelector(".qx-list-ic")!, h.$(".qx-list-section[data-list='Home'] .qx-list-ic")!]) {
        expect(ic.classList).toContain("c-teal");
        expect(ic.getAttribute("data-icon")).toBe("star");
      }
    });

    // @tg: verifies:: [[openspec:task-lists#List appearance dialog]]
    it("ends the colors with the Custom color swatch, selected for a hex list, and does not count a hex list as using a theme color", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: '---\ncolor: "#2563eb"\n---\n# Work\n', Home: "" }, settings: { ...FM, listColors: { Home: "blue" } } });
      await listMenu(h, "Work", "Edit list");
      const m = h.modal.contentEl;
      const swatches = [...m.querySelectorAll<HTMLElement>(".qx-appear-swatch")];
      expect(swatches).toHaveLength(13);
      const custom = swatches[12];
      expect(custom.classList).toContain("qx-appear-custom");
      expect(custom.style.getPropertyValue("--qx-c")).toBe("#2563eb");
      expect(custom.classList).toContain("is-on");
      expect(m.querySelectorAll(".qx-appear-swatch.is-on")).toHaveLength(1);
      expect(text(m.querySelector(".qx-appear-sub"))).toContain("#2563eb");
      expect((m.querySelector(".qx-appear-badge") as HTMLElement).style.getPropertyValue("--qx-c")).toBe("#2563eb");
      await h.click(h.button("Cancel", m));
      await listMenu(h, "Home", "Edit list");
      expect(h.modal.contentEl.querySelector(".qx-appear-swatch.c-blue")!.getAttribute("aria-label")).not.toContain("Work");
    });

    // @tg: verifies:: [[openspec:task-lists#List appearance dialog#Live preview]]
    // @tg: verifies:: [[openspec:task-lists#List appearance dialog#Colors in use]]
    // @tg: verifies:: [[openspec:task-lists#List appearance dialog#Cancel the dialog]]
    // @tg: verifies:: [[openspec:task-lists#List appearance dialog#Open from the list menu]]
    it("opens from Edit list in the list menu, shows a live preview and which lists use each color, and keeps the color on Cancel", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: { ...ALL, listColors: { Home: "blue", Work: "green" } } });
      await listMenu(h, "Home", "Edit list");
      expect(h.modal.titleEl.textContent).toBe("Edit list");
      const m = h.modal.contentEl;
      expect(text(m.querySelector(".qx-appear-name"))).toBe("Home");
      expect(m.querySelector(".qx-appear-swatch.c-green")!.getAttribute("aria-label")).toContain("Work");
      await h.click(m.querySelector(".qx-appear-swatch.c-rose")!);
      expect(m.querySelector(".qx-appear-badge")!.classList).toContain("c-rose");
      await h.click(h.button("Cancel", m));
      expect(h.saved.listColors.Home).toBe("blue");
    });
  });

  describe("list appearance in the frontmatter", () => {
    const FM_WORK = "---\ncolor: teal\nicon: star\n---\n# Work\n\n- [ ] a\n";
    const icon = (h: Harness, name: string) => railEntry(h, name).querySelector<HTMLElement>(".qx-list-ic")!;

    // @tg: verifies:: [[openspec:task-lists#List appearance in the frontmatter#Appearance from the frontmatter]]
    it("shows Work with the teal star icon from its frontmatter", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: FM_WORK }, settings: FM });
      for (const ic of [icon(h, "Work"), h.$(".qx-list-section[data-list='Work'] .qx-list-ic")!]) {
        expect(ic.classList).toContain("c-teal");
        expect(ic.getAttribute("data-icon")).toBe("star");
      }
      expect(h.$(".qx-circle", h.row("a"))!.classList).toContain("c-teal");
    });

    // @tg: verifies:: [[openspec:task-lists#List appearance in the frontmatter#Frontmatter wins over the settings]]
    it("prefers color: teal in the file over green in the settings", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: FM_WORK }, settings: { ...FM, listColors: { Work: "green" }, listIcons: { Work: "rocket" } } });
      expect(icon(h, "Work").classList).toContain("c-teal");
      expect(icon(h, "Work").classList).not.toContain("c-green");
      expect(icon(h, "Work").getAttribute("data-icon")).toBe("star");
    });

    // @tg: verifies:: [[openspec:task-lists#List appearance in the frontmatter#Custom hex color]]
    it("shows the icon, the pill and the task circles of a list with color: \"#2563eb\" in that color", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: '---\ncolor: "#2563eb"\n---\n# Work\n\n- [ ] a\n' }, settings: FM });
      const circle = h.$(".qx-circle", h.row("a"))!;
      await h.click(h.row("a").querySelector(":scope > .qx-task-line")!);
      const pill = h.$(".qx-detail-listpill", h.detail!)!;
      for (const el of [icon(h, "Work"), h.$(".qx-list-section[data-list='Work'] .qx-list-ic")!, circle, pill, h.$(".qx-list-ic", pill)!]) {
        expect(el.style.getPropertyValue("--qx-c")).toBe("#2563eb");
        expect([...el.classList].filter((c) => c.startsWith("c-"))).toEqual([]);
      }
      expect(h.saved.listColors?.Work).toBeUndefined();
    });

    // @tg: verifies:: [[openspec:task-lists#List appearance in the frontmatter#Unknown value]]
    it("gives a list with color: red an automatic color and leaves the line unchanged", async () => {
      const content = "---\ncolor: red\n---\n# Work\n\n- [ ] a\n";
      const h = await setup({ files: { [`${TASKS}/Work.md`]: content }, settings: FM });
      expect(h.saved.listColors.Work).toBe("blue");
      expect(icon(h, "Work").classList).toContain("c-blue");
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.file("Work")!.startsWith("---\ncolor: red\n---\n# Work\n")).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-lists#List appearance in the frontmatter#Edited outside the plugin]]
    it("shows the rocket icon shortly after icon: star is changed in the editor", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: FM_WORK }, settings: FM });
      await h.vault.externalModify(`${TASKS}/Work.md`, FM_WORK.replace("icon: star", "icon: rocket"));
      await h.advance(250);
      expect(icon(h, "Work").getAttribute("data-icon")).toBe("rocket");
    });

    // @tg: verifies:: [[openspec:task-lists#List appearance in the frontmatter]]
    it("reads theme colors, hex colors and icons case-insensitively and ignores invalid values and unquoted hex colors", async () => {
      const files = {
        [`${TASKS}/A.md`]: "---\ncolor: Teal\nicon: STAR\n---\n# A\n",
        [`${TASKS}/B.md`]: "---\ncolor: '#ABC'\n---\n# B\n",
        [`${TASKS}/C.md`]: "---\ncolor: #2563eb\nicon: unicorn\n---\n# C\n",
        [`${TASKS}/D.md`]: "---\ncolor: \"#12345\"\n---\n# D\n",
      };
      const h = await setup({ files, settings: { ...FM, listColors: { C: "rose", D: "amber" }, listIcons: { C: "coffee" } } });
      expect(icon(h, "A").classList).toContain("c-teal");
      expect(icon(h, "A").getAttribute("data-icon")).toBe("star");
      expect(icon(h, "B").style.getPropertyValue("--qx-c")).toBe("#ABC");
      expect(icon(h, "C").classList).toContain("c-rose");
      expect(icon(h, "C").getAttribute("data-icon")).toBe("coffee");
      expect(icon(h, "D").classList).toContain("c-amber");
    });

    // @tg: verifies:: [[openspec:task-lists#List color and icon]]
    it("resolves color and icon independently: a file with only icon: keeps the color from the settings", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: "---\nicon: star\n---\n# Work\n" }, settings: { ...FM, listColors: { Work: "rose" } } });
      expect(icon(h, "Work").classList).toContain("c-rose");
      expect(icon(h, "Work").getAttribute("data-icon")).toBe("star");
    });

    // @tg: verifies:: [[openspec:task-lists#List color and icon]]
    it("counts theme colors from files, but not hex colors, as used when choosing an automatic color", async () => {
      const files = { [`${TASKS}/A.md`]: "---\ncolor: blue\n---\n# A\n", [`${TASKS}/B.md`]: '---\ncolor: "#3b82f6"\n---\n# B\n', [`${TASKS}/C.md`]: "# C\n" };
      const h = await setup({ files, settings: FM });
      expect(h.saved.listColors).toEqual({ C: "green" });
    });
  });

  describe("writing the list appearance", () => {
    async function apply(h: Harness, name: string, color: string | null, iconId: string | null) {
      await listMenu(h, name, "Edit list");
      if (color) await h.click(h.modal.contentEl.querySelector(`.qx-appear-swatch.c-${color}`)!);
      if (iconId) await h.click(h.modal.contentEl.querySelector(`.qx-appear-icon-btn[data-icon='${iconId}']`)!);
      await h.click(h.button("Apply", h.modal.contentEl));
    }

    // @tg: verifies:: [[openspec:task-lists#Writing the list appearance#File without frontmatter]]
    it("creates the frontmatter in Home.md when applying teal and the star icon", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: FM });
      await apply(h, "Home", "teal", "star");
      expect(h.file("Home")!.startsWith("---\nicon: star\ncolor: teal\n---\n# Home\n")).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-lists#Writing the list appearance#Other properties are kept]]
    it("replaces color: green in place, appends icon: star and keeps the comment and tags", async () => {
      const fm = "---\n# project notes\ntags: [work]\ncolor: green\n---\n";
      const h = await setup({ files: { [`${TASKS}/Home.md`]: `${fm}# Home\n\n- [ ] a\n` }, settings: FM });
      await apply(h, "Home", "teal", "star");
      expect(h.file("Home")).toBe("---\n# project notes\ntags: [work]\ncolor: teal\nicon: star\n---\n# Home\n\n- [ ] a\n");
    });

    // @tg: verifies:: [[openspec:task-lists#Writing the list appearance#Custom color is kept]]
    it("keeps color: \"#2563eb\" when only the rocket icon is picked", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: '---\ncolor: "#2563eb"\nicon: star\n---\n# Work\n' }, settings: FM });
      await apply(h, "Work", null, "rocket");
      expect(h.file("Work")!.startsWith('---\ncolor: "#2563eb"\nicon: rocket\n---\n# Work\n')).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-lists#Writing the list appearance]]
    it("writes through the plugin's own save, keeps CRLF line endings and does not re-read the file", async () => {
      const h = await setup({ files: { [`${TASKS}/Home.md`]: "---\r\ntags: [a]\r\n---\r\n# Home\r\n\r\n- [ ] a\r\n" }, settings: FM });
      const load = vi.spyOn(h.store, "load");
      await apply(h, "Home", "rose", "zap");
      expect(h.file("Home")!.startsWith("---\r\ntags: [a]\r\nicon: zap\r\ncolor: rose\r\n---\r\n# Home")).toBe(true);
      await h.advance(1000);
      expect(load).not.toHaveBeenCalled();
      expect(icon(h, "Home").classList).toContain("c-rose");
    });

    // @tg: verifies:: [[openspec:task-lists#Writing the list appearance]]
    it("uses the configured property names", async () => {
      const h = await setup({ files: { Home: "" }, settings: { ...FM, listIconField: "qx-icon", listColorField: "qx-color" } });
      await apply(h, "Home", "teal", "star");
      expect(h.file("Home")!.startsWith("---\nqx-icon: star\nqx-color: teal\n---\n")).toBe(true);
    });

    function icon(h: Harness, name: string) {
      return railEntry(h, name).querySelector<HTMLElement>(".qx-list-ic")!;
    }
  });

  describe("random color", () => {
    const m = (h: Harness) => h.modal.contentEl;
    const button = (h: Harness) => m(h).querySelector<HTMLElement>(".qx-appear-random")!;
    afterEach(() => void vi.restoreAllMocks());

    // @tg: verifies:: [[openspec:task-lists#Random color in the list appearance dialog#Pick a random color]]
    it("selects another theme color from the button in the Color heading, previews it and saves it on Apply", async () => {
      const h = await setup({ files: { Home: "" }, settings: { ...ALL, listColors: { Home: "blue" } } });
      await listMenu(h, "Home", "Edit list");
      expect(button(h).getAttribute("aria-label")).toBe("Randomize colors");
      expect(button(h).dataset.icon).toBe("refresh-cw");
      const heading = button(h).closest(".qx-appear-sec-title")!;
      expect(text(heading)).toBe("Color");
      expect(heading.nextElementSibling!.classList).toContain("qx-appear-colors");

      const random = vi.spyOn(Math, "random");
      // The lowest and the highest value reach both ends of the other colors, and the selected one is skipped
      for (const [value, color] of [[0, "green"], [0, "blue"], [0.9999, "slate"], [0.9999, "emerald"]] as const) {
        random.mockReturnValue(value);
        await h.click(button(h));
        expect([...m(h).querySelectorAll(".qx-appear-swatch.is-on")]).toEqual([m(h).querySelector(`.qx-appear-swatch.c-${color}`)]);
        expect(m(h).querySelector(".qx-appear-badge")!.classList).toContain(`c-${color}`);
      }
      expect(h.saved.listColors.Home).toBe("blue");
      await h.click(h.button("Apply", m(h)));
      expect(h.saved.listColors.Home).toBe("emerald");
    });

    // @tg: verifies:: [[openspec:task-lists#Random color in the list appearance dialog#Random color replaces a custom color]]
    it("selects a theme color in place of a custom color, which stays on its swatch", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: '---\ncolor: "#2563eb"\n---\n# Work\n' }, settings: FM });
      await listMenu(h, "Work", "Edit list");
      await h.click(button(h));
      const on = [...m(h).querySelectorAll<HTMLElement>(".qx-appear-swatch.is-on")];
      expect(on).toHaveLength(1);
      expect(on[0].classList).not.toContain("qx-appear-custom");
      expect(m(h).querySelector<HTMLElement>(".qx-appear-custom")!.style.getPropertyValue("--qx-c")).toBe("#2563eb");
    });
  });

  describe("custom color", () => {
    const m = (h: Harness) => h.modal.contentEl;
    const customSwatch = (h: Harness) => m(h).querySelector<HTMLElement>(".qx-appear-custom")!;
    const picker = (h: Harness) => m(h).querySelector<HTMLInputElement>("input[type=color]")!;
    const selected = (h: Harness) => [...m(h).querySelectorAll<HTMLElement>(".qx-appear-swatch.is-on")];
    /** Choose `value` in the system color picker, which reports it as lowercase #rrggbb with input and change events */
    async function pick(h: Harness, value: string) {
      picker(h).value = value;
      picker(h).dispatchEvent(new Event("input", { bubbles: true }));
      picker(h).dispatchEvent(new Event("change", { bubbles: true }));
      await settle();
    }
    async function openDialog(h: Harness, name: string) {
      await listMenu(h, name, "Edit list");
      // The system picker can't be shown in jsdom: record that it was asked for
      const opened: string[] = [];
      picker(h).showPicker = () => void opened.push(picker(h).value);
      return opened;
    }
    const WORK_HEX = '---\ncolor: "#2563eb"\n---\n# Work\n\n- [ ] a\n';

    // @tg: verifies:: [[openspec:task-lists#Custom color in the list appearance dialog#Pick a custom color]]
    it("saves #2563EB picked for the blue list Work as color: \"#2563eb\" and shows the list in it", async () => {
      const h = await setup({ files: { Work: "- [ ] a" }, settings: { ...FM, listColors: { Work: "blue" } } });
      const opened = await openDialog(h, "Work");
      await h.click(customSwatch(h));
      expect(opened).toHaveLength(1);
      await pick(h, "#2563EB");
      await h.click(h.button("Apply", m(h)));
      // The name-based briefcase icon was not changed, so it is not written
      expect(h.file("Work")).toBe('---\ncolor: "#2563eb"\n---\n# Work\n\n- [ ] a\n');
      for (const el of [railEntry(h, "Work").querySelector<HTMLElement>(".qx-list-ic")!, h.$<HTMLElement>(".qx-circle", h.row("a"))!]) {
        expect(el.style.getPropertyValue("--qx-c")).toBe("#2563eb");
        expect(el.classList).not.toContain("c-blue");
      }
    });

    // @tg: verifies:: [[openspec:task-lists#Custom color in the list appearance dialog#Back to a theme color]]
    it("writes color: green after green is selected for a list with color: \"#2563eb\"", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: WORK_HEX }, settings: FM });
      await openDialog(h, "Work");
      await h.click(m(h).querySelector(".qx-appear-swatch.c-green")!);
      await h.click(h.button("Apply", m(h)));
      expect(h.file("Work")!.startsWith("---\ncolor: green\n---\n")).toBe(true);
      expect(railEntry(h, "Work").querySelector(".qx-list-ic")!.classList).toContain("c-green");
    });

    // @tg: verifies:: [[openspec:task-lists#Custom color in the list appearance dialog]]
    it("shows a neutral + swatch without a custom color, and a picked color at once in the preview, its label and the icon grid", async () => {
      const h = await setup({ files: { Home: "" }, settings: { ...FM, listColors: { Home: "teal" } } });
      await openDialog(h, "Home");
      expect(customSwatch(h).classList).toContain("is-empty");
      expect(customSwatch(h).querySelector(".qx-appear-plus")?.getAttribute("data-icon")).toBe("plus");
      expect(text(customSwatch(h))).toBe("");
      expect(customSwatch(h).style.getPropertyValue("--qx-c")).toBe("");
      expect(customSwatch(h).getAttribute("aria-label")).toBe("Choose a custom color");
      await h.click(customSwatch(h));
      await pick(h, "#a855f7");
      expect(customSwatch(h).classList).not.toContain("is-empty");
      expect(selected(h)).toEqual([customSwatch(h)]);
      expect(text(customSwatch(h))).toBe("✓");
      expect(customSwatch(h).querySelector(".qx-appear-plus")).toBeNull();
      for (const sel of [".qx-appear-badge", ".qx-appear-icons"]) {
        const el = m(h).querySelector<HTMLElement>(sel)!;
        expect(el.style.getPropertyValue("--qx-c")).toBe("#a855f7");
        expect(el.classList).not.toContain("c-teal");
      }
      expect(text(m(h).querySelector(".qx-appear-sub"))).toBe("Color: #a855f7");
    });

    // @tg: verifies:: [[openspec:task-lists#Custom color in the list appearance dialog]]
    it("shows + on the custom swatch, also on a custom color, and a check mark only while the custom color is selected", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: WORK_HEX }, settings: FM });
      await openDialog(h, "Work");
      expect(text(customSwatch(h))).toBe("✓");
      await h.click(m(h).querySelector(".qx-appear-swatch.c-rose")!);
      expect(customSwatch(h).querySelector(".qx-appear-plus")?.getAttribute("data-icon")).toBe("plus");
      expect(text(customSwatch(h))).toBe("");
      expect(customSwatch(h).style.getPropertyValue("--qx-c")).toBe("#2563eb");
      expect(customSwatch(h).classList).not.toContain("is-empty");
      expect(text(m(h).querySelector(".qx-appear-swatch.c-rose"))).toBe("✓");
      await h.click(customSwatch(h));
      expect(text(customSwatch(h))).toBe("✓");
      expect(m(h).querySelector(".qx-appear-hex, .qx-appear-hex-row, input[type=text]:not(.qx-list-name):not(.qx-goal-input):not(.qx-appear-default-tags)")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-lists#Custom color in the list appearance dialog]]
    it("keeps the custom color while a theme color is selected, so the user can switch back before applying", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: WORK_HEX }, settings: FM });
      const opened = await openDialog(h, "Work");
      await h.click(m(h).querySelector(".qx-appear-swatch.c-rose")!);
      expect(customSwatch(h).style.getPropertyValue("--qx-c")).toBe("#2563eb");
      expect(customSwatch(h).classList).not.toContain("is-on");
      await h.click(customSwatch(h));
      expect(opened).toEqual(["#2563eb"]);
      expect(selected(h)).toEqual([customSwatch(h)]);
      await h.click(h.button("Apply", m(h)));
      expect(h.file("Work")!.startsWith('---\ncolor: "#2563eb"\n')).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-lists#Custom color in the list appearance dialog]]
    // @tg: verifies:: [[openspec:task-lists#Custom color in the list appearance dialog#Custom swatch tooltip]]
    it("names the other lists with the same hex color in the custom swatch's tooltip, ignoring case and short forms", async () => {
      const files = {
        [`${TASKS}/Work.md`]: WORK_HEX,
        [`${TASKS}/Side.md`]: '---\ncolor: "#2563EB"\n---\n# Side\n',
        [`${TASKS}/Gray.md`]: '---\ncolor: "#abc"\n---\n# Gray\n',
        [`${TASKS}/Other.md`]: '---\ncolor: "#aabbcc"\n---\n# Other\n',
      };
      const h = await setup({ files, settings: FM });
      await openDialog(h, "Work");
      expect(customSwatch(h).getAttribute("aria-label")).toBe("Choose a custom color\n#2563eb (used by Side)");
      await h.click(h.button("Cancel", m(h)));
      await openDialog(h, "Gray");
      expect(customSwatch(h).getAttribute("aria-label")).toBe("Choose a custom color\n#aabbcc (used by Other)");
    });

    // @tg: verifies:: [[openspec:task-lists#Custom color in the list appearance dialog]]
    it("shows a hex color from the file on the custom swatch and writes it back as it is when it is not changed", async () => {
      const h = await setup({ files: { [`${TASKS}/Work.md`]: '---\ncolor: "#ABC"\n---\n# Work\n' }, settings: FM });
      await openDialog(h, "Work");
      expect(customSwatch(h).getAttribute("aria-label")).toBe("Choose a custom color\n#aabbcc");
      await h.click(m(h).querySelector(".qx-appear-icon-btn[data-icon='star']")!);
      await h.click(h.button("Apply", m(h)));
      expect(h.file("Work")!.startsWith('---\ncolor: "#ABC"\nicon: star\n---\n')).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-lists#Custom color in the list appearance dialog]]
    it("keeps a picked custom color in the settings while Store list appearance in frontmatter is off", async () => {
      const h = await setup({ files: { Work: "- [ ] a" }, settings: { ...ALL, listColors: { Work: "blue" } } });
      const before = h.file("Work");
      await openDialog(h, "Work");
      await h.click(customSwatch(h));
      await pick(h, "#2563EB");
      await h.click(h.button("Apply", m(h)));
      expect(h.saved.listColors.Work).toBe("#2563eb");
      expect(h.file("Work")).toBe(before);
      expect(railEntry(h, "Work").querySelector<HTMLElement>(".qx-list-ic")!.style.getPropertyValue("--qx-c")).toBe("#2563eb");
      await openDialog(h, "Work");
      expect(selected(h)).toEqual([customSwatch(h)]);
    });
  });

  describe("list menu", () => {
    // @tg: verifies:: [[openspec:task-lists#List menu#Menu on the list's page]]
    it("opens from ⋯ beside the title and from a right-click on the title of the list's page", async () => {
      const h = await setup({ files: { Home: "", Work: "- [ ] w" }, settings: ALL });
      expect(h.$(".qx-title-more")).toBeNull();
      await h.click(railEntry(h, "Work"));
      await h.contextmenu(railEntry(h, "Work"));
      const sidebar = h.menu.layout();
      const expected = [...sidebar.slice(0, 4), "Select all", "---", ...sidebar.slice(4)];
      const more = h.$(".qx-title-wrap .qx-title-more")!;
      expect(more.getAttribute("aria-label")).toBe("More options");
      await h.click(more);
      expect(h.menu.layout()).toEqual(expected);
      await h.contextmenu(h.$(".qx-title")!);
      expect(h.menu.layout()).toEqual(expected);
      await h.chooseMenu("Delete list");
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(text(h.$(".qx-title"))).toBe("All");
      expect(h.$(".qx-title-more")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-lists#List menu#Open the list file]]
    it("opens the list's Markdown file in the editor", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await listMenu(h, "Home", "Open file");
      expect((h.app.workspace.activeLeaf!.view as unknown as { file: { path: string } }).file.path).toBe(`${TASKS}/Home.md`);
    });

    // @tg: verifies:: [[openspec:task-lists#List menu#Save as template in the list menu]]
    it("offers Save as template before Open file, prefilled with the list's name", async () => {
      const h = await setup({ files: { "Work/Website": "- [ ] a" }, settings: ALL });
      await h.contextmenu(railEntry(h, "Work/Website"));
      const titles = h.menu.titles();
      expect(titles.indexOf("Save as template…")).toBe(titles.indexOf("Open file") - 1);
      await h.chooseMenu("Save as template…");
      expect((h.modal.contentEl.querySelector("input") as HTMLInputElement).value).toBe("Website");
    });

    // @tg: verifies:: [[openspec:task-lists#List menu]]
    // @tg: verifies:: [[openspec:task-lists#List menu#Menu items]]
    it("offers the list actions from the sidebar, the ⋯ button and section headers", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const entries = ["Edit list", "Move up / left", "Move down / right", "Pin to favorites", "Save as template…", "Open file", "---", "Delete list"];
      const add = ["New task", "---", "Paste tasks from clipboard (Ctrl+V)", "---"];
      const expected = [...add, ...entries];
      await h.contextmenu(railEntry(h, "Home"));
      expect(h.menu.layout()).toEqual(expected);
      await h.click(h.$(".qx-rail-more", railEntry(h, "Home")) ?? h.$(".qx-list-section[data-list='Home'] .qx-sec-more-btn")!);
      expect(h.menu.layout()).toEqual(expected);
      // a header above the list's rows also selects them
      await h.contextmenu(h.$(".qx-list-section[data-list='Home'] .qx-list-sec-head")!);
      expect(h.menu.layout()).toEqual([...add, "Select all", "---", ...entries]);
      await h.chooseMenu("New task");
      expect((h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement).value).toBe("Home");
    });

    // @tg: verifies:: [[openspec:task-lists#List menu#Pinned list menu]]
    it("offers Unpin from favorites instead of Pin to favorites for a pinned list", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: { ...ALL, pinnedLists: ["Work"] } });
      await h.contextmenu(railEntry(h, "Work"));
      expect(h.menu.titles()).toContain("Unpin from favorites");
      expect(h.menu.titles()).not.toContain("Pin to favorites");
      await h.contextmenu(railEntry(h, "Home"));
      expect(h.menu.titles()).toContain("Pin to favorites");
      expect(h.menu.titles()).not.toContain("Unpin from favorites");
    });

    // @tg: verifies:: [[openspec:task-lists#List menu#Menu of a section header]]
    it("opens the list's menu from ⋯ in the header of its kanban column", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: { ...ALL, boardLayout: "kanban" } });
      await h.contextmenu(railEntry(h, "Work"));
      const sidebar = h.menu.layout();
      const expected = [...sidebar.slice(0, 4), "Select all", "---", ...sidebar.slice(4)];
      const column = h.$$(".qx-col").find((c) => text(c.querySelector(".qx-col-head")).startsWith("Work"))!;
      h.menu.hide();
      await h.click(h.$(".qx-col-head .qx-sec-more-btn", column)!);
      expect(h.menu.layout()).toEqual(expected);
      await h.chooseMenu("New task");
      expect((h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement).value).toBe("Work");
    });
  });

  describe("pinning to favorites", () => {
    // @tg: verifies:: [[openspec:task-lists#Pinning to favorites#First pin expands favorites]]
    it("expands the collapsed, empty favorites group on the first pin", async () => {
      const h = await setup({ files: { Work: "" }, settings: { ...ALL, collapsedRailGroups: { favorites: true } } });
      expect(favorites(h)).toEqual([]);
      await h.click(railEntry(h, "Work").querySelector(".qx-rail-pin")!);
      expect(h.saved.collapsedRailGroups.favorites).toBe(false);
      expect(favorites(h)).toEqual(["Work"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Pinning to favorites]]
    it("pins and unpins from the menu, keeps the pin order and leaves a collapsed group with entries collapsed", async () => {
      const h = await setup({ files: { A: "", B: "- [ ] x #t" }, settings: ALL });
      await listMenu(h, "B", "Pin to favorites");
      await h.contextmenu(h.railItem("t"));
      await h.chooseMenu("Pin to favorites");
      await listMenu(h, "A", "Pin to favorites");
      expect(h.saved.pinnedLists).toEqual(["B", "A"]);
      expect(h.saved.pinnedTags).toEqual(["t"]);
      await listMenu(h, "B", "Unpin from favorites");
      expect(h.saved.pinnedLists).toEqual(["A"]);

      await h.click(h.byText(".qx-rail-group-toggle", "My favorites"));
      expect(h.saved.collapsedRailGroups.favorites).toBe(true);
      await listMenu(h, "B", "Pin to favorites");
      expect(h.saved.collapsedRailGroups.favorites).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-lists#Pinning to favorites#Pin a tag from its menu]]
    it("pins a tag from its ⋯ menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work" }, settings: ALL });
      expect(favorites(h)).toEqual([]);
      await h.click(h.$(".qx-rail-more", h.railItem("work"))!);
      await h.chooseMenu("Pin to favorites");
      expect(favorites(h)).toEqual(["work"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Pinning to favorites#Unpin with the pin button]]
    it("unpins a list with its pin button", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: { ...ALL, pinnedLists: ["Work"] } });
      expect(favorites(h)).toEqual(["Work"]);
      await h.click(railEntry(h, "Work").querySelector(".qx-rail-pin")!);
      expect(favorites(h)).toEqual([]);
      expect(h.saved.pinnedLists).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-lists#Pinning to favorites#Pin order is saved]]
    it("shows the favorites in the order they were pinned after a restart", async () => {
      const h = await setup({ files: { Work: "", Home: "" }, settings: { ...ALL, listOrder: ["Work", "Home"] } });
      await listMenu(h, "Home", "Pin to favorites");
      await listMenu(h, "Work", "Pin to favorites");
      await h.restart();
      expect(listLabels(h)).toEqual(["Work", "Home"]);
      expect(favorites(h)).toEqual(["Home", "Work"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Pinning to favorites#Collapsed favorites with entries stay collapsed]]
    it("leaves collapsed favorites with an entry collapsed when another list is pinned", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: { ...ALL, pinnedLists: ["Home"], collapsedRailGroups: { favorites: true } } });
      await listMenu(h, "Work", "Pin to favorites");
      expect(h.saved.pinnedLists).toEqual(["Home", "Work"]);
      expect(h.saved.collapsedRailGroups.favorites).toBe(true);
      expect(favorites(h)).toEqual([]);
    });
  });

  describe("sync with external changes", () => {
    // @tg: verifies:: [[openspec:task-lists#Sync with external changes#Edit a list file in the editor]]
    it("shows a task added in the editor shortly after", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await h.vault.externalModify(`${TASKS}/Home.md`, "# Home\n\n- [ ] a\n- [ ] New\n");
      expect(h.queryRow("New")).toBeNull();
      await h.advance(250);
      expect(h.queryRow("New")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-lists#Sync with external changes]]
    // @tg: verifies:: [[openspec:task-lists#Sync with external changes#Own writes are ignored]]
    it("re-reads once per burst, also for created, renamed and deleted files, and not for its own writes", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      const load = vi.spyOn(h.store, "load");
      for (let i = 0; i < 3; i++) {
        await h.vault.externalModify(`${TASKS}/Home.md`, `# Home\n\n- [ ] a\n- [ ] n${i}\n`);
        await h.advance(100);
      }
      expect(load).not.toHaveBeenCalled();
      await h.advance(250);
      expect(load).toHaveBeenCalledTimes(1);

      await h.vault.create(`${TASKS}/Fresh.md`, "# Fresh\n\n- [ ] f\n");
      await h.advance(300);
      expect(h.queryRow("f")).not.toBeNull();
      await h.vault.rename(h.vault.getAbstractFileByPath(`${TASKS}/Fresh.md`)!, `${TASKS}/Renamed.md`);
      await h.advance(300);
      expect(h.$(".qx-list-section[data-list='Renamed']")).not.toBeNull();
      await h.vault.delete(h.vault.getAbstractFileByPath(`${TASKS}/Renamed.md`)!);
      await h.advance(300);
      expect(h.$(".qx-list-section[data-list='Renamed']")).toBeNull();

      load.mockClear();
      await h.click(h.$(".qx-circle", h.row("a"))!);
      await h.advance(300);
      expect(load).not.toHaveBeenCalled();
      load.mockRestore();
    });

    // @tg: verifies:: [[openspec:task-lists#Sync with external changes#File deleted outside the plugin]]
    it("drops a list whose file is deleted in the file explorer", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] w" }, settings: ALL });
      await h.vault.delete(h.vault.getAbstractFileByPath(`${TASKS}/Work.md`)!);
      await h.advance(300);
      expect(listLabels(h)).toEqual(["Home"]);
      expect(h.titles()).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Sync with external changes#File renamed outside the plugin]]
    it("shows a list under its file's new name after a rename in the file explorer", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await h.vault.rename(h.vault.getAbstractFileByPath(`${TASKS}/Home.md`)!, `${TASKS}/Family.md`);
      await h.advance(300);
      expect(listLabels(h)).toEqual(["Family"]);
      expect(h.$$(".qx-list-section").map((s) => s.dataset.list)).toEqual(["Family"]);
      expect(h.titles()).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Sync with external changes#Memo changed outside the plugin]]
    it("shows a memo created by another plugin while Memos is open", async () => {
      const h = await setup({ files: { Home: "", [`${MEMOS}/old.md`]: "x" }, settings: { defaultSection: "memos" } });
      const memos = () => h.$$(".qx-memo-item .qx-memo-title").map(text);
      expect(memos()).toEqual(["old"]);
      await h.vault.create(`${MEMOS}/fresh.md`, "text");
      await h.advance(300);
      expect(memos().sort()).toEqual(["fresh", "old"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Sync with external changes#Burst of changes]]
    it("re-reads the lists once when 20 files change within 100 ms", async () => {
      const names = Array.from({ length: 20 }, (_, i) => `L${i}`);
      const h = await setup({ files: Object.fromEntries(names.map((n) => [n, "- [ ] a"])), settings: ALL });
      const load = vi.spyOn(h.store, "load");
      for (const n of names) {
        await h.vault.externalModify(`${TASKS}/${n}.md`, `# ${n}\n\n- [ ] changed ${n}\n`);
        await h.advance(5);
      }
      await h.advance(1000);
      expect(load).toHaveBeenCalledTimes(1);
      expect(h.titles().sort()).toEqual(names.map((n) => `changed ${n}`).sort());
      load.mockRestore();
    });
  });

  describe("failed saves", () => {
    // @tg: verifies:: [[openspec:task-lists#Failed saves#Write error]]
    it("shows the task as open again and says so when its list can't be written", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      vi.spyOn(h.vault, "process").mockRejectedValue(new Error("disk full"));
      await h.click(h.$(".qx-circle", h.row("a"))!);
      await h.store.whenSaved();
      await h.advance(0);
      expect(h.queryRow("a")).not.toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
      expect(h.notices.at(-1)).toBe('Couldn\'t save the changes to the list "Home". They were undone.');
      expect(h.store.canUndo).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-lists#Failed saves#Changed outside the plugin]]
    it("keeps a line added outside the plugin before the write, and says so", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      const process = h.vault.process.bind(h.vault);
      vi.spyOn(h.vault, "process").mockImplementationOnce(async (file, fn) => {
        await h.vault.externalModify(`${TASKS}/Home.md`, "# Home\n\n- [ ] a\n- [ ] typed elsewhere\n");
        return process(file, fn);
      });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      await h.store.whenSaved();
      await h.advance(300);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] typed elsewhere"]);
      expect(h.queryRow("typed elsewhere")).not.toBeNull();
      expect(h.queryRow("a")).not.toBeNull();
      expect(h.notices.at(-1)).toBe('The list "Home" was changed outside Quiet Tasks. Your unsaved changes to it were undone.');
    });
  });

  describe("stable task identity", () => {
    // @tg: verifies:: [[openspec:task-lists#Stable task identity across reloads#Selection survives an external edit]]
    it("keeps the drawer on the task after another line is edited outside", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await h.click(h.row("a").querySelector(":scope > .qx-task-line")!);
      await h.vault.externalModify(`${TASKS}/Home.md`, "# Home\n\n- [ ] a\n- [ ] b changed\n");
      await h.advance(300);
      expect(h.detail).not.toBeNull();
      expect((h.detail!.querySelector(".qx-detail-title") as HTMLTextAreaElement).value).toBe("a");
    });

    // @tg: verifies:: [[openspec:task-lists#Stable task identity across reloads]]
    // @tg: verifies:: [[openspec:task-lists#Stable task identity across reloads#Expanded task stays expanded]]
    it("keeps expanded subtasks expanded across a reload", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] child\n- [ ] other" }, settings: ALL });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      expect(h.queryRow("child")).not.toBeNull();
      await h.vault.externalModify(`${TASKS}/Home.md`, "# Home\n\n- [ ] p\n  - [ ] child\n- [ ] other edited\n");
      await h.advance(300);
      expect(h.queryRow("child")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-lists#Stable task identity across reloads#Changed task gets a new identity]]
    it("closes the drawer when the title of its task is changed outside", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await h.click(h.row("a").querySelector(":scope > .qx-task-line")!);
      expect(h.detail).not.toBeNull();
      await h.vault.externalModify(`${TASKS}/Home.md`, "# Home\n\n- [ ] b\n");
      await h.advance(300);
      expect(h.titles()).toEqual(["b"]);
      expect(h.detail).toBeNull();
    });
  });

  describe("list defaults", () => {
    const NOW = "2026-12-18T10:00"; // a Friday
    const dm = (h: Harness) => h.modal.contentEl;
    const datePills = (h: Harness) => [...dm(h).querySelectorAll<HTMLElement>(".qx-appear-default-date .qx-add-pill")];
    const pillLabels = (h: Harness) => datePills(h).map((p) => text(p.querySelector(".qx-pill-label")));
    const selectedDate = (h: Harness) => datePills(h).filter((p) => p.getAttribute("aria-checked") === "true").map((p) => text(p.querySelector(".qx-pill-label")));
    const tagsField = (h: Harness) => dm(h).querySelector<HTMLInputElement>(".qx-appear-default-tags")!;
    const pick = (h: Harness, label: string) => h.click(datePills(h).find((p) => text(p.querySelector(".qx-pill-label")) === label)!);
    const tasks = (h: Harness) => h.lines("Errands").filter((l) => l.startsWith("- "));
    const errands = (fm: string) => ({ [`${TASKS}/Errands.md`]: `${fm}# Errands\n` });
    /** Add a task from the "Add task" line of the list's section in "All" (without the dialog) */
    async function addInline(h: Harness, name: string, title: string) {
      const sec = h.$(`.qx-list-section[data-list='${name}']`)!;
      await h.click(h.$("button.qx-addrow", sec)!);
      const input = h.$(".qx-addrow-input", sec) as HTMLInputElement;
      await h.type(input, title);
      await h.press("Enter", {}, input);
    }

    describe("in the frontmatter", () => {
      // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter#Defaults from the frontmatter]]
      it("reads default-date: tomorrow and default-tags: [out, errand] from Errands.md", async () => {
        const h = await setup({ files: errands("---\ndefault-date: tomorrow\ndefault-tags: [out, errand]\n---\n"), settings: FM, now: NOW });
        await listMenu(h, "Errands", "Edit list");
        expect(selectedDate(h)).toEqual(["Tomorrow"]);
        expect(tagsField(h).value).toBe("#out #errand");
        await h.click(h.button("Cancel", dm(h)));
        await addInline(h, "Errands", "Buy stamps");
        expect(tasks(h)).toEqual(["- [ ] Buy stamps #out #errand 📅 2026-12-19"]);
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter#Read while the appearance is stored in the settings]]
      it("reads default-tags while Store list appearance in frontmatter is off", async () => {
        const h = await setup({ files: errands("---\ndefault-tags: [out]\n---\n"), settings: ALL, now: NOW });
        await listMenu(h, "Errands", "Edit list");
        expect(tagsField(h).value).toBe("#out");
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter#Weekday]]
      it("gives a new task in a list with default-date: monday the coming Monday, a week ahead on a Monday", async () => {
        const h = await setup({ files: errands("---\ndefault-date: monday\n---\n"), settings: ALL, now: "2026-12-07T10:00" });
        await addInline(h, "Errands", "Post");
        expect(tasks(h)).toEqual(["- [ ] Post 📅 2026-12-14"]);
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter#Days ahead]]
      it("reads default-date: In 3 days case-insensitively", async () => {
        const h = await setup({ files: errands("---\ndefault-date: In 3 days\n---\n"), settings: ALL, now: NOW });
        await addInline(h, "Errands", "Post");
        expect(tasks(h)).toEqual(["- [ ] Post 📅 2026-12-21"]);
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter#Calendar date]]
      it("gives a new task the calendar date in default-date, also in the dialog", async () => {
        const h = await setup({ files: errands("---\ndefault-date: 2027-01-01\n---\n"), settings: ALL, now: NOW });
        await addInline(h, "Errands", "Post");
        expect(tasks(h)).toEqual(["- [ ] Post 📅 2027-01-01"]);
        await h.click(h.$(".qx-list-section[data-list='Errands'] .qx-sec-add-btn")!);
        expect(dm(h).querySelectorAll<HTMLInputElement>("input[type=date]")[1].value).toBe("2027-01-01");
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter#Calendar date has passed]]
      it("gives a new task no date once the calendar date has passed, and leaves the line unchanged", async () => {
        const h = await setup({ files: errands("---\ndefault-date: 2026-12-17\n---\n"), settings: ALL, now: NOW });
        await addInline(h, "Errands", "Post");
        expect(tasks(h)).toEqual(["- [ ] Post"]);
        expect(h.file("Errands")!.startsWith("---\ndefault-date: 2026-12-17\n---\n# Errands\n")).toBe(true);
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter#Unknown date is ignored]]
      it.each(["2027-02-30", "next week"])("ignores default-date: %s and leaves the line unchanged", async (date) => {
        const h = await setup({ files: errands(`---\ndefault-date: ${date}\n---\n`), settings: ALL, now: NOW });
        await addInline(h, "Errands", "Post");
        expect(tasks(h)).toEqual(["- [ ] Post"]);
        expect(h.file("Errands")!.startsWith(`---\ndefault-date: ${date}\n---\n# Errands\n`)).toBe(true);
        await listMenu(h, "Errands", "Edit list");
        expect(selectedDate(h)).toEqual(["None"]);
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter#Tags as a block list]]
      it("reads default tags written as a block list", async () => {
        const h = await setup({ files: errands('---\ndefault-tags:\n  - out\n  - "#errand"\n---\n'), settings: ALL, now: NOW });
        await listMenu(h, "Errands", "Edit list");
        expect(tagsField(h).value).toBe("#out #errand");
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter#Tags as text]]
      it("reads default tags written as text separated by commas", async () => {
        const h = await setup({ files: errands("---\ndefault-tags: out, errand\n---\n"), settings: ALL, now: NOW });
        await listMenu(h, "Errands", "Edit list");
        expect(tagsField(h).value).toBe("#out #errand");
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter#Invalid tag is skipped]]
      it("skips 2026 in default-tags: [out, 2026]", async () => {
        const h = await setup({ files: errands("---\ndefault-tags: [out, 2026]\n---\n"), settings: ALL, now: NOW });
        await addInline(h, "Errands", "Post");
        expect(tasks(h)).toEqual(["- [ ] Post #out"]);
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter#Defaults edited outside the plugin]]
      it("presets tomorrow in the next New task after default-date: today is changed in the editor", async () => {
        const fm = "---\ndefault-date: today\n---\n# Errands\n";
        const h = await setup({ files: { [`${TASKS}/Errands.md`]: fm }, settings: ALL, now: NOW });
        await h.vault.externalModify(`${TASKS}/Errands.md`, fm.replace("today", "tomorrow"));
        await h.advance(250);
        await h.click(h.$(".qx-list-section[data-list='Errands'] .qx-sec-add-btn")!);
        expect(dm(h).querySelectorAll<HTMLInputElement>("input[type=date]")[1].value).toBe("2026-12-19");
      });
    });

    describe("writing", () => {
      async function applyDefaults(h: Harness, name: string, date: string | null, tags: string | null) {
        await listMenu(h, name, "Edit list");
        if (date) await pick(h, date);
        if (tags !== null) await h.type(tagsField(h), tags);
        await h.click(h.button("Apply", dm(h)));
      }

      // @tg: verifies:: [[openspec:task-lists#Writing the list defaults#Defaults in a file without frontmatter]]
      it("creates the frontmatter with default-date: today and default-tags: [out, errand]", async () => {
        const h = await setup({ files: { Errands: "" }, settings: FM, now: NOW });
        await applyDefaults(h, "Errands", "Today", "#out #errand");
        expect(h.file("Errands")).toBe("---\ndefault-date: today\ndefault-tags: [out, errand]\n---\n# Errands\n\n");
      });

      // @tg: verifies:: [[openspec:task-lists#Writing the list defaults#Other properties are kept with the defaults]]
      it("appends default-date: tomorrow and keeps the comment, the tags and the color", async () => {
        const h = await setup({ files: errands("---\n# shopping\ntags: [home]\ncolor: teal\n---\n"), settings: FM, now: NOW });
        await applyDefaults(h, "Errands", "Tomorrow", null);
        expect(h.file("Errands")).toBe("---\n# shopping\ntags: [home]\ncolor: teal\ndefault-date: tomorrow\n---\n# Errands\n\n");
      });

      // @tg: verifies:: [[openspec:task-lists#Writing the list defaults#Block list is replaced]]
      it("replaces a block list of default tags by one line", async () => {
        const h = await setup({ files: errands("---\ndefault-tags:\n  - out\nicon: star\n---\n"), settings: FM, now: NOW });
        await listMenu(h, "Errands", "Edit list");
        await h.type(tagsField(h), `${tagsField(h).value} #errand`);
        await h.click(h.button("Apply", dm(h)));
        expect(h.file("Errands")).toBe("---\ndefault-tags: [out, errand]\nicon: star\n---\n# Errands\n\n");
      });

      // @tg: verifies:: [[openspec:task-lists#Writing the list defaults#Removing a default]]
      it("removes default-date when None is picked, and default-tags when the input is emptied", async () => {
        const h = await setup({ files: errands("---\nicon: star\ndefault-date: today\ndefault-tags: [out]\n---\n"), settings: FM, now: NOW });
        await applyDefaults(h, "Errands", "None", null);
        expect(h.file("Errands")).toBe("---\nicon: star\ndefault-tags: [out]\n---\n# Errands\n\n");
        await applyDefaults(h, "Errands", null, "");
        expect(h.file("Errands")).toBe("---\nicon: star\n---\n# Errands\n\n");
      });

      // @tg: verifies:: [[openspec:task-lists#Writing the list defaults#Written while the appearance is stored in the settings]]
      it("writes default-tags: [out] into Errands.md and no icon or color while the toggle is off", async () => {
        const h = await setup({ files: { Errands: "- [ ] a" }, settings: ALL, now: NOW });
        await applyDefaults(h, "Errands", null, "#out");
        expect(h.file("Errands")).toBe("---\ndefault-tags: [out]\n---\n# Errands\n\n- [ ] a\n");
        expect(h.saved.listIcons?.Errands).toBeUndefined();
      });

      // @tg: verifies:: [[openspec:task-lists#Writing the list defaults#Unchanged default is not written]]
      it("keeps default-date: Friday as it is when only a default tag is added", async () => {
        const h = await setup({ files: errands("---\ndefault-date: Friday\n---\n"), settings: FM, now: NOW });
        await applyDefaults(h, "Errands", null, "#out");
        expect(h.file("Errands")).toBe("---\ndefault-date: Friday\ndefault-tags: [out]\n---\n# Errands\n\n");
      });

      // @tg: verifies:: [[openspec:task-lists#Writing the list defaults]]
      it("writes a weekday in lower case, quotes tags YAML would not read as text and uses the configured property names", async () => {
        const settings = { ...FM, listDefaultDateField: "new-date", listDefaultTagsField: "new-tags" };
        const h = await setup({ files: errands("---\nnew-date: FRIDAY\n---\n"), settings, now: NOW });
        await listMenu(h, "Errands", "Edit list");
        await pick(h, "Next Monday");
        await h.type(tagsField(h), "#true, out #Out");
        await h.click(h.button("Apply", dm(h)));
        expect(h.file("Errands")).toBe('---\nnew-date: monday\nnew-tags: ["true", out]\n---\n# Errands\n\n');
      });
    });

    describe("in the list dialog", () => {
      // @tg: verifies:: [[openspec:task-lists#List defaults in the list dialog#Section shows the current defaults]]
      it("shows Tomorrow and #out under New tasks", async () => {
        const h = await setup({ files: errands("---\ndefault-date: tomorrow\ndefault-tags: [out]\n---\n"), settings: FM, now: NOW });
        await listMenu(h, "Errands", "Edit list");
        expect(text(dm(h).querySelector(".qx-appear-defaults-title"))).toBe("New tasks");
        expect(pillLabels(h)).toEqual(["None", "Today", "Tomorrow", "In 2 days", "Next Monday"]);
        expect(selectedDate(h)).toEqual(["Tomorrow"]);
        expect(tagsField(h).value).toBe("#out");
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the list dialog#No defaults]]
      it("selects None and leaves Default tags empty for a list without defaults", async () => {
        const h = await setup({ files: { Home: "" }, settings: FM, now: NOW });
        await listMenu(h, "Home", "Edit list");
        expect(selectedDate(h)).toEqual(["None"]);
        expect(tagsField(h).value).toBe("");
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the list dialog#Date outside the pills]]
      it("shows default-date: friday as a selected pill Friday after Next Monday and keeps it", async () => {
        const h = await setup({ files: errands("---\ndefault-date: friday\n---\n"), settings: FM, now: NOW });
        await listMenu(h, "Errands", "Edit list");
        expect(pillLabels(h)).toEqual(["None", "Today", "Tomorrow", "In 2 days", "Next Monday", "Friday"]);
        expect(selectedDate(h)).toEqual(["Friday"]);
        await pick(h, "Today");
        await pick(h, "Friday");
        await h.click(h.button("Apply", dm(h)));
        // Unchanged: the file is not written
        expect(h.file("Errands")).toBe("---\ndefault-date: friday\n---\n# Errands\n");
      });

      const day = (h: Harness) => dm(h).querySelector<HTMLInputElement>(".qx-appear-default-day")!;

      // @tg: verifies:: [[openspec:task-lists#List defaults in the list dialog#A specific date]]
      it("saves a specific date and shows it again without a selected pill", async () => {
        const h = await setup({ files: errands("---\ndefault-date: today\n---\n"), settings: FM, now: NOW });
        await listMenu(h, "Errands", "Edit list");
        expect(day(h).value).toBe("");
        await h.change(day(h), "2027-01-31");
        expect(selectedDate(h)).toEqual([]);
        await h.click(h.button("Apply", dm(h)));
        expect(h.file("Errands")).toBe("---\ndefault-date: 2027-01-31\n---\n# Errands\n\n");
        await listMenu(h, "Errands", "Edit list");
        expect(day(h).value).toBe("2027-01-31");
        expect(selectedDate(h)).toEqual([]);
        expect(pillLabels(h)).toHaveLength(5);
      });

      it("keeps the default while a new date is typed halfway", async () => {
        const h = await setup({ files: errands("---\ndefault-date: 2027-01-31\n---\n"), settings: FM, now: NOW });
        const before = h.file("Errands");
        await listMenu(h, "Errands", "Edit list");
        // jsdom has no date segments: the browser reports a date typed halfway as empty with bad input
        Object.defineProperty(day(h), "validity", { value: { badInput: true }, configurable: true });
        await h.change(day(h), "");
        expect(selectedDate(h)).toEqual([]);
        await h.click(h.button("Apply", dm(h)));
        expect(h.file("Errands")).toBe(before);
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the list dialog#Pill replaces the date]]
      it("empties the date when a pill is picked, and selects None when the date is emptied", async () => {
        const h = await setup({ files: errands("---\ndefault-date: 2027-01-31\n---\n"), settings: FM, now: NOW });
        await listMenu(h, "Errands", "Edit list");
        await pick(h, "Tomorrow");
        expect(day(h).value).toBe("");
        expect(selectedDate(h)).toEqual(["Tomorrow"]);
        await h.change(day(h), "2027-02-01");
        await h.change(day(h), "");
        expect(selectedDate(h)).toEqual(["None"]);
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the list dialog#Date has passed]]
      it("says that a passed date is not used", async () => {
        const h = await setup({ files: errands("---\ndefault-date: 2026-12-01\n---\n"), settings: FM, now: NOW });
        await listMenu(h, "Errands", "Edit list");
        expect(day(h).value).toBe("2026-12-01");
        expect(text(dm(h).querySelector(".qx-appear-day-passed"))).toBe("This date has passed. New tasks start without a date.");
        await h.change(day(h), "2026-12-18");
        expect(dm(h).querySelector(".qx-appear-day-passed")).toBeNull();
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the list dialog#Tag suggestions for the defaults]]
      it("suggests #errand when #err is typed in Default tags", async () => {
        const h = await setup({ files: { Home: "- [ ] x #errand", Errands: "" }, settings: FM, now: NOW });
        await listMenu(h, "Errands", "Edit list");
        await h.type(tagsField(h), "#err");
        const items = [...document.querySelectorAll(".suggestion-container .suggestion-item")];
        expect(items.map((i) => text(i))).toEqual(["#errand", "Add tag#err"]);
        await h.click(items[0]);
        expect(tagsField(h).value.trim()).toBe("#errand");
      });

      // @tg: verifies:: [[openspec:task-lists#List defaults in the list dialog#Cancel keeps the defaults]]
      it("leaves the file unchanged when the dialog is closed without Apply", async () => {
        const h = await setup({ files: { Errands: "- [ ] a" }, settings: FM, now: NOW });
        const before = h.file("Errands");
        await listMenu(h, "Errands", "Edit list");
        await pick(h, "Today");
        await h.click(h.button("Cancel", dm(h)));
        expect(h.file("Errands")).toBe(before);
      });
    });

    // @tg: verifies:: [[openspec:task-lists#List appearance dialog#Apply without changes]]
    it("changes neither the file nor the saved colors and icons when Apply is clicked without changes", async () => {
      for (const settings of [FM, ALL]) {
        const h = await setup({ files: { Home: "- [ ] a" }, settings, now: NOW });
        const before = h.file("Home");
        const saved = JSON.stringify({ c: h.saved.listColors, i: h.saved.listIcons });
        await listMenu(h, "Home", "Edit list");
        await h.click(h.button("Apply", dm(h)));
        expect(h.file("Home")).toBe(before);
        expect(JSON.stringify({ c: h.saved.listColors, i: h.saved.listIcons })).toBe(saved);
      }
    });

    // @tg: verifies:: [[openspec:task-lists#Writing the list appearance#Automatic color is not written]]
    it("writes only icon: star when the automatic color is kept", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: FM, now: NOW });
      const auto = h.saved.listColors.Home;
      await listMenu(h, "Home", "Edit list");
      await h.click(dm(h).querySelector(".qx-appear-icon-btn[data-icon='star']")!);
      await h.click(h.button("Apply", dm(h)));
      expect(h.file("Home")).toBe("---\nicon: star\n---\n# Home\n\n- [ ] a\n");
      expect(railEntry(h, "Home").querySelector(".qx-list-ic")!.classList).toContain(`c-${auto}`);
    });
  });

  describe("goal notes are not lists", () => {
    // @tg: verifies:: [[openspec:task-lists#Goal notes are not lists#Goal folder inside the task folder]]
    it("leaves out the goal notes when the goal folder lies inside the task folder", async () => {
      const h = await setup({ files: { "Projects/Work.md": "# Work\n", "Projects/Goals/Ship v2.md": "" }, settings: { ...ALL, folder: "Projects", goalFolder: "Projects/Goals" } });
      expect(h.store.lists.map((l) => l.name)).toEqual(["Work"]);
      expect(h.store.goals.map((g) => g.name)).toEqual(["Ship v2"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Goal notes are not lists#Task folder inside the goal folder]]
    it("leaves out the lists when the task folder lies inside the goal folder", async () => {
      const h = await setup({ files: { "Planning/Tasks/Work.md": "# Work\n", "Planning/Ship v2.md": "" }, settings: { ...ALL, folder: "Planning/Tasks", goalFolder: "Planning" } });
      expect(h.store.lists.map((l) => l.name)).toEqual(["Work"]);
      expect(h.store.goals.map((g) => g.name)).toEqual(["Ship v2"]);
    });
  });

  describe("goals of a list", () => {
    const GOALS = { "Projects/Goals/Ship v2.md": "", "Projects/Goals/Learn Rust.md": "" };
    const website = (fm: string, tasks = "- [ ] Build") => ({ [`${TASKS}/Website.md`]: `${fm ? `---\n${fm}\n---\n` : ""}# Website\n\n${tasks}\n` });
    const linked = (h: Harness) => h.store.listGoals("Website").map((g) => g.name);

    // @tg: verifies:: [[openspec:task-lists#Goals of a list#One goal]]
    it("links a list to the goal in its frontmatter", async () => {
      const h = await setup({ files: { ...website('goal: "[[Ship v2]]"'), ...GOALS }, settings: ALL });
      expect(linked(h)).toEqual(["Ship v2"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Goals of a list#Several goals]]
    it("links a list to every goal of a YAML list", async () => {
      const h = await setup({ files: { ...website('goal:\n  - "[[Ship v2]]"\n  - "[[Learn Rust]]"'), ...GOALS }, settings: ALL });
      expect(linked(h)).toEqual(["Ship v2", "Learn Rust"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Goals of a list#Plain name]]
    it("reads a plain name as a link", async () => {
      const h = await setup({ files: { ...website("goal: Ship v2"), ...GOALS }, settings: ALL });
      expect(linked(h)).toEqual(["Ship v2"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Goals of a list#Unknown goal]]
    it("ignores a link to an unknown goal and keeps the file", async () => {
      const files = website('goal: "[[Old goal]]"');
      const h = await setup({ files, settings: ALL });
      expect(linked(h)).toEqual([]);
      expect(h.file("Website")).toBe(files[`${TASKS}/Website.md`]);
    });

    // @tg: verifies:: [[openspec:task-lists#Goals of a list#Appearance toggle is off]]
    it("reads the goals whether or not the list appearance is kept in the frontmatter", async () => {
      const h = await setup({ files: { ...website('goal: "[[Ship v2]]"'), ...GOALS }, settings: { ...ALL, storeListAppearanceInFrontmatter: false } });
      expect(linked(h)).toEqual(["Ship v2"]);
    });

    async function openDialog(h: Harness) {
      await listMenu(h, "Website", "Edit list");
      return h.modal.contentEl;
    }

    // @tg: verifies:: [[openspec:task-lists#Goals in the list dialog#Link a list]]
    it("writes the goal picked in the dialog into the frontmatter on Apply", async () => {
      const h = await setup({ files: { ...website(""), ...GOALS }, settings: ALL });
      const m = await openDialog(h);
      await h.type(m.querySelector<HTMLInputElement>(".qx-goal-input")!, "Ship");
      await h.click([...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")].find((e) => text(e) === "Ship v2")!);
      await h.click(h.button("Apply", m));
      expect(h.file("Website")).toBe('---\ngoal: "[[Ship v2]]"\n---\n# Website\n\n- [ ] Build\n');
    });

    // @tg: verifies:: [[openspec:task-lists#Goals in the list dialog#Unlink a list]]
    it("removes the property when the last goal is removed", async () => {
      const h = await setup({ files: { ...website('color: teal\ngoal: "[[Ship v2]]"'), ...GOALS }, settings: ALL });
      const m = await openDialog(h);
      await h.click(m.querySelector(".qx-goal-rm")!);
      await h.click(h.button("Apply", m));
      expect(h.file("Website")).toBe("---\ncolor: teal\n---\n# Website\n\n- [ ] Build\n");
    });

    // @tg: verifies:: [[openspec:task-lists#Goals in the list dialog#Undo]]
    it("undoes linking a list in one step", async () => {
      const files = website("");
      const h = await setup({ files: { ...files, ...GOALS }, settings: ALL });
      await h.store.setListGoals("Website", [h.store.goalByName("Ship v2")!]);
      await h.store.whenSaved();
      expect(linked(h)).toEqual(["Ship v2"]);
      await h.ctx.doUndo();
      await settle();
      expect(h.file("Website")).toBe(files[`${TASKS}/Website.md`]);
      expect(linked(h)).toEqual([]);
    });
  });
});

describe("task lists and the history files", () => {
  // @tg: verifies:: [[openspec:task-lists#List discovery#Deleted tasks file in the task folder]]
  it("does not read the deleted tasks file in the task folder as a list", async () => {
    const h = await setup({
      settings: { folder: "Tasks", deletedTasksFile: "Tasks/Deleted.md" },
      files: { "Tasks/Inbox.md": "# Inbox\n\n- [ ] a\n", "Tasks/Deleted.md": deletedFile([["2026-12-04 10:00", "Inbox", ["- [ ] gone"]]]) },
    });
    expect(h.store.lists.map((l) => l.name)).toEqual(["Inbox"]);
    expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["Inbox"]);
  });

  // @tg: verifies:: [[openspec:activity-log#Activity log file#Log file in the task folder]]
  it("does not read the activity log in the task folder as a list", async () => {
    const h = await setup({
      settings: { folder: "Tasks", activityLogFile: "Tasks/Log.md" },
      files: { "Tasks/Inbox.md": "# Inbox\n\n- [ ] a\n", "Tasks/Log.md": "# Activity log\n\n## 2026-12-04\n\n- 10:00 add \"a\" [list:: Inbox]\n" },
    });
    expect(h.store.lists.map((l) => l.name)).toEqual(["Inbox"]);
  });
});
