// The changes to a set field of several tasks (tags, goals, blockers, people), as `BatchSet.svelte` shows them
import type { SvelteMap } from "svelte/reactivity";
import type { SetEdit } from "@quiet-tasks/task-store/batchEdit";
import type { SetChange } from "./BatchSet.svelte";

export type SetChanges = SvelteMap<string, SetChange>;
type Counted = readonly { key: string; count: number }[];

/** Whether all `total` tasks have the entry once the changes are made: it is not suggested again */
export function covered(entries: Counted, changes: SetChanges, key: string, total: number): boolean {
  const op = changes.get(key)?.op;
  return op ? op === "add" : entries.some((e) => e.key === key && e.count === total);
}

/** Add an entry to every task; one that all of them have is just kept */
export function addEntry(entries: Counted, changes: SetChanges, key: string, label: string, total: number) {
  if (entries.some((e) => e.key === key && e.count === total)) changes.delete(key);
  else changes.set(key, { label, op: "add" });
}

export const keysOf = (changes: SetChanges, op: SetChange["op"]) => [...changes].filter(([, c]) => c.op === op).map(([k]) => k);
export function setEdit(changes: SetChanges): SetEdit {
  const replace = [...changes].flatMap(([k, c]): [string, string][] => (c.op === "replace" ? [[k, c.to]] : []));
  return { add: keysOf(changes, "add"), remove: keysOf(changes, "remove"), ...(replace.length ? { replace } : {}) };
}
