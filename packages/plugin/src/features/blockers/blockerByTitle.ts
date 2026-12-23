// Blockers typed in quick add (`blocked by [[Plan slides]]`): which task a link without a block id names by its title
import { parseLink } from "./dependencies";
import type { ListInfo, TaskNode } from "../../tasks/model";

const plain = (s: string) => s.replace(/\[\[|\]\]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * The open top-level task the link names: the first of `lists` (the task's own list first) with exactly this title,
 * else the only one whose title contains it. Null for a link with a block id, for no such task and for several.
 * Tasks that `exclude` names, such as the parent of the new task, are left out.
 */
// @tg: implements:: [[openspec:quick-add-parsing#Blockers by title]]
export function findBlockerByTitle(lists: readonly ListInfo[], link: string, exclude: (t: TaskNode) => boolean): { list: ListInfo; task: TaskNode } | null {
  const { block, text } = parseLink(link);
  const name = plain(text);
  if (block || !name) return null;
  const partial: { list: ListInfo; task: TaskNode }[] = [];
  for (const list of lists) {
    for (const task of list.tasks) {
      if (task.status !== " " || exclude(task)) continue;
      const title = plain(task.title);
      if (title === name) return { list, task };
      if (title.includes(name)) partial.push({ list, task });
    }
  }
  return partial.length === 1 ? partial[0] : null;
}
