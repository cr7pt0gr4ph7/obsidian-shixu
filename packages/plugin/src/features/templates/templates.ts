// Templates: task and list templates as list-format files in the template folder, read from the vault each time they
// are offered, used to create tasks and lists with their dates and text placeholders filled in, and saved from a task
// or a list with its dates turned into placeholders
import { TFile } from "obsidian";
import { today } from "@quiet-tasks/utilities/dates";
import { dropPlaceholders } from "@quiet-tasks/task-parser/text/placeholders";
import { dayThatGives, fillPlaceholders, hasDatePlaceholder, placeholderDate, placeholderTime, relativeDate, type FillValues } from "#obsidian-plugin/parser/templatePlaceholders";
import type { ListStarter } from "@quiet-tasks/task-store/store";
import type { TaskStore } from "#obsidian-plugin/store";
import { LIST_ICONS, listColorValue } from "@quiet-tasks/task-store/lists/appearance";
import { LIST_FIGURE_NAMES } from "@quiet-tasks/task-store/lists/figures";
import { listTitle } from "@quiet-tasks/task-store/lists/folders";
import { copyForClipboard } from "@quiet-tasks/task-parser/format/clipboard";
import { removeFrontmatterProps, setFrontmatterProps, yamlScalar } from "@quiet-tasks/task-parser/format/frontmatter";
import { parseFrontmatter } from "@quiet-tasks/task-store/tasks/frontmatter";
import { parseTaskSection, serializeTaskSection, splitListFile, type TextBlock } from "@quiet-tasks/task-parser/format/listFile";
import { serializeTask } from "@quiet-tasks/task-parser/format/taskLine";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import { walkTasks } from "@quiet-tasks/task-parser/tree";
import { openBox } from "#obsidian-plugin/statuses";

export type TemplateKind = "task" | "list";

/** A task template: the first top-level task of its file, with its subtasks and note */
export interface TaskTemplate {
  name: string;
  path: string;
  task: TaskNode;
}

/** A list template: the parts of its file */
export interface ListTemplate {
  name: string;
  path: string;
  frontmatter: string;
  preamble: string;
  tasks: TaskNode[];
  texts: TextBlock[];
  /** Whether it holds a date placeholder, so that the day it starts on can be chosen */
  dated: boolean;
}

/** The three dates a placeholder can stand for */
export const DATE_KEYS = ["startDate", "due", "deadline"] as const;

async function readFile(store: TaskStore, file: TFile): Promise<string> {
  return store.app.vault.read(file);
}

/** The task templates, by name: only files that hold a task */
// @tg: implements:: [[openspec:templates#Template files]]
// @tg: implements:: [[openspec:templates#Task templates hold one task]]
// @tg: [[constraints#Vault files change outside the plugin]]
export async function taskTemplates(store: TaskStore): Promise<TaskTemplate[]> {
  const out: TaskTemplate[] = [];
  for (const { name, file } of store.templateFiles("task")) {
    const { taskText } = splitListFile(await readFile(store, file));
    const task = parseTaskSection(taskText).tasks[0];
    if (task) out.push({ name, path: file.path, task });
  }
  return out;
}

/** The list templates, by name */
// @tg: implements:: [[openspec:templates#Template files]]
export async function listTemplates(store: TaskStore): Promise<ListTemplate[]> {
  const out: ListTemplate[] = [];
  for (const { name, file } of store.templateFiles("list")) {
    const text = await readFile(store, file);
    const { frontmatter, preamble, taskText } = splitListFile(text);
    const { tasks, texts } = parseTaskSection(taskText);
    out.push({ name, path: file.path, frontmatter, preamble, tasks, texts, dated: hasDatePlaceholder(text) });
  }
  return out;
}

/** Whether the typed text asks for template suggestions, and the words to match the names with */
// @tg: implements:: [[openspec:templates#Template suggestions]]
export function templateQuery(text: string): string[] | null {
  if (!text.startsWith("/")) return null;
  return text.slice(1).toLowerCase().split(/\s+/).filter(Boolean);
}

/** The templates whose name contains every word, ignoring case, sorted by name */
// @tg: implements:: [[openspec:templates#Template suggestions]]
export function matchTemplates<T extends { name: string }>(templates: T[], words: string[]): T[] {
  return templates.filter((t) => words.every((w) => t.name.toLowerCase().includes(w))).sort((a, b) => a.name.localeCompare(b.name));
}

/** What a template is used with; `day` is the template's day, what `{{date}}` stands for */
export interface TemplateUse extends Omit<FillValues, "title"> {
  /** The name of the list the tasks go to (its folders are left out for `{{title}}`) */
  list: string;
  /** The created date of new tasks, or null */
  created: string | null;
}

/**
 * A copy of a template's task and its subtasks as tasks of a list: open, without completion date, block id, postponed
 * count and day order, with the created date of a new task, the placeholders of dates and of the time replaced by what
 * they stand for and those of titles and notes filled in. The template's task is not changed.
 */
// @tg: implements:: [[openspec:templates#Tasks made from a template]]
// @tg: implements:: [[openspec:templates#Date placeholders]]
// @tg: implements:: [[openspec:templates#Time placeholders]]
// @tg: implements:: [[openspec:templates#Text placeholders]]
export function useTemplateTask(task: TaskNode, use: TemplateUse): TaskNode {
  const copy = copyForClipboard(task);
  const values = { ...use, title: listTitle(use.list) };
  const fill = (text: string) => fillPlaceholders(text, values);
  walkTasks([copy], (t) => {
    t.status = openBox();
    t.completedAt = null;
    t.createdAt = use.created;
    dropPlaceholders(t, ["completedAt", "createdAt"]);
    for (const key of DATE_KEYS) {
      const placeholder = t.placeholders?.[key];
      const date = placeholder && placeholderDate(placeholder, values);
      if (!date) continue;
      t[key] = date;
      dropPlaceholders(t, [key]);
    }
    const time = t.placeholders?.time && placeholderTime(t.placeholders.time, values);
    if (time) {
      t.time = time;
      dropPlaceholders(t, ["time"]);
    }
    t.title = fill(t.title);
    t.note = t.note.map(fill);
  });
  return copy;
}

/**
 * The template's day for a task template used with a given day (the dialog's date, the day of a card), which becomes
 * the date of the template's task: the day from which the task's own date placeholder gives the given day. Without a
 * given day: today.
 */
// @tg: implements:: [[openspec:templates#The template's day]]
export function templateDay(task: TaskNode, given: string | null, use: Omit<TemplateUse, "day">): string {
  if (!given) return today();
  return dayThatGives(task.placeholders?.due, given, { ...use, title: listTitle(use.list) });
}

/** A task template used for `given` (or without a day) in a list: see `templateDay` and `useTemplateTask` */
// @tg: implements:: [[openspec:templates#The template's day]]
export function taskFromTemplate(task: TaskNode, given: string | null, use: Omit<TemplateUse, "day">): TaskNode {
  const day = templateDay(task, given, use);
  if (!given) return useTemplateTask(task, { ...use, day });
  const dated = { ...task, due: given };
  dropPlaceholders(dated, ["due"]);
  return useTemplateTask(dated, { ...use, day });
}

/** The earliest date of the tasks, of the first kind among `keys` that any of them has */
function earliest(tasks: TaskNode[], keys: readonly ("startDate" | "due" | "deadline")[]): string | null {
  for (const key of keys) {
    const dates: string[] = [];
    walkTasks(tasks, (t) => {
      if (t[key]) dates.push(t[key]!);
    });
    if (dates.length) return dates.sort()[0];
  }
  return null;
}

/**
 * Copies of tasks as they are saved in a template: open, without completion date, created date, block id, postponed
 * count, day order and shelf mark, with their start dates, dates and deadlines as date placeholders relative to `anchor`
 */
// @tg: implements:: [[openspec:templates#Saving a task as a template]]
function asTemplateTasks(tasks: TaskNode[], anchor: string | null): TaskNode[] {
  return tasks.map((task) => {
    const copy = copyForClipboard(task);
    walkTasks([copy], (t) => {
      t.status = openBox();
      t.completedAt = null;
      t.shelved = false;
      dropPlaceholders(t, ["completedAt", "shelved"]);
      for (const key of DATE_KEYS) {
        const date = t[key];
        if (!date || !anchor) continue;
        t.placeholders = { ...t.placeholders, [key]: relativeDate(anchor, date) };
        t[key] = null;
      }
    });
    return copy;
  });
}

/** The day a saved task's dates are relative to: its date, else its start date, else the earliest date among its subtasks */
// @tg: implements:: [[openspec:templates#Saving a task as a template]]
export function taskAnchor(t: TaskNode): string | null {
  return t.due ?? t.startDate ?? earliest(t.children, ["due", "startDate", "deadline"]) ?? t.deadline ?? null;
}

/** The file of a task template saved from a task */
// @tg: implements:: [[openspec:templates#Saving a task as a template]]
export function taskTemplateText(task: TaskNode, name: string): string {
  const [copy] = asTemplateTasks([task], taskAnchor(task));
  return `# ${listTitle(name)}\n\n${serializeTask(copy)}\n`;
}

/**
 * The file of a list template saved from a list: its frontmatter (without list figures) with its color and icon, the
 * heading, its preamble, tasks and text outside tasks, the dates relative to the earliest start date or date in the list
 */
// @tg: implements:: [[openspec:templates#Saving a list as a template]]
export function listTemplateText(store: TaskStore, list: ListInfo, name: string): string {
  const keys = store.listPropertyNames();
  const frontmatter = setFrontmatterProps(removeFrontmatterProps(list.frontmatter, LIST_FIGURE_NAMES), [
    [keys.color, yamlScalar(store.colorOf(list.name))],
    [keys.icon, yamlScalar(store.iconOf(list.name))],
  ]);
  const anchor = earliest(list.tasks, ["startDate", "due"]) ?? earliest(list.tasks, ["deadline"]);
  const pre = list.preamble.trim() ? `${list.preamble.trim()}\n\n` : "";
  return `${frontmatter}# ${listTitle(name)}\n\n${pre}${serializeTaskSection(asTemplateTasks(list.tasks, anchor), list.texts)}`;
}

/**
 * What a list made from a template starts with: the template's frontmatter, its preamble, tasks and other text with
 * every placeholder replaced for the start day `use.day`, and the color and icon of its frontmatter if they are valid
 */
// @tg: implements:: [[openspec:templates#New list from a template]]
// @tg: implements:: [[openspec:templates#The template's day]]
export function listStarter(store: TaskStore, tpl: ListTemplate, use: Omit<TemplateUse, "list">): ListStarter {
  const keys = store.listPropertyNames();
  const props = parseFrontmatter(tpl.frontmatter);
  const icon = typeof props[keys.icon] === "string" ? (props[keys.icon] as string).trim().toLowerCase() : null;
  return {
    frontmatter: tpl.frontmatter,
    color: listColorValue(props[keys.color]),
    icon: icon && LIST_ICONS.some((ic) => ic.id === icon) ? icon : null,
    body: (name) => {
      const fill = (text: string) => fillPlaceholders(text, { ...use, title: listTitle(name) });
      const tasks = tpl.tasks.map((t) => useTemplateTask(t, { ...use, list: name }));
      const texts = tpl.texts.map((b) => ({ ...b, lines: b.lines.map(fill) }));
      const pre = tpl.preamble.trim() ? `${fill(tpl.preamble.trim())}\n\n` : "";
      return { text: pre + serializeTaskSection(tasks, texts) };
    },
  };
}

/** Whether a template file of this kind is in the template folder (for "Open template…") */
export function templateFile(store: TaskStore, path: string): TFile | null {
  const f = store.app.vault.getAbstractFileByPath(path);
  return f instanceof TFile ? f : null;
}
