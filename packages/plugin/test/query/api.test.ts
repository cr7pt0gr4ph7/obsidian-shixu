// Unit tests for the query functions offered to other plugins: openspec/specs/search-query/spec.md, "Query functions for other plugins"
import { describe, expect, it } from "vitest";
import { createQueryApi } from "#obsidian-plugin/query/index";
import { lists, NOW } from "./helpers";

const api = (files: Record<string, string>) => createQueryApi(() => lists(files), () => NOW);

describe("query functions for other plugins", () => {
  // @tg: verifies:: [[openspec:search-query#Query functions for other plugins#Query from another plugin]]
  it("returns the matching top-level tasks with their list's name", () => {
    const a = api({ Work: "- [ ] Plan [important::yes] 📅 2026-12-21\n- [x] Old [important::yes] ✅ 2026-12-01" });
    const found = a.queryTasks("is:important status:open");
    expect(found.map((r) => [r.task.title, r.list])).toEqual([["Plan", "Work"]]);
  });

  // @tg: verifies:: [[openspec:search-query#Query functions for other plugins#Tree as JSON]]
  it("takes a tree stored as JSON", () => {
    const a = api({ Work: "- [ ] a #x 📅 2026-12-20\n- [ ] b #x 📅 2026-12-28\n- [ ] c 📅 2026-12-20" });
    const stored = JSON.stringify(a.parseQuery("tag:#x date:this-week"));
    expect(a.queryTasks(JSON.parse(stored)).map((r) => r.task.title)).toEqual(a.queryTasks("tag:#x date:this-week").map((r) => r.task.title));
    expect(a.queryTasks(JSON.parse(stored)).map((r) => r.task.title)).toEqual(["a"]);
    expect(a.serializeQuery(JSON.parse(stored))).toBe("tag:#x date:this-week");
  });

  // @tg: verifies:: [[openspec:search-query#Query functions for other plugins#Query with a problem]]
  it("returns no task for a query with a problem", () => {
    const a = api({ Work: "- [ ] Send invoice\n- [ ] Call bank" });
    expect(a.queryTasks("date:tomorow")).toEqual([]);
    expect(a.problemsOf(a.parseQuery("date:tomorow"))).toEqual([{ type: "error", text: "date:tomorow", code: "bad-value" }]);
  });

  // @tg: verifies:: [[openspec:search-query#Query functions for other plugins#Problem next to good terms]]
  it("returns no task for a problem next to good terms", () => {
    expect(api({ Work: "- [ ] Send invoice" }).queryTasks("invoice date:tomorow")).toEqual([]);
  });

  it("lists the tasks in the order of the lists and of the tasks, a task shown for a matching subtask", () => {
    const a = api({ B: "- [ ] b1 x\n- [ ] b2\n  - [ ] x", A: "- [ ] a1 x" });
    expect(a.queryTasks("x").map((r) => `${r.list}/${r.task.title}`)).toEqual(["B/b1 x", "B/b2", "A/a1 x"]);
    expect(a.queryTasks("").length).toBe(3);
  });
});
