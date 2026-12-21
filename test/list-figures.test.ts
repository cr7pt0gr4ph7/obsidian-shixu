import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { setLang } from "../src/i18n";
import { DEFAULT_SETTINGS } from "../src/settings";
import { LIST_FIGURE_NAMES, listFigures, parseTaskSection, removeFrontmatterProps, setFrontmatterProps } from "../src/store";
import { dashboardPath, listDashboardBase } from "../src/dashboard";

const figures = (taskText: string) => Object.fromEntries(listFigures(parseTaskSection(taskText).tasks));

describe("listFigures", () => {
  it("returns the five figures in a fixed order", () => {
    expect(listFigures([]).map(([name]) => name)).toEqual([...LIST_FIGURE_NAMES]);
  });

  it("counts top-level tasks only and leaves failed tasks out", () => {
    expect(figures("- [ ] a 📅 2026-12-22\n    - [ ] a1 📅 2026-12-20\n- [ ] b 📅 2026-12-24\n- [ ] c\n- [x] d ✅ 2026-12-18\n- [x] e ✅ 2026-12-10\n- [-] f")).toEqual({
      shixu_open: "3",
      shixu_done: "2",
      shixu_progress: "40",
      shixu_next_due: "2026-12-22",
      shixu_last_done: "2026-12-18",
    });
  });

  it.each([
    ["- [x] a ✅ 2026-12-01\n- [x] b ✅ 2026-12-02\n- [ ] c", "67"],
    ["- [x] a ✅ 2026-12-01\n- [ ] b\n- [ ] c", "33"],
    ["- [-] a", "0"],
    ["", "0"],
  ])("rounds the progress of %j to %s", (text, progress) => {
    expect(figures(text).shixu_progress).toBe(progress);
  });

  it("does not depend on today's date", () => {
    expect(figures("- [ ] a 📅 2020-01-01").shixu_next_due).toBe("2020-01-01");
  });

  it("leaves shelved and undated tasks out of the next due date", () => {
    expect(figures("- [ ] a 📅 2026-12-20 📑\n- [ ] b")).toMatchObject({ shixu_open: "2", shixu_next_due: "" });
  });
});

describe("frontmatter lines of the figures", () => {
  it("writes an empty value with nothing after the colon", () => {
    expect(setFrontmatterProps("", [["shixu_next_due", ""]])).toBe("---\nshixu_next_due:\n---\n");
    expect(setFrontmatterProps("---\nshixu_next_due: 2026-12-01\n---\n", [["shixu_next_due", ""]])).toBe("---\nshixu_next_due:\n---\n");
  });

  it("gives the same bytes when the same figures are set twice", () => {
    const once = setFrontmatterProps("---\naliases: [Job]\n---\n", listFigures(parseTaskSection("- [ ] a 📅 2026-12-08").tasks));
    expect(setFrontmatterProps(once, listFigures(parseTaskSection("- [ ] a 📅 2026-12-08").tasks))).toBe(once);
  });

  it("removes only the named top-level lines and keeps CRLF line ends", () => {
    expect(removeFrontmatterProps("---\r\nicon: home\r\nshixu_open: 1\r\n---\r\n", LIST_FIGURE_NAMES)).toBe("---\r\nicon: home\r\n---\r\n");
    expect(removeFrontmatterProps("---\nnote: shixu_open: 1\n  shixu_open: 1\n---\n", LIST_FIGURE_NAMES)).toBe("---\nnote: shixu_open: 1\n  shixu_open: 1\n---\n");
  });

  it("drops a block that is left empty and returns an unchanged block as it is", () => {
    expect(removeFrontmatterProps("---\nshixu_open: 1\nshixu_done: 0\n---\n", LIST_FIGURE_NAMES)).toBe("");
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
    const base = parse(listDashboardBase("Shixu/Tasks"));
    expect(base.filters).toEqual({ and: ['file.inFolder("Shixu/Tasks")', 'file.ext == "md"'] });
    expect(base.formulas.overdue).toBe("if(note.shixu_next_due, date(note.shixu_next_due) < today(), false)");
    expect(base.views.map((v: { type: string; name: string }) => [v.type, v.name])).toEqual([
      ["table", "Lists"],
      ["cards", "Active"],
    ]);
    expect(base.views[1].sort).toEqual([{ property: "note.shixu_next_due", direction: "ASC" }]);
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
