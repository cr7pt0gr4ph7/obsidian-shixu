// The list figures: numbers about a list's tasks, written to its frontmatter
import { planDate } from "@quiet-tasks/task-parser/taskDates";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { isCompletedStatus, isOpenStatus } from "@quiet-tasks/task-parser/statuses";

/** Names of the list figures, in the order they are added to a frontmatter block */
export const LIST_FIGURE_NAMES = ["tasks-open", "tasks-done", "tasks-progress", "tasks-next-due", "tasks-last-done"] as const;

/**
 * The list figures of a list from its top-level tasks, as `[name, value]` pairs in the order of `LIST_FIGURE_NAMES`:
 * open and completed tasks (failed tasks and subtasks are not counted), progress in percent, the earliest date of an
 * open task that is not shelved (the deadline of a deadline-only task) and the latest completion date ("" for no date). They do not depend on today's date.
 */
// @tg: implements:: [[openspec:list-figures#List figures]]
export function listFigures(tasks: TaskNode[]): [name: string, value: string][] {
  let open = 0;
  let done = 0;
  let nextDue = "";
  let lastDone = "";
  for (const t of tasks) {
    if (isOpenStatus(t.status)) {
      open++;
      const day = t.shelved ? null : planDate(t);
      if (day && (!nextDue || day < nextDue)) nextDue = day;
    } else if (isCompletedStatus(t.status)) {
      done++;
      const d = t.completedAt?.slice(0, 10) ?? "";
      if (d > lastDone) lastDone = d;
    }
  }
  const progress = open + done ? Math.round((done * 100) / (open + done)) : 0;
  const values = [String(open), String(done), String(progress), nextDue, lastDone];
  return LIST_FIGURE_NAMES.map((name, i) => [name, values[i]]);
}
