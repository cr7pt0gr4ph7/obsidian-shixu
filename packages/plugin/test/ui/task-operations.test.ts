// @vitest-environment jsdom
// UI tests for openspec/specs/task-operations/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { GOALS, TASKS, settle, setup, text } from "./harness";
import { line, openDrawer } from "./helpers";

/** Fill in and submit the "New task" dialog */
async function addViaDialog(h: Harness, title: string, fields: { start?: string; due?: string; list?: string } = {}) {
  await h.click(h.$(".qx-header-add")!);
  const m = h.modal.contentEl;
  const dates = m.querySelectorAll<HTMLInputElement>("input[type=date]");
  if (fields.start !== undefined) await h.change(dates[0], fields.start);
  if (fields.due !== undefined) await h.change(dates[1], fields.due);
  if (fields.list !== undefined) await h.change(m.querySelector(".qx-field-list") as HTMLInputElement, fields.list);
  await h.type(m.querySelector(".qx-add-title-inp") as HTMLInputElement, title);
  await h.click(h.button("Create task", m));
}

/** A minimal DataTransfer, for drags that start and end on different boards */
function dragData() {
  const data = new Map<string, string>();
  return {
    get types() {
      return [...data.keys()];
    },
    setData: (type: string, value: string) => void data.set(type, value),
    getData: (type: string) => data.get(type) ?? "",
    effectAllowed: "all",
    dropEffect: "none",
    setDragImage() {},
  };
}

function fire(el: Element, type: string, dataTransfer: ReturnType<typeof dragData>) {
  const ev = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(ev, "dataTransfer", { value: dataTransfer });
  el.dispatchEvent(ev);
}

describe("task operations", () => {
  describe("adding a task", () => {
    // @tg: verifies:: [[openspec:task-operations#Adding a task#Parsed values win]]
    it("prefers the date parsed from the text over the dialog's date", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "all" } });
      await addViaDialog(h, "Call Anna tomorrow", { due: "2026-12-10" });
      expect(h.lines("Home")).toEqual(["- [ ] Call Anna 📅 2026-12-06"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Adding a task#Start after date]]
    it("swaps a start date that is later than the date", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "all" } });
      await addViaDialog(h, "Trip", { start: "2026-12-10", due: "2026-12-08" });
      expect(h.lines("Home")).toEqual(["- [ ] Trip 🛫 2026-12-08 📅 2026-12-10"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Adding a task]]
    it("appends the task to the end of the chosen list or the parent's subtasks, combining tags", async () => {
      const h = await setup({ files: { Home: "- [ ] first #a", Work: "" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-header-add")!);
      const m = h.modal.contentEl;
      await h.change(m.querySelector(".qx-field-list") as HTMLInputElement, "Home");
      await h.change(m.querySelector(".qx-add-tag-inp") as HTMLInputElement, "#dialog");
      await h.type(m.querySelector(".qx-add-title-inp") as HTMLInputElement, "second #parsed");
      await h.click(h.button("Create task", m));
      expect(h.lines("Home")).toEqual(["- [ ] first #a", "- [ ] second #dialog #parsed"]);

      const drawer = await openDrawer(h, "first");
      // "first" has no subtasks, so the section starts collapsed
      await h.click(drawer.querySelector(".qx-collapse-toggle")!);
      const sub = drawer.querySelector(".qx-sub-add") as HTMLInputElement;
      sub.value = "child !!";
      await h.press("Enter", {}, sub);
      expect(h.lines("Home")).toEqual(["- [ ] first #a", "  - [ ] child [important::yes] [urgent::yes]", "- [ ] second #dialog #parsed"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Adding a task#Appended to the end of the list]]
    it("appends a new open task after the list's last task", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "" }, settings: { defaultSection: "all" } });
      await addViaDialog(h, "c", { list: "Home" });
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Adding a task#Added as a subtask]]
    it("writes a new subtask after the parent's last subtask", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] x\n- [ ] q" }, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "p");
      const sub = drawer.querySelector(".qx-sub-add") as HTMLInputElement;
      sub.value = "y";
      await h.press("Enter", {}, sub);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] x", "  - [ ] y", "- [ ] q"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Adding a task#Tags combined]]
    it("combines the tags of the dialog's tags input with the tags parsed from the text", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-header-add")!);
      const m = h.modal.contentEl;
      await h.change(m.querySelector(".qx-add-tag-inp") as HTMLInputElement, "#family");
      await h.type(m.querySelector(".qx-add-title-inp") as HTMLInputElement, "Plan trip #travel");
      await h.click(h.button("Create task", m));
      expect(h.lines("Home")).toEqual(["- [ ] Plan trip #family #travel"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Adding a task#Context values without parsed values]]
    it("saves the dialog's date and priority when the text contains none", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-header-add")!);
      const m = h.modal.contentEl;
      await h.change(m.querySelectorAll<HTMLInputElement>("input[type=date]")[1], "2026-12-10");
      await h.click(h.byText(".qx-pri-pill", "Important", m));
      await h.type(m.querySelector(".qx-add-title-inp") as HTMLInputElement, "Call Anna");
      await h.click(h.button("Create task", m));
      expect(h.lines("Home")).toEqual(["- [ ] Call Anna 📅 2026-12-10 [important::yes]"]);
    });
  });

  describe("editing a task", () => {
    // @tg: verifies:: [[openspec:task-operations#Editing a task#Empty title]]
    it("keeps the previous title when the title is cleared", async () => {
      const h = await setup({ files: { Home: "- [ ] keep me" }, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "keep me");
      const title = drawer.querySelector(".qx-detail-title") as HTMLTextAreaElement;
      title.focus();
      await h.change(title, "");
      await h.blur(title);
      expect(h.lines("Home")).toEqual(["- [ ] keep me"]);
      expect((h.$(".qx-detail-title") as HTMLTextAreaElement).value).toBe("keep me");
    });

    // @tg: verifies:: [[openspec:task-operations#Editing a task]]
    it("saves title, note, dates, time, repeat, priority and tags to the list file", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await openDrawer(h, "a");
      const d = () => h.detail!;
      await h.change(d().querySelector(".qx-detail-title") as HTMLTextAreaElement, "renamed");
      await h.change(d().querySelector("input[data-focus-key=due]") as HTMLInputElement, "2026-12-09");
      await h.change(d().querySelector("input[data-focus-key=time]") as HTMLInputElement, "08:15");
      await h.change(d().querySelector(".qx-field-repeat") as HTMLSelectElement, "every month");
      await h.click(h.byText(".qx-pri-pill", "Urgent", d()));
      const tag = d().querySelector(".qx-tag-input") as HTMLInputElement;
      tag.value = "#home";
      await h.press("Enter", {}, tag);
      const note = d().querySelector(".qx-detail-note") as HTMLTextAreaElement;
      note.focus();
      await h.type(note, "details");
      await h.blur(note);
      expect(h.lines("Home")).toEqual(["- [ ] renamed #home 📅 2026-12-09 ⏰ 08:15 🔁 every month [urgent::yes]", "  > details"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Editing a task#Edits are saved to the file]]
    it("writes a time and a tag set in the drawer to the task's line", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-06" }, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=time]") as HTMLInputElement, "14:00");
      const tag = h.detail!.querySelector(".qx-tag-input") as HTMLInputElement;
      tag.value = "#call";
      await h.press("Enter", {}, tag);
      const saved = h.lines("Home")[0];
      expect(saved).toContain("#call");
      expect(saved).toContain("⏰ 14:00");
    });

    // @tg: verifies:: [[openspec:task-operations#Editing a task#Note saved to the file]]
    it("writes the note as a quoted line below the task", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "a");
      const note = drawer.querySelector(".qx-detail-note") as HTMLTextAreaElement;
      note.focus();
      await h.type(note, "bring receipt");
      await h.blur(note);
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > bring receipt", "- [ ] b"]);
    });
  });

  describe("completing, failing and reopening", () => {
    // @tg: verifies:: [[openspec:task-operations#Completing, failing and reopening#Complete a task]]
    it("marks the task done with today's completion date", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Completing, failing and reopening#Reopen a failed task]]
    it("reopens a failed task and removes its date", async () => {
      const h = await setup({ files: { Home: "- [-] a ❌ 2026-12-05" }, settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".qx-done-head")!);
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Reopen");
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Completing, failing and reopening]]
    it("marks an open task as failed with today's date", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Mark failed");
      expect(h.lines("Home")).toEqual(["- [-] a ❌ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Completing, failing and reopening#Mark as failed]]
    it("marks a task as failed with today's date from the task menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Mark failed");
      expect(h.lines("Home")).toEqual(["- [-] a ❌ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Completing, failing and reopening#Reopen a completed task]]
    it("reopens a completed task and removes its completion date when its circle is clicked", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-05" }, settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".qx-done-head")!);
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });
  });

  describe("completing with a note", () => {
    const start = async (Home: string) => {
      const h = await setup({ files: { Home }, settings: { defaultSection: "all" } });
      return { h, store: h.ctx.store, id: h.ctx.store.lists[0].tasks[0].id };
    };

    // @tg: verifies:: [[openspec:task-operations#Completing with a note#One line goes to the title]]
    it("appends a single line to the title, ignoring empty lines around it", async () => {
      const { h, store, id } = await start("- [ ] Call Anna #work");
      await store.completeWithNote(id, "\n  no answer \n\n");
      await settle();
      expect(h.lines("Home")).toEqual(["- [x] Call Anna -> no answer #work ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Completing with a note#Several lines go to the note]]
    it("adds several lines to the end of the note as a paragraph of their own", async () => {
      const { h, store, id } = await start("- [ ] Call Anna\n  > agenda");
      await store.completeWithNote(id, "no answer\ntry again on Monday");
      await settle();
      expect(h.lines("Home")).toEqual(["- [x] Call Anna ✅ 2026-12-05", "  > agenda", "  > ✅ no answer", "  > try again on Monday"]);
      await store.load(); // `lines` leaves out the empty line between them
      expect(store.lists[0].tasks[0]).toMatchObject({ title: "Call Anna", note: ["agenda", "", "✅ no answer", "try again on Monday"] });
    });

    // @tg: verifies:: [[openspec:task-operations#Completing with a note#Several lines on a failed task]]
    it("marks the paragraph of a failed task with a cross", async () => {
      const { h, store, id } = await start("- [ ] Call Anna");
      await store.completeWithNote(id, "no answer\nnumber is wrong", undefined, true);
      await settle();
      expect(h.lines("Home")).toEqual(["- [-] Call Anna ❌ 2026-12-05", "  > ❌ no answer", "  > number is wrong"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Completing with a note]]
    it("just completes the task without a note, and leaves a closed task alone", async () => {
      const { h, store, id } = await start("- [ ] a");
      await store.completeWithNote(id, " \n ", "2026-12-04");
      await store.completeWithNote(id, "late");
      await settle();
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-04"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Completing with a note#Next occurrence without the note]]
    it("keeps the note out of the next occurrence, also after reopening", async () => {
      const { h, store, id } = await start("- [ ] Review 📅 2026-12-05 🔁 every week");
      await store.completeWithNote(id, "all fine");
      const lines = ["- [x] Review -> all fine 📅 2026-12-05 🔁 every week ✅ 2026-12-05", "- [ ] Review 📅 2026-12-12 🔁 every week"];
      await settle();
      expect(h.lines("Home")).toEqual(lines);
      await store.toggle(id);
      await store.toggle(id);
      await settle();
      expect(h.lines("Home")).toEqual(lines);
    });

    // @tg: verifies:: [[openspec:task-operations#Completing with a note#Next occurrence without the note]]
    it("keeps a note of several lines out of the next occurrence", async () => {
      const { store, id } = await start("- [ ] Review 📅 2026-12-05 🔁 every week\n  > agenda");
      await store.completeWithNote(id, "one\ntwo");
      expect(store.lists[0].tasks.map((t) => t.note)).toEqual([["agenda", "", "✅ one", "two"], ["agenda"]]);
    });

    // @tg: verifies:: [[openspec:task-operations#Completing with a note#One undo step]]
    it("is undone in one step", async () => {
      const { h, store, id } = await start("- [ ] a");
      await store.completeWithNote(id, "done");
      await store.undo();
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });
  });

  describe("next occurrence of repeating tasks", () => {
    // @tg: verifies:: [[openspec:task-operations#Next occurrence of repeating tasks#Complete a weekly task]]
    it("inserts the next open occurrence right after the completed task", async () => {
      const h = await setup({ files: { Home: "- [ ] Review 📅 2026-12-05 🔁 every week\n- [ ] other" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-circle", h.row("Review"))!);
      expect(h.lines("Home")).toEqual([
        "- [x] Review 📅 2026-12-05 🔁 every week ✅ 2026-12-05",
        "- [ ] Review 📅 2026-12-12 🔁 every week",
        "- [ ] other",
      ]);
    });

    // @tg: verifies:: [[openspec:task-operations#Next occurrence of repeating tasks#No duplicate on repeated completion]]
    it("does not create a second copy when the task is reopened and completed again", async () => {
      const h = await setup({
        files: { Home: "- [ ] Review 📅 2026-12-05 🔁 every week" },
        settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.$(".qx-circle", h.row("Review"))!);
      await h.click(h.$(".qx-done-head")!);
      const doneRow = h.$$(".qx-done-group .qx-task")[0];
      await h.click(h.$(".qx-circle", doneRow)!); // reopen
      expect(h.lines("Home")).toEqual(["- [ ] Review 📅 2026-12-05 🔁 every week", "- [ ] Review 📅 2026-12-12 🔁 every week"]);
      const first = h.$$(".qx-task").find((r) => text(r.querySelector(".qx-task-meta")).includes("Today"))!;
      await h.click(h.$(".qx-circle", first)!); // complete again
      expect(h.lines("Home").filter((l) => l.startsWith("- [ ] Review 📅 2026-12-12"))).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:task-operations#Next occurrence of repeating tasks]]
    it("keeps time, priority, order, tags, note and reset subtasks in the copy, and computes undated tasks from today", async () => {
      const h = await setup({
        files: {
          Home: [
            "- [ ] Standup #team 📅 2026-12-05 ⏰ 09:00 🔁 every day [important::yes] [order::2]",
            "  > agenda",
            "  - [x] notes 📅 2026-12-05 ✅ 2026-12-05",
            "- [ ] Water plants 🔁 every week",
            "- [ ] Fail me 📅 2026-12-05 🔁 every day",
          ].join("\n"),
        },
        settings: { defaultSection: "all", sortMode: "manual" },
      });
      await h.click(h.$(".qx-circle", h.row("Standup"))!);
      await h.click(h.$(".qx-circle", h.row("Water plants"))!);
      await h.contextmenu(line(h.row("Fail me")));
      await h.chooseMenu("Mark failed");
      expect(h.lines("Home")).toEqual([
        "- [x] Standup #team 📅 2026-12-05 ⏰ 09:00 🔁 every day [important::yes] [order::2] ✅ 2026-12-05",
        "  > agenda",
        "  - [x] notes 📅 2026-12-05 ✅ 2026-12-05",
        "- [ ] Standup #team 📅 2026-12-06 ⏰ 09:00 🔁 every day [important::yes] [order::2]",
        "  > agenda",
        "  - [ ] notes",
        "- [x] Water plants 🔁 every week ✅ 2026-12-05",
        "- [ ] Water plants 📅 2026-12-12 🔁 every week",
        "- [-] Fail me 📅 2026-12-05 🔁 every day ❌ 2026-12-05",
      ]);
    });

    // @tg: verifies:: [[openspec:task-operations#Next occurrence of repeating tasks#Copy keeps the attributes]]
    it("copies tags, time, rule, priority, order and note, and reopens the subtasks in the copy", async () => {
      const h = await setup({
        files: { Home: "- [ ] Review #work 📅 2026-12-05 ⏰ 09:00 🔁 every week [important::yes] [order::2]\n  > agenda\n  - [x] Notes ✅ 2026-12-05" },
        settings: { defaultSection: "all" },
      });
      await h.click(h.$(".qx-circle", h.row("Review"))!);
      expect(h.lines("Home")).toEqual([
        "- [x] Review #work 📅 2026-12-05 ⏰ 09:00 🔁 every week [important::yes] [order::2] ✅ 2026-12-05",
        "  > agenda",
        "  - [x] Notes ✅ 2026-12-05",
        "- [ ] Review #work 📅 2026-12-12 ⏰ 09:00 🔁 every week [important::yes] [order::2]",
        "  > agenda",
        "  - [ ] Notes",
      ]);
    });

    // @tg: verifies:: [[openspec:task-operations#Next occurrence of repeating tasks#Multi-day task keeps its length]]
    it("moves the start date of a multi-day task along", async () => {
      const h = await setup({ files: { Home: "- [ ] Trip 🛫 2026-12-08 📅 2026-12-10 🔁 every week" }, settings: { defaultSection: "all" }, now: "2026-12-10T10:00" });
      await h.click(h.$(".qx-circle", h.row("Trip"))!);
      expect(h.lines("Home")[1]).toBe("- [ ] Trip 🛫 2026-12-15 📅 2026-12-17 🔁 every week");
    });

    // @tg: verifies:: [[openspec:task-operations#Next occurrence of repeating tasks#Subtasks keep their priority]]
    it("keeps the priority of the subtasks, without their dates", async () => {
      const h = await setup({
        files: { Home: "- [ ] Review 📅 2026-12-05 🔁 every week\n  - [x] Numbers 📅 2026-12-05 [important::yes] [urgent::yes] ✅ 2026-12-05" },
        settings: { defaultSection: "all" },
      });
      await h.click(h.$(".qx-circle", h.row("Review"))!);
      expect(h.lines("Home").at(-1)).toBe("  - [ ] Numbers [important::yes] [urgent::yes]");
    });

    // @tg: verifies:: [[openspec:task-operations#Next occurrence of repeating tasks#Undated repeating task]]
    it("dates the next occurrence of an undated daily task from today", async () => {
      const h = await setup({ files: { Home: "- [ ] Water plants 🔁 every day" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-circle", h.row("Water plants"))!);
      expect(h.lines("Home")).toEqual(["- [x] Water plants 🔁 every day ✅ 2026-12-05", "- [ ] Water plants 📅 2026-12-06 🔁 every day"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Next occurrence of repeating tasks#Failing does not repeat]]
    it("creates no copy when a repeating task is marked as failed", async () => {
      const h = await setup({ files: { Home: "- [ ] Review 📅 2026-12-05 🔁 every week" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("Review")));
      await h.chooseMenu("Mark failed");
      expect(h.lines("Home")).toEqual(["- [-] Review 📅 2026-12-05 🔁 every week ❌ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Next occurrence of repeating tasks#Postponed count not copied]]
    it("writes the copy without the postponed field", async () => {
      const h = await setup({ files: { Home: "- [ ] Review 📅 2026-12-05 🔁 every week [postponed::2]" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-circle", h.row("Review"))!);
      expect(h.lines("Home")).toEqual(["- [x] Review 📅 2026-12-05 🔁 every week [postponed::2] ✅ 2026-12-05", "- [ ] Review 📅 2026-12-12 🔁 every week"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Next occurrence of repeating tasks#Proposed time not copied]]
    it("writes the copy without a proposed time", async () => {
      const h = await setup({ files: { Home: "- [ ] Review 📅 2026-12-21 ⏰ 10:10 🔁 every week [proposed::yes]" }, now: "2026-12-21T10:00", settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-circle", h.row("Review"))!);
      expect(h.lines("Home")).toEqual([
        "- [x] Review 📅 2026-12-21 ⏰ 10:10 🔁 every week [proposed::yes] ✅ 2026-12-21",
        "- [ ] Review 📅 2026-12-28 🔁 every week",
      ]);
    });
  });

  describe("postponed counter", () => {
    // @tg: verifies:: [[openspec:task-operations#Postponed counter#Move to a later date]]
    it("adds the days between the old and the new date", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [postponed::1]" }, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "2026-12-08");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-08 [postponed::4]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter#Move back to today]]
    it("removes the postponed field when the task moves back to today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-08 [postponed::4]" }, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "2026-12-05");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter]]
    it("resets the count when the date is removed, but keeps it for an earlier date after today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-10 [postponed::4]\n- [ ] b 📅 2026-12-10 [postponed::4]" }, settings: { defaultSection: "all" } });
      let drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "");
      drawer = await openDrawer(h, "b");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "2026-12-08");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b 📅 2026-12-08 [postponed::4]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter#Remove the date]]
    it("removes the postponed field when the date is cleared", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [postponed::4]" }, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "");
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter#Earlier future date keeps the count]]
    it("keeps the count when the date moves earlier but stays after today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-10 [postponed::3]" }, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "2026-12-08");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-08 [postponed::3]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter#Later date in the past]]
    it("adds the days to the count when an overdue task moves to a later date that is still past", async () => {
      // Auto-postpone is off, so the overdue date is kept when the view opens
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-01 [postponed::1]" }, settings: { defaultSection: "all", autoPostpone: false } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "2026-12-03");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-03 [postponed::3]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter#First date is not a postponement]]
    it("adds no postponed field when an undated task gets its first date", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "2026-12-08");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-08"]);
    });
  });

  describe("postponed counter on rescheduling", () => {
    // @tg: verifies:: [[openspec:task-operations#Postponed counter on rescheduling#Reschedule earlier]]
    it("removes the count when a task is dropped on an earlier day", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-10 [postponed::3]" }, settings: { daySpan: 7 } });
      const card = h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes("Dec 8"))!;
      const source = h.row("a");
      await h.drag(source, card);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-08"]);
      expect(h.notices.at(-1)).toBe("Rescheduled to Tue");
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter on rescheduling]]
    it("resets the count of undated tasks in batch reschedules and quick-date buttons", async () => {
      const h = await setup({ files: { Home: "- [ ] a [postponed::2]\n- [ ] b 📅 2026-12-07 [postponed::2]" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(h.button("Tomorrow", h.$(".qx-batchbar")!));
      await h.click(h.button("Exit batch"));
      const drawer = await openDrawer(h, "b");
      await h.click(h.button("Tomorrow", drawer));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06", "- [ ] b 📅 2026-12-06"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter on rescheduling#Reschedule later]]
    it("adds the days to the count when the task menu moves the task to tomorrow", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [postponed::1]" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Move to tomorrow");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06 [postponed::2]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter on rescheduling#Reschedule an undated task]]
    it("removes the count of an undated task dropped on a day card", async () => {
      const h = await setup({ files: { Home: "- [ ] a [postponed::2]" }, settings: { defaultSection: "unscheduled", daySpan: 7 } });
      // No board shows undated tasks next to day cards: start the drag in Undated, then drop it in My day
      const dt = dragData();
      fire(h.row("a"), "dragstart", dt);
      await h.click(h.railItem("My day"));
      const card = h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes("Dec 8"))!;
      fire(card, "dragover", dt);
      fire(card, "drop", dt);
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-08"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter on rescheduling#Batch reschedule earlier]]
    it("removes the count when a batch action moves a later task to today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-10 [postponed::3]" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(h.button("Today", h.$(".qx-batchbar")!));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
    });
  });

  describe("automatic postponing", () => {
    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Overdue task on opening]]
    it("moves overdue open tasks to today when the view opens", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-03\n  - [ ] sub 📅 2026-12-04\n- [x] done 📅 2026-12-01 ✅ 2026-12-01" } });
      expect(h.lines("Home")).toEqual([
        "- [ ] a 📅 2026-12-05 [postponed::2]",
        "  - [ ] sub 📅 2026-12-05 [postponed::1]",
        "- [x] done 📅 2026-12-01 ✅ 2026-12-01",
      ]);
      // not part of the undo history
      expect(h.$(".qx-undo-btn")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Setting off]]
    it("keeps overdue dates and shows them as overdue when the setting is off", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-03" }, settings: { autoPostpone: false } });
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-03"]);
      expect(h.$(".qx-meta-due", h.row("a"))!.classList).toContain("is-overdue");
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Shelved task keeps its date]]
    it("leaves an overdue shelved task unchanged", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-03 [shelved::yes]" } });
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-03 [shelved::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Proposed time is dropped]]
    it("removes a proposed time when it moves the task to today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]" }, now: "2026-12-22T08:00" });
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-22 [postponed::1]"]);
      expect(h.$(".qx-undo-btn")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Chosen time is kept]]
    it("keeps a chosen time when it moves the task to today", async () => {
      const h = await setup({ files: { Home: "- [ ] b 📅 2026-12-21 ⏰ 15:00" }, now: "2026-12-22T08:00" });
      expect(h.lines("Home")).toEqual(["- [ ] b 📅 2026-12-22 ⏰ 15:00 [postponed::1]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Overdue subtask]]
    it("moves an overdue open subtask to today when the view opens", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n  - [ ] b 📅 2026-12-04" } });
      expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] b 📅 2026-12-05 [postponed::1]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Completed tasks are not postponed]]
    it("leaves a completed task with a past date unchanged", async () => {
      const h = await setup({ files: { Home: "- [x] a 📅 2026-12-03 ✅ 2026-12-03" } });
      expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-03 ✅ 2026-12-03"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Date change while open]]
    it("moves today's open task to the new day when the date changes while the view is open", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, now: "2026-12-05T23:59" });
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
      await h.advance(60_000);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06 [postponed::1]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Without the view]]
    it("moves overdue open tasks to today on startup without opening the view", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-03" }, open: false });
      await settle();
      expect(h.leaf).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [postponed::2]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Date change without the view]]
    it("moves today's open task to the new day at midnight without the view", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, now: "2026-12-05T23:59", open: false });
      await h.advance(60_000);
      expect(h.leaf).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06 [postponed::1]"]);
      expect(h.notices).toEqual(["Moved 1 overdue task to today"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Notice]]
    it("says how many tasks were postponed in a notice", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-03\n- [ ] b 📅 2026-12-04\n- [ ] c 📅 2026-12-05" } });
      expect(h.notices).toEqual(["Moved 2 overdue tasks to today"]);
      // opening the view again postpones nothing more
      await h.closeView();
      await h.openView();
      expect(h.notices).toEqual(["Moved 2 overdue tasks to today"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#No notice without overdue tasks]]
    it("shows no notice when nothing was postponed, on startup or at midnight", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-07\n- [ ] b\n- [x] c 📅 2026-12-01 ✅ 2026-12-01" }, now: "2026-12-05T23:59" });
      expect(h.notices).toEqual([]);
      await h.advance(60_000);
      expect(text(h.$(".qx-day-card-title"))).toBe("Today · Dec 6 Sun");
      expect(h.notices).toEqual([]);
      const off = await setup({ files: { Home: "- [ ] a 📅 2026-12-03" }, settings: { autoPostpone: false } });
      expect(off.notices).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Not undoable]]
    it("shows no Undo button after postponing on opening, and Ctrl+Z changes nothing", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-03" } });
      const postponed = h.file("Home");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [postponed::2]"]);
      expect(h.$(".qx-undo-btn")).toBeNull();
      h.root.focus();
      await h.press("z", { ctrl: true }, h.root);
      expect(h.file("Home")).toBe(postponed);
    });
  });

  describe("automatic postponing with days off", () => {
    const OFF = { dayOffTag: "off" };

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Day-off task keeps its date]]
    it("leaves an open day-off task in the past unchanged", async () => {
      const h = await setup({ files: { Home: "- [ ] Vacation #off 🛫 2026-12-15 📅 2026-12-16" }, now: "2026-12-21T10:00", open: false, settings: OFF });
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] Vacation #off 🛫 2026-12-15 📅 2026-12-16"]);
      expect(h.notices).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Days off are not counted]]
    it("does not count days off as postponed days", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-18\n- [ ] Vacation #off 🛫 2026-12-19 📅 2026-12-27" },
        now: "2026-12-28T10:00",
        open: false,
        settings: OFF,
      });
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-28 [postponed::1]", "- [ ] Vacation #off 🛫 2026-12-19 📅 2026-12-27"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Date change during days off]]
    it("adds nothing when the date changes during days off", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-19 [postponed::1]\n- [ ] Vacation #off 🛫 2026-12-19 📅 2026-12-27" },
        now: "2026-12-19T23:59",
        open: false,
        settings: OFF,
      });
      await h.advance(61_000);
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-20 [postponed::1]");
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Rest weekdays are counted]]
    it("counts rest weekdays", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-18" }, now: "2026-12-21T10:00", open: false, settings: { restDays: [6, 0] } });
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-21 [postponed::3]"]);
    });

    it("keeps a day-off task's date when all overdue tasks are postponed by hand", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-18\n- [ ] Vacation #off 🛫 2026-12-19 📅 2026-12-20" },
        now: "2026-12-21T10:00",
        settings: { ...OFF, autoPostpone: false },
      });
      expect(await h.store.postponeAllOverdue()).toBe(1);
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-21 [postponed::3]", "- [ ] Vacation #off 🛫 2026-12-19 📅 2026-12-20"]);
    });
  });

  describe("moving tasks between lists", () => {
    // @tg: verifies:: [[openspec:task-operations#Moving tasks between lists#Drop on a sidebar list]]
    it("moves a task dropped on a sidebar list to the end of that list's file", async () => {
      const h = await setup({ files: { Work: "- [ ] report\n  > note\n  - [ ] draft\n- [ ] other", Home: "- [ ] dishes" }, settings: { defaultSection: "all" } });
      await h.drag(h.row("report"), h.railItem("Home"));
      expect(h.lines("Work")).toEqual(["- [ ] other"]);
      expect(h.lines("Home")).toEqual(["- [ ] dishes", "- [ ] report", "  > note", "  - [ ] draft"]);
      expect(h.notices.at(-1)).toBe('Moved to "Home"');
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks between lists]]
    it("moves tasks from the task menu, the drawer's list selector, list sections and kanban columns", async () => {
      const h = await setup({ files: { A: "- [ ] t1\n- [ ] t2\n- [ ] t3\n- [ ] t4", B: "- [ ] b" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("t1")));
      await h.chooseMoveToList("B");
      const drawer = await openDrawer(h, "t2");
      await h.change(drawer.querySelector(".qx-detail-list-input") as HTMLInputElement, "B");
      await h.drag(h.row("t3"), h.$(".qx-list-section[data-list='B']")!);
      await h.click(h.button("List", h.header));
      await h.drag(h.row("t4", h.$(".qx-col[data-list='A']")!), h.$(".qx-col[data-list='B']")!);
      expect(h.lines("A")).toEqual([]);
      expect(h.lines("B")).toEqual(["- [ ] b", "- [ ] t1", "- [ ] t2", "- [ ] t3", "- [ ] t4"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks between lists#Move with the task menu]]
    it("moves a task with its note and subtasks to the end of the list chosen in the task menu", async () => {
      const h = await setup({ files: { Work: "- [ ] report\n  > note\n  - [ ] draft\n- [ ] other", Home: "- [ ] dishes\n  - [ ] rinse" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("report")));
      await h.chooseMoveToList("Home");
      expect(h.lines("Work")).toEqual(["- [ ] other"]);
      expect(h.lines("Home")).toEqual(["- [ ] dishes", "  - [ ] rinse", "- [ ] report", "  > note", "  - [ ] draft"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks between lists#Move with the drawer's list selector]]
    it("moves a task to the end of the list picked in the drawer's list pill", async () => {
      const h = await setup({ files: { Work: "- [ ] report", Home: "- [ ] dishes" }, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "report");
      await h.change(drawer.querySelector(".qx-detail-list-input") as HTMLInputElement, "Home");
      expect(h.lines("Work")).toEqual([]);
      expect(h.lines("Home")).toEqual(["- [ ] dishes", "- [ ] report"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks between lists#Drop on a list section or column]]
    it("moves a task dropped on a list's section in All or its column in the kanban board", async () => {
      const h = await setup({ files: { Work: "- [ ] w1\n- [ ] w2", Home: "- [ ] h" }, settings: { defaultSection: "all" } });
      await h.drag(h.row("w1"), h.$(".qx-list-section[data-list='Home']")!);
      expect(h.lines("Home")).toEqual(["- [ ] h", "- [ ] w1"]);
      await h.click(h.button("List", h.header));
      await h.drag(h.row("w2", h.$(".qx-col[data-list='Work']")!), h.$(".qx-col[data-list='Home']")!);
      expect(h.lines("Home")).toEqual(["- [ ] h", "- [ ] w1", "- [ ] w2"]);
      expect(h.lines("Work")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks between lists#Drop on a task row of another list]]
    it("places a task dropped on a row of another list before that row", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
      await h.drag(h.row("w"), h.row("b"));
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] w", "- [ ] b"]);
      expect(h.lines("Work")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks between lists#Batch move]]
    it("appends two tasks picked in the batch bar's Move to selector", async () => {
      const h = await setup({ files: { Work: "- [ ] w1\n- [ ] w2\n- [ ] w3", Home: "- [ ] h" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      for (const t of ["w1", "w3"]) await h.click(line(h.row(t)));
      await h.change(h.$(".qx-batchbar select") as HTMLSelectElement, "Home");
      expect(h.lines("Home")).toEqual(["- [ ] h", "- [ ] w1", "- [ ] w3"]);
      expect(h.lines("Work")).toEqual(["- [ ] w2"]);
    });
  });

  describe("manual order within lists", () => {
    // @tg: verifies:: [[openspec:task-operations#Manual order within lists#Reorder within a list]]
    it("places the dropped task before the target row and switches to Manual", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "all", sortMode: "smart" } });
      await h.drag(h.row("c"), h.row("a"));
      expect(h.lines("Home")).toEqual(["- [ ] c", "- [ ] a", "- [ ] b"]);
      expect(h.saved.sortMode).toBe("manual");
      expect(text(h.$(".qx-sort"))).toBe("Manual");
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order within lists]]
    it("moves a task to the end zone, onto rows of other lists, and never onto itself or its subtasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n  - [ ] a1\n- [ ] b", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
      await h.drag(h.row("a"), h.$(".qx-list-section[data-list='Home'] .qx-task-drop-end")!);
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] a", "  - [ ] a1"]);
      await h.drag(h.row("w"), h.row("b"));
      expect(h.lines("Home")).toEqual(["- [ ] w", "- [ ] b", "- [ ] a", "  - [ ] a1"]);
      expect(h.lines("Work")).toEqual([]);
      await h.drag(h.row("a"), h.row("a"));
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      await h.drag(h.row("a"), h.row("a1"));
      expect(h.lines("Home")).toEqual(["- [ ] w", "- [ ] b", "- [ ] a", "  - [ ] a1"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order within lists#Move to the end]]
    it("moves a task dropped on the end zone to the end of the list and switches to Manual", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "all", sortMode: "smart" } });
      await h.drag(h.row("a"), h.$(".qx-list-section[data-list='Home'] .qx-task-drop-end")!);
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] c", "- [ ] a"]);
      expect(h.saved.sortMode).toBe("manual");
      expect(text(h.$(".qx-sort"))).toBe("Manual");
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order within lists#Drop onto itself]]
    it("changes nothing when a task is dropped onto its own row", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      const before = h.file("Home");
      const writes = h.vault.writes.length;
      await h.drag(h.row("a"), h.row("a"));
      expect(h.file("Home")).toBe(before);
      expect(h.vault.writes.length).toBe(writes);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order within lists#Drop onto own subtask]]
    it("changes nothing when a task is dropped onto the row of its own subtask", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] c\n- [ ] q" }, settings: { defaultSection: "all" } });
      const before = h.file("Home");
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await h.drag(h.row("p"), h.row("c"));
      expect(h.file("Home")).toBe(before);
    });
  });

  describe("manual order within a day", () => {
    // @tg: verifies:: [[openspec:task-operations#Manual order within a day#Reorder a day]]
    it("numbers the day's open tasks in the new order and shows them so", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-05" } });
      const today = () => h.$(".qx-day-card.is-today .qx-day-card-body")!;
      expect(h.titles(today())).toEqual(["a", "b", "c"]);
      await h.drag(h.row("c"), h.row("a"));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [order::2]", "- [ ] b 📅 2026-12-05 [order::3]", "- [ ] c 📅 2026-12-05 [order::1]"]);
      expect(h.titles(today())).toEqual(["c", "a", "b"]);
      expect(h.saved.sortMode).toBe("manual");
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order within a day]]
    it("moves a task dropped on its day card to the end and rewrites only changed tasks", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-05 [order::1]\n- [ ] b 📅 2026-12-05 [order::2]", Work: "- [ ] c 📅 2026-12-05 [order::3]" },
        settings: { sortMode: "manual" },
      });
      const writes = h.vault.writes.length;
      await h.drag(h.row("a"), h.$(".qx-day-card.is-today")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [order::3]", "- [ ] b 📅 2026-12-05 [order::1]"]);
      expect(h.lines("Work")).toEqual(["- [ ] c 📅 2026-12-05 [order::2]"]);
      expect(h.titles(h.$(".qx-day-card.is-today .qx-day-card-body")!)).toEqual(["b", "c", "a"]);
      expect(h.vault.writes.length - writes).toBe(2);

      // In My week, too
      await h.click(h.railItem("My week"));
      const card = h.$(".qx-day-card.is-today")!;
      await h.drag(h.row("a", card), h.row("b", card));
      expect(h.titles(h.$(".qx-day-card.is-today .qx-day-card-body")!)).toEqual(["a", "b", "c"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order within a day#Drop on the day card]]
    it("numbers the day's tasks with the dropped task last when it is dropped on its own day card", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-05" } });
      const today = () => h.$(".qx-day-card.is-today")!;
      expect(h.titles(h.$(".qx-day-card-body", today())!)).toEqual(["a", "b", "c"]);
      await h.drag(h.row("a"), today());
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [order::3]", "- [ ] b 📅 2026-12-05 [order::1]", "- [ ] c 📅 2026-12-05 [order::2]"]);
      expect(h.titles(h.$(".qx-day-card-body", today())!)).toEqual(["b", "c", "a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order within a day#Only changed numbers rewritten]]
    it("rewrites only the tasks whose number changes", async () => {
      const h = await setup({
        files: { Work: "- [ ] a 📅 2026-12-05 [order::1]", Home: "- [ ] b 📅 2026-12-05 [order::2]\n- [ ] c 📅 2026-12-05 [order::3]" },
        settings: { sortMode: "manual" },
      });
      const work = h.file("Work");
      const writes = h.vault.writes.length;
      await h.drag(h.row("c"), h.row("b"));
      expect(h.lines("Home")).toEqual(["- [ ] b 📅 2026-12-05 [order::3]", "- [ ] c 📅 2026-12-05 [order::2]"]);
      expect(h.file("Work")).toBe(work);
      expect(h.vault.writes.slice(writes)).not.toContain(`${TASKS}/Work.md`);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order within a day#In My week]]
    it("numbers a day's tasks when they are reordered in My week and switches to Manual", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09\n- [ ] b 📅 2026-12-09" }, settings: { defaultSection: "week", sortMode: "smart" }, now: "2026-12-07T10:00" });
      const wed = () => h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes("Wed · Dec 9"))!;
      expect(h.titles(wed())).toEqual(["a", "b"]);
      await h.drag(h.row("b", wed()), h.row("a", wed()));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-09 [order::2]", "- [ ] b 📅 2026-12-09 [order::1]"]);
      expect(h.titles(wed())).toEqual(["b", "a"]);
      expect(h.saved.sortMode).toBe("manual");
    });
  });

  describe("dropping a task onto a task of another day", () => {
    const card = (h: Harness, label: string) =>
      h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes(label))!;
    const FILES = { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05", Work: "- [ ] c 📅 2026-12-06" };

    // @tg: verifies:: [[openspec:task-operations#Manual order within a day#Drop on a task of another day]]
    it("reschedules the task to that day and places it before the task it was dropped on", async () => {
      const h = await setup({ files: FILES, settings: { daySpan: 3, sortMode: "smart" } });
      const finish = await h.dragOver(h.row("c", card(h, "Tomorrow")), h.row("b", card(h, "Today")));
      expect(h.row("b", card(h, "Today")).classList).toContain("is-drop-before");
      await finish();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [order::1]", "- [ ] b 📅 2026-12-05 [order::3]"]);
      expect(h.lines("Work")).toEqual(["- [ ] c 📅 2026-12-05 [order::2]"]);
      expect(h.titles(h.$(".qx-day-card-body", card(h, "Today"))!)).toEqual(["a", "c", "b"]);
      expect(h.titles(h.$(".qx-day-card-body", card(h, "Tomorrow"))!)).toEqual([]);
      expect(h.notices.at(-1)).toBe("Rescheduled to Today");
      expect(h.saved.sortMode).toBe("manual");
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order within a day#Undo a drop on a task of another day]]
    it("undoes the reschedule and the new order in one step", async () => {
      const h = await setup({ files: FILES, settings: { daySpan: 3 } });
      await h.drag(h.row("c", card(h, "Tomorrow")), h.row("b", card(h, "Today")));
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-05"]);
      expect(h.lines("Work")).toEqual(["- [ ] c 📅 2026-12-06"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order within a day]]
    it("works from a later day upwards, in My week and for a shelved task", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-03\n- [ ] b 📅 2026-12-04", Work: "- [ ] s 📅 2026-12-04 [shelved::yes]" },
        settings: { defaultSection: "week", autoPostpone: false },
      });
      const thu = () => card(h, "Thu · Dec 3");
      await h.drag(h.row("b"), h.row("a", thu()));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-03 [order::2]", "- [ ] b 📅 2026-12-03 [order::1]"]);
      expect(h.titles(thu())).toEqual(["b", "a"]);

      await h.drag(h.row("s", h.$(".qx-shelf-card")!), h.row("a", thu()));
      expect(h.lines("Work")).toEqual(["- [ ] s 📅 2026-12-03 [order::2]"]);
      expect(h.titles(thu())).toEqual(["b", "s", "a"]);
      expect(h.$(".qx-shelf-card")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order within a day]]
    it("leaves a dropped subtask to the subtask order", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] p 📅 2026-12-06\n  - [ ] s" }, settings: { daySpan: 3 } });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await h.drag(h.row("s"), h.row("a"), { x: 100 });
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "  - [ ] s", "- [ ] p 📅 2026-12-06"]);
    });
  });

  describe("manual order of subtasks", () => {
    const expand = (h: Harness, title: string) => h.click(h.$(".qx-chevron", h.row(title))!);

    // @tg: verifies:: [[openspec:task-operations#Manual order of subtasks#Reorder subtasks of a task]]
    it("places a subtask dropped on another subtask before it", async () => {
      const h = await setup({ files: { Home: "- [ ] p 📅 2026-12-05\n  - [ ] a\n  - [ ] b\n  - [ ] c" } });
      await expand(h, "p");
      await h.drag(h.row("c"), h.row("a"));
      expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-05", "  - [ ] c", "  - [ ] a", "  - [ ] b"]);
      expect(h.titles(h.row("p"))).toEqual(["c", "a", "b"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order of subtasks#Move a subtask to another task]]
    it("moves a subtask before a subtask of another task, in My week too", async () => {
      const h = await setup({ files: { Home: "- [ ] p 📅 2026-12-05\n  - [ ] a\n  - [ ] b\n- [ ] q 📅 2026-12-05\n  - [ ] x" } });
      await expand(h, "p");
      await expand(h, "q");
      await h.drag(h.row("a"), h.row("x"));
      expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-05", "  - [ ] b", "- [ ] q 📅 2026-12-05", "  - [ ] a", "  - [ ] x"]);

      // The expanded state carries over to My week
      await h.click(h.railItem("My week"));
      await h.drag(h.row("x"), h.row("b"));
      expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-05", "  - [ ] x", "  - [ ] b", "- [ ] q 📅 2026-12-05", "  - [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order of subtasks#Drop a subtask on a task]]
    it("appends a subtask dropped on a task row of another list and expands that task", async () => {
      const h = await setup({ files: { Home: "- [ ] p 📅 2026-12-05\n  - [ ] a\n    > note", Work: "- [ ] q 📅 2026-12-05" } });
      await expand(h, "p");
      await h.drag(h.row("a"), h.row("q"), { x: 100 });
      expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-05"]);
      expect(h.lines("Work")).toEqual(["- [ ] q 📅 2026-12-05", "  - [ ] a", "    > note"]);
      expect(h.titles(h.row("q"))).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order of subtasks#Drop a completed subtask on a task]]
    it("expands the completed subtasks of the task a completed subtask is dropped on", async () => {
      const h = await setup({ files: { Home: "- [ ] p 📅 2026-12-05\n  - [x] a\n- [ ] q 📅 2026-12-05\n  - [ ] x" } });
      await expand(h, "p");
      await h.click(h.$(".qx-sub-done-toggle", h.row("p"))!);
      await h.drag(h.row("a"), h.row("q"), { x: 100 });
      expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-05", "- [ ] q 📅 2026-12-05", "  - [ ] x", "  - [x] a"]);
      expect(h.titles(h.row("q"))).toEqual(["x", "a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order of subtasks#Not into its own subtasks]]
    it("does not drop a subtask into its own subtasks", async () => {
      const md = "- [ ] p 📅 2026-12-05\n  - [ ] a\n    - [ ] a1";
      const h = await setup({ files: { Home: md } });
      await expand(h, "p");
      await expand(h, "a");
      const writes = h.vault.writes.length;
      await h.drag(h.row("a"), h.row("a1"));
      expect(h.lines("Home")).toEqual(md.split("\n"));
      expect(h.vault.writes.length).toBe(writes);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order of subtasks#In a list board]]
    it("reorders and moves subtasks in a list board", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] a\n  - [ ] b\n- [ ] q" }, settings: { defaultSection: "all" } });
      await expand(h, "p");
      await h.drag(h.row("b"), h.row("a"));
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] b", "  - [ ] a", "- [ ] q"]);
      await h.drag(h.row("a"), h.row("q"), { x: 100 });
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] b", "- [ ] q", "  - [ ] a"]);
      expect(h.titles(h.row("q"))).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order of subtasks#Not to the top level]]
    it("does not let a subtask become a top-level task by drag and drop", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] a", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
      await expand(h, "p");
      const before = { home: h.file("Home"), work: h.file("Work") };
      const writes = h.vault.writes.length;
      const targets = [
        h.$(".qx-list-section[data-list='Home'] .qx-task-drop-end")!,
        h.$(".qx-list-section[data-list='Home']")!,
        h.$(".qx-list-section[data-list='Work']")!,
        h.railItem("Work"),
      ];
      for (const target of targets) {
        const finish = await h.dragOver(h.row("a"), target);
        expect(h.$$(".is-drag-over, .is-drop-before, .is-drop-into")).toEqual([]);
        await finish();
      }
      expect({ home: h.file("Home"), work: h.file("Work") }).toEqual(before);
      expect(h.vault.writes.length).toBe(writes);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order of subtasks]]
    it("reorders subtasks in the matrix", async () => {
      const h = await setup({ files: { Home: "- [ ] p [important::yes]\n  - [ ] a\n  - [ ] b" }, settings: { defaultSection: "matrix" } });
      await expand(h, "p");
      await h.drag(h.row("b"), h.row("a"));
      expect(h.lines("Home")).toEqual(["- [ ] p [important::yes]", "  - [ ] b", "  - [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order of subtasks#Undo a subtask move]]
    it("undoes a subtask move in one step", async () => {
      const h = await setup({ files: { Home: "- [ ] p 📅 2026-12-05\n  - [ ] a", Work: "- [ ] q 📅 2026-12-05" } });
      await expand(h, "p");
      await h.drag(h.row("a"), h.row("q"), { x: 100 });
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-05", "  - [ ] a"]);
      expect(h.lines("Work")).toEqual(["- [ ] q 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order of subtasks]]
    it("works in My month and leaves top-level drops to the day order", async () => {
      const h = await setup({ files: { Home: "- [ ] p 📅 2026-12-05\n  - [ ] a\n  - [ ] b\n- [ ] q 📅 2026-12-05" } });
      await h.drag(h.row("q"), h.row("p"));
      expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-05 [order::2]", "  - [ ] a", "  - [ ] b", "- [ ] q 📅 2026-12-05 [order::1]"]);

      await h.click(h.railItem("My month"));
      const card = h.$(".qx-month-day-card[data-date='2026-12-05']")!;
      await h.click(h.$(".qx-chevron", h.row("p", card))!);
      await h.drag(h.row("b", card), h.row("a", card));
      expect(h.lines("Home").slice(0, 3)).toEqual(["- [ ] p 📅 2026-12-05 [order::2]", "  - [ ] b", "  - [ ] a"]);
    });
  });

  describe("making a task a subtask by drag and drop", () => {
    const list = { defaultSection: "all" as const };
    // jsdom has no layout: a row's line is a box at 0 with no width, so any x above 0 is its right half
    const RIGHT = { x: 100 };

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop#Drop on the right half]]
    it("makes a task dropped on the right half of another task's line its last subtask", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] a\n- [ ] q\n  > note" }, settings: list });
      await h.drag(h.row("q"), line(h.row("p")), RIGHT);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] a", "  - [ ] q", "    > note"]);
      expect(h.titles(h.row("p"))).toEqual(["a", "q"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop#Drop on the left half]]
    it("keeps reordering on the left half of the line", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n- [ ] q" }, settings: list });
      await h.drag(h.row("q"), line(h.row("p")));
      expect(h.lines("Home")).toEqual(["- [ ] q", "- [ ] p"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop#Into a task of another list]]
    it("moves a task under a task of another list in My day", async () => {
      const h = await setup({ files: { Home: "- [ ] p 📅 2026-12-05", Work: "- [ ] q 📅 2026-12-05\n- [ ] w" }, settings: { daySpan: 1 } });
      await h.drag(h.row("q"), line(h.row("p")), RIGHT);
      expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-05", "  - [ ] q 📅 2026-12-05"]);
      expect(h.lines("Work")).toEqual(["- [ ] w"]);
      expect(h.titles(h.row("p"))).toEqual(["q"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop]]
    it("nests a completed task and shows the completed subtasks", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n- [x] q" }, settings: { ...list, hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".qx-done-head")!);
      await h.drag(h.row("q"), line(h.row("p")), RIGHT);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [x] q"]);
      expect(h.titles(h.row("p"))).toEqual(["q"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop]]
    it("nests in the matrix, where the left half is left to the quadrant", async () => {
      const h = await setup({ files: { Home: "- [ ] p [important::yes]\n- [ ] q [important::yes]" }, settings: { defaultSection: "matrix" } });
      await h.drag(h.row("q"), line(h.row("p")), RIGHT);
      expect(h.lines("Home")).toEqual(["- [ ] p [important::yes]", "  - [ ] q [important::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop#Batch selection on the right half]]
    it("moves a dragged batch selection under the task and keeps batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n- [ ] q\n- [ ] r\n- [ ] s" }, settings: list });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("q")));
      await h.click(line(h.row("r")));
      await h.drag(h.row("q"), line(h.row("p")), RIGHT);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] q", "  - [ ] r", "- [ ] s"]);
      expect(h.ctx.batchMode).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop]]
    it("does not nest a selection under one of its own tasks", async () => {
      const md = "- [ ] p\n- [ ] q";
      const h = await setup({ files: { Home: md }, settings: list });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("p")));
      await h.click(line(h.row("q")));
      await h.drag(h.row("q"), line(h.row("p")), RIGHT);
      expect(h.lines("Home")).toEqual(md.split("\n"));
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop#Setting off]]
    it("reorders on the whole line where the setting does not apply", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n- [ ] q" }, settings: { ...list, dropRightHalfNests: "off" } });
      await h.drag(h.row("q"), line(h.row("p")), RIGHT);
      expect(h.lines("Home")).toEqual(["- [ ] q", "- [ ] p"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop#Undo nesting a task]]
    it("undoes nesting in one step", async () => {
      const h = await setup({ files: { Home: "- [ ] p", Work: "- [ ] q" }, settings: list });
      await h.drag(h.row("q"), line(h.row("p")), RIGHT);
      expect(h.lines("Work")).toEqual([]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] p"]);
      expect(h.lines("Work")).toEqual(["- [ ] q"]);
    });
  });

  describe("both halves of a task's line", () => {
    const list = { defaultSection: "all" as const };
    const RIGHT = { x: 100 };
    const expand = (h: Harness, title: string) => h.click(h.$(".qx-chevron", h.row(title))!);

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop#Anywhere on the right half]]
    it("nests a task dropped anywhere on the right half of a task row, not only on its line", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n- [ ] q" }, settings: list });
      await h.drag(h.row("q"), h.row("p"), RIGHT);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] q"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop#Subtask on the left half]]
    it("makes a subtask dropped on the left half of a task's line a top-level task before it", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] a\n- [ ] q" }, settings: list });
      await expand(h, "p");
      await h.drag(h.row("a"), line(h.row("q")));
      expect(h.lines("Home")).toEqual(["- [ ] p", "- [ ] a", "- [ ] q"]);
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop#Subtask on the left half in My day]]
    it("makes a subtask a top-level task of the day on the left half of a day card's row", async () => {
      const h = await setup({ files: { Home: "- [ ] p 📅 2026-12-06\n  - [ ] a\n- [ ] q 📅 2026-12-05" }, settings: { daySpan: 3 } });
      await expand(h, "p");
      await h.drag(h.row("a"), line(h.row("q")));
      expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-06", "- [ ] a 📅 2026-12-05 [order::1]", "- [ ] q 📅 2026-12-05 [order::2]"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-06", "  - [ ] a", "- [ ] q 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop#Subtask on a completed task]]
    it("makes a subtask a top-level task before a completed task in that task's list", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] a", Work: "- [x] q ✅ 2026-12-05" }, settings: { ...list, hideDoneByView: { tasks: false } } });
      await expand(h, "p");
      await h.click(h.$(".qx-done-head")!);
      await h.drag(h.row("a"), line(h.row("q")));
      expect(h.lines("Home")).toEqual(["- [ ] p"]);
      expect(h.lines("Work")).toEqual(["- [ ] a", "- [x] q ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop#Subtask on the left half]]
    it("asks before a dragged selection of subtasks becomes top-level tasks on the left half", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] a\n  - [ ] b\n- [ ] q" }, settings: list });
      await expand(h, "p");
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(line(h.row("b")));
      await h.drag(h.row("a"), line(h.row("q")));
      expect(h.modal.titleEl.textContent).toBe("Turn subtasks into top-level tasks?");
      await h.click(h.button("Turn subtasks into top-level tasks", h.modal.contentEl));
      expect(h.lines("Home")).toEqual(["- [ ] p", "- [ ] a", "- [ ] b", "- [ ] q"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Making a task a subtask by drag and drop#Setting off]]
    it("keeps a subtask dropped anywhere on a task's line a subtask where the setting is off", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] a\n- [ ] q" }, settings: { ...list, dropRightHalfNests: "off" } });
      await expand(h, "p");
      await h.drag(h.row("a"), line(h.row("q")));
      expect(h.lines("Home")).toEqual(["- [ ] p", "- [ ] q", "  - [ ] a"]);
    });
  });

  describe("dropping a task among subtasks", () => {
    const list = { defaultSection: "all" as const };
    const expand = (h: Harness, title: string) => h.click(h.$(".qx-chevron", h.row(title))!);

    // @tg: verifies:: [[openspec:task-operations#Dropping a task among subtasks#Top-level task on a subtask]]
    it("places a top-level task before or after the subtask it is dropped on", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] x\n  - [ ] y\n- [ ] q\n  > note\n- [ ] r" }, settings: list });
      await expand(h, "p");
      await h.drag(h.row("q"), line(h.row("y")));
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] x", "  - [ ] q", "    > note", "  - [ ] y", "- [ ] r"]);
      // The lower half of a subtask's line: after it (jsdom boxes are at 0 with no height, so y = 1 is below the middle)
      const drag = await h.dragAcross(h.row("r"), [line(h.row("x")), 1]);
      await drag.drop();
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] x", "  - [ ] r", "  - [ ] q", "    > note", "  - [ ] y"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Dropping a task among subtasks#From another list]]
    it("moves a top-level task of another list among the subtasks and undoes it in one step", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] x", Work: "- [ ] w\n- [ ] v" }, settings: list });
      await expand(h, "p");
      await h.drag(h.row("w"), line(h.row("x")));
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] w", "  - [ ] x"]);
      expect(h.lines("Work")).toEqual(["- [ ] v"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] x"]);
      expect(h.lines("Work")).toEqual(["- [ ] w", "- [ ] v"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Dropping a task among subtasks#Not among its own subtasks]]
    it("does not drop a task among its own subtasks", async () => {
      const md = "- [ ] p\n  - [ ] x\n  - [ ] y";
      const h = await setup({ files: { Home: md }, settings: list });
      await expand(h, "p");
      const writes = h.vault.writes.length;
      await h.drag(h.row("p"), line(h.row("y")));
      expect(h.lines("Home")).toEqual(md.split("\n"));
      expect(h.vault.writes.length).toBe(writes);
    });
  });

  describe("shared day order and reset", () => {
    // @tg: verifies:: [[openspec:task-operations#Shared day order and reset#Reset the order]]
    it("removes the order fields of the day's tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [order::2]\n- [ ] b 📅 2026-12-05 [order::1]\n- [ ] c 📅 2026-12-06 [order::1]" } });
      const todayCard = h.$(".qx-day-card.is-today")!;
      await h.click(h.$(".qx-reset-order-btn", todayCard)!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-05", "- [ ] c 📅 2026-12-06 [order::1]"]);
      expect(h.$(".qx-reset-order-btn", h.$(".qx-day-card.is-today")!)).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-operations#Shared day order and reset]]
    it("shares one order value across the days of a multi-day task and enables the menu item only for ordered days", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-05 📅 2026-12-06 [order::1]\n- [ ] x 📅 2026-12-07" } });
      const cards = h.$$(".qx-day-card");
      expect(h.$(".qx-reset-order-btn", cards[1])).not.toBeNull(); // Dec 6 also has the ordered trip
      await h.contextmenu(h.$(".qx-day-card-head", cards[2])!);
      expect(h.menuItem("Reset manual order").disabled).toBe(true);
      await h.contextmenu(h.$(".qx-day-card-head", h.$$(".qx-day-card")[1])!);
      expect(h.menuItem("Reset manual order").disabled).toBe(false);
      await h.chooseMenu("Reset manual order");
      expect(h.lines("Home")[0]).toBe("- [ ] trip 🛫 2026-12-05 📅 2026-12-06");
    });

    // @tg: verifies:: [[openspec:task-operations#Shared day order and reset#Order shared by a multi-day task]]
    it("places a multi-day task by its one order value on each of its days", async () => {
      const h = await setup({
        files: {
          Home: [
            "- [ ] x 📅 2026-12-08 [order::2]",
            "- [ ] y 📅 2026-12-09 [order::2]",
            "- [ ] z 📅 2026-12-10 [order::2]",
            "- [ ] trip 🛫 2026-12-08 📅 2026-12-10 [order::1]",
          ].join("\n"),
        },
        settings: { daySpan: 7, sortMode: "manual" },
      });
      const day = (label: string) => h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes(label))!;
      expect(h.titles(day("Dec 8"))).toEqual(["trip", "x"]);
      expect(h.titles(day("Dec 9"))).toEqual(["trip", "y"]);
      expect(h.titles(day("Dec 10"))).toEqual(["trip", "z"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Shared day order and reset#Reset from the day menu]]
    it("removes the order fields of the day's tasks with Reset manual order in the day header's menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [order::2]\n- [ ] b 📅 2026-12-05 [order::1]\n- [ ] c 📅 2026-12-06 [order::1]" } });
      await h.contextmenu(h.$(".qx-day-card.is-today .qx-day-card-head")!);
      await h.chooseMenu("Reset manual order");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-05", "- [ ] c 📅 2026-12-06 [order::1]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Shared day order and reset#Nothing to reset]]
    it("shows no reset button and disables the menu item for a day without order fields", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" } });
      const todayCard = h.$(".qx-day-card.is-today")!;
      expect(h.$(".qx-reset-order-btn", todayCard)).toBeNull();
      await h.contextmenu(h.$(".qx-day-card-head", todayCard)!);
      expect(h.menuItem("Reset manual order").disabled).toBe(true);
    });
  });

  describe("shelving tasks", () => {
    // @tg: verifies:: [[openspec:task-operations#Shelving tasks#Shelving keeps the date]]
    // @tg: verifies:: [[openspec:task-operations#Shelving tasks]]
    it("changes nothing but the shelved mark", async () => {
      const original = "- [ ] a #t 🛫 2026-12-01 📅 2026-12-03 ⏰ 09:00 🔁 every week [important::yes] [postponed::2] [order::1]";
      const h = await setup({ files: { Home: original + "\n  > note\n  - [ ] sub" }, settings: { autoPostpone: false } });
      const id = h.store.lists[0].tasks[0].id;
      await h.store.setShelved([id], true);
      await h.store.whenSaved();
      expect(h.lines("Home")).toEqual([
        "- [ ] a #t 🛫 2026-12-01 📅 2026-12-03 ⏰ 09:00 🔁 every week [important::yes] [shelved::yes] [postponed::2] [order::1]",
        "  > note",
        "  - [ ] sub",
      ]);
      await h.store.setShelved([id], false);
      await h.store.whenSaved();
      expect(h.lines("Home")).toEqual([original, "  > note", "  - [ ] sub"]);
    });

    const dayCard = (h: Harness, label: string) => h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes(label))!;
    const cardTitles = (card: Element) => [...card.querySelectorAll(".qx-day-card-body > .qx-task")].map((r) => text(r.querySelector(":scope > .qx-task-line .qx-title-text")));

    // @tg: verifies:: [[openspec:task-operations#Shelving tasks#Moving to a day unshelves]]
    it("takes a task off the shelf when it is moved to a day from the menu or the batch bar", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-03 [shelved::yes] [postponed::1]\n- [ ] b 📑" }, settings: { autoPostpone: false } });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Move to tomorrow");
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-06 [postponed::4]");
      expect(cardTitles(dayCard(h, "Tomorrow"))).toEqual(["a"]);

      await h.click(h.button("Batch"));
      await h.click(line(h.row("b")));
      await h.click(h.button("Today", h.$(".qx-batchbar")!));
      expect(h.lines("Home")[1]).toBe("- [ ] b 📅 2026-12-05");
      expect(h.$$(".qx-day-card-title").map((e) => text(e))).not.toContain("Shelved tasks");
    });

    // @tg: verifies:: [[openspec:task-operations#Shelving tasks#Dropped on its own day]]
    it("only unshelves a task dropped on the day it already has", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-06 [shelved::yes] [postponed::2]" } });
      await h.drag(h.row("a", dayCard(h, "Shelved tasks")), dayCard(h, "Tomorrow"));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06 [postponed::2]"]);
      expect(cardTitles(dayCard(h, "Tomorrow"))).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Shelving tasks#Typed date keeps the shelf]]
    it("keeps a task shelved when its date is typed in the detail drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-06 📑" } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector<HTMLInputElement>('input[data-focus-key="due"]')!, "2026-12-09");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-09 [shelved::yes] [postponed::3]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Shelving tasks#Undo shelving]]
    it("undoes shelving in one step", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Move to shelf");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [shelved::yes]"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
    });
  });

  describe("deleting tasks", () => {
    // @tg: verifies:: [[openspec:task-operations#Deleting tasks#Delete from the menu]]
    it("removes the task's lines without confirmation", async () => {
      const h = await setup({ files: { Home: "- [ ] keep\n- [ ] gone\n  > note\n  - [ ] sub\n- [ ] keep too" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("gone")));
      await h.chooseMenu("Delete");
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Home")).toEqual(["- [ ] keep", "- [ ] keep too"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Deleting tasks]]
    it("shows a Deleted notice and can be undone", async () => {
      const h = await setup({ files: { Home: "- [ ] gone" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("gone")));
      await h.chooseMenu("Delete");
      expect(h.notices.at(-1)).toBe("Deleted");
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] gone"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Deleting tasks#Delete with subtasks and note]]
    it("removes the task, its note and subtasks without confirmation and shows Deleted", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  > n\n  - [ ] c\n- [ ] q" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("p")));
      await h.chooseMenu("Delete");
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Home")).toEqual(["- [ ] q"]);
      expect(h.notices.at(-1)).toBe("Deleted");
    });

    // @tg: verifies:: [[openspec:task-operations#Deleting tasks#Undo a deletion]]
    it("puts the deleted task's lines back with Undo", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] p\n  > n\n  - [ ] c\n- [ ] q" }, settings: { defaultSection: "all" } });
      const before = h.file("Home");
      await h.contextmenu(line(h.row("p")));
      await h.chooseMenu("Delete");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] q"]);
      await h.click(h.$(".qx-undo-btn", h.header)!);
      expect(h.file("Home")).toBe(before);
    });
  });

  describe("duplicating tasks", () => {
    const all = { defaultSection: "all" as const, hideDoneByView: { tasks: false, plan: true, month: false } };
    const bar = (h: Harness) => h.$(".qx-batchbar")!;
    const expand = (h: Harness, title: string) => h.click(h.$(".qx-chevron", h.row(title))!);
    const duplicate = async (h: Harness, title: string) => {
      await h.contextmenu(line(h.row(title)));
      await h.chooseMenu("Duplicate");
    };

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks#Duplicate a task with subtasks]]
    it("inserts an open copy with its subtasks right after the task", async () => {
      const h = await setup({ files: { Home: "- [ ] Pack #trip 📅 2026-12-24\n  - [x] Passport ✅ 2026-12-04\n  - [ ] Charger\n- [ ] Other" }, settings: all });
      await duplicate(h, "Pack");
      expect(h.lines("Home")).toEqual([
        "- [ ] Pack #trip 📅 2026-12-24",
        "  - [x] Passport ✅ 2026-12-04",
        "  - [ ] Charger",
        "- [ ] Pack #trip 📅 2026-12-24",
        "  - [ ] Passport",
        "  - [ ] Charger",
        "- [ ] Other",
      ]);
      expect(h.notices.at(-1)).toBe("Task duplicated");
    });

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks#Duplicate a completed task]]
    it("makes an open copy of a completed or failed task and leaves the original as it is", async () => {
      const h = await setup({ files: { Home: "- [x] Call Anna 📅 2026-12-03 ✅ 2026-12-04\n- [-] Gym ❌ 2026-12-04" }, settings: all });
      await h.click(h.$(".qx-done-head")!);
      await duplicate(h, "Call Anna");
      await duplicate(h, "Gym");
      expect(h.lines("Home")).toEqual(["- [x] Call Anna 📅 2026-12-03 ✅ 2026-12-04", "- [ ] Call Anna 📅 2026-12-03", "- [-] Gym ❌ 2026-12-04", "- [ ] Gym"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks#Duplicate keeps dates, time, repeat rule, priority and note]]
    it("keeps the start date, date, deadline, time, repeat rule, flags, estimate and note", async () => {
      const task = ["- [ ] Review 🛫 2026-12-07 📅 2026-12-08 🗓️ 2026-12-10 ⏰ 09:00 🔁 every week [important::yes] [estimate::1h]", "  > agenda"];
      const h = await setup({ files: { Home: task.join("\n") }, settings: all });
      await duplicate(h, "Review");
      expect(h.lines("Home")).toEqual([...task, ...task]);
    });

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks#Duplicate drops the block id, the postponed count and the time spent]]
    it("drops the block id, the postponed count and the time spent of the copy only", async () => {
      const h = await setup({ files: { Home: "- [ ] Plan 📅 2026-12-10 [postponed::3] [spent::30m] ^plan" }, settings: all });
      await duplicate(h, "Plan");
      expect(h.lines("Home")).toEqual(["- [ ] Plan 📅 2026-12-10 [postponed::3] [spent::30m] ^plan", "- [ ] Plan 📅 2026-12-10"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks#Duplicate gets a created date]]
    it("gives the copy and its subtasks today's created date when the setting is on", async () => {
      const h = await setup({ files: { Home: "- [ ] a ➕ 2026-12-01\n  - [ ] b ➕ 2026-12-01" }, settings: { ...all, setCreatedDate: true } });
      await duplicate(h, "a");
      expect(h.lines("Home")).toEqual(["- [ ] a ➕ 2026-12-01", "  - [ ] b ➕ 2026-12-01", "- [ ] a ➕ 2026-12-05", "  - [ ] b ➕ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks#Duplicate without created dates]]
    it("gives the copy no created date when the setting is off", async () => {
      const h = await setup({ files: { Home: "- [ ] a ➕ 2026-12-01" }, settings: { ...all, setCreatedDate: false } });
      await duplicate(h, "a");
      expect(h.lines("Home")).toEqual(["- [ ] a ➕ 2026-12-01", "- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks#Duplicate a subtask]]
    it("inserts the copy of a subtask right after it under the same parent", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] a\n  - [ ] b\n- [ ] q" }, settings: all });
      await expand(h, "p");
      await duplicate(h, "a");
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] a", "  - [ ] a", "  - [ ] b", "- [ ] q"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks#Duplicate a shelved task]]
    it("keeps the shelf mark and the date", async () => {
      const h = await setup({ files: { Home: "- [ ] Read 📅 2026-12-05 [shelved::yes]" }, settings: all });
      await duplicate(h, "Read");
      expect(h.lines("Home")).toEqual(["- [ ] Read 📅 2026-12-05 [shelved::yes]", "- [ ] Read 📅 2026-12-05 [shelved::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks#Duplicate keeps blockers, people waited for and goals]]
    it("keeps the blockers, the people waited for and the goals", async () => {
      const task = "- [ ] Ship [goal::[[Launch]]] [blockedBy::[[Home#^qa]]] [waiting::[[Alice]]] [since::2026-12-01]";
      const h = await setup({ files: { Home: `- [ ] QA ^qa\n${task}` }, settings: all });
      await duplicate(h, "Ship");
      expect(h.lines("Home")).toEqual(["- [ ] QA ^qa", task, task]);
    });

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks#Duplicate a task with its selected subtask]]
    it("copies a selected subtask once, with its selected parent", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] s\n- [ ] b" }, settings: all });
      await expand(h, "p");
      await h.click(h.button("Batch"));
      for (const t of ["s", "p", "b"]) await h.click(line(h.row(t)));
      await h.click(h.button("Duplicate", bar(h)));
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] s", "- [ ] p", "  - [ ] s", "- [ ] b", "- [ ] b"]);
      expect(h.notices.at(-1)).toBe("Duplicated 2 tasks");
    });

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks#Duplicate only a selected subtask]]
    it("copies only the selected subtask under its parent", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] s\n  - [ ] t" }, settings: all });
      await expand(h, "p");
      await h.click(h.button("Batch"));
      await h.click(line(h.row("s")));
      await h.click(h.button("Duplicate", bar(h)));
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] s", "  - [ ] s", "  - [ ] t"]);
      expect(h.notices.at(-1)).toBe("Duplicated 1 task");
    });

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks#Undo a duplicate]]
    it("removes every copy of one duplicate action with one undo", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n  > n\n- [ ] c", Work: "- [ ] w" }, settings: all });
      const before = { home: h.file("Home"), work: h.file("Work") };
      await h.click(h.button("Batch"));
      for (const t of ["a", "c", "w"]) await h.click(line(h.row(t)));
      await h.click(h.button("Duplicate", bar(h)));
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] a", "- [ ] b", "  > n", "- [ ] c", "- [ ] c"]);
      expect(h.lines("Work")).toEqual(["- [ ] w", "- [ ] w"]);
      await h.click(h.$(".qx-undo-btn", h.header)!);
      expect(h.file("Home")).toBe(before.home);
      expect(h.file("Work")).toBe(before.work);
    });

    // @tg: verifies:: [[openspec:task-operations#Duplicating tasks]]
    it("leaves the drawer closed and names the copy in the undo step", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: all });
      await duplicate(h, "a");
      expect(h.detail).toBeNull();
      expect(h.store.lastUndoLabel).toBe('duplicate "a"');
    });
  });

  describe("identical twins after duplicating", () => {
    // @tg: [[decisions#Task identity from content]]
    it("keeps the original's id when the file changes outside the plugin", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      const id = h.row("a").dataset.id!;
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Duplicate");
      const path = h.store.lists[0].path;
      await h.vault.externalModify(path, `${h.file("Home")!.trimEnd()}\n- [ ] c\n`);
      await h.advance(1000);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] a", "- [ ] b", "- [ ] c"]);
      expect(h.store.lists[0].tasks.findIndex((t) => t.id === id)).toBe(0);
    });
  });

  describe("batch actions", () => {
    // Fails on the current implementation: BatchBar clears batch mode only after the store has
    // already triggered the re-render, so the batch bar and "Exit batch" stay visible.
    // @tg: verifies:: [[openspec:task-operations#Batch actions#Batch reschedule]]
    it("reschedules all selected tasks to tomorrow, reports it and keeps them selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b 📅 2026-12-09\n- [ ] c 📅 2026-12-05" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      for (const t of ["a", "b", "c"]) await h.click(line(h.row(t)));
      await h.click(h.button("Tomorrow", h.$(".qx-batchbar")!));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06", "- [ ] b 📅 2026-12-06", "- [ ] c 📅 2026-12-06 [postponed::1]"]);
      expect(h.notices.at(-1)).toBe("Moved 3 tasks to tomorrow");
      expect(h.$$(".qx-task.is-selected")).toEqual(["a", "b", "c"].map((t) => h.row(t)));
    });

    // @tg: verifies:: [[openspec:task-operations#Batch actions#Two batch actions in a row]]
    // @tg: verifies:: [[openspec:task-rows#Leaving batch mode#Leave batch mode]]
    it("applies a second action to the same tasks and ends batch mode only with the Batch button", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c", Work: "" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      for (const t of ["a", "b"]) await h.click(line(h.row(t)));
      await h.click(h.button("Tomorrow", h.$(".qx-batchbar")!));
      const move = () => h.$(".qx-batchbar select") as HTMLSelectElement;
      await h.change(move(), "Work");
      expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-06", "- [ ] b 📅 2026-12-06"]);
      expect(h.$$(".qx-task.is-selected")).toEqual([h.row("a"), h.row("b")]);
      expect(move().value).toBe("");
      await h.change(move(), "Home");
      expect(h.lines("Work")).toEqual([]);
      await h.click(h.$(".qx-header .is-active-btn")!);
      expect(h.$(".qx-batchbar")).toBeNull();
      expect(h.ctx.batchIds.size).toBe(0);
    });

    // @tg: verifies:: [[openspec:task-operations#Batch actions]]
    it("completes open tasks only (spawning repeats), moves skipping tasks already there, and deletes", async () => {
      const h = await setup({
        files: { A: "- [ ] a1 📅 2026-12-05 🔁 every day\n- [ ] a2\n- [ ] a3", B: "- [ ] b1" },
        settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      const batch = async (titles: string[], action: () => Promise<void>) => {
        await h.click(h.button("Batch"));
        for (const t of titles) await h.click(line(h.row(t)));
        await action();
        await h.click(h.button("Exit batch"));
      };
      await batch(["a1", "a2"], () => h.click(h.button("Complete", h.$(".qx-batchbar")!)));
      expect(h.notices.at(-1)).toBe("Completed 2 tasks");
      expect(h.lines("A")).toEqual(["- [x] a1 📅 2026-12-05 🔁 every day ✅ 2026-12-05", "- [ ] a1 📅 2026-12-06 🔁 every day", "- [x] a2 ✅ 2026-12-05", "- [ ] a3"]);

      await batch(["a3", "b1"], () => h.change(h.$(".qx-batchbar select") as HTMLSelectElement, "B"));
      expect(h.notices.at(-1)).toBe('Moved 1 task to "B"');
      expect(h.lines("B")).toEqual(["- [ ] b1", "- [ ] a3"]);

      await batch(["b1", "a3"], () => h.click(h.button("Delete", h.$(".qx-batchbar")!)));
      expect(h.notices.at(-1)).toBe("Deleted 2 tasks");
      expect(h.lines("B")).toEqual([]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("B")).toEqual(["- [ ] b1", "- [ ] a3"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Batch actions#Batch complete]]
    it("completes the selected open tasks, creates the repeating task's next occurrence and skips completed ones", async () => {
      const h = await setup({
        files: { Home: "- [ ] open\n- [x] done ✅ 2026-12-04\n- [ ] daily 📅 2026-12-05 🔁 every day" },
        settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.$(".qx-done-head")!);
      await h.click(h.button("Batch"));
      for (const t of ["open", "done", "daily"]) await h.click(line(h.row(t)));
      await h.click(h.button("Complete", h.$(".qx-batchbar")!));
      expect(h.lines("Home")).toEqual([
        "- [x] open ✅ 2026-12-05",
        "- [x] done ✅ 2026-12-04",
        "- [x] daily 📅 2026-12-05 🔁 every day ✅ 2026-12-05",
        "- [ ] daily 📅 2026-12-06 🔁 every day",
      ]);
      expect(h.notices.at(-1)).toBe("Completed 2 tasks");
    });

    // @tg: verifies:: [[openspec:task-operations#Batch actions#Batch move skips tasks already in the list]]
    it("moves only the selected tasks that are not yet in the target list", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Work: "- [ ] w1\n- [ ] w2" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      for (const t of ["h", "w1", "w2"]) await h.click(line(h.row(t)));
      await h.change(h.$(".qx-batchbar select") as HTMLSelectElement, "Home");
      expect(h.lines("Home")).toEqual(["- [ ] h", "- [ ] w1", "- [ ] w2"]);
      expect(h.lines("Work")).toEqual([]);
      expect(h.notices.at(-1)).toBe('Moved 2 tasks to "Home"');
    });

    // @tg: verifies:: [[openspec:task-operations#Batch actions#Batch duplicate]]
    it("gives every selected task a copy right after it, reports it and keeps the originals selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      for (const t of ["a", "c"]) await h.click(line(h.row(t)));
      await h.click(h.button("Duplicate", h.$(".qx-batchbar")!));
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] a", "- [ ] b", "- [ ] c", "- [ ] c"]);
      expect(h.notices.at(-1)).toBe("Duplicated 2 tasks");
      expect(h.ctx.batchMode).toBe(true);
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
    });

    // @tg: verifies:: [[openspec:task-operations#Batch actions#Batch delete]]
    it("deletes the three selected tasks, reports it and keeps batch mode with nothing selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      for (const t of ["a", "b", "c"]) await h.click(line(h.row(t)));
      await h.click(h.button("Delete", h.$(".qx-batchbar")!));
      expect(h.lines("Home")).toEqual(["- [ ] d"]);
      expect(h.notices.at(-1)).toBe("Deleted 3 tasks");
      expect(h.$(".qx-batchbar")).not.toBeNull();
      expect(h.ctx.batchIds.size).toBe(0);
    });

    // @tg: verifies:: [[openspec:task-operations#Batch actions#One undo step]]
    it("restores the dates of all tasks moved to today with a single undo", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-07\n- [ ] b 📅 2026-12-08\n- [ ] c" }, settings: { defaultSection: "all" } });
      const before = h.file("Home");
      await h.click(h.button("Batch"));
      for (const t of ["a", "b", "c"]) await h.click(line(h.row(t)));
      await h.click(h.button("Today", h.$(".qx-batchbar")!));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-05", "- [ ] c 📅 2026-12-05"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.file("Home")).toBe(before);
      expect(h.$(".qx-undo-btn")).toBeNull();
    });
  });

  describe("batch bar menu", () => {
    const more = (h: Harness) => h.$(".qx-batch-more")!;

    // @tg: verifies:: [[openspec:task-operations#Batch bar menu#Open the menu from the bar]]
    it("opens the menu of the selection from the bar's ⋯", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      for (const t of ["a", "c"]) await h.click(line(h.row(t)));
      await h.contextmenu(line(h.row("a")));
      const fromRow = h.menu.titles();
      expect(more(h).getAttribute("aria-label")).toBe("More options");
      await h.click(more(h));
      expect(h.menu.titles()).toEqual(fromRow);
      await h.chooseMenu("Mark failed");
      expect(h.lines("Home")).toEqual(["- [-] a ❌ 2026-12-05", "- [ ] b", "- [-] c ❌ 2026-12-05"]);
      expect(h.ctx.batchMode).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-operations#Batch bar menu#One selected task]]
    it("offers the menu of the selection for a single selected task, too", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(more(h));
      await h.chooseMenu("Postpone one week");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-12", "- [ ] b"]);
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.batchIds.size).toBe(1);
    });
  });

  describe("batch bar without a selection", () => {
    // @tg: verifies:: [[openspec:task-operations#Batch actions#Nothing selected]]
    it("disables every action until a task is selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a", [`${GOALS}/G.md`]: "" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch", h.header));
      const actions = () => h.$$<HTMLButtonElement | HTMLSelectElement>(".qx-batch-acts > *");
      expect(actions()).toHaveLength(12);
      expect(actions().filter((el) => !el.disabled)).toEqual([]);
      await h.click(line(h.row("a")));
      expect(actions().filter((el) => el.disabled)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch mode#Views without rows to select]]
    it("hides the bar in the timeline and in Goals and keeps the other views' selection", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all", weekLayout: "board" } });
      await h.click(h.button("Batch", h.header));
      await h.click(line(h.row("a")));
      await h.click(h.railItem("My week"));
      expect(h.$(".qx-batchbar")).toBeNull();
      await h.click(h.railItem("Goals"));
      expect(h.$(".qx-batchbar")).toBeNull();
      await h.click(h.railItem("All"));
      expect(text(h.$(".qx-batch-count"))).toBe("1 selected");
    });
  });

  describe("batch actions on subtasks", () => {
    const bar = (h: Harness) => h.$(".qx-batchbar")!;
    const expand = (h: Harness, title: string) => h.click(h.$(".qx-chevron", h.row(title))!);

    // @tg: verifies:: [[openspec:task-operations#Batch actions on subtasks#Complete a selected subtask]]
    it("completes a selected subtask without its parent", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] s\n- [ ] b" }, settings: { defaultSection: "all" } });
      await expand(h, "p");
      await h.click(h.button("Batch"));
      for (const t of ["s", "b"]) await h.click(line(h.row(t)));
      await h.click(h.button("Complete", bar(h)));
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [x] s ✅ 2026-12-05", "- [x] b ✅ 2026-12-05"]);
      expect(h.notices.at(-1)).toBe("Completed 2 tasks");
    });

    // @tg: verifies:: [[openspec:task-operations#Batch actions on subtasks#Move a subtask to another list]]
    it("moves a selected subtask out of its parent to the end of another list", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] s\n  - [ ] t", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
      await expand(h, "p");
      await h.click(h.button("Batch"));
      await h.click(line(h.row("s")));
      await h.change(h.$(".qx-batchbar select") as HTMLSelectElement, "Work");
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] t"]);
      expect(h.lines("Work")).toEqual(["- [ ] w", "- [ ] s"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Batch actions on subtasks#Selected subtask travels with its parent]]
    it("keeps a selected subtask under its selected parent when moving", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] s\n- [ ] h", Work: "" }, settings: { defaultSection: "all" } });
      await expand(h, "p");
      await h.click(h.button("Batch"));
      // the subtask first, so the order of the selection doesn't decide it
      for (const t of ["s", "p"]) await h.click(line(h.row(t)));
      await h.change(h.$(".qx-batchbar select") as HTMLSelectElement, "Work");
      expect(h.lines("Home")).toEqual(["- [ ] h"]);
      expect(h.lines("Work")).toEqual(["- [ ] p", "  - [ ] s"]);
      expect(h.notices.at(-1)).toBe('Moved 1 task to "Work"');
    });

    // @tg: verifies:: [[openspec:task-operations#Batch actions on subtasks#Delete a task with its selected subtask]]
    it("deletes a selected subtask with its selected parent and counts it once", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] s\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "all" } });
      await expand(h, "p");
      await h.click(h.button("Batch"));
      for (const t of ["s", "p", "b"]) await h.click(line(h.row(t)));
      expect(text(h.$(".qx-batch-count"))).toBe("3 selected");
      await h.click(h.button("Delete", bar(h)));
      expect(h.lines("Home")).toEqual(["- [ ] c"]);
      expect(h.notices.at(-1)).toBe("Deleted 2 tasks");
    });

    // @tg: verifies:: [[openspec:task-operations#Batch actions on subtasks#No shelving for subtasks]]
    it("offers no shelving for a selection of subtasks, and unshelving when every selected top-level task is shelved", async () => {
      const h = await setup({ files: { Home: "- [ ] p 📅 2026-12-05 [shelved::yes]\n  - [ ] s" } });
      await expand(h, "p");
      await h.click(h.button("Batch"));
      await h.click(line(h.row("s")));
      const labels = () => h.$$("button", bar(h)).map((b) => text(b));
      expect(labels()).not.toContain("Shelve");
      expect(labels()).not.toContain("Unshelve");
      await h.click(line(h.row("p")));
      expect(labels()).toContain("Unshelve");
      await h.contextmenu(line(h.row("s")));
      expect(h.menu.titles()).toContain("Move out of shelf");
    });
  });

  describe("dragging a batch selection", () => {
    /** Start a fresh batch selection of these rows (leaving batch mode first if a drop kept it on) */
    const select = async (h: Harness, ...titles: string[]) => {
      if (h.ctx.batchMode) await h.click(h.button("Exit batch"));
      await h.click(h.button("Batch"));
      for (const t of titles) await h.click(line(h.row(t)));
    };

    // @tg: verifies:: [[openspec:task-operations#Dragging a batch selection#Reorder the selection within a list]]
    it("places the selected tasks together before the row they are dropped on, in display order", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d" }, settings: { defaultSection: "all" } });
      await select(h, "c", "a");
      await h.drag(h.row("c"), line(h.row("d")));
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] a", "- [ ] c", "- [ ] d"]);
      expect(h.saved.sortMode).toBe("manual");
      expect(h.ctx.batchMode).toBe(true);
      await h.ctx.store.undo();
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c", "- [ ] d"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Dragging a batch selection]]
    it("places the selection before the first unselected task when dropped on a selected row, and at the end on the end zone", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
      await select(h, "a", "b");
      await h.drag(h.row("a"), line(h.row("b")));
      // Already in place: nothing changes
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c", "- [ ] d"]);
      await select(h, "a", "c");
      await h.drag(h.row("a"), h.$(".qx-list-section[data-list='Work'] .qx-task-drop-end")!);
      expect(h.lines("Work")).toEqual(["- [ ] w", "- [ ] a", "- [ ] c"]);
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] d"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Dragging a batch selection#Reschedule the selection onto a day]]
    it("reschedules the selection and places it in the day's order", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] x 📅 2026-12-06\n- [ ] y 📅 2026-12-06" } });
      const tomorrow = () => h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes("Tomorrow"))!;
      await select(h, "a", "b");
      await h.drag(h.row("a"), line(h.row("y", tomorrow())));
      expect(h.titles(tomorrow())).toEqual(["x", "a", "b", "y"]);
      expect(h.lines("Home")).toEqual([
        "- [ ] a 📅 2026-12-06 [postponed::1] [order::2]",
        "- [ ] b 📅 2026-12-06 [postponed::1] [order::3]",
        "- [ ] x 📅 2026-12-06 [order::1]",
        "- [ ] y 📅 2026-12-06 [order::4]",
      ]);
      expect(h.notices.at(-1)).toMatch(/^Rescheduled 2 tasks to /);
      expect(h.ctx.batchMode).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-operations#Dragging a batch selection]]
    it("only reschedules a selection dropped on another day's card as a whole", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] x 📅 2026-12-06" } });
      const tomorrow = () => h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes("Tomorrow"))!;
      await select(h, "a", "b");
      await h.drag(h.row("a"), tomorrow().querySelector(".qx-day-card-head")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06 [postponed::1]", "- [ ] b 📅 2026-12-06 [postponed::1]", "- [ ] x 📅 2026-12-06"]);
      expect(h.notices.at(-1)).toMatch(/^Rescheduled 2 tasks to /);
    });

    // @tg: verifies:: [[openspec:task-operations#Dragging a batch selection#Selection onto a quadrant]]
    it("gives every selected task the quadrant's priority in one undo step", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "matrix" } });
      await select(h, "a", "b");
      await h.drag(h.row("a"), h.$(".qx-quad-card.q1")!);
      expect(h.lines("Home")).toEqual(["- [ ] a [important::yes] [urgent::yes]", "- [ ] b [important::yes] [urgent::yes]", "- [ ] c"]);
      expect(h.notices.at(-1)).toBe('Moved 2 tasks to "Important & urgent"');
      await h.ctx.store.undo();
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
    });
  });

  describe("undo", () => {
    // @tg: verifies:: [[openspec:task-operations#Undo#Batch undo]]
    it("restores both list files of a batch delete in one step", async () => {
      const h = await setup({ files: { A: "- [ ] a1\n- [ ] a2", B: "- [ ] b1" }, settings: { defaultSection: "all" } });
      const before = { A: h.file("A"), B: h.file("B") };
      await h.click(h.button("Batch"));
      for (const t of ["a1", "a2", "b1"]) await h.click(line(h.row(t)));
      await h.click(h.button("Delete", h.$(".qx-batchbar")!));
      expect(h.lines("A")).toEqual([]);
      await h.click(h.$(".qx-undo-btn")!);
      expect({ A: h.file("A"), B: h.file("B") }).toEqual(before);
      expect(h.$(".qx-undo-btn")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-operations#Undo]]
    it("restores the exact text of a hand-written list file with Ctrl+Z", async () => {
      const original = "# Home\nAbout this list\n\n\n- [ ] a\n    plain note under a\n- [ ] b\n\n\nFooter\n";
      const h = await setup({ files: { [`${TASKS}/Home.md`]: original }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-circle", h.row("b"))!);
      expect(h.file("Home")).not.toBe(original);
      h.root.focus();
      await h.press("z", { ctrl: true }, h.root);
      expect(h.file("Home")).toBe(original);
    });

    // @tg: verifies:: [[openspec:task-operations#Undo#Undo a move]]
    it("restores both hand-written list files after a move with the Undo button", async () => {
      const work = "# Work\n- [ ] report\n    figures from Q3\n\n\n- [ ] standup\n";
      const home = "# Home\n\n- [ ] dishes\n\n\n";
      const h = await setup({ files: { [`${TASKS}/Work.md`]: work, [`${TASKS}/Home.md`]: home }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("report")));
      await h.chooseMoveToList("Home");
      expect(h.lines("Home")).toContain("- [ ] report");
      await h.click(h.$(".qx-undo-btn")!);
      expect({ Work: h.file("Work"), Home: h.file("Home") }).toEqual({ Work: work, Home: home });
    });

    // @tg: verifies:: [[openspec:task-operations#Undo]]
    it("keeps at most 30 steps", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-06" }, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "a");
      const dates = Array.from({ length: 32 }, (_, i) => `2026-12-${String(7 + (i % 20)).padStart(2, "0")}`);
      for (const d of dates) await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, d);
      expect(h.lines("Home")[0]).toContain(`📅 ${dates[31]}`);
      let undos = 0;
      while (h.$(".qx-undo-btn") && undos < 40) {
        await h.click(h.$(".qx-undo-btn")!);
        undos++;
      }
      expect(undos).toBe(30);
      // the two oldest steps are gone: the task keeps the date of the second change
      expect(h.lines("Home")[0]).toContain(`📅 ${dates[1]}`);
    });

    // @tg: verifies:: [[openspec:task-operations#Undo#Thirty steps]]
    it("undoes the last 30 of 31 changes and keeps the first", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "a");
      const dates = Array.from({ length: 31 }, (_, i) => `2027-01-${String(i + 1).padStart(2, "0")}`);
      for (const d of dates) await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, d);
      expect(h.lines("Home")[0]).toContain(`📅 ${dates[30]}`);
      h.root.focus();
      for (let i = 0; i < 31; i++) await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Home")[0]).toContain(`📅 ${dates[0]}`);
      expect(h.store.canUndo).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-operations#Undo#Undo a move]]
    it("restores both list files after undoing a move", async () => {
      const h = await setup({ files: { Work: "- [ ] report\n  > note\n- [ ] other", Home: "- [ ] dishes" }, settings: { defaultSection: "all" } });
      const before = { Work: h.file("Work"), Home: h.file("Home") };
      await h.contextmenu(line(h.row("report")));
      await h.chooseMoveToList("Home");
      expect(h.lines("Work")).toEqual(["- [ ] other"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect({ Work: h.file("Work"), Home: h.file("Home") }).toEqual(before);
    });

    // @tg: verifies:: [[openspec:task-operations#Undo#Undo a reorder]]
    it("restores the list's order after undoing a reorder", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "all" } });
      await h.drag(h.row("c"), h.row("a"));
      expect(h.lines("Home")).toEqual(["- [ ] c", "- [ ] a", "- [ ] b"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
    });
  });

  describe("undo access and scope", () => {
    // @tg: verifies:: [[openspec:task-operations#Undo access and scope#Undo a completion]]
    it("reopens a completed task with Ctrl+Z and names the undone step", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      h.root.focus();
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(h.notices.at(-1)).toBe('Undone: complete "a"');
    });

    // @tg: verifies:: [[openspec:task-operations#Undo access and scope]]
    it("does not record list creation, renaming or settings changes", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, "Fresh");
      await h.click(h.button("OK", h.modal.contentEl));
      await h.contextmenu(h.railItem("Home"));
      await h.chooseMenu("Edit list");
      await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, "Family");
      await h.click(h.button("Apply", h.modal.contentEl));
      await h.click(h.$(".qx-sort")!);
      expect(h.railLabels(".qx-rail-lists .qx-rail-item").sort()).toEqual(["Family", "Fresh"]);
      expect(h.$(".qx-undo-btn")).toBeNull();
      expect(h.store.canUndo).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-operations#Undo access and scope#Undo button]]
    it("reopens a completed task with the header's Undo button and names the undone step", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      await h.click(h.$(".qx-undo-btn", h.header)!);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(h.notices.at(-1)).toBe('Undone: complete "a"');
    });

    // @tg: verifies:: [[openspec:task-operations#Undo access and scope#Undo from the mobile menu]]
    it("reopens a task completed on a phone with Undo in the ⋯ menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true, width: 400 });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Home")[0]).toMatch(/^- \[x\] a/);
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu(/^Undo: /);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Undo access and scope#List changes are not undoable]]
    it("keeps a renamed list's new name after Ctrl+Z", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.contextmenu(h.railItem("Home"));
      await h.chooseMenu("Edit list");
      await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, "Family");
      await h.click(h.button("Apply", h.modal.contentEl));
      h.root.focus();
      await h.press("z", { ctrl: true }, h.root);
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["Family"]);
      expect(h.file("Family")).toBeDefined();
      expect(h.file("Home")).toBeUndefined();
    });

    // @tg: verifies:: [[openspec:task-operations#Undo access and scope#Settings are not undoable]]
    it("keeps a changed setting after Ctrl+Z in the view", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      const tab = h.app.__settingTabs[0];
      document.body.appendChild(tab.containerEl);
      tab.display();
      const setting = [...tab.containerEl.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === "Default view")!;
      await h.change(setting.querySelector("select") as HTMLSelectElement, "week");
      expect(h.settings.defaultSection).toBe("week");
      h.root.focus();
      await h.press("z", { ctrl: true }, h.root);
      expect(h.settings.defaultSection).toBe("week");
      expect(h.saved.defaultSection).toBe("week");
    });

    // @tg: verifies:: [[openspec:task-operations#Undo access and scope#Updating all lists is not a step]]
    it("undoes the completion before Update list figures, restoring the file from before the completion", async () => {
      const original = "# Home\n\n- [ ] a\n- [ ] b\n";
      const h = await setup({ files: { [`${TASKS}/Home.md`]: original, Work: "- [ ] w" }, settings: { defaultSection: "list", listFiguresInFrontmatter: true } });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      await h.advance(2000);
      await h.runCommand("Update list figures");
      await h.click(h.button("Update", h.modal.contentEl));
      await settle();
      h.root.focus();
      await h.press("z", { ctrl: true }, h.root);
      await h.advance(2000);
      expect(h.store.list("Home")!.tasks[0].status).toBe(" ");
      expect(h.vault.text(`${TASKS}/Home.md`)).toBe(original);
      // The figures written to Work by the update stay
      expect(h.file("Work")).toMatch(/^---\ntasks-open: 1\n/);
    });
  });

  describe("locating a task in its file", () => {
    // @tg: verifies:: [[openspec:task-operations#Locating a task in its file#Open a subtask in its file]]
    it("opens the list file with the cursor on the subtask's line", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] first child\n  - [ ] second child" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-chevron", h.row("parent"))!);
      await h.contextmenu(line(h.row("second child")));
      await h.chooseMenu("Open file");
      const leaf = h.app.workspace.activeLeaf!;
      const view = leaf.view as unknown as { file: { path: string }; editor: { cursor: { line: number } | null; focused: boolean } };
      expect(view.file.path).toBe("Projects/Tasks/Home.md");
      expect(h.file("Home")!.split("\n")[view.editor.cursor!.line]).toBe("  - [ ] second child");
      expect(view.editor.focused).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-operations#Locating a task in its file]]
    it("falls back to the first line with the same title", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      const path = "Projects/Tasks/Home.md";
      const cursor = () => (h.app.workspace.activeLeaf!.view as unknown as { editor: { cursor: { line: number } | null } }).editor.cursor;
      // The file changed outside the plugin and has not been re-read yet: "b" is no longer the second task
      h.vault.setSilently(path, "# Home\n\n- [ ] new\n- [ ] other\n- [ ] b\n");
      await h.contextmenu(line(h.row("b")));
      await h.chooseMenu("Open file");
      expect(cursor()!.line).toBe(4);

    });

    // @tg: verifies:: [[openspec:task-operations#Locating a task in its file]]
    it("opens the file without moving the cursor when the task is not found", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      const path = "Projects/Tasks/Home.md";
      const cursor = () => (h.app.workspace.activeLeaf!.view as unknown as { editor: { cursor: { line: number } | null } }).editor.cursor;
      h.vault.setSilently(path, "# Home\n\n- [ ] x\n- [ ] y\n");
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Open file");
      expect(cursor()).toBeNull();
      expect(h.app.workspace.activeLeaf!.view.file?.path).toBe(path);
    });

    // @tg: verifies:: [[openspec:task-operations#Locating a task in its file#Task line moved outside the plugin]]
    it("places the cursor on the first line with the title after a line was inserted above it", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] Pay rent" }, settings: { defaultSection: "all" } });
      const path = "Projects/Tasks/Home.md";
      h.vault.setSilently(path, "# Home\n\n- [ ] a\n- [ ] inserted\n- [ ] Pay rent\n");
      await h.contextmenu(line(h.row("Pay rent")));
      await h.chooseMenu("Open file");
      const view = h.app.workspace.activeLeaf!.view as unknown as { file: { path: string }; editor: { cursor: { line: number } | null } };
      expect(view.file.path).toBe(path);
      expect(h.vault.text(path)!.split("\n")[view.editor.cursor!.line]).toBe("- [ ] Pay rent");
    });

    // @tg: verifies:: [[openspec:task-operations#Locating a task in its file#No matching line]]
    it("opens the list file without moving the cursor when the task's line was removed", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] Pay rent" }, settings: { defaultSection: "all" } });
      const path = "Projects/Tasks/Home.md";
      h.vault.setSilently(path, "# Home\n\n- [ ] a\n");
      await h.contextmenu(line(h.row("Pay rent")));
      await h.chooseMenu("Open file");
      const view = h.app.workspace.activeLeaf!.view as unknown as { file: { path: string }; editor: { cursor: { line: number } | null } };
      expect(view.file.path).toBe(path);
      expect(view.editor.cursor).toBeNull();
    });
  });

  describe("list defaults for new tasks", () => {
    const NOW = "2026-12-18T10:00"; // a Friday
    const ALL = { defaultSection: "list" as const };
    const errands = (fm: string, tasks = "") => ({ [`${TASKS}/Errands.md`]: `${fm}# Errands\n${tasks ? `\n${tasks}\n` : ""}` });
    const tasksOf = (h: Harness, name: string) => h.lines(name).filter((l) => /^\s*- /.test(l));
    /** Add `title` from the "Add task" line of a list section or a day card: without the dialog's fields */
    async function addInline(h: Harness, root: ParentNode, title: string) {
      await h.click(h.$("button.qx-addrow", root)!);
      const input = h.$(".qx-addrow-input", root) as HTMLInputElement;
      await h.type(input, title);
      await h.press("Enter", {}, input);
    }
    const section = (h: Harness, name: string) => h.$(`.qx-list-section[data-list='${name}']`)!;

    describe("adding a task", () => {
      // @tg: verifies:: [[openspec:task-operations#Adding a task#List defaults without the dialog]]
      it("appends Buy stamps #out 📅 2026-12-18 to Errands.md", async () => {
        const h = await setup({ files: errands("---\ndefault-date: today\ndefault-tags: [out]\n---\n"), settings: ALL, now: NOW });
        await addInline(h, section(h, "Errands"), "Buy stamps");
        expect(tasksOf(h, "Errands")).toEqual(["- [ ] Buy stamps #out 📅 2026-12-18"]);
      });

      // @tg: verifies:: [[openspec:task-operations#Adding a task#Typed date wins over the list default]]
      it("saves Buy stamps tomorrow with the date 2026-12-19", async () => {
        const h = await setup({ files: errands("---\ndefault-date: today\n---\n"), settings: ALL, now: NOW });
        await addInline(h, section(h, "Errands"), "Buy stamps tomorrow");
        expect(tasksOf(h, "Errands")).toEqual(["- [ ] Buy stamps 📅 2026-12-19"]);
      });

      // @tg: verifies:: [[openspec:task-operations#Adding a task#Context date wins over the list default]]
      it("saves the date of the day card 2026-12-22 and the tag #out", async () => {
        const h = await setup({ files: errands("---\ndefault-date: today\ndefault-tags: [out]\n---\n"), settings: { defaultSection: "week" }, now: NOW });
        h.ctx.lastAddList = "Errands";
        const find = () => h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes("Dec 22"));
        if (!find()) await h.click(h.byText(".qx-header button", "›"));
        await addInline(h, find()!, "Buy stamps");
        expect(tasksOf(h, "Errands")).toEqual(["- [ ] Buy stamps #out 📅 2026-12-22"]);
      });

      // @tg: verifies:: [[openspec:task-operations#Adding a task#Default tag already typed]]
      it("keeps #Out as typed and adds #errand", async () => {
        const h = await setup({ files: errands("---\ndefault-tags: [out, errand]\n---\n"), settings: ALL, now: NOW });
        await addInline(h, section(h, "Errands"), "Buy stamps #Out");
        expect(tasksOf(h, "Errands")).toEqual(["- [ ] Buy stamps #Out #errand"]);
      });
    });

    describe("top-level tasks only", () => {
      const DEFAULTS = "---\ndefault-date: today\ndefault-tags: [out]\n---\n";

      // @tg: verifies:: [[openspec:task-operations#List defaults apply to new top-level tasks only#Moved task keeps its values]]
      it("keeps Call Anna #family as it is when moved into Errands", async () => {
        const h = await setup({ files: { ...errands(DEFAULTS), Home: "- [ ] Call Anna #family" }, settings: ALL, now: NOW });
        await h.contextmenu(line(h.row("Call Anna")));
        await h.chooseMoveToList("Errands");
        expect(tasksOf(h, "Errands")).toEqual(["- [ ] Call Anna #family"]);
      });

      // @tg: verifies:: [[openspec:task-operations#List defaults apply to new top-level tasks only#Subtask gets no defaults]]
      it("writes the subtask Milk without a date and a tag", async () => {
        const h = await setup({ files: errands(DEFAULTS, "- [ ] Shopping"), settings: ALL, now: NOW });
        const drawer = await openDrawer(h, "Shopping");
        const toggle = h.$(".qx-collapse-toggle", drawer)!;
        if (toggle.getAttribute("aria-expanded") === "false") await h.click(toggle);
        const input = h.$('[data-focus-key="sub-add"]', drawer) as HTMLInputElement;
        await h.type(input, "Milk");
        await h.press("Enter", {}, input);
        expect(tasksOf(h, "Errands")).toEqual(["- [ ] Shopping", "  - [ ] Milk"]);
      });

      // @tg: verifies:: [[openspec:task-operations#List defaults apply to new top-level tasks only#Line written in the file]]
      it("shows Post office typed into Errands.md without #out and leaves the file alone", async () => {
        const content = `${DEFAULTS}# Errands\n\n- [ ] Post office\n`;
        const h = await setup({ files: errands(DEFAULTS), settings: ALL, now: NOW });
        await h.vault.externalModify(`${TASKS}/Errands.md`, content);
        await h.advance(250);
        expect(h.$$(".qx-task-tag", h.row("Post office"))).toHaveLength(0);
        expect(h.store.lists.find((l) => l.name === "Errands")!.tasks[0].tags).toEqual([]);
        await h.advance(1000);
        expect(h.file("Errands")).toBe(content);
      });

      // @tg: verifies:: [[openspec:task-operations#List defaults apply to new top-level tasks only#Next occurrence keeps the copied values]]
      it("creates the next occurrence of Water plants without #out", async () => {
        const h = await setup({ files: errands("---\ndefault-tags: [out]\n---\n", "- [ ] Water plants 📅 2026-12-18 🔁 every week"), settings: ALL, now: NOW });
        await h.click(h.$(".qx-circle", h.row("Water plants"))!);
        expect(tasksOf(h, "Errands")).toEqual(["- [x] Water plants 📅 2026-12-18 🔁 every week ✅ 2026-12-18", "- [ ] Water plants 📅 2026-12-25 🔁 every week"]);
      });

      // @tg: verifies:: [[openspec:task-operations#List defaults apply to new top-level tasks only#Changing the defaults keeps existing tasks]]
      it("leaves - [ ] Buy stamps unchanged when the default tag #out is applied", async () => {
        const h = await setup({ files: { Errands: "- [ ] Buy stamps" }, settings: ALL, now: NOW });
        await h.contextmenu(h.$('.qx-rail-lists [data-rail-key="lists:list:Errands"]')!);
        await h.chooseMenu("Edit list");
        await h.type(h.modal.contentEl.querySelector(".qx-appear-default-tags") as HTMLInputElement, "#out");
        await h.click(h.button("Apply", h.modal.contentEl));
        expect(h.file("Errands")).toBe("---\ndefault-tags: [out]\n---\n# Errands\n\n- [ ] Buy stamps\n");
      });
    });
  });

  describe("next occurrence keeps goals", () => {
    const NOW19 = "2026-12-19T10:00";

    // @tg: verifies:: [[openspec:task-operations#Next occurrence keeps goals#Copy keeps the goal]]
    it("keeps the task's goal links on the copy", async () => {
      const h = await setup({ now: NOW19, files: { Home: "- [ ] Long run 📅 2026-12-19 🔁 every week [goal::[[Half marathon]]]" }, settings: { defaultSection: "list" } });
      await h.click(h.$(".qx-circle", h.row("Long run"))!);
      expect(h.lines("Home")).toEqual([
        "- [x] Long run 📅 2026-12-19 🔁 every week [goal::[[Half marathon]]] ✅ 2026-12-19",
        "- [ ] Long run 📅 2026-12-26 🔁 every week [goal::[[Half marathon]]]",
      ]);
    });

    // @tg: verifies:: [[openspec:task-operations#Next occurrence keeps goals#Copy keeps a subtask's goal]]
    it("keeps the goal links of the subtasks on the copy", async () => {
      const h = await setup({ now: NOW19, files: { Home: "- [ ] Weekly review 📅 2026-12-19 🔁 every week\n  - [ ] Update roadmap [goal::[[Ship v2]]]" }, settings: { defaultSection: "list" } });
      await h.click(h.$(".qx-circle", h.row("Weekly review"))!);
      const lines = h.lines("Home");
      const copy = lines.indexOf("- [ ] Weekly review 📅 2026-12-26 🔁 every week");
      expect(copy).toBeGreaterThan(0);
      expect(lines[copy + 1]).toBe("  - [ ] Update roadmap [goal::[[Ship v2]]]");
    });
  });

  describe("undo of goal changes", () => {
    // @tg: verifies:: [[openspec:task-operations#Undo of goal changes#Undo "Reached"]]
    it("restores the goal note after Reached", async () => {
      const h = await setup({ now: "2027-04-03T10:00", files: { Home: "", "Projects/Goals/Ship v2.md": "---\nperiod: 2027-Q1\n---\n" } });
      await h.click(h.railItem("Goals"));
      await h.click(h.button("Reached", h.$('.qx-goal-card[data-goal="Ship v2"]')!));
      expect(h.store.goals[0].state).toBe("reached");
      await h.click(h.$(".qx-header .qx-undo-btn")!);
      expect(h.vault.text("Projects/Goals/Ship v2.md")).toBe("---\nperiod: 2027-Q1\n---\n");
      expect(h.store.goals[0].state).toBe("active");
    });

    // @tg: verifies:: [[openspec:task-operations#Undo of goal changes#Undo "Extend"]]
    it("restores the period after Extend", async () => {
      const h = await setup({ now: "2027-04-03T10:00", files: { Home: "", "Projects/Goals/Ship v2.md": "---\nperiod: 2027-Q1\n---\n" } });
      await h.click(h.railItem("Goals"));
      await h.click(h.button("Extend", h.$('.qx-goal-card[data-goal="Ship v2"]')!));
      expect(h.vault.text("Projects/Goals/Ship v2.md")).toBe("---\nperiod: 2027-Q2\n---\n");
      await h.ctx.doUndo();
      await settle();
      expect(h.vault.text("Projects/Goals/Ship v2.md")).toBe("---\nperiod: 2027-Q1\n---\n");
    });
  });

  describe("batch goal action", () => {
    const GOAL = { "Projects/Goals/Ship v2.md": "" };
    async function linkInBatch(h: import("./harness").Harness, titles: string[]) {
      await h.click(h.button("Batch"));
      for (const t of titles) await h.click(line(h.row(t)));
      await h.change(h.$(".qx-batchbar .qx-batch-goal") as HTMLSelectElement, "Ship v2");
    }

    // @tg: verifies:: [[openspec:task-operations#Batch goal action#Link three tasks]]
    // @tg: verifies:: [[openspec:task-operations#Batch goal action#Undo]]
    it("links the selected tasks to the goal, skipping those that name it, as one undo step", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b [goal::[[Ship v2]]]\n- [ ] c #x 📅 2026-12-20", ...GOAL }, settings: { defaultSection: "list" } });
      await linkInBatch(h, ["a", "b", "c"]);
      expect(h.lines("Home")).toEqual(["- [ ] a [goal::[[Ship v2]]]", "- [ ] b [goal::[[Ship v2]]]", "- [ ] c #x 📅 2026-12-20 [goal::[[Ship v2]]]"]);
      expect(h.notices.at(-1)).toBe('Linked 2 tasks to "Ship v2"');
      expect(h.ctx.batchMode).toBe(true);
      expect((h.$(".qx-batchbar .qx-batch-goal") as HTMLSelectElement).value).toBe("");
      await h.ctx.doUndo();
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b [goal::[[Ship v2]]]", "- [ ] c #x 📅 2026-12-20"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Batch goal action#Tasks from several lists]]
    it("changes the files of several lists and undoes both in one step", async () => {
      const h = await setup({ files: { Work: "- [ ] w 📅 2026-12-05", Home: "- [ ] x 📅 2026-12-05", ...GOAL } });
      await linkInBatch(h, ["w", "x"]);
      expect(h.lines("Work")).toEqual(["- [ ] w 📅 2026-12-05 [goal::[[Ship v2]]]"]);
      expect(h.lines("Home")).toEqual(["- [ ] x 📅 2026-12-05 [goal::[[Ship v2]]]"]);
      await h.ctx.doUndo();
      await settle();
      expect(h.lines("Work")).toEqual(["- [ ] w 📅 2026-12-05"]);
      expect(h.lines("Home")).toEqual(["- [ ] x 📅 2026-12-05"]);
    });
  });
});

describe("fit my day: task operations", () => {
  const DAY = "2026-12-21";
  const fit = async (h: Harness) => {
    await h.click(h.railItem("Schedule"));
    await h.click(h.$(".qx-fit-btn")!);
  };
  const block = (h: Harness, title: string) => h.$$(".qx-tl-block").find((b) => text(b.querySelector(".qx-tl-title")) === title)!;

  describe("applying a proposed timetable", () => {
    // @tg: verifies:: [[openspec:task-operations#Applying a proposed timetable#Apply writes times and markers]]
    it("writes each block's time with the marker and notices how many", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-21 [important::yes]\n- [ ] Standup 📅 2026-12-21 ⏰ 09:30\n- [ ] b 📅 2026-12-21" },
        now: `${DAY}T08:40`,
      });
      await fit(h);
      expect(h.$$(".qx-tl-block").map((b) => text(b.querySelector(".qx-tl-time")))).toEqual(["09:00–09:30", "10:10–10:40"]);
      await h.click(h.$(".qx-fit-apply")!);
      expect(h.lines("Home")).toEqual([
        "- [ ] a 📅 2026-12-21 ⏰ 09:00 [important::yes] [proposed::yes]",
        "- [ ] Standup 📅 2026-12-21 ⏰ 09:30",
        "- [ ] b 📅 2026-12-21 ⏰ 10:10 [proposed::yes]",
      ]);
      expect(h.notices.at(-1)).toBe("Scheduled 2 tasks");
      expect(h.$(".qx-fit-bar")).toBeNull();
      expect(h.$$(".qx-tl-block")).toHaveLength(0);
      expect(h.$$(".qx-tl-event.is-proposed")).toHaveLength(2);
    });

    // @tg: verifies:: [[openspec:task-operations#Applying a proposed timetable#One undo step]]
    it("undoes the whole timetable in one step", async () => {
      const home = "- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21\n- [ ] c 📅 2026-12-21";
      const work = "- [ ] d 📅 2026-12-21 [order::2]\n- [ ] e 📅 2026-12-21 [postponed::1]";
      const h = await setup({ files: { Home: home, Work: work }, now: `${DAY}T08:40` });
      await fit(h);
      await h.click(h.$(".qx-fit-apply")!);
      expect(h.lines("Work")).toEqual(["- [ ] d 📅 2026-12-21 ⏰ 11:00 [proposed::yes] [order::2]", "- [ ] e 📅 2026-12-21 ⏰ 11:40 [proposed::yes] [postponed::1]"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(home.split("\n"));
      expect(h.lines("Work")).toEqual(work.split("\n"));
      expect(h.notices.at(-1)).toBe("Undone: fit my day (5 tasks)");
    });

    // @tg: verifies:: [[openspec:task-operations#Applying a proposed timetable#Overdue task keeps its date]]
    it("keeps the date of an overdue task", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-18" }, now: `${DAY}T08:40`, settings: { autoPostpone: false } });
      await fit(h);
      await h.click(h.$(".qx-fit-apply")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-18 ⏰ 09:00 [proposed::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Applying a proposed timetable#Re-fit removes a time that no longer fits]]
    it("removes the proposed time of a task taken out of the proposal", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]\n- [ ] b 📅 2026-12-21" }, now: `${DAY}T08:40` });
      await fit(h);
      expect(text(h.$(".qx-fit-btn"))).toBe("Re-fit from now");
      await h.click(block(h, "a").querySelector(".qx-tl-block-remove")!);
      await h.click(h.$(".qx-fit-apply")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-21", "- [ ] b 📅 2026-12-21 ⏰ 09:00 [proposed::yes]"]);
      expect(h.notices.at(-1)).toBe("Scheduled 1 task");
    });

    // @tg: verifies:: [[openspec:task-operations#Applying a proposed timetable#Blocked task loses its proposed time]]
    it("removes the proposed time of a blocked task", async () => {
      const h = await setup({
        files: { Work: "- [ ] a 📅 2026-12-21 ^a1\n- [ ] b 📅 2026-12-21 ⏰ 10:10 [proposed::yes] [blockedBy::[[Work#^a1]]]" },
        now: `${DAY}T08:40`,
      });
      await fit(h);
      expect(text(h.$(".qx-fit-btn"))).toBe("Re-fit from now");
      await h.click(h.$(".qx-fit-apply")!);
      expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-21 ⏰ 09:00 [proposed::yes] ^a1", "- [ ] b 📅 2026-12-21 [blockedBy::[[Work#^a1]]]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Applying a proposed timetable]]
    it("removes the proposed time of a task that no longer fits", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]\n- [ ] b 📅 2026-12-21" }, now: `${DAY}T17:20` });
      await fit(h);
      await h.click(h.$(".qx-fit-apply")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-21 ⏰ 17:20 [proposed::yes]", "- [ ] b 📅 2026-12-21"]);
    });
  });

  describe("proposed times belong to their day", () => {
    const PROPOSED = "- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]";

    // @tg: verifies:: [[openspec:task-operations#Proposed times belong to their day#Tomorrow drops the proposed time]]
    it("drops a proposed time when the task menu moves the task to tomorrow", async () => {
      const h = await setup({ files: { Home: PROPOSED }, now: `${DAY}T08:00`, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Move to tomorrow");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-22 [postponed::1]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Proposed times belong to their day#Chosen time survives a reschedule]]
    it("keeps a chosen time when the task menu moves the task to tomorrow", async () => {
      const h = await setup({ files: { Home: "- [ ] b 📅 2026-12-21 ⏰ 15:00" }, now: `${DAY}T08:00`, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("b")));
      await h.chooseMenu("Move to tomorrow");
      expect(h.lines("Home")).toEqual(["- [ ] b 📅 2026-12-22 ⏰ 15:00 [postponed::1]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Proposed times belong to their day]]
    it("drops a proposed time on a batch reschedule", async () => {
      const h = await setup({ files: { Home: PROPOSED }, now: `${DAY}T08:00`, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(h.button("Tomorrow", h.$(".qx-batchbar")!));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-22 [postponed::1]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Proposed times belong to their day]]
    it("drops a proposed time when the date is changed in the drawer", async () => {
      const h = await setup({ files: { Home: PROPOSED }, now: `${DAY}T08:00`, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "2026-12-24");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-24 [postponed::3]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Proposed times belong to their day#Editing the time makes it the user's]]
    it("removes the marker when the time is changed in the drawer", async () => {
      const h = await setup({ files: { Home: PROPOSED }, now: `${DAY}T08:00`, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=time]") as HTMLInputElement, "11:00");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-21 ⏰ 11:00"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Proposed times belong to their day#Drop on an hour slot]]
    it("keeps the time of a drop on an hour slot and removes the marker", async () => {
      const h = await setup({ files: { Home: PROPOSED }, now: `${DAY}T08:00`, settings: { defaultSection: "schedule" } });
      const dt = dragData();
      fire(h.$(".qx-tl-event")!, "dragstart", dt);
      await h.click(h.byText(".qx-header button", "›"));
      const slot = h.$$(".qx-tl-row").find((r) => text(r.querySelector(".qx-tl-label")) === "14:00")!.querySelector(".qx-tl-slot")!;
      fire(slot, "dragover", dt);
      fire(slot, "drop", dt);
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-22 ⏰ 14:00 [postponed::1]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Proposed times belong to their day#Clearing the time]]
    it("removes the marker with the time when the time is cleared", async () => {
      const h = await setup({ files: { Home: PROPOSED }, now: `${DAY}T08:00`, settings: { defaultSection: "all" } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=time]") as HTMLInputElement, "");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-21"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Proposed times belong to their day#Completing keeps the time]]
    it("keeps the time and the marker when the task is completed and reopened", async () => {
      const h = await setup({ files: { Home: PROPOSED }, now: `${DAY}T08:00`, settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes] ✅ 2026-12-21"]);
      await h.click(h.$(".qx-done-head")!);
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Home")).toEqual([PROPOSED]);
    });
  });
});

describe("deadlines", () => {
  const ALL = { defaultSection: "all" as const, sortMode: "time" as const, autoPostpone: false };

  describe("deadline-only tasks", () => {
    // @tg: verifies:: [[openspec:task-operations#Deadline-only tasks#Sorted by the deadline]]
    it("sorts a deadline-only task by its deadline in Date first", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-12\n- [ ] b 🗓️ 2026-12-10\n- [ ] c 📅 2026-12-08 🗓️ 2026-12-20" }, settings: ALL });
      expect(h.titles(h.board)).toEqual(["c", "b", "a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Deadline-only tasks#Today filter]]
    it("shows a deadline-only task due today under the quick filter Today, not a task dated later", async () => {
      const h = await setup({ files: { Home: "- [ ] a 🗓️ 2026-12-18\n- [ ] b 📅 2026-12-20 🗓️ 2026-12-18" }, settings: ALL, now: "2026-12-18T10:00" });
      await h.click(h.byText(".qx-filter-pill", "Today"));
      expect(h.titles(h.board)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Deadline-only tasks#Next week's plan in the weekly report]]
    it("lists a deadline-only task of next week in the weekly report's plan", async () => {
      const h = await setup({ files: { Home: "- [ ] Tax return 🗓️ 2026-12-23" }, settings: { defaultSection: "stats" }, now: "2026-12-18T10:00" });
      await h.click(h.button("Copy weekly report"));
      const report = h.clipboard.text;
      const plan = report.slice(report.indexOf("Next week"));
      expect(plan).toContain("Tax return");
      expect(plan).toContain("2026-12-23");
    });
  });

  describe("rescheduling keeps the deadline", () => {
    // @tg: verifies:: [[openspec:task-operations#Deadlines are never moved by rescheduling#Auto-postpone keeps the deadline]]
    it("moves only the date when auto-postponing", async () => {
      const h = await setup({ files: { Home: "- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11" }, now: "2026-12-10T08:00" });
      expect(h.lines("Home")).toEqual(["- [ ] Report 📅 2026-12-10 🗓️ 2026-12-11 [postponed::2]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Deadlines are never moved by rescheduling#Auto-postpone past the deadline]]
    it("moves the date past the deadline", async () => {
      const h = await setup({ files: { Home: "- [ ] Report 📅 2026-12-10 🗓️ 2026-12-11 [postponed::2]" }, now: "2026-12-14T08:00" });
      expect(h.lines("Home")).toEqual(["- [ ] Report 📅 2026-12-14 🗓️ 2026-12-11 [postponed::6]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Deadlines are never moved by rescheduling#Deadline-only task is not postponed]]
    it("leaves a deadline-only task alone", async () => {
      const h = await setup({ files: { Home: "- [ ] Tax return 🗓️ 2026-12-11" }, now: "2026-12-14T08:00" });
      expect(h.lines("Home")).toEqual(["- [ ] Tax return 🗓️ 2026-12-11"]);
      expect(await h.store.applyAutoPostpone()).toBe(0);
      expect(await h.store.postponeAllOverdue()).toBe(0);
    });

    // @tg: verifies:: [[openspec:task-operations#Deadlines are never moved by rescheduling#Drop on a day keeps the deadline]]
    it("moves only the date on a drop on a day", async () => {
      const h = await setup({ files: { Home: "- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11" }, settings: { defaultSection: "week", autoPostpone: false } });
      await h.click(h.byText(".qx-header button", "›"));
      const card = (label: string) => h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes(label))!;
      await h.drag(h.row("Report"), card("Dec 9"));
      expect(h.lines("Home")).toEqual(["- [ ] Report 📅 2026-12-09 🗓️ 2026-12-11 [postponed::1]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Deadlines are never moved by rescheduling#Editing the deadline keeps the postponed count]]
    it("keeps the postponed count when the deadline is edited", async () => {
      const h = await setup({ files: { Home: "- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11 [postponed::3]" }, settings: ALL });
      await h.click(h.row("Report").querySelector(".qx-task-line")!);
      await h.change(h.$("[data-focus-key=deadline]", h.detail!) as HTMLInputElement, "2026-12-18");
      expect(h.lines("Home")).toEqual(["- [ ] Report 📅 2026-12-08 🗓️ 2026-12-18 [postponed::3]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Deadlines are never moved by rescheduling]]
    it("moves only the date with the batch actions", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-08 🗓️ 2026-12-11\n- [ ] b 🗓️ 2026-12-31" }, settings: ALL });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(line(h.row("b")));
      await h.click(h.button("Tomorrow", h.$(".qx-batchbar")!));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06 🗓️ 2026-12-11", "- [ ] b 📅 2026-12-06 🗓️ 2026-12-31"]);
    });
  });

  describe("planning a deadline-only task", () => {
    // @tg: verifies:: [[openspec:task-operations#Planning a deadline-only task#Drop a deadline-only task on a day]]
    it("gives a deadline-only task dropped on a day that date", async () => {
      const h = await setup({ files: { Home: "- [ ] Tax return 🗓️ 2026-12-11" }, settings: { defaultSection: "week", autoPostpone: false } });
      await h.click(h.byText(".qx-header button", "›"));
      const card = (label: string) => h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes(label))!;
      const titles = (label: string) => [...card(label).querySelectorAll(".qx-day-card-body > .qx-task .qx-title-text")].map(text);
      expect(titles("Dec 11")).toEqual(["Tax return"]);
      await h.drag(h.row("Tax return"), card("Dec 9"));
      expect(h.lines("Home")).toEqual(["- [ ] Tax return 📅 2026-12-09 🗓️ 2026-12-11"]);
      expect(titles("Dec 9")).toEqual(["Tax return"]);
      expect(titles("Dec 11")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-operations#Planning a deadline-only task#Tomorrow from the menu]]
    it("gives it tomorrow from the menu, without a postponed field", async () => {
      const h = await setup({ files: { Home: "- [ ] Tax return 🗓️ 2026-12-15" }, settings: { defaultSection: "all" }, now: "2026-12-18T10:00" });
      await h.contextmenu(line(h.row("Tax return")));
      await h.chooseMenu("Move to tomorrow");
      expect(h.lines("Home")).toEqual(["- [ ] Tax return 📅 2026-12-19 🗓️ 2026-12-15"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Planning a deadline-only task#Drop on an hour slot]]
    it("gives it the day and time of an hour slot", async () => {
      const h = await setup({ files: { Home: "- [ ] Tax return 🗓️ 2026-12-11" }, settings: { defaultSection: "all", autoPostpone: false } });
      const dt = dragData();
      fire(h.row("Tax return"), "dragstart", dt);
      await h.click(h.railItem("Schedule"));
      for (let i = 0; i < 4; i++) await h.click(h.byText(".qx-header button", "›"));
      const slot = h.$$(".qx-tl-row").find((r) => text(r.querySelector(".qx-tl-label")) === "10:00")!.querySelector(".qx-tl-slot")!;
      fire(slot, "dragover", dt);
      fire(slot, "drop", dt);
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] Tax return 📅 2026-12-09 🗓️ 2026-12-11 ⏰ 10:00"]);
    });
  });

  describe("overdue by deadline", () => {
    // @tg: verifies:: [[openspec:task-operations#Overdue by deadline#Postponed filter with a passed deadline]]
    it("shows a task whose deadline passed under Postponed", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-20 🗓️ 2026-12-16\n- [ ] b 📅 2026-12-20 🗓️ 2026-12-22" }, settings: ALL, now: "2026-12-18T10:00" });
      await h.click(h.byText(".qx-filter-pill", "Postponed"));
      expect(h.titles(h.board)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Overdue by deadline#Completed task is not overdue]]
    it("does not show a completed task with a passed deadline", async () => {
      const h = await setup({
        files: { Home: "- [x] a 🗓️ 2026-12-16 ✅ 2026-12-17\n- [ ] b" },
        settings: { ...ALL, hideDoneByView: { tasks: false, plan: false, month: false } },
        now: "2026-12-18T10:00",
      });
      await h.click(h.byText(".qx-filter-pill", "Postponed"));
      expect(h.queryRow("a")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-operations#Overdue by deadline]]
    it("counts a passed deadline under Postponed in the matrix and in Statistics", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-20 🗓️ 2026-12-16\n- [ ] b 📅 2026-12-20" }, settings: { defaultSection: "matrix", autoPostpone: false }, now: "2026-12-18T10:00" });
      await h.click(h.byText(".qx-filter-pill", "Postponed"));
      expect(h.titles(h.$(".qx-quad-card.q4")!)).toEqual(["a"]);
      await h.click(h.railItem("Statistics"));
      expect(h.root.textContent).toContain("1 postponed");
    });
  });

  describe("next occurrence", () => {
    async function completeAndGetNext(task: string, now: string) {
      const h = await setup({ files: { Home: `- [ ] ${task}` }, settings: { defaultSection: "all", autoPostpone: false }, now: `${now}T10:00` });
      await h.click(h.$(".qx-circle", h.row(task.split(" ")[0]))!);
      return h.lines("Home").filter((l) => l.startsWith("- [ ] "));
    }

    // @tg: verifies:: [[openspec:task-operations#Deadline of the next occurrence#Date and deadline move together]]
    it("moves the deadline with the date", async () => {
      expect(await completeAndGetNext("Report 📅 2026-12-08 🗓️ 2026-12-11 🔁 every week", "2026-12-08")).toEqual(["- [ ] Report 📅 2026-12-15 🗓️ 2026-12-18 🔁 every week"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Deadline of the next occurrence#Distance is kept after postponing]]
    it("keeps the distance of the completed task", async () => {
      expect(await completeAndGetNext("Report 📅 2026-12-10 🗓️ 2026-12-11 🔁 every week [postponed::2]", "2026-12-10")).toEqual([
        "- [ ] Report 📅 2026-12-17 🗓️ 2026-12-18 🔁 every week",
      ]);
    });

    // @tg: verifies:: [[openspec:task-operations#Deadline of the next occurrence#Repeating deadline-only task]]
    it("repeats a deadline-only task from its deadline", async () => {
      expect(await completeAndGetNext("Rent 🗓️ 2026-12-31 🔁 every month", "2026-12-09")).toEqual(["- [ ] Rent 🗓️ 2027-01-31 🔁 every month"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Deadline of the next occurrence]]
    it("creates no second copy when the next deadline-only occurrence exists", async () => {
      const h = await setup({ files: { Home: "- [ ] Rent 🗓️ 2026-12-31 🔁 every month\n- [ ] Rent 🗓️ 2027-01-31 🔁 every month" }, settings: { defaultSection: "all" }, now: "2026-12-09T10:00" });
      await h.click(h.$(".qx-circle", h.row("Rent"))!);
      expect(h.lines("Home").filter((l) => l.startsWith("- [ ] "))).toEqual(["- [ ] Rent 🗓️ 2027-01-31 🔁 every month"]);
    });
  });
});

describe("task operations: undo notice on touch devices", () => {
  const X = 200;
  const swipeRight = (h: Harness, row: HTMLElement) => h.swipe(line(row), [{ x: X, y: 100 }, { x: X + 100, y: 100 }]);
  const undoButton = (h: Harness) => h.undoNotice!.messageEl.querySelector<HTMLElement>(".qx-undo-notice-btn")!;
  const noticeText = (h: Harness) => text(h.undoNotice!.messageEl.querySelector(".qx-undo-notice-text"));

  // @tg: verifies:: [[openspec:task-operations#Undo notice on touch devices#Undo a swiped completion]]
  it("names a swiped completion and reopens the task from its Undo button", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
    await swipeRight(h, h.row("a"));
    expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-05 ✅ 2026-12-05"]);
    expect(noticeText(h)).toBe('Complete "a"');
    expect(text(undoButton(h))).toBe("Undo");
    expect(h.undoNotice!.duration).toBe(6000);
    const notice = h.undoNotice!;
    await h.click(undoButton(h));
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
    expect(notice.hidden).toBe(true);
    expect(h.undoNotice).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-operations#Undo notice on touch devices#Undo a deletion from the menu]]
  it("brings back a task deleted from the long-press menu", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, coarse: true });
    await h.touch(line(h.row("a")), { x: X, y: 100 }, { x: X, y: 100 }, 500);
    await h.chooseMenu("Delete");
    expect(h.lines("Home")).toEqual(["- [ ] b 📅 2026-12-05"]);
    expect(noticeText(h)).toBe("Deleted");
    await h.click(undoButton(h));
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-05"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Undo notice on touch devices#Notice after a batch action]]
  it("gives three tasks their earlier dates back after Tomorrow in the batch bar", async () => {
    const files = { Home: "- [ ] a\n- [ ] b 📅 2026-12-09\n- [ ] c 📅 2026-12-05" };
    const h = await setup({ files, coarse: true, settings: { defaultSection: "all" } });
    await h.click(h.button("Batch"));
    for (const t of ["a", "b", "c"]) await h.click(line(h.row(t)));
    await h.click(h.button("Tomorrow", h.$(".qx-batchbar")!));
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06", "- [ ] b 📅 2026-12-06", "- [ ] c 📅 2026-12-06 [postponed::1]"]);
    // one notice: the batch bar's message, with "Undo"
    expect(noticeText(h)).toBe("Moved 3 tasks to tomorrow");
    expect(h.notices.filter((n) => n.startsWith("Moved 3 tasks"))).toHaveLength(1);
    await h.click(undoButton(h));
    expect(h.lines("Home")).toEqual(files.Home.split("\n"));
  });

  // @tg: verifies:: [[openspec:task-operations#Undo notice on touch devices#Notice goes away]]
  it("shows the notice for 6 seconds, and the header's Undo still undoes the completion", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
    await h.click(h.$(".qx-circle", h.row("a"))!);
    expect(h.undoNotice!.duration).toBe(6000);
    h.undoNotice!.hide(); // Obsidian hides it after its duration
    await h.click(h.$(".qx-header .qx-mobile-more-btn, .qx-header .qx-more-btn")!);
    await h.chooseMenu('Undo: complete "a"');
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Undo notice on touch devices#Newer notice replaces the older]]
  it("replaces the notice of a completion by that of the next one, whose Undo reopens only that task", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, coarse: true });
    await h.click(h.$(".qx-circle", h.row("a"))!);
    const first = h.undoNotice!;
    await h.click(h.$(".qx-circle", h.row("b"))!);
    expect(first.hidden).toBe(true);
    expect(noticeText(h)).toBe('Complete "b"');
    await h.click(undoButton(h));
    expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-05 ✅ 2026-12-05", "- [ ] b 📅 2026-12-05"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Undo notice on touch devices#No change, no notice]]
  it("shows no undo notice when Move to today changes nothing", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, coarse: true });
    await h.touch(line(h.row("a")), { x: X, y: 100 }, { x: X, y: 100 }, 500);
    await h.chooseMenu("Move to today");
    expect(h.undoNotice).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-operations#Undo notice on touch devices#Desktop shows no undo notice]]
  it("shows no undo notice with a fine pointer", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
    await h.click(h.$(".qx-circle", h.row("a"))!);
    expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-05 ✅ 2026-12-05"]);
    expect(h.undoNotice).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-operations#Undo notice on touch devices]]
  it("shows it after fail, reschedule and move from the task menu", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c 📅 2026-12-05", Work: "" }, coarse: true, settings: { defaultSection: "all" } });
    const menu = async (title: string, ...path: string[]) => {
      await h.touch(line(h.row(title)), { x: X, y: 100 }, { x: X, y: 100 }, 500);
      await h.chooseMenu(...path);
    };
    const labels: string[] = [];
    const take = () => {
      labels.push(noticeText(h));
      h.undoNotice!.hide();
    };
    await menu("a", "Mark failed");
    take();
    await menu("b", "Move to tomorrow");
    take();
    await h.touch(line(h.row("c")), { x: X, y: 100 }, { x: X, y: 100 }, 500);
    await h.chooseMoveToList("Work");
    take();
    expect(labels).toEqual(['Mark "a" as failed', 'Reschedule "b"', 'Move "c" to "Work"']);
  });
});
