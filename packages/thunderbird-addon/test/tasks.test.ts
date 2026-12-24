import type { Task, View } from "@quiet-tasks/app-client";
import { expect, it } from "vitest";
import { groupTasks, keepCompleted } from "#thunderbird/tasks";

const task = (id: string, more: Partial<Task> = {}): Task => ({ id, titleText: id, closed: false, overdue: false, date: null, time: null, subtasks: [], ...more }) as Task;
const view = (tasks: Task[], more: Partial<View> = {}): View => ({ tasks, context: null, truncated: false, ...more }) as View;
const ids = (tasks: Task[]) => tasks.map((t) => t.id);

it("takes today's tasks as Obsidian gives them and sorts the others by day", () => {
  // "waiting" has no date, but Obsidian counts it among today's
  const today = view([task("late", { overdue: true, date: "2026-12-20" }), task("waiting"), task("now", { date: "2026-12-24" })]);
  const lists = [view([task("far", { date: "2027-01-02" }), task("waiting"), task("idea")]), view([task("near", { date: "2026-12-26" })], { truncated: true })];
  const { groups, truncated } = groupTasks(today, lists);
  expect(Object.values(groups).map(ids)).toEqual([["late"], ["waiting", "now"], ["near", "far"], ["idea"]]);
  expect(truncated).toBe(true);
});

it("keeps completed tasks and subtasks in their places and leaves out closed ones", () => {
  const shown = [task("a"), task("b"), task("c", { subtasks: [task("c1"), task("c2")] })];
  const open = [task("a"), task("new"), task("c", { subtasks: [task("c1", { closed: true }), task("c2"), task("c3", { closed: true })] })];
  const kept = keepCompleted(shown, open, new Map([["b", null], ["c1", null]]));
  expect(ids(kept)).toEqual(["a", "b", "new", "c"]);
  expect(ids(kept[3].subtasks)).toEqual(["c1", "c2"]);
});
