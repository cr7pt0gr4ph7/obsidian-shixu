// Finding, collecting and removing tasks in a tree of tasks
import type { TaskNode } from "./model";

export function walkTasks(tasks: TaskNode[], fn: (t: TaskNode, parent: TaskNode | null) => void, parent: TaskNode | null = null) {
  for (const t of tasks) {
    fn(t, parent);
    walkTasks(t.children, fn, t);
  }
}

export function findTask(tasks: TaskNode[], id: string): TaskNode | null {
  let found: TaskNode | null = null;
  walkTasks(tasks, (t) => {
    if (t.id === id) found = t;
  });
  return found;
}

/** Ids of the tasks and of all their subtasks */
export function subtreeIdSet(tasks: TaskNode[]): Set<string> {
  const ids = new Set<string>();
  walkTasks(tasks, (t) => ids.add(t.id));
  return ids;
}

export function removeTask(tasks: TaskNode[], id: string): boolean {
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id === id) {
      tasks.splice(i, 1);
      return true;
    }
    if (removeTask(tasks[i].children, id)) return true;
  }
  return false;
}

export function detachTask(tasks: TaskNode[], id: string): TaskNode | null {
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id === id) {
      return tasks.splice(i, 1)[0];
    }
    const sub = detachTask(tasks[i].children, id);
    if (sub) return sub;
  }
  return null;
}

export function findSiblingsOf(tasks: TaskNode[], target: TaskNode): TaskNode[] | null {
  for (const t of tasks) {
    if (t === target) return tasks;
    const r = findSiblingsOf(t.children, target);
    if (r) return r;
  }
  return null;
}
