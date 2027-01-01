// Whether and how long a task waits for people. Whom it waits for is in `dependencies.ts`, which asks Obsidian for notes.
import { isOpenStatus } from "@quiet-tasks/task-parser/statuses";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { diffDays } from "@quiet-tasks/utilities/dates";

/** An open task with at least one person is waiting; a completed task keeps its fields as a record */
// @tg: implements:: [[openspec:waiting-for#Waiting fields in a task line]]
export function isWaiting(t: TaskNode): boolean {
  return isOpenStatus(t.status) && (t.waiting?.length ?? 0) > 0;
}

/** Whole days a task has waited (0 on the first day), or null without a since date */
export function waitingDays(t: TaskNode, now: string): number | null {
  return t.since ? Math.max(0, diffDays(t.since, now)) : null;
}
