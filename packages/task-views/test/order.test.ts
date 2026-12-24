import { describe, expect, it } from "vitest";
import { parseTaskLine } from "@quiet-tasks/task-parser/format/taskLine";
import { sortByDayOrder } from "#task-views/order";

describe("sortByDayOrder", () => {
  it("sortByDayOrder sorts by order, keeping unordered tasks last in their original order", () => {
    const row = (title: string, order: number | null, status: " " | "x" = " ") => ({ task: { ...parseTaskLine(`- [${status}] ${title}`)!, order } });
    const sorted = sortByDayOrder([row("a", null), row("b", 2), row("c", 1, "x"), row("d", 1), row("e", null)]);
    expect(sorted.map((r) => r.task.title).join("")).toBe("dbaec");
  });
});
