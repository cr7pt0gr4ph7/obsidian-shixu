// Helpers that several UI tests share, on top of the harness
import type { TaskContext } from "#obsidian-plugin/features/contexts/contexts";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { type Harness, setup, type SetupOptions } from "./harness";

/** Settings: the "All" view, showing completed tasks; overdue dates are kept as they are written */
export const ALL = { defaultSection: "list" as const, autoPostpone: false, hideDone: false, hideDoneByView: { tasks: false, plan: false, month: false } };

/** The context "Work" with the tag #work and its subtags */
export const WORK: TaskContext = { name: "Work", tags: [{ tag: "work", includeSubtags: true }], color: "blue", icon: "briefcase" };

/** A filler task: completing it makes the plugin save its list */
export const FILLER = "zz";

/** Boot in "All" (see `ALL`) with these files */
export function boot(files: Record<string, string>, opts: SetupOptions = {}) {
  return setup({ ...opts, files, settings: { ...ALL, ...(opts.settings ?? {}) } });
}

/** Read `content` in the list Home, save Home through the view, and return its task lines without the filler */
export async function roundTrip(content: string, opts: SetupOptions = {}): Promise<string[]> {
  const h = await boot({ Home: `${content}\n- [ ] ${FILLER}` }, opts);
  await h.click(h.$(".qx-circle", h.row(FILLER))!);
  return h.lines("Home").filter((l) => !l.includes(FILLER));
}

/** The task titled `title` in any list, subtasks included */
export function task(h: Harness, title: string): TaskNode {
  const find = (tasks: TaskNode[]): TaskNode | undefined => {
    for (const t of tasks) {
      const hit = t.title === title ? t : find(t.children);
      if (hit) return hit;
    }
  };
  for (const l of h.store.lists) {
    const hit = find(l.tasks);
    if (hit) return hit;
  }
  throw new Error(`No task "${title}"`);
}

/** The line of a task row, without its subtasks */
export const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .qx-task-line")!;

/** Open the detail drawer of the task `title` */
export async function openDrawer(h: Harness, title: string) {
  await h.click(line(h.row(title)));
  return h.detail!;
}

/** The entries of the open suggestion list */
export const suggestions = () => [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")];
