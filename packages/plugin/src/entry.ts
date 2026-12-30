// Entry points shared by the ways into the plugin from outside the view (the plugin API, and later `obsidian://`
// links and capture from the editor): task references and the default list of a new task
import type { TaskStore } from "./store";
import type { ListInfo, TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
import { walkTasks } from "@quiet-tasks/task-parser/tree";
import { isOpenStatus } from "./statuses";

/** The result of resolving a reference; null when it is not a reference at all */
export interface ResolvedRef {
  /** The task meant, or for an ambiguous reference the first match in the file; null if nothing matches */
  hit: TaskHit | null;
  /** Several tasks match and the open-task rule does not pick one */
  ambiguous: boolean;
}

/** The reference that survives reloads: `<list>#^<block id>` with a block id, `<list>#<title>` otherwise */
// @tg: implements:: [[openspec:plugin-api#Task references]]
export function taskRef(listName: string, t: TaskNode): string {
  return t.blockId ? `${listName}#^${t.blockId}` : `${listName}#${t.title}`;
}

/**
 * Resolve a task reference (see "Task references" in the plugin API): an `id` is looked up first, then a ref string,
 * whose list part is the longest list name it starts with followed by `#`. A title matches tasks and subtasks of the
 * list with exactly that title; of several, the one open task is meant, otherwise the reference is ambiguous.
 * Returns null for something that is no reference (a number, an object without the fields).
 */
// @tg: implements:: [[openspec:plugin-api#Task references]]
export function resolveTaskRef(store: TaskStore, ref: unknown): ResolvedRef | null {
  const none: ResolvedRef = { hit: null, ambiguous: false };
  if (typeof ref === "string") {
    if (!ref) return null;
    const byId = store.find(ref);
    if (byId) return { hit: byId, ambiguous: false };
    const list = [...store.lists].sort((a, b) => b.name.length - a.name.length).find((l) => ref.startsWith(`${l.name}#`));
    if (!list) return none;
    const rest = ref.slice(list.name.length + 1);
    if (rest.startsWith("^")) {
      const blockId = rest.slice(1);
      let hit: TaskHit | null = null;
      walkTasks(list.tasks, (t) => {
        if (!hit && t.blockId === blockId) hit = { list, task: t };
      });
      return { hit, ambiguous: false };
    }
    return byTitle(list, rest);
  }
  if (!ref || typeof ref !== "object") return null;
  const o = ref as Record<string, unknown>;
  if (typeof o.id === "string" || typeof o.ref === "string") {
    const byId = typeof o.id === "string" ? store.find(o.id) : null;
    if (byId) return { hit: byId, ambiguous: false };
    return typeof o.ref === "string" ? resolveTaskRef(store, o.ref) : none;
  }
  if (typeof o.list === "string" && typeof o.title === "string") {
    const list = store.list(o.list);
    return list ? byTitle(list, o.title) : none;
  }
  return null;
}

function byTitle(list: ListInfo, title: string): ResolvedRef {
  const matches: TaskNode[] = [];
  walkTasks(list.tasks, (t) => {
    if (t.title === title) matches.push(t);
  });
  if (!matches.length) return { hit: null, ambiguous: false };
  if (matches.length === 1) return { hit: { list, task: matches[0] }, ambiguous: false };
  const open = matches.filter((t) => isOpenStatus(t.status));
  if (open.length === 1) return { hit: { list, task: open[0] }, ambiguous: false };
  return { hit: { list, task: matches[0] }, ambiguous: true };
}

/** The list a new task in the view or captured from a note goes to when none is given: the list of the previous new task, otherwise the first list */
// @tg: implements:: [[openspec:main-view#Context defaults for new tasks]]
export function defaultListName(store: TaskStore): string | null {
  if (store.lastAddList && store.list(store.lastAddList)) return store.lastAddList;
  return store.lists[0]?.name ?? null;
}

/** The list a new task from outside goes to: the one it names, otherwise the one chosen in the settings */
export interface OutsideList {
  /** Null if the task names a list that does not exist */
  name: string | null;
  /** `name` comes from the settings, so the file is created if it does not exist */
  incoming: boolean;
}

/**
 * The list for a new task from an app, a link or the plugin API. Naming the list of the settings counts as naming none:
 * apps are told its name as the default, also before its file exists
 */
// @tg: implements:: [[openspec:task-lists#Default list for incoming tasks]]
export function outsideList(store: TaskStore, named?: string | null): OutsideList {
  const incoming = store.incomingList;
  if (named === undefined || named === null || named === incoming) return { name: incoming, incoming: true };
  return { name: store.list(named)?.name ?? null, incoming: false };
}

/** The list of the settings, created if it does not exist; if that fails, the list a new task in the view goes to */
// @tg: implements:: [[openspec:task-lists#Default list for incoming tasks]]
export async function ensureIncomingList(store: TaskStore): Promise<string | null> {
  return (await store.ensureList(store.incomingList)) ?? defaultListName(store);
}

/**
 * Remember the list of a task added from outside as the previous one. The list of the settings is left out: nobody chose
 * it for this task, so new tasks in the view keep going to the list the user added to last
 */
// @tg: implements:: [[openspec:task-lists#Default list for incoming tasks]]
export function rememberOutsideList(store: TaskStore, name: string) {
  if (name !== store.incomingList) store.lastAddList = name;
}
