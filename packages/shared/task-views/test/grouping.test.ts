// Unit tests for src/grouping.ts: grouping rules and group headers between task rows
import { describe, expect, it } from "vitest";
import { activeGroupingRules, groupByRules, groupOf, groupRows, parseGroupMatch, type GroupingRule } from "#task-views/grouping";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { parseTaskLine } from "@quiet-tasks/task-parser/format/taskLine";

function task(line: string): TaskNode {
  const t = parseTaskLine(line);
  if (!t) throw new Error(`not a task line: ${line}`);
  return t;
}
const rule = (header: string, match: string, enabled = true): GroupingRule => ({ enabled, header, match });
/** The rows of `lines` as the sequence of headers (`# H`) and task titles that groupRows() gives */
function layout(rules: GroupingRule[], lines: string[]): string[] {
  const rows = lines.map((l) => ({ task: task(l) }));
  return groupRows(rows, groupByRules(activeGroupingRules(rules), "Other")).map((it) => (it.kind === "header" ? `# ${it.header}` : it.row.task.title));
}

describe("grouping", () => {
  describe("parseGroupMatch", () => {
    it.each([
      ["#Work", { kind: "tag", tag: "Work" }],
      ["  #Projects/External ", { kind: "tag", tag: "Projects/External" }],
      ["#工作", { kind: "tag", tag: "工作" }],
    ])("parses %j as a tag", (input, expected) => {
      expect(parseGroupMatch(input)).toEqual(expected);
    });

    it.each(["", "Work", "#", "#123", "#a b", "tag:#Work"])("rejects %j", (input) => {
      expect(parseGroupMatch(input)).toBeNull();
    });
  });

  // @tg: verifies:: [[openspec:list-boards#Grouping rules#First matching rule wins]]
  it("puts a task into the first enabled rule it matches", () => {
    const rules = activeGroupingRules([rule("Work", "#Work"), rule("Urgent", "#urgent")]);
    expect(groupOf(task("- [ ] a #urgent #Work"), rules)?.header).toBe("Work");
    expect(groupOf(task("- [ ] b #urgent"), rules)?.header).toBe("Urgent");
    expect(groupOf(task("- [ ] c"), rules)).toBeNull();
  });

  // @tg: verifies:: [[openspec:list-boards#Grouping rules#Nested tags]]
  it("matches nested tags and ignores case", () => {
    const rules = activeGroupingRules([rule("Projects", "#Projects")]);
    expect(groupOf(task("- [ ] a #Projects/External"), rules)?.header).toBe("Projects");
    expect(groupOf(task("- [ ] b #projects"), rules)?.header).toBe("Projects");
    expect(groupOf(task("- [ ] c #ProjectsOld"), rules)).toBeNull();
  });

  // @tg: verifies:: [[openspec:list-boards#Grouping rules#Disabled and unsupported rules]]
  it("ignores disabled rules and unsupported match expressions", () => {
    const rules = activeGroupingRules([rule("Work", "#Work", false), rule("Words", "Work")]);
    expect(rules).toEqual([]);
    expect(groupOf(task("- [ ] a #Work"), rules)).toBeNull();
  });

  it("uses the match as header when the header is empty, and keeps the rule's index", () => {
    expect(activeGroupingRules([rule("Off", "#x", false), rule(" ", "#Work")])).toMatchObject([{ index: 1, header: "#Work" }]);
  });

  it("tolerates missing rules", () => {
    expect(activeGroupingRules(undefined)).toEqual([]);
  });

  describe("groupRows", () => {
    const rules = [rule("Header 1", "#one"), rule("Header 2", "#two")];

    it("inserts a header before every run of tasks of the same group", () => {
      expect(layout(rules, ["- [ ] Task 1 #one", "- [ ] Task 2 #one", "- [ ] Task 3 #one", "- [ ] Task 4 #two"])).toEqual([
        "# Header 1",
        "Task 1",
        "Task 2",
        "Task 3",
        "# Header 2",
        "Task 4",
      ]);
    });

    it("keeps the order of the rows, repeating headers", () => {
      expect(layout(rules, ["- [ ] Task 1 #one", "- [ ] Task 4 #two", "- [ ] Task 2 #one", "- [ ] Task 3 #one"])).toEqual([
        "# Header 1",
        "Task 1",
        "# Header 2",
        "Task 4",
        "# Header 1",
        "Task 2",
        "Task 3",
      ]);
    });

    it("gives ungrouped rows a header only after a group", () => {
      const r = [rule("Work", "#Work")];
      expect(layout(r, ["- [ ] a #Work", "- [ ] b #Work", "- [ ] c"])).toEqual(["# Work", "a", "b", "# Other", "c"]);
      expect(layout(r, ["- [ ] c", "- [ ] a #Work", "- [ ] b #Work"])).toEqual(["c", "# Work", "a", "b"]);
    });

    it("adds no headers without rules", () => {
      expect(layout([], ["- [ ] a #Work", "- [ ] b"])).toEqual(["a", "b"]);
    });

    it("gives every header a unique key", () => {
      const rows = ["- [ ] a #one", "- [ ] b #two", "- [ ] c #one", "- [ ] d", "- [ ] e #two"].map((l) => ({ task: task(l) }));
      const keys = groupRows(rows, groupByRules(activeGroupingRules(rules), "Other")).flatMap((it) => (it.kind === "header" ? [it.key] : []));
      expect(new Set(keys).size).toBe(keys.length);
      expect(keys).toHaveLength(5);
    });
  });
});
