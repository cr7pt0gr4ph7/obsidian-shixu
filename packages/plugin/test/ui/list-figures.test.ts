// @vitest-environment jsdom
// UI tests for openspec/specs/list-figures/spec.md (added by the change list-figures-in-frontmatter)
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import type { Harness } from "./harness";
import { TASKS, settle, setup, text } from "./harness";

/** The All view with overdue dates kept as written and the list figures on */
const ON = { defaultSection: "list" as const, autoPostpone: false, listFiguresInFrontmatter: true };
const path = (name: string) => `${TASKS}/${name}.md`;
/** The frontmatter block of a list file, without the `---` lines; null if it has none */
function frontmatter(h: Harness, name: string): string[] | null {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(h.vault.text(path(name)) ?? "");
  return m ? m[1].split("\n") : null;
}
/** The text of a list file after its frontmatter */
const body = (h: Harness, name: string) => (h.vault.text(path(name)) ?? "").replace(/^---\n[\s\S]*?\n---\n/, "");
/** A list file with these frontmatter lines and this text after it */
const file = (fm: string[], rest: string) => `---\n${fm.join("\n")}\n---\n${rest}`;
const FIGURES_EMPTY = ["tasks-open: 0", "tasks-done: 0", "tasks-progress: 0", "tasks-next-due:", "tasks-last-done:"];

/** Click the button labelled `label` in the topmost dialog */
async function answer(h: Harness, label: string) {
  await h.click(h.button(label, h.modal.contentEl));
  await settle();
}

/** The plugin's settings tab, attached to the document */
function settingsTab(h: Harness) {
  const tab = h.app.__settingTabs[0];
  document.body.appendChild(tab.containerEl);
  tab.hide();
  tab.display();
  const el = tab.containerEl as HTMLElement;
  const setting = (name: string) => [...el.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === name)!;
  return {
    toggle: () => setting("Write list figures to frontmatter").querySelector("input[type=checkbox]") as HTMLInputElement,
    button: (label: string) => [...el.querySelectorAll<HTMLButtonElement>("button")].find((b) => text(b) === label)!,
  };
}

/** Run "Update list figures" and confirm */
async function updateAll(h: Harness) {
  await h.runCommand("Update list figures");
  expect(text(h.modal.contentEl.querySelector(".qx-modal-msg"))).toMatch(/^Write figures to all \d+ lists? now\?$/);
  await answer(h, "Update");
}

describe("list figures", () => {
  describe("the figures", () => {
    // @tg: verifies:: [[openspec:list-figures#List figures#Figures of a list]]
    it("counts top-level open and completed tasks only, with the earliest open date and the latest completion", async () => {
      const h = await setup({
        files: { Work: "- [ ] a 📅 2026-12-22\n    - [ ] a1 📅 2026-12-20\n- [ ] b 📅 2026-12-24\n- [ ] c\n- [x] d ✅ 2026-12-18\n- [x] e ✅ 2026-12-10\n- [-] f" },
        settings: ON,
      });
      await updateAll(h);
      expect(frontmatter(h, "Work")).toEqual(["tasks-open: 3", "tasks-done: 2", "tasks-progress: 40", "tasks-next-due: 2026-12-22", "tasks-last-done: 2026-12-18"]);
    });

    // @tg: verifies:: [[openspec:list-figures#List figures#Empty list]]
    it("gives a list without tasks zeros and empty dates", async () => {
      const h = await setup({ files: { Home: "" }, settings: ON });
      await updateAll(h);
      expect(frontmatter(h, "Home")).toEqual(FIGURES_EMPTY);
    });

    // @tg: verifies:: [[openspec:list-figures#List figures#Overdue date is kept]]
    it("keeps a date before today as the next due date", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-03" }, settings: ON, now: "2026-12-19T10:00" });
      await updateAll(h);
      expect(frontmatter(h, "Home")).toContain("tasks-next-due: 2026-12-03");
    });

    // @tg: verifies:: [[openspec:list-figures#List figures#Task with only a deadline]]
    it("counts a task with only a deadline by its deadline", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-24\n- [ ] b 🗓️ 2026-12-21\n- [ ] c 📅 2026-12-28 🗓️ 2026-12-20" }, settings: ON });
      await updateAll(h);
      expect(frontmatter(h, "Home")).toContain("tasks-next-due: 2026-12-21");
    });

    // @tg: verifies:: [[openspec:list-figures#List figures#Shelved task has no part in the next due date]]
    it("counts a shelved task as open but leaves its date out of the next due date", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-20 📑\n- [ ] b 📅 2026-12-24" }, settings: ON });
      await updateAll(h);
      expect(frontmatter(h, "Home")).toEqual(expect.arrayContaining(["tasks-open: 2", "tasks-next-due: 2026-12-24"]));
    });

    // @tg: verifies:: [[openspec:list-figures#List figures#Hand-edited figure is not read]]
    it("shows the tasks of the file, not a figure edited by hand, in the view and on the Statistics page", async () => {
      const h = await setup({ files: { [path("Home")]: file(["tasks-open: 99"], "# Home\n\n- [ ] a\n- [ ] b\n") }, settings: ON });
      expect(h.titles()).toEqual(["a", "b"]);
      await h.click(h.railItem("Statistics"));
      const row = h.$$(".qx-list-stat-row").find((r) => text(r.querySelector(".qx-list-stat-name")) === "Home")!;
      expect(text(row.querySelector(".qx-list-stat-meta"))).toMatch(/^2 open · /);
    });
  });

  describe("writing the list figures", () => {
    // @tg: verifies:: [[openspec:list-figures#Writing the list figures#Completing a task]]
    it("updates the figures in the same write when a task is completed in the view", async () => {
      const fm = ["icon: home", "tasks-open: 2", "tasks-done: 0", "tasks-progress: 0", "tasks-next-due: 2026-12-20", "tasks-last-done:"];
      const h = await setup({ files: { [path("Home")]: file(fm, "# Home\n\n- [ ] a 📅 2026-12-20\n- [ ] b 📅 2026-12-23\n") }, settings: ON, now: "2026-12-19T10:00" });
      const writes = h.vault.writes.length;
      await h.click(h.$(".qx-circle", h.row("a"))!);
      await h.advance(2000);
      expect(frontmatter(h, "Home")).toEqual(["icon: home", "tasks-open: 1", "tasks-done: 1", "tasks-progress: 50", "tasks-next-due: 2026-12-23", "tasks-last-done: 2026-12-19"]);
      expect(h.vault.writes.length).toBe(writes + 1);
    });

    // @tg: verifies:: [[openspec:list-figures#Writing the list figures#New list]]
    it("gives a new list file the figures of an empty list", async () => {
      const h = await setup({ files: { Home: "" }, settings: ON });
      await h.click(h.$(".qx-rail-plus[aria-label='New list']")!);
      await h.type(h.modal.contentEl.querySelector("input") as HTMLInputElement, "Errands");
      await answer(h, "OK");
      expect(h.vault.text(path("Errands"))).toBe(file(FIGURES_EMPTY, "# Errands\n\n"));
    });

    // @tg: verifies:: [[openspec:list-figures#Writing the list figures#Tasks edited outside the plugin]]
    it("shows a task typed in the editor without writing the file, and writes the figures on the next change", async () => {
      const fm = ["tasks-open: 1", "tasks-done: 0", "tasks-progress: 0", "tasks-next-due:", "tasks-last-done:"];
      const h = await setup({ files: { [path("Home")]: file(fm, "# Home\n\n- [ ] a\n") }, settings: ON });
      await h.vault.externalModify(path("Home"), file(fm, "# Home\n\n- [ ] a\n- [ ] New\n"));
      const writes = h.vault.writes.length;
      await h.advance(500);
      expect(h.titles()).toEqual(["a", "New"]);
      expect(h.vault.writes.length).toBe(writes);
      expect(frontmatter(h, "Home")).toContain("tasks-open: 1");
      await h.click(h.$(".qx-circle", h.row("a"))!);
      await h.advance(2000);
      expect(frontmatter(h, "Home")).toEqual(expect.arrayContaining(["tasks-open: 1", "tasks-done: 1", "tasks-progress: 50"]));
    });

    // @tg: verifies:: [[openspec:list-figures#Writing the list figures#Date changes]]
    it("writes no list file when the date changes while the view is open", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-19" }, settings: ON, now: "2026-12-19T23:59" });
      await updateAll(h);
      const writes = h.vault.writes.length;
      await h.advance(120_000);
      expect(text(h.$(".qx-meta-due", h.row("a")))).not.toBe("");
      expect(h.vault.writes.length).toBe(writes);
    });

    // @tg: verifies:: [[openspec:list-figures#Writing the list figures#Automatic postponing carries the figures]]
    it("writes the postponed task and its next due date in one write when the view opens", async () => {
      const fm = ["tasks-open: 1", "tasks-done: 0", "tasks-progress: 0", "tasks-next-due: 2026-12-19", "tasks-last-done:"];
      const h = await setup({ files: { [path("Home")]: file(fm, "# Home\n\n- [ ] a 📅 2026-12-19\n") }, settings: { ...ON, autoPostpone: true }, now: "2026-12-20T10:00" });
      await h.advance(2000);
      expect(h.vault.writes.filter((p) => p === path("Home"))).toHaveLength(1);
      expect(frontmatter(h, "Home")).toContain("tasks-next-due: 2026-12-20");
      expect(body(h, "Home")).toContain("- [ ] a 📅 2026-12-20 [postponed::1]");
    });

    // @tg: verifies:: [[openspec:list-figures#Writing the list figures#Change arriving from another device]]
    it("re-reads a list changed on another device and writes no file", async () => {
      const fm = (open: number, done: number, pct: number, last: string) => [`tasks-open: ${open}`, `tasks-done: ${done}`, `tasks-progress: ${pct}`, "tasks-next-due:", `tasks-last-done:${last}`];
      const h = await setup({ files: { [path("Home")]: file(fm(2, 0, 0, ""), "# Home\n\n- [ ] a\n- [ ] b\n") }, settings: ON });
      const synced = file(fm(1, 1, 50, " 2026-12-05"), "# Home\n\n- [x] a ✅ 2026-12-05\n- [ ] b\n");
      await h.vault.externalModify(path("Home"), synced);
      const writes = h.vault.writes.length;
      await h.advance(2000);
      expect(h.store.list("Home")!.tasks[0].status).toBe("x");
      expect(h.vault.writes.length).toBe(writes);
      expect(h.vault.text(path("Home"))).toBe(synced);
    });

    // @tg: verifies:: [[openspec:list-figures#Writing the list figures#Undo restores the figures]]
    it("restores the previous figures with the task on undo, in one step", async () => {
      const fm = ["tasks-open: 2", "tasks-done: 0", "tasks-progress: 0", "tasks-next-due:", "tasks-last-done:"];
      const original = file(fm, "# Home\n\n- [ ] a\n- [ ] b\n");
      const h = await setup({ files: { [path("Home")]: original }, settings: ON });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      await h.advance(2000);
      expect(frontmatter(h, "Home")).toContain("tasks-open: 1");
      await h.press("z", { ctrl: true });
      await h.advance(2000);
      expect(h.vault.text(path("Home"))).toBe(original);
      expect(h.$(".qx-undo-btn")).toBeNull();
    });
  });

  describe("figures in all lists", () => {
    const three = { Home: "- [ ] a", Work: "- [x] b ✅ 2026-12-01", Errands: "" };

    // @tg: verifies:: [[openspec:list-figures#Figures in all lists#Turn on and write now]]
    it("writes the figures to all 3 lists after Write now, with a notice", async () => {
      const h = await setup({ files: three, settings: { defaultSection: "list" } });
      const t = settingsTab(h);
      await h.toggle(t.toggle());
      expect(text(h.modal.contentEl.querySelector(".qx-modal-msg"))).toBe("Write figures to all 3 lists now?");
      await answer(h, "Write now");
      for (const name of ["Home", "Work", "Errands"]) expect(frontmatter(h, name)).toHaveLength(5);
      expect(frontmatter(h, "Work")).toContain("tasks-progress: 100");
      expect(h.notices.at(-1)).toBe("List figures written to 3 lists");
    });

    // @tg: verifies:: [[openspec:list-figures#Figures in all lists#Turn on, later]]
    it("turns the setting on and changes no file after Later", async () => {
      const h = await setup({ files: three, settings: { defaultSection: "list" } });
      const writes = h.vault.writes.length;
      const t = settingsTab(h);
      await h.toggle(t.toggle());
      await answer(h, "Later");
      expect(h.saved.listFiguresInFrontmatter).toBe(true);
      expect(h.vault.writes.length).toBe(writes);
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:list-figures#Figures in all lists#Task lines stay as written]]
    it("changes only the frontmatter, also of task lines the plugin would write differently", async () => {
      const rest = "# Home\n-[ ] a\n\n\n\n- [ ] b\n";
      const h = await setup({ files: { [path("Home")]: rest }, settings: ON });
      await updateAll(h);
      expect(frontmatter(h, "Home")).toEqual(["tasks-open: 2", "tasks-done: 0", "tasks-progress: 0", "tasks-next-due:", "tasks-last-done:"]);
      expect(body(h, "Home")).toBe(rest);
    });

    // @tg: verifies:: [[openspec:list-figures#Figures in all lists#Nothing to update]]
    it("writes no file and says the figures are up to date when they are", async () => {
      const h = await setup({ files: { [path("Home")]: file(["tasks-open: 1", "tasks-done: 0", "tasks-progress: 0", "tasks-next-due:", "tasks-last-done:"], "# Home\n\n- [ ] a\n") }, settings: ON });
      const writes = h.vault.writes.length;
      await updateAll(h);
      expect(h.vault.writes.length).toBe(writes);
      expect(h.notices.at(-1)).toBe("List figures are up to date");
    });

    // @tg: verifies:: [[openspec:list-figures#Figures in all lists#Turn off and remove]]
    it("removes the figure lines, and a frontmatter block left empty, after Remove", async () => {
      const figures = ["tasks-open: 1", "tasks-done: 0", "tasks-progress: 0", "tasks-next-due:", "tasks-last-done:"];
      const h = await setup({
        files: { [path("Home")]: file(["icon: home", ...figures], "# Home\n\n- [ ] a\n"), [path("Work")]: file(figures, "# Work\n\n- [ ] w\n") },
        settings: ON,
      });
      const t = settingsTab(h);
      await h.toggle(t.toggle());
      expect(text(h.modal.contentEl.querySelector(".qx-modal-msg"))).toBe("Remove the figures from all 2 lists?");
      await answer(h, "Remove");
      expect(h.vault.text(path("Home"))).toBe("---\nicon: home\n---\n# Home\n\n- [ ] a\n");
      expect(h.vault.text(path("Work"))).toBe("# Work\n\n- [ ] w\n");
      expect(h.notices.at(-1)).toBe("List figures removed from 2 lists");
    });

    // @tg: verifies:: [[openspec:list-figures#Figures in all lists#Turn off and keep]]
    it("leaves the files after Keep, and later saves leave the figure lines as they are", async () => {
      const content = file(["tasks-open: 2"], "# Home\n\n- [ ] a\n- [ ] b\n");
      const h = await setup({ files: { [path("Home")]: content }, settings: ON });
      const t = settingsTab(h);
      await h.toggle(t.toggle());
      await answer(h, "Keep");
      expect(h.saved.listFiguresInFrontmatter).toBe(false);
      expect(h.vault.text(path("Home"))).toBe(content);
      await h.click(h.$(".qx-circle", h.row("a"))!);
      await h.advance(2000);
      expect(frontmatter(h, "Home")).toEqual(["tasks-open: 2"]);
    });

    // @tg: verifies:: [[openspec:list-figures#Figures in all lists]]
    it("does not ask when turning off while no list has figures", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ON });
      const t = settingsTab(h);
      await h.toggle(t.toggle());
      expect(h.modals).toHaveLength(0);
      expect(h.saved.listFiguresInFrontmatter).toBe(false);
    });

    // @tg: verifies:: [[openspec:list-figures#Figures in all lists#Command hidden while off]]
    it("offers Update list figures and Create list dashboard only while the setting is on", async () => {
      const h = await setup({ files: { Home: "" }, settings: { defaultSection: "list" } });
      expect(h.commandOffered("Update list figures")).toBe(false);
      expect(h.commandOffered("Create list dashboard")).toBe(false);
      const t = settingsTab(h);
      await h.toggle(t.toggle());
      await answer(h, "Later");
      expect(h.commandOffered("Update list figures")).toBe(true);
      expect(h.commandOffered("Create list dashboard")).toBe(true);
    });
  });

  describe("list dashboard", () => {
    /** Run "Create list dashboard"; returns the path input of the dialog */
    async function openPrompt(h: Harness) {
      await h.runCommand("create-list-dashboard");
      return h.modal.contentEl.querySelector("input") as HTMLInputElement;
    }

    // @tg: verifies:: [[openspec:list-figures#List dashboard#Create the dashboard]]
    it("creates and opens the base file at the prefilled path, over the list files of the task folder", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "" }, settings: ON });
      const input = await openPrompt(h);
      expect(input.value).toBe(`${TASKS}/Lists.base`);
      await answer(h, "Create");
      const base = parse(h.vault.text(`${TASKS}/Lists.base`)!);
      expect(base.filters.and).toEqual([`file.inFolder("${TASKS}")`, `file.ext == "md"`]);
      expect(base.views.map((v: { type: string; name: string }) => `${v.type}: ${v.name}`)).toEqual(["table: Lists", "cards: Active"]);
      expect(base.views[0].order).toEqual([
        "file.name",
        "note.tasks-open",
        "note.tasks-done",
        "note.tasks-progress",
        "note.tasks-next-due",
        "formula.overdue",
        "note.tasks-last-done",
      ]);
      expect(base.properties["formula.overdue"].displayName).toBe("Overdue");
      expect(base.views[1].filters.and).toEqual(['note["tasks-open"] > 0']);
      expect(h.app.workspace.leaves.some((l) => l.opened?.some((o) => o.path === `${TASKS}/Lists.base`))).toBe(true);
    });

    // @tg: verifies:: [[openspec:list-figures#List dashboard#Existing file is kept]]
    it("keeps an existing base file, says so and opens it", async () => {
      const h = await setup({ files: { Home: "", [`${TASKS}/Lists.base`]: "views: []\n" }, settings: ON });
      await openPrompt(h);
      await answer(h, "Create");
      expect(h.vault.text(`${TASKS}/Lists.base`)).toBe("views: []\n");
      expect(h.notices.at(-1)).toBe("Lists.base already exists");
      expect(h.app.workspace.leaves.some((l) => l.opened?.some((o) => o.path === `${TASKS}/Lists.base`))).toBe(true);
    });

    // @tg: verifies:: [[openspec:list-figures#List dashboard#Another path]]
    it("appends .base and creates a missing folder for another path", async () => {
      const h = await setup({ files: { Home: "" }, settings: ON });
      const input = await openPrompt(h);
      await h.type(input, "Dashboards/My lists");
      await answer(h, "Create");
      expect(h.vault.text("Dashboards/My lists.base")).toContain("views:");
    });

    // @tg: verifies:: [[openspec:list-figures#List dashboard#Overdue without a file change]]
    it("computes Overdue in the base from the next due date and today, so no list file is written for it", async () => {
      // jsdom cannot run Bases: this checks the formula and that the day change writes nothing (see bugs-to-fix.md)
      const fm = ["tasks-open: 1", "tasks-done: 0", "tasks-progress: 0", "tasks-next-due: 2026-12-19", "tasks-last-done:"];
      const h = await setup({ files: { [path("Home")]: file(fm, "# Home\n\n- [ ] a 📅 2026-12-19\n") }, settings: ON, now: "2026-12-19T23:59" });
      await openPrompt(h);
      await answer(h, "Create");
      const base = parse(h.vault.text(`${TASKS}/Lists.base`)!);
      expect(base.formulas.overdue).toContain("< today()");
      const writes = h.vault.writes.length;
      await h.advance(120_000);
      expect(h.vault.writes.length).toBe(writes);
    });

    // @tg: verifies:: [[openspec:list-figures#List dashboard#Base file is not a list]]
    it("shows no list for a base file in the task folder", async () => {
      const h = await setup({ files: { Home: "", [`${TASKS}/Lists.base`]: "views: []\n" }, settings: ON });
      expect(h.store.lists.map((l) => l.name)).toEqual(["Home"]);
      expect(h.$(`.qx-rail-lists [data-rail-key="lists:list:Lists"]`)).toBeNull();
    });

    // @tg: verifies:: [[openspec:list-figures#List dashboard]]
    it("names the columns in Chinese when the interface is Chinese", async () => {
      const h = await setup({ files: { Home: "" }, settings: ON, lang: "zh" });
      await openPrompt(h);
      await answer(h, "创建");
      const base = parse(h.vault.text(`${TASKS}/Lists.base`)!);
      expect(base.properties["note.tasks-open"].displayName).toBe("未完成");
      expect(base.views[0].name).toBe("清单");
    });
  });
});
