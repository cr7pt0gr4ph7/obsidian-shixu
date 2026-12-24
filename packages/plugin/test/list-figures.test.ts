import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { setLang } from "@quiet-tasks/i18n";
import { DEFAULT_SETTINGS } from "#obsidian-plugin/settings/index";
import { removeFrontmatterProps, setFrontmatterProps } from "@quiet-tasks/task-parser/format/frontmatter";
import { LIST_FIGURE_NAMES, listFigures } from "@quiet-tasks/task-store/lists/figures";
import { parseTaskSection } from "@quiet-tasks/task-parser/format/listFile";
import { dashboardPath, listDashboardBase } from "#obsidian-plugin/dashboard";

const figures = (taskText: string) => Object.fromEntries(listFigures(parseTaskSection(taskText).tasks));

describe("listFigures", () => {
  it("returns the five figures in a fixed order", () => {
    expect(listFigures([]).map(([name]) => name)).toEqual([...LIST_FIGURE_NAMES]);
  });

  it("counts top-level tasks only and leaves failed tasks out", () => {
    expect(figures("- [ ] a 📅 2026-12-22\n    - [ ] a1 📅 2026-12-20\n- [ ] b 📅 2026-12-24\n- [ ] c\n- [x] d ✅ 2026-12-18\n- [x] e ✅ 2026-12-10\n- [-] f")).toEqual({
      "tasks-open": "3",
      "tasks-done": "2",
      "tasks-progress": "40",
      "tasks-next-due": "2026-12-22",
      "tasks-last-done": "2026-12-18",
    });
  });

  it.each([
    ["- [x] a ✅ 2026-12-01\n- [x] b ✅ 2026-12-02\n- [ ] c", "67"],
    ["- [x] a ✅ 2026-12-01\n- [ ] b\n- [ ] c", "33"],
    ["- [-] a", "0"],
    ["", "0"],
  ])("rounds the progress of %j to %s", (text, progress) => {
    expect(figures(text)["tasks-progress"]).toBe(progress);
  });

  it("does not depend on today's date", () => {
    expect(figures("- [ ] a 📅 2020-01-01")["tasks-next-due"]).toBe("2020-01-01");
  });

  it("leaves shelved and undated tasks out of the next date", () => {
    expect(figures("- [ ] a 📅 2026-12-20 📑\n- [ ] b")).toMatchObject({ "tasks-open": "2", "tasks-next-due": "" });
  });
});

describe("frontmatter lines of the figures", () => {
  it("writes an empty value with nothing after the colon", () => {
    expect(setFrontmatterProps("", [["tasks-next-due", ""]])).toBe("---\ntasks-next-due:\n---\n");
    expect(setFrontmatterProps("---\ntasks-next-due: 2026-12-01\n---\n", [["tasks-next-due", ""]])).toBe("---\ntasks-next-due:\n---\n");
  });

  it("gives the same bytes when the same figures are set twice", () => {
    const once = setFrontmatterProps("---\naliases: [Job]\n---\n", listFigures(parseTaskSection("- [ ] a 📅 2026-12-08").tasks));
    expect(setFrontmatterProps(once, listFigures(parseTaskSection("- [ ] a 📅 2026-12-08").tasks))).toBe(once);
  });

  it("removes only the named top-level lines and keeps CRLF line ends", () => {
    expect(removeFrontmatterProps("---\r\nicon: home\r\ntasks-open: 1\r\n---\r\n", LIST_FIGURE_NAMES)).toBe("---\r\nicon: home\r\n---\r\n");
    expect(removeFrontmatterProps("---\nnote: tasks-open: 1\n  tasks-open: 1\n---\n", LIST_FIGURE_NAMES)).toBe("---\nnote: tasks-open: 1\n  tasks-open: 1\n---\n");
  });

  it("drops a block that is left empty and returns an unchanged block as it is", () => {
    expect(removeFrontmatterProps("---\ntasks-open: 1\ntasks-done: 0\n---\n", LIST_FIGURE_NAMES)).toBe("");
    const fm = "---\nicon: home\n---\n";
    expect(removeFrontmatterProps(fm, LIST_FIGURE_NAMES)).toBe(fm);
    expect(removeFrontmatterProps("", LIST_FIGURE_NAMES)).toBe("");
  });
});

describe("the setting", () => {
  it("is off by default", () => {
    expect(DEFAULT_SETTINGS.listFiguresInFrontmatter).toBe(false);
  });
});

describe("listDashboardBase", () => {
  it("filters on the task folder and Markdown files and defines both views", () => {
    setLang("en");
    const base = parse(listDashboardBase("Projects/Tasks"));
    expect(base.filters).toEqual({ and: ['file.inFolder("Projects/Tasks")', 'file.ext == "md"'] });
    expect(base.formulas.overdue).toBe('if(note["tasks-next-due"], date(note["tasks-next-due"]) < today(), false)');
    expect(base.views.map((v: { type: string; name: string }) => [v.type, v.name])).toEqual([
      ["table", "Lists"],
      ["cards", "Active"],
    ]);
    expect(base.views[1].sort).toEqual([{ property: "note.tasks-next-due", direction: "ASC" }]);
  });

  it("escapes quotes in the folder name and has no folder filter for the vault root", () => {
    expect(parse(listDashboardBase('My "lists"')).filters.and[0]).toBe('file.inFolder("My \\"lists\\"")');
    expect(parse(listDashboardBase("/")).filters.and).toEqual(['file.ext == "md"']);
  });

  it.each([
    ["Tasks/Lists", "Tasks/Lists.base"],
    ["Tasks/Lists.base", "Tasks/Lists.base"],
    [" Dashboards/My lists ", "Dashboards/My lists.base"],
  ])("turns the path %j into %j", (input, path) => {
    expect(dashboardPath(input)).toBe(path);
  });
});
