// @vitest-environment jsdom
// UI tests for openspec/specs/task-operations/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .sx-task-line")!;

/** Fill in and submit the "New task" dialog */
async function addViaDialog(h: Harness, title: string, fields: { start?: string; due?: string; list?: string } = {}) {
  await h.click(h.$(".sx-header-add")!);
  const m = h.modal.contentEl;
  const dates = m.querySelectorAll<HTMLInputElement>("input[type=date]");
  if (fields.start !== undefined) await h.change(dates[0], fields.start);
  if (fields.due !== undefined) await h.change(dates[1], fields.due);
  if (fields.list !== undefined) await h.change(m.querySelector(".sx-field-list") as HTMLSelectElement, fields.list);
  await h.type(m.querySelector(".sx-add-title-inp") as HTMLInputElement, title);
  await h.click(h.button("Create task", m));
}

async function openDrawer(h: Harness, title: string) {
  await h.click(line(h.row(title)));
  return h.detail!;
}

describe("task-operations", () => {
  describe("adding a task", () => {
    // @tg: verifies:: [[openspec:task-operations#Adding a task#Parsed values win]]
    it("prefers the date parsed from the text over the dialog's date", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "list" } });
      await addViaDialog(h, "Call Anna tomorrow", { due: "2026-12-10" });
      expect(h.lines("Home")).toEqual(["- [ ] Call Anna 📅 2026-12-06"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Adding a task#Start after date]]
    it("swaps a start date that is later than the date", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "list" } });
      await addViaDialog(h, "Trip", { start: "2026-12-10", due: "2026-12-08" });
      expect(h.lines("Home")).toEqual(["- [ ] Trip 🛫 2026-12-08 📅 2026-12-10"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Adding a task]]
    it("appends the task to the end of the chosen list or the parent's subtasks, combining tags", async () => {
      const h = await setup({ files: { Home: "- [ ] first #a", Work: "" }, settings: { defaultSection: "list" } });
      await h.click(h.$(".sx-header-add")!);
      const m = h.modal.contentEl;
      await h.change(m.querySelector(".sx-field-list") as HTMLSelectElement, "Home");
      await h.change(m.querySelector(".sx-add-tag-inp") as HTMLInputElement, "#dialog");
      await h.type(m.querySelector(".sx-add-title-inp") as HTMLInputElement, "second #parsed");
      await h.click(h.button("Create task", m));
      expect(h.lines("Home")).toEqual(["- [ ] first #a", "- [ ] second #dialog #parsed"]);

      const drawer = await openDrawer(h, "first");
      const sub = drawer.querySelector(".sx-sub-add") as HTMLInputElement;
      sub.value = "child !!";
      await h.press("Enter", {}, sub);
      expect(h.lines("Home")).toEqual(["- [ ] first #a", "  - [ ] child [important::yes] [urgent::yes]", "- [ ] second #dialog #parsed"]);
    });
  });

  describe("editing a task", () => {
    // @tg: verifies:: [[openspec:task-operations#Editing a task#Empty title]]
    it("keeps the previous title when the title is cleared", async () => {
      const h = await setup({ files: { Home: "- [ ] keep me" }, settings: { defaultSection: "list" } });
      const drawer = await openDrawer(h, "keep me");
      const title = drawer.querySelector(".sx-detail-title") as HTMLTextAreaElement;
      title.focus();
      await h.change(title, "");
      await h.blur(title);
      expect(h.lines("Home")).toEqual(["- [ ] keep me"]);
      expect((h.$(".sx-detail-title") as HTMLTextAreaElement).value).toBe("keep me");
    });

    // @tg: verifies:: [[openspec:task-operations#Editing a task]]
    it("saves title, note, dates, time, repeat, priority and tags to the list file", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
      await openDrawer(h, "a");
      const d = () => h.detail!;
      await h.change(d().querySelector(".sx-detail-title") as HTMLTextAreaElement, "renamed");
      await h.change(d().querySelector("input[data-focus-key=due]") as HTMLInputElement, "2026-12-09");
      await h.change(d().querySelector("input[data-focus-key=time]") as HTMLInputElement, "08:15");
      await h.change(d().querySelector(".sx-field-repeat") as HTMLSelectElement, "every month");
      await h.click(h.byText(".sx-pri-pill", "Urgent", d()));
      const tag = d().querySelector(".sx-tag-input") as HTMLInputElement;
      tag.value = "#home";
      await h.press("Enter", {}, tag);
      const note = d().querySelector(".sx-detail-note") as HTMLTextAreaElement;
      note.focus();
      await h.type(note, "details");
      await h.blur(note);
      expect(h.lines("Home")).toEqual(["- [ ] renamed #home 📅 2026-12-09 ⏰ 08:15 🔁 every month [urgent::yes]", "  > details"]);
    });
  });

  describe("completing, failing and reopening", () => {
    // @tg: verifies:: [[openspec:task-operations#Completing, failing and reopening#Complete a task]]
    it("marks the task done with today's completion date", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
      await h.click(h.$(".sx-circle", h.row("a"))!);
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Completing, failing and reopening#Reopen a failed task]]
    it("reopens a failed task and removes its date", async () => {
      const h = await setup({ files: { Home: "- [-] a ❌ 2026-12-05" }, settings: { defaultSection: "list", hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".sx-done-head")!);
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Reopen");
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Completing, failing and reopening]]
    it("marks an open task as failed with today's date", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Mark failed");
      expect(h.lines("Home")).toEqual(["- [-] a ❌ 2026-12-05"]);
    });
  });

  describe("next occurrence of repeating tasks", () => {
    // @tg: verifies:: [[openspec:task-operations#Next occurrence of repeating tasks#Complete a weekly task]]
    it("inserts the next open occurrence right after the completed task", async () => {
      const h = await setup({ files: { Home: "- [ ] Review 📅 2026-12-05 🔁 every week\n- [ ] other" }, settings: { defaultSection: "list" } });
      await h.click(h.$(".sx-circle", h.row("Review"))!);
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
        settings: { defaultSection: "list", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.$(".sx-circle", h.row("Review"))!);
      await h.click(h.$(".sx-done-head")!);
      const doneRow = h.$$(".sx-done-group .sx-task")[0];
      await h.click(h.$(".sx-circle", doneRow)!); // reopen
      expect(h.lines("Home")).toEqual(["- [ ] Review 📅 2026-12-05 🔁 every week", "- [ ] Review 📅 2026-12-12 🔁 every week"]);
      const first = h.$$(".sx-task").find((r) => text(r.querySelector(".sx-task-meta")).includes("Today"))!;
      await h.click(h.$(".sx-circle", first)!); // complete again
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
        settings: { defaultSection: "list", sortMode: "manual" },
      });
      await h.click(h.$(".sx-circle", h.row("Standup"))!);
      await h.click(h.$(".sx-circle", h.row("Water plants"))!);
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
  });

  describe("postponed counter", () => {
    // @tg: verifies:: [[openspec:task-operations#Postponed counter#Move to a later date]]
    it("adds the days between the old and the new date", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [postponed::1]" }, settings: { defaultSection: "list" } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "2026-12-08");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-08 [postponed::4]"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter#Move back to today]]
    it("removes the postponed field when the task moves back to today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-08 [postponed::4]" }, settings: { defaultSection: "list" } });
      const drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "2026-12-05");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter]]
    it("resets the count when the date is removed, but keeps it for an earlier date after today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-10 [postponed::4]\n- [ ] b 📅 2026-12-10 [postponed::4]" }, settings: { defaultSection: "list" } });
      let drawer = await openDrawer(h, "a");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "");
      drawer = await openDrawer(h, "b");
      await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, "2026-12-08");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b 📅 2026-12-08 [postponed::4]"]);
    });
  });

  describe("postponed counter on rescheduling", () => {
    // @tg: verifies:: [[openspec:task-operations#Postponed counter on rescheduling#Reschedule earlier]]
    it("removes the count when a task is dropped on an earlier day", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-10 [postponed::3]" }, settings: { daySpan: 7 } });
      const card = h.$$(".sx-day-card").find((c) => text(c.querySelector(".sx-day-card-title")).includes("Dec 8"))!;
      const source = h.row("a");
      await h.drag(source, card);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-08"]);
      expect(h.notices.at(-1)).toBe("Rescheduled to Tue");
    });

    // @tg: verifies:: [[openspec:task-operations#Postponed counter on rescheduling]]
    it("resets the count of undated tasks in batch reschedules and quick-date buttons", async () => {
      const h = await setup({ files: { Home: "- [ ] a [postponed::2]\n- [ ] b 📅 2026-12-07 [postponed::2]" }, settings: { defaultSection: "list" } });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(h.button("Tomorrow", h.$(".sx-batchbar")!));
      const drawer = await openDrawer(h, "b");
      await h.click(h.button("Tomorrow", drawer));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06", "- [ ] b 📅 2026-12-06"]);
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
      expect(h.$(".sx-undo-btn")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-operations#Automatic postponing of overdue tasks#Setting off]]
    it("keeps overdue dates and shows them as overdue when the setting is off", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-03" }, settings: { autoPostpone: false } });
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-03"]);
      expect(h.$(".sx-meta-due", h.row("a"))!.classList).toContain("is-overdue");
    });
  });

  describe("moving tasks between lists", () => {
    // @tg: verifies:: [[openspec:task-operations#Moving tasks between lists#Drop on a sidebar list]]
    it("moves a task dropped on a sidebar list to the end of that list's file", async () => {
      const h = await setup({ files: { Work: "- [ ] report\n  > note\n  - [ ] draft\n- [ ] other", Home: "- [ ] dishes" }, settings: { defaultSection: "list" } });
      await h.drag(h.row("report"), h.railItem("Home"));
      expect(h.lines("Work")).toEqual(["- [ ] other"]);
      expect(h.lines("Home")).toEqual(["- [ ] dishes", "- [ ] report", "  > note", "  - [ ] draft"]);
      expect(h.notices.at(-1)).toBe('Moved to "Home"');
    });

    // @tg: verifies:: [[openspec:task-operations#Moving tasks between lists]]
    it("moves tasks from the task menu, the drawer's list selector, list sections and kanban columns", async () => {
      const h = await setup({ files: { A: "- [ ] t1\n- [ ] t2\n- [ ] t3\n- [ ] t4", B: "- [ ] b" }, settings: { defaultSection: "list" } });
      await h.contextmenu(line(h.row("t1")));
      await h.chooseMenu("Move to list", "B");
      const drawer = await openDrawer(h, "t2");
      await h.change(drawer.querySelector(".sx-detail-list-select") as HTMLSelectElement, "B");
      await h.drag(h.row("t3"), h.$(".sx-list-section[data-list='B']")!);
      await h.click(h.button("Board"));
      await h.drag(h.row("t4", h.$(".sx-col[data-list='A']")!), h.$(".sx-col[data-list='B']")!);
      expect(h.lines("A")).toEqual([]);
      expect(h.lines("B")).toEqual(["- [ ] b", "- [ ] t1", "- [ ] t2", "- [ ] t3", "- [ ] t4"]);
    });
  });

  describe("manual order within lists", () => {
    // @tg: verifies:: [[openspec:task-operations#Manual order within lists#Reorder within a list]]
    it("places the dropped task before the target row and switches to Manual", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "list", sortMode: "smart" } });
      await h.drag(h.row("c"), h.row("a"));
      expect(h.lines("Home")).toEqual(["- [ ] c", "- [ ] a", "- [ ] b"]);
      expect(h.saved.sortMode).toBe("manual");
      expect(text(h.$(".sx-sort"))).toBe("Manual");
    });

    // @tg: verifies:: [[openspec:task-operations#Manual order within lists]]
    it("moves a task to the end zone, onto rows of other lists, and never onto itself or its subtasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n  - [ ] a1\n- [ ] b", Work: "- [ ] w" }, settings: { defaultSection: "list" } });
      await h.drag(h.row("a"), h.$(".sx-list-section[data-list='Home'] .sx-task-drop-end")!);
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] a", "  - [ ] a1"]);
      await h.drag(h.row("w"), h.row("b"));
      expect(h.lines("Home")).toEqual(["- [ ] w", "- [ ] b", "- [ ] a", "  - [ ] a1"]);
      expect(h.lines("Work")).toEqual([]);
      await h.drag(h.row("a"), h.row("a"));
      await h.click(h.$(".sx-chevron", h.row("a"))!);
      await h.drag(h.row("a"), h.row("a1"));
      expect(h.lines("Home")).toEqual(["- [ ] w", "- [ ] b", "- [ ] a", "  - [ ] a1"]);
    });
  });

  describe("manual order within a day", () => {
    // @tg: verifies:: [[openspec:task-operations#Manual order within a day#Reorder a day]]
    it("numbers the day's open tasks in the new order and shows them so", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-05" } });
      const today = () => h.$(".sx-day-card.is-today .sx-day-card-body")!;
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
      await h.drag(h.row("a"), h.$(".sx-day-card.is-today")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [order::3]", "- [ ] b 📅 2026-12-05 [order::1]"]);
      expect(h.lines("Work")).toEqual(["- [ ] c 📅 2026-12-05 [order::2]"]);
      expect(h.titles(h.$(".sx-day-card.is-today .sx-day-card-body")!)).toEqual(["b", "c", "a"]);
      expect(h.vault.writes.length - writes).toBe(2);

      // In My week, too
      await h.click(h.railItem("My week"));
      const card = h.$(".sx-day-card.is-today")!;
      await h.drag(h.row("a", card), h.row("b", card));
      expect(h.titles(h.$(".sx-day-card.is-today .sx-day-card-body")!)).toEqual(["a", "b", "c"]);
    });
  });

  describe("shared day order and reset", () => {
    // @tg: verifies:: [[openspec:task-operations#Shared day order and reset#Reset the order]]
    it("removes the order fields of the day's tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [order::2]\n- [ ] b 📅 2026-12-05 [order::1]\n- [ ] c 📅 2026-12-06 [order::1]" } });
      const todayCard = h.$(".sx-day-card.is-today")!;
      await h.click(h.$(".sx-reset-order-btn", todayCard)!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] b 📅 2026-12-05", "- [ ] c 📅 2026-12-06 [order::1]"]);
      expect(h.$(".sx-reset-order-btn", h.$(".sx-day-card.is-today")!)).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-operations#Shared day order and reset]]
    it("shares one order value across the days of a multi-day task and enables the menu item only for ordered days", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-05 📅 2026-12-06 [order::1]\n- [ ] x 📅 2026-12-07" } });
      const cards = h.$$(".sx-day-card");
      expect(h.$(".sx-reset-order-btn", cards[1])).not.toBeNull(); // Dec 6 also has the ordered trip
      await h.contextmenu(h.$(".sx-day-card-head", cards[2])!);
      expect(h.menuItem("Reset manual order").disabled).toBe(true);
      await h.contextmenu(h.$(".sx-day-card-head", h.$$(".sx-day-card")[1])!);
      expect(h.menuItem("Reset manual order").disabled).toBe(false);
      await h.chooseMenu("Reset manual order");
      expect(h.lines("Home")[0]).toBe("- [ ] trip 🛫 2026-12-05 📅 2026-12-06");
    });
  });

  describe("deleting tasks", () => {
    // @tg: verifies:: [[openspec:task-operations#Deleting tasks#Delete from the menu]]
    it("removes the task's lines without confirmation", async () => {
      const h = await setup({ files: { Home: "- [ ] keep\n- [ ] gone\n  > note\n  - [ ] sub\n- [ ] keep too" }, settings: { defaultSection: "list" } });
      await h.contextmenu(line(h.row("gone")));
      await h.chooseMenu("Delete");
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Home")).toEqual(["- [ ] keep", "- [ ] keep too"]);
    });

    // @tg: verifies:: [[openspec:task-operations#Deleting tasks]]
    it("shows a Deleted notice and can be undone", async () => {
      const h = await setup({ files: { Home: "- [ ] gone" }, settings: { defaultSection: "list" } });
      await h.contextmenu(line(h.row("gone")));
      await h.chooseMenu("Delete");
      expect(h.notices.at(-1)).toBe("Deleted");
      await h.click(h.$(".sx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] gone"]);
    });
  });

  describe("batch actions", () => {
    // Fails on the current implementation: BatchBar clears batch mode only after the store has
    // already triggered the re-render, so the batch bar and "Exit batch" stay visible.
    // @tg: verifies:: [[openspec:task-operations#Batch actions#Batch reschedule]]
    it("reschedules all selected tasks to tomorrow, reports it and ends batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b 📅 2026-12-09\n- [ ] c 📅 2026-12-05" }, settings: { defaultSection: "list" } });
      await h.click(h.button("Batch"));
      for (const t of ["a", "b", "c"]) await h.click(line(h.row(t)));
      await h.click(h.button("Tomorrow", h.$(".sx-batchbar")!));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06", "- [ ] b 📅 2026-12-06", "- [ ] c 📅 2026-12-06 [postponed::1]"]);
      expect(h.notices.at(-1)).toBe("Moved 3 tasks to tomorrow");
      expect(h.$(".sx-batchbar")).toBeNull();
      expect(text(h.button(/Batch/))).toBe("Batch");
    });

    // @tg: verifies:: [[openspec:task-operations#Batch actions]]
    it("completes open tasks only (spawning repeats), moves skipping tasks already there, and deletes", async () => {
      const h = await setup({
        files: { A: "- [ ] a1 📅 2026-12-05 🔁 every day\n- [ ] a2\n- [ ] a3", B: "- [ ] b1" },
        settings: { defaultSection: "list", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      const batch = async (titles: string[], action: () => Promise<void>) => {
        // The header may still (wrongly) show "Exit batch" after an action, see the test above;
        // either button turns batch mode on here.
        await h.click(h.button(/^(Batch|Exit batch)$/));
        expect(h.$(".sx-batchbar")).not.toBeNull();
        for (const t of titles) await h.click(line(h.row(t)));
        await action();
      };
      await batch(["a1", "a2"], () => h.click(h.button("Complete", h.$(".sx-batchbar")!)));
      expect(h.notices.at(-1)).toBe("Completed 2 tasks");
      expect(h.lines("A")).toEqual(["- [x] a1 📅 2026-12-05 🔁 every day ✅ 2026-12-05", "- [ ] a1 📅 2026-12-06 🔁 every day", "- [x] a2 ✅ 2026-12-05", "- [ ] a3"]);

      await batch(["a3", "b1"], () => h.change(h.$(".sx-batchbar select") as HTMLSelectElement, "B"));
      expect(h.notices.at(-1)).toBe('Moved 1 task to "B"');
      expect(h.lines("B")).toEqual(["- [ ] b1", "- [ ] a3"]);

      await batch(["b1", "a3"], () => h.click(h.button("Delete", h.$(".sx-batchbar")!)));
      expect(h.notices.at(-1)).toBe("Deleted 2 tasks");
      expect(h.lines("B")).toEqual([]);
      await h.click(h.$(".sx-undo-btn")!);
      expect(h.lines("B")).toEqual(["- [ ] b1", "- [ ] a3"]);
    });
  });

  describe("undo", () => {
    // @tg: verifies:: [[openspec:task-operations#Undo#Batch undo]]
    it("restores both list files of a batch delete in one step", async () => {
      const h = await setup({ files: { A: "- [ ] a1\n- [ ] a2", B: "- [ ] b1" }, settings: { defaultSection: "list" } });
      const before = { A: h.file("A"), B: h.file("B") };
      await h.click(h.button("Batch"));
      for (const t of ["a1", "a2", "b1"]) await h.click(line(h.row(t)));
      await h.click(h.button("Delete", h.$(".sx-batchbar")!));
      expect(h.lines("A")).toEqual([]);
      await h.click(h.$(".sx-undo-btn")!);
      expect({ A: h.file("A"), B: h.file("B") }).toEqual(before);
      expect(h.$(".sx-undo-btn")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-operations#Undo]]
    it("keeps at most 30 steps", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-06" }, settings: { defaultSection: "list" } });
      const drawer = await openDrawer(h, "a");
      const dates = Array.from({ length: 32 }, (_, i) => `2026-12-${String(7 + (i % 20)).padStart(2, "0")}`);
      for (const d of dates) await h.change(drawer.querySelector("input[data-focus-key=due]") as HTMLInputElement, d);
      expect(h.lines("Home")[0]).toContain(`📅 ${dates[31]}`);
      let undos = 0;
      while (h.$(".sx-undo-btn") && undos < 40) {
        await h.click(h.$(".sx-undo-btn")!);
        undos++;
      }
      expect(undos).toBe(30);
      // the two oldest steps are gone: the task keeps the date of the second change
      expect(h.lines("Home")[0]).toContain(`📅 ${dates[1]}`);
    });

  });

  describe("undo access and scope", () => {
    // @tg: verifies:: [[openspec:task-operations#Undo access and scope#Undo a completion]]
    it("reopens a completed task with Ctrl+Z and names the undone step", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
      await h.click(h.$(".sx-circle", h.row("a"))!);
      h.root.focus();
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(h.notices.at(-1)).toBe('Undone: complete "a"');
    });

    // @tg: verifies:: [[openspec:task-operations#Undo access and scope]]
    it("does not record list creation, renaming, deletion or settings changes", async () => {
      const h = await setup({ files: { Home: "", Old: "" }, settings: { defaultSection: "list" } });
      await h.click(h.$(".sx-rail-plus[title='New list']")!);
      await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, "Fresh");
      await h.click(h.button("OK", h.modal.contentEl));
      await h.contextmenu(h.railItem("Home"));
      await h.chooseMenu("Rename list");
      await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, "Family");
      await h.click(h.button("OK", h.modal.contentEl));
      await h.contextmenu(h.railItem("Old"));
      await h.chooseMenu("Delete list");
      await h.click(h.button("Delete", h.modal.contentEl));
      await h.click(h.$(".sx-sort")!);
      expect(h.railLabels(".sx-rail-lists .sx-rail-item").sort()).toEqual(["Family", "Fresh"]);
      expect(h.$(".sx-undo-btn")).toBeNull();
      expect(h.store.canUndo).toBe(false);
    });
  });

  describe("locating a task in its file", () => {
    // @tg: verifies:: [[openspec:task-operations#Locating a task in its file#Open a subtask in its file]]
    it("opens the list file with the cursor on the subtask's line", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] first child\n  - [ ] second child" }, settings: { defaultSection: "list" } });
      await h.click(h.$(".sx-chevron", h.row("parent"))!);
      await h.contextmenu(line(h.row("second child")));
      await h.chooseMenu("Open file");
      const leaf = h.app.workspace.activeLeaf!;
      const view = leaf.view as unknown as { file: { path: string }; editor: { cursor: { line: number } | null; focused: boolean } };
      expect(view.file.path).toBe("Shixu/Tasks/Home.md");
      expect(h.file("Home")!.split("\n")[view.editor.cursor!.line]).toBe("  - [ ] second child");
      expect(view.editor.focused).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-operations#Locating a task in its file]]
    it("falls back to the first line with the same title", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "list" } });
      const path = "Shixu/Tasks/Home.md";
      const cursor = () => (h.app.workspace.activeLeaf!.view as unknown as { editor: { cursor: { line: number } | null } }).editor.cursor;
      // The file changed outside the plugin and has not been re-read yet: "b" is no longer the second task
      h.vault.setSilently(path, "# Home\n\n- [ ] new\n- [ ] other\n- [ ] b\n");
      await h.contextmenu(line(h.row("b")));
      await h.chooseMenu("Open file");
      expect(cursor()!.line).toBe(4);

    });

    // @tg: verifies:: [[openspec:task-operations#Locating a task in its file]]
    it("opens the file without moving the cursor when the task is not found", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "list" } });
      const path = "Shixu/Tasks/Home.md";
      const cursor = () => (h.app.workspace.activeLeaf!.view as unknown as { editor: { cursor: { line: number } | null } }).editor.cursor;
      h.vault.setSilently(path, "# Home\n\n- [ ] x\n- [ ] y\n");
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Open file");
      expect(cursor()).toBeNull();
      expect(h.app.workspace.activeLeaf!.view.file?.path).toBe(path);
    });

  });
});
