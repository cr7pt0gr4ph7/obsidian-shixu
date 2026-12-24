// What the popup shows: the views of Quiet Tasks by day, with the tasks that were just completed in their places
import type { QuietTasksClient, Task, TaskChanged, View } from "@quiet-tasks/app-client";

export type GroupName = "overdue" | "today" | "later" | "noDate";
export type Groups = Record<GroupName, Task[]>;

export interface TaskView {
  groups: Groups;
  /** The context chosen in Obsidian, which leaves out other tasks */
  context: string | null;
  /** There are more tasks than Obsidian gave */
  truncated: boolean;
}

const byDay = (a: Task, b: Task) => (a.date ?? "").localeCompare(b.date ?? "") || (a.time ?? "~").localeCompare(b.time ?? "~");

/** Today's tasks as Quiet Tasks chooses and sorts them, and the open tasks of `lists` that are not among them */
// @tg: implements:: [[openspec:thunderbird-extension#Task popup]]
export function groupTasks(today: View, lists: View[]): TaskView {
  const known = new Set(today.tasks.map((t) => t.id));
  const others = lists.flatMap((l) => l.tasks).filter((t) => !known.has(t.id));
  return {
    groups: {
      overdue: today.tasks.filter((t) => t.overdue),
      today: today.tasks.filter((t) => !t.overdue),
      later: others.filter((t) => t.date).sort(byDay),
      noDate: others.filter((t) => !t.date),
    },
    context: today.context,
    truncated: [today, ...lists].some((v) => v.truncated),
  };
}

export async function loadTasks(client: QuietTasksClient, onlyToday: boolean): Promise<TaskView> {
  if (onlyToday) return groupTasks(await client.today(), []);
  const [today, { lists }] = await Promise.all([client.today(), client.lists()]);
  return groupTasks(today, await Promise.all(lists.filter((l) => l.open).map((l) => client.list(l.name))));
}

/** The tasks completed since the popup opened, by the id they had before */
export type Completed = ReadonlyMap<string, TaskChanged | null>;

/** `open` with the completed tasks of `shown` after the task they followed, so that a wrong click can be taken back */
export function keepCompleted(shown: Task[], open: Task[], completed: Completed): Task[] {
  const before = new Map(shown.map((t) => [t.id, t]));
  const tasks = open
    .filter((t) => !t.closed && !completed.has(t.id))
    .map((t) => ({ ...t, subtasks: keepCompleted(before.get(t.id)?.subtasks ?? [], t.subtasks, completed) }));
  let at = 0;
  for (const task of shown) {
    if (completed.has(task.id)) tasks.splice(at++, 0, task);
    else at = tasks.findIndex((t) => t.id === task.id) + 1 || at;
  }
  return tasks;
}
