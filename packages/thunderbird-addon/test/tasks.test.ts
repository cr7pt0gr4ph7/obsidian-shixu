import { expect, it } from "vitest";
import { groupTasks, localDate } from "#thunderbird/tasks";
import { sampleState } from "#thunderbird/fakeClient";

const today = "2026-12-24";
const { tasks } = sampleState(new Date(2026, 11, 24, 23, 30));
const names = (onlyToday: boolean) => groupTasks(tasks, today, onlyToday).map((g) => [g.name, g.tasks.map((t) => t.title)]);

it("formats the local day", () => {
  expect(localDate(new Date(2026, 0, 5, 0, 1))).toBe("2026-01-05");
  expect(localDate(new Date(2026, 11, 24, 23, 59))).toBe("2026-12-24");
});

it("groups by day and leaves out empty groups", () => {
  expect(names(false)).toEqual([
    ["overdue", ["Send the travel receipts"]],
    ["today", ["Review the office contract", "Call Anna"]],
    ["later", ["Prepare the agenda"]],
    ["noDate", ["Look for a new desk lamp"]],
  ]);
  expect(names(true).map(([name]) => name)).toEqual(["overdue", "today"]);
});
