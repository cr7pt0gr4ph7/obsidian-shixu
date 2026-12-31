// @vitest-environment jsdom
// UI tests for openspec/specs/new-task-dialog/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { settle, setup, text } from "./harness";

const ALL = { defaultSection: "all" as const };
const m = (h: Harness) => h.modal.contentEl;
const title = (h: Harness) => m(h).querySelector(".qx-add-title-inp") as HTMLInputElement;
const dates = (h: Harness) => m(h).querySelectorAll<HTMLInputElement>("input[type=date]");
const presets = (h: Harness) => [...m(h).querySelectorAll<HTMLElement>(".qx-add-pills")[0].querySelectorAll<HTMLElement>(".qx-add-pill")];
const selectedPresets = (h: Harness) => presets(h).filter((p) => p.getAttribute("aria-checked") === "true").map((p) => text(p.querySelector(".qx-pill-label")));
const priPills = (h: Harness) => [...m(h).querySelectorAll<HTMLElement>(".qx-pri-pill")];
const selectedPri = (h: Harness) => priPills(h).filter((p) => p.getAttribute("aria-checked") === "true").map((p) => text(p.querySelector(".qx-pill-label")));
const tagInput = (h: Harness) => m(h).querySelector(".qx-add-tag-inp") as HTMLInputElement;
const list = (h: Harness) => m(h).querySelector(".qx-field-list") as HTMLInputElement;

const slot = (h: Harness, hour: string) =>
  h.$$(".qx-tl-row").find((r) => text(r.querySelector(".qx-tl-label")) === hour)!.querySelector(".qx-tl-slot") as HTMLElement;
const REPEAT_LABELS = ["No repeat", "Daily", "Every weekday", "Weekly", "Monthly", "Yearly"];

async function openDialog(h: Harness) {
  await h.click(h.$(".qx-header-add")!);
  await h.advance(30);
  return m(h);
}

describe("new task dialog", () => {
  describe("opening", () => {
    // @tg: verifies:: [[openspec:new-task-dialog#Opening the dialog#Command without the view]]
    it("opens from Quick add task without the view, with the first list selected", async () => {
      const h = await setup({ files: { Alpha: "", Beta: "" }, open: false });
      expect(h.leaf).toBeNull();
      await h.runCommand("Quick add task");
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(list(h).value).toBe("Alpha");
      await h.type(title(h), "from anywhere");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Alpha")).toEqual(["- [ ] from anywhere"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Opening the dialog#Title has focus]]
    it("focuses the title input when opened from the header +", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.click(h.$(".qx-header-add")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      await h.advance(30);
      expect(document.activeElement).toBe(title(h));
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields#Empty title]]
    it("says what the empty title input is for", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.click(h.$(".qx-header-add")!);
      expect((title(h) as HTMLInputElement).placeholder).toBe("Title of the new task");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Opening the dialog#Sidebar plus]]
    it("opens from the + in the sidebar", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.click(h.$(".qx-logo-add")!);
      expect(h.modals).toHaveLength(1);
      expect(h.modal.titleEl.textContent).toBe("New task");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Opening the dialog#Menu item of a section]]
    it("opens with the list Home from the ⋯ menu of its section", async () => {
      const h = await setup({ files: { Alpha: "", Home: "" }, settings: ALL });
      await h.contextmenu(h.$(".qx-list-section[data-list='Home'] .qx-list-sec-head")!);
      await h.chooseMenu("New task");
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(list(h).value).toBe("Home");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Opening the dialog#Empty schedule slot]]
    it("opens from an empty slot of the schedule", async () => {
      const h = await setup({ files: { Home: "" } });
      await h.click(h.railItem("Schedule"));
      await h.click(slot(h, "10:00"));
      expect(h.modals).toHaveLength(1);
      expect(h.modal.titleEl.textContent).toBe("New task");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Opening the dialog]]
    it("opens from the header +, N, the sidebar + and section menus with the title focused", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      expect(document.activeElement).toBe(title(h));
      h.modal.close();

      h.root.focus();
      await h.press("n", {}, h.root);
      expect(h.modals).toHaveLength(1);
      h.modal.close();

      await h.click(h.$(".qx-logo-add")!);
      expect(h.modals).toHaveLength(1);
      h.modal.close();

      await h.contextmenu(h.$(".qx-list-sec-head")!);
      await h.chooseMenu("New task");
      expect(h.modal.titleEl.textContent).toBe("New task");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Opening the dialog#From a note]]
    it("opens from Add to Quiet Tasks with the line, a source link and the focus in the title", async () => {
      const h = await setup({ open: false, files: { Home: "" } });
      await h.openNote("Meeting notes.md", "Send the slides\n", { cursor: 0 });
      await h.runCommand("Add to Quiet Tasks");
      await h.advance(30);
      expect(h.modal.titleEl.textContent).toBe("New task from selection");
      expect(title(h).value).toBe("Send the slides");
      expect([...m(h).querySelectorAll<HTMLElement>(".qx-add-link")].map((el) => el.dataset.target)).toEqual(["[[Meeting notes]]"]);
      expect(document.activeElement).toBe(title(h));
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Opening the dialog#From a link]]
    it("opens from a link that adds a task", async () => {
      const h = await setup({ open: false, files: { Home: "" }, settings: { dialogs: { addingFromLinks: "ask" } } });
      await h.openLink("obsidian://quiet-tasks?add=Buy%20milk");
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(title(h).value).toBe("Buy milk");
    });
  });

  describe("fields", () => {
    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields#Next Monday]]
    it("sets the date to the coming Monday, a week ahead on a Monday", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL, now: "2026-12-07T10:00" });
      await openDialog(h);
      await h.click(presets(h)[3]);
      expect(dates(h)[1].value).toBe("2026-12-14");
      h.modal.close();

      const s = await setup({ files: { Home: "" }, settings: ALL }); // Saturday 2026-12-05
      await openDialog(s);
      await s.click(presets(s)[3]);
      expect(dates(s)[1].value).toBe("2026-12-07");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields#Presets]]
    it("sets the date from Today, Tomorrow, In 2 days and Next Monday, and clears it with No date", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL, now: "2026-12-18T10:00" });
      await openDialog(h);
      const expected = ["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21"];
      for (const [i, date] of expected.entries()) {
        await h.click(presets(h)[i]);
        expect(dates(h)[1].value).toBe(date);
      }
      await h.click(presets(h)[4]);
      expect(dates(h)[1].value).toBe("");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields#Next Monday on a Sunday]]
    it("sets the date to the following day on a Sunday", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL, now: "2026-12-13T10:00" });
      await openDialog(h);
      await h.click(presets(h)[3]);
      expect(dates(h)[1].value).toBe("2026-12-14");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields#Live parsing preview]]
    it("previews the date and time recognized in the title", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      const preview = m(h).querySelector(".qx-smart-preview")!;
      expect(preview.classList).toContain("qx-hidden");
      await h.type(title(h), "Call mom tomorrow 3pm");
      expect(preview.classList).not.toContain("qx-hidden");
      expect(text(preview)).toContain("Tomorrow");
      expect(text(preview)).toContain("15:00");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields#Growing note field]]
    it("grows the note field with its content", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      const note = m(h).querySelector(".qx-add-note-inp") as HTMLTextAreaElement;
      // jsdom has no layout: let the content height follow the number of lines
      Object.defineProperty(note, "scrollHeight", { configurable: true, get: () => note.value.split("\n").length * 22 });
      await h.type(note, "one");
      expect(note.style.getPropertyValue("--qx-ta-h")).toBe("34px");
      await h.type(note, "one\ntwo\nthree\nfour");
      expect(note.style.getPropertyValue("--qx-ta-h")).toBe("88px");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields#Inputs and priority pills]]
    it("shows the start date, date and time inputs and the four priority pills", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      const caps = [...m(h).querySelectorAll(".qx-add-date-grid .qx-add-field-cap")].map((c) => text(c));
      // Start date, date, deadline and time
      expect(caps).toHaveLength(4);
      expect(dates(h)).toHaveLength(3);
      expect(m(h).querySelector(".qx-add-date-grid input[type=time]")).not.toBeNull();
      expect(priPills(h).map((p) => text(p.querySelector(".qx-pill-label")))).toEqual(["Important & urgent", "Important", "Urgent", "Normal"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields#List selector in the list's color]]
    it("shows the list selector in the color of the picked list", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: { ...ALL, listColors: { Work: "red" } } });
      await openDialog(h);
      expect(list(h).value).toBe("Home");
      expect(list(h).classList).not.toContain("c-red");
      await h.change(list(h), "Work");
      expect(list(h).classList).toContain("c-red");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields#Repeat selector]]
    it("offers No repeat and every day, weekday, week, month and year", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      const options = [...(m(h).querySelector(".qx-field-repeat") as HTMLSelectElement).options];
      expect(options.map((o) => o.value)).toEqual(["", "every day", "every weekday", "every week", "every month", "every year"]);
      expect(options.map((o) => o.text)).toEqual(REPEAT_LABELS);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields#Tag suggestions complete the tag under the cursor]]
    it("replaces only the tag under the cursor with the picked suggestion", async () => {
      const h = await setup({ files: { Home: "- [ ] x #travel #family" }, settings: ALL });
      await openDialog(h);
      await h.type(tagInput(h), "#fam #tra");
      const items = [...document.querySelectorAll(".suggestion-container .suggestion-item")];
      expect(items.map((i) => text(i))).toEqual(["#travel", "Add tag#tra"]);
      await h.click(items[0]);
      expect(tagInput(h).value.trim()).toBe("#fam #travel");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields#Add a new tag from the suggestions]]
    it("completes a new tag with Add tag and creates the task with the next Enter", async () => {
      const h = await setup({ files: { Home: "- [ ] x #travel" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Pack");
      await h.type(tagInput(h), "#fam trip");
      expect([...document.querySelectorAll(".suggestion-container .suggestion-item")].map((i) => text(i))).toEqual(["Add tag#trip"]);
      await h.press("Enter", {}, tagInput(h));
      expect(tagInput(h).value.trim()).toBe("#fam #trip");
      expect(h.modals).toHaveLength(1);
      await h.press("Enter", {}, tagInput(h));
      expect(h.lines("Home")).toEqual(["- [ ] x #travel", "- [ ] Pack #fam #trip"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields]]
    it("has title with preview, note, presets, date and time inputs, priority, list, repeat and tags", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: { ...ALL, listColors: { Work: "red" } } });
      await openDialog(h);
      expect(presets(h).map((p) => text(p.querySelector(".qx-pill-label")))).toEqual(["Today", "Tomorrow", "In 2 days", "Next Monday", "No date"]);
      expect(dates(h)).toHaveLength(3);
      expect(m(h).querySelector("input[type=time]")).not.toBeNull();
      expect(priPills(h).map((p) => text(p.querySelector(".qx-pill-label")))).toEqual(["Important & urgent", "Important", "Urgent", "Normal"]);
      expect([...(m(h).querySelector(".qx-field-repeat") as HTMLSelectElement).options].map((o) => o.value)).toEqual(["", "every day", "every weekday", "every week", "every month", "every year"]);
      expect(m(h).querySelector(".qx-add-note-inp")).not.toBeNull();

      await h.type(title(h), "Call Anna tomorrow !!");
      expect(m(h).querySelector(".qx-smart-preview")!.classList).not.toContain("qx-hidden");
      expect(text(m(h).querySelector(".qx-smart-preview"))).toBe("📅 TomorrowImportant & urgent");

      await h.change(list(h), "Work");
      expect(list(h).classList).toContain("c-red");

      // the tag suggestions complete the tag under the cursor
      h.modal.close();
      const t = await setup({ files: { Home: "- [ ] x #travel #family" }, settings: ALL });
      await openDialog(t);
      const inp = tagInput(t);
      await t.type(inp, "#work #tr");
      inp.setSelectionRange(inp.value.length, inp.value.length);
      await t.type(inp, "#work #tr");
      const items = [...document.querySelectorAll(".suggestion-container .suggestion-item")];
      expect(items.map((i) => text(i))).toEqual(["#travel", "Add tag#tr"]);
      await t.click(items[0]);
      expect(tagInput(t).value.trim()).toBe("#work #travel");
    });
  });

  describe("list input", () => {
    const items = () => [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")];
    const shown = () => items().map((e) => text(e));

    // @tg: verifies:: [[openspec:new-task-dialog#List input#All lists on focus]]
    it("suggests all lists and New list when the input gets focus", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: ALL });
      await openDialog(h);
      list(h).focus();
      await settle();
      expect(shown()).toEqual(["Home", "Work", "New list"]);
      expect(items()[2].querySelector("[data-icon='plus']")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:new-task-dialog#List input]]
    it("filters the lists by the typed text, prefix matches first, and picks one with Enter", async () => {
      const h = await setup({ files: { Home: "", Homework: "", "Wishlist home": "" }, settings: ALL });
      await openDialog(h);
      await h.type(list(h), "hom");
      expect(shown()).toEqual(["Home", "Homework", "Wishlist home", "New listhom"]);
      await h.press("ArrowDown", {}, list(h));
      await h.press("Enter", {}, list(h));
      expect(list(h).value).toBe("Homework");
      expect(h.modals).toHaveLength(1);
      await h.type(title(h), "a");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Homework")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#List input#Lists matched word by word]]
    it("matches the lists word by word, exact and in-order matches first", async () => {
      const h = await setup({ files: { "Home office": "", "Office at home": "", "Home garden office": "", Garden: "" }, settings: ALL });
      await openDialog(h);
      await h.type(list(h), "home office");
      expect(shown()).toEqual(["Home office", "Home garden office", "Office at home", "New list"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#List input#Name typed]]
    it("chooses the list whose name is typed, ignoring case, and reverts other text", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: ALL });
      await openDialog(h);
      await h.change(list(h), "work");
      expect(list(h).value).toBe("Work");
      await h.change(list(h), "Gardn");
      expect(list(h).value).toBe("Work");
      // Text left in the input when the task is created
      await h.type(list(h), "Gardn");
      await h.type(title(h), "a");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Work")).toEqual(["- [ ] a"]);
      expect(h.store.list("Gardn")).toBeFalsy();
    });

    // @tg: verifies:: [[openspec:new-task-dialog#List input#New list typed]]
    it("creates the typed list from New list and chooses it", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(list(h), "Garden");
      expect(shown()).toEqual(["New listGarden"]);
      await h.click(items()[0]);
      expect(h.store.list("Garden")).toBeTruthy();
      expect(list(h).value).toBe("Garden");
      expect(h.notices.at(-1)).toBe('Created "Garden"');
      await h.type(title(h), "dig");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Garden")).toEqual(["- [ ] dig"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#List input#New list without a name]]
    it("asks for the name when New list is picked without typing one", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      const dialog = await openDialog(h);
      list(h).focus();
      await settle();
      await h.click(items().find((e) => text(e) === "New list")!);
      expect(h.modals).toHaveLength(2);
      await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, "Garden");
      await h.click(h.button("OK", h.modal.contentEl));
      expect(h.store.list("Garden")).toBeTruthy();
      expect((dialog.querySelector(".qx-field-list") as HTMLInputElement).value).toBe("Garden");
    });
  });

  describe("date presets and inputs", () => {
    // @tg: verifies:: [[openspec:new-task-dialog#Date presets and inputs#Range badge]]
    it("shows 3 days for a range from 2026-12-08 to 2026-12-10", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.change(dates(h)[0], "2026-12-08");
      await h.change(dates(h)[1], "2026-12-10");
      const badge = m(h).querySelector(".qx-add-span-badge")!;
      expect(badge.classList).not.toContain("qx-hidden");
      expect(text(badge)).toBe("3 days");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Date presets and inputs#Preset selected]]
    it("shows Tomorrow as selected when picked without a start date", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.click(presets(h)[1]);
      expect(selectedPresets(h)).toEqual(["Tomorrow"]);
      expect(presets(h)[1].classList).toContain("is-on");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Date presets and inputs#No preset selected with a start date]]
    it("selects no preset once a start date is set", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.click(presets(h)[1]);
      expect(selectedPresets(h)).toEqual(["Tomorrow"]);
      await h.change(dates(h)[0], "2026-12-05");
      expect(dates(h)[1].value).toBe("2026-12-06");
      expect(selectedPresets(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Date presets and inputs#No date clears the start date]]
    it("clears both the start and the date with No date", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.change(dates(h)[0], "2026-12-08");
      await h.change(dates(h)[1], "2026-12-10");
      await h.click(presets(h)[4]);
      expect(dates(h)[0].value).toBe("");
      expect(dates(h)[1].value).toBe("");
      expect(m(h).querySelector(".qx-add-span-badge")!.classList).toContain("qx-hidden");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Date presets and inputs#Start date sets the date]]
    it("copies the start date to an empty date", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      expect(dates(h)[1].value).toBe("");
      await h.change(dates(h)[0], "2026-12-08");
      expect(dates(h)[1].value).toBe("2026-12-08");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Date presets and inputs#Keyboard navigation of pills]]
    it("moves the selection and the focus with → and keeps only the selected pill in the Tab order", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.click(presets(h)[0]);
      expect(document.activeElement).toBe(presets(h)[0]);
      await h.press("ArrowRight", {}, presets(h)[0]);
      expect(selectedPresets(h)).toEqual(["Tomorrow"]);
      expect(dates(h)[1].value).toBe("2026-12-06");
      expect(document.activeElement).toBe(presets(h)[1]);
      // roving tabindex: Tab leaves the group from the selected pill and lands in the next group
      expect(presets(h).map((p) => p.tabIndex)).toEqual([-1, 0, -1, -1, -1]);
      expect(priPills(h).filter((p) => p.tabIndex === 0)).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Date presets and inputs]]
    it("selects a preset only without start date, clears the start date with No date and is keyboard-navigable", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      expect(selectedPresets(h)).toEqual(["No date"]);
      await h.change(dates(h)[0], "2026-12-08");
      expect(dates(h)[1].value).toBe("2026-12-08");
      expect(selectedPresets(h)).toEqual([]);
      await h.click(presets(h)[4]);
      expect(dates(h)[0].value).toBe("");
      expect(dates(h)[1].value).toBe("");
      expect(selectedPresets(h)).toEqual(["No date"]);

      presets(h)[4].focus();
      await h.press("Home", {}, presets(h)[4]);
      expect(selectedPresets(h)).toEqual(["Today"]);
      expect(dates(h)[1].value).toBe("2026-12-05");
      await h.press("ArrowRight", {}, presets(h)[0]);
      expect(selectedPresets(h)).toEqual(["Tomorrow"]);
      priPills(h)[3].focus();
      await h.press("1", {}, priPills(h)[3]);
      expect(selectedPri(h)).toEqual(["Important & urgent"]);
    });
  });

  describe("presets from the context", () => {
    // @tg: verifies:: [[openspec:new-task-dialog#Presets from the context#From a day card]]
    it("presets the date of a day card in My week", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "week" } });
      const card = h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes("Dec 9"));
      // Dec 9 is in the next week of Saturday 2026-12-05
      expect(card).toBeUndefined();
      await h.click(h.byText(".qx-header button", "›"));
      const next = h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes("Dec 9"))!;
      await h.click(h.$$(".qx-sec-add-btn", next).at(-1)!);
      expect(dates(h)[1].value).toBe("2026-12-09");
      expect(selectedPresets(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Presets from the context#Missing list]]
    it("selects the first list when the preset list no longer exists", async () => {
      const h = await setup({ files: { Alpha: "", Beta: "" }, settings: ALL });
      h.ctx.lastAddList = "Old";
      await openDialog(h);
      expect(list(h).value).toBe("Alpha");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Presets from the context#Remember the list]]
    it("selects the list of the last created task the next time", async () => {
      const h = await setup({ files: { Alpha: "", Errands: "" }, settings: ALL });
      await openDialog(h);
      expect(list(h).value).toBe("Alpha");
      await h.type(title(h), "Buy stamps");
      await h.change(list(h), "Errands");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Errands")).toEqual(["- [ ] Buy stamps"]);
      await openDialog(h);
      expect(list(h).value).toBe("Errands");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Presets from the context#Priority and tag presets]]
    it("presets Important and the active tag from quadrant Ⅱ of the Matrix", async () => {
      const h = await setup({ files: { Home: "- [ ] x #errand" }, settings: ALL });
      await h.click(h.railItem("errand"));
      await h.click(h.railItem("Matrix"));
      await h.click(h.$(".qx-quad-card.q2 .qx-sec-add-btn")!);
      expect(selectedPri(h)).toEqual(["Important"]);
      expect(tagInput(h).value).toBe("#errand");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Presets from the context#From a schedule slot]]
    it("presets today and 15:00 from the empty 15:00 slot of the schedule", async () => {
      const h = await setup({ files: { Home: "" } });
      await h.click(h.railItem("Schedule"));
      await h.click(slot(h, "15:00"));
      expect(dates(h)[1].value).toBe("2026-12-05");
      expect((m(h).querySelector("input[type=time]") as HTMLInputElement).value).toBe("15:00");
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Presets from the context]]
    it("presets list, tag, time and priority, falls back to the first list and remembers the last list", async () => {
      const h = await setup({ files: { Alpha: "", Beta: "- [ ] x #t" }, settings: ALL });
      await h.click(h.$(".qx-list-section[data-list='Beta'] .qx-sec-add-btn")!);
      expect(list(h).value).toBe("Beta");
      await h.type(title(h), "one");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Beta")).toEqual(["- [ ] x #t", "- [ ] one"]);
      expect(h.notices.at(-1)).toBe('Added to "Beta"');

      await h.click(h.railItem("My day"));
      await openDialog(h);
      expect(list(h).value).toBe("Beta");
      h.modal.close();

      await h.click(h.railItem("t"));
      await openDialog(h);
      expect(tagInput(h).value).toBe("#t");
      h.modal.close();

      h.view.ctx.lastAddList = "Gone";
      await h.click(h.railItem("Matrix"));
      await h.click(h.$(".qx-quad-card.q3 .qx-sec-add-btn")!);
      expect(list(h).value).toBe("Alpha");
      expect(selectedPri(h)).toEqual(["Urgent"]);
    });
  });

  describe("creating the task", () => {
    // @tg: verifies:: [[openspec:new-task-dialog#Creating the task#Create with tags]]
    it("appends the task with the tags split at whitespace and commas", async () => {
      const h = await setup({ files: { Home: "- [ ] first" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Plan trip");
      await h.change(tagInput(h), "#travel, family");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Home")).toEqual(["- [ ] first", "- [ ] Plan trip #travel #family"]);
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Creating the task#Notice and close]]
    it("adds the task, shows Added to \"Home\" and closes", async () => {
      const h = await setup({ files: { Alpha: "", Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Buy bread");
      await h.change(list(h), "Home");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Home")).toEqual(["- [ ] Buy bread"]);
      expect(h.lines("Alpha")).toEqual([]);
      expect(h.notices.at(-1)).toBe('Added to "Home"');
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Creating the task#Parsed values take precedence]]
    it("uses the date parsed from the title over the date input", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL, now: "2026-12-18T10:00" });
      await openDialog(h);
      await h.change(dates(h)[1], "2026-12-20");
      await h.type(title(h), "Dentist tomorrow");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Home")).toEqual(["- [ ] Dentist 📅 2026-12-19"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Creating the task#Tags split at Chinese commas]]
    it("splits the tags at full-width commas and runs of spaces and drops repeated #", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Pack");
      await h.change(tagInput(h), "##travel，family  work");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Home")).toEqual(["- [ ] Pack #travel #family #work"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Creating the task#Empty note lines dropped]]
    it("writes only the non-empty note lines", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Read");
      await h.type(m(h).querySelector(".qx-add-note-inp") as HTMLTextAreaElement, "first\n\nsecond");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Home")).toEqual(["- [ ] Read", "  > first", "  > second"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Creating the task#Empty title]]
    it("adds nothing, stays open and focuses the title for an empty title", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "   ");
      (m(h).querySelector(".qx-add-note-inp") as HTMLTextAreaElement).focus();
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Home")).toEqual([]);
      expect(h.modals).toHaveLength(1);
      expect(document.activeElement).toBe(title(h));
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Creating the task]]
    it("splits tags at full-width commas, drops empty note lines, prefers parsed values and keeps the dialog open for an empty title", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.click(h.button("Create task", m(h)));
      expect(h.modals).toHaveLength(1);
      expect(document.activeElement).toBe(title(h));

      await h.type(title(h), "Pay rent every month");
      await h.change(tagInput(h), "a，b ##c");
      await h.type(m(h).querySelector(".qx-add-note-inp") as HTMLTextAreaElement, "line 1\n\n  \nline 2");
      await h.change(m(h).querySelector(".qx-field-repeat") as HTMLSelectElement, "every week");
      await h.click(h.button("Create task", m(h)));
      expect(h.lines("Home")).toEqual(["- [ ] Pay rent #a #b #c 🔁 every month", "  > line 1", "  > line 2"]);
    });
  });

  describe("create as done", () => {
    // @tg: verifies:: [[openspec:new-task-dialog#Create as done#Backfill today]]
    it("adds the task completed today", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Called the bank");
      await h.click(h.button("✓ Create as done", m(h)));
      expect(h.lines("Home")).toEqual(["- [x] Called the bank 📅 2026-12-05 ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Create as done#Backfill a past day]]
    it("dates the completed task with a past date and shows the notice", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Called the bank");
      await h.change(dates(h)[1], "2026-12-03");
      await h.click(h.button("✓ Create as done", m(h)));
      expect(h.lines("Home")).toEqual(["- [x] Called the bank 📅 2026-12-03 ✅ 2026-12-03"]);
      expect(h.notices.at(-1)).toBe('Added completed task to "Home"');
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Create as done]]
    it("uses the chosen date as date and completion date", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Filed report");
      await h.change(dates(h)[1], "2026-12-01");
      await h.click(h.button("✓ Create as done", m(h)));
      expect(h.lines("Home")).toEqual(["- [x] Filed report 📅 2026-12-01 ✅ 2026-12-01"]);
    });
  });

  describe("keyboard submission", () => {
    // @tg: verifies:: [[openspec:new-task-dialog#Keyboard submission#Pick a suggestion with Enter]]
    it("inserts the highlighted tag on Enter and keeps the dialog open", async () => {
      const h = await setup({ files: { Home: "- [ ] x #travel" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Trip");
      await h.type(tagInput(h), "#tr");
      expect(document.querySelector(".suggestion-container")).not.toBeNull();
      await h.press("Enter", {}, tagInput(h));
      expect(h.modals).toHaveLength(1);
      expect(tagInput(h).value.trim()).toBe("#travel");
      expect(h.lines("Home")).toEqual(["- [ ] x #travel"]);
      await h.press("Enter", {}, tagInput(h));
      expect(h.lines("Home")).toEqual(["- [ ] x #travel", "- [ ] Trip #travel"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Keyboard submission#Enter in the title]]
    it("creates the task and closes on Enter in the title", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Buy bread");
      await h.press("Enter", {}, title(h));
      expect(h.lines("Home")).toEqual(["- [ ] Buy bread"]);
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Keyboard submission#Shift+Enter in the title]]
    it("does not create the task on Shift+Enter or Alt+Enter in the title", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Buy bread");
      await h.press("Enter", { shift: true }, title(h));
      await h.press("Enter", { alt: true }, title(h));
      expect(h.lines("Home")).toEqual([]);
      expect(h.modals).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Keyboard submission#Enter in the note]]
    it("does not create the task on Enter in the note", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Buy bread");
      const note = m(h).querySelector(".qx-add-note-inp") as HTMLTextAreaElement;
      const ev = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
      note.dispatchEvent(ev);
      await settle();
      // the default action (a new line) is not prevented
      expect(ev.defaultPrevented).toBe(false);
      expect(h.lines("Home")).toEqual([]);
      expect(h.modals).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Keyboard submission#Ctrl+Enter in the note]]
    it.each([
      ["Ctrl+Enter", { ctrl: true }],
      ["Cmd+Enter", { meta: true }],
    ])("creates the task on %s in the note", async (_, mods) => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Buy bread");
      await h.press("Enter", mods, m(h).querySelector(".qx-add-note-inp"));
      expect(h.lines("Home")).toEqual(["- [ ] Buy bread"]);
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Keyboard submission#Ctrl+Shift+Enter creates as done]]
    it.each([
      ["Ctrl+Shift+Enter", { ctrl: true, shift: true }],
      ["Cmd+Shift+Enter", { meta: true, shift: true }],
    ])("creates the task as done on %s", async (_, mods) => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Called the bank");
      await h.press("Enter", mods, m(h).querySelector(".qx-add-note-inp"));
      expect(h.lines("Home")).toEqual(["- [x] Called the bank 📅 2026-12-05 ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Keyboard submission#Escape in the title]]
    it("closes without creating a task on Escape in the title", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Buy bread");
      await h.press("Escape", {}, title(h));
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Home")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Keyboard submission#Double submission]]
    it("creates only one task when Enter is pressed twice quickly", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "Buy bread");
      for (let i = 0; i < 2; i++) title(h).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] Buy bread"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Keyboard submission]]
    it("submits with Enter in the title, Ctrl+Enter in the note, creates as done with Ctrl+Shift+Enter and closes with Escape", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "one");
      await h.press("Enter", { shift: true }, title(h));
      expect(h.modals).toHaveLength(1);
      await h.press("Enter", {}, title(h));
      expect(h.lines("Home")).toEqual(["- [ ] one"]);

      await openDialog(h);
      await h.type(title(h), "two");
      const note = m(h).querySelector(".qx-add-note-inp") as HTMLTextAreaElement;
      await h.press("Enter", {}, note);
      expect(h.modals).toHaveLength(1);
      await h.press("Enter", { ctrl: true }, note);
      expect(h.lines("Home")).toEqual(["- [ ] one", "- [ ] two"]);

      await openDialog(h);
      await h.type(title(h), "three");
      await h.press("Enter", { ctrl: true, shift: true }, title(h));
      expect(h.lines("Home")[2]).toBe("- [x] three 📅 2026-12-05 ✅ 2026-12-05");

      await openDialog(h);
      await h.press("Escape", {}, title(h));
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Keyboard submission]]
    it("ignores a second submission while the first is in progress", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.type(title(h), "once");
      const create = h.button("Create task", m(h));
      create.click();
      create.click();
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] once"]);
    });
  });

  describe("shortcuts in tooltips", () => {
    // @tg: verifies:: [[openspec:new-task-dialog#Shortcuts in tooltips#Button tooltips]]
    it("names the shortcuts of Cancel, Create as done and Create task", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      const btns = [...m(h).querySelectorAll<HTMLButtonElement>(".qx-add-btns button:not(.qx-add-keep-open)")];
      expect(btns.map((b) => b.getAttribute("aria-label"))).toEqual(["Cancel (Esc)", "✓ Create as done (Ctrl+Shift+Enter)", "Create task (Ctrl+Enter)"]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Shortcuts in tooltips#Pill tooltips]]
    it("names the number key of every date preset and priority pill", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      expect(presets(h).map((p) => p.getAttribute("aria-label"))).toEqual(["Today (1)", "Tomorrow (2)", "In 2 days (3)", "Next Monday (4)", "No date (0)"]);
      expect(priPills(h).map((p) => p.getAttribute("aria-label"))).toEqual(["Important & urgent (1)", "Important (2)", "Urgent (3)", "Normal (0)"]);
    });
  });

  describe("list defaults", () => {
    const NOW = "2026-12-18T10:00"; // a Friday
    const ERRANDS_TODAY = "---\ndefault-date: today\ndefault-tags: [out]\n---\n# Errands\n";
    const files = (errands: string, more: Record<string, string> = {}) => ({ "Projects/Tasks/Errands.md": errands, Home: "", ...more });
    const due = (h: Harness) => dates(h)[1].value;
    const tasksOf = (h: Harness, name: string) => h.lines(name).filter((l) => l.startsWith("- "));
    /** Show the list in its own section, then press N */
    async function newTaskIn(h: Harness, name: string) {
      await h.click(h.$(`.qx-rail-lists [data-rail-key="lists:list:${name}"]`)!);
      h.root.focus();
      await h.press("n", {}, h.root);
      await h.advance(30);
    }
    async function weekCardAdd(h: Harness, label: string) {
      const find = () => h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes(label));
      if (!find()) await h.click(h.byText(".qx-header button", "›"));
      await h.click(h.$$(".qx-sec-add-btn", find()!).at(-1)!);
    }

    describe("presets", () => {
      // @tg: verifies:: [[openspec:new-task-dialog#Presets from the context#List defaults preset]]
      it("presets tomorrow and #out for Errands with default-date: tomorrow and default-tags: [out]", async () => {
        const h = await setup({ files: files("---\ndefault-date: tomorrow\ndefault-tags: [out]\n---\n# Errands\n"), now: NOW });
        await newTaskIn(h, "Errands");
        expect(list(h).value).toBe("Errands");
        expect(due(h)).toBe("2026-12-19");
        expect(selectedPresets(h)).toEqual(["Tomorrow"]);
        expect(tagInput(h).value).toBe("#out");
        await h.type(title(h), "Buy stamps");
        await h.click(h.button("Create task", m(h)));
        expect(tasksOf(h, "Errands")).toEqual(["- [ ] Buy stamps #out 📅 2026-12-19"]);
      });

      // @tg: verifies:: [[openspec:new-task-dialog#Presets from the context#Context date wins over the list default]]
      it("keeps the date of the card of 2026-12-22 in My week over the default date of Errands", async () => {
        const h = await setup({ files: files(ERRANDS_TODAY), settings: { defaultSection: "week" }, now: NOW });
        h.ctx.lastAddList = "Errands";
        await weekCardAdd(h, "Dec 22");
        expect(list(h).value).toBe("Errands");
        expect(due(h)).toBe("2026-12-22");
        expect(tagInput(h).value).toBe("#out");
      });

      // @tg: verifies:: [[openspec:new-task-dialog#Presets from the context#Context tag and default tags]]
      it("fills in the active tag #urgent and then #out", async () => {
        const h = await setup({ files: files(ERRANDS_TODAY, { Work: "- [ ] x #urgent" }), now: NOW });
        await h.click(h.railItem("urgent"));
        await newTaskIn(h, "Errands");
        expect(tagInput(h).value).toBe("#urgent #out");
      });
    });

    describe("in the dialog", () => {
      // @tg: verifies:: [[openspec:new-task-dialog#List defaults in the dialog#Switch to a list with defaults]]
      it("fills in today and #out after #family when Errands is chosen", async () => {
        const h = await setup({ files: files(ERRANDS_TODAY), settings: ALL, now: NOW });
        h.ctx.lastAddList = "Home";
        await openDialog(h);
        expect(due(h)).toBe("");
        await h.type(tagInput(h), "#family");
        await h.change(list(h), "Errands");
        expect(due(h)).toBe("2026-12-18");
        expect(tagInput(h).value).toBe("#family #out");
      });

      // @tg: verifies:: [[openspec:new-task-dialog#List defaults in the dialog#Switch away from a list with defaults]]
      it("takes out the date and #out of Errands when Home is chosen", async () => {
        const h = await setup({ files: files(ERRANDS_TODAY), settings: ALL, now: NOW });
        h.ctx.lastAddList = "Errands";
        await openDialog(h);
        expect([due(h), tagInput(h).value]).toEqual(["2026-12-18", "#out"]);
        await h.change(list(h), "Home");
        expect([due(h), tagInput(h).value]).toEqual(["", ""]);
        expect(selectedPresets(h)).toEqual(["No date"]);
      });

      // @tg: verifies:: [[openspec:new-task-dialog#List defaults in the dialog#Date set by the user is kept]]
      it("keeps 2026-12-24 set by the user when Work with default-date: tomorrow is chosen", async () => {
        const h = await setup({ files: files(ERRANDS_TODAY, { "Projects/Tasks/Work.md": "---\ndefault-date: tomorrow\n---\n# Work\n" }), settings: ALL, now: NOW });
        h.ctx.lastAddList = "Errands";
        await openDialog(h);
        await h.change(dates(h)[1], "2026-12-24");
        await h.change(list(h), "Work");
        expect(due(h)).toBe("2026-12-24");
        expect(tagInput(h).value).toBe("");
      });

      // @tg: verifies:: [[openspec:new-task-dialog#List defaults in the dialog#Context date is kept on a switch]]
      it("keeps the card's date 2026-12-22 and adds #out when Errands is chosen", async () => {
        const h = await setup({ files: files(ERRANDS_TODAY), settings: { defaultSection: "week" }, now: NOW });
        h.ctx.lastAddList = "Home";
        await weekCardAdd(h, "Dec 22");
        await h.change(list(h), "Errands");
        expect(due(h)).toBe("2026-12-22");
        expect(tagInput(h).value).toBe("#out");
      });

      // @tg: verifies:: [[openspec:new-task-dialog#List defaults in the dialog#Removed default is not applied]]
      it("adds Buy stamps without a date and a tag after No date is picked and #out deleted", async () => {
        const h = await setup({ files: files(ERRANDS_TODAY), settings: ALL, now: NOW });
        h.ctx.lastAddList = "Errands";
        await openDialog(h);
        await h.click(presets(h).find((p) => text(p.querySelector(".qx-pill-label")) === "No date")!);
        await h.type(tagInput(h), "");
        await h.type(title(h), "Buy stamps");
        await h.click(h.button("Create task", m(h)));
        expect(tasksOf(h, "Errands")).toEqual(["- [ ] Buy stamps"]);
      });

      // @tg: verifies:: [[openspec:new-task-dialog#List defaults in the dialog#Opened in Unscheduled]]
      it("fills in #out but no date when opened from + in the header of Unscheduled", async () => {
        const h = await setup({ files: files(ERRANDS_TODAY), now: NOW });
        h.ctx.lastAddList = "Errands";
        await h.click(h.railItem("Unscheduled"));
        await openDialog(h);
        expect(list(h).value).toBe("Errands");
        expect(due(h)).toBe("");
        expect(tagInput(h).value).toBe("#out");
        await h.change(list(h), "Home");
        await h.change(list(h), "Errands");
        expect(due(h)).toBe("");
        await h.type(title(h), "Buy stamps");
        await h.click(h.button("Create task", m(h)));
        expect(tasksOf(h, "Errands")).toEqual(["- [ ] Buy stamps #out"]);
      });

      // @tg: verifies:: [[openspec:new-task-dialog#List defaults in the dialog#Tag already present]]
      it("does not add #out when the active tag #Out is filled in already", async () => {
        const h = await setup({ files: files(ERRANDS_TODAY, { Work: "- [ ] x #Out" }), now: NOW });
        await h.click(h.railItem("Out"));
        await newTaskIn(h, "Errands");
        expect(tagInput(h).value).toBe("#Out");
        await h.change(list(h), "Home");
        expect(tagInput(h).value).toBe("#Out");
      });

      // @tg: verifies:: [[openspec:new-task-dialog#List defaults in the dialog#New list from the list input]]
      it("takes out the defaults of Errands when New list Garden is picked", async () => {
        const h = await setup({ files: files(ERRANDS_TODAY), settings: ALL, now: NOW });
        h.ctx.lastAddList = "Errands";
        await openDialog(h);
        await h.type(list(h), "Garden");
        await h.click(document.querySelector<HTMLElement>(".suggestion-container .suggestion-item")!);
        expect(list(h).value).toBe("Garden");
        expect([due(h), tagInput(h).value]).toEqual(["", ""]);
      });

      // @tg: verifies:: [[openspec:new-task-dialog#List defaults in the dialog#Keep open keeps the fields]]
      it("keeps the defaults of Errands in the fields for the next task with Keep open", async () => {
        const h = await setup({ files: files(ERRANDS_TODAY), settings: ALL, now: NOW });
        h.ctx.lastAddList = "Errands";
        await openDialog(h);
        await h.click(m(h).querySelector(".qx-add-keep-open")!);
        await h.type(title(h), "one");
        await h.click(h.button("Create task", m(h)));
        expect(h.modals).toHaveLength(1);
        expect([due(h), tagInput(h).value]).toEqual(["2026-12-18", "#out"]);
        await h.type(title(h), "two");
        await h.click(h.button("Create task", m(h)));
        expect(tasksOf(h, "Errands")).toEqual(["- [ ] one #out 📅 2026-12-18", "- [ ] two #out 📅 2026-12-18"]);
      });
    });
  });
});

describe("deadline in the dialog", () => {
  const deadline = (h: Harness) => m(h).querySelector(".qx-field-deadline") as HTMLInputElement;
  async function create(h: Harness, t: string, preset: string | null, dl: string) {
    await openDialog(h);
    await h.type(title(h), t);
    if (preset) await h.click(presets(h).find((p) => text(p.querySelector(".qx-pill-label")) === preset)!);
    await h.change(deadline(h), dl);
    await h.click(h.button("Create task", m(h)));
  }

  // @tg: verifies:: [[openspec:new-task-dialog#Deadline in the dialog#Date and deadline]]
  it("creates the task with its date and the deadline", async () => {
    const h = await setup({ files: { Home: "" }, settings: ALL });
    await openDialog(h);
    expect(deadline(h).value).toBe("");
    h.modal.close();
    await create(h, "Report", "Tomorrow", "2026-12-11");
    expect(h.lines("Home")).toEqual(["- [ ] Report 📅 2026-12-06 🗓️ 2026-12-11"]);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Deadline in the dialog#Deadline without a date]]
  it("creates a deadline-only task with No date", async () => {
    const h = await setup({ files: { Home: "" }, settings: ALL });
    await create(h, "Tax return", "No date", "2026-12-31");
    expect(h.lines("Home")).toEqual(["- [ ] Tax return 🗓️ 2026-12-31"]);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Deadline in the dialog#Deadline typed in the title]]
  it("prefers a deadline typed in the title", async () => {
    const h = await setup({ files: { Home: "" }, settings: ALL });
    await create(h, "Report due friday", null, "2026-12-31");
    expect(h.store.list("Home")!.tasks[0]).toMatchObject({ title: "Report", deadline: "2026-12-11" });
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Deadline in the dialog]]
  it("keeps the deadline when a date preset is picked", async () => {
    const h = await setup({ files: { Home: "" }, settings: ALL });
    await openDialog(h);
    await h.change(deadline(h), "2026-12-11");
    for (const p of presets(h)) await h.click(p);
    expect(deadline(h).value).toBe("2026-12-11");
  });
});

describe("templates in the dialog", () => {
  const TT = "Projects/Templates/Tasks";
  const tpl = (name: string, body: string) => ({ [`${TT}/${name}.md`]: `# ${name}\n\n${body}\n` });
  const trip = tpl("Trip", "- [ ] Trip 📅 {{date}} #travel [important::yes]\n  - [ ] Book flights 📅 {{date-14d}}\n  - [ ] Pack");
  const suggestions = () => [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")].map((el) => text(el));
  const subTitles = (h: Harness) => [...m(h).querySelectorAll<HTMLInputElement>(".qx-subtask input[type=text]")].map((i) => i.value);
  const templateButton = (h: Harness) => m(h).querySelector(".qx-add-template-btn") as HTMLElement | null;

  /** Open the dialog with the date 2026-12-24 and pick the template named by `query` by typing it */
  async function pickTyped(h: Harness, query: string, date: string | null = "2026-12-24") {
    await h.runCommand("Quick add task");
    if (date) await h.change(dates(h)[1], date);
    await h.type(title(h), query);
    await h.press("Enter", {}, title(h));
  }

  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog#Pick a template by typing]]
  it("fills the fields and subtasks from the template picked by typing", async () => {
    const h = await setup({ files: { Home: "", ...trip }, open: false });
    await pickTyped(h, "/tr");
    expect(h.modals).toHaveLength(1);
    expect(title(h).value).toBe("Trip");
    expect(tagInput(h).value).toBe("#travel");
    expect(selectedPri(h)).toEqual(["Important"]);
    expect(dates(h)[1].value).toBe("2026-12-24");
    expect(subTitles(h)).toEqual(["Book flights", "Pack"]);
    expect(h.lines("Home")).toEqual([]);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog#Create from the template]]
  it("creates the task and its subtasks with the dates of the template's day", async () => {
    const h = await setup({ files: { Home: "", ...trip }, open: false });
    await pickTyped(h, "/tr");
    await h.type(title(h), "Trip to Oslo");
    await h.click(h.button("Create task", m(h)));
    expect(h.lines("Home")).toEqual(["- [ ] Trip to Oslo #travel 📅 2026-12-24 [important::yes]", "  - [ ] Book flights 📅 2026-12-10", "  - [ ] Pack"]);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog#Template button]]
  it("suggests all task templates from the Template button", async () => {
    const h = await setup({ files: { Home: "", ...trip, ...tpl("Packing", "- [ ] Pack") }, open: false });
    await h.runCommand("Quick add task");
    // an icon button inside the title field, with no text
    expect(templateButton(h)!.parentElement).toBe(title(h).parentElement);
    expect(templateButton(h)!.parentElement!.classList.contains("has-template-btn")).toBe(true);
    expect(text(templateButton(h)!)).toBe("");
    expect(templateButton(h)!.getAttribute("aria-label")).toBe("Pick a template (or type / in the title)");
    await h.click(templateButton(h)!);
    expect(suggestions()).toEqual(["Packing", "Trip"]);
    expect(document.activeElement).toBe(title(h));
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog#No templates, no button]]
  it("shows no Template button and no suggestions without task templates", async () => {
    const h = await setup({ files: { Home: "" }, open: false });
    await h.runCommand("Quick add task");
    expect(templateButton(h)).toBeNull();
    await h.type(title(h), "/x");
    expect(suggestions()).toEqual([]);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog#Date from the template]]
  it("sets the date from the template's offset when the dialog has none", async () => {
    const h = await setup({ files: { Home: "", ...tpl("Invoice", "- [ ] Send invoice 📅 {{date+3d}}") }, open: false, now: "2026-12-20T10:00" });
    await pickTyped(h, "/invoice", null);
    expect(dates(h)[1].value).toBe("2026-12-23");
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog#Nested subtasks carried along]]
  it("carries the note and subtasks of a template's subtask along without showing them", async () => {
    const h = await setup({ files: { Home: "", ...tpl("Trip", "- [ ] Trip\n  - [ ] Pack\n    > see list\n    - [ ] Charger") }, open: false });
    await pickTyped(h, "/trip", null);
    expect(subTitles(h)).toEqual(["Pack"]);
    await h.click(h.button("Create task", m(h)));
    expect(h.lines("Home")).toEqual(["- [ ] Trip", "  - [ ] Pack", "    > see list", "    - [ ] Charger"]);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog#Removed and renamed template subtasks]]
  it("creates the subtasks as renamed and removed in the dialog", async () => {
    const h = await setup({ files: { Home: "", ...tpl("AB", "- [ ] AB\n  - [ ] A 📅 {{date-1d}}\n  - [ ] B") }, open: false });
    await pickTyped(h, "/ab");
    const inputs = [...m(h).querySelectorAll<HTMLInputElement>(".qx-subtask input[type=text]")];
    await h.change(inputs[0], "A2");
    await h.click(m(h).querySelectorAll(".qx-subtask button")[1]);
    await h.click(h.button("Create task", m(h)));
    expect(h.lines("Home")).toEqual(["- [ ] AB 📅 2026-12-24", "  - [ ] A2 📅 2026-12-23"]);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog#Date cleared after picking]]
  it("counts from today when the date is cleared after picking", async () => {
    const h = await setup({ files: { Home: "", ...tpl("Trip", "- [ ] Trip 📅 {{date}}\n  - [ ] Pack 📅 {{date-1d}}") }, open: false, now: "2026-12-20T10:00" });
    await pickTyped(h, "/trip", null);
    expect(dates(h)[1].value).toBe("2026-12-20");
    await h.click(presets(h).find((p) => text(p) === "No date")!);
    await h.click(h.button("Create task", m(h)));
    expect(h.lines("Home")).toEqual(["- [ ] Trip", "  - [ ] Pack 📅 2026-12-19"]);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog#Calculated dates and times]]
  it("fills in calculated dates and times and follows a changed date", async () => {
    const body = "- [ ] Rent 🛫 {{startofmonth(date)}} 📅 {{date+1M}} ⏰ {{time+30m}} 🗓️ {{date+2M}}\n  - [ ] Check 📅 {{date}}";
    const h = await setup({ files: { Home: "", ...tpl("Rent", body) }, open: false, now: "2026-12-20T10:00" });
    await pickTyped(h, "/rent", null);
    expect([dates(h)[0].value, dates(h)[1].value, (m(h).querySelector(".qx-field-deadline") as HTMLInputElement).value]).toEqual(["2026-12-01", "2027-01-20", "2027-02-20"]);
    await h.change(dates(h)[1], "2027-01-31");
    await h.click(h.button("Create task", m(h)));
    const lines = h.lines("Home");
    expect(lines[0]).toContain("⏰ 10:30");
    expect(lines[0]).toContain("📅 2027-01-31");
    expect(lines[0]).not.toContain("{{");
    expect(lines[1]).toBe("  - [ ] Check 📅 2026-12-31");
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog#Date of the template left unchanged]]
  it("counts from today while the date is the one from the template", async () => {
    const h = await setup({ files: { Home: "", ...tpl("Report", "- [ ] Report {{date:D MMM}} 🛫 {{date+1d}} 📅 {{endofmonth(date)}}") }, open: false, now: "2026-12-24T10:00" });
    await pickTyped(h, "/report", null);
    await h.click(h.button("Create task", m(h)));
    expect(h.lines("Home")).toEqual(["- [ ] Report 24 Dec 🛫 2026-12-25 📅 2026-12-31"]);
  });

  // @tg: verifies:: [[openspec:templates#Placeholders without a value]]
  it("says at once why a date has no value, and on Create task why a text has none", async () => {
    const h = await setup({ files: { Home: "", ...tpl("Mail", "- [ ] Mail {{name}} 📅 {{date+5}}") }, open: false });
    await pickTyped(h, "/mail", null);
    expect(dates(h)[1].value).toBe("");
    expect(h.notices).toEqual(["Left as written in the template:\n{{date+5}}: Can't add a date and a number. Give the number a unit, such as 5d."]);
    await h.click(h.button("Create task", m(h)));
    expect(h.lines("Home")).toEqual(["- [ ] Mail {{name}} 📅 {{date+5}}"]);
    expect(h.notices.at(-1)).toBe('Left as written in the template:\n{{name}}: There is no field "name".');
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog#One undo step for a template task]]
  it("undoes the task and its subtasks together", async () => {
    const h = await setup({ files: { Home: "", ...tpl("Three", "- [ ] Three\n  - [ ] a\n  - [ ] b\n  - [ ] c") }, settings: ALL });
    await h.click(h.$(".qx-header-add")!);
    await h.type(title(h), "/three");
    await h.press("Enter", {}, title(h));
    await h.click(h.button("Create task", m(h)));
    expect(h.lines("Home")).toHaveLength(4);
    h.root.focus();
    await h.press("z", { ctrl: true }, h.root);
    expect(h.lines("Home")).toEqual([]);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog#Placeholders shown as written]]
  it("shows the placeholders of the title and note as written and fills them in on Create task", async () => {
    const h = await setup({ files: { "Work/Website": "", ...tpl("Review", "- [ ] Review {{title}} {{date:D MMM}}\n  > by {{date+1d}}") }, open: false });
    await h.runCommand("Quick add task");
    await h.change(list(h), "Work/Website");
    await h.change(dates(h)[1], "2026-12-24");
    await h.type(title(h), "/review");
    await h.press("Enter", {}, title(h));
    expect(title(h).value).toBe("Review {{title}} {{date:D MMM}}");
    expect((m(h).querySelector(".qx-add-note-inp") as HTMLTextAreaElement).value).toBe("by {{date+1d}}");
    await h.click(h.button("Create task", m(h)));
    expect(h.lines("Work/Website")).toEqual(["- [ ] Review Website 24 Dec 📅 2026-12-24", "  > by 2026-12-25"]);
  });

  // @tg: verifies:: [[openspec:templates#Template suggestions]]
  it("closes the suggestions with Escape and keeps the dialog and the text", async () => {
    const h = await setup({ files: { Home: "", ...trip }, open: false });
    await h.runCommand("Quick add task");
    await h.type(title(h), "/tr");
    expect(suggestions()).toEqual(["Trip"]);
    await h.press("Escape", {}, title(h));
    expect(suggestions()).toEqual([]);
    expect(h.modals).toHaveLength(1);
    expect(title(h).value).toBe("/tr");
  });
});
