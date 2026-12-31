// Runs file change fixtures (test/file-changes/fixtures/*.yaml): seeds the list files of a fixture into a fake
// vault, loads them into a real TaskStore, performs the fixture's changes through the store's public methods, and
// returns the files as the store wrote them. The format is described in test/file-changes/README.md.
import { parse as parseYaml } from "yaml";
import { FIELDS } from "../emojiFields";
import { type AddTaskDefaults } from "@quiet-tasks/task-store/store";
import { TaskStore } from "#obsidian-plugin/store";
import { parseClipboardTasks } from "@quiet-tasks/task-parser/format/clipboard";
import { setDayEmoji, setSubtaskIndent, setEmojiFields, setFieldNames, setInsertSpaceAfterDateEmoji } from "@quiet-tasks/task-parser/format/options";
import { parseTaskSection, splitListFile } from "@quiet-tasks/task-parser/format/listFile";
import { TaskNode } from "@quiet-tasks/task-parser/model";
import { walkTasks } from "@quiet-tasks/task-parser/tree";
import { setQuickAddLanguages } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
import { DEFAULT_SETTINGS, QxSettings } from "#obsidian-plugin/settings/index";
import { ENGLISH_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";
import { FakeApp } from "../ui/app";

// ---------- Format ----------

/** Finds one task: by text on its line (preferred) or by its line number */
export interface Locator {
  /** Text contained in the task's line, e.g. part of its title, a tag or a date; must match exactly one task line */
  text?: string;
  /** 1-based line number of the task line, in the file as it is before this change */
  line?: number;
  /** The file to look in; may be left out when the text matches in only one file, or the fixture has one file */
  file?: string;
}

/** Task fields a change may set (TaskNode without its tree and runtime id) */
export type TaskData = Partial<Omit<TaskNode, "children" | "id">>;

export type Change =
  | { type: "add"; file?: string; parent?: Locator; data: TaskData & { title: string } }
  | ({ type: "update"; data: TaskData } & Locator)
  | ({ type: "complete" | "fail" | "reopen" | "delete" } & Locator)
  | ({ type: "pin"; random?: string } & Locator)
  | ({ type: "edit"; data: TaskData; to?: { file: string } } & Locator)
  | ({ type: "move"; before?: Locator; after?: Locator; to?: { file: string } } & Locator)
  | ({ type: "reorder"; before?: Locator; after?: Locator } & Locator)
  | { type: "move-block"; tasks: Locator[]; to?: { file: string }; before?: Locator; after?: Locator; keyboard?: boolean }
  | { type: "paste"; cut?: Locator[]; lines?: string; after?: Locator; to?: { file: string }; data?: TaskData }
  | { type: "undo" };

export interface Fixture {
  /** File name, for messages */
  name: string;
  description: string;
  /** Why the fixture is expected to fail: it exposes a known bug listed in bugs-to-fix.md */
  knownFailure?: string;
  /** Local date-time of "now" (default 2026-12-05T10:00, a Saturday) */
  now: string;
  /** Settings over the English defaults; `setCreatedDate` defaults to false */
  settings: Partial<QxSettings>;
  changes: Change[];
  /** Files relative to the task folder → their text before and after the changes */
  files: Record<string, { before: string; after: string }>;
  /** The tasks the plugin recognizes in each file before and after the changes, if the fixture lists them */
  tasks?: { before: Record<string, TaskSummary[]>; after: Record<string, TaskSummary[]> };
}

/**
 * A recognized task as a fixture lists it: its title and the fields that differ from a new open task (no dates,
 * flags, tags or note), with its subtasks under `subtasks`
 */
export interface TaskSummary extends TaskData {
  title: string;
  subtasks?: TaskSummary[];
}

/** List a task tree as a fixture's `tasks:` block does */
export function summarizeTasks(tasks: TaskNode[]): TaskSummary[] {
  return tasks.map((t) => {
    const s: Record<string, unknown> = { title: t.title };
    if (t.status !== " ") s.status = t.status;
    for (const k of ["createdAt", "startDate", "due", "time", "repeat"] as const) if (t[k]) s[k] = t[k];
    if (t.important) s.important = true;
    if (t.urgent) s.urgent = true;
    if (t.completedAt) s.completedAt = t.completedAt;
    if (t.postponed) s.postponed = t.postponed;
    if (t.order !== null && t.order !== undefined) s.order = t.order;
    if (t.tags.length) s.tags = [...t.tags];
    if (t.note.length) s.note = [...t.note];
    if (t.blockId) s.blockId = t.blockId;
    if (t.goals?.length) s.goals = [...t.goals];
    if (t.children.length) s.subtasks = summarizeTasks(t.children);
    return s as unknown as TaskSummary;
  });
}

const TASK_FIELDS = ["title", "status", "createdAt", "startDate", "due", "time", "repeat", "important", "urgent", "completedAt", "postponed", "order", "tags", "note", "blockId", "goals"];
/** Fields `addTask` takes as defaults; the others are set with a following `update` */
const ADD_DEFAULTS = ["startDate", "due", "time", "repeat", "important", "urgent", "tags", "note", "status", "completedAt"];
const LOCATOR_KEYS = ["text", "line", "file"];
const CHANGE_KEYS: Record<string, string[]> = {
  add: ["type", "file", "parent", "data"],
  update: ["type", ...LOCATOR_KEYS, "data"],
  complete: ["type", ...LOCATOR_KEYS],
  fail: ["type", ...LOCATOR_KEYS],
  reopen: ["type", ...LOCATOR_KEYS],
  delete: ["type", ...LOCATOR_KEYS],
  move: ["type", ...LOCATOR_KEYS, "before", "after", "to"],
  reorder: ["type", ...LOCATOR_KEYS, "before", "after"],
  "move-block": ["type", "tasks", "to", "before", "after", "keyboard"],
  paste: ["type", "cut", "lines", "after", "to", "data"],
  pin: ["type", ...LOCATOR_KEYS, "random"],
  edit: ["type", ...LOCATOR_KEYS, "data", "to"],
  undo: ["type"],
};

class FixtureError extends Error {}

function fail(where: string, message: string): never {
  throw new FixtureError(`${where}: ${message}`);
}

function checkKeys(where: string, obj: unknown, allowed: string[]): Record<string, unknown> {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) fail(where, "expected a mapping");
  for (const k of Object.keys(obj)) if (!allowed.includes(k)) fail(where, `unknown key "${k}" (allowed: ${allowed.join(", ")})`);
  return obj as Record<string, unknown>;
}

function checkLocator(where: string, obj: unknown, extra: string[] = []) {
  const o = checkKeys(where, obj, [...LOCATOR_KEYS, ...extra]);
  if ((o.text === undefined) === (o.line === undefined)) fail(where, "give exactly one of text: or line:");
  if (o.text !== undefined && (typeof o.text !== "string" || !o.text)) fail(where, "text: must be a non-empty string");
  if (o.line !== undefined && (!Number.isInteger(o.line) || (o.line as number) < 1)) fail(where, "line: must be a line number from 1");
  if (o.file !== undefined && typeof o.file !== "string") fail(where, "file: must be a file name");
}

function checkSummaries(where: string, list: unknown) {
  (list as unknown[]).forEach((t, i) => {
    const o = checkKeys(`${where}: task ${i + 1}`, t, [...TASK_FIELDS, "subtasks"]);
    if (typeof o.title !== "string") fail(`${where}: task ${i + 1}`, "title: is required");
    if (o.subtasks !== undefined) {
      if (!Array.isArray(o.subtasks)) fail(`${where}: task ${i + 1}`, "subtasks: must be a list");
      checkSummaries(`${where}: task ${i + 1}: subtasks`, o.subtasks);
    }
  });
}

/** Parse and validate a fixture file */
export function parseFixture(name: string, source: string): Fixture {
  const raw = checkKeys(name, parseYaml(source), ["description", "known_failure", "now", "settings", "changes", "files", "tasks"]);
  const files = checkKeys(`${name}: files`, raw.files, Object.keys(raw.files ?? {}));
  if (!Object.keys(files).length) fail(name, "files: lists no file");
  const outFiles: Fixture["files"] = {};
  for (const [file, spec] of Object.entries(files)) {
    const where = `${name}: files: ${file}`;
    if (!file.endsWith(".md")) fail(where, "file names end with .md");
    const s = checkKeys(where, spec, ["before", "after"]);
    if (typeof s.before !== "string") fail(where, "before: must be a text block");
    if (s.after !== undefined && typeof s.after !== "string") fail(where, "after: must be a text block");
    outFiles[file] = { before: s.before, after: (s.after as string | undefined) ?? s.before };
  }
  if (!Array.isArray(raw.changes) || !raw.changes.length) fail(name, "changes: must list at least one change");
  const changes = raw.changes.map((c: unknown, i: number) => {
    const where = `${name}: change ${i + 1}`;
    const type = (c as { type?: string })?.type;
    if (!type || !CHANGE_KEYS[type]) fail(where, `unknown type "${type}" (one of ${Object.keys(CHANGE_KEYS).join(", ")})`);
    const o = checkKeys(`${where} (${type})`, c, CHANGE_KEYS[type]);
    if (type === "undo") {
      // nothing else to check
    } else if (type === "move-block" || type === "paste") {
      const list = type === "move-block" ? o.tasks : o.cut;
      if (type === "move-block" && (!Array.isArray(list) || !list.length)) fail(where, "tasks: must list at least one task");
      if (type === "paste" && (o.cut === undefined) === (o.lines === undefined)) fail(where, "give exactly one of cut: or lines:");
      if (list !== undefined) (list as unknown[]).forEach((t, n) => checkLocator(`${where}: ${type === "paste" ? "cut" : "tasks"}[${n}]`, t));
      if (type === "move-block" && o.before !== undefined && o.after !== undefined) fail(where, "give at most one of before: or after:");
      for (const k of ["before", "after"]) if (o[k] !== undefined) checkLocator(`${where}: ${k}`, o[k]);
      if (o.to !== undefined && typeof checkKeys(`${where}: to`, o.to, ["file"]).file !== "string") fail(`${where}: to`, "file: is required");
      if (o.data !== undefined) checkKeys(`${where}: data`, o.data, TASK_FIELDS);
    } else if (type === "add") {
      const data = checkKeys(`${where}: data`, o.data, TASK_FIELDS);
      if (typeof data.title !== "string" || !data.title.trim()) fail(`${where}: data`, "title: is required");
      if (o.parent !== undefined) checkLocator(`${where}: parent`, o.parent);
    } else {
      checkLocator(`${where} (${type})`, o, CHANGE_KEYS[type].filter((k) => !LOCATOR_KEYS.includes(k)));
      if (type === "update" || type === "edit") checkKeys(`${where}: data`, o.data, TASK_FIELDS);
      if (type === "edit" && o.to !== undefined) {
        const to = checkKeys(`${where}: to`, o.to, ["file"]);
        if (typeof to.file !== "string") fail(`${where}: to`, "file: is required");
      }
      if (type === "pin" && o.random !== undefined && (typeof o.random !== "string" || !/^[a-z0-9]+$/.test(o.random)))
        fail(where, "random: must be lower-case letters and digits");
      if (type === "move") {
        const targets = ["before", "after", "to"].filter((k) => o[k] !== undefined);
        if (targets.length !== 1) fail(where, "give exactly one of before:, after: or to:");
        if (o.to !== undefined) {
          const to = checkKeys(`${where}: to`, o.to, ["file"]);
          if (typeof to.file !== "string") fail(`${where}: to`, "file: is required");
        } else checkLocator(`${where}: ${targets[0]}`, o[targets[0]]);
      }
      if (type === "reorder") {
        const targets = ["before", "after"].filter((k) => o[k] !== undefined);
        if (targets.length !== 1) fail(where, "give exactly one of before: or after:");
        checkLocator(`${where}: ${targets[0]}`, o[targets[0]]);
      }
    }
    return o as unknown as Change;
  });
  const now = raw.now === undefined ? "2026-12-05T10:00" : String(raw.now);
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(now)) fail(name, "now: must be YYYY-MM-DD or YYYY-MM-DDTHH:MM");
  const settings = raw.settings === undefined ? {} : checkKeys(`${name}: settings`, raw.settings, Object.keys(DEFAULT_SETTINGS));
  let tasks: Fixture["tasks"];
  if (raw.tasks !== undefined) {
    const t = checkKeys(`${name}: tasks`, raw.tasks, ["before", "after"]);
    const side = (key: "before" | "after") => {
      const files = checkKeys(`${name}: tasks: ${key}`, t[key], Object.keys(outFiles));
      for (const f of Object.keys(outFiles)) {
        if (!Array.isArray(files[f])) fail(`${name}: tasks: ${key}`, `list the tasks of ${f} (use [] for none)`);
        checkSummaries(`${name}: tasks: ${key}: ${f}`, files[f]);
      }
      return files as Record<string, TaskSummary[]>;
    };
    tasks = { before: side("before"), after: side("after") };
  }
  if (raw.known_failure !== undefined && (typeof raw.known_failure !== "string" || !raw.known_failure))
    fail(name, "known_failure: must say why the fixture fails");
  return { name, description: String(raw.description ?? name), knownFailure: raw.known_failure as string | undefined, tasks, now, settings: settings as Partial<QxSettings>, changes, files: outFiles };
}

// ---------- Running ----------

export interface FixtureRun {
  /** Text of each fixture file after the changes (undefined: the file no longer exists) */
  files: Record<string, string | undefined>;
  /** The tasks of each file as the store read them before the changes, and as a new store reads the files after them */
  tasks: { before: Record<string, TaskSummary[]>; after: Record<string, TaskSummary[]> };
  /** Markdown files in the task folder that the fixture does not list */
  extraFiles: string[];
}

/** Set up a store over the fixture's files, perform its changes and return the files */
export async function runFixture(fx: Fixture): Promise<FixtureRun> {
  const settings: QxSettings = {
    ...DEFAULT_SETTINGS,
    fieldNames: { ...ENGLISH_FIELD_NAMES },
    setCreatedDate: false,
    subtaskIndent: "2-spaces",
    ...fx.settings,
    emojiFields: { ...FIELDS, ...fx.settings?.emojiFields },
  };
  // The Markdown format is module state, set from the settings as the plugin does when it loads
  setFieldNames(settings.fieldNames);
  setEmojiFields(settings.emojiFields);
  setInsertSpaceAfterDateEmoji(settings.insertSpaceAfterDateEmoji);
  setDayEmoji(settings.dayEmoji);
  setSubtaskIndent(settings.subtaskIndent);
  setQuickAddLanguages(settings.quickAddLanguages);

  const app = new FakeApp({ value: settings, saves: 0 });
  const folder = settings.folder;
  const pathOf = (file: string) => `${folder}/${file}`;
  for (const [file, { before }] of Object.entries(fx.files)) app.vault.seed(pathOf(file), before);
  const store = new TaskStore(app as never, () => settings);
  await store.load();
  const tasksOf = (s: TaskStore) =>
    Object.fromEntries(Object.keys(fx.files).map((f) => [f, summarizeTasks(s.list(f.replace(/\.md$/, ""))?.tasks ?? [])]));
  const tasksBefore = tasksOf(store);

  const listName = (where: string, file: string) => {
    if (!fx.files[file]) fail(where, `file "${file}" is not listed under files:`);
    return file.replace(/\.md$/, "");
  };

  /** The task lines of a file as it is now: each task of the store's list in file order, with its line number */
  const taskLines = (where: string, file: string) => {
    const text = app.vault.text(pathOf(file)) ?? "";
    const { taskText, taskLineOffset } = splitListFile(text);
    const lines = text.split(/\r?\n/);
    const parsed: { line: number; title: string }[] = [];
    parseTaskSection(taskText, undefined, (node, idx) => parsed.push({ line: taskLineOffset + idx + 1, title: node.title }));
    const list = store.list(listName(where, file));
    if (!list) fail(where, `the store has no list for "${file}"`);
    const tasks: TaskNode[] = [];
    walkTasks(list.tasks, (t) => void tasks.push(t));
    if (tasks.length !== parsed.length || tasks.some((t, i) => t.title !== parsed[i].title))
      fail(where, `the store's list "${list.name}" does not match ${file} as written; cannot locate tasks by line`);
    return parsed.map((p, i) => ({ ...p, text: lines[p.line - 1], task: tasks[i], file }));
  };

  const locate = (where: string, loc: Locator) => {
    const files = loc.file ? [loc.file] : Object.keys(fx.files);
    if (loc.line !== undefined) {
      if (files.length !== 1) fail(where, "line: needs file: when the fixture has several files");
      const hit = taskLines(where, files[0]).find((t) => t.line === loc.line);
      if (!hit) fail(where, `line ${loc.line} of ${files[0]} is not a task line`);
      return hit;
    }
    const hits = files.flatMap((f) => taskLines(where, f)).filter((t) => t.text.includes(loc.text!));
    if (hits.length !== 1)
      fail(where, `text "${loc.text}" matches ${hits.length} task lines${hits.length ? ": " + hits.map((h) => `${h.file}:${h.line}`).join(", ") : ""}`);
    return hits[0];
  };

  for (const [i, change] of fx.changes.entries()) {
    const where = `${fx.name}: change ${i + 1} (${change.type})`;
    switch (change.type) {
      case "add": {
        const parent = change.parent ? locate(`${where}: parent`, change.parent) : null;
        const file = parent?.file ?? change.file ?? (Object.keys(fx.files).length === 1 ? Object.keys(fx.files)[0] : null);
        if (!file) fail(where, "file: is required when the fixture has several files");
        if (parent && change.file && parent.file !== change.file) fail(where, "parent: is in another file than file:");
        const { title, ...rest } = change.data;
        const defaults: AddTaskDefaults = {};
        const later: TaskData = {};
        for (const [k, v] of Object.entries(rest)) ((ADD_DEFAULTS.includes(k) ? defaults : later) as Record<string, unknown>)[k] = v;
        const id = await store.addTask(listName(where, file), title, parent?.task.id, defaults);
        if (!id) fail(where, "the store did not add the task");
        if (Object.keys(later).length) await store.update(id, later);
        break;
      }
      case "update":
        await store.update(locate(where, change).task.id, { ...change.data });
        break;
      case "complete":
      case "fail":
      case "reopen": {
        const hit = locate(where, change);
        const open = hit.task.status === " ";
        if ((change.type === "reopen") === open) fail(where, `the task on line ${hit.line} is ${open ? "open" : "already closed"}`);
        await store.toggle(hit.task.id, change.type === "fail");
        break;
      }
      case "delete":
        await store.remove(locate(where, change).task.id);
        break;
      case "pin": {
        // The block id's characters come from `random` (default "k3m9q2"), repeated if the store draws more
        const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
        const wanted = change.random ?? "k3m9q2";
        let n = 0;
        const realRandom = Math.random;
        Math.random = () => (chars.indexOf(wanted[n++ % wanted.length]) + 0.5) / chars.length;
        try {
          await store.pin(locate(where, change).task.id);
        } finally {
          Math.random = realRandom;
        }
        break;
      }
      case "edit": {
        const hit = locate(where, change);
        await store.edit(hit.task.id, { ...change.data }, change.to ? listName(where, change.to.file) : undefined);
        break;
      }
      case "undo":
        if (!(await store.undo())) fail(where, "there is nothing to undo");
        break;
      case "move": {
        const hit = locate(where, change);
        if (change.to) {
          await store.moveTask(hit.task.id, listName(where, change.to.file), null, true);
          break;
        }
        const ref = change.before ?? change.after!;
        const target = locate(`${where}: ${change.before ? "before" : "after"}`, ref);
        const list = store.list(listName(where, target.file))!;
        const idx = list.tasks.indexOf(target.task);
        if (idx < 0) fail(where, `the task on line ${target.line} of ${target.file} is a subtask; tasks can only be placed next to top-level tasks`);
        if (change.before) {
          await store.moveTask(hit.task.id, list.name, target.task.id);
        } else {
          const next = list.tasks.slice(idx + 1).find((t) => t !== hit.task);
          if (next) await store.moveTask(hit.task.id, list.name, next.id);
          else await store.moveTask(hit.task.id, list.name, null, true);
        }
        break;
      }
      case "move-block": {
        const hits = change.tasks.map((t, n) => locate(`${where}: tasks[${n}]`, t));
        const ref = change.before ?? change.after;
        const target = ref ? locate(`${where}: ${change.before ? "before" : "after"}`, ref) : null;
        const file = target?.file ?? change.to?.file ?? hits[0].file;
        const ids = hits.map((h) => h.task.id);
        const pos = target ? (change.before ? { before: target.task.id } : { after: target.task.id }) : {};
        const run = () => store.moveBlock(ids, listName(where, file), pos);
        // Keyboard moves of the same tasks that follow each other are one undo step
        const moved = change.keyboard ? await store.groupUndo(`keyboard-move:${[...ids].sort().join(",")}`, run) : await run();
        if (!moved) fail(where, "the store moved nothing");
        break;
      }
      case "paste": {
        const anchor = change.after ? locate(`${where}: after`, change.after) : null;
        const cutIds = change.cut?.map((t, n) => locate(`${where}: cut[${n}]`, t).task.id);
        const newTasks = change.lines !== undefined ? parseClipboardTasks(change.lines) : undefined;
        if (newTasks === null) fail(where, "lines: holds no task lines");
        const d = change.data ?? {};
        const ids = await store.pasteTasks({
          cutIds,
          newTasks,
          afterId: anchor?.task.id,
          list: change.to ? listName(where, change.to.file) : undefined,
          fallbackList: listName(where, anchor?.file ?? change.to?.file ?? Object.keys(fx.files)[0]),
          date: d.due,
          time: d.time,
          quad: d.important !== undefined || d.urgent !== undefined ? { important: !!d.important, urgent: !!d.urgent } : undefined,
        });
        if (!ids.length) fail(where, "the store pasted nothing");
        break;
      }
      case "reorder": {
        const hit = locate(where, change);
        const target = locate(`${where}: ${change.before ? "before" : "after"}`, change.before ?? change.after!);
        if (!(await store.reorderSibling(hit.task.id, target.task.id, !change.before))) {
          fail(where, `the tasks on lines ${hit.line} and ${target.line} are not siblings, or the order would not change`);
        }
        break;
      }
    }
    // The store saves in the background: wait for the files before reading them
    await store.whenSaved();
  }

  const files: FixtureRun["files"] = {};
  for (const file of Object.keys(fx.files)) files[file] = app.vault.text(pathOf(file));
  const listed = new Set(Object.keys(fx.files).map(pathOf));
  const extraFiles = app.vault
    .getMarkdownFiles()
    .map((f) => f.path)
    .filter((p) => p.startsWith(folder + "/") && !listed.has(p));
  // A new store reads the files as they were written: what the plugin recognizes in them after the changes
  const reread = new TaskStore(app as never, () => settings);
  await reread.load();
  return { files, extraFiles, tasks: { before: tasksBefore, after: tasksOf(reread) } };
}
