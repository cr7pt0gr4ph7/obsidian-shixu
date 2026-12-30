// The task fields of the plugin API that need more than a copy: the times, and what links a task to goals, other tasks,
// people, notes and web pages. Reading them for a task object, and checking and converting them for `addTask` and `update`
import { parseDuration } from "@quiet-tasks/utilities/duration";
import { personOf, parseLink } from "@quiet-tasks/task-store/blockers/dependencies";
import { taskRef } from "#obsidian-plugin/entry";
import type { Goal } from "@quiet-tasks/task-store/goals";
import { linkFromText } from "@quiet-tasks/task-parser/text/links";
import { type TaskLink } from "@quiet-tasks/task-parser/taskLinks";
import { today } from "@quiet-tasks/utilities/dates";
import type { AddTaskDefaults, BlockerSpec } from "@quiet-tasks/task-store/store";
import type { TaskStore } from "#obsidian-plugin/store";
import { wikilinkInner } from "@quiet-tasks/task-parser/format/options";
import type { ListInfo, TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";

/** Fields that name goals, tasks, people, notes and web pages, as a task object has them */
export interface LinkedFields {
  goals: string[];
  blockedBy: string[];
  waitingFor: string[];
  waitingSince: string | null;
  links: string[];
}

/** Names of the fields this module converts, in the order docs/plugin-api.md lists them */
export const EXTRA_FIELDS = ["estimate", "spent", "goals", "blockedBy", "waitingFor", "waitingSince", "links"] as const;

/** What the conversion needs from the API: failing with its error, and resolving a task reference (failing if it can't) */
export interface FieldContext {
  store: TaskStore;
  fail(message: string): never;
  target(ref: unknown): TaskHit;
}

/** The linked fields of a task: a blocker in the lists by its `ref`, any other as the link written in the file */
// @tg: implements:: [[openspec:plugin-api#Task objects]]
export function linkedFields(store: TaskStore, list: ListInfo, t: TaskNode): LinkedFields {
  return {
    goals: t.goals.length ? store.goalLinks(t, list).map((g) => g.name) : [],
    blockedBy: store.deps.blockers(t).map((b) => (b.target?.kind === "task" ? taskRef(b.target.list.name, b.target.task) : `[[${b.link}]]`)),
    waitingFor: [...(t.waiting || [])],
    waitingSince: t.since ?? null,
    links: t.links.map((l) => l.target),
  };
}

/** Minutes of `estimate` or `spent`: whole minutes, or a duration such as `1h30m`; 0 for `null` */
function minutes(cx: FieldContext, field: string, v: unknown): number {
  if (v === null) return 0;
  const n = typeof v === "number" ? v : typeof v === "string" ? parseDuration(v) : null;
  if (n === null || !Number.isInteger(n) || n < 0) return cx.fail(`Malformed ${field}: ${JSON.stringify(v)}`);
  return n;
}

function strings(cx: FieldContext, field: string, v: unknown): string[] {
  if (!Array.isArray(v) || !v.every((x) => typeof x === "string" && x.trim() !== "")) return cx.fail(`${field} must be an array of texts`);
  return v.map((x: string) => x.trim());
}

/** The people of `waitingFor`, each a plain name or one wikilink, the same person once */
function people(cx: FieldContext, v: unknown, list: Pick<ListInfo, "path">): string[] {
  const seen = new Set<string>();
  return strings(cx, "waitingFor", v).filter((entry) => {
    if (wikilinkInner(entry) === null && /[[\],\n\r]/.test(entry)) return cx.fail(`Not a person: ${JSON.stringify(entry)}`);
    const { key } = personOf(cx.store, entry, list.path);
    return !seen.has(key) && !!seen.add(key);
  });
}

function links(cx: FieldContext, v: unknown): string[] {
  return [...new Set(strings(cx, "links", v).map((x) => linkFromText(x) ?? cx.fail(`Not a link: ${JSON.stringify(x)}`)))];
}

/** The blockers of `blockedBy`: task references, or links with a block id to tasks in notes outside the lists */
function blockers(cx: FieldContext, v: unknown, task: TaskNode | null): BlockerSpec[] {
  if (!Array.isArray(v)) return cx.fail("blockedBy must be an array of task references");
  return v.map((ref): BlockerSpec => {
    const link = typeof ref === "string" ? wikilinkInner(ref) : null;
    if (link !== null) {
      // An unknown blocker the task has already may stay
      return parseLink(link).block || task?.blockedBy.includes(link) ? { link } : cx.fail(`Not a link to a task: ${JSON.stringify(ref)}`);
    }
    const blocker = cx.target(ref).task;
    const known = !!task && cx.store.deps.blockers(task).some((b) => b.target?.kind === "task" && b.target.task === blocker);
    // As in the view: not the task itself, its parent, or a task that waits for it in turn
    if (task && !known && (blocker === task || blocker === cx.store.parentOf(task.id) || cx.store.deps.dependsOn(blocker, task)))
      return cx.fail(`The task cannot be blocked by ${JSON.stringify(blocker.title)}`);
    return { id: blocker.id };
  });
}

const goalNamed = (cx: FieldContext, name: string): Goal => cx.store.goalByName(name) ?? cx.fail(`No goal named ${JSON.stringify(name)}`);

/** The extra fields of `addTask` as the store's defaults of a new task in `list` */
// @tg: implements:: [[openspec:plugin-api#Deadline, times and links from a script]]
export function extraDefaults(cx: FieldContext, f: Record<string, unknown>, list: Pick<ListInfo, "path">): AddTaskDefaults {
  const d: AddTaskDefaults = {};
  const extra: NonNullable<AddTaskDefaults["extra"]> = {};
  if (f.estimate !== undefined) extra.estimate = minutes(cx, "estimate", f.estimate);
  if (f.spent !== undefined) extra.spent = minutes(cx, "spent", f.spent);
  if (f.waitingFor !== undefined) extra.waiting = people(cx, f.waitingFor, list);
  if (f.waitingSince && !extra.waiting?.length) return cx.fail("waitingSince needs somebody in waitingFor");
  if (extra.waiting?.length) extra.since = f.waitingSince === undefined ? today() : (f.waitingSince as string | null);
  if (f.goals !== undefined) d.goals = [...new Set(strings(cx, "goals", f.goals).map((name) => goalNamed(cx, name)))];
  if (f.blockedBy !== undefined) d.blockers = blockers(cx, f.blockedBy, null);
  if (f.links !== undefined) d.links = links(cx, f.links).map((target) => ({ type: "link", target }));
  if (Object.keys(extra).length) d.extra = extra;
  return d;
}

/** The extra fields of `update` as a patch of the task, which will be in `list`, and its new blockers */
// @tg: implements:: [[openspec:plugin-api#Deadline, times and links from a script]]
export function extraPatch(cx: FieldContext, f: Record<string, unknown>, hit: TaskHit, list: ListInfo): { patch: Partial<TaskNode>; blockers?: BlockerSpec[] } {
  const t = hit.task;
  const patch: Partial<TaskNode> = {};
  if (f.estimate !== undefined) patch.estimate = minutes(cx, "estimate", f.estimate);
  if (f.spent !== undefined) patch.spent = minutes(cx, "spent", f.spent);
  if (f.waitingFor !== undefined || f.waitingSince !== undefined) {
    const waiting = f.waitingFor !== undefined ? people(cx, f.waitingFor, hit.list) : t.waiting;
    if (f.waitingSince && !waiting.length) return cx.fail("waitingSince needs somebody in waitingFor");
    patch.waiting = waiting;
    // As in the view: the first person sets the day to today, and it goes with the last one
    if (!waiting.length) patch.since = null;
    else if (f.waitingSince !== undefined) patch.since = f.waitingSince as string | null;
    else patch.since = t.waiting.length ? t.since : today();
  }
  if (f.goals !== undefined) {
    const own = cx.store.goalLinks(t, hit.list);
    // A goal the task names already keeps its link as written, also when its note is missing
    const linkOf = (name: string) =>
      own.find((g) => g.name.toLowerCase() === name.toLowerCase())?.link ?? cx.store.goalLinkText(goalNamed(cx, name), list.path);
    patch.goals = [...new Set(strings(cx, "goals", f.goals).map(linkOf))];
  }
  if (f.links !== undefined) {
    // A link the task has already keeps its type and its place among the subtasks
    patch.links = links(cx, f.links).map((target): TaskLink => t.links.find((l) => l.target === target) ?? { type: "link", target, after: [...t.children] });
  }
  return { patch, blockers: f.blockedBy !== undefined ? blockers(cx, f.blockedBy, t) : undefined };
}
