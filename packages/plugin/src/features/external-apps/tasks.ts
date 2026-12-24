// Tasks as apps see them, and the ids by which apps name them
import type { StatusType, Task, TaskLink } from "@quiet-tasks/app-client";
import { Refusal } from "@quiet-tasks/app-client/refusal";
import { linkText } from "@quiet-tasks/task-views/today";
import { describeLink, maskLinks } from "@quiet-tasks/task-parser/text/links";
import { isOpenStatus, statusIdOfBox, statusTypeOf } from "#obsidian-plugin/statuses";
import type { TaskStore } from "#obsidian-plugin/store";
import { isOverdue } from "@quiet-tasks/task-parser/taskDates";
import type { ListInfo, TaskHit, TaskNode } from "@quiet-tasks/task-parser/model";
import { walkTasks } from "@quiet-tasks/task-parser/tree";

const labelOf = (link: string) => (link.startsWith("[[") ? linkText(link) : (/^\[(.*)\]\(/.exec(link)?.[1] ?? link));

/** A title as plain text, with its links shown as their text */
export function titleText(title: string): string {
  const { masked, links, unmask } = maskLinks(title);
  if (!links.length) return title;
  for (let i = 0; i < links.length; i++) links[i] = labelOf(links[i]);
  return unmask(masked);
}

/** The links of a task and those in its title; an address only where another program can open it */
function linksOf(t: TaskNode): TaskLink[] {
  const targets = new Set([...t.links.map((l) => l.target), ...maskLinks(t.title).links]);
  return [...targets].map((target) => {
    const { label, url } = describeLink(target);
    const address = url && /^(?:https?:\/\/|mid:)\S+$/i.test(url) ? url : null;
    return { label: target.startsWith("[[") || address === null ? labelOf(target) : label, url: address };
  });
}

/** What the id of a task holds. To apps it is only a text */
interface TaskHandle {
  /** The run of the plugin that `n` belongs to */
  s: string;
  /** The store's id of the task */
  n: string;
  /** Its list, block id, title and date, by which it is found after a restart */
  l: string;
  b?: string;
  t: string;
  d: string | null;
}

const LONGEST_TITLE = 200;
/** A title as an id holds it: a very long one is cut, as ids are part of addresses */
const shortTitle = (title: string) => (title.length > LONGEST_TITLE ? `${title.slice(0, LONGEST_TITLE)}…${title.length}` : title);

function readHandle(id: string): TaskHandle {
  try {
    const h = JSON.parse(Buffer.from(id, "base64url").toString("utf8")) as TaskHandle;
    if ([h.s, h.n, h.l, h.t].every((x) => typeof x === "string")) return h;
  } catch {
    // Not one of ours
  }
  throw new Refusal("invalid", "Not the id of a task");
}

/** `run`: a random text of this start of the plugin, as the store's ids start again with it */
// @tg: implements:: [[openspec:external-apps#Tasks for apps]]
// @tg: implements:: [[decisions#Task ids for apps]]
export class AppTasks {
  constructor(
    private store: TaskStore,
    private run: string
  ) {}

  /** A task with its subtasks as apps get it */
  toApp(list: ListInfo, t: TaskNode): Task {
    return {
      id: this.idOf(list, t),
      list: list.name,
      title: t.title,
      titleText: titleText(t.title),
      status: statusIdOfBox(t.status),
      // Lines of the type Non-task are no tasks and never get here
      statusType: statusTypeOf(t.status) as StatusType,
      closed: !isOpenStatus(t.status),
      overdue: isOverdue(t),
      date: t.due,
      startDate: t.startDate,
      deadline: t.deadline,
      time: t.time,
      completedAt: t.completedAt,
      repeat: t.repeat,
      important: t.important,
      urgent: t.urgent,
      tags: [...t.tags],
      note: t.note.join("\n"),
      links: linksOf(t),
      subtasks: t.children.map((c) => this.toApp(list, c)),
    };
  }

  idOf(list: ListInfo, t: TaskNode): string {
    const h: TaskHandle = { s: this.run, n: t.id, l: list.name, ...(t.blockId ? { b: t.blockId } : {}), t: shortTitle(t.title), d: t.due };
    return Buffer.from(JSON.stringify(h)).toString("base64url");
  }

  /**
   * The task an id names: by the store's id while the plugin runs, else by its block id, else the only one with its
   * list, title and date. Of several, the only one that `fits` what is asked
   */
  find(id: string, fits: (t: TaskNode) => boolean = () => true): TaskHit {
    const h = readHandle(id);
    const known = h.s === this.run ? this.store.find(h.n) : null;
    if (known) return known;
    const all: TaskHit[] = [];
    for (const list of this.store.lists) walkTasks(list.tasks, (task) => all.push({ list, task }));
    let hits = h.b ? all.filter((x) => x.task.blockId === h.b) : [];
    if (!hits.length) hits = all.filter((x) => x.list.name === h.l && shortTitle(x.task.title) === h.t && x.task.due === h.d);
    const fitting = hits.filter((x) => fits(x.task));
    if (fitting.length) hits = fitting;
    if (!hits.length) throw new Refusal("not-found", "The task is not there any more");
    if (hits.length > 1) throw new Refusal("ambiguous", "Several tasks look the same");
    return hits[0];
  }
}
