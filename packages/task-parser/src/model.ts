// The task and list as the plugin holds them in memory
import type { Placeholders } from "./text/placeholders";
import type { TaskLink } from "./taskLinks";
import type { TextBlock } from "./format/listFile";

import { openBox, type TaskStatus } from "#task-parser/statuses";

export type { TaskStatus } from "#task-parser/statuses";

export interface TaskNode {
  title: string;
  status: TaskStatus;
  createdAt: string | null;
  startDate: string | null;
  /** The date: the day the task is planned for (`📅` or `⏳`, by the date emoji setting) */
  due: string | null;
  /** The deadline (`🗓️`): the day the task must be done by; only editing it moves it */
  deadline: string | null;
  time: string | null;
  repeat: string | null;
  important: boolean;
  urgent: boolean;
  /** Set aside in the "Shelved tasks" card of My day (`📑` / `[shelved::yes]`), regardless of its date */
  shelved: boolean;
  /** The time was proposed by "Fit my day" (`[proposed::yes]`, only with a time): it belongs to its day and may be planned again */
  proposed: boolean;
  completedAt: string | null;
  postponed: number;
  /** Manual sort index in the day view (`[order::3]`); null for tasks that were never drag-sorted */
  order: number | null;
  /** Planned length in minutes (`[estimate::2h]`); 0 for none */
  estimate: number;
  /** Time spent in minutes (`[spent::1h30m]`); 0 for none */
  spent: number;
  tags: string[];
  note: string[];
  /** Links to the tasks this task is blocked by, as written without the brackets (`Work#^inv1`, `Lists/Work#^inv1|Send invoice`) */
  blockedBy: string[];
  /** The people this task waits for, each as written: a wikilink (`[[Alice]]`) or a plain name (`Bob`) */
  waiting: string[];
  /** The day since when the task waits (`[since::2026-12-10]`); only read next to a waiting field that names a person */
  since: string | null;
  /** Obsidian block id at the end of the task line (`^id`, stored without `^`), which links such as `[[List#^id]]` point to */
  blockId?: string;
  /** Goal links of the line, as the text inside each wikilink (`Ship v2`, `Goals/2027/Read 12 books|Books`), in their order */
  goals: string[];
  /** Links to notes and web pages, which stand among the subtasks (see `taskItems`) */
  links: TaskLink[];
  /** Attributes whose value is a template placeholder (`⏰ {{time+5m}}`): they count as not set, but are written back */
  placeholders?: Placeholders;
  /**
   * Lines of the type Non-task (see task-statuses) among the subtasks, with the lines indented below them: kept as
   * written, relative to the subtasks' indentation, after the last subtask of `after` that is still a subtask
   */
  hiddenLines?: { after: TaskNode[]; lines: string[] }[];
  children: TaskNode[];
  id: string;
}

export interface ListInfo {
  name: string;
  path: string;
  frontmatter: string;
  preamble: string;
  tasks: TaskNode[];
  /** Text of the task section that belongs to no task, kept in place when the list is saved */
  texts?: TextBlock[];
  /** The file's text as the store last read or wrote it; undo snapshots restore exactly this */
  source?: string;
  /** Text the store has queued for the file and not yet written (see `TaskStore#persist`) */
  pending?: string;
}

/** A task and the list it is in */
export interface TaskHit {
  list: ListInfo;
  task: TaskNode;
}

let _uidSeq = 1;
export function nextUid(): string {
  return `qx_${_uidSeq++}`;
}

export function blankNode(): TaskNode {
  return {
    title: "",
    status: openBox(),
    createdAt: null,
    startDate: null,
    due: null,
    deadline: null,
    time: null,
    repeat: null,
    important: false,
    urgent: false,
    shelved: false,
    proposed: false,
    completedAt: null,
    postponed: 0,
    order: null,
    estimate: 0,
    spent: 0,
    tags: [],
    note: [],
    blockedBy: [],
    waiting: [],
    since: null,
    goals: [],
    links: [],
    children: [],
    id: nextUid(),
  };
}
