// Dates and grouping of the tasks in the popup
import type { Task } from "./taskClient";

export type GroupName = "overdue" | "today" | "later" | "noDate";

export interface TaskGroup {
  name: GroupName;
  tasks: Task[];
}

/** A day in the local time zone as `YYYY-MM-DD` */
export function localDate(d: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

const groupOf = (task: Task, today: string): GroupName => {
  if (!task.date) return "noDate";
  if (task.date === today) return "today";
  return task.date < today ? "overdue" : "later";
};

/** The tasks by day, without empty groups; `onlyToday` leaves out what is neither due today nor overdue */
// @tg: implements:: [[openspec:thunderbird-extension#Task popup]]
export function groupTasks(tasks: Task[], today: string, onlyToday: boolean): TaskGroup[] {
  const names: GroupName[] = onlyToday ? ["overdue", "today"] : ["overdue", "today", "later", "noDate"];
  return names.map((name) => ({ name, tasks: tasks.filter((t) => groupOf(t, today) === name) })).filter((g) => g.tasks.length > 0);
}
