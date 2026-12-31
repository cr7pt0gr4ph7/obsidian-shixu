// The API for other plugins and scripts: `app.plugins.plugins["quiet-tasks"].api`. A facade over the task store that holds
// no state of its own: it returns plain copies of tasks with public field names and calls the store's operations,
// so that changes made here behave like the same changes made in the view. What docs/plugin-api.md documents is promised.
import { EXTRA_FIELDS, extraDefaults, extraPatch, linkedFields, type FieldContext } from "./fields";
import { hasTag, isValidTag, mergeTags } from "@quiet-tasks/task-parser/text/tags";
import { addDays, fmtDate, parseDate, today } from "@quiet-tasks/utilities/dates";
import { ensureIncomingList, rememberOutsideList, resolveTaskRef, taskRef } from "#obsidian-plugin/entry";
import type { AddTaskDefaults } from "@quiet-tasks/task-store/store";
import type { TaskStore } from "#obsidian-plugin/store";
import { isUnscheduled, planDate } from "@quiet-tasks/task-parser/taskDates";
import type { ListInfo, TaskNode, TaskStatus, TaskHit } from "@quiet-tasks/task-parser/model";
import { walkTasks } from "@quiet-tasks/task-parser/tree";
import { SECTION_NAMES, type Section, type SectionName } from "#obsidian-plugin/view/sections";
import { completedBox, isCompletedStatus, isOpenStatus, openBox, statusById, statusIdOfBox, statusTypeOf } from "#obsidian-plugin/statuses";

/** The types of the API: `QuietTasks.Api` is the API itself, the others are what its functions take and return */
export namespace QuietTasks {
  /** The status of a task as the API names it: the ID of its status (see the "Task statuses" settings), or `"unknown"` */
  export type TaskStatus = "open" | "in-progress" | "waiting" | "scheduled" | "unclear" | "completed" | "failed" | "unknown" | (string & {});

  /** What a task's status means: the type of the status */
  export type TaskStatusType = "open" | "in-progress" | "waiting" | "completed" | "failed" | "other" | "unknown";

  /** A task as the API returns it: a plain copy that does not follow later changes */
  export interface Task {
    /** Identifies the task until the next change event */
    id: string;
    /** Identifies the task across reloads: `<list>#^<block id>` or `<list>#<title>` */
    ref: string;
    list: string;
    path: string;
    title: string;
    status: TaskStatus;
    statusType: TaskStatusType;
    date: string | null;
    startDate: string | null;
    deadline: string | null;
    completedAt: string | null;
    createdAt: string | null;
    time: string | null;
    repeat: string | null;
    important: boolean;
    urgent: boolean;
    shelved: boolean;
    postponed: number;
    /** Planned length of the task itself in minutes; 0 for none */
    estimate: number;
    /** Time spent on the task itself in minutes; 0 for none */
    spent: number;
    tags: string[];
    note: string;
    /** Names of the goals the task names itself */
    goals: string[];
    /** The tasks it is blocked by: the `ref` of a task in the lists, otherwise the link as written (`[[Note#^block]]`) */
    blockedBy: string[];
    /** The people it waits for, as written: a name or a link (`[[Alice]]`) */
    waitingFor: string[];
    waitingSince: string | null;
    /** Links to notes and web pages, as written */
    links: string[];
    blockId: string | null;
    parent: string | null;
    subtasks: Task[];
  }

  /** What can refer to a task: its `id`, its `ref`, `{ list, title }` or a task object */
  export type TaskRef = string | { list: string; title: string } | Task;

  /** Fields that `addTask` and `update` take alike; a list of values replaces the old one */
  export interface PlanFields {
    /** The day the task must be done by */
    deadline?: string | null;
    /** Whole minutes, or a duration such as `"1h30m"` */
    estimate?: number | string | null;
    spent?: number | string | null;
    /** Names of goals */
    goals?: string[];
    /** The tasks it is blocked by; a link (`"[[Note#^block]]"`) for a task in a note outside the lists */
    blockedBy?: TaskRef[];
    /** People: names, or links to their notes (`"[[Alice]]"`) */
    waitingFor?: string[];
    /** The day since when it waits; today if not given */
    waitingSince?: string | null;
    /** Links to notes (`"[[Note]]"`) and web pages (an address or `"[Title](https://…)"`) */
    links?: string[];
  }

  /** The fields of `addTask(fields)` */
  export interface NewTask extends PlanFields {
    title: string;
    list?: string;
    parent?: TaskRef;
    date?: string | null;
    startDate?: string | null;
    time?: string | null;
    repeat?: string | null;
    important?: boolean;
    urgent?: boolean;
    tags?: string[];
    note?: string;
    subtasks?: string[];
  }

  /** The options of `addTask(text, options)` */
  export interface AddOptions {
    list?: string;
    parent?: TaskRef;
    /** Used where the text gives none; values parsed from the text win, tags are combined */
    defaults?: Omit<NewTask, "title" | "list" | "parent" | "subtasks">;
  }

  /** The fields `update` may change; `null` removes a date, deadline, time, repeat rule, estimate or time spent */
  export interface TaskChanges extends PlanFields {
    title?: string;
    list?: string;
    date?: string | null;
    startDate?: string | null;
    time?: string | null;
    repeat?: string | null;
    important?: boolean;
    urgent?: boolean;
    shelved?: boolean;
    tags?: string[];
    note?: string;
  }

  /** Filters of `tasks(query)`, combined with "and" */
  export interface TaskQuery {
    list?: string;
    tag?: string;
    /** A status ID, or `"any"` for every status; without `status` and `statusType`, the tasks that count as open */
    status?: TaskStatus | "any";
    statusType?: TaskStatusType;
    date?: "today" | "tomorrow" | string | { from: string; to: string };
    unscheduled?: boolean;
    important?: boolean;
    urgent?: boolean;
    shelved?: boolean;
    text?: string;
    /** Also match subtasks, returned as results of their own */
    subtasks?: boolean;
  }

  /** What `open` shows; no argument only opens the view */
  export type OpenTarget = { section: string } | { list: string } | { task: TaskRef };

  export type ErrorCode = "not-found" | "ambiguous" | "unknown-list" | "invalid";

  /** The error every failing API call rejects with; `code` is promised, the message is not */
  // @tg: implements:: [[openspec:plugin-api#Errors]]
  export class ApiError extends Error {
    constructor(
      readonly code: ErrorCode,
      message: string
    ) {
      super(message);
      this.name = "QuietTasks.ApiError";
    }
  }

  export interface Api {
    /** 2 since `status` holds status IDs (`"completed"` instead of version 1's `"done"`) */
    // @tg: implements:: [[openspec:plugin-api#Version 2]]
    readonly version: 2;
    ready(): Promise<void>;
    lists(): Promise<string[]>;
    addTask(text: string, options?: AddOptions): Promise<Task>;
    addTask(fields: NewTask): Promise<Task>;
    tasks(query?: TaskQuery): Promise<Task[]>;
    get(ref: TaskRef): Promise<Task | null>;
    complete(ref: TaskRef, done?: boolean): Promise<Task>;
    setStatus(ref: TaskRef, status: TaskStatus): Promise<Task>;
    update(ref: TaskRef, changes: TaskChanges): Promise<Task>;
    remove(ref: TaskRef): Promise<void>;
    pin(ref: TaskRef): Promise<Task>;
    open(target?: OpenTarget): Promise<void>;
    on(event: "change", callback: () => void): () => void;
  }
}

/** What the API needs from the plugin */
export interface ApiHost {
  readonly store: TaskStore;
  ensureTasksLoaded(): Promise<void>;
  showInView(target: { section?: Section; list?: string; taskId?: string }): Promise<void>;
}

/** The API's handle for the plugin: the API object and `dispose`, which removes the change callbacks */
export interface ApiHandle {
  api: QuietTasks.Api;
  dispose(): void;
}

const STATUS_TYPE_NAMES: readonly QuietTasks.TaskStatusType[] = ["open", "in-progress", "waiting", "completed", "failed", "other", "unknown"];

const fail = (code: QuietTasks.ErrorCode, message: string): never => {
  throw new QuietTasks.ApiError(code, message);
};

/** A plain copy of a task with the API's field names */
// @tg: implements:: [[openspec:plugin-api#Task objects]]
export function toApiTask(store: TaskStore, list: ListInfo, t: TaskNode, parent: string | null = null): QuietTasks.Task {
  return {
    id: t.id,
    ref: taskRef(list.name, t),
    list: list.name,
    path: list.path,
    title: t.title,
    status: statusIdOfBox(t.status),
    statusType: statusTypeOf(t.status) as QuietTasks.TaskStatusType,
    date: t.due,
    startDate: t.startDate,
    deadline: t.deadline,
    completedAt: t.completedAt,
    createdAt: t.createdAt,
    time: t.time,
    repeat: t.repeat,
    important: t.important,
    urgent: t.urgent,
    shelved: t.shelved,
    postponed: t.postponed || 0,
    estimate: t.estimate || 0,
    spent: t.spent || 0,
    tags: [...(t.tags || [])],
    note: t.note.join("\n"),
    ...linkedFields(store, list, t),
    blockId: t.blockId ?? null,
    parent,
    subtasks: t.children.map((c) => toApiTask(store, list, c, t.id)),
  };
}

// ---------- Validation ----------

const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && parseDate(v) !== null;
const isTime = (v: unknown): v is string => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const isRepeat = (v: unknown): v is string => typeof v === "string" && v.trim() !== "" && !/[\n\r]/.test(v);

function checkNullable(field: string, v: unknown, ok: (v: unknown) => boolean) {
  if (v !== null && v !== undefined && !ok(v)) fail("invalid", `Malformed ${field}: ${JSON.stringify(v)}`);
}
function checkBool(field: string, v: unknown) {
  if (v !== undefined && typeof v !== "boolean") fail("invalid", `${field} must be true or false`);
}
function checkTags(v: unknown) {
  if (v === undefined) return;
  if (!Array.isArray(v) || !v.every((t) => typeof t === "string" && isValidTag(t.replace(/^#/, "")))) fail("invalid", `Malformed tags: ${JSON.stringify(v)}`);
}
const cleanTags = (tags: string[]) => mergeTags([], tags.map((t) => t.replace(/^#/, "")));
function checkNote(v: unknown) {
  if (v !== undefined && typeof v !== "string") fail("invalid", "note must be a string");
}
const noteLines = (note: string) => (note === "" ? [] : note.split(/\r?\n/));

/** Check fields shared by `addTask`'s fields, its defaults and `update`'s changes */
function checkFields(f: Record<string, unknown>) {
  checkNullable("date", f.date, isDate);
  checkNullable("startDate", f.startDate, isDate);
  checkNullable("deadline", f.deadline, isDate);
  checkNullable("waitingSince", f.waitingSince, isDate);
  checkNullable("time", f.time, isTime);
  checkNullable("repeat", f.repeat, isRepeat);
  checkBool("important", f.important);
  checkBool("urgent", f.urgent);
  checkBool("shelved", f.shelved);
  checkTags(f.tags);
  checkNote(f.note);
}

function checkKeys(obj: Record<string, unknown>, allowed: readonly string[], what: string) {
  const unknown = Object.keys(obj).filter((k) => !allowed.includes(k));
  if (unknown.length) fail("invalid", `Unknown ${what}: ${unknown.join(", ")}`);
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

const NEW_TASK_FIELDS = ["title", "list", "parent", "date", "startDate", "deadline", "time", "repeat", "important", "urgent", "tags", "note", ...EXTRA_FIELDS, "subtasks"] as const;
const DEFAULT_FIELDS = ["date", "startDate", "deadline", "time", "repeat", "important", "urgent", "tags", "note", ...EXTRA_FIELDS] as const;
const CHANGE_FIELDS = ["title", "list", "date", "startDate", "deadline", "time", "repeat", "important", "urgent", "shelved", "tags", "note", ...EXTRA_FIELDS] as const;
const QUERY_FIELDS = ["list", "tag", "status", "statusType", "date", "unscheduled", "important", "urgent", "shelved", "text", "subtasks"] as const;

/** Whether the task's own title, note, `#tags` or its list's name contain `q` (lowercase), not its subtasks' */
function containsText(t: TaskNode, q: string, listName: string): boolean {
  return (
    listName.toLowerCase().includes(q) ||
    t.title.toLowerCase().includes(q) ||
    (t.tags || []).some((tag) => `#${tag}`.toLowerCase().includes(q)) ||
    t.note.some((n) => n.toLowerCase().includes(q))
  );
}

/** A day range [from, to] for the query's `date` */
function dateRange(v: unknown): [string, string] {
  if (v === "today") return [today(), today()];
  if (v === "tomorrow") {
    const d = fmtDate(addDays(parseDate(today())!, 1));
    return [d, d];
  }
  if (isDate(v)) return [v, v];
  if (isObject(v) && isDate(v.from) && isDate(v.to) && v.from <= v.to) return [v.from, v.to];
  return fail("invalid", `Malformed date filter: ${JSON.stringify(v)}`);
}

/** Whether a task's date (a deadline-only task's deadline, else a completed task's completion date), or its range from start date to date, covers a day of [from, to] */
// @tg: implements:: [[openspec:task-operations#Deadline-only tasks]]
function coversRange(t: TaskNode, [from, to]: [string, string]): boolean {
  let start = t.startDate ?? planDate(t);
  let end = planDate(t) ?? t.startDate;
  if (!start || !end) return false;
  if (start > end) start = end = t.due!;
  return start <= to && end >= from;
}

/**
 * Create the API object for the plugin. Every function except `on` returns a promise and reads the lists first if they
 * were not read yet.
 */
// @tg: implements:: [[openspec:plugin-api#API object]]
// @tg: implements:: [[openspec:plugin-api#Stability]]
export function createApi(host: ApiHost): ApiHandle {
  const store = () => host.store;
  const callbacks = new Set<() => void>();
  let delivered = host.store.revision;
  let scheduled = false;
  let disposed = false;

  /** Run `fn` once the lists are loaded; an error that is not the API's own is passed on as is */
  const run = async <T>(fn: () => T | Promise<T>): Promise<T> => {
    await host.ensureTasksLoaded();
    return fn();
  };

  /**
   * Resolve a reference, failing with `invalid` for something that is no reference. A reference that matches no task
   * fails with `not-found`, or gives null with `orNull` (`get`). An ambiguous reference fails with `ambiguous` unless
   * `firstOfSeveral` is set (`get` and `open`), which takes the first match in the file
   */
  const lookup = (ref: unknown, { orNull = false, firstOfSeveral = false } = {}): TaskHit | null => {
    const r = resolveTaskRef(store(), ref);
    if (!r) return fail("invalid", `Not a task reference: ${JSON.stringify(ref)}`);
    if (!r.hit) return orNull ? null : fail("not-found", `No task matches ${JSON.stringify(ref)}`);
    if (r.ambiguous && !firstOfSeveral) return fail("ambiguous", `Several tasks match ${JSON.stringify(ref)}`);
    return r.hit;
  };
  /** The task a function that changes it is meant for: unknown and ambiguous references fail */
  const target = (ref: unknown): TaskHit => lookup(ref)!;

  /** For the fields of `fields.ts` */
  const fields: FieldContext = {
    get store() {
      return store();
    },
    fail: (message) => fail("invalid", message),
    target,
  };

  /** The task with this id as an API object, with its parent's id */
  const snapshot = (id: string): QuietTasks.Task => {
    const hit = store().find(id);
    if (!hit) return fail("not-found", `The task ${id} is gone`);
    return toApiTask(store(), hit.list, hit.task, store().parentOf(id)?.id ?? null);
  };

  const listOrFail = (name: unknown): ListInfo => {
    if (typeof name !== "string") return fail("invalid", "list must be a list name");
    return store().list(name) ?? fail("unknown-list", `No list named ${JSON.stringify(name)}`);
  };

  // @tg: implements:: [[openspec:plugin-api#Adding tasks]]
  const addTask = (arg: unknown, options?: unknown) =>
    run(async () => {
      const literal = isObject(arg);
      let title: string;
      let listName: unknown;
      let parentRef: unknown;
      let given: Record<string, unknown> = {};
      let defaults: AddTaskDefaults = {};
      if (literal) {
        checkKeys(arg, NEW_TASK_FIELDS, "field");
        if (typeof arg.title !== "string") return fail("invalid", "title must be a string");
        checkFields(arg);
        if (arg.subtasks !== undefined && (!Array.isArray(arg.subtasks) || !arg.subtasks.every((s) => typeof s === "string")))
          return fail("invalid", "subtasks must be an array of titles");
        title = arg.title;
        listName = arg.list;
        parentRef = arg.parent;
        given = arg;
        defaults = toDefaults(arg);
        defaults.subtasks = ((arg.subtasks as string[] | undefined) ?? []).map((s) => ({ title: s }));
      } else {
        if (typeof arg !== "string") return fail("invalid", "addTask takes a text or an object of fields");
        if (options !== undefined && !isObject(options)) return fail("invalid", "options must be an object");
        const o = (options ?? {}) as Record<string, unknown>;
        checkKeys(o, ["list", "parent", "defaults"], "option");
        if (o.defaults !== undefined) {
          if (!isObject(o.defaults)) return fail("invalid", "defaults must be an object");
          checkKeys(o.defaults, DEFAULT_FIELDS, "default");
          checkFields(o.defaults);
          given = o.defaults;
          defaults = toDefaults(o.defaults);
        }
        title = arg;
        listName = o.list;
        parentRef = o.parent;
      }
      if (!title.trim()) return fail("invalid", "The title is empty");
      let list: Pick<ListInfo, "name" | "path">;
      let incoming = false;
      let parentId: string | undefined;
      if (parentRef !== undefined) {
        const parent = target(parentRef);
        if (listName !== undefined && listName !== parent.list.name) return fail("invalid", "parent is in another list than list");
        list = parent.list;
        parentId = parent.task.id;
      } else if (listName !== undefined) {
        list = listOrFail(listName);
      } else {
        const name = store().incomingList;
        list = store().list(name) ?? { name, path: `${store().folder}/${name}.md` };
        incoming = true;
      }
      Object.assign(defaults, extraDefaults(fields, given, list));
      // Only now that all fields are valid: a refused task creates no list
      const into = incoming ? await ensureIncomingList(store()) : list.name;
      if (!into) return fail("unknown-list", "There is no list");
      const id = await store().addTask(into, title, parentId, defaults, literal);
      if (!id) return fail("invalid", "The task could not be added");
      rememberOutsideList(store(), into);
      return snapshot(id);
    });

  // @tg: implements:: [[openspec:plugin-api#Querying tasks]]
  const tasks = (query?: unknown) =>
    run(() => {
      if (query !== undefined && !isObject(query)) return fail("invalid", "query must be an object");
      const q = (query ?? {}) as QuietTasks.TaskQuery & Record<string, unknown>;
      checkKeys(q, QUERY_FIELDS, "filter");
      const lists = q.list !== undefined ? [listOrFail(q.list)] : store().lists;
      const status = q.status;
      if (status !== undefined && status !== "any" && status !== "unknown" && (typeof status !== "string" || !statusById(status)))
        return fail("invalid", `Unknown status: ${JSON.stringify(status)}`);
      const statusType = q.statusType;
      if (statusType !== undefined && !STATUS_TYPE_NAMES.includes(statusType)) return fail("invalid", `Unknown status type: ${JSON.stringify(statusType)}`);
      // @tg: implements:: [[openspec:plugin-api#Querying tasks]]
      const statusMatches = (t: TaskNode) =>
        (status === undefined ? statusType !== undefined || isOpenStatus(t.status) : status === "any" || statusIdOfBox(t.status) === status) &&
        (statusType === undefined || statusTypeOf(t.status) === statusType);
      const range = q.date !== undefined ? dateRange(q.date) : null;
      for (const k of ["unscheduled", "important", "urgent", "shelved", "subtasks"] as const) checkBool(k, q[k]);
      if (q.tag !== undefined && typeof q.tag !== "string") return fail("invalid", "tag must be a string");
      if (q.text !== undefined && typeof q.text !== "string") return fail("invalid", "text must be a string");
      const tag = q.tag?.replace(/^#/, "");
      const text = q.text?.toLowerCase();
      const matches = (list: ListInfo, t: TaskNode) =>
        statusMatches(t) &&
        (!range || coversRange(t, range)) &&
        (q.unscheduled === undefined || isUnscheduled(t) === q.unscheduled) &&
        (q.important === undefined || t.important === q.important) &&
        (q.urgent === undefined || t.urgent === q.urgent) &&
        (q.shelved === undefined || t.shelved === q.shelved) &&
        (tag === undefined || hasTag(t.tags, tag)) &&
        (text === undefined || containsText(t, text, list.name));
      const out: QuietTasks.Task[] = [];
      for (const list of lists) {
        if (q.subtasks) {
          walkTasks(list.tasks, (t, parent) => {
            if (matches(list, t)) out.push(toApiTask(store(), list, t, parent?.id ?? null));
          });
        } else {
          for (const t of list.tasks) if (matches(list, t)) out.push(toApiTask(store(), list, t));
        }
      }
      return out;
    });

  const get = (ref: unknown) =>
    run(() => {
      const hit = lookup(ref, { orNull: true, firstOfSeveral: true });
      return hit ? snapshot(hit.task.id) : null;
    });

  // @tg: implements:: [[openspec:plugin-api#Changing tasks]]
  const setStatus = (ref: unknown, status: unknown) =>
    run(async () => {
      const def = typeof status === "string" ? statusById(status) : undefined;
      if (!def) return fail("invalid", `Unknown status: ${JSON.stringify(status)}`);
      const hit = target(ref);
      await store().setStatus(hit.task.id, def.boxes[0]);
      return snapshot(hit.task.id);
    });

  /** `complete`: complete a task that is not completed, or reopen (`done` false) one that is completed or failed */
  // @tg: implements:: [[openspec:plugin-api#Changing tasks]]
  const complete = (ref: unknown, done: boolean) =>
    run(async () => {
      const hit = target(ref);
      const already = done ? isCompletedStatus(hit.task.status) : isOpenStatus(hit.task.status);
      if (!already) await store().setStatus(hit.task.id, done ? completedBox() : openBox());
      return snapshot(hit.task.id);
    });

  // @tg: implements:: [[openspec:plugin-api#Changing tasks]]
  const update = (ref: unknown, changes: unknown) =>
    run(async () => {
      if (!isObject(changes)) return fail("invalid", "changes must be an object");
      checkKeys(changes, CHANGE_FIELDS, "field");
      checkFields(changes);
      if (changes.title !== undefined && (typeof changes.title !== "string" || !changes.title.trim())) return fail("invalid", "The title is empty");
      const hit = target(ref);
      const to = changes.list !== undefined ? listOrFail(changes.list) : hit.list;
      const { patch, blockers } = extraPatch(fields, changes, hit, to);
      if (changes.title !== undefined) patch.title = (changes.title as string).trim();
      if (changes.date !== undefined) patch.due = changes.date as string | null;
      if (changes.startDate !== undefined) patch.startDate = changes.startDate as string | null;
      if (changes.deadline !== undefined) patch.deadline = changes.deadline as string | null;
      if (changes.time !== undefined) patch.time = changes.time as string | null;
      if (changes.repeat !== undefined) patch.repeat = changes.repeat === null ? null : (changes.repeat as string).trim();
      for (const k of ["important", "urgent", "shelved"] as const) if (changes[k] !== undefined) patch[k] = changes[k] as boolean;
      if (changes.tags !== undefined) patch.tags = cleanTags(changes.tags as string[]);
      if (changes.note !== undefined) patch.note = noteLines(changes.note as string);
      await store().edit(hit.task.id, patch, to === hit.list ? undefined : to.name, blockers);
      return snapshot(hit.task.id);
    });

  // @tg: implements:: [[openspec:plugin-api#Changing tasks]]
  const remove = (ref: unknown) =>
    run(async () => {
      const hit = target(ref);
      await store().remove(hit.task.id);
    });

  // @tg: implements:: [[openspec:plugin-api#Pinning a task]]
  const pin = (ref: unknown) =>
    run(async () => {
      const hit = target(ref);
      await store().pin(hit.task.id);
      return snapshot(hit.task.id);
    });

  // @tg: implements:: [[openspec:plugin-api#Opening the view from a script]]
  const open = (where?: unknown) =>
    run(async () => {
      if (where === undefined) return host.showInView({});
      if (!isObject(where)) return fail("invalid", "open takes { section }, { list } or { task }");
      const keys = Object.keys(where);
      if (keys.length !== 1) return fail("invalid", "open takes exactly one of section, list and task");
      if ("section" in where) {
        const section = (SECTION_NAMES as readonly unknown[]).includes(where.section) ? (where.section as SectionName) : null;
        if (!section) return fail("invalid", `Unknown section: ${JSON.stringify(where.section)}`);
        return host.showInView({ section });
      }
      if ("list" in where) return host.showInView({ list: listOrFail(where.list).name });
      if ("task" in where) {
        const hit = lookup(where.task, { firstOfSeveral: true })!;
        return host.showInView({ list: hit.list.name, taskId: hit.task.id });
      }
      return fail("invalid", `Unknown target: ${keys[0]}`);
    });

  // @tg: implements:: [[openspec:plugin-api#Change event]]
  const deliver = async () => {
    // After the files are written; changes made meanwhile are delivered with this call
    await host.store.whenSaved();
    scheduled = false;
    if (disposed || host.store.revision === delivered) return;
    delivered = host.store.revision;
    for (const cb of [...callbacks]) {
      try {
        cb();
      } catch (e) {
        console.error("[Quiet Tasks] A change callback of the API failed:", e);
      }
    }
  };
  const onUpdate = () => {
    if (scheduled || disposed || host.store.revision === delivered) return;
    scheduled = true;
    setTimeout(() => void deliver(), 0);
  };
  const ref = host.store.on("update", onUpdate);

  const api = {
    version: 2 as const,
    ready: () => run(() => undefined),
    lists: () => run(() => store().lists.map((l) => l.name)),
    addTask: addTask as QuietTasks.Api["addTask"],
    tasks: tasks as QuietTasks.Api["tasks"],
    get: get as QuietTasks.Api["get"],
    complete: ((ref: unknown, done: unknown = true) => {
      if (typeof done !== "boolean") return Promise.reject(new QuietTasks.ApiError("invalid", "done must be true or false"));
      return complete(ref, done);
    }) as QuietTasks.Api["complete"],
    setStatus: setStatus as QuietTasks.Api["setStatus"],
    update: update as QuietTasks.Api["update"],
    remove: remove as QuietTasks.Api["remove"],
    pin: pin as QuietTasks.Api["pin"],
    open: open as QuietTasks.Api["open"],
    // @tg: implements:: [[openspec:plugin-api#Change event]]
    on: (event: "change", callback: () => void) => {
      if (event !== "change") throw new QuietTasks.ApiError("invalid", `Unknown event: ${JSON.stringify(event)}`);
      if (typeof callback !== "function") throw new QuietTasks.ApiError("invalid", "callback must be a function");
      callbacks.add(callback);
      return () => void callbacks.delete(callback);
    },
  } satisfies QuietTasks.Api;

  return {
    api,
    dispose() {
      disposed = true;
      callbacks.clear();
      host.store.offref(ref);
    },
  };
}

/** `addTask`'s fields or defaults as the store's defaults of a new task */
function toDefaults(f: Record<string, unknown>): AddTaskDefaults {
  const d: AddTaskDefaults = {};
  if (f.date !== undefined) d.due = f.date as string | null;
  if (f.startDate !== undefined) d.startDate = f.startDate as string | null;
  if (f.deadline !== undefined) d.deadline = f.deadline as string | null;
  if (f.time !== undefined) d.time = f.time as string | null;
  if (f.repeat !== undefined) d.repeat = f.repeat as string | null;
  if (f.important !== undefined) d.important = f.important as boolean;
  if (f.urgent !== undefined) d.urgent = f.urgent as boolean;
  if (f.tags !== undefined) d.tags = cleanTags(f.tags as string[]);
  if (f.note !== undefined) d.note = noteLines(f.note as string);
  return d;
}
