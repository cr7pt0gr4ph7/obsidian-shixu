// What the figures read from the task store. The store of `@quiet-tasks/task-store` has all of it; naming only these
// parts keeps this package free of Obsidian, which that store needs.
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import type { FocusEntry } from "@quiet-tasks/task-store/focusLog";
import type { Goal } from "@quiet-tasks/task-store/goals";
import type { TaskViewSettings } from "./settings";

/** What the statistics and reports read */
export interface StatsStore {
  readonly lists: ListInfo[];
  /** The sessions of the focus log */
  readonly focusEntries: FocusEntry[];
  getSettings(): Pick<TaskViewSettings, "contexts" | "restDays" | "allowMissedDay" | "dailyGoal">;
  dayOffTag(): string;
  dayOffDates(): Set<string>;
  colorOf(list: string): string;
  iconOf(list: string): string;
}

/** What the figures of goals read */
export interface GoalStore {
  readonly lists: ListInfo[];
  readonly goals: Goal[];
  /** The goals a list is linked to */
  listGoals(list: string): Goal[];
  /** The goals a task names */
  goalsOf(task: TaskNode, list: ListInfo): Goal[];
}
