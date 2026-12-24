import type { TaskNode } from "#obsidian-plugin/tasks/model";

/** Types of links. Each has its own icon, tooltip and written form */
export type TaskLinkType = "source" | "link";

export interface TaskLinkTypeInfo {
  icon: string;
  /** Translation key of the tooltip of the icon */
  label: "links.types.link" | "links.types.source";
}

/**
 * The types in the order their links are written and their row icons shown: `source` (the note a task was captured
 * from, see `src/features/capture/capture.ts`) before `link`
 */
// @tg: implements:: [[openspec:task-links#Link types]]
export const LINK_TYPES: Record<TaskLinkType, TaskLinkTypeInfo> = {
  source: { icon: "source-link", label: "links.types.source" },
  link: { icon: "link", label: "links.types.link" },
};

export interface TaskLink {
  type: TaskLinkType;
  /** The link as written: a wikilink (`[[Note#Part|Alias]]`), a Markdown link (`[Title](https://…)`) or a web address */
  target: string;
  /**
   * The subtasks before the link when it was placed. It stands after the last of them that is still a subtask of the
   * task (see `taskItems`), so it keeps its place when subtasks are added, moved or removed
   */
  after: TaskNode[];
}

/** An entry of a task's list of subtasks and links */
export type TaskItem = { link: TaskLink; sub?: undefined } | { sub: TaskNode; link?: undefined };/** Make `items` the subtasks and links of a task, in this order */

/** A task's subtasks and links in the order they are shown and written */
// @tg: implements:: [[openspec:task-links#Links among subtasks]]
export function taskItems(t: TaskNode): TaskItem[] {
  if (!t.links?.length) return t.children.map((sub) => ({ sub }));
  const own = new Set(t.children);
  const byAnchor = new Map<TaskNode | null, TaskItem[]>();
  for (const link of t.links) {
    const anchor = [...link.after].reverse().find((c) => own.has(c)) ?? null;
    const at = byAnchor.get(anchor);
    if (at) at.push({ link });
    else byAnchor.set(anchor, [{ link }]);
  }
  return [...(byAnchor.get(null) ?? []), ...t.children.flatMap((sub) => [{ sub }, ...(byAnchor.get(sub) ?? [])])];
}

/** Make `items` the subtasks and links of a task, in this order */
export function setTaskItems(t: TaskNode, items: TaskItem[]) {
  const children: TaskNode[] = [];
  const links: TaskLink[] = [];
  for (const it of items) {
    if (it.sub) children.push(it.sub);
    else links.push({ ...it.link, after: [...children] });
  }
  t.children.splice(0, t.children.length, ...children);
  t.links = links;
}

/** The links of `t` for a copy of it whose subtasks are `copies`, one for each subtask of `t` in the same order */
export function copyLinks(t: TaskNode, copies: TaskNode[]): TaskLink[] {
  return (t.links ?? []).map((l) => ({ ...l, after: l.after.flatMap((c) => copies[t.children.indexOf(c)] ?? []) }));
}

/** The key of a link among the subtasks and links of its task; subtasks have their id */
export const linkKey = (target: string) => `link:${target}`;
export const itemKey = (it: TaskItem) => (it.sub ? it.sub.id : linkKey(it.link.target));/** A task's subtasks and links in the order they are shown and written */
