// Editing the details of several tasks at once: what the fields of the selected tasks have in common, and the edit the
// batch details dialog makes. `TaskStore.batchEdit` applies it to every task as single edits would, in one undo step
import { tagKey } from "@quiet-tasks/task-parser/text/tags";
import { personOf, type Blocker, type Person } from "./blockers/dependencies";
import type { TaskStore } from "./store";
import { applyPatch, rescheduleTask } from "./tasks/edit";
import type { ListInfo, TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
import { today } from "@quiet-tasks/utilities/dates";
import { isOpenStatus, waitingStatusChange } from "@quiet-tasks/task-parser/statuses";

/** A person with the entry that names them in a list */
export type NamedPerson = Person & { entry: string };

/** Entries added to and taken out of a set of every task (tags, goals, blockers, people); all others stay */
export interface SetEdit {
  add: string[];
  remove: string[];
  /** Entries that give way to another one, in their place, in the tasks that have them */
  replace?: [from: string, to: string][];
}

/** The fields to change on every task; a field left out stays as each task has it, null removes it */
export interface BatchEdit {
  list?: string;
  startDate?: string | null;
  due?: string | null;
  /** The date comes from a quick date button: open tasks follow the rules of these buttons (see `rescheduleTask`) */
  quickDate?: boolean;
  deadline?: string | null;
  time?: string | null;
  repeat?: string | null;
  /** Minutes, 0 for none */
  estimate?: number;
  spent?: number;
  priority?: { important: boolean; urgent: boolean };
  /** Tags without `#` */
  tags?: SetEdit;
  /** `goalKey`s; the added ones are paths of goals */
  goals?: SetEdit;
  /** `blockerKey`s to remove, ids of tasks to add; open tasks only, as in the details */
  blockers?: SetEdit;
  /** People to add, `Person` keys to remove; open tasks only, as in the details */
  waiting?: { add: NamedPerson[]; remove: string[] };
  /** The since date of the open tasks that wait for someone afterwards */
  since?: string | null;
}

/** What several tasks have in a field: the value all of them share, or `mixed` */
export type Shared<T> = { mixed: false; value: T } | { mixed: true; value?: undefined };

// @tg: implements:: [[openspec:task-detail#Mixed fields in the batch details]]
export function shared<T>(hits: readonly TaskHit[], get: (t: TaskNode, list: ListInfo) => T): Shared<T> {
  const values = new Set(hits.map((h) => get(h.task, h.list)));
  return values.size === 1 ? { mixed: false, value: [...values][0] } : { mixed: true };
}

/** An entry of a set field (a tag, goal, blocker or person) that `count` of the tasks have */
export interface SharedEntry {
  key: string;
  label: string;
  count: number;
}

/** The entries any of the tasks has, each once, in the order they are met */
export function sharedEntries(hits: readonly TaskHit[], get: (h: TaskHit) => { key: string; label: string }[]): SharedEntry[] {
  const out = new Map<string, SharedEntry>();
  for (const h of hits) {
    for (const { key, label } of new Map(get(h).map((e) => [e.key, e])).values()) {
      const entry = out.get(key);
      if (entry) entry.count++;
      else out.set(key, { key, label, count: 1 });
    }
  }
  return [...out.values()];
}

/** Two goal links are the same entry when they lead to the same goal, unknown ones when they show the same name */
export const goalKey = (g: { goal: { path: string } | null; name: string }) => g.goal?.path ?? `?${g.name}`;

/** Two blocker links are the same entry when they lead to the same task, unknown ones when they are written alike */
export function blockerKey(b: Blocker): string {
  if (b.target?.kind === "task") return b.target.task.id;
  return b.target ? `${b.target.path}:${b.target.line}` : `?${b.link}`;
}

export function peopleOfHit(store: TaskStore, h: TaskHit): NamedPerson[] {
  return (h.task.waiting || []).map((entry) => ({ ...personOf(store, entry, h.list.path), entry }));
}

/**
 * The open top-level tasks that can block every one of the tasks `hits`: none of them, not the parent of one, and not
 * blocked by one of them, directly or through other tasks. The tasks of their own lists come first
 */
// @tg: implements:: [[openspec:task-detail#Tags, goals, blockers and people of several tasks]]
export function sharedBlockerCandidates(store: TaskStore, hits: readonly TaskHit[]): TaskHit[] {
  const tasks = new Set(hits.map((h) => h.task));
  const parents = new Set(hits.map((h) => store.parentOf(h.task.id)));
  const own = new Set(hits.map((h) => h.list));
  const out: TaskHit[] = [];
  for (const list of [...own, ...store.lists.filter((l) => !own.has(l))]) {
    for (const task of list.tasks) {
      if (!isOpenStatus(task.status) || tasks.has(task) || parents.has(task)) continue;
      if ([...tasks].some((t) => store.deps.dependsOn(task, t))) continue;
      out.push({ list, task });
    }
  }
  return out;
}

/** `entries` without the removed ones, with the replaced ones as they are now, and with the added ones it doesn't have yet */
function editSet(entries: readonly string[], keyOf: (entry: string) => string, edit: SetEdit, write: (added: string) => string): string[] {
  const replace = new Map(edit.replace);
  const left = entries.filter((e) => !edit.remove.includes(keyOf(e)));
  const have = new Set(left.map(keyOf).filter((k) => !replace.has(k)));
  const kept: string[] = [];
  for (const e of left) {
    const to = replace.get(keyOf(e));
    const entry = to === undefined ? e : write(to);
    // One that becomes an entry the task has already just goes
    if (to !== undefined && have.has(keyOf(entry))) continue;
    have.add(keyOf(entry));
    kept.push(entry);
  }
  for (const a of edit.add) {
    const entry = write(a);
    if (have.has(keyOf(entry))) continue;
    have.add(keyOf(entry));
    kept.push(entry);
  }
  return kept;
}

/** `tags` (without `#`) after the edit; tags are compared without case */
// @tg: implements:: [[openspec:task-detail#Editing a tag in its chip]]
export function editTags(tags: readonly string[], { add = [], remove = [], replace = [] }: Partial<SetEdit>): string[] {
  return editSet(tags, tagKey, { add, remove: remove.map(tagKey), replace: replace.map(([from, to]) => [tagKey(from), to]) }, (x) => x);
}

/**
 * The task `h` with the fields of `edit` changed as the task details change them for one task, as a copy; `target` is
 * the list the task is in afterwards (links are written for it). The list itself and blockers are left to the store
 */
// @tg: implements:: [[openspec:task-operations#Editing several tasks at once]]
export function editedCopy(store: TaskStore, h: TaskHit, edit: BatchEdit, target: ListInfo): TaskNode {
  const t: TaskNode = { ...h.task };
  const patch: Partial<TaskNode> = {};
  /** As in the details, a field that has the value already is not edited; removing a value removes a template placeholder too */
  const set = <K extends keyof TaskNode>(key: K, value: TaskNode[K] | undefined) => {
    if (value !== undefined && ((t[key] || null) !== (value || null) || (!value && key in (t.placeholders ?? {})))) patch[key] = value;
  };
  set("startDate", edit.startDate);
  // A start date alone also gives a task without a date its date
  if (patch.startDate && !t.due && edit.due === undefined) patch.due = patch.startDate;
  if (edit.due && edit.quickDate && isOpenStatus(t.status)) rescheduleTask(t, edit.due);
  else set("due", edit.due);
  set("deadline", edit.deadline);
  set("time", edit.time);
  set("repeat", edit.repeat);
  set("estimate", edit.estimate);
  set("spent", edit.spent);
  if (edit.priority) Object.assign(patch, edit.priority);
  if (edit.tags) patch.tags = editTags(t.tags || [], edit.tags);
  if (edit.goals) {
    const names = new Map(store.goalLinks(t, h.list).map((g) => [g.link, goalKey(g)]));
    patch.goals = editSet(t.goals || [], (link) => names.get(link) ?? link, edit.goals, (path) => {
      const goal = store.goals.find((g) => g.path === path);
      const link = goal ? store.goalLinkText(goal, target.path) : path;
      names.set(link, path);
      return link;
    });
  }
  const open = isOpenStatus(t.status);
  if (edit.waiting && open) {
    const keys = new Map((t.waiting || []).map((e) => [e, personOf(store, e, h.list.path).key]));
    const people = new Map(edit.waiting.add.map((p) => [p.key, p]));
    patch.waiting = editSet(t.waiting || [], (e) => keys.get(e) ?? e, { add: [...people.keys()], remove: edit.waiting.remove }, (key) => {
      const p = people.get(key)!;
      const entry = p.path ? `[[${store.deps.linkText(p.path, target.path)}]]` : p.entry;
      keys.set(entry, key);
      return entry;
    });
    // The first person starts the wait today, without people there is none
    if (t.waiting?.length && !patch.waiting.length) patch.since = null;
    else if (!t.waiting?.length && patch.waiting.length) patch.since = today();
    // @tg: implements:: [[openspec:waiting-for#Waiting status from the waiting actions]]
    const added = patch.waiting.some((e) => !(t.waiting || []).includes(e));
    const box = added ? waitingStatusChange(t.status, true) : t.waiting?.length && !patch.waiting.length ? waitingStatusChange(t.status, false) : null;
    if (box !== null) patch.status = box;
  }
  if (edit.since !== undefined && open && (patch.waiting ?? t.waiting)?.length) patch.since = edit.since;
  applyPatch(t, patch);
  return t;
}
