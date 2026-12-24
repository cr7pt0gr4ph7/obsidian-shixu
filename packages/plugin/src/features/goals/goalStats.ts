// Figures of a goal: its work items, progress or target figures, next tasks, repeating tasks and the neglected mark
import { diffDays, fmtDate } from "@quiet-tasks/utilities/dates";
import { durationText, type Goal } from "@quiet-tasks/task-store/goals";
import { tr } from "@quiet-tasks/i18n";
import type { TaskStore } from "#obsidian-plugin/store";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import { isCompletedStatus, isFailedStatus, isOpenStatus } from "#obsidian-plugin/statuses";

/** A task or subtask that counts toward a goal */
export interface WorkItem {
  task: TaskNode;
  list: ListInfo;
  /** The parent of a subtask (its drawer opens for it); null for a top-level task */
  parent: TaskNode | null;
}

export interface GoalFigures {
  items: WorkItem[];
  done: WorkItem[];
  /** Open work items that are not repeating, by date (earliest first, undated last) */
  open: WorkItem[];
  /** Open repeating work items, listed with their rule and not counted as open */
  repeating: WorkItem[];
  /** Bar fill from 0 to 1 */
  ratio: number;
  /** "N of M tasks", "N / T unit" or "No tasks yet" */
  text: string;
  /** The neglected mark's text, or null */
  neglected: string | null;
}

/**
 * The work items of every goal, by goal: the tasks that name the goal and the subtasks that name it themselves, from
 * all lists, and the top-level tasks of lists linked to it; failed ones left out
 */
// @tg: implements:: [[openspec:goals#Work items of a goal]]
// @tg: implements:: [[openspec:goals#Tasks of linked lists]]
export function goalWorkItems(store: TaskStore): Map<Goal, WorkItem[]> {
  const out = new Map<Goal, WorkItem[]>(store.goals.map((g) => [g, []]));
  for (const list of store.lists) {
    const listGoals = store.listGoals(list.name);
    const walk = (tasks: TaskNode[], parent: TaskNode | null) => {
      for (const task of tasks) {
        const goals = new Set(store.goalsOf(task, list));
        if (!parent) for (const g of listGoals) goals.add(g);
        if (!isFailedStatus(task.status)) for (const g of goals) out.get(g)?.push({ task, list, parent });
        walk(task.children, task);
      }
    };
    walk(list.tasks, null);
  }
  return out;
}

const byDate = (a: WorkItem, b: WorkItem) => (a.task.due || "9999-99-99").localeCompare(b.task.due || "9999-99-99");

/** The figures of a goal from its work items, on `today`; `neglectDays` 0 turns the neglected mark off */
// @tg: implements:: [[openspec:goals#Goal progress]]
// @tg: implements:: [[openspec:goals#Goal target]]
// @tg: implements:: [[openspec:goals#Next tasks of a goal]]
export function goalFigures(goal: Goal, items: WorkItem[], today: string, neglectDays: number): GoalFigures {
  const done = items.filter((i) => isCompletedStatus(i.task.status));
  const openAll = items.filter((i) => isOpenStatus(i.task.status));
  const repeating = openAll.filter((i) => !!i.task.repeat);
  const open = openAll.filter((i) => !i.task.repeat).sort(byDate);
  let ratio: number;
  let text: string;
  if (goal.target) {
    ratio = Math.min(1, done.length / goal.target);
    text = goal.unit ? tr("goals.targetFigures", { done: done.length, target: goal.target, unit: goal.unit }) : tr("goals.targetFiguresNoUnit", { done: done.length, target: goal.target });
  } else {
    const total = done.length + open.length;
    ratio = total ? done.length / total : 0;
    text = total ? tr("goals.taskFigures", { done: done.length, count: total }) : tr("goals.noTasksYet");
  }
  return { items, done, open, repeating, ratio, text, neglected: goal.state === "active" ? neglectedText(goal, done, openAll.length, today, neglectDays) : null };
}

/**
 * The neglected mark of an active goal whose period has started: "No open task" without an open work item, or
 * "Nothing completed for …" when its last completed work item (else the start of its period, else the note's
 * creation) is more than `neglectDays` days ago
 */
// @tg: implements:: [[openspec:goals#Neglected goals]]
export function neglectedText(goal: Goal, done: WorkItem[], openCount: number, today: string, neglectDays: number): string | null {
  if (!neglectDays) return null;
  if (goal.start && goal.start > today) return null;
  if (!openCount) return tr("goals.noOpenTask");
  const last = done.map((i) => i.task.completedAt || "").filter(Boolean).sort().pop();
  const since = last ?? goal.start ?? (goal.created ? fmtDate(new Date(goal.created)) : null);
  if (!since) return null;
  const days = diffDays(since, today);
  return days > neglectDays ? tr("goals.nothingCompleted", { duration: durationText(days) }) : null;
}

/** Active goals ordered by the end of their period (earliest first, without an end last), then by name */
// @tg: implements:: [[openspec:goals#Goals section]]
export function sortActiveGoals(goals: Goal[]): Goal[] {
  return [...goals].sort((a, b) => (a.end || "9999-99-99").localeCompare(b.end || "9999-99-99") || a.name.localeCompare(b.name, "zh"));
}

/** Past goals ordered by the end of their period, latest first (without an end last), then by name */
// @tg: implements:: [[openspec:goals#Past goals]]
export function sortPastGoals(goals: Goal[]): Goal[] {
  return [...goals].sort((a, b) => (b.end || "").localeCompare(a.end || "") || a.name.localeCompare(b.name, "zh"));
}
