// @vitest-environment jsdom
// UI tests for openspec/specs/templates/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, TASKS, TEMPLATES, text } from "./harness";

const ALL = { defaultSection: "all" as const };
const TT = `${TEMPLATES}/Tasks`;
const LT = `${TEMPLATES}/Lists`;
/** A task template file */
const task = (name: string, body: string) => ({ [`${TT}/${name}.md`]: `# ${name.slice(name.lastIndexOf("/") + 1)}\n\n${body}\n` });
/** A list template file */
const list = (name: string, body: string) => ({ [`${LT}/${name}.md`]: body });
const suggestions = () => [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")].map((el) => text(el));
const field = (h: Harness) => h.$(".qx-addrow-input") as HTMLInputElement;
const section = (h: Harness, name: string) => h.$(`.qx-list-section[data-list='${name}']`)!;

async function openField(h: Harness, name: string) {
  await h.click(h.$("button.qx-addrow", section(h, name))!);
  return field(h);
}

/** Type `/query` into the "Add task" field of a list section and pick the first suggestion */
async function useInField(h: Harness, listName: string, query: string) {
  const input = await openField(h, listName);
  await h.type(input, query);
  await h.press("Enter", {}, input);
  return input;
}

async function saveTaskAs(h: Harness, title: string, name: string | null) {
  await h.contextmenu(h.$(".qx-task-line", h.row(title))!);
  await h.chooseMenu("Save as template…");
  const input = h.modal.contentEl.querySelector("input") as HTMLInputElement;
  if (name !== null) await h.type(input, name);
  await h.click(h.button("OK", h.modal.contentEl));
}

async function saveListAs(h: Harness, listName: string, name: string) {
  await h.contextmenu(h.$(`.qx-rail-lists [data-rail-key="lists:list:${listName}"]`)!);
  await h.chooseMenu("Save as template…");
  await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, name);
  await h.click(h.button("OK", h.modal.contentEl));
}

/** Lines of a file without the empty ones */
const linesOf = (content: string | undefined) => (content ?? "").split("\n").filter((l) => l.trim());

describe("templates", () => {
  describe("template files", () => {
    // @tg: verifies:: [[openspec:templates#Template files#Task and list templates]]
    it("offers the files of the two subfolders as task and list templates", async () => {
      const h = await setup({
        files: { Home: "", ...task("Packing", "- [ ] Pack"), ...task("Travel/Visa", "- [ ] Visa"), ...list("Project", "# Project\n\n- [ ] Design\n"), [`${TEMPLATES}/Readme.md`]: "- [ ] not a template\n" },
        settings: ALL,
      });
      const input = await openField(h, "Home");
      await h.type(input, "/");
      expect(suggestions()).toEqual(["Packing", "Travel/Visa"]);
      await h.press("Escape", {}, input);
      await h.runCommand("Open template…");
      expect((h.modal as unknown as { shownTexts: string[] }).shownTexts).toEqual(["Packing", "Travel/Visa", "Project"]);
    });

    // @tg: verifies:: [[openspec:templates#Template files#Template edited outside the plugin]]
    it("offers a template under its new name after it was renamed in the vault", async () => {
      const h = await setup({ files: { Home: "", ...task("Packing", "- [ ] Pack") }, settings: ALL });
      const input = await openField(h, "Home");
      await h.type(input, "/");
      expect(suggestions()).toEqual(["Packing"]);
      await h.press("Escape", {}, input);
      await h.vault.rename(h.vault.getAbstractFileByPath(`${TT}/Packing.md`)!, `${TT}/Trip.md`);
      await h.type(input, "/");
      expect(suggestions()).toEqual(["Trip"]);
    });
  });

  describe("date placeholders", () => {
    // @tg: verifies:: [[openspec:templates#Date placeholders#Dates around the template's day]]
    it("dates the task and its subtask around the template's day", async () => {
      const h = await setup({ files: { Home: "", ...task("Flights", "- [ ] Book flights 📅 {{date-2w}}\n  - [ ] Check in 🛫 {{date-1d}} 📅 {{date}}") }, settings: ALL, now: "2026-12-24T10:00" });
      await useInField(h, "Home", "/flights");
      expect(h.lines("Home")).toEqual(["- [ ] Book flights 📅 2026-12-10", "  - [ ] Check in 🛫 2026-12-23 📅 2026-12-24"]);
    });

    // @tg: verifies:: [[openspec:templates#Date placeholders#Lenient spelling]]
    it("reads spaces and upper-case letters inside the braces", async () => {
      const h = await setup({ files: { Home: "", ...task("Unpack", "- [ ] Unpack 📅 {{ Date + 3D }}") }, settings: ALL, now: "2026-12-24T10:00" });
      await useInField(h, "Home", "/unpack");
      expect(h.lines("Home")).toEqual(["- [ ] Unpack 📅 2026-12-27"]);
    });

    // @tg: verifies:: [[openspec:templates#Date placeholders#Month boundary]]
    it("counts a week across the end of the year", async () => {
      const h = await setup({ files: { Home: "", ...task("Follow", "- [ ] Follow up 📅 {{date+1w}}") }, settings: ALL, now: "2026-12-30T10:00" });
      await useInField(h, "Home", "/follow");
      expect(h.lines("Home")).toEqual(["- [ ] Follow up 📅 2027-01-06"]);
    });
  });

  describe("expressions in placeholders", () => {
    // @tg: verifies:: [[openspec:templates#Date placeholders#Calculated dates]]
    it("dates tasks with functions, months and the setting for the week's first day", async () => {
      const body = "- [ ] Report 📅 {{endofmonth(date)}}\n  - [ ] Plan 🛫 {{startofweek(date)}} 📅 {{date+1M}}";
      const h = await setup({ files: { Home: "", ...task("Report", body) }, settings: { ...ALL, weekStartsOn: "sunday" }, now: "2026-12-24T10:00" });
      await useInField(h, "Home", "/report");
      expect(h.lines("Home")).toEqual(["- [ ] Report 📅 2026-12-31", "  - [ ] Plan 🛫 2026-12-20 📅 2027-01-24"]);
    });

    // @tg: verifies:: [[openspec:templates#Time placeholders#Time after the current one]]
    it("sets the time from the current time", async () => {
      const h = await setup({ files: { Home: "", ...task("Call", "- [ ] Call back 📅 {{date}} ⏰ {{time+1h}}") }, settings: ALL, now: "2026-12-24T10:00" });
      await useInField(h, "Home", "/call");
      expect(h.lines("Home")).toEqual(["- [ ] Call back 📅 2026-12-24 ⏰ 11:00"]);
    });

    // @tg: verifies:: [[openspec:templates#Placeholders without a value#Mistake in a date]]
    it("keeps a date placeholder without a value and says why in one notice", async () => {
      const h = await setup({ files: { Home: "", ...task("Rent", "- [ ] Rent {{amount}} 📅 {{date+1m}}\n  - [ ] Transfer 📅 {{date}}") }, settings: ALL, now: "2026-12-24T10:00" });
      await useInField(h, "Home", "/rent");
      expect(h.lines("Home")).toEqual(["- [ ] Rent {{amount}} 📅 {{date+1m}}", "  - [ ] Transfer 📅 2026-12-24"]);
      expect(h.notices.at(-1)).toBe(
        'Left as written in the template:\n{{date+1m}}: This gives a date with a time, but a date alone is needed. Months are written with M, minutes with m.\n{{amount}}: There is no field "amount".',
      );
    });

    // @tg: verifies:: [[openspec:templates#The template's day#Given day and months]]
    it("finds the template's day for a given day from a calculated date", async () => {
      const h = await setup({ files: { Home: "", ...task("Rent", "- [ ] Rent 📅 {{date+1M}}\n  - [ ] Check account 📅 {{date}}") }, now: "2026-12-24T10:00" });
      const input = h.$(".qx-addrow-input") as HTMLInputElement | null;
      if (!input) await h.click(h.$("button.qx-addrow")!);
      await h.type(field(h), "/rent");
      await h.press("Enter", {}, field(h));
      expect(h.lines("Home")).toEqual(["- [ ] Rent 📅 2026-12-24", "  - [ ] Check account 📅 2026-11-24"]);
    });
  });

  describe("text placeholders", () => {
    // @tg: verifies:: [[openspec:templates#Text placeholders#Date and title in a task title]]
    it("fills in the day and the list's name without its folders", async () => {
      const h = await setup({ files: { "Work/Website": "", ...task("Review", "- [ ] Review {{title}} {{date:D MMM}}") }, settings: { ...ALL }, now: "2026-12-24T10:00" });
      await useInField(h, "Work/Website", "/review");
      expect(h.lines("Work/Website")).toEqual(["- [ ] Review Website 24 Dec"]);
    });

    // @tg: verifies:: [[openspec:templates#Text placeholders#Offset with a format in a note]]
    it("fills in an offset day in a format in the note", async () => {
      const h = await setup({ files: { Home: "", ...task("Away", "- [ ] Away\n  > Back on {{date+1w:dddd}}") }, settings: ALL, now: "2026-12-24T10:00" });
      await useInField(h, "Home", "/away");
      expect(h.lines("Home")).toEqual(["- [ ] Away", "  > Back on Thursday"]);
    });

    // @tg: verifies:: [[openspec:templates#Text placeholders#Unknown placeholder]]
    it("leaves other text in double braces as it is", async () => {
      const h = await setup({ files: { Home: "", ...task("Mail", "- [ ] Mail {{name}}") }, settings: ALL });
      await useInField(h, "Home", "/mail");
      expect(h.lines("Home")).toEqual(["- [ ] Mail {{name}}"]);
    });
  });

  describe("the template's day", () => {
    // @tg: verifies:: [[openspec:templates#The template's day#Given day is the task's date]]
    it("gives the task the given day and moves the subtasks with it", async () => {
      const h = await setup({ files: { Home: "", ...task("Trip", "- [ ] Trip 📅 {{date}}\n  - [ ] Book flights 📅 {{date-14d}}") }, now: "2026-12-24T10:00" });
      await h.click(h.railItem("My day"));
      await h.click(h.$("button.qx-addrow")!);
      await h.type(field(h), "/trip");
      await h.press("Enter", {}, field(h));
      expect(h.lines("Home")).toEqual(["- [ ] Trip 📅 2026-12-24", "  - [ ] Book flights 📅 2026-12-10"]);
    });

    // @tg: verifies:: [[openspec:templates#The template's day#Task with an offset of its own]]
    it("counts the template's day back from the task's own offset", async () => {
      const h = await setup({ files: { Home: "", ...task("Invoice", "- [ ] Send invoice 📅 {{date+3d}}\n  - [ ] Collect hours 📅 {{date}}") }, now: "2026-12-24T10:00" });
      await h.click(h.railItem("My day"));
      await h.click(h.$("button.qx-addrow")!);
      await h.type(field(h), "/invoice");
      await h.press("Enter", {}, field(h));
      expect(h.lines("Home")).toEqual(["- [ ] Send invoice 📅 2026-12-24", "  - [ ] Collect hours 📅 2026-12-21"]);
    });

    // @tg: verifies:: [[openspec:templates#The template's day#No given day]]
    it("uses today as the template's day without a given day", async () => {
      const h = await setup({ files: { Home: "", ...task("Trip", "- [ ] Trip 📅 {{date+4d}}") }, settings: ALL, now: "2026-12-20T10:00" });
      await useInField(h, "Home", "/trip");
      expect(h.lines("Home")).toEqual(["- [ ] Trip 📅 2026-12-24"]);
    });
  });

  describe("tasks made from a template", () => {
    // @tg: verifies:: [[openspec:templates#Tasks made from a template#Completed line in a template]]
    it("adds the task open, without completion date and block id, with a created date", async () => {
      const h = await setup({ files: { Home: "", ...task("Pack", "- [x] Pack ✅ 2026-01-05 ^pack #trip") }, settings: { ...ALL, setCreatedDate: true }, now: "2026-12-21T10:00" });
      await useInField(h, "Home", "/pack");
      expect(h.lines("Home")).toEqual(["- [ ] Pack #trip ➕ 2026-12-21"]);
    });

    // @tg: verifies:: [[openspec:templates#Tasks made from a template#Template file unchanged]]
    it("leaves the template file as it was", async () => {
      const files = task("Trip", "- [x] Trip 📅 {{date}} [postponed::3] ^trip\n  - [ ] Pack 📅 {{date-1d}}");
      const h = await setup({ files: { Home: "", ...files }, settings: ALL });
      await useInField(h, "Home", "/trip");
      expect(h.lines("Home")).toHaveLength(2);
      expect(h.file(`${TT}/Trip.md`)).toBe(Object.values(files)[0]);
    });
  });

  describe("task templates hold one task", () => {
    // @tg: verifies:: [[openspec:templates#Task templates hold one task#Several top-level tasks]]
    it("uses the first top-level task with its subtasks only", async () => {
      const h = await setup({ files: { Home: "", ...task("Packing", "Intro text\n\n- [ ] Pack\n  - [ ] Socks\n  - [ ] Shirts\n- [ ] Other") }, settings: ALL });
      await useInField(h, "Home", "/packing");
      expect(h.lines("Home")).toEqual(["- [ ] Pack", "  - [ ] Socks", "  - [ ] Shirts"]);
    });

    // @tg: verifies:: [[openspec:templates#Task templates hold one task#Empty template file]]
    it("does not offer a file without a task", async () => {
      const h = await setup({ files: { Home: "", [`${TT}/Empty.md`]: "# Empty\n", ...task("Packing", "- [ ] Pack") }, settings: ALL });
      const input = await openField(h, "Home");
      await h.type(input, "/");
      expect(suggestions()).toEqual(["Packing"]);
    });
  });

  describe("saving a task as a template", () => {
    // @tg: verifies:: [[openspec:templates#Saving a task as a template#Save a task with subtasks]]
    it("saves the task with its subtasks, open and with relative dates", async () => {
      const h = await setup({ files: { Home: "- [ ] Trip to Oslo #travel 📅 2026-12-24 ^oslo\n  - [x] Book flights 📅 2026-12-10 ✅ 2026-12-09\n  - [ ] Pack" }, settings: ALL });
      await saveTaskAs(h, "Trip to Oslo", "Trip");
      expect(h.file(`${TT}/Trip.md`)).toBe("# Trip\n\n- [ ] Trip to Oslo #travel 📅 {{date}}\n  - [ ] Book flights 📅 {{date-14d}}\n  - [ ] Pack\n");
      expect(h.notices).toContain('Saved template "Trip"');
    });

    // @tg: verifies:: [[openspec:templates#Saving a task as a template#Task without a date]]
    it("counts from the start date of a task without a date", async () => {
      const h = await setup({ files: { Home: "- [ ] Onboarding 🛫 2026-12-01\n  - [ ] Laptop 📅 2026-12-03" }, settings: { ...ALL, autoPostpone: false } });
      await saveTaskAs(h, "Onboarding", null);
      expect(linesOf(h.file(`${TT}/Onboarding.md`))).toEqual(["# Onboarding", "- [ ] Onboarding 🛫 {{date}}", "  - [ ] Laptop 📅 {{date+2d}}"]);
    });

    // @tg: verifies:: [[openspec:templates#Saving a task as a template#No dates at all]]
    it("keeps the repeat rule and fields of a task without dates", async () => {
      const h = await setup({ files: { Home: "- [ ] Weekly review 🔁 every week [important::yes]" }, settings: ALL });
      await saveTaskAs(h, "Weekly review", null);
      expect(linesOf(h.file(`${TT}/Weekly review.md`))).toEqual(["# Weekly review", "- [ ] Weekly review 🔁 every week [important::yes]"]);
    });

    // @tg: verifies:: [[openspec:templates#Saving a task as a template#Name already taken]]
    it("keeps an existing template of the same name", async () => {
      const existing = task("Trip", "- [ ] Old trip");
      const h = await setup({ files: { Home: "- [ ] New trip", ...existing }, settings: ALL });
      await saveTaskAs(h, "New trip", "Trip");
      expect(h.notices).toContain('A template named "Trip" already exists');
      expect(h.file(`${TT}/Trip.md`)).toBe(Object.values(existing)[0]);
    });

    // @tg: verifies:: [[openspec:templates#Saving a task as a template#Task is unchanged]]
    it("leaves the task's list file as it was, without an undo step", async () => {
      const h = await setup({ files: { Home: "- [ ] Trip 📅 2026-12-24 ^trip\n  - [x] Pack ✅ 2026-12-01" }, settings: ALL });
      const before = h.file("Home");
      await saveTaskAs(h, "Trip", null);
      expect(h.file("Home")).toBe(before);
      expect(h.store.recentUndoSteps(5)).toEqual([]);
    });
  });

  describe("template suggestions", () => {
    const three = { ...task("Packing", "- [ ] Pack"), ...task("Travel/Visa", "- [ ] Visa"), ...task("Weekly review", "- [ ] Review") };

    // @tg: verifies:: [[openspec:templates#Template suggestions#Narrowing by name]]
    it("suggests the templates whose name has every typed word", async () => {
      const h = await setup({ files: { Home: "", ...three }, settings: ALL });
      const input = await openField(h, "Home");
      await h.type(input, "/vi tra");
      expect(suggestions()).toEqual(["Travel/Visa"]);
    });

    // @tg: verifies:: [[openspec:templates#Template suggestions#All templates]]
    it("suggests all templates for a slash alone", async () => {
      const h = await setup({ files: { Home: "", ...task("Packing", "- [ ] Pack"), ...task("Weekly review", "- [ ] Review") }, settings: ALL });
      const input = await openField(h, "Home");
      await h.type(input, "/");
      expect(suggestions()).toEqual(["Packing", "Weekly review"]);
    });

    // @tg: verifies:: [[openspec:templates#Template suggestions#No match]]
    it("creates a task from the text when no template matches", async () => {
      const h = await setup({ files: { Home: "", ...task("Packing", "- [ ] Pack") }, settings: ALL });
      const input = await openField(h, "Home");
      await h.type(input, "/etc cleanup");
      expect(suggestions()).toEqual([]);
      await h.press("Enter", {}, input);
      expect(h.lines("Home")).toEqual(["- [ ] /etc cleanup"]);
    });
  });

  describe("saving a list as a template", () => {
    // @tg: verifies:: [[openspec:templates#Saving a list as a template#Save a project list]]
    it("saves the list's appearance, preamble and tasks with relative dates", async () => {
      const h = await setup({
        files: { [`${TASKS}/Work/Website.md`]: "---\ncolor: teal\nicon: star\n---\n# Website\n\nLaunch plan.\n\n- [ ] Design 🛫 2026-12-01 📅 2026-12-05\n- [x] Kickoff 📅 2026-12-01 ✅ 2026-12-01\n" },
        settings: { ...ALL, storeListAppearanceInFrontmatter: true, autoPostpone: false },
      });
      await saveListAs(h, "Work/Website", "Project");
      expect(h.file(`${LT}/Project.md`)).toBe("---\ncolor: teal\nicon: star\n---\n# Project\n\nLaunch plan.\n\n- [ ] Design 🛫 {{date}} 📅 {{date+4d}}\n- [ ] Kickoff 📅 {{date}}\n");
      expect(h.notices).toContain('Saved template "Project"');
      expect(h.file("Work/Website")).toContain("- [x] Kickoff");
    });

    // @tg: verifies:: [[openspec:templates#Saving a list as a template#Appearance kept in the settings]]
    it("writes the color and icon kept in the settings to the template's frontmatter", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { ...ALL, listColors: { Home: "teal" }, listIcons: { Home: "star" } } });
      await saveListAs(h, "Home", "Chores");
      expect(h.file(`${LT}/Chores.md`)).toBe("---\ncolor: teal\nicon: star\n---\n# Chores\n\n- [ ] a\n");
    });

    // @tg: verifies:: [[openspec:templates#Saving a list as a template#List template name already taken]]
    it("keeps an existing list template of the same name", async () => {
      const h = await setup({ files: { Home: "- [ ] a", ...list("Project", "# Project\n") }, settings: ALL });
      await saveListAs(h, "Home", "Project");
      expect(h.notices).toContain('A template named "Project" already exists');
      expect(h.file(`${LT}/Project.md`)).toBe("# Project\n");
    });
  });

  describe("new list from a template", () => {
    const project = list("Project", "---\ncolor: teal\n---\n# Project\n\nPlan for {{title}}.\n\n- [ ] Design 🛫 {{date}} 📅 {{date+4d}}\n");
    const prompt = async (h: Harness) => {
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      return h.modal.contentEl;
    };
    const templateSelect = (el: HTMLElement) => el.querySelector(".qx-newlist-select") as HTMLSelectElement | null;
    const startRow = (el: HTMLElement) => el.querySelector(".qx-newlist-start") as HTMLElement | null;

    // @tg: verifies:: [[openspec:templates#New list from a template#Create a list from a template]]
    it("creates the list with the template's frontmatter, preamble and dated tasks", async () => {
      const h = await setup({ files: { Home: "", ...project }, settings: { ...ALL, storeListAppearanceInFrontmatter: true } });
      const el = await prompt(h);
      await h.type(el.querySelector(".qx-modal-input") as HTMLInputElement, "Work/Shop");
      await h.change(templateSelect(el)!, "0");
      await h.change(el.querySelector(".qx-newlist-date") as HTMLInputElement, "2026-12-28");
      await h.click(h.button("OK", el));
      expect(h.file("Work/Shop")).toBe("---\ncolor: teal\n---\n# Shop\n\nPlan for Shop.\n\n- [ ] Design 🛫 2026-12-28 📅 2027-01-01\n");
      expect(h.store.colorOf("Work/Shop")).toBe("teal");
    });

    // @tg: verifies:: [[openspec:templates#Placeholders without a value#New list]]
    it("tells about placeholders without a value once for the whole list", async () => {
      const h = await setup({ files: { Home: "", ...list("Sprint", "# Sprint\n\nUntil {{endofweek(date):D MMM}} with {{team}}.\n\n- [ ] Ask {{team}} 📅 {{date}}\n") }, settings: ALL });
      const el = await prompt(h);
      await h.type(el.querySelector(".qx-modal-input") as HTMLInputElement, "Shop");
      await h.change(templateSelect(el)!, "0");
      expect(startRow(el)!.classList.contains("qx-hidden")).toBe(false);
      await h.change(el.querySelector(".qx-newlist-date") as HTMLInputElement, "2026-12-28");
      await h.click(h.button("OK", el));
      expect(h.file("Shop")).toBe("# Shop\n\nUntil 3 Jan with {{team}}.\n\n- [ ] Ask {{team}} 📅 2026-12-28\n");
      expect(h.notices.filter((n) => n.includes("{{team}}"))).toEqual(['Left as written in the template:\n{{team}}: There is no field "team".']);
    });

    // @tg: verifies:: [[openspec:templates#New list from a template#No template selected]]
    it("creates an empty list with None", async () => {
      const h = await setup({ files: { Home: "", ...project }, settings: ALL });
      const el = await prompt(h);
      expect(templateSelect(el)!.value).toBe("");
      expect([...templateSelect(el)!.options].map((o) => o.text)).toEqual(["None", "Project"]);
      await h.type(el.querySelector(".qx-modal-input") as HTMLInputElement, "Garden");
      await h.press("Enter", {}, el.querySelector(".qx-modal-input")!);
      expect(h.file("Garden")).toBe("# Garden\n\n");
    });

    // @tg: verifies:: [[openspec:templates#New list from a template#No list templates]]
    it("shows no Template selector without list templates", async () => {
      const h = await setup({ files: { Home: "", ...task("Trip", "- [ ] Trip") }, settings: ALL });
      const el = await prompt(h);
      expect(templateSelect(el)).toBeNull();
      expect(startRow(el)).toBeNull();
    });

    // @tg: verifies:: [[openspec:templates#New list from a template#Start date only with date placeholders]]
    it("offers the Start date only for a template with date placeholders", async () => {
      const h = await setup({ files: { Home: "", ...project, ...list("Checklist", "# Checklist\n\n- [ ] Pack\n") }, settings: ALL });
      const el = await prompt(h);
      expect([...templateSelect(el)!.options].map((o) => o.text)).toEqual(["None", "Checklist", "Project"]);
      expect(startRow(el)!.classList.contains("qx-hidden")).toBe(true);
      await h.change(templateSelect(el)!, "0");
      expect(startRow(el)!.classList.contains("qx-hidden")).toBe(true);
      await h.change(templateSelect(el)!, "1");
      expect(startRow(el)!.classList.contains("qx-hidden")).toBe(false);
      expect((el.querySelector(".qx-newlist-date") as HTMLInputElement).value).toBe("2026-12-05");
    });

    // @tg: verifies:: [[openspec:templates#New list from a template#Appearance while it is stored in the settings]]
    it("saves the template's color in the settings while appearance is kept there", async () => {
      const h = await setup({ files: { Home: "", ...project }, settings: ALL });
      const el = await prompt(h);
      await h.type(el.querySelector(".qx-modal-input") as HTMLInputElement, "Shop");
      await h.change(templateSelect(el)!, "0");
      await h.click(h.button("OK", el));
      expect(h.store.colorOf("Shop")).toBe("teal");
      expect(h.saved.listColors.Shop).toBe("teal");
      expect(h.file("Shop")).toContain("- [ ] Design 🛫 2026-12-05 📅 2026-12-09");
    });

    // @tg: verifies:: [[openspec:templates#New list from a template#New list from the list suggestions]]
    it("creates an empty list at once from New list in the list suggestions", async () => {
      const h = await setup({ files: { Home: "", ...project }, settings: ALL });
      await h.click(h.$(".qx-header-add")!);
      const listInput = h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement;
      await h.type(listInput, "Garden");
      await h.press("ArrowDown", {}, listInput);
      const items = [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")];
      await h.click(items.find((i) => i.textContent?.includes("New list"))!);
      // Choosing closed the suggestions: nothing is left for Escape to close but the dialog
      expect(document.querySelector(".suggestion-container")).toBeNull();
      expect(h.file("Garden")).toBe("# Garden\n\n");
      expect(h.modals).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:templates#New list from a template#Not an undo step]]
    it("adds no undo step", async () => {
      const h = await setup({ files: { Home: "", ...project }, settings: ALL });
      const el = await prompt(h);
      await h.type(el.querySelector(".qx-modal-input") as HTMLInputElement, "Shop");
      await h.change(templateSelect(el)!, "0");
      await h.click(h.button("OK", el));
      expect(h.store.list("Shop")).toBeDefined();
      expect(h.store.recentUndoSteps(5)).toEqual([]);
    });
  });

  describe("opening a template", () => {
    // @tg: verifies:: [[openspec:templates#Opening a template#Open a template for editing]]
    it("opens the chosen template's file in the editor", async () => {
      const h = await setup({ files: { Home: "", ...task("Packing", "- [ ] Pack"), ...list("Project", "# Project\n") }, settings: ALL });
      await h.runCommand("Open template…");
      const input = (h.modal as unknown as { inputEl: HTMLInputElement }).inputEl;
      await h.type(input, "pack");
      await h.press("Enter", {}, input);
      expect(h.modals).toHaveLength(0);
      expect((h.app.workspace.activeLeaf!.view as unknown as { file: { path: string } }).file.path).toBe(`${TT}/Packing.md`);
    });

    // @tg: verifies:: [[openspec:templates#Opening a template#No templates]]
    it("says there are no templates yet", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.runCommand("Open template…");
      expect(h.modals).toHaveLength(0);
      expect(h.notices).toContain("There are no templates yet");
    });
  });

  describe("template files are not lists", () => {
    // @tg: verifies:: [[openspec:task-lists#Template files are not lists#Template folder inside the task folder]]
    it("keeps the templates in the task folder out of the lists and tags", async () => {
      const h = await setup({
        files: { "Projects/Work.md": "# Work\n\n- [ ] w\n", ...task("Packing", "- [ ] Pack #trip") },
        settings: { ...ALL, folder: "Projects" },
      });
      expect(h.store.lists.map((l) => l.name)).toEqual(["Work"]);
      expect(h.store.allTags().map((t) => t.tag)).not.toContain("trip");
      expect(h.titles()).toEqual(["w"]);
      await h.runCommand("Open template…");
      expect((h.modal as unknown as { shownTexts: string[] }).shownTexts).toEqual(["Packing"]);
    });

    // @tg: verifies:: [[openspec:task-lists#Template files are not lists#Task folder is the vault root]]
    it("keeps the templates out of a task folder at the vault root", async () => {
      const h = await setup({ files: { "Home.md": "# Home\n", ...list("Project", "# Project\n\n- [ ] Design\n") }, settings: { ...ALL, folder: "/" } });
      expect(h.store.lists.map((l) => l.name)).not.toContain("Projects/Templates/Lists/Project");
      expect(h.titles()).not.toContain("Design");
    });

    // @tg: verifies:: [[openspec:task-lists#Template files are not lists#Task folder inside the template folder]]
    it("keeps the lists of a task folder inside the template folder out of the templates", async () => {
      const h = await setup({
        files: { "Planning/Tasks/Work.md": "# Work\n\n- [ ] w\n", "Planning/Tasks/Tasks/Inner.md": "# Inner\n\n- [ ] i\n" },
        settings: { ...ALL, folder: "Planning/Tasks", templateFolder: "Planning", templateTaskFolderName: "Tasks" },
      });
      expect(h.store.lists.map((l) => l.name).sort()).toEqual(["Tasks/Inner", "Work"]);
      await h.runCommand("Open template…");
      expect(h.notices).toContain("There are no templates yet");
    });
  });
});
