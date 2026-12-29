// @vitest-environment jsdom
// UI tests for openspec/specs/inline-add-row/spec.md
import { Platform } from "obsidian";
import { describe, expect, it, vi } from "vitest";
import { Notice } from "../obsidian-stub";
import type { Harness } from "./harness";
import { settle, setup, text } from "./harness";
import { suggestions } from "./helpers";

const ALL = { defaultSection: "all" as const };
const KANBAN = { ...ALL, boardLayout: "kanban" as const };
const section = (h: Harness, list: string) => h.$(`.qx-list-section[data-list='${list}']`)!;
const column = (h: Harness, list: string) => h.$(`.qx-col[data-list='${list}']`)!;
const line = (h: Harness, root: ParentNode = h.root) => h.$("button.qx-addrow", root);
const field = (h: Harness, root: ParentNode = h.root) => h.$(".qx-addrow-input", root) as HTMLInputElement | null;
const chip = (h: Harness, root: ParentNode = h.root) => h.$(".qx-addrow-list", root) as HTMLInputElement | null;
const cards = (h: Harness) => h.$$(".qx-day-card");
const cardFor = (h: Harness, label: string) => cards(h).find((c) => text(c.querySelector(".qx-day-card-title")).includes(label))!;
/** The children of a section body, as task titles, "No tasks", "+ Add task" (the line) and "Completed" */
const bodyItems = (body: Element) =>
  [...body.children].map((el) =>
    el.classList.contains("qx-addrow")
      ? "+ Add task"
      : el.classList.contains("qx-done-group")
        ? "Completed"
        : el.classList.contains("qx-empty")
          ? text(el)
          : text(el.querySelector(":scope > .qx-task-line .qx-title-text"))
  ).filter(Boolean);

async function openField(h: Harness, root: ParentNode) {
  await h.click(line(h, root)!);
  return field(h, root)!;
}

async function add(h: Harness, input: HTMLInputElement, title: string, mods: { shift?: boolean; ctrl?: boolean; alt?: boolean } = {}) {
  await h.type(input, title);
  await h.press("Enter", mods, input);
}

describe("inline add row", () => {
  describe("add task line", () => {
    // @tg: verifies:: [[openspec:inline-add-row#Add task line#Line in a list section]]
    it("shows Add task below the open tasks and above Completed in a list section", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [x] c" }, settings: { ...ALL, hideDoneByView: { tasks: false } } });
      expect(bodyItems(h.$(".qx-list-sec-body", section(h, "Home"))!)).toEqual(["a", "b", "+ Add task", "Completed"]);
      expect(line(h)!.getAttribute("aria-label")).toBe("Add task (Shift+N)");
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line#No field at rest]]
    it("shows the line and no text field in each of five sections", async () => {
      const files = Object.fromEntries(["A", "B", "C", "D", "E"].map((n) => [n, "- [ ] t"]));
      const h = await setup({ files, settings: ALL });
      expect(h.$$(".qx-list-section").map((s) => text(line(h, s)))).toEqual(Array(5).fill("Add task"));
      expect(h.$$("input.qx-addrow-input")).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line#Empty card]]
    it("shows only the line, without No tasks, in the section of a list without tasks", async () => {
      const h = await setup({ files: { Home: "", Work: "- [ ] w" }, settings: ALL });
      expect(bodyItems(h.$(".qx-list-sec-body", section(h, "Home"))!)).toEqual(["+ Add task"]);
      expect(h.$(".qx-empty", section(h, "Home"))).toBeNull();
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line#Empty kanban column]]
    it("shows only the line, without No tasks, in the kanban column of a list without tasks", async () => {
      const h = await setup({ files: { Home: "", Work: "- [ ] w" }, settings: KANBAN });
      expect(line(h, column(h, "Home"))).not.toBeNull();
      expect(h.$(".qx-empty", column(h, "Home"))).toBeNull();
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line#Empty card in batch mode]]
    it("shows No tasks in place of the line in batch mode", async () => {
      const h = await setup({ files: { Home: "", Work: "- [ ] w" }, settings: ALL });
      await h.click(h.button("Batch"));
      expect(bodyItems(h.$(".qx-list-sec-body", section(h, "Home"))!)).toEqual(["No tasks"]);
    });

    it("shows only the line, without No tasks, in an empty day card", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      const empty = cards(h).find((c) => !c.querySelector(".qx-task-line"))!;
      expect(bodyItems(empty.querySelector(".qx-day-card-body")!)).toEqual(["+ Add task"]);
      await h.click(h.button("Batch"));
      expect(text(empty.querySelector(".qx-empty"))).toBe("No tasks");
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line#Pinned in a kanban column]]
    it("pins the line below the scrolling tasks of a kanban column", async () => {
      const many = Array.from({ length: 30 }, (_, i) => `- [ ] w${i}`).join("\n");
      const h = await setup({ files: { Work: many }, settings: KANBAN });
      const col = column(h, "Work");
      const foot = h.$(":scope > .qx-col-foot", col)!;
      expect(line(h, foot)).not.toBeNull();
      // Not inside the scrolling body
      expect(line(h, h.$(".qx-col-body", col)!)).toBeNull();
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line#Kanban All column]]
    it("shows no line in the All column of the kanban layout", async () => {
      const h = await setup({ files: { Work: "- [ ] w" }, settings: KANBAN });
      expect(line(h, h.$(".qx-col-all")!)).toBeNull();
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line#Day cards]]
    it("shows the line below the open tasks of each expanded day card in My day", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" } });
      expect(cards(h).map((c) => !!line(h, c))).toEqual([true, true, true]);
      expect(bodyItems(cardFor(h, "Today").querySelector(".qx-day-card-body")!)).toEqual(["a", "+ Add task"]);
      await h.click(h.railItem("My week"));
      expect(cards(h).filter((c) => line(h, c))).toHaveLength(7);
    });

    it("shows the line above the completed tasks of a day card", async () => {
      const h = await setup({
        files: { Home: "- [x] done 📅 2026-12-05 ✅ 2026-12-05\n- [ ] open 📅 2026-12-05" },
        settings: { hideDoneByView: { plan: false } },
      });
      expect(bodyItems(cardFor(h, "Today").querySelector(".qx-day-card-body")!)).toEqual(["open", "+ Add task", "done"]);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line#Collapsed card]]
    it("shows no line in a collapsed section", async () => {
      const h = await setup({ files: { Work: "- [ ] w", Home: "- [ ] h" }, settings: ALL });
      await h.click(h.$(":scope > .qx-list-sec-head", section(h, "Work"))!);
      expect(line(h, section(h, "Work"))).toBeNull();
      expect(line(h, section(h, "Home"))).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line#Batch mode]]
    it("shows no line in batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] h" }, settings: ALL });
      await h.click(h.button("Batch"));
      expect(line(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line#Other boards]]
    it.each(["Matrix", "Schedule", "My month", "Unscheduled", "Recurring", "Waiting for"])("shows no line on %s", async (board) => {
      const h = await setup({ files: { Home: "- [ ] h\n- [ ] r 🔁 every day 📅 2026-12-05" } });
      await h.click(h.railItem(board));
      expect(line(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line#Other boards]]
    it.each(["day", "week"])("shows no line in the board layout of the section %s", async (defaultSection) => {
      const h = await setup({ files: { Home: "- [ ] h 📅 2026-12-05" }, settings: { defaultSection, dayLayout: "board", weekLayout: "board" } });
      expect(h.$(".qx-tlb")).not.toBeNull();
      expect(line(h)).toBeNull();
    });

    it("shows the line in a single list", async () => {
      const h = await setup({ files: { Home: "- [ ] h" } });
      await h.click(h.$(`.qx-rail-lists [data-rail-key="lists:list:Home"]`)!);
      expect(h.ctx.section).toBe("single-list");
      const input = await openField(h, h.board);
      await add(h, input, "x");
      expect(h.lines("Home")).toEqual(["- [ ] h", "- [ ] x"]);
    });
  });

  describe("opening the field", () => {
    // @tg: verifies:: [[openspec:inline-add-row#Opening the field#Click opens the field]]
    it("turns the line into a focused field on click, the other sections keep the line", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      expect(document.activeElement).toBe(input);
      expect(line(h, section(h, "Home"))).toBeNull();
      expect(line(h, section(h, "Work"))).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:inline-add-row#Opening the field#One field at a time]]
    it("closes the open field when another one opens", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: ALL });
      await openField(h, section(h, "Home"));
      await openField(h, section(h, "Work"));
      expect(field(h, section(h, "Work"))).not.toBeNull();
      expect(field(h, section(h, "Home"))).toBeNull();
      expect(line(h, section(h, "Home"))).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:inline-add-row#Opening the field#Shift+N with a selected task]]
    it("opens the field of the selected task's section with Shift+N", async () => {
      const h = await setup({ files: { Home: "- [ ] h", Work: "- [ ] w" }, settings: ALL });
      h.ctx.selectedId = h.store.lists.find((l) => l.name === "Work")!.tasks[0].id;
      await settle();
      h.root.focus();
      await h.press("N", { shift: true }, h.root);
      expect(document.activeElement).toBe(field(h, section(h, "Work")));
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Opening the field#Shift+N without a selection]]
    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Add task field with Shift+N]]
    it("opens the field of today's card with Shift+N in My day, and not the dialog", async () => {
      const h = await setup({ files: { Home: "" } });
      h.root.focus();
      await h.press("N", { shift: true }, h.root);
      expect(document.activeElement).toBe(field(h, cardFor(h, "Today")));
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Shift+N without an Add task line]]
    it("does nothing on Shift+N on the matrix", async () => {
      const h = await setup({ files: { Home: "- [ ] h" } });
      await h.click(h.railItem("Matrix"));
      h.root.focus();
      await h.press("N", { shift: true }, h.root);
      expect(h.modals).toHaveLength(0);
      expect(field(h)).toBeNull();
    });

    it("still opens New task with N", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      h.root.focus();
      await h.press("n", {}, h.root);
      expect(h.modals).toHaveLength(1);
      expect(field(h)).toBeNull();
    });
  });

  describe("adding a task", () => {
    // @tg: verifies:: [[openspec:inline-add-row#Adding a task#Add with Enter]]
    it("appends the task with Enter, shows a notice and keeps the empty field open", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await add(h, input, "Buy bread");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] Buy bread"]);
      expect(h.notices.at(-1)).toBe('Added to "Home"');
      expect(field(h, section(h, "Home"))).toBe(input);
      expect(input.value).toBe("");
    });

    // @tg: verifies:: [[openspec:inline-add-row#Adding a task#Several tasks in a row]]
    it("adds several tasks in a row, in order", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await add(h, input, "First");
      await add(h, field(h, section(h, "Home"))!, "Second");
      expect(h.lines("Home")).toEqual(["- [ ] First", "- [ ] Second"]);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Adding a task#Ctrl+Enter adds]]
    it("adds with Ctrl+Enter, claimed from Obsidian's keymap, once", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await add(h, input, "Buy bread", { ctrl: true });
      expect(h.lines("Home")).toEqual(["- [ ] Buy bread"]);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Adding a task#Quick-add parsing]]
    it("reads the text with quick-add parsing", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL, now: "2026-12-18T10:00" });
      const input = await openField(h, section(h, "Home"));
      await add(h, input, "Report tomorrow 3pm #work");
      expect(h.lines("Home")).toEqual(["- [ ] Report #work 📅 2026-12-19 ⏰ 15:00"]);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Adding a task#Empty field]]
    it("adds nothing from an empty field", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await h.press("Enter", {}, input);
      expect(h.lines("Home")).toEqual([]);
      expect(field(h, section(h, "Home"))).toBe(input);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Adding a task#Task lands on another day]]
    it("names the date in the notice when the task lands on another day", async () => {
      const h = await setup({ files: { Home: "" }, now: "2026-12-18T10:00" });
      const input = await openField(h, cardFor(h, "Today"));
      expect(chip(h)!.value).toBe("Home");
      await add(h, input, "Dentist tomorrow");
      expect(h.lines("Home")).toEqual(["- [ ] Dentist 📅 2026-12-19"]);
      expect(h.notices.at(-1)).toBe('Added to "Home" · Tomorrow');
    });

    // @tg: verifies:: [[openspec:inline-add-row#Adding a task#Undo an added task]]
    it("undoes one added task per Ctrl+Z", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await add(h, input, "First");
      await add(h, field(h, section(h, "Home"))!, "Second");
      await h.press("Escape", {}, field(h)!);
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Home")).toEqual(["- [ ] First"]);
    });

    it("ignores a second submission while one is in progress", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await h.type(input, "Once");
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] Once"]);
    });
  });

  describe("adding a task as done", () => {
    // @tg: verifies:: [[openspec:inline-add-row#Adding a task as done#Ctrl+Shift+Enter adds as done]]
    it("adds a completed task with Ctrl+Shift+Enter", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL, now: "2026-12-18T10:00" });
      const input = await openField(h, section(h, "Home"));
      await add(h, input, "Call mum", { ctrl: true, shift: true });
      const t = h.store.lists[0].tasks[0];
      expect(t).toMatchObject({ title: "Call mum", status: "x", due: "2026-12-18", completedAt: "2026-12-18" });
      expect(h.notices.at(-1)).toBe('Added completed task to "Home"');
      expect(field(h, section(h, "Home"))!.value).toBe("");
    });
  });

  describe("defaults from the card", () => {
    // @tg: verifies:: [[openspec:inline-add-row#Defaults from the card#List of the section]]
    it("adds to the list of the section, without a date", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: ALL });
      await add(h, await openField(h, section(h, "Work")), "Buy bread");
      expect(h.lines("Work")).toEqual(["- [ ] Buy bread"]);
      expect(h.lines("Home")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Defaults from the card#Date of the day card]]
    it("adds with the date of the day card in My week", async () => {
      const h = await setup({ files: { Home: "" }, now: "2026-12-22T10:00" });
      await h.click(h.railItem("My week"));
      const card = cardFor(h, "Dec 21");
      expect(card).toBeDefined();
      await add(h, await openField(h, card), "Buy bread");
      expect(h.lines("Home")).toEqual(["- [ ] Buy bread 📅 2026-12-21"]);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Defaults from the card#Active tag]]
    it("combines the active tag with the typed tags", async () => {
      const h = await setup({ files: { Home: "- [ ] x #errand" }, settings: ALL });
      h.ctx.activeTag = "errand";
      await settle();
      await add(h, await openField(h, section(h, "Home")), "Buy bread #food");
      expect(h.store.lists[0].tasks[1].tags.sort()).toEqual(["errand", "food"]);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Defaults from the card#Typed date wins over the card]]
    it("takes a typed date over the date of the card", async () => {
      const h = await setup({ files: { Home: "" }, now: "2026-12-18T10:00" });
      await add(h, await openField(h, cardFor(h, "Today")), "Dentist tomorrow");
      expect(h.store.lists[0].tasks[0].due).toBe("2026-12-19");
    });
  });

  describe("list chip", () => {
    // @tg: verifies:: [[openspec:inline-add-row#List chip#Chip shows the previous list]]
    it("shows the list of the previous new task", async () => {
      const h = await setup({ files: { Home: "", Errands: "" }, settings: ALL });
      await add(h, await openField(h, section(h, "Errands")), "Stamps");
      await h.click(h.railItem("My day"));
      await openField(h, cardFor(h, "Today"));
      expect(chip(h)!.value).toBe("Errands");
    });

    it("shows the list of an active list filter, otherwise the first list", async () => {
      const h = await setup({ files: { Home: "", Work: "" } });
      await openField(h, cardFor(h, "Today"));
      expect(chip(h)!.value).toBe("Home");
      h.ctx.filters = [{ kind: "list", value: "Work", negated: false }];
      await settle();
      expect(chip(h)!.value).toBe("Work");
    });

    // @tg: verifies:: [[openspec:inline-add-row#List chip#Change the list]]
    it("changes the list from the chip's suggestions and puts the focus back into the field", async () => {
      const h = await setup({ files: { Errands: "", Work: "" } });
      const input = await openField(h, cardFor(h, "Today"));
      await h.type(input, "Send report");
      await h.click(chip(h)!);
      expect(suggestions().map(text)).toEqual(["Errands", "Work", "New list"]);
      await h.press("ArrowDown", {}, chip(h)!);
      await h.press("Enter", {}, chip(h)!);
      expect(chip(h)!.value).toBe("Work");
      expect(document.activeElement).toBe(field(h));
      await h.press("Enter", {}, field(h)!);
      expect(h.lines("Work")).toEqual(["- [ ] Send report 📅 2026-12-05"]);
      expect(chip(h)!.value).toBe("Work");
    });

    it("puts the focus back into the field when the list already shown is picked", async () => {
      const h = await setup({ files: { Errands: "", Work: "" } });
      await openField(h, cardFor(h, "Today"));
      await h.click(chip(h)!);
      await h.press("Enter", {}, chip(h)!);
      expect(chip(h)!.value).toBe("Errands");
      expect(document.activeElement).toBe(field(h));
    });

    it("leaves the field on Escape in the chip once its suggestions are closed", async () => {
      const h = await setup({ files: { Errands: "", Work: "" } });
      await openField(h, cardFor(h, "Today"));
      await h.click(chip(h)!);
      await h.press("Escape", {}, chip(h)!);
      expect(chip(h)).not.toBeNull();
      await h.press("Escape", {}, chip(h)!);
      expect(field(h)).toBeNull();
      expect(document.activeElement).toBe(h.root);
    });

    // @tg: verifies:: [[openspec:inline-add-row#List chip#Picked list is remembered]]
    it("remembers the picked list for the next new task", async () => {
      const h = await setup({ files: { Errands: "", Work: "" } });
      const input = await openField(h, cardFor(h, "Today"));
      await h.click(chip(h)!);
      await h.press("ArrowDown", {}, chip(h)!);
      await h.press("Enter", {}, chip(h)!);
      await add(h, input, "Send report");
      await h.click(h.railItem("All"));
      await h.click(h.$(".qx-header-add")!);
      expect((h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement).value).toBe("Work");
    });

    // @tg: verifies:: [[openspec:inline-add-row#List chip#No chip in a list section]]
    it("shows no chip in a list section", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openField(h, section(h, "Home"));
      expect(chip(h)).toBeNull();
    });
  });

  describe("live preview", () => {
    // @tg: verifies:: [[openspec:inline-add-row#Live preview in the field#Chips below the field]]
    it("shows the chips of what quick-add parsing recognizes", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await h.type(input, "Report tomorrow 3pm #work");
      expect(h.$$(".qx-addrow .qx-smart-chip").map(text)).toEqual(["📅 Tomorrow", "⏰ 15:00", "#work"]);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Live preview in the field#Nothing recognized in the field]]
    it("shows no preview when nothing is recognized", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.type(await openField(h, section(h, "Home")), "Buy bread");
      expect(h.$(".qx-addrow .qx-smart-preview")!.classList).toContain("qx-hidden");
    });

    // @tg: verifies:: [[openspec:inline-add-row#Live preview in the field#Preview gone after adding]]
    it("clears the preview after adding", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await add(h, await openField(h, section(h, "Home")), "Report tomorrow");
      expect(h.$(".qx-addrow .qx-smart-preview")!.classList).toContain("qx-hidden");
    });
  });

  describe("handing over to the dialog", () => {
    const dialogTitle = (h: Harness) => (h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement).value;
    const dialogList = (h: Harness) => (h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement).value;

    // @tg: verifies:: [[openspec:inline-add-row#Handing over to the dialog#Alt+Enter opens the dialog]]
    it("opens New task with the text and the list on Alt+Enter", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: ALL });
      await add(h, await openField(h, section(h, "Work")), "Plan trip", { alt: true });
      expect(h.modals).toHaveLength(1);
      expect(dialogTitle(h)).toBe("Plan trip");
      expect(dialogList(h)).toBe("Work");
      expect(h.lines("Work")).toEqual([]);
      expect(line(h, section(h, "Work"))).not.toBeNull();
    });

    it("claims Alt+Enter from Obsidian's keymap (Follow link) while the field has the focus", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await h.type(input, "Plan trip");
      const ev = new KeyboardEvent("keydown", { key: "Enter", altKey: true, bubbles: true, cancelable: true });
      expect((h.view.scope as unknown as { handle(ev: KeyboardEvent): boolean }).handle(ev)).toBe(true);
      expect(ev.defaultPrevented).toBe(true);
      await settle();
      expect(dialogTitle(h)).toBe("Plan trip");
    });

    // @tg: verifies:: [[openspec:inline-add-row#Handing over to the dialog#Expand button on a day card]]
    it("opens New task with the text, the chip's list and the card's date from the expand button", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, now: "2026-12-22T10:00" });
      await h.click(h.railItem("My week"));
      const card = cardFor(h, "Dec 21");
      expect(card).toBeDefined();
      const input = await openField(h, card);
      await h.click(chip(h)!);
      await h.press("ArrowDown", {}, chip(h)!);
      await h.press("Enter", {}, chip(h)!);
      await h.type(input, "Plan trip");
      const expand = h.$(".qx-addrow-expand")!;
      expect(expand.getAttribute("aria-label")).toBe('Open in "New task" (Alt+Enter)');
      await h.click(expand);
      expect(dialogTitle(h)).toBe("Plan trip");
      expect(dialogList(h)).toBe("Work");
      const dates = h.modal.contentEl.querySelectorAll<HTMLInputElement>("input[type=date]");
      expect(dates[1].value).toBe("2026-12-21");
    });

    // @tg: verifies:: [[openspec:inline-add-row#Handing over to the dialog#Empty field]]
    it("opens New task with an empty title from an empty field", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.press("Enter", { alt: true }, await openField(h, section(h, "Home")));
      expect(dialogTitle(h)).toBe("");
      expect(dialogList(h)).toBe("Home");
    });
  });

  describe("leaving the field", () => {
    // @tg: verifies:: [[openspec:inline-add-row#Leaving the field#Escape discards]]
    it("discards the text on Escape and shows the line again, without leaving the tab", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await h.type(input, "Buy br");
      await h.press("Escape", {}, input);
      expect(h.lines("Home")).toEqual([]);
      expect(line(h, section(h, "Home"))).not.toBeNull();
      expect(h.app.workspace.activeLeaf).toBe(h.leaf);
      await h.click(line(h, section(h, "Home"))!);
      expect(field(h)!.value).toBe("");
    });

    // @tg: verifies:: [[openspec:inline-add-row#Leaving the field#Click elsewhere with an empty field]]
    it("shows the line again when the focus leaves an empty field", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await openField(h, section(h, "Home"));
      await h.click(h.row("a"));
      await settle();
      expect(line(h, section(h, "Home"))).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:inline-add-row#Leaving the field#Click elsewhere with text]]
    it("keeps the text and adds nothing when the focus leaves a field with text", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await h.type(input, "Buy br");
      await h.click(h.row("a"));
      await settle();
      expect(field(h, section(h, "Home"))!.value).toBe("Buy br");
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    it("drops the text when the board is left", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.type(await openField(h, section(h, "Home")), "Buy br");
      await h.click(h.railItem("My day"));
      await h.click(h.railItem("All"));
      expect(field(h)).toBeNull();
      expect(h.ctx.addRowDrafts.size).toBe(0);
    });
  });

  describe("focus and scroll after adding", () => {
    // @tg: verifies:: [[openspec:inline-add-row#Focus and scroll after adding#Focus stays in the field]]
    it("keeps the focus in the field and the detail drawer closed", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await add(h, input, "Buy bread");
      expect(document.activeElement).toBe(input);
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:inline-add-row#Focus and scroll after adding#New task above the field]]
    it("shows the new task directly above the field with the sort mode Manual", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { ...ALL, sortMode: "manual" } });
      await add(h, await openField(h, section(h, "Home")), "Buy bread");
      expect(bodyItems(h.$(".qx-list-sec-body", section(h, "Home"))!)).toEqual(["a", "b", "Buy bread", "+ Add task"]);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Focus and scroll after adding#Field stays in view]]
    it("scrolls the field into view after adding", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      const calls: unknown[] = [];
      input.scrollIntoView = (arg?: unknown) => void calls.push(arg);
      await add(h, input, "Buy bread");
      expect(calls).toEqual([{ block: "nearest" }]);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Focus and scroll after adding#Kanban column keeps its scroll]]
    it("keeps the scroll position of the kanban column and the focus in the field", async () => {
      const many = Array.from({ length: 30 }, (_, i) => `- [ ] w${i}`).join("\n");
      const h = await setup({ files: { Work: many }, settings: KANBAN });
      const body = h.$(".qx-col-body", column(h, "Work"))!;
      body.scrollTop = 200;
      const input = await openField(h, column(h, "Work"));
      await add(h, input, "Buy bread");
      expect(h.$(".qx-col-body", column(h, "Work"))).toBe(body);
      expect(body.scrollTop).toBe(200);
      expect(document.activeElement).toBe(input);
    });
  });

  describe("input method editors", () => {
    const composing = (el: Element, key: string) =>
      el.dispatchEvent(new KeyboardEvent("keydown", { key, isComposing: true, bubbles: true, cancelable: true }));

    // @tg: verifies:: [[openspec:inline-add-row#Input method editors in the field#Enter confirms a composition]]
    it("adds nothing on the Enter that confirms a composition", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await h.type(input, "买面包");
      composing(input, "Enter");
      await settle();
      expect(h.lines("Home")).toEqual([]);
      expect(field(h)!.value).toBe("买面包");
    });

    // @tg: verifies:: [[openspec:inline-add-row#Input method editors in the field#Escape cancels a composition]]
    it("keeps the field open on the Escape that cancels a composition", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const input = await openField(h, section(h, "Home"));
      await h.type(input, "买");
      composing(input, "Escape");
      await settle();
      expect(field(h)).toBe(input);
      expect(input.value).toBe("买");
    });
  });

  describe("phones", () => {
    const PHONE = { coarse: true, width: 400 };

    // @tg: verifies:: [[openspec:inline-add-row#Add task line on phones#Tap opens the field]]
    it("opens the field on a tap at 400 pixels and scrolls it above the keyboard", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL, ...PHONE });
      const input = await openField(h, section(h, "Home"));
      expect(document.activeElement).toBe(input);
      const calls: unknown[] = [];
      input.scrollIntoView = (arg?: unknown) => void calls.push(arg);
      await h.advance(300);
      expect(calls).toEqual([{ block: "center" }]);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line on phones#Send button]]
    it("adds the task with the send button and keeps the focus in the field", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL, ...PHONE });
      const input = await openField(h, section(h, "Home"));
      await h.type(input, "Buy bread");
      const send = h.$(".qx-addrow-send")!;
      expect(getComputedStyle(send).display).not.toBe("none");
      await h.click(send);
      expect(h.lines("Home")).toEqual(["- [ ] Buy bread"]);
      expect(input.value).toBe("");
      expect(document.activeElement).toBe(input);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Add task line on phones#Tap outside]]
    it("shows the line again after a tap outside an empty field", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL, ...PHONE });
      await openField(h, section(h, "Home"));
      await h.click(h.row("a"));
      await settle();
      expect(line(h, section(h, "Home"))).not.toBeNull();
    });

    it("hides the send button on the desktop", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL, width: 1200 });
      await openField(h, section(h, "Home"));
      expect(getComputedStyle(h.$(".qx-addrow-send")!).display).toBe("none");
    });
  });

  describe("list defaults", () => {
    const NOW = "2026-12-18T10:00"; // a Friday
    const ERRANDS = { "Projects/Tasks/Errands.md": "---\ndefault-date: today\ndefault-tags: [out]\n---\n# Errands\n" };
    const tasksOf = (h: Harness) => h.lines("Errands").filter((l) => l.startsWith("- "));

    // @tg: verifies:: [[openspec:inline-add-row#Defaults from the card#List defaults]]
    it("adds Buy stamps from the Errands section with today's date and #out", async () => {
      const h = await setup({ files: ERRANDS, settings: ALL, now: NOW });
      await add(h, await openField(h, section(h, "Errands")), "Buy stamps");
      expect(tasksOf(h)).toEqual(["- [ ] Buy stamps #out 📅 2026-12-18"]);
    });

    // @tg: verifies:: [[openspec:inline-add-row#Defaults from the card#Day card wins over the default date]]
    it("adds Buy stamps from the card of 2026-12-21 with that date and #out", async () => {
      const h = await setup({ files: ERRANDS, settings: { defaultSection: "week" }, now: NOW });
      h.ctx.lastAddList = "Errands";
      if (!cards(h).some((c) => text(c.querySelector(".qx-day-card-title")).includes("Dec 21"))) await h.click(h.byText(".qx-header button", "›"));
      const card = cardFor(h, "Dec 21");
      const input = await openField(h, card);
      expect(chip(h, card)!.value).toBe("Errands");
      await add(h, input, "Buy stamps");
      expect(tasksOf(h)).toEqual(["- [ ] Buy stamps #out 📅 2026-12-21"]);
    });
  });
});

describe("add subtask line", () => {
  const subLine = (h: Harness, root: ParentNode = h.root) => h.$("button.qx-addrow-sub", root);
  const subField = (h: Harness, root: ParentNode = h.root) => h.$(".qx-addrow-sub .qx-addrow-input", root) as HTMLInputElement | null;
  const row = (h: Harness, title: string, root: ParentNode = h.root) => h.$$(".qx-task", root).find((r) => text(r.querySelector(".qx-title-text")) === title)!;
  const expand = (h: Harness, title: string, root: ParentNode = h.root) => h.click(h.$(".qx-chevron", row(h, title, root))!);
  const task = (h: Harness) => h.store.lists[0].tasks[0];
  const FILES = { Home: "- [ ] P\n  - [ ] A\n  - [ ] B\n  - [x] C" };

  // @tg: verifies:: [[openspec:inline-add-row#Add subtask line#Line below the open subtasks]]
  // @tg: verifies:: [[openspec:inline-add-row#Add subtask line#No line while collapsed]]
  it("shows the line between the open and the completed subtasks once expanded", async () => {
    const h = await setup({ files: FILES, settings: ALL });
    expect(subLine(h)).toBeNull();
    await expand(h, "P");
    const items = [...row(h, "P").children].slice(1).map((el) => text(el.classList.contains("qx-task") ? el.querySelector(".qx-title-text") : el));
    expect(items).toEqual(["A", "B", "Add subtask", "Completed subtasks (1)"]);
    expect(subLine(h)!.getAttribute("aria-label")).toBe("Add subtask");
  });

  // @tg: verifies:: [[openspec:inline-add-row#Add subtask line#No line in batch mode]]
  it("shows no line in batch mode", async () => {
    const h = await setup({ files: FILES, settings: ALL });
    await expand(h, "P");
    await h.click(h.button("Batch"));
    expect(row(h, "A")).toBeTruthy();
    expect(subLine(h)).toBeNull();
  });

  // @tg: verifies:: [[openspec:inline-add-row#Add subtask line#Add several subtasks]]
  it("adds several subtasks in a row and keeps the focus, with no notice, chip, expand button or drawer", async () => {
    const h = await setup({ files: { Home: "- [ ] P\n  - [ ] A" }, settings: ALL });
    await expand(h, "P");
    await h.click(subLine(h)!);
    const input = subField(h)!;
    expect(document.activeElement).toBe(input);
    expect(chip(h)).toBeNull();
    expect(h.$(".qx-addrow-expand")).toBeNull();
    await add(h, input, "B");
    await add(h, input, "C");
    expect(task(h).children.map((c) => c.title)).toEqual(["A", "B", "C"]);
    expect(h.store.lists[0].tasks).toHaveLength(1);
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
    expect(h.notices).toEqual([]);
    expect(h.$(".qx-detail")).toBeNull();
  });

  // @tg: verifies:: [[openspec:inline-add-row#Add subtask line#Add a completed subtask]]
  it("adds a completed subtask with Ctrl+Shift+Enter", async () => {
    const h = await setup({ files: FILES, settings: ALL });
    await expand(h, "P");
    await h.click(subLine(h)!);
    await add(h, subField(h)!, "Done", { ctrl: true, shift: true });
    expect(task(h).children.at(-1)).toMatchObject({ title: "Done", status: "x", due: null });
    expect(text(h.$(".qx-sub-done-toggle"))).toBe("Completed subtasks (2)");
  });

  // @tg: verifies:: [[openspec:inline-add-row#Add subtask line#No defaults for subtasks]]
  it("gives a subtask neither the card's day nor the active tag", async () => {
    const h = await setup({ files: { Home: "- [ ] P #home 📅 2026-12-05\n  - [ ] A" } });
    h.ctx.filters = [{ kind: "tag", value: "home" }];
    await settle();
    await expand(h, "P");
    await h.click(subLine(h)!);
    await add(h, subField(h)!, "Buy paint");
    expect(task(h).children.at(-1)).toMatchObject({ title: "Buy paint", due: null, tags: [] });
  });

  // @tg: verifies:: [[openspec:inline-add-row#Add subtask line#Date typed in a subtask]]
  it("reads the text with quick-add parsing", async () => {
    const h = await setup({ files: FILES, settings: ALL });
    await expand(h, "P");
    await h.click(subLine(h)!);
    await add(h, subField(h)!, "Call shop tomorrow");
    expect(task(h).children.at(-1)).toMatchObject({ title: "Call shop", due: "2026-12-06" });
  });

  // @tg: verifies:: [[openspec:inline-add-row#Add subtask line#Subtask of a subtask]]
  it("adds to a subtask with expanded subtasks of its own", async () => {
    const h = await setup({ files: { Home: "- [ ] P\n  - [ ] A\n    - [ ] A1" }, settings: ALL });
    await expand(h, "P");
    await expand(h, "A");
    await h.click(subLine(h, row(h, "A"))!);
    await add(h, subField(h)!, "Deep");
    expect(task(h).children[0].children.map((c) => c.title)).toEqual(["A1", "Deep"]);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Add subtask line#Task shown in several cards]]
  it("opens only the clicked line of a task shown in two day cards", async () => {
    const h = await setup({ files: { Home: "- [ ] P 🛫 2026-12-05 📅 2026-12-06\n  - [ ] A" } });
    await expand(h, "P");
    const shown = cards(h).filter((c) => subLine(h, c));
    expect(shown).toHaveLength(2);
    await h.click(subLine(h, shown[1])!);
    expect(document.activeElement).toBe(subField(h, shown[1]));
    expect(subLine(h, shown[0])).not.toBeNull();
  });

  // @tg: verifies:: [[openspec:inline-add-row#Add subtask line#Escape discards the subtask]]
  it("discards the text on Escape and does nothing on Alt+Enter", async () => {
    const h = await setup({ files: FILES, settings: ALL });
    await expand(h, "P");
    await h.click(subLine(h)!);
    await add(h, subField(h)!, "Bu", { alt: true });
    expect(h.modals).toHaveLength(0);
    expect(subField(h)!.value).toBe("Bu");
    await h.press("Escape", {}, subField(h)!);
    expect(subLine(h)).not.toBeNull();
    expect(task(h).children).toHaveLength(3);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Add subtask line#Select text with the mouse]]
  it("leaves a drag in the field to the text selection instead of dragging the row", async () => {
    const h = await setup({ files: FILES, settings: ALL });
    await expand(h, "P");
    await h.click(subLine(h)!);
    const input = subField(h)!;
    expect(input.draggable).toBe(true);
    const ev = new Event("dragstart", { bubbles: true, cancelable: true });
    input.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(h.ctx.draggingTaskId).toBeNull();
    expect(h.$(".is-dragging")).toBeNull();
  });

  // @tg: verifies:: [[openspec:inline-add-row#Opening the field#Shift+N with expanded subtasks]]
  it("is skipped by Shift+N", async () => {
    const h = await setup({ files: FILES, settings: ALL });
    await expand(h, "P");
    h.root.focus();
    await h.press("N", { shift: true }, h.root);
    expect(subField(h)).toBeNull();
    expect(document.activeElement).toBe(field(h, section(h, "Home")));
  });
});

describe("switching between tasks and subtasks", () => {
  const subField = (h: Harness, root: ParentNode = h.root) => h.$(".qx-addrow-sub .qx-addrow-input", root) as HTMLInputElement | null;
  const taskField = (h: Harness, root: ParentNode = h.root) => h.$(".qx-addrow:not(.qx-addrow-sub) .qx-addrow-input", root) as HTMLInputElement | null;
  const row = (h: Harness, title: string, root: ParentNode = h.root) => h.$$(".qx-task", root).find((r) => text(r.querySelector(".qx-title-text")) === title)!;
  const ctrl = { ctrl: true };
  const titles = (h: Harness) => h.$$(".qx-task .qx-title-text").map(text);
  const GONE = '"Dentist" is in "Home" and not shown here. Show in list';
  /** A task three months ahead, added in today's card with Ctrl+Enter: its "Add subtask" field is open */
  async function dentist() {
    const h = await setup({ files: { Home: "" }, now: "2026-12-18T10:00" });
    await add(h, await openField(h, cardFor(h, "Today")), "Dentist 2027-03-18", ctrl);
    return h;
  }
  async function clickNotice(h: Harness) {
    await h.click(Notice.instances.at(-1)!.messageEl!.querySelector("a")!);
    await settle();
  }

  // @tg: verifies:: [[openspec:inline-add-row#Switching between tasks and subtasks#On to the subtasks]]
  // @tg: verifies:: [[openspec:inline-add-row#Switching between tasks and subtasks#Back to tasks with a last subtask]]
  it.each([["sections", ALL], ["kanban", KANBAN]])("adds a task, its subtasks and the next task without the mouse (%s)", async (_, settings) => {
    const h = await setup({ files: { Work: "- [ ] w", Home: "- [ ] x" }, settings });
    const card = () => (settings === KANBAN ? column(h, "Home") : section(h, "Home"));
    await add(h, await openField(h, card()), "Plan trip", ctrl);
    expect(document.activeElement).toBe(subField(h, row(h, "Plan trip", card())));
    expect(taskField(h)).toBeNull();
    await add(h, subField(h)!, "Book train");
    expect(document.activeElement).toBe(subField(h));
    await add(h, subField(h)!, "Pack", ctrl);
    expect(document.activeElement).toBe(taskField(h, card()));
    expect(subField(h)).toBeNull();
    await add(h, taskField(h)!, "Next");
    expect(h.lines("Home")).toEqual(["- [ ] x", "- [ ] Plan trip", "  - [ ] Book train", "  - [ ] Pack", "- [ ] Next"]);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Switching between tasks and subtasks#Back to tasks from the empty field]]
  it("goes back from the empty subtask field, and the task shows no line", async () => {
    const h = await setup({ files: { Home: "" }, settings: ALL });
    await add(h, await openField(h, section(h, "Home")), "Plan trip", ctrl);
    await h.press("Enter", ctrl, subField(h)!);
    expect(document.activeElement).toBe(taskField(h));
    expect(h.$(".qx-addrow-sub")).toBeNull();
    // The empty "Add task" field has nothing to go on to
    await h.press("Enter", ctrl, taskField(h)!);
    expect(document.activeElement).toBe(taskField(h));
    expect(h.lines("Home")).toEqual(["- [ ] Plan trip"]);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Switching between tasks and subtasks#Leaving without a subtask]]
  it("hides the line of a task without subtasks on Escape, but keeps a draft", async () => {
    const h = await setup({ files: { Home: "" }, settings: ALL });
    await add(h, await openField(h, section(h, "Home")), "Plan trip", ctrl);
    await h.type(subField(h)!, "Pa");
    await h.click(line(h, section(h, "Home"))!);
    expect(h.$("button.qx-addrow-sub")).not.toBeNull();
    await h.click(h.$("button.qx-addrow-sub")!);
    expect(subField(h)!.value).toBe("Pa");
    await h.press("Escape", {}, subField(h)!);
    expect(h.$(".qx-addrow-sub")).toBeNull();
    expect(h.lines("Home")).toEqual(["- [ ] Plan trip"]);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Switching between tasks and subtasks#From a clicked subtask line]]
  it("goes from a clicked subtask line to the Add task field of its section", async () => {
    const h = await setup({ files: { Home: "- [ ] x", Work: "- [ ] P\n  - [ ] A" }, settings: ALL });
    await h.click(h.$(".qx-chevron", row(h, "P"))!);
    await h.click(h.$("button.qx-addrow-sub")!);
    await add(h, subField(h)!, "Call", ctrl);
    expect(h.lines("Work")).toEqual(["- [ ] P", "  - [ ] A", "  - [ ] Call"]);
    expect(document.activeElement).toBe(taskField(h, section(h, "Work")));
  });

  // @tg: verifies:: [[openspec:inline-add-row#Switching between tasks and subtasks#Task shown in another day card]]
  it("follows a task to another day card and comes back to the first one", async () => {
    const h = await setup({ files: { Home: "" }, now: "2026-12-18T10:00" });
    await add(h, await openField(h, cardFor(h, "Today")), "Dentist tomorrow", ctrl);
    expect(document.activeElement).toBe(subField(h, cardFor(h, "Tomorrow")));
    await h.press("Enter", ctrl, subField(h)!);
    expect(document.activeElement).toBe(taskField(h, cardFor(h, "Today")));
  });

  // @tg: verifies:: [[openspec:inline-add-row#New task the board does not show#Subtasks of a task for a later day]]
  it("keeps a task the board does not show in the card until its subtasks are entered", async () => {
    const h = await dentist();
    const today = () => cardFor(h, "Today");
    expect(document.activeElement).toBe(subField(h, row(h, "Dentist", today())));
    await add(h, subField(h)!, "Call");
    expect(document.activeElement).toBe(subField(h));
    expect(titles(h)).toEqual(["Dentist", "Call"]);
    expect(h.notices).not.toContain(GONE);
    await add(h, subField(h)!, "Bring card", ctrl);
    expect(document.activeElement).toBe(taskField(h, today()));
    expect(titles(h)).toEqual([]);
    expect(h.notices.at(-1)).toBe(GONE);
    expect(h.lines("Home")).toEqual(["- [ ] Dentist 📅 2027-03-18", "  - [ ] Call", "  - [ ] Bring card"]);
  });

  // @tg: verifies:: [[openspec:inline-add-row#New task the board does not show#Leaving the empty field]]
  it.each([
    ["Escape", (h: Harness) => h.press("Escape", {}, subField(h)!)],
    ["a click elsewhere", (h: Harness) => h.click(cardFor(h, "Tomorrow"))],
  ])("lets the task go on %s", async (_, leave) => {
    const h = await dentist();
    // Clicking into the field first changes nothing
    await h.click(subField(h)!);
    await leave(h);
    await vi.advanceTimersByTimeAsync(10);
    expect(titles(h)).toEqual([]);
    expect(h.notices.at(-1)).toBe(GONE);
  });

  // @tg: verifies:: [[openspec:inline-add-row#New task the board does not show#Draft of a subtask]]
  it("keeps the task while its field holds a draft or the row itself is clicked", async () => {
    const h = await dentist();
    await h.type(subField(h)!, "Ca");
    await h.click(cardFor(h, "Tomorrow"));
    expect(titles(h)).toEqual(["Dentist"]);
    await h.click(subField(h)!);
    await h.type(subField(h)!, "");
    await h.click(h.$(".qx-title-text", row(h, "Dentist"))!);
    await settle();
    expect(titles(h)).toEqual(["Dentist"]);
    await h.click(cardFor(h, "Tomorrow"));
    expect(titles(h)).toEqual([]);
    expect(h.notices.filter((n) => n === GONE)).toHaveLength(1);
  });

  // @tg: verifies:: [[openspec:inline-add-row#New task the board does not show#A subtask makes the board show it]]
  it.each([["sections", ALL], ["kanban", KANBAN]])("moves on to the board's own row once a subtask matches the search (%s)", async (_, settings) => {
    const h = await setup({ files: { Home: "- [ ] milk" }, settings });
    const card = () => (settings === KANBAN ? column(h, "Home") : section(h, "Home"));
    h.ctx.query = "milk";
    await settle();
    await add(h, await openField(h, card()), "Shopping", ctrl);
    expect(h.$(".qx-new-task .qx-task")).not.toBeNull();
    await add(h, subField(h)!, "Oat milk");
    expect(h.$(".qx-new-task")).toBeNull();
    expect(document.activeElement).toBe(subField(h, row(h, "Shopping", card())));
    await h.press("Escape", {}, subField(h)!);
    expect(h.notices.some((n) => n.includes("not shown here"))).toBe(false);
  });

  // @tg: verifies:: [[openspec:inline-add-row#New task the board does not show#Another board]]
  it("gives the notice when another board is opened", async () => {
    const h = await dentist();
    await h.click(h.railItem("Unscheduled"));
    await settle();
    expect(h.notices.at(-1)).toBe(GONE);
    expect(h.ctx.newTasks).toEqual([]);
  });

  it("gives no notice when the board opened next shows the task", async () => {
    const h = await dentist();
    h.ctx.showList("Home");
    await settle();
    expect(titles(h)).toEqual(["Dentist"]);
    expect(h.notices).not.toContain(GONE);
  });

  it("gives no notice for a task that was undone meanwhile", async () => {
    const h = await dentist();
    await h.store.undo();
    await settle();
    expect(titles(h)).toEqual([]);
    expect(h.ctx.newTasks).toEqual([]);
    expect(h.notices).not.toContain(GONE);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Notice for a task the board does not show#Click on the notice]]
  it("shows the task in its list, focused and highlighted for a moment, on a click on the notice", async () => {
    const h = await dentist();
    await h.press("Escape", {}, subField(h)!);
    await clickNotice(h);
    expect(h.ctx.section).toBe("single-list");
    expect(h.ctx.activeListName).toBe("Home");
    const r = row(h, "Dentist");
    expect(document.activeElement).toBe(r);
    expect(r.classList.contains("is-highlighted")).toBe(true);
    // The details stay closed, so that they don't cover the list
    expect(h.ctx.selectedId).toBeNull();
    await vi.advanceTimersByTimeAsync(2500);
    expect(row(h, "Dentist").classList.contains("is-highlighted")).toBe(false);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Notice for a task the board does not show#Search that hides the task]]
  it.each([["dent", "dent"], ["milk", ""]])("keeps the search %s only if it doesn't hide the task", async (query, after) => {
    const h = await dentist();
    await h.press("Escape", {}, subField(h)!);
    h.ctx.query = query;
    await clickNotice(h);
    expect(h.ctx.query).toBe(after);
    expect(document.activeElement).toBe(row(h, "Dentist"));
  });

  // @tg: verifies:: [[openspec:inline-add-row#Notice for a task the board does not show#From the Today panel]]
  it("opens the Quiet Tasks view from the Today panel's notice", async () => {
    const h = await setup({ files: { Home: "" }, now: "2026-12-18T10:00", open: false });
    await h.openPanel();
    await add(h, await openField(h, h.panelRoot), "Dentist 2027-03-18", ctrl);
    expect(document.activeElement).toBe(subField(h, h.panelRoot));
    await h.press("Escape", {}, subField(h, h.panelRoot)!);
    expect(h.notices.at(-1)).toBe(GONE);
    await clickNotice(h);
    expect(h.ctx.activeListName).toBe("Home");
    expect(row(h, "Dentist").classList.contains("is-highlighted")).toBe(true);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Switching between tasks and subtasks#Board without Add task lines]]
  it("keeps the subtask field on a board without Add task lines", async () => {
    const h = await setup({ files: { Home: "- [ ] P\n  - [ ] A" }, settings: { defaultSection: "matrix" as const } });
    await h.click(h.$(".qx-chevron", row(h, "P"))!);
    await h.click(h.$("button.qx-addrow-sub")!);
    await add(h, subField(h)!, "Call", ctrl);
    expect(h.lines("Home")).toEqual(["- [ ] P", "  - [ ] A", "  - [ ] Call"]);
    expect(document.activeElement).toBe(subField(h));
  });

  // @tg: verifies:: [[openspec:inline-add-row#Switching between tasks and subtasks#Shift+Enter switches too]]
  it("switches with Shift+Enter too", async () => {
    const h = await setup({ files: { Home: "" }, settings: ALL });
    await add(h, await openField(h, section(h, "Home")), "Plan trip", { shift: true });
    expect(document.activeElement).toBe(subField(h));
    await add(h, subField(h)!, "Pack", { shift: true });
    expect(h.lines("Home")).toEqual(["- [ ] Plan trip", "  - [ ] Pack"]);
    expect(document.activeElement).toBe(taskField(h));
  });

  it("adds as done with Ctrl+Shift+Enter without switching", async () => {
    const h = await setup({ files: { Home: "" }, settings: ALL });
    await add(h, await openField(h, section(h, "Home")), "Call mum", { ctrl: true, shift: true });
    expect(document.activeElement).toBe(taskField(h));
    expect(h.$(".qx-addrow-sub")).toBeNull();
  });
});

describe("keys in the placeholder", () => {
  const hint = (h: Harness) => h.$(".qx-addrow-hint");
  const TASK = "Add task · ↵ to create task · shift ↵ or ctrl ↵ to create & add subtasks";

  // @tg: verifies:: [[openspec:inline-add-row#Keys in the placeholder#Keys of the Add task field]]
  it("names the keys of the empty Add task field, in bold", async () => {
    const h = await setup({ files: { Home: "" }, settings: ALL });
    expect(hint(h)).toBeNull();
    const input = await openField(h, section(h, "Home"));
    expect(text(hint(h))).toBe(TASK);
    expect([...hint(h)!.querySelectorAll("b")].map((b) => text(b))).toEqual(["↵", "shift ↵", "ctrl ↵"]);
    expect(input.getAttribute("aria-label")).toBe(TASK);
    await h.type(input, "C");
    expect(hint(h)).toBeNull();
    await h.type(input, "");
    expect(text(hint(h))).toBe(TASK);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Keys in the placeholder#Focus in the list chip]]
  it("names the keys only while the field has the focus", async () => {
    const h = await setup({ files: { Home: "" } });
    const input = await openField(h, cardFor(h, "Today"));
    expect(text(hint(h))).toBe(TASK);
    chip(h)!.focus();
    await settle();
    expect(field(h)).toBe(input);
    expect(hint(h)).toBeNull();
    expect(input.placeholder).toBe("Add task");
    input.focus();
    await settle();
    expect(text(hint(h))).toBe(TASK);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Keys in the placeholder#Keys of the Add subtask field]]
  // @tg: verifies:: [[openspec:inline-add-row#Keys in the placeholder#Subtask keys on a board without Add task lines]]
  it.each([
    ["all", "Add subtask · ↵ to create subtask · shift ↵ or ctrl ↵ to create & go back to tasks"],
    ["matrix", "Add subtask · ↵ to create subtask"],
  ] as const)("names the keys of the empty Add subtask field in %s", async (defaultSection, keys) => {
    const h = await setup({ files: { Home: "- [ ] P\n  - [ ] A" }, settings: { defaultSection } });
    await h.click(h.$(".qx-chevron", h.row("P"))!);
    await h.click(h.$("button.qx-addrow-sub")!);
    expect(text(hint(h))).toBe(keys);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Keys in the placeholder#Keys on macOS]]
  it("names Cmd on macOS", async () => {
    const platform = Platform as { isMacOS?: boolean };
    platform.isMacOS = true;
    try {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openField(h, section(h, "Home"));
      expect(text(hint(h))).toBe(TASK.replace("ctrl", "cmd"));
    } finally {
      platform.isMacOS = false;
    }
  });

  // @tg: verifies:: [[openspec:inline-add-row#Keys in the placeholder#Touch device]]
  it("names no keys on touch devices", async () => {
    const h = await setup({ files: { Home: "" }, settings: ALL, coarse: true });
    const input = await openField(h, section(h, "Home"));
    expect(hint(h)).toBeNull();
    expect(input.placeholder).toBe("Add task");
    expect(input.getAttribute("aria-label")).toBe("Add task");
  });
});

describe("templates in the field", () => {
  const TT = "Projects/Templates/Tasks";
  const tpl = (name: string, body: string) => ({ [`${TT}/${name}.md`]: `# ${name}\n\n${body}\n` });

  // @tg: verifies:: [[openspec:inline-add-row#Templates in the field#Template in a day card]]
  it("adds the template's task with the day of the card and keeps the field open", async () => {
    const h = await setup({ files: { Home: "", ...tpl("Trip", "- [ ] Trip 📅 {{date}}\n  - [ ] Pack 📅 {{date-1d}}") }, now: "2026-12-24T10:00" });
    await h.click(h.railItem("My day"));
    const input = await openField(h, cardFor(h, "Today"));
    await h.type(input, "/trip");
    expect(suggestions().map(text)).toEqual(["Trip"]);
    await h.press("Enter", {}, input);
    expect(h.lines("Home")).toEqual(["- [ ] Trip 📅 2026-12-24", "  - [ ] Pack 📅 2026-12-23"]);
    expect(h.notices).toContain('Added to "Home"');
    expect(field(h)!.value).toBe("");
    expect(document.activeElement).toBe(field(h));
  });

  // @tg: verifies:: [[openspec:inline-add-row#Templates in the field#Template in a list section]]
  it("adds the template's task to the section's list with the dates from today", async () => {
    const h = await setup({ files: { Home: "", Work: "", ...tpl("Invoice", "- [ ] Send invoice 📅 {{date+3d}}") }, settings: ALL, now: "2026-12-20T10:00" });
    const input = await openField(h, section(h, "Work"));
    await h.type(input, "/inv");
    suggestions()[0].dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    await settle();
    expect(h.lines("Work")).toEqual(["- [ ] Send invoice 📅 2026-12-23"]);
    expect(h.lines("Home")).toEqual([]);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Templates in the field#Suggestions closed with Escape]]
  it("closes the suggestions with Escape and keeps the field open with its text", async () => {
    const h = await setup({ files: { Home: "", ...tpl("Trip", "- [ ] Trip") }, settings: ALL });
    const input = await openField(h, section(h, "Home"));
    await h.type(input, "/tr");
    expect(suggestions()).toHaveLength(1);
    await h.press("Escape", {}, input);
    expect(suggestions()).toHaveLength(0);
    expect(field(h, section(h, "Home"))!.value).toBe("/tr");
  });

  // @tg: verifies:: [[openspec:inline-add-row#Templates in the field]]
  it("adds the active tag and the list's default tags, and one undo step", async () => {
    const h = await setup({ files: { "Projects/Tasks/Home.md": "---\ndefault-tags: home\n---\n# Home\n\n- [ ] x #errand\n", ...tpl("Trip", "- [ ] Trip #travel\n  - [ ] Pack") }, settings: ALL });
    h.ctx.activeTag = "errand";
    await settle();
    const input = await openField(h, section(h, "Home"));
    await h.type(input, "/trip");
    await h.press("Enter", {}, input);
    const tasks = () => h.lines("Home").filter((l) => /^\s*- \[/.test(l));
    expect(tasks().slice(1)).toEqual(["- [ ] Trip #travel #errand #home", "  - [ ] Pack"]);
    h.root.focus();
    await h.press("z", { ctrl: true }, h.root);
    expect(tasks()).toEqual(["- [ ] x #errand"]);
  });
});
