// @vitest-environment jsdom
// UI tests for openspec/specs/recently-deleted/spec.md (change recently-deleted-tasks)
import { describe, expect, it } from "vitest";
import { Harness, setup, text } from "./harness";
import { DEFAULT_DELETED, deletedFile, flush, historyFile, openSection } from "./history";

const DEFAULT_FILE = DEFAULT_DELETED;
const LIST = { defaultSection: "list" };

const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .qx-task-line")!;

/** Delete the subtask `title` of `parent` with its × button in the detail drawer */
async function deleteSubtask(h: Harness, parent: string, title: string) {
  await h.click(line(h.row(parent)));
  const sub = h.$$(".qx-subtask", h.detail!).find((r) => (r.querySelector("input[type=text]") as HTMLInputElement).value === title)!;
  await h.click(h.byText("button", "×", sub));
  await flush(h);
}

async function deleteTask(h: Harness, title: string) {
  await h.contextmenu(line(h.row(title)));
  await h.chooseMenu("Delete");
  await flush(h);
}

const openDeleted = (h: Harness) => openSection(h, "Recently deleted");

const rows = (h: Harness) => h.$$(".qx-deleted-row");
const rowTitles = (h: Harness) => rows(h).map((r) => text(r.querySelector(".qx-history-title")));
function row(h: Harness, title: string): HTMLElement {
  const r = rows(h).find((x) => text(x.querySelector(".qx-history-title")) === title);
  if (!r) throw new Error(`No row "${title}" (have: ${rowTitles(h).join(", ")})`);
  return r;
}
const file = (h: Harness, path = DEFAULT_FILE) => historyFile(h, path);

/** Boot with a deleted tasks file in the plugin's folder */
async function withKept(opts: Parameters<typeof setup>[0], entries: [string, string, string[], string?][]) {
  const h = await setup({ ...opts, open: false });
  h.vault.seedHidden(DEFAULT_FILE, deletedFile(entries));
  await h.openView();
  await flush(h);
  return h;
}

async function batchDelete(h: Harness, titles: string[]) {
  await h.click(h.button(/^(Batch|Exit batch)$/));
  for (const t of titles) await h.click(line(h.row(t)));
  await h.click(h.button("Delete", h.$(".qx-batchbar")!));
  await flush(h);
}

describe("recently deleted", () => {
  describe("keeping deleted tasks", () => {
    // @tg: verifies:: [[openspec:recently-deleted#Keeping deleted tasks#Delete a task]]
    it("removes the line, shows Deleted and lists the task in Recently deleted", async () => {
      const h = await setup({ files: { Work: "- [ ] Send invoice 📅 2026-12-21" }, settings: { ...LIST, keepDeletedTasks: "30" } });
      await deleteTask(h, "Send invoice");
      expect(h.lines("Work")).toEqual([]);
      expect(h.notices.at(-1)).toBe("Deleted");
      await openDeleted(h);
      expect(rowTitles(h)).toEqual(["Send invoice"]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Keeping deleted tasks#Subtasks and note are kept]]
    it("keeps one entry with the note and the subtask", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  > n\n  - [ ] c" }, settings: LIST });
      await deleteTask(h, "p");
      await openDeleted(h);
      expect(rowTitles(h)).toEqual(["p"]);
      expect(text(row(h, "p"))).toContain("1 subtask");
      expect(file(h)).toContain("```markdown\n- [ ] p\n  > n\n  - [ ] c\n```");
    });

    // @tg: verifies:: [[openspec:recently-deleted#Keeping deleted tasks#Batch delete]]
    it("keeps three entries for a batch delete, each restorable on its own", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: LIST });
      await batchDelete(h, ["a", "b", "c"]);
      await openDeleted(h);
      expect(rowTitles(h).sort()).toEqual(["a", "b", "c"]);
      await h.click(h.byText("button", "Restore", row(h, "b")));
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [ ] b"]);
      expect(rowTitles(h).sort()).toEqual(["a", "c"]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Keeping deleted tasks#Subtask deleted on its own]]
    it("lists a subtask deleted with × in the drawer with its parent", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] c" }, settings: LIST });
      await deleteSubtask(h, "p", "c");
      expect(h.lines("Home")).toEqual(["- [ ] p"]);
      await openDeleted(h);
      expect(text(row(h, "c"))).toContain('Subtask of "p"');
      expect(file(h)).toContain("list:: Home\nparent:: p\n");
    });

    // @tg: verifies:: [[openspec:recently-deleted#Keeping deleted tasks#Keeping is off]]
    it("adds nothing with Keep deleted tasks off", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { ...LIST, keepDeletedTasks: "off" } });
      await deleteTask(h, "a");
      expect(h.lines("Home")).toEqual([]);
      expect(file(h)).toBeUndefined();
    });

    // @tg: verifies:: [[openspec:recently-deleted#Keeping deleted tasks#Task removed in the editor]]
    it("adds nothing for a line removed in the editor", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: LIST });
      await h.vault.externalModify("Projects/Tasks/Home.md", "# Home\n\n- [ ] b\n");
      await h.advance(500);
      expect(h.titles()).toEqual(["b"]);
      await openDeleted(h);
      expect(rows(h)).toHaveLength(0);
      expect(file(h)).toBeUndefined();
    });

    // @tg: verifies:: [[openspec:recently-deleted#Keeping deleted tasks#Deleted list]]
    it("does not keep the tasks of a deleted list", async () => {
      const h = await setup({ files: { Old: "- [ ] a\n- [ ] b\n- [ ] c", Home: "" }, settings: LIST });
      await h.contextmenu(h.railItem("Old"));
      await h.chooseMenu("Delete list");
      await h.click(h.button("Delete", h.modal.contentEl));
      await flush(h);
      expect(h.app.fileManager.trashed).toEqual(["Projects/Tasks/Old.md"]);
      await openDeleted(h);
      expect(rows(h)).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Keeping deleted tasks#File cannot be written]]
    it("still deletes the task and says that it was not kept when the file cannot be written", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: LIST });
      h.vault.unwritable.add(DEFAULT_FILE);
      await deleteTask(h, "a");
      expect(h.lines("Home")).toEqual([]);
      expect(h.notices).toContain('The task was deleted, but it could not be kept in "Recently deleted"');
    });
  });

  describe("deleted tasks file", () => {
    // @tg: verifies:: [[openspec:recently-deleted#Deleted tasks file#Default location]]
    it("writes to deleted-tasks.md in the plugin's folder", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: LIST });
      await deleteTask(h, "a");
      expect(h.vault.hiddenText(DEFAULT_FILE)).toContain("- [ ] a");
      expect(h.vault.getMarkdownFiles().map((f) => f.path)).toEqual(["Projects/Tasks/Home.md"]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Deleted tasks file#Entry of a task]]
    it("ends with the entry of the task: time, list and its lines in a code block", async () => {
      const h = await setup({
        files: { Work: "- [ ] Send invoice 📅 2026-12-21\n  > ask Kim\n  - [ ] Attach timesheet" },
        settings: LIST,
        now: "2026-12-20T14:02",
      });
      await deleteTask(h, "Send invoice");
      expect(file(h)!.endsWith("## 2026-12-20 14:02\nlist:: Work\n\n```markdown\n- [ ] Send invoice 📅 2026-12-21\n  > ask Kim\n  - [ ] Attach timesheet\n```\n")).toBe(true);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Deleted tasks file#Entry of a subtask]]
    it("writes list and parent lines for a subtask", async () => {
      const h = await setup({ files: { Work: "- [ ] Send invoice\n  - [ ] Attach timesheet" }, settings: LIST });
      await deleteSubtask(h, "Send invoice", "Attach timesheet");
      expect(file(h)).toMatch(/list:: Work\nparent:: Send invoice\n\n```markdown\n- \[ \] Attach timesheet\n```/);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Deleted tasks file#Note with a code block]]
    it("fences an entry with four backticks when the note holds a code block", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n  > ```js\n  > x()\n  > ```" }, settings: LIST });
      await deleteTask(h, "a");
      expect(file(h)).toContain("````markdown\n- [ ] a\n  > ```js\n  > x()\n  > ```\n````");
      await openDeleted(h);
      await h.click(h.byText("button", "Restore", row(h, "a")));
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > ```js", "  > x()", "  > ```"]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Deleted tasks file#File in the vault]]
    it("writes to a vault path, creating the file and its folder", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { ...LIST, deletedTasksFile: "Kept/Deleted.md" } });
      await deleteTask(h, "a");
      expect(h.vault.has("Kept")).toBe(true);
      expect(h.vault.text("Kept/Deleted.md")).toContain("- [ ] a");
      expect(h.vault.hiddenText(DEFAULT_FILE)).toBeUndefined();
    });

    // @tg: verifies:: [[openspec:recently-deleted#Deleted tasks file#New file]]
    it("creates the file with the heading Deleted tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: LIST, now: "2026-12-05T09:30" });
      await deleteTask(h, "a");
      expect(file(h)).toBe("# Deleted tasks\n\n## 2026-12-05 09:30\nlist:: Home\n\n```markdown\n- [ ] a\n```\n");
    });
  });

  describe("retention period", () => {
    // @tg: verifies:: [[openspec:recently-deleted#Retention period#Entry expires]]
    it("hides an entry older than 30 days without changing the file", async () => {
      const h = await withKept({ now: "2026-12-20T10:00", settings: { keepDeletedTasks: "30" } }, [["2026-11-19 10:00", "Home", ["- [ ] old"]]]);
      const before = file(h);
      await openDeleted(h);
      expect(rows(h)).toHaveLength(0);
      expect(file(h)).toBe(before);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Retention period#Expired entries removed with the next write]]
    it("removes expired entries with the next write", async () => {
      const h = await withKept({ now: "2026-12-20T10:00", files: { Home: "- [ ] new" }, settings: { ...LIST, keepDeletedTasks: "30" } }, [
        ["2026-11-19 10:00", "Home", ["- [ ] old"]],
      ]);
      await deleteTask(h, "new");
      expect(file(h)).toContain("- [ ] new");
      expect(file(h)).not.toContain("2026-11-19");
    });

    // @tg: verifies:: [[openspec:recently-deleted#Retention period#Shorter period]]
    it("stops listing a task when the period gets shorter", async () => {
      const h = await withKept({ now: "2026-12-20T10:00", settings: { keepDeletedTasks: "30" } }, [["2026-12-05 10:00", "Home", ["- [ ] a"]]]);
      await openDeleted(h);
      expect(rowTitles(h)).toEqual(["a"]);
      h.settings.keepDeletedTasks = "7";
      h.store.trigger("update");
      await flush(h);
      expect(rows(h)).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Retention period#Kept forever]]
    it("lists old entries without days left with ∞", async () => {
      const h = await withKept({ now: "2026-12-20T10:00", settings: { keepDeletedTasks: "forever" } }, [["2025-01-10 10:00", "Home", ["- [ ] a"]]]);
      await openDeleted(h);
      expect(rowTitles(h)).toEqual(["a"]);
      expect(row(h, "a").querySelector(".qx-history-left")).toBeNull();
    });

    // @tg: verifies:: [[openspec:recently-deleted#Retention period#Switched off with entries left]]
    it("keeps listing the entries after switching off, and they can be restored", async () => {
      const h = await withKept({ files: { Home: "" }, settings: { keepDeletedTasks: "30" } }, [
        ["2026-12-01 10:00", "Home", ["- [ ] a"]],
        ["2026-12-02 10:00", "Home", ["- [ ] b"]],
      ]);
      h.settings.keepDeletedTasks = "off";
      h.store.trigger("update");
      await openDeleted(h);
      expect(rowTitles(h)).toEqual(["b", "a"]);
      await h.click(h.byText("button", "Restore", row(h, "a")));
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });
  });

  describe("recently deleted section", () => {
    // @tg: verifies:: [[openspec:recently-deleted#Recently deleted section#Rows grouped by day]]
    it("groups the rows by day, newest first", async () => {
      const h = await withKept({ now: "2026-12-20T10:00" }, [
        ["2026-12-18 09:00", "Home", ["- [ ] b"]],
        ["2026-12-18 10:00", "Home", ["- [ ] c"]],
        ["2026-12-20 08:00", "Home", ["- [ ] a"]],
      ]);
      await openDeleted(h);
      const days = h.$$(".qx-history-day").map((d) => ({ day: d.dataset.day, rows: [...d.querySelectorAll(".qx-history-title")].map(text) }));
      expect(days).toEqual([
        { day: "2026-12-20", rows: ["a"] },
        { day: "2026-12-18", rows: ["c", "b"] },
      ]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Recently deleted section#Row content]]
    it("shows title, date, list in its color, subtasks and days left, with Restore and Delete forever", async () => {
      const h = await withKept({ now: "2026-12-20T10:00", files: { Work: "" }, settings: { keepDeletedTasks: "30", listColors: { Work: "rose" } } }, [
        ["2026-12-17 10:00", "Work", ["- [ ] Send invoice 📅 2026-12-21", "  - [ ] x", "  - [ ] y"]],
      ]);
      await openDeleted(h);
      const r = row(h, "Send invoice");
      expect(r.querySelector(".qx-history-date")).not.toBeNull();
      const list = r.querySelector(".qx-history-list")!;
      expect(text(list)).toBe("Work");
      expect(list.classList).toContain("c-rose");
      expect(text(r)).toContain("2 subtasks");
      expect(text(r)).toContain("27 days left");
      expect(h.byText("button", "Restore", r)).toBeTruthy();
      expect(h.byText("button", "Delete forever", r)).toBeTruthy();
    });

    // @tg: verifies:: [[openspec:recently-deleted#Recently deleted section#Menu button of a row]]
    it("opens the row's menu from its ⋯ button and on a long-press", async () => {
      const h = await withKept({ files: { Work: "" }, coarse: true }, [["2026-12-04 10:00", "Work", ["- [ ] a"]]]);
      await openDeleted(h);
      await h.click(row(h, "a").querySelector<HTMLElement>(".qx-deleted-more")!);
      const titles = h.menu.titles();
      expect(titles).toEqual(["Restore", "Restore to list", "Delete forever"]);
      h.menu.hide();
      await h.touch(row(h, "a"), { x: 5, y: 5 }, { x: 5, y: 5 }, 600);
      expect(h.menu.titles()).toEqual(titles);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Recently deleted section#Read-only rows]]
    it("has no checkbox and opens no drawer", async () => {
      const h = await withKept({}, [["2026-12-04 10:00", "Home", ["- [ ] a"]]]);
      await openDeleted(h);
      await h.click(row(h, "a").querySelector(".qx-history-title")!);
      expect(h.detail).toBeNull();
      expect(row(h, "a").querySelector("input[type=checkbox], .qx-circle")).toBeNull();
    });

    // @tg: verifies:: [[openspec:recently-deleted#Recently deleted section#Search]]
    it("filters the rows by title", async () => {
      const h = await withKept({}, [
        ["2026-12-04 10:00", "Home", ["- [ ] Send invoice"]],
        ["2026-12-04 11:00", "Home", ["- [ ] Buy milk"]],
      ]);
      await openDeleted(h);
      await h.type(h.$(".qx-header .qx-search") as HTMLInputElement, "milk");
      expect(rowTitles(h)).toEqual(["Buy milk"]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Recently deleted section#Empty section]]
    it("says that deleted tasks appear here and are kept for 30 days", async () => {
      const h = await setup({ settings: { keepDeletedTasks: "30" } });
      await openDeleted(h);
      expect(text(h.$(".qx-empty"))).toBe("Deleted tasks appear here and are kept for 30 days.");
    });

    // @tg: verifies:: [[openspec:recently-deleted#Recently deleted section#List no longer exists]]
    it("shows a list that no longer exists without a color", async () => {
      const h = await withKept({ files: { Home: "" } }, [["2026-12-04 10:00", "Old", ["- [ ] a"]]]);
      await openDeleted(h);
      const list = row(h, "a").querySelector(".qx-history-list")!;
      expect(text(list)).toBe("Old");
      expect(list.classList).toContain("is-gone");
    });
  });

  describe("restoring a deleted task", () => {
    // @tg: verifies:: [[openspec:recently-deleted#Restoring a deleted task#Restore to the original list]]
    it("appends the task with note and subtask to its list and says so", async () => {
      const h = await setup({ files: { Work: "- [ ] Send invoice\n  > ask Kim\n  - [ ] sub\n- [ ] other" }, settings: LIST });
      await deleteTask(h, "Send invoice");
      await openDeleted(h);
      await h.click(h.byText("button", "Restore", row(h, "Send invoice")));
      await flush(h);
      expect(h.lines("Work")).toEqual(["- [ ] other", "- [ ] Send invoice", "  > ask Kim", "  - [ ] sub"]);
      expect(rows(h)).toHaveLength(0);
      expect(h.notices.at(-1)).toBe('Restored to "Work"');
    });

    // @tg: verifies:: [[openspec:recently-deleted#Restoring a deleted task#Original list no longer exists]]
    it("creates the list again and says so", async () => {
      const h = await withKept({ files: { Home: "" } }, [["2026-12-04 10:00", "Old", ["- [ ] a"]]]);
      await openDeleted(h);
      await h.click(h.byText("button", "Restore", row(h, "a")));
      await flush(h);
      expect(h.lines("Old")).toEqual(["- [ ] a"]);
      expect(h.notices.at(-1)).toBe('Restored to "Old", which was created again');
    });

    // @tg: verifies:: [[openspec:recently-deleted#Restoring a deleted task#List renamed since]]
    it("restores to the list under its new name", async () => {
      const h = await setup({ files: { Work: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "list" } });
      await h.store.remove(h.store.list("Work")!.tasks[0].id);
      await h.store.renameList("Work", "Job");
      await flush(h);
      await openSection(h, "Recently deleted");
      await h.click(h.$(".qx-restore-btn")!);
      await flush(h);
      expect(h.lines("Job")).toEqual(["- [ ] b", "- [ ] a"]);
      expect(h.file("Work")).toBeUndefined();
      expect(h.notices.at(-1)).toBe('Restored to "Job"');
    });

    // @tg: verifies:: [[openspec:recently-deleted#Restoring a deleted task#List renamed since and old name used again]]
    it("restores to the renamed list although a new list has the old name", async () => {
      const h = await setup({ files: { Work: "- [ ] a" }, settings: { defaultSection: "list" } });
      await h.store.remove(h.store.list("Work")!.tasks[0].id);
      await h.store.renameList("Work", "Job");
      await h.store.addList("Work");
      await flush(h);
      await openSection(h, "Recently deleted");
      await h.click(h.$(".qx-restore-btn")!);
      await flush(h);
      expect(h.lines("Job")).toEqual(["- [ ] a"]);
      expect(h.lines("Work")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Restoring a deleted task#Restore a subtask under its parent]]
    it("restores a subtask as the last subtask of its parent", async () => {
      const h = await withKept({ files: { Work: "- [ ] p\n  - [ ] x" } }, [["2026-12-04 10:00", "Work", ["- [ ] c"], "p"]]);
      await openDeleted(h);
      await h.click(h.byText("button", "Restore", row(h, "c")));
      await flush(h);
      expect(h.lines("Work")).toEqual(["- [ ] p", "  - [ ] x", "  - [ ] c"]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Restoring a deleted task#Parent no longer exists]]
    it("restores a subtask as a top-level task when its parent is gone", async () => {
      const h = await withKept({ files: { Work: "- [ ] q" } }, [["2026-12-04 10:00", "Work", ["- [ ] c"], "p"]]);
      await openDeleted(h);
      await h.click(h.byText("button", "Restore", row(h, "c")));
      await flush(h);
      expect(h.lines("Work")).toEqual(["- [ ] q", "- [ ] c"]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Restoring a deleted task#Restore to another list]]
    it("restores to the list chosen in Restore to list", async () => {
      const h = await withKept({ files: { Work: "", Home: "- [ ] h" } }, [["2026-12-04 10:00", "Work", ["- [ ] a"]]]);
      await openDeleted(h);
      await h.contextmenu(row(h, "a"));
      await h.chooseMenu("Restore to list", "Home");
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [ ] h", "- [ ] a"]);
      expect(h.lines("Work")).toEqual([]);
      expect(rows(h)).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Restoring a deleted task#Completed task stays completed]]
    it("keeps the status and dates of a completed task", async () => {
      const h = await withKept({ files: { Home: "" } }, [["2026-12-04 10:00", "Home", ["- [x] a 📅 2026-12-03 ✅ 2026-12-03"]]]);
      await openDeleted(h);
      await h.click(h.byText("button", "Restore", row(h, "a")));
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-03 ✅ 2026-12-03"]);
    });
  });

  describe("removing deleted tasks for good", () => {
    // @tg: verifies:: [[openspec:recently-deleted#Removing deleted tasks for good#Delete forever]]
    it("removes one entry after confirming", async () => {
      const h = await withKept({}, [
        ["2026-12-04 10:00", "Home", ["- [ ] a"]],
        ["2026-12-04 11:00", "Home", ["- [ ] b"]],
      ]);
      await openDeleted(h);
      await h.click(h.byText("button", "Delete forever", row(h, "a")));
      expect(text(h.modal.contentEl)).toContain("Remove 1 deleted task for good?");
      await h.click(h.button("Delete forever", h.modal.contentEl));
      await flush(h);
      expect(rowTitles(h)).toEqual(["b"]);
      expect(file(h)).not.toContain("- [ ] a");
    });

    // @tg: verifies:: [[openspec:recently-deleted#Removing deleted tasks for good#Cancel]]
    it("keeps the row when the dialog is cancelled", async () => {
      const h = await withKept({}, [["2026-12-04 10:00", "Home", ["- [ ] a"]]]);
      await openDeleted(h);
      await h.click(h.byText("button", "Delete forever", row(h, "a")));
      await h.click(h.button("Cancel", h.modal.contentEl));
      await flush(h);
      expect(rowTitles(h)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Removing deleted tasks for good#Empty]]
    it("empties the section after confirming the dialog that names 5 tasks", async () => {
      const h = await withKept(
        {},
        ["a", "b", "c", "d", "e"].map((t, i): [string, string, string[]] => [`2026-12-04 1${i}:00`, "Home", [`- [ ] ${t}`]])
      );
      await openDeleted(h);
      await h.click(h.button("Empty", h.header));
      expect(text(h.modal.contentEl)).toContain("Remove 5 deleted tasks for good?");
      await h.click(h.button("Empty", h.modal.contentEl));
      await flush(h);
      expect(rows(h)).toHaveLength(0);
      expect(file(h)).not.toContain("## ");
      expect(h.queryByText(".qx-header button", "Empty")).toBeNull();
    });

    // @tg: verifies:: [[openspec:recently-deleted#Removing deleted tasks for good#Not undoable]]
    it("does not bring a task removed for good back with Ctrl+Z", async () => {
      const h = await withKept({ files: { Home: "" } }, [["2026-12-04 10:00", "Home", ["- [ ] a"]]]);
      await openDeleted(h);
      await h.click(h.byText("button", "Delete forever", row(h, "a")));
      await h.click(h.button("Delete forever", h.modal.contentEl));
      await flush(h);
      expect(h.store.canUndo).toBe(false);
      await h.press("z", { ctrl: true }, h.root);
      await flush(h);
      expect(rows(h)).toHaveLength(0);
      expect(h.lines("Home")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Removing deleted tasks for good#Empty also removes expired entries]]
    it("names only the listed task, and removes the expired ones too", async () => {
      const h = await withKept({ now: "2026-12-20T10:00", settings: { keepDeletedTasks: "7" } }, [
        ["2026-11-01 10:00", "Home", ["- [ ] old1"]],
        ["2026-11-02 10:00", "Home", ["- [ ] old2"]],
        ["2026-12-19 10:00", "Home", ["- [ ] a"]],
      ]);
      await openDeleted(h);
      await h.click(h.button("Empty", h.header));
      expect(text(h.modal.contentEl)).toContain("Remove 1 deleted task for good?");
      await h.click(h.button("Empty", h.modal.contentEl));
      await flush(h);
      expect(file(h)).not.toContain("## ");
    });
  });

  describe("undoing deletions and restores", () => {
    // @tg: verifies:: [[openspec:recently-deleted#Undoing deletions and restores#Undo a deletion]]
    it("puts the task back and takes it out of Recently deleted", async () => {
      const h = await setup({ files: { Home: "- [ ] x\n- [ ] a\n- [ ] y" }, settings: LIST });
      await deleteTask(h, "a");
      await h.click(h.$(".qx-undo-btn")!);
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [ ] x", "- [ ] a", "- [ ] y"]);
      await openDeleted(h);
      expect(rows(h)).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Undoing deletions and restores#Undo a batch deletion]]
    it("puts all three back in one step", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] c" }, settings: LIST });
      await batchDelete(h, ["a", "b", "c"]);
      await h.click(h.$(".qx-undo-btn")!);
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
      expect(h.lines("Work")).toEqual(["- [ ] c"]);
      await openDeleted(h);
      expect(rows(h)).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Undoing deletions and restores#Undo a restore]]
    it("removes the task again and puts its entry back under its day", async () => {
      const h = await withKept({ now: "2026-12-20T10:00", files: { Home: "" } }, [["2026-12-18 09:00", "Home", ["- [ ] a"]]]);
      await openDeleted(h);
      await h.click(h.byText("button", "Restore", row(h, "a")));
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      await h.press("z", { ctrl: true }, h.root);
      await flush(h);
      expect(h.lines("Home")).toEqual([]);
      expect(h.notices.at(-1)).toBe('Undone: restore "a"');
      expect(h.$$(".qx-history-day").map((d) => d.dataset.day)).toEqual(["2026-12-18"]);
      expect(rowTitles(h)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Undoing deletions and restores#Undo after the entry was removed for good]]
    it("leaves the file unchanged when the entry is gone already", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: LIST });
      await deleteTask(h, "a");
      await openDeleted(h);
      await h.click(h.byText("button", "Delete forever", row(h, "a")));
      await h.click(h.button("Delete forever", h.modal.contentEl));
      await flush(h);
      const before = file(h);
      await h.click(h.$(".qx-undo-btn")!);
      await flush(h);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(file(h)).toBe(before);
    });
  });

  describe("deleted tasks file changed outside the plugin", () => {
    const VAULT = { deletedTasksFile: "Kept/Deleted.md" };

    // @tg: verifies:: [[openspec:recently-deleted#Deleted tasks file changed outside the plugin#Entry removed in the editor]]
    it("shows only the entries left after an edit", async () => {
      const h = await setup({
        settings: VAULT,
        files: { "Kept/Deleted.md": deletedFile([["2026-12-04 10:00", "Home", ["- [ ] a"]], ["2026-12-04 11:00", "Home", ["- [ ] b"]]]) },
      });
      await h.vault.externalModify("Kept/Deleted.md", deletedFile([["2026-12-04 11:00", "Home", ["- [ ] b"]]]));
      await openDeleted(h);
      expect(rowTitles(h)).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Deleted tasks file changed outside the plugin#File deleted]]
    it("is empty after the file was deleted", async () => {
      const h = await setup({ settings: VAULT, files: { "Kept/Deleted.md": deletedFile([["2026-12-04 10:00", "Home", ["- [ ] a"]]]) } });
      await h.vault.delete(h.vault.getAbstractFileByPath("Kept/Deleted.md")!);
      await openDeleted(h);
      expect(rows(h)).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Deleted tasks file changed outside the plugin#Other text is kept]]
    it("keeps a paragraph between entries and does not show it", async () => {
      const text0 = deletedFile([["2026-12-04 10:00", "Home", ["- [ ] a"]]]) + "\nA note of mine.\n\n" + deletedFile([["2026-12-04 11:00", "Home", ["- [ ] b"]]], "").trimStart();
      const h = await setup({ settings: { ...VAULT, ...LIST }, files: { Home: "- [ ] c", "Kept/Deleted.md": text0 } });
      await deleteTask(h, "c");
      const f = h.vault.text("Kept/Deleted.md")!;
      expect(f).toContain("A note of mine.");
      expect(f.indexOf("A note of mine.")).toBeLessThan(f.indexOf("- [ ] b"));
      await openDeleted(h);
      expect(rowTitles(h).sort()).toEqual(["a", "b", "c"]);
      expect(text(h.board)).not.toContain("A note of mine.");
    });

    // @tg: verifies:: [[openspec:recently-deleted#Deleted tasks file changed outside the plugin#Entry added by another device]]
    it("lists an entry a sync tool added while another section was shown", async () => {
      const h = await setup({ settings: { ...VAULT, ...LIST }, files: { "Kept/Deleted.md": deletedFile([]) } });
      h.vault.setSilently("Kept/Deleted.md", deletedFile([["2026-12-04 10:00", "Home", ["- [ ] synced"]]]));
      await openDeleted(h);
      expect(rowTitles(h)).toEqual(["synced"]);
    });

    // @tg: verifies:: [[openspec:recently-deleted#Deleted tasks file changed outside the plugin#Path changed]]
    it("leaves the old file alone and is empty after changing the path", async () => {
      const h = await withKept({}, [
        ["2026-12-04 10:00", "Home", ["- [ ] a"]],
        ["2026-12-04 11:00", "Home", ["- [ ] b"]],
      ]);
      const before = file(h);
      h.settings.deletedTasksFile = "Kept/Deleted.md";
      h.store.trigger("update");
      await openDeleted(h);
      expect(rows(h)).toHaveLength(0);
      expect(file(h)).toBe(before);
    });
  });
});
