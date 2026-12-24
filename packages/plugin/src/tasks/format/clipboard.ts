// Tasks as the text of the clipboard
import { dropPlaceholders } from "#obsidian-plugin/parser/placeholders";
import { copyLinks } from "#obsidian-plugin/features/links/taskLinks";
import { parseTaskSection } from "./listFile";
import { nextUid, type TaskNode } from "#obsidian-plugin/tasks/model";
import { serializeTask } from "./taskLine";
import { walkTasks } from "#obsidian-plugin/tasks/tree";

/**
 * A copy of a task and its subtasks without what belongs to the original's identity and history: the block id, the
 * postponed counter, the manual order and the created date. New ids are given to the copies.
 */
// @tg: implements:: [[openspec:task-clipboard#Clipboard text of tasks]]
export function copyForClipboard(t: TaskNode): TaskNode {
  const children = t.children.map(copyForClipboard);
  const copy = { ...t };
  dropPlaceholders(copy, ["postponed", "order", "createdAt"]);
  return {
    ...t,
    id: nextUid(),
    blockId: undefined,
    postponed: 0,
    order: null,
    createdAt: null,
    placeholders: copy.placeholders,
    tags: [...t.tags],
    note: [...t.note],
    links: copyLinks(t, children),
    children,
  };
}

/**
 * The text the plugin puts on the clipboard for these tasks: each as the lines of a list file, with its note lines and
 * subtasks, the tasks themselves not indented, without block ids, postponed counters, manual orders and created dates
 */
// @tg: implements:: [[openspec:task-clipboard#Clipboard text of tasks]]
export function clipboardText(tasks: TaskNode[]): string {
  return tasks.map((t) => serializeTask(copyForClipboard(t))).join("\n");
}

/** A line of the clipboard that starts a task: a list item with a checkbox */
const CHECKBOX_LINE_RE = /^[-*+] \[[ xX-]\](?:\s|$)/;

/**
 * The tasks in clipboard text, or null when it holds no task lines: every line that is not indented and not empty must
 * be a task line with a checkbox. Indented lines are the subtasks and note lines of the task above them, as in a list
 * file. Block ids are dropped, so a pasted task never takes the id of another one.
 */
// @tg: implements:: [[openspec:task-clipboard#Pasting task lines from outside]]
export function parseClipboardTasks(text: string): TaskNode[] | null {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const top = lines.filter((l) => l.trim() && !/^[\t ]/.test(l));
  if (!top.length || !top.every((l) => CHECKBOX_LINE_RE.test(l))) return null;
  const { tasks } = parseTaskSection(lines.join("\n"));
  if (!tasks.length) return null;
  walkTasks(tasks, (t) => {
    t.blockId = undefined;
  });
  return tasks;
}
