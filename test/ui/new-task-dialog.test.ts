// @vitest-environment jsdom
// UI tests for openspec/specs/new-task-dialog/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { settle, setup, text } from "./harness";

const ALL = { defaultSection: "list" as const };
const m = (h: Harness) => h.modal.contentEl;
const title = (h: Harness) => m(h).querySelector(".sx-add-title-inp") as HTMLInputElement;
const dates = (h: Harness) => m(h).querySelectorAll<HTMLInputElement>("input[type=date]");
const presets = (h: Harness) => [...m(h).querySelectorAll<HTMLElement>(".sx-add-pills")[0].querySelectorAll<HTMLElement>(".sx-add-pill")];
const selectedPresets = (h: Harness) => presets(h).filter((p) => p.getAttribute("aria-checked") === "true").map((p) => text(p.querySelector(".sx-pill-label")));
const priPills = (h: Harness) => [...m(h).querySelectorAll<HTMLElement>(".sx-pri-pill")];
const selectedPri = (h: Harness) => priPills(h).filter((p) => p.getAttribute("aria-checked") === "true").map((p) => text(p.querySelector(".sx-pill-label")));
const tagInput = (h: Harness) => m(h).querySelector(".sx-add-tag-inp") as HTMLInputElement;
const list = (h: Harness) => m(h).querySelector(".sx-field-list") as HTMLSelectElement;

async function openDialog(h: Harness) {
  await h.click(h.$(".sx-header-add")!);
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

      await h.click(h.$(".sx-logo-add")!);
      expect(h.modals).toHaveLength(1);
      h.modal.close();

      await h.contextmenu(h.$(".sx-list-sec-head")!);
      await h.chooseMenu("New task");
      expect(h.modal.titleEl.textContent).toBe("New task");
    });
  });

  describe("fields", () => {
    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields#Next Monday]]
    it("sets the due date to the coming Monday, a week ahead on a Monday", async () => {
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

    // @tg: verifies:: [[openspec:new-task-dialog#Dialog fields]]
    it("has title with preview, note, presets, date and time inputs, priority, list, repeat and tags", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: { ...ALL, listColors: { Work: "red" } } });
      await openDialog(h);
      expect(presets(h).map((p) => text(p.querySelector(".sx-pill-label")))).toEqual(["Today", "Tomorrow", "In 2 days", "Next Monday", "No date"]);
      expect(dates(h)).toHaveLength(2);
      expect(m(h).querySelector("input[type=time]")).not.toBeNull();
      expect(priPills(h).map((p) => text(p.querySelector(".sx-pill-label")))).toEqual(["Important & urgent", "Important", "Urgent", "Normal"]);
      expect([...(m(h).querySelector(".sx-field-repeat") as HTMLSelectElement).options].map((o) => o.value)).toEqual(["", "every day", "every weekday", "every week", "every month", "every year"]);
      expect(m(h).querySelector(".sx-add-note-inp")).not.toBeNull();

      await h.type(title(h), "Call Anna tomorrow !!");
      expect(m(h).querySelector(".sx-smart-preview")!.classList).not.toContain("sx-hidden");
      expect(text(m(h).querySelector(".sx-smart-preview"))).toBe("📅 TomorrowImportant & urgent");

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
      expect(items.map((i) => text(i))).toEqual(["#travel"]);
      await t.click(items[0]);
      expect(tagInput(t).value.trim()).toBe("#work #travel");
    });
  });

  describe("date presets and inputs", () => {
    // @tg: verifies:: [[openspec:new-task-dialog#Date presets and inputs#Range badge]]
    it("shows 3 days for a range from 2026-12-08 to 2026-12-10", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.change(dates(h)[0], "2026-12-08");
      await h.change(dates(h)[1], "2026-12-10");
      const badge = m(h).querySelector(".sx-add-span-badge")!;
      expect(badge.classList).not.toContain("sx-hidden");
      expect(text(badge)).toBe("3 days");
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
    it("presets the due date of a day card in My week", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "week" } });
      const card = h.$$(".sx-day-card").find((c) => text(c.querySelector(".sx-day-card-title")).includes("Dec 9"));
      // Dec 9 is in the next week of Saturday 2026-12-05
      expect(card).toBeUndefined();
      await h.click(h.byText(".sx-header button", "›"));
      const next = h.$$(".sx-day-card").find((c) => text(c.querySelector(".sx-day-card-title")).includes("Dec 9"))!;
      await h.click(h.$$(".sx-sec-add-btn", next).at(-1)!);
      expect(dates(h)[1].value).toBe("2026-12-09");
      expect(selectedPresets(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:new-task-dialog#Presets from the context]]
    it("presets list, tag, time and priority, falls back to the first list and remembers the last list", async () => {
      const h = await setup({ files: { Alpha: "", Beta: "- [ ] x #t" }, settings: ALL });
      await h.click(h.$(".sx-list-section[data-list='Beta'] .sx-sec-add-btn")!);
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
      await h.click(h.$(".sx-quad-card.q3 .sx-sec-add-btn")!);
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

    // @tg: verifies:: [[openspec:new-task-dialog#Creating the task]]
    it("splits tags at full-width commas, drops empty note lines, prefers parsed values and keeps the dialog open for an empty title", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await openDialog(h);
      await h.click(h.button("Create task", m(h)));
      expect(h.modals).toHaveLength(1);
      expect(document.activeElement).toBe(title(h));

      await h.type(title(h), "Pay rent every month");
      await h.change(tagInput(h), "a，b ##c");
      await h.type(m(h).querySelector(".sx-add-note-inp") as HTMLTextAreaElement, "line 1\n\n  \nline 2");
      await h.change(m(h).querySelector(".sx-field-repeat") as HTMLSelectElement, "every week");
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

    // @tg: verifies:: [[openspec:new-task-dialog#Create as done]]
    it("uses the chosen due date as date and completion date", async () => {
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
      const note = m(h).querySelector(".sx-add-note-inp") as HTMLTextAreaElement;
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
});
