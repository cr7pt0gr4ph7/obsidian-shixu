// Data layer: the task store, which holds all lists and makes every change to them, with undo steps, the activity log and saving.
// What needs no store is in ./tasks (task types, rules for single tasks, the list file codec) and ./lists
import { blockerKey, editedCopy, sharedBlockerCandidates, type BatchEdit } from "./batchEdit";
import { App, Events, Notice, TFile, normalizePath } from "obsidian";
import { addDays, diffDays, fmtDate, overdueDays, parseDate, today } from "@quiet-tasks/utilities/dates";
import { nextOccurrence } from "@quiet-tasks/task-parser/text/repeat";
import { copyPlaceholders, dropPlaceholders, settlePlaceholders } from "@quiet-tasks/task-parser/text/placeholders";
import { literalInput, parseSmartInput } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
import { noFields } from "@quiet-tasks/task-parser/quickAdd/quickFields";
import type { PartsOff } from "@quiet-tasks/task-parser/quickAdd/parts";
import { parseTitleEdit } from "@quiet-tasks/task-parser/quickAdd/titleEdit";
import { findBlockerByTitle } from "./blockers/blockerByTitle";
import { tr } from "@quiet-tasks/i18n";
import { DEFAULT_STORE_SETTINGS, GOAL_PROPERTY_KEYS, type GoalNames, type ListLayoutChoice, type TaskStoreSettings } from "./settings";
import { DayEmoji, setDayEmoji, setEmojiFields, setFieldNames } from "@quiet-tasks/task-parser/format/options";
import type { EmojiChoices, FieldNames } from "@quiet-tasks/task-parser/fieldNames";
import { frontmatterGoalLinks, goalNameError, goalPropertyLines, goalPropertyNames, readGoalProperties, yamlText, type Goal, type GoalProps } from "./goals";
import { goalLinkPath, linkFromText } from "@quiet-tasks/task-parser/text/links";
import { formatDefaultTags, ListDefaults, parseDefaultDate, parseDefaultTags, resolveDefaultDate } from "./lists/defaults";
import { hasTag, mergeTags, sameTag, tagKey } from "@quiet-tasks/task-parser/text/tags";
import { tagSpellings, tagsOfLists } from "@quiet-tasks/task-parser/tagSpellings";
import { freePath, putBackListSettings, takeListSettings, trashPlan, type DeletedListSettings } from "./lists/undo";
import { WriteActivity } from "./writeActivity";
import { changedFile, checksWrites, replaceText, replaceTexts } from "./checkedWrites";
import { DependencyIndex, parseLink } from "./blockers/dependencies";
import { isWaiting } from "./blockers/waiting";
import { formatDuration } from "@quiet-tasks/utilities/duration";
import { appendFocusLogLine, formatFocusLogLine, parseFocusLog, type FocusEntry, type FocusLogRecord } from "./focusLog";
import { copyLinks, itemKey, setTaskItems, taskItems, type TaskLink } from "@quiet-tasks/task-parser/taskLinks";
import { ActivityLog, DeletedTasks } from "./history/stores";
import type { DeletedEntry } from "./history/deleted";
import { formatLogEntry, logRecords, type LogEntry } from "./history/log";
import { localStamp } from "./history/file";
import { entriesAfter, followRenames, isDeletionOf, type LogPlace } from "./history/renames";
import { phraseOf, revertKind, statusOfWord, statusWord } from "./history/describe";
import { defaultListIcon, LIST_ICONS, listColorValue, PALETTE } from "./lists/appearance";
import { dayOffDates, isDayOffTask, isDeadlineOnly, isOnDate, postponedDays } from "@quiet-tasks/task-parser/taskDates";
import { applyPatch, copyForDuplicate, countPostponed, dropAtHour, dropOnDate, dropProposedTime, FAKE_REPEAT_NAMES, rescheduleTask } from "./tasks/edit";
import { cleanListName, getFolder, isInFolder, isRootFolder, listTitle, ROOT_FOLDER } from "./lists/folders";
import { movedList, movedPath, movePathSettings, pathSettings, renameListsInSettings } from "./lists/rename";
import { removeFrontmatterProps, replaceFrontmatterProp, setFrontmatterProps, splitFrontmatter, yamlScalar } from "@quiet-tasks/task-parser/format/frontmatter";
import { parseFrontmatter } from "./tasks/frontmatter";
import { LIST_FIGURE_NAMES, listFigures } from "./lists/figures";
import { addCompletionNote, collapseBlankLines, parseMarkdown, parseTaskSection, serializeTaskSection, splitListFile } from "@quiet-tasks/task-parser/format/listFile";
import { blankNode, type ListInfo, type TaskNode, type TaskStatus, type TaskHit } from "@quiet-tasks/task-parser/model";
import { applyQuickFields, serializeTask } from "@quiet-tasks/task-parser/format/taskLine";
import { detachTask, findSiblingsOf, findTask, removeTask, subtreeIdSet, walkTasks } from "@quiet-tasks/task-parser/tree";
import { noteName, parentFolder } from "@quiet-tasks/utilities/paths";
import { uniq } from "@quiet-tasks/utilities/text";
import { placeBefore, placeBlock, sameOrder, type BlockPlace } from "@quiet-tasks/utilities/collections";
import { completedBox, failedBox, isCompletedStatus, isDueStatus, isFailedStatus, isOpenStatus, openBox, waitingStatusChange } from "@quiet-tasks/task-parser/statuses";

/** A save found the list file changed since the store last read or wrote it */
export class SaveConflictError extends Error {
  constructor(path: string) {
    super(`List file changed outside Quiet Tasks: ${path}`);
    this.name = "SaveConflictError";
  }
}

/** A list or tag was pinned to or unpinned from the favorites (the store's event `"pinned"`) */
export interface PinChange {
  kind: "list" | "tag";
  name: string;
  pinned: boolean;
}

/** What a new list file starts with besides its heading, e.g. from a list template (see `TaskStore.addList`) */
export interface ListStarter {
  /** Frontmatter, with its `---` lines, or "" */
  frontmatter: string;
  /** The text after the heading for the list's cleaned-up name: preamble, tasks and other text */
  body: (name: string) => { text: string };
  /** A valid color and icon for the list, saved in the settings while list appearance is not kept in the frontmatter */
  color?: string | null;
  icon?: string | null;
}

/** What the list dialog changed: each value given is saved (see `TaskStore.saveListProperties`) */
export interface ListPropertyChanges {
  color?: string;
  icon?: string;
  /** A canonical default date (see `parseDefaultDate`), or null for none */
  defaultDate?: string | null;
  /** Default tags without `#`; empty for none */
  defaultTags?: string[];
}

/** A blocker to give a task: a task in the lists by its id, or a link as written (without the brackets) */
export type BlockerSpec = { id: string } | { link: string };

export interface AddTaskDefaults {
  startDate?: string | null;
  due?: string | null;
  deadline?: string | null;
  time?: string | null;
  repeat?: string | null;
  important?: boolean;
  urgent?: boolean;
  tags?: string[];
  note?: string[];
  status?: TaskStatus;
  completedAt?: string | null;
  /**
   * Subtasks created together with the task, each parsed with quick add like a subtask typed in the drawer; one with a
   * `node` (a subtask of a template, made ready with `useTemplateTask`) is added as that node, with its subtasks
   */
  subtasks?: { title: string; done?: boolean; node?: TaskNode }[];
  /** Fills in the text placeholders of a template in the parsed title and the note (see `fillPlaceholders`) */
  fill?: (text: string) => string;
  /** Goals the task is linked to */
  goals?: Goal[];
  /** Tasks the new task is blocked by */
  blockers?: BlockerSpec[];
  /** The caller already filled in the list's defaults for new tasks (the "New task" dialog): don't apply them again */
  listDefaultsApplied?: boolean;
  /** The day from which words such as "tomorrow" in the title are read (default: today) */
  typedOn?: string;
  /** What the title says but the user switched off in the preview: its words stay in the title */
  partsOff?: PartsOff;
  /** The task is added where tasks have no date ("Unscheduled"): the list's default date does not apply */
  noDate?: boolean;
  /** Links of the new task, in this order before its subtasks (e.g. the source link of a captured task) */
  links?: { type: TaskLink["type"]; target: string }[];
  /** Give the new task a block id (`^qx-…`, see `pin`), e.g. for "Replace selection with link" */
  withBlockId?: boolean;
  /** Attributes of a captured task line that the dialog has no field for, taken over as they are */
  extra?: Partial<Pick<TaskNode, "shelved" | "estimate" | "spent" | "waiting" | "since" | "blockedBy" | "goals" | "placeholders">>;
}

/** Where and how `TaskStore.pasteTasks` pastes (see there) */
export interface PasteSpec {
  /** Ids of the cut tasks to move, in the order of the clipboard */
  cutIds?: string[];
  /** New tasks to add (read from the clipboard), in the order of the clipboard */
  newTasks?: TaskNode[];
  /** The list of new tasks the target gives no list */
  fallbackList?: string | null;
  /** Per new task, the list it was copied from, which it goes to before `fallbackList` when the target gives no list */
  sourceLists?: (string | null | undefined)[];
  /** The name of the undo step, instead of "Paste …" (e.g. for tasks captured from a note) */
  undoLabel?: string;
  /** The new tasks were typed as text: a blocker without a block id names a task by its title (see `typedBlockers`) */
  typed?: boolean;
  /** A list target: the pasted tasks go into this list */
  list?: string | null;
  /** The selected task: the pasted tasks go right after it */
  afterId?: string | null;
  /** A day target: the date to give the pasted tasks */
  date?: string | null;
  /** An hour slot of "Schedule": the time to give the pasted tasks */
  time?: string | null;
  /** A matrix quadrant: the flags to give the pasted tasks */
  quad?: { important: boolean; urgent: boolean } | null;
  /** A day card in manual order: its open tasks in display order */
  dayIds?: string[] | null;
}

/** An undo step as the view sees it; steps are compared by identity */
export interface UndoStep {
  /** The change, written to follow "Undo: ", e.g. `complete "a"` */
  readonly label: string;
}

interface UndoSnapshot {
  path: string;
  name: string;
  content: string;
  /** Set if the step deleted this list: what the settings held about it */
  deleted?: DeletedListSettings;
}

/** Whether the step deleted a list or a folder of lists. Its snapshots are then the lists that are gone */
const isDeletion = (entry: UndoEntry) => entry.snapshots.some((snap) => snap.deleted);

interface UndoEntry extends UndoStep {
  label: string;
  /** Files as they were before the step: list files, and goal notes (`name` empty) */
  snapshots: UndoSnapshot[];
  /** Set for a step that the next change of the same group extends instead of adding a step (see `groupUndo`) */
  group?: string;
  /** Lists the undone deletion brought back under another name, by the name they had */
  backAs?: Map<string, string>;
  /** Run after the snapshots are restored, e.g. to take kept tasks out of "Recently deleted" again */
  onUndo?: (() => Promise<unknown>)[];
  /** The logged change, for the log entry of its undo */
  log?: LogDraft;
  /** The change last logged for the step: a run of changes (`group`) logs the same one only once */
  lastLog?: LogDraft;
}

/** An activity log entry before it gets its time */
export type LogDraft = Omit<LogEntry, "time">;

/** The text of a list file with its heading changed to the list name `name` */
function withHeading(text: string, name: string): string {
  const { frontmatter, body } = splitFrontmatter(text);
  return frontmatter + body.replace(/^#.*$/m, () => `# ${listTitle(name)}`);
}

/** A change about to be made to tasks, for `pushUndo` to log with their values before and after it */
interface Change {
  kind: string;
  hits: TaskHit[];
  /** Fields of the entry, besides those the tasks' changes give */
  fields?: Record<string, string>;
  /** The entry's sentence gives a number of tasks, not a title, even for one task: list the task under it */
  counted?: boolean;
  /** The tasks are new: they have no values before the change */
  added?: boolean;
}

/** A task completed in the file that the view still shows as open until its checking animation ends */
interface HeldCompletion {
  task: TaskNode;
  status: TaskStatus;
  completedAt: string | null;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * What the focus timer knows of its task: the in-memory id while Obsidian runs, and what finds the task again after
 * a restart or an outside edit (block id, else list, title, date and created date). The rest names it in the log.
 */
export interface TaskRef {
  id: string | null;
  list: string;
  title: string;
  due: string | null;
  createdAt: string | null;
  blockId?: string;
  /** The task's tags and those of its top-level task */
  tags: string[];
  /** The title of the top-level task, for a subtask */
  parentTitle: string | null;
  status: TaskStatus;
}

interface ListFile {
  file: TFile;
  name: string;
}

/** The labels of the undo step of a drop, for one task and for several, by the kind of its log entry */
const DROP_LABELS = {
  edit: ["undo.edit", "undo.editTasks"],
  reschedule: ["undo.reschedule", "undo.rescheduleTasks"],
  shelve: ["undo.shelve", "undo.shelveTasks"],
  waiting: ["undo.waiting", "undo.editTasks"],
} as const;

export class TaskStore<S extends TaskStoreSettings = TaskStoreSettings> extends Events {
  /** The list of the previous new task, the default list of the next one in every view (not saved) */
  lastAddList: string | null = null;
  lists: ListInfo[] = [];
  /** The goals: the notes in the goal folder, by name */
  goals: Goal[] = [];
  /** Goals that goal links resolved to, by source path and link text (cleared whenever lists or goals are read) */
  private goalLinkCache = new Map<string, Goal | null>();
  saveSettings: () => Promise<void> = async () => {};
  private undoStack: UndoEntry[] = [];
  /** Counts the changes made through the plugin (undo steps started): not undos, and not changes read from the files */
  changes = 0;
  private selfWriteTimestamps = new Map<string, number>();
  /** Writes to Markdown files in progress; triggers `"writing"` with `true` once they take long, `false` when done */
  readonly writes = new WriteActivity((busy) => this.trigger("writing", busy));
  /** The running background save of each list file, by path */
  private writers = new Map<string, Promise<void>>();
  /** The list whose text is queued to be written, by path */
  private queued = new Map<string, ListInfo>();
  /** Per list path, the undo steps whose change to that file is not saved yet */
  private unsavedUndo = new Map<string, UndoEntry[]>();
  /** Completed tasks still shown as open, by id */
  private held = new Map<string, HeldCompletion>();
  /** Blocked tasks and their blockers, recomputed after every update */
  readonly deps: DependencyIndex = new DependencyIndex(this);
  /**
   * Counts changes of the tasks and lists: every save of a list and every read that found the files changed. Listeners
   * of `"update"` compare it to tell changes of the tasks from redraws (see the plugin API's change event)
   */
  revision = 0;
  /** The sessions of the focus log, as last read or appended */
  focusEntries: FocusEntry[] = [];
  /**
   * Called when an open task is completed or failed, before the list is saved: the minutes of a focus session on it,
   * which are added to its spent time in the same step (the focus timer ends its session there)
   */
  onClose: ((task: TaskNode) => number) | null = null;
  /** Called with the ids of the tasks about to be deleted (with their subtasks), before they are removed */
  onRemove: ((ids: Set<string>) => void) | null = null;

  /** "Recently deleted": the deleted tasks file */
  readonly deleted: DeletedTasks;
  /** The activity log */
  readonly activity: ActivityLog;

  constructor(
    public app: App,
    public getSettings: () => S,
    /** The plugin's own folder, which holds the deleted tasks file and the activity log by default */
    public pluginDir = ".obsidian/plugins/quiet-tasks"
  ) {
    super();
    this.deleted = new DeletedTasks(this);
    this.activity = new ActivityLog(this);
  }

  /** Every update may change which tasks are blocked */
  trigger(name: string, ...data: unknown[]): void {
    if (name === "update") this.deps.invalidate();
    super.trigger(name, ...data);
  }

  /**
   * Run an action that completes, fails or deletes tasks, then tell (`"unblocked"` with their titles) which open tasks
   * it unblocked: tasks blocked before that are open and no longer blocked after
   */
  // @tg: implements:: [[openspec:task-dependencies#Notice when a task is unblocked]]
  private async reportUnblocked<T>(action: () => Promise<T>): Promise<T> {
    this.deps.invalidate();
    const before = this.deps.blockedIds();
    const result = await action();
    this.deps.invalidate();
    const after = this.deps.blockedIds();
    const titles: string[] = [];
    for (const id of before) {
      if (after.has(id)) continue;
      const hit = this.find(id);
      if (hit && isOpenStatus(hit.task.status)) titles.push(hit.task.title);
    }
    if (titles.length) this.trigger("unblocked", titles);
    return result;
  }

  /**
   * Links in the lists to the block ids of `subtrees` (tasks with their subtasks) in `from`: the lists that hold them,
   * and a function that removes them (`to` null, the tasks are deleted) or points them at the list `to` (the tasks
   * move there). Collect before the change, so the undo step can take in every list it touches.
   */
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  private blockerLinksTo(subtrees: TaskNode[], from: ListInfo, to: ListInfo | null): { lists: ListInfo[]; apply: () => void } {
    const ids = new Set<string>();
    walkTasks(subtrees, (t) => {
      if (t.blockId) ids.add(t.blockId.toLowerCase());
    });
    const fixes: TaskHit[] = [];
    if (ids.size) {
      for (const l of this.lists) {
        walkTasks(l.tasks, (t) => {
          if (t.blockedBy?.some((link) => this.linksInto(link, l, from, ids))) fixes.push({ list: l, task: t });
        });
      }
    }
    return {
      lists: listsOf(fixes),
      apply: () => {
        for (const { list, task } of fixes) {
          const next: string[] = [];
          for (const link of task.blockedBy) {
            if (!this.linksInto(link, list, from, ids)) next.push(link);
            else if (to) {
              const p = parseLink(link);
              next.push(`${this.deps.linkText(to.path, list.path)}#^${p.block}${p.alias ? `|${p.alias}` : ""}`);
            }
          }
          task.blockedBy = [...new Set(next)];
        }
      },
    };
  }

  /**
   * What moving the tasks `hits` to the list `target` (null: deleting them) touches: the lists they are in, `target`,
   * and those with blocker links to them (see `blockerLinksTo`), which `apply` keeps working or removes
   */
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  private moveLinks(hits: TaskHit[], target: ListInfo | null): { lists: ListInfo[]; apply: () => void } {
    const links = hits.filter((h) => h.list !== target).map((h) => this.blockerLinksTo([h.task], h.list, target));
    return {
      lists: [...new Set([...listsOf(hits), ...(target ? [target] : []), ...links.flatMap((x) => x.lists)])],
      apply: () => {
        for (const x of links) x.apply();
      },
    };
  }

  /**
   * Move the tasks `hits` among `siblings`, the top-level tasks or the subtasks of one task of the list `target`, so
   * that they become `next` (see `placeBefore`). One undo step; returns how many tasks moved
   */
  private async moveHits(
    hits: TaskHit[],
    target: ListInfo,
    siblings: TaskNode[],
    next: TaskNode[],
    label: string,
    kind: string,
    more: Pick<Change, "fields" | "counted"> = {}
  ): Promise<number> {
    const links = this.moveLinks(hits, target);
    this.pushUndo(label, links.lists, { kind, hits, ...more });
    for (const h of hits) detachTask(h.list.tasks, h.task.id);
    siblings.splice(0, siblings.length, ...next);
    links.apply();
    await this.saveAll(links.lists);
    return hits.length;
  }

  /** Whether a blocker link written in `source` leads to one of the block ids `ids` in the list `target` */
  private linksInto(link: string, source: ListInfo, target: ListInfo, ids: Set<string>): boolean {
    const p = parseLink(link);
    return !!p.block && ids.has(p.block.toLowerCase()) && this.deps.resolvePath(p.path, source.path) === target.path;
  }

  /** Whether a task is blocked or waiting, which keeps it out of automatic postponing and of "Fit my day" */
  onHold(t: TaskNode): boolean {
    return isWaiting(t) || this.deps.isBlocked(t);
  }

  /** Group of the change being started, see `groupUndo` */
  private undoGroup: string | null = null;

  /**
   * Run a change (`fn`) as part of the run of changes `group`: when the last undo step belongs to the same group,
   * the change extends that step instead of adding one, so one undo takes back the whole run (e.g. a task moved with
   * the keyboard several times). Every operation records its undo step before its first `await`, so the group is
   * only set while `fn` runs synchronously.
   */
  groupUndo<T>(group: string, fn: () => Promise<T>): Promise<T> {
    this.undoGroup = group;
    try {
      return fn();
    } finally {
      this.undoGroup = null;
    }
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  /** The latest undo step (compared by identity: a change that made a step leaves another one here) */
  get lastUndoStep(): object | undefined {
    return this.undoStack[this.undoStack.length - 1];
  }

  get lastUndoLabel(): string {
    return this.undoStack.length ? this.undoStack[this.undoStack.length - 1].label : "";
  }

  /** The latest undo steps, newest first, at most `limit` */
  // @tg: implements:: [[openspec:task-operations#List of recent actions at the Undo button]] {confidence: partial}
  recentUndoSteps(limit: number): UndoStep[] {
    return this.undoStack.slice(-limit).reverse();
  }

  /**
   * Undo the newest steps down to and including `step` (from `recentUndoSteps`), one after the other. Returns the labels
   * of the undone steps: none if `step` is gone by now, fewer than asked for if a file cannot be written. A step made
   * while this runs is never undone with them.
   */
  // @tg: implements:: [[openspec:task-operations#List of recent actions at the Undo button]] {confidence: partial}
  // @tg: implements:: [[decisions#Choosing an older action undoes the newer ones too]]
  async undoThrough(step: UndoStep): Promise<string[]> {
    const from = this.undoStack.findIndex((s) => s === step);
    if (from < 0) return [];
    const labels: string[] = [];
    for (const next of this.undoStack.slice(from).reverse()) {
      // As in `undo()`: a failed save may still take back steps, also the one to undo next
      this.releaseHolds();
      await this.whenSaved();
      if (!this.undoStack.includes(next as UndoEntry)) continue;
      if (this.lastUndoStep !== next) break;
      const label = await this.undo();
      if (label === null) break;
      labels.push(label);
    }
    return labels;
  }

  /** The spelling shown for each tag of the tasks and each path above one, by `tagKey`: the most used one */
  tagSpellings(): Map<string, string> {
    return tagSpellings(tagsOfLists(this.lists));
  }

  /** `tag` in the spelling shown for it (see `tagSpellings`), or as it is when no task has it */
  tagSpelling(tag: string): string {
    return this.tagSpellings().get(tagKey(tag)) ?? tag;
  }

  /**
   * Every tag of every task, once whatever its case and in its most used spelling, with the number of open tasks and subtasks that have it, most used first.
   * `counted`: only count inside the top-level tasks it accepts (the chosen context); every tag is still listed
   */
  // @tg: implements:: [[openspec:contexts#Counts in a chosen context]]
  allTags(counted?: (t: TaskNode) => boolean): { tag: string; count: number }[] {
    const openMap = new Map<string, number>();
    const spellings = this.tagSpellings();
    const allSet = new Set<string>();
    for (const l of this.lists) {
      for (const top of l.tasks) {
        const count = !counted || counted(top);
        walkTasks([top], (t) => {
          for (const tag of new Set((t.tags || []).map(tagKey))) {
            allSet.add(tag);
            if (count && isOpenStatus(t.status)) openMap.set(tag, (openMap.get(tag) || 0) + 1);
          }
        });
      }
    }
    return [...allSet]
      .map((key) => ({ tag: spellings.get(key)!, count: openMap.get(key) || 0 }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "zh"));
  }

  /**
   * The open tasks and subtasks that have each tag, for counts that must not count a task twice (a tag group of the
   * tree in "Tags"). `counted` as for `allTags`
   */
  // @tg: implements:: [[openspec:sidebar#List and tag sort order]]
  openTasksByTag(counted?: (t: TaskNode) => boolean): Map<string, TaskNode[]> {
    const byTag = new Map<string, TaskNode[]>();
    const spellings = this.tagSpellings();
    for (const l of this.lists) {
      for (const top of l.tasks) {
        if (counted && !counted(top)) continue;
        walkTasks([top], (t) => {
          if (!isOpenStatus(t.status)) return;
          for (const key of new Set((t.tags || []).map(tagKey))) {
            const tag = spellings.get(key)!;
            const tasks = byTag.get(tag);
            if (tasks) tasks.push(t);
            else byTag.set(tag, [t]);
          }
        });
      }
    }
    return byTag;
  }

  // @tg: implements:: [[openspec:task-lists#Sync with external changes]]
  isSelfWrite(path: string): boolean {
    const ts = this.selfWriteTimestamps.get(normalizePath(path));
    if (!ts) return false;
    if (Date.now() - ts < 1200) return true;
    this.selfWriteTimestamps.delete(normalizePath(path));
    return false;
  }

  markSelfWrite(path: string) {
    this.selfWriteTimestamps.set(normalizePath(path), Date.now());
  }

  private formatListFile(list: ListInfo): string {
    const pre = list.preamble ? collapseBlankLines(list.preamble.trimEnd().split("\n")).join("\n") + "\n\n" : "";
    return `${list.frontmatter}# ${listTitle(list.name)}\n\n${pre}` + serializeTaskSection(list.tasks, list.texts);
  }

  // @tg: implements:: [[openspec:task-operations#Undo]]
  // @tg: implements:: [[openspec:task-operations#Undo of keyboard moves]]
  // @tg: implements:: [[openspec:activity-log#Logging changes]]
  private pushUndo(label: string, lists: ListInfo[], change?: Change | LogDraft): UndoEntry {
    this.changes++;
    const draft = change && ("hits" in change ? this.draftAfter(change) : () => change);
    const logged = (undo: UndoEntry) => {
      // Operations change the tasks right after this call and before their first `await`, so then the change is made
      if (draft) void Promise.resolve().then(() => this.log(draft(), undo));
      return undo;
    };
    const unique = [...new Set(lists)];
    const group = this.undoGroup;
    const top = this.undoStack[this.undoStack.length - 1];
    if (group && top?.group === group) {
      // The same run of changes: the step keeps the snapshots taken before its first change and gains the files
      // the later changes touch
      const fresh = unique.filter((l) => !top.snapshots.some((s) => s.path === l.path));
      top.snapshots.push(...fresh.map((l) => ({ path: l.path, name: l.name, content: l.pending ?? l.source ?? this.formatListFile(l) })));
      for (const l of fresh) this.unsavedUndo.set(l.path, [...(this.unsavedUndo.get(l.path) ?? []), top]);
      return logged(top);
    }
    const snapshots = unique.map((l) => ({
      path: l.path,
      name: l.name,
      // The file as it is, not as the plugin would write it, so text edited by hand comes back unchanged;
      // with a save still queued, the text that save writes
      content: l.pending ?? l.source ?? this.formatListFile(l),
    }));
    const entry: UndoEntry = group ? { label, snapshots, group } : { label, snapshots };
    this.addUndoStep(entry);
    for (const l of unique) this.unsavedUndo.set(l.path, [...(this.unsavedUndo.get(l.path) ?? []), entry]);
    return logged(entry);
  }

  private addUndoStep(entry: UndoEntry) {
    this.undoStack.push(entry);
    if (this.undoStack.length > 30) this.undoStack.shift();
  }

  /** Remember the tasks as they are now; the function returned describes the change made to them since */
  private draftAfter({ kind, hits, fields = {}, counted = false, added = false }: Change): () => LogDraft {
    const before = hits.map((h) => ({ ...h.task }));
    return () => {
      const lists = hits.map((h) => this.find(h.task.id)?.list ?? h.list);
      let rows = hits.map((h, i) => ({ from: added ? lists[i] : h.list, to: lists[i], before: added ? h.task : before[i], task: h.task }));
      // Tasks of a selection that were in the target list already only changed their place
      if (kind === "move" && rows.some((x) => x.from !== x.to)) rows = rows.filter((x) => x.from !== x.to);
      const single = rows.length === 1 && !counted;
      const tasks = rows.map((x) => ({ title: x.task.title, fields: changedFields(kind, x.from, x.to, x.before, x.task, single) }));
      if (single) return { kind, title: tasks[0].title, count: null, fields: { ...tasks[0].fields, ...fields }, tasks: [] };
      // The list or date all of them went to stands in the entry
      const to = tasks[0]?.fields.to;
      for (const t of tasks) delete t.fields.to;
      return { kind, title: null, count: tasks.length, fields: to === undefined ? fields : { to, ...fields }, tasks };
    };
  }

  /** Take back the undo step just recorded for a change that turned out to change nothing */
  private discardUndo(entry: UndoEntry) {
    if (this.undoStack[this.undoStack.length - 1] === entry) this.undoStack.pop();
    for (const [path, entries] of this.unsavedUndo) {
      const rest = entries.filter((e) => e !== entry);
      if (rest.length) this.unsavedUndo.set(path, rest);
      else this.unsavedUndo.delete(path);
    }
  }

  /**
   * Add an entry to the activity log for a change just made (and remember it in the change's undo step). The change
   * never waits for the log or fails with it; a failed write is reported once per session (`"log-failed"`).
   * Every `pushUndo` needs this call or a `change`; `test/features/history/history.test.ts` checks that none has neither
   */
  // @tg: implements:: [[openspec:activity-log#Logging changes]]
  private log(draft: LogDraft, undo?: UndoEntry) {
    if (undo) {
      if (JSON.stringify(undo.lastLog) === JSON.stringify(draft)) return;
      undo.log ??= draft;
      undo.lastLog = draft;
    }
    void this.activity.append(draft).catch(() => {
      if (this.activity.failureReported) return;
      this.activity.failureReported = true;
      this.trigger("log-failed");
    });
  }

  /** Resolves once the writes to the activity log and the deleted tasks file started so far are done */
  async whenHistorySaved(): Promise<void> {
    await this.activity.file.settled();
    await this.deleted.file.settled();
  }

  /** A batch entry for `hits`: `fields` for the entry, `taskFields` for each task */
  private batchDraft(kind: string, hits: TaskHit[], fields: Record<string, string>, taskFields: (h: TaskHit) => Record<string, string>): LogDraft {
    return { kind, title: null, count: hits.length, fields, tasks: hits.map((h) => ({ title: h.task.title, fields: taskFields(h) })) };
  }

  // @tg: implements:: [[openspec:task-operations#Undo]] {reviewed: "fp:56cf56eaf362"}
  async undo(): Promise<string | null> {
    this.releaseHolds();
    // A failed save may still take back steps
    await this.whenSaved();
    const entry = this.undoStack.pop();
    if (!entry) return null;
    // A change after the undo starts a step of its own, even when it continues the run of the step before
    const below = this.undoStack[this.undoStack.length - 1];
    if (below) delete below.group;
    try {
      await this.writes.track(async () => {
        if (isDeletion(entry)) await this.bringBackLists(entry);
        else await this.writeSnapshots(entry.snapshots);
        await this.readLists();
      });
    } catch (err) {
      // The step holds what could not be written: keep it, so it can be tried again
      this.undoStack.push(entry);
      const changed = changedFile(err);
      if (changed !== null) this.forgetUndo(changed);
      await this.readLists();
      this.trigger("update");
      this.trigger("undo-failed", entry.label);
      return null;
    }
    this.trigger("undone");
    for (const hook of entry.onUndo ?? []) await hook().catch(() => {});
    if (entry.log) {
      const { kind, title, count, fields } = entry.log;
      const renamed = [...(entry.backAs ?? [])];
      const names = { list: renamed.map(([, as]) => as).join(", ") };
      const kept = renamed.length && kind === "delete-list" ? names : pickFields(fields, ["list", "to", "parent", "goal"]);
      // For a folder the entry lists them, so that the log can still be followed from their old names
      const tasks = kind === "delete-folder" ? renamed.map(([name, as]) => ({ title: name, fields: { list: as } })) : [];
      this.log({ kind: "undo", title, count, fields: { of: kind, ...kept }, tasks });
      if (renamed.length) entry.label = phraseOf(kind, title, count, names);
    }
    this.trigger("update");
    return entry.label;
  }

  /** Write the files of an undo step as they were before it */
  private async writeSnapshots(snapshots: UndoEntry["snapshots"]) {
    const { vault } = this.app;
    const changes: { file: TFile; before: string; text: string }[] = [];
    for (const snap of snapshots) {
      this.markSelfWrite(snap.path);
      const file = vault.getAbstractFileByPath(snap.path);
      if (!(file instanceof TFile)) await this.createFile(snap.path, snap.content);
      else if (checksWrites(vault)) changes.push({ file, before: this.knownText(snap.path) ?? (await vault.read(file)), text: snap.content });
      else await vault.modify(file, snap.content);
    }
    await replaceTexts(vault, changes);
  }

  /** The text of a list file or goal note as last read or written */
  private knownText(path: string): string | undefined {
    return (this.lists.find((l) => l.path === path) ?? this.goals.find((g) => g.path === path))?.source;
  }

  /**
   * Another program changed the file. The change is read even right after the app's own write, which would otherwise pass
   * for it, and the undo steps of the file go. For hosts that can tell such changes from the app's own; Obsidian can't
   */
  // @tg: implements:: [[decisions#Outside changes end the undo steps of a file]]
  changedOutside(path: string) {
    this.selfWriteTimestamps.delete(normalizePath(path));
    this.forgetUndo(path);
  }

  /**
   * Another program changed the file: undoing a step would write over that, so the steps that touch the file go. So do
   * older steps on the other files of those steps, as undoing them would take back only a part of a step that is gone,
   * such as a task moved between two lists. `steps`: only these, and no newer ones
   */
  // @tg: implements:: [[decisions#Outside changes end the undo steps of a file]]
  forgetUndo(path: string, steps: readonly UndoStep[] = this.undoStack) {
    const touched = new Set([path]);
    const before = this.undoStack.length;
    for (const entry of [...this.undoStack].reverse()) {
      if (!steps.includes(entry)) continue;
      // The list's file is gone: what has its path now is another file, which undoing leaves alone
      if (isDeletion(entry) || !entry.snapshots.some((s) => touched.has(s.path))) continue;
      for (const s of entry.snapshots) touched.add(s.path);
      this.undoStack = this.undoStack.filter((e) => e !== entry);
      this.discardUndo(entry);
    }
    if (this.undoStack.length !== before) this.trigger("update");
  }

  /**
   * Undo the deletion of a list or of a folder of lists. The lists come back in the reverse order, so that each finds the
   * neighbors it had. If one can't be written, the step is left with that list and those still missing
   */
  // @tg: implements:: [[openspec:task-lists#Undoing a list deletion]]
  // @tg: implements:: [[openspec:task-lists#Undoing a folder deletion]]
  private async bringBackLists(entry: UndoEntry) {
    try {
      for (let snap = entry.snapshots.at(-1); snap; snap = entry.snapshots.at(-1)) {
        const as = await this.bringBackList(snap, entry.snapshots.slice(0, -1).map((s) => s.path));
        entry.snapshots.pop();
        if (as !== null) entry.backAs = new Map([[snap.name, as], ...(entry.backAs ?? [])]);
      }
    } finally {
      // A file that is back stays so if this fails. The settings are then saved with the next change
      await this.saveSettings().catch(() => {});
    }
  }

  /**
   * Write the file of a deleted list again and put its color, icon, place in the order and pin back into the
   * settings. If another file has its path by now, it gets a free name (`Old 2`), none of `reserved`, and that file is
   * left alone; the earlier undo steps of the list then follow it there. Returns that name, or null if the list kept its own.
   */
  // @tg: implements:: [[openspec:task-lists#Undoing a list deletion]]
  private async bringBackList({ path: oldPath, name, content, deleted = {} }: UndoSnapshot, reserved: string[]): Promise<string | null> {
    const path = freePath(oldPath, [...this.app.vault.getMarkdownFiles().map((f) => f.path), ...reserved]);
    const as = path.slice(oldPath.length - `${name}.md`.length, -".md".length);
    const renamed = path !== oldPath;
    this.markSelfWrite(path);
    await this.createFile(path, renamed ? withHeading(content, as) : content);
    if (renamed) {
      for (const step of [...this.undoStack].reverse()) {
        // Below this step another list had the path
        if (step.snapshots.some((snap) => snap.deleted && snap.path === oldPath)) break;
        for (const snap of step.snapshots) if (snap.path === oldPath) Object.assign(snap, { path, name: as, content: withHeading(snap.content, as) });
      }
    }
    putBackListSettings(this.getSettings(), name, deleted, as);
    return renamed ? as : null;
  }

  /** Names of the frontmatter properties that hold a list's icon, color, default date and default tags */
  // @tg: implements:: [[openspec:settings#List property names]]
  listPropertyNames(): { icon: string; color: string; defaultDate: string; defaultTags: string; layout: string; listGrouping: string; boardGrouping: string } {
    const s = this.getSettings();
    return {
      layout: s.listLayoutField || DEFAULT_STORE_SETTINGS.listLayoutField,
      listGrouping: s.listListGroupingField || DEFAULT_STORE_SETTINGS.listListGroupingField,
      boardGrouping: s.listBoardGroupingField || DEFAULT_STORE_SETTINGS.listBoardGroupingField,
      icon: s.listIconField || DEFAULT_STORE_SETTINGS.listIconField,
      color: s.listColorField || DEFAULT_STORE_SETTINGS.listColorField,
      defaultDate: s.listDefaultDateField || DEFAULT_STORE_SETTINGS.listDefaultDateField,
      defaultTags: s.listDefaultTagsField || DEFAULT_STORE_SETTINGS.listDefaultTagsField,
    };
  }

  /** A list's defaults for new tasks, read from its file's frontmatter whatever "Store list appearance in frontmatter" says */
  // @tg: implements:: [[openspec:task-lists#List defaults in the frontmatter]]
  // @tg: implements:: [[openspec:settings#Storing the list appearance]]
  listDefaults(name: string): ListDefaults {
    const list = this.lists.find((l) => l.name === name);
    if (!list) return { date: null, tags: [] };
    const props = parseFrontmatter(list.frontmatter);
    const keys = this.listPropertyNames();
    return { date: parseDefaultDate(props[keys.defaultDate]), tags: parseDefaultTags(props[keys.defaultTags]) };
  }

  /** Whether list colors and icons are read from and written to the list files' frontmatter (setting "Store list appearance in frontmatter") */
  // @tg: implements:: [[openspec:settings#Storing the list appearance]]
  appearanceInFrontmatter(): boolean {
    return this.getSettings().storeListAppearanceInFrontmatter === true;
  }

  /** Whether saves of a list file set its list figures (setting "Write list figures to frontmatter") */
  listFiguresOn(): boolean {
    return this.getSettings().listFiguresInFrontmatter === true;
  }

  /** The lists that have a file (not the placeholder inbox) */
  listsWithFiles(): ListInfo[] {
    return this.lists.filter((l) => l.source !== undefined);
  }

  /** How many list files have at least one list figure in their frontmatter */
  countListsWithFigures(): number {
    return this.listsWithFiles().filter((l) => LIST_FIGURE_NAMES.some((name) => name in parseFrontmatter(l.frontmatter))).length;
  }

  /** Set the current list figures in every list file; returns the number of files written (see `rewriteFrontmatters`) */
  // @tg: implements:: [[openspec:list-figures#Figures in all lists]]
  async updateAllListFigures(): Promise<number> {
    return this.rewriteFrontmatters((l, fm) => setFrontmatterProps(fm, listFigures(l.tasks)));
  }

  /** Remove the list figures from every list file, and a frontmatter block left empty; returns the number of files written */
  // @tg: implements:: [[openspec:list-figures#Figures in all lists]]
  async removeAllListFigures(): Promise<number> {
    return this.rewriteFrontmatters((_l, fm) => removeFrontmatterProps(fm, LIST_FIGURE_NAMES));
  }

  /**
   * Change the frontmatter of every list file as `edit` returns it, in the file's text as last read or written: the rest
   * of the file stays byte for byte, also task lines a save would write differently. Unchanged files are not written.
   * Outside the undo history. Returns the number of files written.
   */
  private async rewriteFrontmatters(edit: (list: ListInfo, frontmatter: string) => string): Promise<number> {
    this.releaseHolds();
    await this.whenSaved();
    let count = 0;
    await this.writes.track(async () => {
      for (const list of this.listsWithFiles()) {
        const source = list.source!;
        const { frontmatter, body } = splitFrontmatter(source);
        const next = edit(list, frontmatter);
        if (next === frontmatter) continue;
        const text = next + body;
        const file = this.app.vault.getAbstractFileByPath(list.path);
        if (!(file instanceof TFile)) continue;
        let changed = false;
        this.markSelfWrite(list.path);
        await this.app.vault.process(file, (data) => {
          if (data !== source) {
            changed = true;
            return data;
          }
          return text;
        });
        // Changed outside the plugin and not read yet: left alone, the re-read that follows picks it up
        if (changed) continue;
        list.frontmatter = next;
        list.source = text;
        count++;
      }
    });
    return count;
  }

  /** A top-level frontmatter property of a list file; undefined while the appearance is kept in the settings only */
  private listProperty(name: string, key: string): unknown {
    if (!this.appearanceInFrontmatter()) return undefined;
    const list = this.lists.find((l) => l.name === name);
    return list ? parseFrontmatter(list.frontmatter)[key] : undefined;
  }

  /**
   * A list's layout and the grouping of its List and Board layouts: from its file's frontmatter while "Store list
   * appearance in frontmatter" is on, else from the settings. A missing or invalid value is the layout List, grouped by
   * list, and the layout Board, grouped by status
   */
  // @tg: implements:: [[openspec:list-boards#Storing layout and grouping]]
  // @tg: implements:: [[openspec:task-lists#Layout and grouping in the frontmatter]]
  listLayoutOf(name: string): Required<ListLayoutChoice> {
    let layout: unknown, listGrouping: unknown, boardGrouping: unknown;
    if (this.appearanceInFrontmatter()) {
      const keys = this.listPropertyNames();
      layout = this.listProperty(name, keys.layout);
      listGrouping = this.listProperty(name, keys.listGrouping);
      boardGrouping = this.listProperty(name, keys.boardGrouping);
    } else {
      const saved = this.getSettings().listLayouts?.[name];
      layout = saved?.layout;
      listGrouping = saved?.listGrouping;
      boardGrouping = saved?.boardGrouping;
    }
    const word = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : "");
    const l = word(layout);
    return {
      layout: l === "board" || l === "matrix" ? l : "list",
      listGrouping: word(listGrouping) === "status" ? "status" : "list",
      boardGrouping: word(boardGrouping) === "list" ? "list" : "status",
    };
  }

  /**
   * Switch a list's layout or the grouping of one of its layouts: written to the list file's frontmatter at once (the
   * rest of it stays) while "Store list appearance in frontmatter" is on, else kept in the settings
   */
  // @tg: implements:: [[openspec:list-boards#Storing layout and grouping]]
  // @tg: implements:: [[openspec:task-lists#Layout and grouping in the frontmatter]]
  async setListLayout(name: string, change: ListLayoutChoice) {
    this.releaseHolds();
    const list = this.list(name);
    if (!list) return;
    if (this.appearanceInFrontmatter()) {
      const keys = this.listPropertyNames();
      const props: [string, string][] = [];
      if (change.layout) props.push([keys.layout, change.layout]);
      if (change.listGrouping) props.push([keys.listGrouping, change.listGrouping]);
      if (change.boardGrouping) props.push([keys.boardGrouping, change.boardGrouping]);
      const frontmatter = setFrontmatterProps(list.frontmatter, props);
      if (frontmatter === list.frontmatter) return;
      list.frontmatter = frontmatter;
      await this.persist(list);
      return;
    }
    const s = this.getSettings();
    s.listLayouts = { ...(s.listLayouts || {}), [name]: { ...(s.listLayouts?.[name] || {}), ...change } };
    await this.saveSettings();
    this.trigger("update");
  }

  /** A list's color: from its file's frontmatter, then the settings; a list with neither gets the first unused theme color, saved in the settings */
  // @tg: implements:: [[openspec:task-lists#List color and icon]]
  // @tg: implements:: [[openspec:task-lists#List appearance in the frontmatter]]
  colorOf(name: string): string {
    const fromFile = listColorValue(this.listProperty(name, this.listPropertyNames().color));
    if (fromFile) return fromFile;
    const s = this.getSettings();
    if (!s.listColors) s.listColors = {};
    if (!s.listColors[name]) {
      const key = this.listPropertyNames().color;
      const used = new Set(Object.values(s.listColors));
      for (const l of this.appearanceInFrontmatter() ? this.lists : []) {
        const c = listColorValue(parseFrontmatter(l.frontmatter)[key]);
        if (c) used.add(c);
      }
      s.listColors[name] = PALETTE.find((c) => !used.has(c)) || PALETTE[Object.keys(s.listColors).length % PALETTE.length];
      void this.saveSettings();
    }
    return s.listColors[name];
  }

  // @tg: implements:: [[openspec:task-lists#List color and icon]]
  // @tg: implements:: [[openspec:task-lists#List appearance in the frontmatter]]
  iconOf(name: string): string {
    const fromFile = this.listProperty(name, this.listPropertyNames().icon);
    if (typeof fromFile === "string") {
      const id = fromFile.trim().toLowerCase();
      if (LIST_ICONS.some((ic) => ic.id === id)) return id;
    }
    const s = this.getSettings();
    if (s.listIcons && s.listIcons[name]) return s.listIcons[name];
    return defaultListIcon(name);
  }

  /**
   * Save what was changed in the list dialog; a value left out is not written. A color or icon goes into the list
   * file's frontmatter, dropping the list's entry for it from the settings, or, with "Store list appearance in
   * frontmatter" off, into the settings only. Defaults for new tasks always go into the file; null or no tags remove
   * the property, with the lines of a block-style list.
   */
  // @tg: implements:: [[openspec:task-lists#Writing the list appearance]]
  // @tg: implements:: [[openspec:task-lists#Writing the list defaults]]
  // @tg: implements:: [[openspec:settings#Storing the list appearance]]
  async saveListProperties(name: string, changes: ListPropertyChanges) {
    this.releaseHolds();
    const list = this.list(name);
    if (!list) return;
    const keys = this.listPropertyNames();
    const s = this.getSettings();
    const props: [string, string][] = [];
    let settingsChanged = false;
    if (this.appearanceInFrontmatter()) {
      if (changes.icon !== undefined) {
        props.push([keys.icon, yamlScalar(changes.icon)]);
        if (s.listIcons?.[name]) {
          delete s.listIcons[name];
          settingsChanged = true;
        }
      }
      if (changes.color !== undefined) {
        props.push([keys.color, yamlScalar(changes.color)]);
        if (s.listColors?.[name]) {
          delete s.listColors[name];
          settingsChanged = true;
        }
      }
    } else {
      if (changes.color !== undefined) {
        s.listColors = { ...(s.listColors || {}), [name]: changes.color };
        settingsChanged = true;
      }
      if (changes.icon !== undefined) {
        s.listIcons = { ...(s.listIcons || {}), [name]: changes.icon };
        settingsChanged = true;
      }
    }
    if (settingsChanged) await this.saveSettings();
    let frontmatter = props.length ? setFrontmatterProps(list.frontmatter, props) : list.frontmatter;
    // A default is replaced or removed together with the lines of a block-style list
    const setDefault = (key: string, value: string | null) => (frontmatter = replaceFrontmatterProp(frontmatter, [key], value === null ? null : [`${key}: ${value}`]));
    if (changes.defaultDate !== undefined) setDefault(keys.defaultDate, parseDefaultDate(changes.defaultDate));
    if (changes.defaultTags !== undefined) {
      const tags = mergeTags([], changes.defaultTags);
      setDefault(keys.defaultTags, tags.length ? formatDefaultTags(tags) : null);
    }
    if (frontmatter !== list.frontmatter) {
      list.frontmatter = frontmatter;
      await this.persist(list);
    } else if (settingsChanged) {
      this.trigger("update");
    }
  }

  isListPinned(name: string): boolean {
    return (this.getSettings().pinnedLists || []).includes(name);
  }

  isTagPinned(tag: string): boolean {
    return hasTag(this.getSettings().pinnedTags, tag);
  }

  /** The pinned tags still in use, each once whatever its case, with the numbers of `all` (see `allTags`) */
  // @tg: implements:: [[openspec:sidebar#My favorites]]
  favoriteTags(all = this.allTags()): { tag: string; count: number }[] {
    const byKey = new Map(all.map((t) => [tagKey(t.tag), t]));
    return mergeTags([], this.getSettings().pinnedTags || []).flatMap((tag) => byKey.get(tagKey(tag)) ?? []);
  }

  /** Number of entries actually shown in "My favorites": pinned lists that still exist and pinned tags still in use */
  favoritesCount(): number {
    const s = this.getSettings();
    return (
      (s.pinnedLists || []).filter((n) => this.lists.some((l) => l.name === n)).length +
      this.favoriteTags().length
    );
  }

  /** When pinning the first entry, automatically expand "My favorites" if it is collapsed and empty, so the newly pinned entry is visible */
  private expandEmptyFavorites() {
    const s = this.getSettings();
    if (!s.collapsedRailGroups?.favorites || this.favoritesCount() > 0) return;
    s.collapsedRailGroups = { ...DEFAULT_STORE_SETTINGS.collapsedRailGroups, ...s.collapsedRailGroups, favorites: false };
  }

  /** Pin / unpin a list to the sidebar's "My favorites" */
  // @tg: implements:: [[openspec:task-lists#Pinning to favorites]]
  async setListPinned(name: string, pinned: boolean) {
    const s = this.getSettings();
    if (pinned) this.expandEmptyFavorites();
    const rest = (s.pinnedLists || []).filter((n) => n !== name);
    s.pinnedLists = pinned ? [...rest, name] : rest;
    this.trigger("pinned", { kind: "list", name, pinned } satisfies PinChange);
    await this.saveSettings();
    this.trigger("update");
  }

  /** Pin / unpin a tag to the sidebar's "My favorites" */
  // @tg: implements:: [[openspec:task-lists#Pinning to favorites]]
  async setTagPinned(tag: string, pinned: boolean) {
    const s = this.getSettings();
    if (pinned) this.expandEmptyFavorites();
    const rest = (s.pinnedTags || []).filter((t) => !sameTag(t, tag));
    s.pinnedTags = pinned ? [...rest, tag] : rest;
    this.trigger("pinned", { kind: "tag", name: tag, pinned } satisfies PinChange);
    await this.saveSettings();
    this.trigger("update");
  }

  /** Put a list or tag of "My favorites" in the place of another one of its kind: after it when moved down, before it when moved up */
  // @tg: implements:: [[openspec:sidebar#Reordering favorites]]
  async reorderFavorite(kind: "list" | "tag", from: string, to: string) {
    const s = this.getSettings();
    const key = kind === "list" ? "pinnedLists" : "pinnedTags";
    // A tag pinned in two spellings is one entry, so only its first one keeps a place
    const names = kind === "list" ? [...(s.pinnedLists || [])] : mergeTags([], s.pinnedTags || []);
    const at = (name: string) => names.findIndex((n) => (kind === "list" ? n === name : sameTag(n, name)));
    const fromIdx = at(from);
    const toIdx = at(to);
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    names.splice(toIdx, 0, ...names.splice(fromIdx, 1));
    s[key] = names;
    await this.saveSettings();
    this.trigger("update");
  }

  // @tg: implements:: [[openspec:task-lists#List order]]
  private sortLists(entries: ListFile[]): ListFile[] {
    const order = this.getSettings().listOrder || [];
    const idx = (n: string) => {
      const i = order.indexOf(n);
      return i < 0 ? 1000 : i;
    };
    return [...entries].sort((a, b) => idx(a.name) - idx(b.name) || a.name.localeCompare(b.name, "zh"));
  }

  /**
   * List files: Markdown files under the list folder; with recursion enabled this includes all subfolders (but skips memo folders nested inside).
   * The list name is the path relative to the list folder (without .md), so lists in subfolders carry the path, e.g. "Work/Projects".
   */
  // @tg: implements:: [[openspec:task-lists#List discovery]]
  // @tg: implements:: [[openspec:task-lists#Focus log file is not a list]]
  // @tg: implements:: [[openspec:task-lists#Template files are not lists]]
  private listFiles(): ListFile[] {
    const folder = this.folder;
    const memo = this.memoFolder;
    const goal = this.goalFolder;
    const template = this.templateFolder;
    const skipMemo = memo !== folder && isInFolder(memo, folder);
    const skipGoal = goal !== folder && isInFolder(goal, folder);
    const skipTemplate = template !== folder && isInFolder(template, folder);
    const focusLog = this.focusLogPath;
    const history = this.historyPaths();
    const files = this.app.vault.getMarkdownFiles().filter((f) => {
      return (
        isInFolder(f.path, folder) &&
        !(skipMemo && isInFolder(f.path, memo)) &&
        !(skipGoal && isInFolder(f.path, goal)) &&
        !(skipTemplate && isInFolder(f.path, template)) &&
        f.path !== focusLog &&
        !history.has(f.path)
      );
    });
    const prefix = isRootFolder(folder) ? "" : folder + "/";
    return files.map((file) => ({ file, name: file.path.slice(prefix.length).replace(/\.md$/i, "") }));
  }

  /**
   * Normalize a user-entered list name into a valid list name and its file path.
   * With recursion enabled, "/" can specify subfolders (e.g. "Work/Projects"); otherwise "/" is replaced with "_" like other illegal characters.
   */
  private listTarget(input: string): { name: string; path: string } | null {
    const name = cleanListName(input);
    return name ? { name, path: normalizePath(`${this.folder}/${name}.md`) } : null;
  }

  /** Memo files: Markdown files under the memo folder (at any depth), skipping list folders nested inside */
  // @tg: implements:: [[openspec:memos#Memo files and categories]]
  // @tg: implements:: [[openspec:memos#Goal notes are not memos]]
  // @tg: implements:: [[openspec:task-lists#Template files are not lists]]
  memoFiles(): TFile[] {
    const memo = this.memoFolder;
    const skip = [this.folder, this.goalFolder, this.templateFolder].filter((f) => f !== memo && isInFolder(f, memo));
    const history = this.historyPaths();
    return this.app.vault.getMarkdownFiles().filter((f) => isInFolder(f.path, memo) && !skip.some((x) => isInFolder(f.path, x)) && !history.has(f.path));
  }

  /** The deleted tasks file and the activity log, which are neither lists nor memos wherever they are */
  // @tg: implements:: [[openspec:recently-deleted#Deleted tasks file]]
  // @tg: implements:: [[openspec:activity-log#Activity log file]]
  historyPaths(): Set<string> {
    return new Set([normalizePath(this.deleted.path), normalizePath(this.activity.path)]);
  }

  /** Goal notes: Markdown files under the goal folder (at any depth), skipping task and memo folders nested inside */
  // @tg: implements:: [[openspec:goals#Goal notes]]
  // @tg: implements:: [[openspec:task-lists#Goal notes are not lists]]
  // @tg: implements:: [[openspec:task-lists#Template files are not lists]]
  goalFiles(): TFile[] {
    const goal = this.goalFolder;
    const skip = [this.folder, this.memoFolder, this.templateFolder].filter((f) => f !== goal && isInFolder(f, goal));
    return this.app.vault.getMarkdownFiles().filter((f) => isInFolder(f.path, goal) && !skip.some((x) => isInFolder(f.path, x)));
  }

  /**
   * The files of one kind of template: the Markdown files in its subfolder of the template folder (at any depth),
   * skipping the task, memo and goal folders when they lie inside it; with each its name, the path relative to the
   * subfolder without `.md`. Sorted by name; read from the vault on every call.
   */
  // @tg: implements:: [[openspec:templates#Template files]]
  // @tg: implements:: [[openspec:task-lists#Template files are not lists]]
  templateFiles(kind: "task" | "list"): { name: string; file: TFile }[] {
    const sub = this.templateSubfolder(kind);
    const template = this.templateFolder;
    const skip = [this.folder, this.memoFolder, this.goalFolder].filter((f) => f !== template && isInFolder(f, template));
    const prefix = isRootFolder(sub) ? "" : sub + "/";
    return this.app.vault
      .getMarkdownFiles()
      .filter((f) => isInFolder(f.path, sub) && !skip.some((x) => isInFolder(f.path, x)))
      .map((file) => ({ name: file.path.slice(prefix.length).replace(/\.md$/i, ""), file }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /** The folder of task templates or of list templates */
  templateSubfolder(kind: "task" | "list"): string {
    const s = this.getSettings();
    const name = kind === "task" ? s.templateTaskFolderName || DEFAULT_STORE_SETTINGS.templateTaskFolderName : s.templateListFolderName || DEFAULT_STORE_SETTINGS.templateListFolderName;
    return normalizePath(isRootFolder(this.templateFolder) ? name : `${this.templateFolder}/${name}`);
  }

  /**
   * Create the template `name` (cleaned like a list name) of `kind` with this content, and its folders. Returns its
   * name, "exists" if a template of that name exists (nothing is written), or null for a name that is empty once cleaned
   */
  // @tg: implements:: [[openspec:templates#Saving a task as a template]]
  // @tg: implements:: [[openspec:templates#Saving a list as a template]]
  // @tg: implements:: [[openspec:settings#Template folder setting]]
  async createTemplate(kind: "task" | "list", name: string, content: (name: string) => string): Promise<string | "exists" | null> {
    const clean = cleanListName(name);
    if (!clean) return null;
    const path = normalizePath(`${this.templateSubfolder(kind)}/${clean}.md`);
    if (this.app.vault.getAbstractFileByPath(path)) return "exists";
    // Inside the task folder the new file is no list: nothing needs to be read again
    this.markSelfWrite(path);
    await this.createFile(path, content(clean));
    return clean;
  }

  // @tg: implements:: [[openspec:task-lists#List order]]
  async moveList(name: string, delta: number) {
    const s = this.getSettings();
    const names = this.sortLists(this.listFiles()).map((e) => e.name);
    const orig = names.indexOf(name);
    if (orig < 0) return;
    const target = Math.max(0, Math.min(names.length - 1, orig + delta));
    if (target === orig) return;
    names.splice(orig, 1);
    names.splice(target, 0, name);
    s.listOrder = names;
    await this.saveSettings();
    await this.load();
    this.trigger("update");
  }

  // @tg: implements:: [[openspec:task-lists#List order]]
  async reorderList(fromName: string, toName: string) {
    if (fromName === toName) return;
    const s = this.getSettings();
    const names = this.sortLists(this.listFiles()).map((e) => e.name);
    const fromIdx = names.indexOf(fromName);
    const toIdx = names.indexOf(toName);
    if (fromIdx < 0 || toIdx < 0) return;
    names.splice(fromIdx, 1);
    names.splice(toIdx, 0, fromName);
    s.listOrder = names;
    await this.saveSettings();
    await this.load();
    this.trigger("update");
  }

  get folder(): string {
    const path = normalizePath(this.getSettings().folder || DEFAULT_STORE_SETTINGS.folder);
    return isRootFolder(path) ? ROOT_FOLDER : path;
  }

  get memoFolder(): string {
    const path = normalizePath(this.getSettings().memoFolder || DEFAULT_STORE_SETTINGS.memoFolder);
    return isRootFolder(path) ? ROOT_FOLDER : path;
  }

  // @tg: implements:: [[openspec:settings#Goal folder setting]]
  get goalFolder(): string {
    const path = normalizePath(this.getSettings().goalFolder || DEFAULT_STORE_SETTINGS.goalFolder);
    return isRootFolder(path) ? ROOT_FOLDER : path;
  }

  // @tg: implements:: [[openspec:settings#Template folder setting]]
  get templateFolder(): string {
    const path = normalizePath(this.getSettings().templateFolder || DEFAULT_STORE_SETTINGS.templateFolder);
    return isRootFolder(path) ? ROOT_FOLDER : path;
  }

  /** The names of the goal properties and state words, as configured (defaults for any missing) */
  goalNames(): GoalNames {
    const saved: Partial<GoalNames> = this.getSettings().goalNames || {};
    const out = { ...DEFAULT_STORE_SETTINGS.goalNames };
    for (const k of Object.keys(out) as (keyof GoalNames)[]) if (saved[k]) out[k] = saved[k];
    return out;
  }

  /** Create the file's folder (e.g. the list folder) if missing, so folders only appear once content is actually written */
  private async ensureParentFolder(path: string) {
    const dir = parentFolder(path);
    if (dir && !this.app.vault.getAbstractFileByPath(dir)) {
      await this.app.vault.createFolder(dir).catch(() => {});
    }
  }

  private async createFile(path: string, content: string): Promise<TFile> {
    return this.writes.track(async () => {
      await this.ensureParentFolder(path);
      return this.app.vault.create(path, content);
    });
  }

  // @tg: implements:: [[openspec:localization#Language-dependent defaults]] {reviewed: "fp:d905558d59df"}
  // @tg: implements:: [[openspec:task-lists#Placeholder inbox]] {reviewed: "fp:d905558d59df"}
  async load() {
    this.releaseHolds();
    // Queued saves first: reading before them would drop their changes from memory
    await this.whenSaved();
    await this.readLists();
    await this.readFocusLog();
  }

  // ---------- Focus log and spent time ----------

  /** Vault path of the focus log (the setting, with `.md`) */
  get focusLogPath(): string {
    return normalizePath(this.getSettings().focusLogFile || DEFAULT_STORE_SETTINGS.focusLogFile);
  }

  /** Read the sessions of the focus log; none if the file does not exist */
  // @tg: implements:: [[openspec:focus-timer#Focus log]] {confidence: partial}
  async readFocusLog() {
    const file = this.app.vault.getAbstractFileByPath(this.focusLogPath);
    let text = "";
    if (file instanceof TFile) {
      try {
        text = await this.app.vault.read(file);
      } catch {
        text = "";
      }
    }
    this.focusEntries = parseFocusLog(text);
  }

  /** Append the line of a session to the focus log, creating the file with its heading if needed */
  // @tg: implements:: [[openspec:focus-timer#Focus log]] {confidence: partial}
  async appendFocusLog(record: FocusLogRecord) {
    const line = formatFocusLogLine(record);
    const path = this.focusLogPath;
    await this.writes.track(async () => {
      this.markSelfWrite(path);
      const file = this.app.vault.getAbstractFileByPath(path);
      if (file instanceof TFile) {
        await this.app.vault.process(file, (data) => appendFocusLogLine(data, line, tr("focus.logHeading")));
      } else {
        await this.createFile(path, appendFocusLogLine(null, line, tr("focus.logHeading")));
      }
    });
    await this.readFocusLog();
    this.trigger("update");
  }

  /** The top-level task of a task in a list (the task itself if it is one) */
  topLevelOf(list: ListInfo, task: TaskNode): TaskNode {
    return list.tasks.find((top) => top === task || !!findTask(top.children, task.id)) ?? task;
  }

  /** A reference to a task for the focus timer */
  refOf(list: ListInfo, task: TaskNode): TaskRef {
    const top = this.topLevelOf(list, task);
    return {
      id: task.id,
      list: list.name,
      title: task.title,
      due: task.due,
      createdAt: task.createdAt,
      blockId: task.blockId,
      tags: mergeTags(top.tags || [], task.tags || []),
      parentTitle: top === task ? null : top.title,
      status: task.status,
    };
  }

  /**
   * Find the task of a reference: by its in-memory id, else by its block id, else by its list, title, date and
   * created date. Null if none matches.
   */
  // @tg: implements:: [[openspec:focus-timer#Finding the focused task]]
  // @tg: implements:: [[decisions#Timer finds its task by content]]
  findByRef(ref: TaskRef): TaskHit | null {
    if (ref.id) {
      const hit = this.find(ref.id);
      if (hit) return hit;
    }
    if (ref.blockId) {
      for (const l of this.lists) {
        let found: TaskNode | null = null;
        walkTasks(l.tasks, (t) => {
          if (!found && t.blockId === ref.blockId) found = t;
        });
        if (found) return { list: l, task: found };
      }
    }
    const list = this.list(ref.list);
    if (!list) return null;
    let found: TaskNode | null = null;
    walkTasks(list.tasks, (t) => {
      if (!found && t.title === ref.title && (t.due || null) === ref.due && (t.createdAt || null) === ref.createdAt) found = t;
    });
    return found ? { list, task: found } : null;
  }

  /**
   * Add focused minutes to a task's spent time: read the lists again first (another device may have changed the file
   * since it was read), find the task and save, as one undo step. Returns the task, or null if it was not found.
   */
  // @tg: implements:: [[openspec:focus-timer#Recording spent time]]
  // @tg: implements:: [[decisions#Spent time written once, after a fresh read]]
  async addSpent(ref: TaskRef, minutes: number): Promise<TaskHit | null> {
    this.releaseHolds();
    await this.whenSaved();
    await this.readLists();
    const hit = this.findByRef(ref);
    if (!hit) {
      this.trigger("update");
      return null;
    }
    this.pushUndo(tr("undo.recordFocus", { title: hit.task.title }), [hit.list], { kind: "record-focus", hits: [hit], fields: { time: formatDuration(minutes) } });
    hit.task.spent = (hit.task.spent || 0) + minutes;
    await this.persist(hit.list);
    return hit;
  }

  /** Read every list file into memory, keeping the ids of tasks that are still there */
  private async readLists() {
    this.releaseHolds();
    const files = this.sortLists(this.listFiles());
    const oldIdBySig = new Map<string, string>();
    for (const l of this.lists) {
      walkTasks(l.tasks, (t) => {
        const sig = `${l.name}|${t.title}|${t.due || ""}|${t.status}`;
        if (!oldIdBySig.has(sig)) oldIdBySig.set(sig, t.id);
      });
    }

    const lists: ListInfo[] = [];
    for (const { file: f, name } of files) {
      let text = "";
      try {
        text = await this.app.vault.read(f);
      } catch {
        continue;
      }
      const { frontmatter, preamble, taskText } = splitListFile(text);
      const { tasks, texts } = parseTaskSection(taskText);
      walkTasks(tasks, (t) => {
        const sig = `${name}|${t.title}|${t.due || ""}|${t.status}`;
        const prev = oldIdBySig.get(sig);
        if (prev) {
          t.id = prev;
          oldIdBySig.delete(sig);
        }
      });
      lists.push({ name, path: f.path, frontmatter, preamble, tasks, texts, source: text });
    }
    if (lists.length === 0) {
      // No lists yet: offer an "Inbox" not yet written to disk; the file (and list folder) is created when the first task is added
      const inboxName = tr("common.inbox");
      lists.push({ name: inboxName, path: normalizePath(`${this.folder}/${inboxName}.md`), frontmatter: "", preamble: "", tasks: [] });
    }
    // A change saved while the files were read is not in what was read: read again once it is written
    if (this.writers.size) {
      await this.whenSaved();
      return this.readLists();
    }
    const signature = (ls: ListInfo[]) => JSON.stringify(ls.map((l) => [l.name, l.path, l.source ?? null]));
    if (signature(lists) !== signature(this.lists)) this.revision++;
    this.lists = lists;
    // The dependency index knows the tasks by their objects, and these are new
    this.deps.invalidate();
    await this.readGoals();

    const realNames = new Set(lists.map((l) => l.name));
    const s = this.getSettings();
    if (s.listColors) {
      let cleaned = false;
      for (const k of Object.keys(s.listColors)) {
        if (FAKE_REPEAT_NAMES.has(k) && !realNames.has(k)) {
          delete s.listColors[k];
          cleaned = true;
        }
      }
      if (cleaned) void this.saveSettings();
    }

  }

  /** The day-off tag of the settings (without `#`), or `""` when none is set */
  dayOffTag(): string {
    return this.getSettings().dayOffTag || "";
  }

  /** Whether a top-level task is a day-off task by the current settings */
  isDayOffTask(t: TaskNode): boolean {
    return isDayOffTask(t, this.dayOffTag());
  }

  /** The days off: every day a day-off task of any list appears on */
  // @tg: implements:: [[openspec:planning-boards#Days off]]
  dayOffDates(): Set<string> {
    return dayOffDates(this.lists.flatMap((l) => l.tasks), this.dayOffTag());
  }

  // @tg: implements:: [[openspec:task-operations#Automatic postponing of overdue tasks]]
  // @tg: implements:: [[decisions#Blocked and waiting tasks keep their date]]
  // @tg: implements:: [[openspec:task-operations#Proposed times belong to their day]]
  // @tg: implements:: [[openspec:task-operations#Deadlines are never moved by rescheduling]]
  async applyAutoPostpone(): Promise<number> {
    this.releaseHolds();
    this.deps.invalidate();
    const hits = this.overdueHits().filter((h) => !this.onHold(h.task));
    if (!hits.length) return 0;
    const now = today();
    const daysOff = this.dayOffDates();
    const tasks = this.postponeToToday(hits, (due) => postponedDays(due, now, daysOff));
    this.log({ kind: "autopostpone", title: null, count: hits.length, fields: { to: now }, tasks });
    await this.saveAll(listsOf(hits));
    return hits.length;
  }

  // @tg: implements:: [[openspec:task-operations#Automatic postponing of overdue tasks]]
  async postponeAllOverdue(): Promise<number> {
    this.releaseHolds();
    const hits = this.overdueHits();
    if (!hits.length) return 0;
    const now = today();
    const affected = listsOf(hits);
    const undo = this.pushUndo(tr("undo.postponeOverdue"), affected);
    const tasks = this.postponeToToday(hits, (due) => overdueDays(due, now));
    this.log({ kind: "postpone-overdue", title: null, count: hits.length, fields: { to: now }, tasks }, undo);
    await this.saveAll(affected);
    return hits.length;
  }

  /**
   * The open tasks with a date before today, subtasks included. Shelved tasks are left out, and so are day-off tasks:
   * they mark free days and are not work, so they keep their dates
   */
  private overdueHits(): TaskHit[] {
    const now = today();
    const tag = this.dayOffTag();
    const hits: TaskHit[] = [];
    for (const list of this.lists) {
      walkTasks(list.tasks, (task, parent) => {
        if (isDueStatus(task.status) && !task.shelved && task.due && task.due < now && !(parent === null && isDayOffTask(task, tag))) hits.push({ list, task });
      });
    }
    return hits;
  }

  /** The ids among `ids` of the tasks that automatic postponing would move to today now */
  // @tg: implements:: [[openspec:usage-hints#Auto-postpone hint]] {confidence: partial}
  autoPostponable(ids: readonly string[]): string[] {
    return this.overdueHits()
      .filter((h) => ids.includes(h.task.id) && !this.onHold(h.task))
      .map((h) => h.task.id);
  }

  /** Move overdue tasks to today, adding `daysSince` their date to their postponed counts; returns their log entries */
  private postponeToToday(hits: TaskHit[], daysSince: (due: string) => number): LogDraft["tasks"] {
    const now = today();
    return hits.map(({ list, task: t }) => {
      const due = t.due!;
      const before = t.postponed || 0;
      t.postponed = before + daysSince(due);
      dropProposedTime(t, now);
      t.due = now;
      return { title: t.title, fields: { list: list.name, from: due, postponed: `${before} → ${t.postponed}` } };
    });
  }

  list(name: string): ListInfo | undefined {
    return this.lists.find((l) => l.name === name);
  }

  /**
   * The name of the list for new tasks from outside that name no list, as chosen in the settings: an existing list,
   * also if only its case differs, otherwise the name of one that `ensureList` creates
   */
  // @tg: implements:: [[openspec:task-lists#Default list for incoming tasks]]
  get incomingList(): string {
    const name = cleanListName(this.getSettings().incomingTaskList || "") ?? DEFAULT_STORE_SETTINGS.incomingTaskList;
    const same = (l: ListInfo) => l.name.toLowerCase() === name.toLowerCase();
    return (this.list(name) ?? this.lists.find(same))?.name ?? name;
  }

  /** Lists being created by `ensureList`, by name */
  private creatingLists = new Map<string, Promise<string | null>>();

  /** The name of the list `name`, created if there is none; null if that failed. Calls at the same time create it once */
  // @tg: implements:: [[openspec:task-lists#Default list for incoming tasks]]
  async ensureList(name: string): Promise<string | null> {
    if (this.list(name)) return name;
    let creating = this.creatingLists.get(name);
    if (!creating) {
      creating = this.addList(name).finally(() => this.creatingLists.delete(name));
      this.creatingLists.set(name, creating);
    }
    return creating;
  }

  find(id: string): TaskHit | null {
    for (const l of this.lists) {
      const t = findTask(l.tasks, id);
      if (t) return { list: l, task: t };
    }
    return null;
  }

  /** The tasks among `ids` that are still there, with their lists; with `test`, only those it holds for */
  private hits(ids: readonly string[], test: (h: TaskHit) => boolean = () => true): TaskHit[] {
    return ids.map((id) => this.find(id)).filter((h): h is TaskHit => !!h && test(h));
  }

  /**
   * Locate a task's line number (0-based) in its list file.
   * Maps the task's pre-order position in the tree to the re-parsed file content; if the file was changed externally and no longer matches,
   * falls back to matching by title, returning null if still not found.
   */
  // @tg: implements:: [[openspec:task-operations#Locating a task in its file]]
  async locateTask(id: string): Promise<{ path: string; line: number | null } | null> {
    // The file has to hold the task where the store has it
    await this.whenSaved();
    const hit = this.find(id);
    if (!hit) return null;
    const { list, task } = hit;
    let index = -1;
    let i = 0;
    walkTasks(list.tasks, (t) => {
      if (t === task) index = i;
      i++;
    });
    const file = this.app.vault.getAbstractFileByPath(list.path);
    if (!(file instanceof TFile)) return { path: list.path, line: null };
    let text = "";
    try {
      text = await this.app.vault.read(file);
    } catch {
      return { path: list.path, line: null };
    }
    const { taskText, taskLineOffset } = splitListFile(text);
    const parsed: { node: TaskNode; line: number }[] = [];
    parseMarkdown(taskText, undefined, (node, lineIdx) => parsed.push({ node, line: taskLineOffset + lineIdx }));
    const atIndex = parsed[index];
    if (atIndex && atIndex.node.title === task.title) return { path: list.path, line: atIndex.line };
    const byTitle = parsed.find((p) => p.node.title === task.title);
    return { path: list.path, line: byTitle ? byTitle.line : null };
  }

  /**
   * Change of field names or emoji shorthand setting: don't rewrite existing files, just re-read lists with the new settings.
   * Files only use the new form the next time the plugin saves that list.
   */
  // @tg: implements:: [[openspec:task-file-format#Field values and renaming]]
  async applyFieldFormat(next: { names?: FieldNames; emoji?: Partial<EmojiChoices> }) {
    if (next.names) setFieldNames(next.names);
    if (next.emoji !== undefined) setEmojiFields(next.emoji);
    await this.load();
    this.trigger("update");
  }

  /** Re-parse lists after switching the date emoji (files are written with the new emoji on their next save) */
  // @tg: implements:: [[openspec:task-file-format#Selectable date emoji]]
  async applyDayEmoji(next: DayEmoji) {
    setDayEmoji(next);
    await this.load();
    this.trigger("update");
  }

  /**
   * Save a changed list. The view is updated at once and the file is written in the background: the text is queued
   * and the list's writer writes the newest queued text, one write at a time. A write that fails, or that finds the
   * file changed since the store last read or wrote it, rolls the list back to the file (see `rollBack`).
   * Resolves as soon as the save is queued; `whenSaved()` waits for the writes.
   */
  // @tg: implements:: [[openspec:task-lists#Saving in the background]] {reviewed: "fp:119947c24387"}
  // @tg: implements:: [[openspec:list-figures#Writing the list figures]]
  private async persist(list: ListInfo, emit = true) {
    // A held task is completed in the file: never write it back as open
    for (const [id, h] of this.held) if (findTask(list.tasks, id)) this.releaseHold(h.task.id);
    walkTasks(list.tasks, settlePlaceholders);
    if (this.listFiguresOn()) list.frontmatter = setFrontmatterProps(list.frontmatter, listFigures(list.tasks));
    list.pending = this.formatListFile(list);
    this.revision++;
    this.queued.set(list.path, list);
    if (!this.writers.has(list.path)) {
      const path = list.path;
      const run: Promise<void> = this.writeQueued(path).finally(() => {
        if (this.writers.get(path) === run) this.writers.delete(path);
      });
      this.writers.set(path, run);
    }
    if (emit) this.trigger("update");
  }

  /** Save the lists an operation changed (each once), then tell the views */
  private async saveAll(lists: Iterable<ListInfo>) {
    for (const l of new Set(lists)) await this.persist(l, false);
    this.trigger("update");
  }

  /** Write the queued text of the list at `path` until none is left; on failure, roll the list back */
  private async writeQueued(path: string) {
    // Let the operation that queued the save finish first, so its other lists are queued too
    await Promise.resolve();
    let list: ListInfo | undefined;
    try {
      await this.writes.track(async () => {
        while ((list = this.queued.get(path)) && list.pending !== undefined) {
          const text = list.pending;
          // The undo steps recorded so far changed the list to `text` or earlier
          const covered = this.unsavedUndo.get(path)?.length ?? 0;
          if (text !== list.source) await this.writeListFile(list, text);
          list.source = text;
          if (list.pending === text) {
            list.pending = undefined;
            if (this.queued.get(path) === list) this.queued.delete(path);
          }
          const unsaved = this.unsavedUndo.get(path);
          if (unsaved) {
            unsaved.splice(0, covered);
            if (!unsaved.length) this.unsavedUndo.delete(path);
          }
        }
        // Done: a save queued from now on starts a writer of its own
        this.queued.delete(path);
        this.writers.delete(path);
      });
    } catch (err) {
      this.queued.delete(path);
      if (list) await this.rollBack(list, err);
    }
  }

  /** Write `text` to the list's file, unless the file no longer holds the text the store last read or wrote */
  private async writeListFile(list: ListInfo, text: string) {
    const file = this.app.vault.getAbstractFileByPath(list.path);
    this.markSelfWrite(list.path);
    if (file instanceof TFile) {
      let changed = false;
      await this.app.vault.process(file, (data) => {
        if (list.source !== undefined && data !== list.source) {
          changed = true;
          return data;
        }
        return text;
      });
      if (changed) throw new SaveConflictError(list.path);
    } else if (list.source !== undefined) {
      // Read or written before, and gone now
      throw new SaveConflictError(list.path);
    } else {
      await this.createFile(list.path, text);
    }
  }

  /**
   * Undo the unsaved changes to a list after its save failed: read the list back from its file, drop those changes
   * from the undo steps and tell the plugin (`"save-failed"` with the list's name and whether the file was changed
   * outside the plugin)
   */
  // @tg: implements:: [[openspec:task-lists#Failed saves]]
  private async rollBack(list: ListInfo, err: unknown) {
    list.pending = undefined;
    const unsaved = this.unsavedUndo.get(list.path) ?? [];
    this.unsavedUndo.delete(list.path);
    for (const entry of unsaved) {
      entry.snapshots = entry.snapshots.filter((s) => s.path !== list.path);
      if (!entry.snapshots.length) this.undoStack = this.undoStack.filter((e) => e !== entry);
    }
    for (const [id, h] of this.held) {
      if (findTask(list.tasks, id)) {
        clearTimeout(h.timer);
        this.held.delete(id);
      }
    }
    await this.rereadList(list);
    if (err instanceof SaveConflictError && checksWrites(this.app.vault)) this.forgetUndo(list.path);
    this.trigger("update");
    this.trigger("save-failed", list.name, err instanceof SaveConflictError);
    // The rest of a step, e.g. the other list of a moved task, may be written. The host decides what to do about it
    for (const entry of unsaved) if (entry.snapshots.length && this.undoStack.includes(entry)) this.trigger("half-saved", entry);
  }

  /** Read one list back from its file, keeping the ids of its tasks (also of tasks whose status differs) */
  private async rereadList(list: ListInfo) {
    const file = this.app.vault.getAbstractFileByPath(list.path);
    let text: string | null = null;
    if (file instanceof TFile) {
      try {
        text = await this.app.vault.read(file);
      } catch {
        text = null;
      }
    }
    if (text === null) {
      if (list.source === undefined) {
        // Never written (the placeholder inbox): back to empty
        list.tasks = [];
        list.texts = undefined;
      } else {
        this.lists = this.lists.filter((l) => l !== list);
      }
      return;
    }
    const { frontmatter, preamble, taskText } = splitListFile(text);
    const { tasks, texts } = parseTaskSection(taskText);
    const strict = new Map<string, string>();
    const loose = new Map<string, string>();
    walkTasks(list.tasks, (t) => {
      const sig = `${t.title}|${t.due || ""}`;
      if (!strict.has(`${sig}|${t.status}`)) strict.set(`${sig}|${t.status}`, t.id);
      if (!loose.has(sig)) loose.set(sig, t.id);
    });
    const used = new Set<string>();
    walkTasks(tasks, (t) => {
      const sig = `${t.title}|${t.due || ""}`;
      const prev = strict.get(`${sig}|${t.status}`) ?? loose.get(sig);
      if (prev && !used.has(prev)) {
        t.id = prev;
        used.add(prev);
      }
    });
    Object.assign(list, { frontmatter, preamble, tasks, texts, source: text, pending: undefined });
    this.revision++;
  }

  /** Resolves once every queued save has been written (or rolled back) */
  async whenSaved(): Promise<void> {
    while (this.writers.size) await Promise.all([...this.writers.values()]);
  }

  /** Whether the task was completed by `toggle` with `holdOpenMs` and is still shown as open */
  isCompletionHeld(id: string): boolean {
    return this.held.has(id);
  }

  /** How many completed tasks are still shown as open */
  get heldCompletions(): number {
    return this.held.size;
  }

  /** Show a held completion: the task now appears completed in the view */
  // @tg: implements:: [[openspec:task-rows#Checking animation]]
  releaseHold(id: string) {
    const h = this.held.get(id);
    if (!h) return;
    clearTimeout(h.timer);
    this.held.delete(id);
    h.task.status = h.status;
    h.task.completedAt = h.completedAt;
    this.trigger("update");
  }

  /** Show every held completion; every operation that reads or changes tasks starts with this */
  private releaseHolds() {
    if (!this.held.size) return;
    for (const h of this.held.values()) {
      clearTimeout(h.timer);
      h.task.status = h.status;
      h.task.completedAt = h.completedAt;
    }
    this.held.clear();
    this.trigger("update");
  }

  /** Creates a list file; returns the list's name (cleaned up for the file system), or null if none was created */
  // @tg: implements:: [[openspec:task-lists#Creating lists]] {reviewed: "fp:9727972a1153"}
  // @tg: implements:: [[openspec:task-lists#Duplicate and new list files]]
  // @tg: implements:: [[openspec:templates#New list from a template]]
  async addList(name: string, starter?: ListStarter): Promise<string | null> {
    const target = this.listTarget(name);
    if (!target) return null;
    const { name: safe, path } = target;
    if (this.app.vault.getAbstractFileByPath(path)) return null;
    this.markSelfWrite(path);
    const body = starter ? starter.body(safe) : null;
    let frontmatter = starter?.frontmatter ?? "";
    if (this.listFiguresOn()) frontmatter = setFrontmatterProps(frontmatter, listFigures(body ? parseTaskSection(splitListFile(`# x\n\n${body.text}`).taskText).tasks : []));
    await this.createFile(path, `${frontmatter}# ${listTitle(safe)}\n\n${body?.text ?? ""}`);
    const s = this.getSettings();
    // The appearance of a template: in the file's frontmatter already, or into the settings while it is kept there
    if (starter && !this.appearanceInFrontmatter()) {
      if (starter.color) s.listColors = { ...(s.listColors || {}), [safe]: starter.color };
      if (starter.icon) s.listIcons = { ...(s.listIcons || {}), [safe]: starter.icon };
    }
    this.colorOf(safe);
    // The whole order, not just the new name: lists missing from it are shown after those in it
    s.listOrder = [...this.sortLists(this.listFiles()).map((e) => e.name).filter((n) => n !== safe), safe];
    await this.saveSettings();
    await this.load();
    this.log({ kind: "add-list", title: safe, count: null, fields: {}, tasks: [] });
    this.trigger("update");
    return safe;
  }

  /**
   * Delete a list: its file goes to the trash as Obsidian is set up, its color, icon, order entry and pin leave the
   * settings. One undo step, which holds the file's text, so undoing needs nothing from the trash
   */
  // @tg: implements:: [[openspec:task-lists#Deleting lists]]
  // @tg: implements:: [[openspec:task-lists#Undoing a list deletion]]
  async deleteList(name: string): Promise<boolean> {
    this.releaseHolds();
    // A save queued under the old path would recreate the file
    await this.whenSaved();
    const list = this.list(name);
    if (!list) return false;
    const taskCount = list.tasks.length;
    const file = this.app.vault.getAbstractFileByPath(list.path);
    let step: UndoEntry | undefined;
    await this.writes.track(async () => {
      let snap: UndoSnapshot | undefined;
      if (file) {
        // The file as it is now, also with an edit from outside that was not read yet
        const content = file instanceof TFile ? await this.app.vault.read(file) : (list.source ?? this.formatListFile(list));
        this.markSelfWrite(list.path);
        await this.app.fileManager.trashFile(file);
        snap = { path: list.path, name, content };
        step = { label: tr("undo.deleteList", { title: name }), snapshots: [snap] };
        this.addUndoStep(step);
      }
      const taken = takeListSettings(this.getSettings(), name);
      if (snap) snap.deleted = taken;
      await this.saveSettings();
      await this.load();
    });
    this.log({ kind: "delete-list", title: name, count: null, fields: { tasks: String(taskCount) }, tasks: [] }, step);
    this.trigger("update");
    return true;
  }

  /**
   * Delete a folder of lists, named relative to the task folder, as one undo step that holds the texts of all its lists.
   * It goes to the trash as a whole, unless it holds other files: those stay, and only the lists go. If something can't be
   * moved to the trash, the lists that are gone already are written again and the error is thrown. Returns false if the
   * folder holds no list
   */
  // @tg: implements:: [[openspec:task-lists#Deleting folders]]
  // @tg: implements:: [[openspec:task-lists#Undoing a folder deletion]]
  async deleteFolder(name: string): Promise<boolean> {
    this.releaseHolds();
    // Saves queued under the old paths would recreate the files
    await this.whenSaved();
    const lists = this.lists.filter((l) => l.name.startsWith(`${name}/`));
    if (!lists.length) return false;
    const { vault, fileManager } = this.app;
    const taskCount = lists.reduce((sum, l) => sum + l.tasks.length, 0);
    const step: UndoEntry = { label: tr("undo.deleteFolder", { title: name }), snapshots: [] };
    await this.writes.track(async () => {
      // All read before the first one goes, also with edits from outside that were not read yet
      const texts = new Map<string, string>();
      for (const l of lists) {
        const file = vault.getAbstractFileByPath(l.path);
        if (file instanceof TFile) texts.set(l.path, await vault.read(file));
      }
      const paths = await trashPlan((path) => vault.adapter.list(path), this.folderPath(name), new Set(texts.keys()));
      try {
        for (const path of paths) {
          const gone = lists.filter((l) => texts.has(l.path) && isInFolder(l.path, path));
          for (const l of gone) this.markSelfWrite(l.path);
          const file = vault.getAbstractFileByPath(path);
          if (!file) continue;
          await fileManager.trashFile(file);
          for (const l of gone) step.snapshots.push({ path: l.path, name: l.name, content: texts.get(l.path)!, deleted: takeListSettings(this.getSettings(), l.name) });
        }
      } catch (err) {
        // Half a folder is no help to anyone. What can't be written either can still be undone
        await this.bringBackLists(step).catch(() => this.addUndoStep(step));
        await this.load();
        this.trigger("update");
        throw err;
      }
      this.addUndoStep(step);
      await this.saveSettings();
      await this.load();
    });
    this.log({ kind: "delete-folder", title: name, count: null, fields: { lists: String(lists.length), tasks: String(taskCount) }, tasks: [] }, step);
    this.trigger("update");
    return true;
  }

  /** Remembers the settings that name lists; the function it returns brings them back */
  private listSettingsNow(): () => void {
    const s = this.getSettings();
    const { listColors, listIcons, listLayouts, listOrder, pinnedLists, contexts, incomingTaskList } = s;
    const before = JSON.stringify({ listColors, listIcons, listLayouts, listOrder, pinnedLists, contexts, incomingTaskList, ...pathSettings(s) });
    const { lastAddList } = this;
    return () => {
      Object.assign(s, JSON.parse(before));
      this.lastAddList = lastAddList;
    };
  }

  // @tg: implements:: [[openspec:task-lists#Renaming lists]] {reviewed: "fp:7e59fb9f00fe"}
  async renameList(oldName: string, newName: string): Promise<boolean> {
    this.releaseHolds();
    // A save queued under the old path would recreate the file
    await this.whenSaved();
    const target = this.listTarget(newName);
    if (!target || target.name === oldName) return false;
    const { name: safe, path: targetPath } = target;
    const list = this.list(oldName);
    if (!list) return false;
    const file = this.app.vault.getAbstractFileByPath(list.path);
    if (!file) return false;
    if (this.app.vault.getAbstractFileByPath(targetPath)) return false;
    const s = this.getSettings();
    const takeBack = this.listSettingsNow();
    const oldPath = list.path;
    const rename = (name: string) => (name === oldName ? safe : name);
    renameListsInSettings(s, rename);
    if (this.incomingList === oldName) s.incomingTaskList = safe;
    if (this.lastAddList === oldName) this.lastAddList = safe;
    await this.writes.track(async () => {
      await this.saveSettings();
      this.markSelfWrite(list.path);
      this.markSelfWrite(targetPath);
      await this.ensureParentFolder(targetPath);
      try {
        await this.app.fileManager.renameFile(file, targetPath);
      } catch (err) {
        // The list keeps its old name, and with it its color, icon and place
        if (file.path === list.path) {
          takeBack();
          await this.saveSettings().catch(() => {});
        }
        throw err;
      }
      // Steps below the deletion of a list that had the old name are about that one
      const since = this.undoStack.findLastIndex((e) => e.snapshots.some((snap) => snap.deleted && snap.path === oldPath)) + 1;
      this.moveUndoSteps(this.undoStack.slice(since), { rename, move: (path) => (path === oldPath ? targetPath : path), heading: true });
      const f = this.app.vault.getAbstractFileByPath(targetPath);
      if (f instanceof TFile) {
        const content = await this.app.vault.read(f);
        await replaceText(this.app.vault, f, content, withHeading(content, safe));
      }
      await this.load();
    });
    this.log({ kind: "rename-list", title: safe, count: null, fields: { from: oldName }, tasks: [] });
    this.trigger("update");
    return true;
  }

  /** The vault path of a folder of lists, named like the lists in it relative to the task folder */
  private folderPath(name: string): string {
    return normalizePath(`${this.folder}/${name}`);
  }

  /**
   * Give a folder of lists another name or place, both relative to the task folder: `Work` to `Job`, or to `Archive/Work`.
   * The folder itself is renamed, so its other files come along, and everything that names its lists or lies in it
   * follows. Returns false, without a change, if there is no such folder or something else has the new name
   */
  // @tg: implements:: [[openspec:task-lists#Renaming folders]]
  // @tg: implements:: [[openspec:task-lists#Moving folders]]
  async renameFolder(from: string, to: string): Promise<boolean> {
    this.releaseHolds();
    // Writes queued under the old paths would recreate the files
    await this.whenSaved();
    await this.whenHistorySaved();
    const { vault, fileManager } = this.app;
    const [oldPath, newPath] = [this.folderPath(from), this.folderPath(to)];
    const folder = getFolder(vault, oldPath);
    if (!folder || isInFolder(newPath, oldPath)) return false;
    // Most file systems take "Work" and "work" for the same folder
    const beside = getFolder(vault, parentFolder(newPath))?.children ?? [];
    if (beside.some((f) => f !== folder && f.path.toLowerCase() === newPath.toLowerCase())) return false;
    const rename = (name: string) => movedList(name, from, to);
    const move = (path: string) => movedPath(path, oldPath, newPath);
    const lists = this.lists.filter((l) => rename(l.name) !== l.name);
    const s = this.getSettings();
    const takeBack = this.listSettingsNow();
    renameListsInSettings(s, rename);
    movePathSettings(s, normalizePath, oldPath, newPath);
    if (rename(this.incomingList) !== this.incomingList) s.incomingTaskList = rename(this.incomingList);
    if (this.lastAddList) this.lastAddList = rename(this.lastAddList);
    await this.writes.track(async () => {
      await this.saveSettings();
      for (const path of [oldPath, ...lists.map((l) => l.path)]) {
        this.markSelfWrite(path);
        this.markSelfWrite(move(path));
      }
      await this.ensureParentFolder(newPath);
      try {
        await fileManager.renameFile(folder, newPath);
      } catch (err) {
        if (folder.path === oldPath) {
          takeBack();
          await this.saveSettings().catch(() => {});
        }
        throw err;
      }
      this.moveUndoSteps(this.undoStack, { rename, move, renameFolder: (name) => movedPath(name, from, to) });
      // Under their new names before the files are read, so that the tasks keep their ids and an open task stays open
      for (const l of lists) Object.assign(l, { name: rename(l.name), path: move(l.path) });
      await this.load();
    });
    this.log({ kind: "rename-folder", title: to, count: null, fields: { from }, tasks: [] });
    this.trigger("update");
    return true;
  }

  /**
   * Let the undo `steps` follow lists that were renamed, or whose folder was: deleted lists then come back in the renamed
   * folder. `heading`: the lists' titles changed as well
   */
  // @tg: implements:: [[openspec:task-lists#Renaming lists]]
  // @tg: implements:: [[openspec:task-lists#Renaming folders]]
  private moveUndoSteps(
    steps: UndoEntry[],
    { rename, move, renameFolder = (name) => name, heading = false }: { rename: (name: string) => string; move: (path: string) => string; renameFolder?: (name: string) => string; heading?: boolean },
  ) {
    // A list deleted earlier had a path that is now a renamed list's. Undoing its deletion gives it another name and takes
    // the steps below with that path along, so the renamed list must have none there
    const paths = new Set(steps.flatMap((e) => e.snapshots.map((snap) => snap.path)));
    steps.forEach((e, i) => {
      if (!isDeletion(e)) return;
      for (const path of paths) if (move(path) !== path && e.snapshots.some((snap) => snap.path === move(path))) this.forgetUndo(path, steps.slice(0, i));
    });
    for (const e of steps) {
      for (const snap of e.snapshots) {
        const name = rename(snap.name);
        if (heading && name !== snap.name) snap.content = withHeading(snap.content, name);
        Object.assign(snap, { path: move(snap.path), name });
        const { deleted } = snap;
        if (deleted?.order) deleted.order = deleted.order.map(rename);
        if (deleted?.pinned) deleted.pinned = deleted.pinned.map(rename);
      }
      if (!e.log) continue;
      const { kind, title, count } = e.log;
      const fields = { ...e.log.fields };
      for (const key of ["list", "to"]) if (fields[key]) fields[key] = rename(fields[key]);
      const named = title !== null && kind === "delete-list" ? rename(title) : title !== null && kind === "delete-folder" ? renameFolder(title) : title;
      e.log = { ...e.log, title: named, fields };
      if (kind === "delete-list" || kind === "delete-folder" || kind === "move") e.label = phraseOf(kind, e.log.title, count, fields);
    }
  }

  /**
   * Add a task parsed from `input`: values typed in it win over `defaults` (the dialog's fields or the context), and
   * tags from both are combined. A top-level task also gets the list's defaults for new tasks, unless the caller
   * applied them already: the default date if nothing else gives a date, and the default tags.
   */
  // @tg: implements:: [[openspec:task-operations#Adding a task]] {reviewed: "fp:95814fe8b8a5"}
  // @tg: implements:: [[openspec:task-operations#List defaults apply to new top-level tasks only]] {reviewed: "fp:95814fe8b8a5"}
  async addTask(listName: string, input: string, parentId?: string, defaults?: AddTaskDefaults, literal: boolean | "title" = false): Promise<string | null> {
    this.releaseHolds();
    const list = this.list(listName);
    if (!list || !input.trim()) return null;
    // literal: the title as given, without quick-add parsing (the plugin API's `addTask(fields)`); "title": only the title,
    // while the subtasks are parsed
    const p = literal ? { ...literalInput(input) } : parseSmartInput(input, defaults?.typedOn, defaults?.partsOff);
    let mergedTags = mergeTags(defaults?.tags || [], p.tags);
    let dueVal = p.due ?? defaults?.due ?? null;
    if (!parentId && !defaults?.listDefaultsApplied) {
      const fromList = this.listDefaults(listName);
      mergedTags = mergeTags(mergedTags, fromList.tags);
      if (!dueVal && !defaults?.noDate && !defaults?.startDate && !defaults?.extra?.placeholders?.due && fromList.date) dueVal = resolveDefaultDate(fromList.date, today()) || null;
    }
    const startVal = defaults?.startDate || null;
    const finalStart = startVal && dueVal && startVal > dueVal ? dueVal : startVal;
    const finalDue = startVal && dueVal && startVal > dueVal ? startVal : dueVal;
    const stVal: TaskStatus = defaults?.status || openBox();
    const node: TaskNode = {
      ...blankNode(),
      title: p.title,
      status: stVal,
      createdAt: this.createdDate(),
      startDate: finalStart,
      due: finalDue,
      deadline: p.deadline ?? defaults?.deadline ?? null,
      time: p.time ?? defaults?.time ?? null,
      repeat: p.repeat ?? defaults?.repeat ?? null,
      important: p.important || !!defaults?.important,
      urgent: p.urgent || !!defaults?.urgent,
      completedAt: !isOpenStatus(stVal) ? (defaults?.completedAt || finalDue || today()) : null,
      tags: mergedTags,
      note: defaults?.note ? [...defaults.note] : [],
      goals: (defaults?.goals || []).map((g) => this.goalLinkText(g, list.path)),
    };
    const extra = defaults?.extra;
    if (extra) {
      if (extra.shelved) node.shelved = true;
      if (extra.estimate) node.estimate = extra.estimate;
      if (extra.spent) node.spent = extra.spent;
      if (extra.waiting?.length) node.waiting = [...extra.waiting];
      if (extra.since) node.since = extra.since;
      if (extra.placeholders) node.placeholders = { ...extra.placeholders };
      if (extra.blockedBy?.length) node.blockedBy = [...extra.blockedBy];
      for (const g of extra.goals ?? []) if (!node.goals.includes(g)) node.goals.push(g);
    }
    const planned = defaults?.blockers ? this.planBlockers(defaults.blockers, null, list) : null;
    if (planned) node.blockedBy = planned.links;
    applyQuickFields(node, { ...noFields(), links: defaults?.links ?? [] });
    applyQuickFields(node, p);
    // @tg: implements:: [[openspec:task-file-format#Block ids written on request]] {reviewed: "fp:1ee7128a56bc"}
    if (defaults?.withBlockId) node.blockId = this.freshBlockId(list);
    if (defaults?.fill) {
      node.title = defaults.fill(node.title);
      node.note = node.note.map(defaults.fill);
    }
    for (const sub of defaults?.subtasks || []) {
      if (sub.node) {
        node.children.push(sub.node);
        continue;
      }
      if (!sub.title.trim()) continue;
      const sp = literal === true ? literalInput(sub.title) : parseSmartInput(sub.title);
      const child: TaskNode = {
        ...blankNode(),
        title: sp.title,
        status: sub.done ? completedBox() : openBox(),
        createdAt: node.createdAt,
        due: sp.due,
        deadline: sp.deadline ?? null,
        time: sp.time,
        repeat: sp.repeat,
        important: sp.important,
        urgent: sp.urgent,
        completedAt: sub.done ? today() : null,
        tags: sp.tags,
      };
      applyQuickFields(child, sp);
      node.children.push(child);
    }
    const typed = this.typedBlockers(literal === true ? [] : [{ task: node, list }], parentId, planned?.links);
    const affected = [...new Set([...(planned?.lists ?? []), ...typed.lists, list])];
    const undo = this.pushUndo(tr("undo.add", { title: node.title }), affected);
    planned?.assign();
    typed.apply();
    if (parentId) {
      const parent = findTask(list.tasks, parentId);
      if (parent) parent.children.push(node);
      else list.tasks.push(node);
    } else {
      list.tasks.push(node);
    }
    this.log({ kind: "add", title: node.title, count: null, fields: { list: list.name }, tasks: [] }, undo);
    await this.saveAll(affected);
    return node.id;
  }

  /**
   * Add a task made from a template (see `useTemplateTask`) with its subtasks to the end of a list, as one undo step.
   * Where the task sets no value of its own, `tags` and the list's defaults for new tasks apply as to a typed task.
   */
  // @tg: implements:: [[openspec:inline-add-row#Templates in the field]]
  // @tg: implements:: [[openspec:templates#Tasks made from a template]]
  async addTemplateTask(listName: string, node: TaskNode, tags: string[] = []): Promise<string | null> {
    this.releaseHolds();
    const list = this.list(listName);
    if (!list) return null;
    const fromList = this.listDefaults(listName);
    node.tags = mergeTags(mergeTags(node.tags, tags), fromList.tags);
    if (!node.due && !node.startDate && !node.placeholders?.due && fromList.date) node.due = resolveDefaultDate(fromList.date, today()) || null;
    const undo = this.pushUndo(tr("undo.add", { title: node.title }), [list]);
    list.tasks.push(node);
    this.log({ kind: "add", title: node.title, count: null, fields: { list: list.name }, tasks: [] }, undo);
    await this.persist(list);
    return node.id;
  }

  // @tg: implements:: [[openspec:task-operations#Editing a task]]
  // @tg: implements:: [[openspec:task-operations#Postponed counter on rescheduling]]
  // @tg: implements:: [[openspec:task-operations#Proposed times belong to their day]]
  // @tg: implements:: [[openspec:task-operations#Deadlines are never moved by rescheduling]]
  async update(id: string, patch: Partial<TaskNode>, emit = true) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit) return;
    const t = hit.task;
    const undo = this.pushUndo(tr("undo.edit", { title: t.title }), [hit.list]);
    this.log({ kind: "edit", title: patch.title?.trim() || t.title, count: null, fields: { list: hit.list.name }, tasks: [] }, undo);
    applyPatch(t, patch);
    await this.persist(hit.list, emit);
  }

  /**
   * Give a task the title typed in its row, read with quick add (see `parseTitleEdit`), as one undo step: a date, time,
   * deadline, repeat rule or estimate replaces the task's own, a priority is switched on, and tags, people, blockers and
   * links are added. `from` is the title the field started with; the parts in `off` are not used. Nothing is written when nothing changes.
   */
  // @tg: implements:: [[openspec:task-operations#Quick add in an edited title]]
  async editTitle(id: string, input: string, from?: string, off?: PartsOff): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !input.trim()) return false;
    const { task: t, list } = hit;
    const p = parseTitleEdit(from ?? t.title, input, undefined, off);
    // The new values are put together on a copy, as the undo step must hold the task as it was
    const next: TaskNode = { ...t, title: p.title, tags: mergeTags(t.tags, p.tags), links: [...t.links], children: [] };
    if (p.due) Object.assign(next, { due: p.due, shelved: false });
    if (p.deadline) next.deadline = p.deadline;
    if (p.time) next.time = p.time;
    if (p.repeat) next.repeat = p.repeat;
    if (p.important) next.important = true;
    if (p.urgent) next.urgent = true;
    applyQuickFields(next, p);
    // @tg: implements:: [[openspec:waiting-for#Waiting status from the waiting actions]]
    if ((next.waiting?.length ?? 0) > (t.waiting?.length ?? 0)) next.status = waitingStatusChange(t.status, true) ?? t.status;

    const keys = ["title", "tags", "due", "shelved", "deadline", "time", "repeat", "important", "urgent", "estimate", "waiting", "since", "status", "blockedBy", "links"] as const;
    const typed = this.typedBlockers([{ task: next, list }], id, t.blockedBy, t);
    const changed = keys.filter((k) => JSON.stringify(next[k]) !== JSON.stringify(t[k]) || (k === "time" && !!p.time && !!t.proposed));
    if (!changed.length) return false;
    const affected = [...new Set([...typed.lists, list])];
    const undo = this.pushUndo(tr("undo.edit", { title: t.title }), affected);
    this.log({ kind: "edit", title: p.title, count: null, fields: { list: list.name }, tasks: [] }, undo);
    typed.apply();
    applyPatch(t, Object.fromEntries(changed.map((k) => [k, next[k]])) as Partial<TaskNode>);
    await this.saveAll(affected);
    return true;
  }

  /**
   * Change the fields in `patch` and, with `targetList`, move the task to the end of that list, as one undo step:
   * like `update` followed by `moveTask`; with `blockers`, these replace the tasks it is blocked by. Fields that already
   * have the given value are left out; returns whether anything changed (nothing is written or recorded otherwise)
   */
  // @tg: implements:: [[openspec:task-operations#Editing a task]]
  // @tg: implements:: [[openspec:task-operations#Postponed counter on rescheduling]]
  // @tg: implements:: [[openspec:task-operations#Proposed times belong to their day]]
  async edit(id: string, patch: Partial<TaskNode>, targetList?: string, blockers?: BlockerSpec[]): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit) return false;
    const t = hit.task;
    const target = targetList !== undefined ? this.list(targetList) : hit.list;
    if (!target) return false;
    const plan = blockers ? this.planBlockers(blockers, t, target) : null;
    if (plan) patch = { ...patch, blockedBy: plan.links };
    const changed = (Object.keys(patch) as (keyof TaskNode)[]).filter((k) => JSON.stringify(patch[k]) !== JSON.stringify(t[k]) || (!patch[k] && k in (t.placeholders ?? {})));
    const moves = target !== hit.list;
    if (!changed.length && !moves) return false;
    const label = moves && !changed.length ? tr("undo.move", { title: t.title, targetName: target.name }) : tr("undo.edit", { title: t.title });
    const kind = !changed.length ? "move" : changed.every((k) => k === "due") && !moves ? "reschedule" : "edit";
    const affected = [hit.list, ...(plan?.lists ?? []), target];
    this.pushUndo(label, affected, { kind, hits: [hit] });
    plan?.assign();
    if (changed.includes("due")) countPostponed(t, patch.due ?? null);
    // As in the view: a time set is the user's, a new date without one drops a proposed time
    if (changed.includes("time")) {
      if (!changed.includes("proposed")) t.proposed = false;
    } else if (changed.includes("due")) {
      dropProposedTime(t, patch.due ?? null);
    }
    dropPlaceholders(t, changed);
    for (const k of changed) (t as unknown as Record<string, unknown>)[k] = patch[k];
    if (moves) {
      const detached = detachTask(hit.list.tasks, id);
      if (detached) target.tasks.push(detached);
    }
    await this.saveAll(affected);
    return true;
  }

  /**
   * Set a task's status (open, completed or failed) as one undo step, as `toggle` would: a completed repeating task
   * spawns its next occurrence. Returns false, without writing, if the task already has that status
   */
  // @tg: implements:: [[openspec:task-operations#Completing, failing and reopening]]
  // @tg: implements:: [[openspec:focus-timer#Closing or deleting the focused task]] {confidence: partial}
  async setStatus(id: string, status: TaskStatus, completedAt?: string): Promise<boolean> {
    return this.reportUnblocked(async () => {
      if (this.held.has(id)) this.releaseHold(id);
      this.releaseHolds();
      const hit = this.find(id);
      if (!hit || hit.task.status === status) return false;
      this.changeStatus(hit, status, completedAt);
      await this.persist(hit.list);
      return true;
    });
  }

  /** Give a task another status (with a completion note, if closed), as one logged undo step; the caller saves its list */
  // @tg: implements:: [[openspec:task-statuses#Setting a status]]
  private changeStatus(hit: TaskHit, status: TaskStatus, completedAt?: string, completionNote = "") {
    const { list, task: t } = hit;
    const kind = statusChangeKind(t.status, status);
    const undo = this.pushUndo(phraseOf(kind, t.title, null, { to: statusWord(status) }), [list]);
    const fields = this.applyStatus(hit, status, completedAt, completionNote);
    this.log({ kind, title: t.title, count: null, fields, tasks: [] }, undo);
  }

  /**
   * Give a task another status, with what goes with it: the completion or failure date (kept when a closed task changes
   * between closed statuses), the next occurrence of a repeating task that gets completed, the end of its focus session
   * and its completion note. Returns the log fields
   */
  private applyStatus(hit: TaskHit, status: TaskStatus, completedAt?: string, completionNote = ""): Record<string, string> {
    const t = hit.task;
    const fields: Record<string, string> = { list: hit.list.name, from: statusWord(t.status) };
    if (!isOpenStatus(t.status) && t.completedAt) fields.completed = t.completedAt;
    fields.to = statusWord(status);
    if (isOpenStatus(status)) reopenTask(t, status);
    else if (!isOpenStatus(t.status)) {
      t.status = status;
      t.completedAt = completedAt || t.completedAt || today();
      addCompletionNote(t, completionNote);
    } else {
      const next = this.closeTask(hit, status, completedAt);
      if (next) fields.next = next;
      // After the next occurrence was copied from the task, which must not carry this note
      addCompletionNote(t, completionNote);
    }
    return fields;
  }

  /**
   * Complete or fail a task on the day `completedAt` (today by default). A focus session on it ends here: its time is
   * recorded with the status change. Returns the date of the next occurrence a completed repeating task spawned
   */
  private closeTask({ list, task: t }: TaskHit, status: TaskStatus, completedAt?: string): string | null {
    const focused = isOpenStatus(t.status) ? (this.onClose?.(t) ?? 0) : 0;
    if (focused > 0) t.spent = (t.spent || 0) + focused;
    t.status = status;
    t.completedAt = completedAt || today();
    return isCompletedStatus(status) && t.repeat ? this.spawnNextRepeatIfNeeded(list, t) : null;
  }

  /**
   * Give tasks a status (a box), as one undo step: what `setStatus` does for one task. Tasks that have it already are
   * left alone; returns how many changed
   */
  // @tg: implements:: [[openspec:task-statuses#Status menu]]
  // @tg: implements:: [[openspec:task-statuses#Setting a status]]
  async batchSetStatus(ids: string[], status: TaskStatus): Promise<number> {
    return this.reportUnblocked(async () => {
      this.releaseHolds();
      const hits = this.hits(ids, (h) => h.task.status !== status);
      if (!hits.length) return 0;
      if (hits.length === 1) {
        this.changeStatus(hits[0], status);
        await this.persist(hits[0].list);
        return 1;
      }
      const affected = listsOf(hits);
      const kinds = new Set(hits.map((h) => statusChangeKind(h.task.status, status)));
      const kind = kinds.size === 1 ? [...kinds][0] : "set-status";
      const to = statusWord(status);
      const undo = this.pushUndo(phraseOf(kind, null, hits.length, { to }), affected);
      const tasks = hits.map((h) => ({ title: h.task.title, fields: this.applyStatus(h, status) }));
      this.log({ kind, title: null, count: hits.length, fields: { to }, tasks }, undo);
      await this.saveAll(affected);
      return hits.length;
    });
  }

  /**
   * Give a task a block id (`qx-` and six lower-case letters or digits that no block of its file uses), written last on
   * its line, as one undo step. Returns the task's block id; a task that has one keeps it and nothing is written
   */
  // @tg: implements:: [[openspec:task-file-format#Block ids written on request]] {reviewed: "fp:ff931ddbdcd0"}
  async pin(id: string): Promise<string | null> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit) return null;
    if (hit.task.blockId) return hit.task.blockId;
    const blockId = this.freshBlockId(hit.list);
    this.pushUndo(tr("undo.pin", { title: hit.task.title }), [hit.list], { kind: "pin", hits: [hit] });
    hit.task.blockId = blockId;
    await this.persist(hit.list);
    return blockId;
  }

  /**
   * A block id for a task of `list` written on request (`pin`, "Replace selection with link"): `qx-` and six lower-case
   * letters or digits that no block of the file and no id in `taken` uses
   */
  // @tg: implements:: [[openspec:task-file-format#Block ids written on request]]
  freshBlockId(list: ListInfo, taken: Iterable<string> = []): string {
    const used = new Set<string>([...taken].map((x) => x.toLowerCase()));
    const text = list.pending ?? list.source ?? "";
    for (const m of text.matchAll(/(?:^|\s)\^([A-Za-z0-9-]+)[ \t]*$/gm)) used.add(m[1].toLowerCase());
    walkTasks(list.tasks, (t) => t.blockId && used.add(t.blockId.toLowerCase()));
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let blockId = "";
    do {
      blockId = "qx-";
      for (let i = 0; i < 6; i++) blockId += chars[Math.floor(Math.random() * chars.length)];
    } while (used.has(blockId));
    return blockId;
  }

  /**
   * Complete (or with `fail`, fail) an open task, or reopen a closed one; `completedAt` dates the completion on another
   * day than today. With `holdOpenMs`, a completed task is saved at once but shown as open until `releaseHold`.
   */
  // @tg: implements:: [[openspec:task-operations#Completing, failing and reopening]]
  // @tg: implements:: [[openspec:focus-timer#Closing or deleting the focused task]] {confidence: partial}
  async toggle(id: string, fail = false, completedAt?: string, holdOpenMs?: number) {
    return this.reportUnblocked(() => this.toggleTask(id, fail, completedAt, holdOpenMs));
  }

  /**
   * Complete (or with `fail`, fail) an open task with a completion note (see `addCompletionNote`), as one undo step; a
   * repeating task's next occurrence is made without the note. An empty note just closes the task. A task that isn't open
   * is left alone.
   */
  // @tg: implements:: [[openspec:task-operations#Completing with a note]]
  // @tg: implements:: [[decisions#Completion note in the title or the note]]
  async completeWithNote(id: string, note: string, completedAt?: string, fail = false) {
    this.releaseHolds();
    if (!isOpenStatus(this.find(id)?.task.status)) return;
    return this.reportUnblocked(() => this.toggleTask(id, fail, completedAt, undefined, note));
  }

  private async toggleTask(id: string, fail: boolean, completedAt?: string, holdOpenMs?: number, completionNote = "") {
    // A held task is completed already, though shown as open: toggling it (e.g. from its menu) only shows that
    if (this.held.has(id)) {
      this.releaseHold(id);
      return;
    }
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit) return;
    const t = hit.task;
    this.changeStatus(hit, !isOpenStatus(t.status) ? openBox() : fail ? failedBox() : completedBox(), completedAt, completionNote);
    const hold = holdOpenMs !== undefined && !isOpenStatus(t.status);
    const saved = this.persist(hit.list, !hold);
    if (hold) {
      // Saved as completed, shown as open until the view's animation ends (`releaseHold`), at the latest after `holdOpenMs`
      this.held.set(id, { task: t, status: t.status, completedAt: t.completedAt ?? null, timer: setTimeout(() => this.releaseHold(id), holdOpenMs) });
      t.status = openBox();
      t.completedAt = null;
      this.trigger("update");
    }
    await saved;
  }

  // @tg: implements:: [[openspec:task-operations#Deleting tasks]]
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  // @tg: implements:: [[openspec:recently-deleted#Keeping deleted tasks]]
  async remove(id: string) {
    await this.deleteTasks([id], ([h]) => tr("undo.delete", { title: h.task.title }));
  }

  /** Delete the tasks among `ids` that are not inside another of them, as one undo step; returns how many. `counted`: see `Change` */
  private async deleteTasks(ids: string[], label: (hits: TaskHit[]) => string, counted = false): Promise<number> {
    this.releaseHolds();
    const kept = await this.keepDeleted(this.outermostHits(ids));
    // The tasks may have changed while they were kept
    const hits = this.outermostHits(ids);
    if (!hits.length) return 0;
    return this.reportUnblocked(async () => {
      const links = this.moveLinks(hits, null);
      const undo = this.pushUndo(label(hits), links.lists, { kind: "delete", hits, counted });
      this.forgetOnUndo(undo, kept);
      this.onRemove?.(subtreeIdSet(hits.map((h) => h.task)));
      for (const h of hits) removeTask(h.list.tasks, h.task.id);
      links.apply();
      await this.saveAll(links.lists);
      return hits.length;
    });
  }

  /** The entry of the deleted tasks file for a task about to be deleted */
  private deletedEntry(h: TaskHit): DeletedEntry {
    const { day, time } = localStamp();
    const parent = h.list.tasks.includes(h.task) ? null : this.parentOf(h.task.id);
    return { time: `${day} ${time}`, list: h.list.name, parent: parent?.title ?? null, lines: serializeTask(h.task).split("\n") };
  }

  /**
   * Keep tasks about to be deleted in the deleted tasks file, unless keeping is off. Returns the entries written; if
   * the file cannot be written, none, after telling the plugin (`"keep-failed"`)
   */
  // @tg: implements:: [[openspec:recently-deleted#Keeping deleted tasks]]
  private async keepDeleted(hits: TaskHit[]): Promise<DeletedEntry[]> {
    if (this.deleted.retention === "off" || !hits.length) return [];
    const entries = hits.map((h) => this.deletedEntry(h));
    try {
      await this.deleted.add(entries);
      return entries;
    } catch {
      this.trigger("keep-failed");
      return [];
    }
  }

  /**
   * For names of lists in an entry of the log or the deleted tasks file: the list each means today, following the
   * renames logged after the entry, else a list that has the name itself
   */
  // @tg: implements:: [[openspec:activity-log#Lists renamed since]]
  private async loggedLists(at: LogPlace): Promise<(name: string | undefined) => { name: string; list: ListInfo | undefined }> {
    await this.activity.file.settled();
    const later = entriesAfter(await this.activity.days(), at);
    return (name = "") => {
      const now = followRenames(later, name);
      const list = this.list(now) ?? this.list(name);
      return { name: list?.name ?? now, list };
    };
  }

  /** Undoing the deletion takes its entries out of the deleted tasks file again, if they are still there */
  // @tg: implements:: [[openspec:recently-deleted#Undoing deletions and restores]]
  private forgetOnUndo(undo: UndoEntry, kept: DeletedEntry[]) {
    if (kept.length) undo.onUndo = [...(undo.onUndo ?? []), () => this.deleted.remove(kept)];
  }

  /**
   * Restore a kept task: append it with its subtasks and note to the list it was deleted from (under the name it has
   * now, created again if it is gone) or to `listName`; a subtask deleted on its own goes under the first task titled like its parent. Removes its
   * entry from the deleted tasks file. Returns the list and whether it was created, or null if nothing was restored
   */
  // @tg: implements:: [[openspec:recently-deleted#Restoring a deleted task]]
  async restoreDeleted(entry: DeletedEntry, listName?: string): Promise<{ list: string; created: boolean } | null> {
    this.releaseHolds();
    const nodes = parseMarkdown(entry.lines.join("\n"));
    if (!nodes.length) return null;
    const [day, time] = entry.time.split(" ");
    let { name, list } = listName
      ? { name: listName, list: this.list(listName) }
      : (await this.loggedLists({ day, time, is: isDeletionOf(nodes[0].title, entry.list) }))(entry.list);
    let created = false;
    if (!list) {
      const made = await this.addList(name);
      list = made ? this.list(made) : undefined;
      if (!list || !made) return null;
      name = made;
      created = true;
    }
    const undo = this.pushUndo(tr("undo.restore", { title: nodes[0].title }), [list]);
    let parent: TaskNode | null = null;
    if (!listName && entry.parent) {
      walkTasks(list.tasks, (t) => {
        if (!parent && t.title === entry.parent) parent = t;
      });
    }
    if (parent) (parent as TaskNode).children.push(...nodes);
    else list.tasks.push(...nodes);
    await this.persist(list);
    await this.deleted.remove([entry]).catch(() => 0);
    // @tg: implements:: [[openspec:recently-deleted#Undoing deletions and restores]] {reviewed: "fp:1ee7128a56bc"}
    undo.onUndo = [() => this.deleted.putBack([entry])];
    this.log({ kind: "restore", title: nodes[0].title, count: null, fields: { list: name }, tasks: [] }, undo);
    return { list: name, created };
  }

  /** Remove kept tasks from the deleted tasks file for good (not undoable); null: all of them ("Empty") */
  // @tg: implements:: [[openspec:recently-deleted#Removing deleted tasks for good]]
  async purgeDeleted(entries: DeletedEntry[] | null): Promise<number> {
    let count: number;
    if (entries) {
      count = await this.deleted.remove(entries);
    } else {
      count = (await this.deleted.entries()).length;
      await this.deleted.empty();
    }
    if (count) this.log({ kind: "purge", title: null, count, fields: {}, tasks: [] });
    this.trigger("update");
    return count;
  }

  /**
   * "Revert" of a log entry: set the date (with the postponed count), the status or the list of each of its tasks back
   * to the value before the change, if the task is found by list and title and still has the value the change gave it.
   * One undo step, logged. Returns how many tasks were reverted and how many were not found or changed since.
   * `day`: the entry's day, from which its lists are followed to the names they have now
   */
  // @tg: implements:: [[openspec:activity-log#Reverting a logged change]]
  async revertEntry(e: LogEntry, day: string): Promise<{ reverted: number; missed: number }> {
    this.releaseHolds();
    const kind = revertKind(e);
    const records = logRecords(e);
    if (!kind) return { reverted: 0, missed: records.length };
    const line = formatLogEntry(e).join("\n");
    const listOf = await this.loggedLists({ day, time: e.time, is: (x) => formatLogEntry(x).join("\n") === line });
    const plans: { rec: (typeof records)[number]; hit: TaskHit; target?: ListInfo }[] = [];
    const claimed = new Set<TaskNode>();
    for (const rec of records) {
      const f = rec.fields;
      if (f.next) continue;
      const list = listOf(kind === "list" ? f.to : f.list).list;
      if (!list) continue;
      let found: TaskNode | null = null;
      const matches = (t: TaskNode) =>
        !claimed.has(t) &&
        t.title === rec.title &&
        (kind === "date" ? (t.due ?? "none") === f.to : kind === "status" ? statusWord(t.status) === f.to : true);
      if (kind === "list") found = list.tasks.find(matches) ?? null;
      else
        walkTasks(list.tasks, (t) => {
          if (!found && matches(t)) found = t;
        });
      if (!found) continue;
      const target = kind === "list" ? listOf(f.from).list : undefined;
      if (kind === "list" && (!target || target === list)) continue;
      claimed.add(found);
      plans.push({ rec, hit: { list, task: found }, target });
    }
    const missed = records.length - plans.length;
    if (!plans.length) return { reverted: 0, missed };
    const affected = [...new Set(plans.flatMap((p) => (p.target ? [p.hit.list, p.target] : [p.hit.list])))];
    const label = phraseOf(e.kind, e.title, e.count, e.fields);
    const undo = this.pushUndo(tr("undo.revert", { label }), affected);
    for (const { rec, hit, target } of plans) {
      const f = rec.fields;
      const t = hit.task;
      if (kind === "date") {
        t.due = f.from === "none" ? null : f.from;
        const before = f.postponed?.split("→")[0]?.trim();
        if (before !== undefined && /^\d+$/.test(before)) t.postponed = Number(before);
        // A multi-day task moved with its start date goes back as a whole
        const [startBefore, startAfter] = f.start?.split("→").map((x) => x.trim()) ?? [];
        if (startAfter !== undefined && (t.startDate ?? "none") === startAfter) t.startDate = startBefore === "none" ? null : startBefore;
      } else if (kind === "status") {
        t.status = statusOfWord(f.from);
        t.completedAt = isOpenStatus(t.status) ? null : f.completed || today();
      } else if (target) {
        const d = detachTask(hit.list.tasks, t.id);
        if (d) target.tasks.push(d);
      }
    }
    this.log({ kind: "revert", title: e.title, count: e.count, fields: { of: e.kind, ...pickFields(e.fields, ["list", "to", "parent"]) }, tasks: [] }, undo);
    await this.saveAll(affected);
    return { reverted: plans.length, missed };
  }

  /** Move a task to a day; a shelved task is taken off the shelf (and keeps its postponed count when moved to its own date) */
  // @tg: implements:: [[openspec:task-operations#Postponed counter]]
  // @tg: implements:: [[openspec:task-operations#Shelving tasks]] {reviewed: "fp:c7f913b780e5"}
  async postpone(id: string, dateStr: string) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit) return;
    const t = hit.task;
    // Moving a task to the day it has already, off the shelf and without a count to reset, changes nothing: no undo
    // step and no write (so touch devices show no undo notice for it)
    const was = JSON.stringify({ ...t, children: undefined });
    const undo = this.pushUndo(tr("undo.reschedule", { title: t.title }), [hit.list]);
    const before = { due: t.due, postponed: t.postponed || 0 };
    rescheduleTask(t, dateStr);
    if (JSON.stringify({ ...t, children: undefined }) === was) {
      this.discardUndo(undo);
      return;
    }
    this.log(rescheduleDraft(hit.list, t, before), undo);
    await this.persist(hit.list);
  }

  /**
   * Tasks dropped in the timeline or in "Schedule" on the day `dateStr`: on its hour `hour` (keeping the minutes when a
   * task's time is already in that hour), with `hour` null on the day's "All day" strip or area (removing the time), or
   * with "keep" on its heading (the time stays). A multi-day task keeps its length: dragged from a day of its range
   * (`fromDay`) it moves by the days between `fromDay` and `dateStr`, otherwise its date becomes `dateStr` and its
   * start date moves along. The postponed count follows `postpone`, a shelved task is taken off the shelf, a subtask
   * becomes a top-level task; a completed task moved to another day gets that day as its completion date. One undo
   * step; nothing is written when nothing changes. Returns how many tasks changed
   */
  // @tg: implements:: [[openspec:planning-boards#Timeline drops]]
  // @tg: implements:: [[openspec:planning-boards#Dropping a multi-day task in the timeline]]
  // @tg: implements:: [[openspec:planning-boards#Shelf in the board layout]]
  // @tg: implements:: [[openspec:planning-boards#Schedule interactions]]
  async dropInTimeline(ids: string | string[], dateStr: string, hour: number | null | "keep", fromDay: string | null = null): Promise<number> {
    return this.applyDrop([ids].flat(), "reschedule", (t) => dropAtHour(t, dateStr, hour, fromDay), { toTopLevel: true });
  }

  /** Tasks dropped on the day `dateStr` as a whole (see `dropOnDate`); subtasks become top-level tasks. One undo step; returns how many changed */
  // @tg: implements:: [[openspec:task-operations#Dropping a completed task on a day]]
  async dropOnDay(ids: string[], dateStr: string, byCompletion = false): Promise<number> {
    const anyOpen = ids.some((id) => isOpenStatus(this.find(id)?.task.status));
    return this.applyDrop(ids, anyOpen ? "reschedule" : "edit", (t) => dropOnDate(t, dateStr, byCompletion), { toTopLevel: true });
  }

  /**
   * Drag and drop onto something that stands for a property (a quadrant, a repeat rule, a person, the shelf, a tag, a
   * day): `change` gives it to each of the tasks among `ids` that are not inside another of them, or returns false to
   * leave the task as it is. It replaces values, never edits them in place: it is tried on a copy first. With
   * `toTopLevel`, subtasks become top-level tasks right after the top-level task they belong to. With `nested`, tasks
   * inside another of them get the change too. One undo step; nothing is written when nothing changes. Returns how many
   * tasks changed
   */
  // @tg: implements:: [[openspec:task-operations#Drops that set what a card stands for]]
  // @tg: implements:: [[openspec:task-operations#Dragging a batch selection]]
  async applyDrop(
    ids: string[],
    kind: keyof typeof DROP_LABELS,
    change: (t: TaskNode, list: ListInfo) => void | false,
    { toTopLevel = false, nested = false }: { toTopLevel?: boolean; nested?: boolean } = {}
  ): Promise<number> {
    this.releaseHolds();
    const hits = (nested ? this.hits(ids) : this.outermostHits(ids)).filter((h) => {
      const copy = { ...h.task, children: [] };
      const was = JSON.stringify(copy);
      if (change(copy, h.list) === false) return false;
      return (toTopLevel && !h.list.tasks.includes(h.task)) || JSON.stringify(copy) !== was;
    });
    if (!hits.length) return 0;
    const affected = listsOf(hits);
    const [one, many] = DROP_LABELS[kind];
    this.pushUndo(hits.length === 1 ? tr(one, { title: hits[0].task.title }) : tr(many, { count: hits.length }), affected, { kind, hits });
    if (toTopLevel) this.liftToTopLevel(hits);
    for (const h of hits) change(h.task, h.list);
    await this.saveAll(affected);
    return hits.length;
  }

  /**
   * Move a task to the target list.
   * - beforeTaskId: insert before that task;
   * - toEnd: move to the end even within the same list (used for dragging to the end of a list).
   */
  // @tg: implements:: [[openspec:task-operations#Moving tasks between lists]]
  // @tg: implements:: [[openspec:task-operations#Manual order within lists]]
  async moveTask(id: string, targetName: string, beforeTaskId?: string | null, toEnd = false): Promise<string | null> {
    this.releaseHolds();
    if (beforeTaskId === id) return id;
    const hit = this.find(id);
    if (hit && beforeTaskId && findTask(hit.task.children, beforeTaskId)) return id;
    const target = this.list(targetName);
    if (!hit || !target) return null;
    const own = target === hit.list;
    if (own && !beforeTaskId && !toEnd) return id;
    const next = placeBefore(target.tasks, [hit.task], idOf, beforeTaskId);
    if (sameOrder(next, target.tasks)) return id;
    const title = hit.task.title;
    await this.moveHits([hit], target, target.tasks, next, own ? tr("undo.reorder", { title }) : tr("undo.move", { title, targetName }), own ? "reorder" : "move");
    return id;
  }

  /** The parent task of a subtask, or null for a top-level task (or an unknown id) */
  parentOf(id: string): TaskNode | null {
    for (const l of this.lists) {
      let parent: TaskNode | null = null;
      walkTasks(l.tasks, (t, p) => {
        if (t.id === id) parent = p;
      });
      if (parent) return parent;
    }
    return null;
  }

  /**
   * Move the task `id` under the task `parentId`, before its subtask `beforeId` (at the end of its subtasks if
   * `beforeId` is empty). The parent can be in the same task, another task or another list; the task keeps its
   * own subtasks and note. A top-level task becomes a subtask this way (a drop among the subtasks of a task). Refused
   * when the parent is the task itself or lies inside it.
   */
  // @tg: implements:: [[openspec:task-operations#Manual order of subtasks]]
  async moveSubtask(id: string, parentId: string, beforeId: string | null): Promise<boolean> {
    this.releaseHolds();
    if (id === beforeId || id === parentId) return false;
    const hit = this.find(id);
    const target = this.find(parentId);
    const from = this.parentOf(id);
    if (!hit || !target) return false;
    if (findTask(hit.task.children, parentId)) return false;
    const siblings = target.task.children;
    if (beforeId && !siblings.some((c) => c.id === beforeId)) return false;
    const next = placeBefore(siblings, [hit.task], idOf, beforeId);
    if (sameOrder(next, siblings)) return false;
    const title = hit.task.title;
    const parent = target.task.title;
    if (from === target.task) await this.moveHits([hit], target.list, siblings, next, tr("undo.reorder", { title }), "reorder");
    else await this.moveHits([hit], target.list, siblings, next, tr("undo.moveSubtask", { title, parent }), "move-subtask", { fields: { parent } });
    return true;
  }

  /** Undo entries of "Move to new task" operations that can still be cancelled, by the id of the new task */
  private newTaskMoves = new Map<string, { entry: UndoEntry; subId: string; parentId: string; index: number }>();

  /**
   * "Move to new task": move the subtask `id` into a new top-level task, inserted right after the top-level task it
   * belongs to. The new task copies its title and other fields from the subtask's parent (not its id, block id,
   * created date, subtasks, estimate, spent time, links, blockers or waiting for). Returns the new task's id, or null for a top-level task. Until
   * `endMoveToNewTask(newId)`, `cancelMoveToNewTask(newId)` puts everything back.
   */
  // @tg: implements:: [[openspec:task-operations#Moving a subtask to a new task]]
  async moveToNewTask(id: string): Promise<string | null> {
    this.releaseHolds();
    const hit = this.find(id);
    const parent = this.parentOf(id);
    if (!hit || !parent) return null;
    const top = this.topLevelOf(hit.list, parent);
    const index = parent.children.indexOf(hit.task);
    const entry = this.pushUndo(tr("undo.moveToNewTask", { title: hit.task.title }), [hit.list]);
    this.log({ kind: "move-to-new-task", title: hit.task.title, count: null, fields: { list: hit.list.name }, tasks: [] }, entry);
    const detached = detachTask(hit.list.tasks, id);
    if (!detached) return null;
    const node: TaskNode = {
      ...blankNode(),
      title: parent.title,
      status: parent.status,
      createdAt: this.createdDate(),
      startDate: parent.startDate,
      due: parent.due,
      deadline: parent.deadline,
      time: parent.time,
      repeat: parent.repeat,
      important: parent.important,
      urgent: parent.urgent,
      shelved: parent.shelved,
      proposed: parent.proposed,
      completedAt: parent.completedAt,
      postponed: parent.postponed,
      order: parent.order,
      tags: [...parent.tags],
      note: [...parent.note],
      goals: [...(parent.goals || [])],
      ...copyPlaceholders(parent, ["startDate", "due", "deadline", "time", "repeat", "important", "urgent", "shelved", "proposed", "completedAt", "postponed", "order", "goals"]),
      children: [detached],
    };
    hit.list.tasks.splice(hit.list.tasks.indexOf(top) + 1, 0, node);
    this.newTaskMoves.set(node.id, { entry, subId: id, parentId: parent.id, index });
    await this.persist(hit.list);
    return node.id;
  }

  /** Keep the task created by `moveToNewTask`: it can no longer be cancelled (undo still works) */
  endMoveToNewTask(newId: string) {
    this.newTaskMoves.delete(newId);
  }

  /**
   * Cancel `moveToNewTask`: the subtask goes back to its parent and position, and the new task is removed. Restores
   * the file exactly as it was when nothing else changed it in between; otherwise puts the subtask back by hand.
   */
  // @tg: implements:: [[openspec:task-operations#Moving a subtask to a new task]]
  async cancelMoveToNewTask(newId: string): Promise<boolean> {
    this.releaseHolds();
    const move = this.newTaskMoves.get(newId);
    if (!move) return false;
    this.newTaskMoves.delete(newId);
    if (this.undoStack[this.undoStack.length - 1] === move.entry) {
      await this.undo();
      return true;
    }
    const hit = this.find(newId);
    const parent = this.find(move.parentId);
    const sub = this.find(move.subId);
    if (!hit || !parent || !sub || parent.list !== hit.list || sub.list !== hit.list || findTask(sub.task.children, move.parentId)) return false;
    const undo = this.pushUndo(tr("undo.moveSubtask", { title: sub.task.title, parent: parent.task.title }), [hit.list]);
    this.log({ kind: "move-subtask", title: sub.task.title, count: null, fields: { list: hit.list.name, parent: parent.task.title }, tasks: [] }, undo);
    const detached = detachTask(hit.list.tasks, move.subId);
    if (!detached) return false;
    parent.task.children.splice(Math.min(move.index, parent.task.children.length), 0, detached);
    // The new task goes too, unless something else was added under it in the meantime
    if (!hit.task.children.length) removeTask(hit.list.tasks, newId);
    await this.persist(hit.list);
    return true;
  }

  /**
   * Move the task `id` right before or after its sibling `targetId` (e.g. a subtask among the other subtasks of its parent),
   * keeping its note and subtasks. Returns false if they aren't siblings or the order didn't change.
   */
  // @tg: implements:: [[openspec:task-detail#Reordering subtasks]]
  async reorderSibling(id: string, targetId: string, after: boolean): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || id === targetId) return false;
    const siblings = findSiblingsOf(hit.list.tasks, hit.task);
    if (!siblings || !siblings.some((x) => x.id === targetId)) return false;
    const from = siblings.indexOf(hit.task);
    const rest = siblings.filter((x) => x !== hit.task);
    const to = rest.findIndex((x) => x.id === targetId) + (after ? 1 : 0);
    if (to === from) return false;
    const undo = this.pushUndo(tr("undo.reorder", { title: hit.task.title }), [hit.list]);
    this.log({ kind: "reorder", title: hit.task.title, count: null, fields: { list: hit.list.name }, tasks: [] }, undo);
    siblings.splice(from, 1);
    siblings.splice(to, 0, hit.task);
    await this.persist(hit.list, true);
    return true;
  }

  /** The tasks that get another number when the tasks `ids` of a day are numbered 1..n in this order */
  private orderChanges(ids: string[]): OrderChange[] {
    return ids.flatMap((id, i) => this.hits([id], (h) => h.task.order !== i + 1).map((h) => ({ ...h, order: i + 1 })));
  }

  /**
   * Reschedule a task to `dateStr` as `postpone` does, and place it in that day's manual order before `beforeId`
   * (`dayIds`: the day's open tasks in display order, without the task). With `toTopLevel` a subtask first becomes a
   * top-level task right after the top-level task it belongs to. Undoable in one step
   */
  // @tg: implements:: [[openspec:task-operations#Manual order within a day]]
  async rescheduleIntoDay(id: string, dateStr: string, dayIds: string[], beforeId: string | null, { toTopLevel = false }: { toTopLevel?: boolean } = {}): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || id === beforeId) return false;
    const changes = this.orderChanges(placeBefore(dayIds, [id], String, beforeId));
    const affected = listsOf([hit, ...changes]);
    const undo = this.pushUndo(tr("undo.reschedule", { title: hit.task.title }), affected);
    const before = { due: hit.task.due, postponed: hit.task.postponed || 0 };
    if (toTopLevel) this.liftToTopLevel([hit]);
    rescheduleTask(hit.task, dateStr);
    this.log(rescheduleDraft(hit.list, hit.task, before), undo);
    setOrder(changes);
    await this.saveAll(affected);
    return true;
  }

  /**
   * Day view manual sort: move `id` before `beforeId` (to the end if `beforeId` is empty),
   * then number the tasks in `dayIds` 1..n in the new order, writing the `[order::n]` field.
   * Only lists containing tasks whose index changed are rewritten; the whole operation can be undone in one step.
   */
  // @tg: implements:: [[openspec:task-operations#Manual order within a day]] {reviewed: "fp:01609bedf642"}
  async reorderDay(dayIds: string[], id: string, beforeId: string | null): Promise<boolean> {
    this.releaseHolds();
    if (id === beforeId || !dayIds.includes(id)) return false;
    const changes = this.orderChanges(placeBefore(dayIds, [id], String, beforeId));
    if (!changes.length) return false;
    const hits = this.hits([id]);
    const affected = listsOf(changes);
    this.pushUndo(tr("undo.reorder", { title: hits[0]?.task.title ?? "" }), affected, { kind: "reorder", hits });
    setOrder(changes);
    await this.saveAll(affected);
    return true;
  }

  /** Remove the `[order::n]` field from these tasks (resetting the day view's manual sort); undoable in one step */
  // @tg: implements:: [[openspec:task-operations#Shared day order and reset]]
  async clearOrder(ids: string[]): Promise<number> {
    this.releaseHolds();
    const hits = this.hits(ids, (x) => x.task.order !== null && x.task.order !== undefined);
    if (!hits.length) return 0;
    const affected = listsOf(hits);
    const undo = this.pushUndo(tr("undo.resetOrder", { count: hits.length }), affected);
    this.log(this.batchDraft("reset-order", hits, {}, (h) => ({ list: h.list.name })), undo);
    for (const h of hits) h.task.order = null;
    await this.saveAll(affected);
    return hits.length;
  }

  /**
   * Move the top-level tasks `ids` (in this order, from one or more lists) as a block into the list `targetName`: right
   * before its top-level task `ref.before`, right after `ref.after`, or at the end of the list. Returns false when
   * nothing changed. Undoable in one step.
   */
  // @tg: implements:: [[openspec:task-operations#Moving tasks with the keyboard]]
  // @tg: implements:: [[openspec:task-operations#Keyboard moves of a batch selection]]
  // @tg: implements:: [[openspec:task-operations#Keyboard moves across cards]]
  async moveBlock(ids: string[], targetName: string, ref: BlockPlace = {}): Promise<boolean> {
    this.releaseHolds();
    const target = this.list(targetName);
    if (!target) return false;
    const hits = this.hits(ids, (h) => h.list.tasks.includes(h.task));
    if (!hits.length) return false;
    const next = placeBlock(target.tasks, hits.map((h) => h.task), idOf, ref);
    if (!next || sameOrder(next, target.tasks)) return false;
    const title = hits[0].task.title;
    const own = hits.every((h) => h.list === target);
    const label =
      hits.length > 1
        ? own
          ? tr("undo.reorderTasks", { count: hits.length })
          : tr("undo.moveTasks", { count: hits.length, targetName })
        : own
          ? tr("undo.reorder", { title })
          : tr("undo.move", { title, targetName });
    await this.moveHits(hits, target, target.tasks, next, label, own ? "reorder" : "move");
    return true;
  }

  /**
   * Day view manual sort for a block: place the tasks `ids` of the day (`dayIds`: its open tasks in display order)
   * together, in display order, right before `ref.before`, right after `ref.after` or at the end, then number the
   * day's tasks 1..n. Returns false when no number changed. Undoable in one step.
   */
  // @tg: implements:: [[openspec:task-operations#Manual order within a day]]
  // @tg: implements:: [[openspec:task-operations#Keyboard moves of a batch selection]]
  async reorderDayBlock(dayIds: string[], ids: string[], ref: BlockPlace = {}): Promise<boolean> {
    this.releaseHolds();
    const block = dayIds.filter((id) => ids.includes(id));
    if (!block.length) return false;
    const order = placeBlock(dayIds, block, String, ref);
    if (!order) return false;
    const changes = this.orderChanges(order);
    if (!changes.length) return false;
    const hits = this.hits(block);
    const affected = listsOf(changes);
    this.pushUndo(block.length > 1 ? tr("undo.reorderTasks", { count: block.length }) : tr("undo.reorder", { title: hits[0]?.task.title ?? "" }), affected, { kind: "reorder", hits });
    setOrder(changes);
    await this.saveAll(affected);
    return true;
  }

  /**
   * Set the important and urgent flags of each task among `ids` to what `flags` returns for it (null: leave it as it
   * is). Returns the number of tasks changed. Undoable in one step.
   */
  // @tg: implements:: [[openspec:matrix-board#Changing priority with the keyboard]]
  async batchSetPriority(ids: string[], flags: (t: TaskNode) => { important: boolean; urgent: boolean } | null): Promise<number> {
    this.releaseHolds();
    const changes = this.hits(ids)
      .map((h) => ({ ...h, flags: flags(h.task) }))
      .filter((c) => c.flags && (c.flags.important !== c.task.important || c.flags.urgent !== c.task.urgent));
    if (!changes.length) return 0;
    const affected = listsOf(changes);
    this.pushUndo(changes.length > 1 ? tr("undo.editTasks", { count: changes.length }) : tr("undo.edit", { title: changes[0].task.title }), affected, { kind: "edit", hits: changes });
    for (const c of changes) Object.assign(c.task, c.flags);
    await this.saveAll(affected);
    return changes.length;
  }

  /**
   * Paste tasks: move the cut tasks `spec.cutIds`, or add the new tasks `spec.newTasks`, at a paste target, in one undo
   * step. Returns the ids of the pasted tasks (empty when nothing changed).
   *
   * - Position: right after the task `spec.afterId`; as subtasks of its parent when it is a subtask. Otherwise in the
   *   list `spec.list` (after `afterId` when that is one of its top-level tasks, else at the end); without a list, cut
   *   top-level tasks stay where they are in their files and new tasks go to `spec.fallbackList`.
   * - What the target sets on the pasted top-level tasks: the date `spec.date` (as a drop on that day does), the time
   *   `spec.time`, the flags `spec.quad`. With `spec.dayIds` (a day card in manual order: its open tasks in display
   *   order) the day is numbered again with the pasted tasks right after `afterId`, or at the end.
   * - A cut task is not pasted after itself or into its own subtasks. New tasks without a created date get today's
   *   when "Set created date" is on.
   */
  // @tg: implements:: [[openspec:task-clipboard#Pasting cut tasks]] {reviewed: "fp:7cbafe7e44a7"}
  // @tg: implements:: [[openspec:task-clipboard#Pasting copied tasks]] {reviewed: "fp:7cbafe7e44a7"}
  // @tg: implements:: [[openspec:task-clipboard#Paste target]] {reviewed: "fp:7cbafe7e44a7"}
  // @tg: implements:: [[openspec:task-clipboard#Paste position]] {reviewed: "fp:7cbafe7e44a7"}
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]] {reviewed: "fp:7cbafe7e44a7"}
  async pasteTasks(spec: PasteSpec): Promise<string[]> {
    this.releaseHolds();
    const anchor = spec.afterId ? this.find(spec.afterId) : null;
    const parent = anchor ? this.parentOf(anchor.task.id) : null;
    const listTarget = spec.list ? (this.list(spec.list) ?? null) : null;
    let moving = spec.cutIds ? this.outermostHits(spec.cutIds) : [];
    if (anchor) moving = moving.filter((h) => h.task !== anchor.task && !findTask(h.task.children, anchor.task.id));
    const fresh = spec.newTasks ?? [];
    const named = (name: string | null | undefined) => (name ? this.list(name) : undefined);
    const newListOf = (i: number): ListInfo | undefined =>
      parent ? anchor!.list : (listTarget ?? named(spec.sourceLists?.[i]) ?? named(spec.fallbackList) ?? anchor?.list ?? this.lists[0]);
    const newLists = fresh.map((_, i) => newListOf(i));
    if (!moving.length && (!fresh.length || newLists.some((l) => !l))) return [];

    /** Where a placed task goes: under the anchor's parent, into a list (after the anchor if it is there), or nowhere (stays) */
    const destOf = (h: TaskHit): ListInfo | null => {
      if (parent) return anchor!.list;
      if (listTarget) return listTarget;
      // A cut subtask becomes a top-level task of its own list; a cut top-level task stays in its place
      return h.list.tasks.includes(h.task) ? null : h.list;
    };
    const placedIds = moving.length ? moving.map((h) => h.task.id) : fresh.map((t) => t.id);
    const topLevel = !parent;

    // The day's new numbering, known before anything changes, so that its lists are part of the undo step
    const orderChanges: { id: string; order: number }[] = [];
    if (topLevel && spec.dayIds) {
      const ids = spec.dayIds.filter((id) => !placedIds.includes(id));
      const i = spec.afterId ? ids.indexOf(spec.afterId) : -1;
      ids.splice(i >= 0 ? i + 1 : ids.length, 0, ...placedIds);
      ids.forEach((id, n) => orderChanges.push({ id, order: n + 1 }));
    }
    const affected = new Set<ListInfo>();
    // Cut blockers pasted into another list keep the links to them working
    const links: { apply: () => void }[] = [];
    for (const h of moving) {
      affected.add(h.list);
      const d = destOf(h);
      if (d) affected.add(d);
      if (d && d !== h.list) {
        const x = this.blockerLinksTo([h.task], h.list, d);
        for (const l of x.lists) affected.add(l);
        links.push(x);
      }
    }
    for (const l of newLists) affected.add(l!);
    for (const c of orderChanges) {
      const hit = this.find(c.id);
      if (hit && hit.task.order !== c.order) affected.add(hit.list);
    }
    const typed = this.typedBlockers(spec.typed ? fresh.map((task, i) => ({ task, list: newLists[i]! })) : [], parent?.id);
    for (const l of typed.lists) affected.add(l);
    const count = moving.length || fresh.length;
    this.pushUndo(
      spec.undoLabel ?? (count === 1 ? tr("undo.paste", { title: (moving[0]?.task ?? fresh[0]).title }) : tr("undo.pasteTasks", { count })),
      [...affected],
      moving.length ? { kind: "paste", hits: moving } : { kind: "paste", hits: fresh.map((task, i) => ({ task, list: newLists[i]! })), added: true }
    );
    typed.apply();

    const placed: TaskNode[] = [];
    /** Tasks inserted right after the anchor so far: the next ones go after them, keeping the clipboard's order */
    let insertedAfterAnchor = 0;
    const insert = (dest: ListInfo, nodes: TaskNode[]) => {
      if (!nodes.length) return;
      const siblings = parent ? parent.children : dest.tasks;
      const i = anchor ? siblings.indexOf(anchor.task) : -1;
      siblings.splice(i >= 0 ? i + 1 + insertedAfterAnchor : siblings.length, 0, ...nodes);
      if (i >= 0) insertedAfterAnchor += nodes.length;
    };
    if (moving.length) {
      for (const h of moving) {
        const dest = destOf(h);
        if (dest) {
          const d = detachTask(h.list.tasks, h.task.id);
          if (d) insert(dest, [d]);
        }
        placed.push(h.task);
      }
      for (const x of links) x.apply();
    } else {
      const created = this.createdDate();
      if (created) {
        walkTasks(fresh, (t) => {
          if (!t.createdAt && !t.placeholders?.createdAt) t.createdAt = created;
        });
      }
      fresh.forEach((t, i) => insert(newLists[i]!, [t]));
      placed.push(...fresh);
    }

    if (topLevel) {
      for (const t of placed) {
        if (spec.date) rescheduleTask(t, spec.date);
        if (spec.time) t.time = spec.time;
        if (spec.quad) {
          t.important = spec.quad.important;
          t.urgent = spec.quad.urgent;
        }
      }
      for (const c of orderChanges) {
        const t = placed.find((p) => p.id === c.id) ?? this.find(c.id)?.task;
        if (t) t.order = c.order;
      }
    }
    await this.saveAll(affected);
    return placed.map((t) => t.id);
  }

  /**
   * "Duplicate": each task among `ids` that is not inside another of them gets an open copy (see `copyForDuplicate`)
   * right after it, among the top-level tasks of its list or under the same parent. Copies get today's created date when
   * "Set created date" is on. One undo step over all affected lists; returns the ids of the copies, in the order of `ids`.
   */
  // @tg: implements:: [[openspec:task-operations#Duplicating tasks]]
  // @tg: implements:: [[openspec:task-operations#Batch actions on subtasks]]
  async duplicateTasks(ids: string[]): Promise<string[]> {
    this.releaseHolds();
    const hits = this.outermostHits(ids);
    if (!hits.length) return [];
    const copies = hits.map((h) => ({ list: h.list, task: copyForDuplicate(h.task) }));
    const one = copies.length === 1;
    const label = one ? tr("undo.duplicate", { title: hits[0].task.title }) : tr("undo.duplicateTasks", { count: copies.length });
    const lists = [...new Set(hits.map((h) => h.list))];
    this.pushUndo(label, lists, { kind: "duplicate", hits: copies, added: true });
    const created = this.createdDate();
    hits.forEach((h, i) => {
      const copy = copies[i].task;
      if (created) {
        walkTasks([copy], (t) => {
          if (!t.placeholders?.createdAt) t.createdAt = created;
        });
      }
      const siblings = this.parentOf(h.task.id)?.children ?? h.list.tasks;
      siblings.splice(siblings.indexOf(h.task) + 1, 0, copy);
    });
    for (const l of lists) await this.persist(l, false);
    this.trigger("update");
    return copies.map((c) => c.task.id);
  }

  /** Returns today when "Set created date" is enabled, otherwise null */
  // @tg: implements:: [[openspec:task-file-format#Created date]]
  createdDate(): string | null {
    return this.getSettings().setCreatedDate ? today() : null;
  }

  /** Generate the next instance of a completed repeating task (with a built-in duplicate check, so reopening and completing again doesn't create duplicates) */
  // @tg: implements:: [[openspec:task-operations#Next occurrence of repeating tasks]]
  // @tg: implements:: [[openspec:task-operations#Next occurrence keeps goals]]
  // @tg: implements:: [[openspec:task-operations#Time fields when tasks are copied or moved]]
  // @tg: implements:: [[openspec:task-operations#Deadline of the next occurrence]]
  // @tg: implements:: [[decisions#Repeats keep the distance to the deadline]]
  private spawnNextRepeatIfNeeded(list: ListInfo, t: TaskNode): string | null {
    if (!t.repeat) return null;
    // A deadline-only task repeats from its deadline and stays deadline-only; otherwise the deadline keeps its distance
    const deadlineOnly = isDeadlineOnly(t);
    const baseDate = deadlineOnly ? t.deadline! : t.due || today();
    const next = nextOccurrence(t.repeat, baseDate);
    if (!next) return null;
    const nextDue = deadlineOnly ? null : next;
    // A multi-day task keeps its length: the start date moves by as many days as the date
    const nextStart = t.startDate && t.due ? fmtDate(addDays(parseDate(next)!, diffDays(t.due, t.startDate))) : null;
    const nextDeadline = deadlineOnly ? next : t.deadline ? fmtDate(addDays(parseDate(next)!, diffDays(baseDate, t.deadline))) : null;
    const siblings = findSiblingsOf(list.tasks, t) || list.tasks;
    const alreadyExists = siblings.some(
      (x) =>
        x !== t &&
        isOpenStatus(x.status) &&
        // A reopened task keeps its completion note, which the next occurrence never had
        (x.title === t.title || t.title.startsWith(`${x.title} -> `)) &&
        x.repeat === t.repeat &&
        (deadlineOnly ? !x.due && x.deadline === next : x.due === next)
    );
    if (alreadyExists) return null;
    const createdAt = this.createdDate();
    const cloneSub = (c: TaskNode): TaskNode => {
      const children = c.children.map(cloneSub);
      return {
        ...blankNode(),
        createdAt,
        title: c.title,
        important: c.important,
        urgent: c.urgent,
        estimate: c.estimate,
        tags: [...(c.tags || [])],
        note: [...c.note],
        goals: [...(c.goals || [])],
        links: copyLinks(c, children),
        ...copyPlaceholders(c, ["important", "urgent", "estimate", "goals", "source", "link"]),
        children,
      };
    };
    const children = t.children.map(cloneSub);
    const copy: TaskNode = {
      ...blankNode(),
      createdAt,
      title: t.title,
      startDate: nextStart,
      due: nextDue,
      deadline: nextDeadline,
      // A proposed time belongs to its day
      time: t.proposed ? null : t.time,
      repeat: t.repeat,
      important: t.important,
      urgent: t.urgent,
      shelved: t.shelved,
      order: t.order,
      // The estimate is planned for every occurrence; the time spent stays with the completed one
      estimate: t.estimate,
      tags: [...(t.tags || [])],
      note: [...t.note],
      goals: [...(t.goals || [])],
      ...copyPlaceholders(t, ["startDate", "deadline", ...(t.proposed ? [] : ["time" as const]), "important", "urgent", "shelved", "order", "estimate", "goals", "source", "link"]),
      links: copyLinks(t, children),
      children,
    };
    const idx = siblings.indexOf(t);
    if (idx >= 0) siblings.splice(idx + 1, 0, copy);
    else siblings.push(copy);
    return next;
  }

  // ---------- Blockers and waiting ----------

  /** A new block id for a task in `list`: six lowercase letters or digits, used by no block in the file */
  // @tg: implements:: [[decisions#Block ids only on blockers]]
  private newBlockId(list: ListInfo): string {
    const taken = new Set<string>();
    walkTasks(list.tasks, (t) => {
      if (t.blockId) taken.add(t.blockId.toLowerCase());
    });
    const text = (list.pending ?? list.source ?? "").toLowerCase();
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    for (;;) {
      let id = "";
      for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
      if (!taken.has(id) && !text.includes(`^${id}`)) return id;
    }
  }

  /**
   * The open top-level tasks that can be chosen as blockers of the task `id`: not the task itself, its parent, a blocker
   * it already has, or a task it blocks directly or through other tasks. The tasks of its own list come first.
   */
  // @tg: implements:: [[openspec:task-dependencies#Choosing blockers]]
  // @tg: implements:: [[decisions#Only top-level tasks are offered as blockers]]
  blockerCandidates(id: string): TaskHit[] {
    const hit = this.find(id);
    if (!hit) return [];
    const parent = this.parentOf(id);
    const current = new Set(this.deps.blockers(hit.task).flatMap((b) => (b.target?.kind === "task" ? [b.target.task] : [])));
    const out: TaskHit[] = [];
    const lists = [hit.list, ...this.lists.filter((l) => l !== hit.list)];
    for (const l of lists) {
      for (const t of l.tasks) {
        if (!isOpenStatus(t.status) || t === hit.task || t === parent || current.has(t)) continue;
        if (this.deps.dependsOn(t, hit.task)) continue;
        out.push({ list: l, task: t });
      }
    }
    return out;
  }

  /** The link to a task as a blocker of a task in `from`; the blocker gets a block id if it has none */
  private blockerLink(blocker: TaskHit, from: ListInfo): string {
    if (!blocker.task.blockId) blocker.task.blockId = this.newBlockId(blocker.list);
    return `${this.deps.linkText(blocker.list.path, from.path)}#^${blocker.task.blockId}`;
  }

  /**
   * The task that a blocker typed in quick add names by its title, for a task in the list `listName`; null for none.
   * Left out are the task `insideId` with the tasks it is in, and those that already wait for `waitsFor`
   */
  // @tg: implements:: [[openspec:quick-add-parsing#Blockers by title]]
  blockerByTitle(link: string, listName: string | null, insideId?: string, waitsFor?: TaskNode): TaskHit | null {
    const own = listName ? this.list(listName) : undefined;
    const lists = own ? [own, ...this.lists.filter((l) => l !== own)] : this.lists;
    return findBlockerByTitle(lists, link, (t) => (!!insideId && !!findTask([t], insideId)) || (!!waitsFor && this.deps.dependsOn(t, waitsFor)));
  }

  /**
   * The blockers of new tasks (and their subtasks) that name a task by its title: `lists` are the lists of those tasks,
   * and `apply` replaces each such link with one to the task, which gets a block id if it has none. The links `given` by
   * a script, or that an edited task has, stay as they are. `insideId` and `waitsFor` are those of `blockerByTitle`.
   */
  private typedBlockers(added: { task: TaskNode; list: ListInfo }[], insideId?: string, given: readonly string[] = [], waitsFor?: TaskNode): { lists: ListInfo[]; apply: () => void } {
    const found: { task: TaskNode; list: ListInfo; link: string; blocker: TaskHit }[] = [];
    for (const { task: top, list } of added) {
      walkTasks([top], (task) => {
        for (const link of task.blockedBy ?? []) {
          const blocker = given.includes(link) ? null : this.blockerByTitle(link, list.name, insideId, waitsFor);
          if (blocker) found.push({ task, list, link, blocker });
        }
      });
    }
    return {
      lists: [...new Set(found.map((f) => f.blocker.list))],
      apply: () => {
        for (const f of found) f.task.blockedBy = uniq(f.task.blockedBy!.map((l) => (l === f.link ? this.blockerLink(f.blocker, f.list) : l)));
      },
    };
  }

  /**
   * Add the task `blockerId` as a blocker of the task `id`: the blocker gets a block id if it has none, and the task a
   * link to it with the shortest link text that leads to the blocker's file. One undo step, also across two lists.
   */
  // @tg: implements:: [[openspec:task-dependencies#Choosing blockers]]
  async addBlocker(id: string, blockerId: string): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    const blocker = this.find(blockerId);
    if (!hit || !blocker || hit.task === blocker.task) return false;
    this.pushUndo(tr("undo.addBlocker", { title: hit.task.title }), [hit.list, blocker.list], { kind: "add-blocker", hits: [hit] });
    const link = this.blockerLink(blocker, hit.list);
    hit.task.blockedBy = [...new Set([...(hit.task.blockedBy || []), link])];
    await this.saveAll([blocker.list, hit.list]);
    return true;
  }

  /**
   * The links that make `blockers` the blockers of `task` (null: a new task) in `target`: a blocker the task has keeps
   * its link as written. `lists` are the lists with a blocker that needs a block id first, which `assign` gives (call it
   * once these lists are in the undo step, and save them)
   */
  // @tg: implements:: [[openspec:plugin-api#Deadline, times and links from a script]] {confidence: partial}
  private planBlockers(blockers: BlockerSpec[], task: TaskNode | null, target: ListInfo): { links: string[]; lists: ListInfo[]; assign: () => void } {
    const current = task ? this.deps.blockers(task) : [];
    const ids = new Map<TaskNode, string>();
    const lists = new Set<ListInfo>();
    const links = new Set<string>();
    for (const spec of blockers) {
      if ("link" in spec) {
        links.add(spec.link);
        continue;
      }
      const hit = this.find(spec.id);
      if (!hit) continue;
      const own = current.find((b) => b.target?.kind === "task" && b.target.task === hit.task);
      if (own) {
        links.add(own.link);
        continue;
      }
      if (!hit.task.blockId && !ids.has(hit.task)) {
        ids.set(hit.task, this.newBlockId(hit.list));
        lists.add(hit.list);
      }
      links.add(`${this.deps.linkText(hit.list.path, target.path)}#^${hit.task.blockId ?? ids.get(hit.task)}`);
    }
    return {
      links: [...links],
      lists: [...lists],
      assign: () => {
        for (const [t, blockId] of ids) t.blockId = blockId;
      },
    };
  }

  /** Remove the blocker link `link` (as written) from the task `id`; the blocker keeps its block id */
  // @tg: implements:: [[openspec:task-dependencies#Blockers in the detail drawer]]
  async removeBlocker(id: string, link: string) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !hit.task.blockedBy?.includes(link)) return;
    this.pushUndo(tr("undo.removeBlocker", { title: hit.task.title }), [hit.list], { kind: "remove-blocker", hits: [hit] });
    hit.task.blockedBy = hit.task.blockedBy.filter((l) => l !== link);
    await this.persist(hit.list);
  }

  /**
   * Let the task `id` wait for a person (`entry`: a wikilink or a plain name). The first person sets the since date to
   * today; a person the task already waits for is not added again (returns false)
   */
  // @tg: implements:: [[openspec:waiting-for#Marking a task as waiting]]
  // @tg: implements:: [[openspec:waiting-for#Waiting status from the waiting actions]]
  async addWaiting(id: string, entry: string, samePerson: (a: string, b: string) => boolean = (a, b) => a.toLowerCase() === b.toLowerCase()): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    const value = entry.trim();
    if (!hit || !value) return false;
    const t = hit.task;
    if ((t.waiting || []).some((w) => samePerson(w, value))) return false;
    this.pushUndo(tr("undo.waiting", { title: t.title }), [hit.list], { kind: "waiting", hits: [hit] });
    if (!t.waiting?.length) t.since = today();
    t.waiting = [...(t.waiting || []), value];
    t.status = waitingStatusChange(t.status, true) ?? t.status;
    await this.persist(hit.list);
    return true;
  }

  /** Stop waiting for one person; without people left the since date goes too */
  // @tg: implements:: [[openspec:waiting-for#Waiting in the detail drawer]]
  async removeWaiting(id: string, entry: string) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !hit.task.waiting?.includes(entry)) return;
    const t = hit.task;
    this.pushUndo(tr("undo.edit", { title: t.title }), [hit.list], { kind: "edit", hits: [hit] });
    t.waiting = t.waiting.filter((w) => w !== entry);
    if (!t.waiting.length) {
      t.since = null;
      t.status = waitingStatusChange(t.status, false) ?? t.status;
    }
    await this.persist(hit.list);
  }

  /** Change the since date of a waiting task */
  // @tg: implements:: [[openspec:waiting-for#Waiting in the detail drawer]]
  async setWaitingSince(id: string, date: string | null) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !hit.task.waiting?.length || (hit.task.since ?? null) === date) return;
    this.pushUndo(tr("undo.edit", { title: hit.task.title }), [hit.list], { kind: "edit", hits: [hit] });
    hit.task.since = date;
    await this.persist(hit.list);
  }

  /** "Answer received": the task no longer waits; the waiting and since fields are removed */
  // @tg: implements:: [[openspec:waiting-for#Follow up and answer received]]
  // @tg: implements:: [[openspec:waiting-for#Waiting status from the waiting actions]]
  async answerReceived(id: string) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !hit.task.waiting?.length) return;
    this.pushUndo(tr("undo.answerReceived", { title: hit.task.title }), [hit.list], { kind: "answer-received", hits: [hit] });
    hit.task.waiting = [];
    hit.task.since = null;
    hit.task.status = waitingStatusChange(hit.task.status, false) ?? hit.task.status;
    await this.persist(hit.list);
  }

  /** "Follow up": give the task the date `dateStr` and nothing else (the people, the since date and the postponed count stay) */
  // @tg: implements:: [[openspec:waiting-for#Follow up and answer received]]
  // @tg: implements:: [[decisions#Follow up sets a date and nothing else]]
  async followUp(id: string, dateStr: string) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit) return;
    this.pushUndo(tr("undo.followUp", { title: hit.task.title }), [hit.list], { kind: "follow-up", hits: [hit] });
    hit.task.due = dateStr;
    await this.persist(hit.list);
  }

  // ---------- Links ----------

  /** Add a link (as written) after the subtasks and links of the task `id`; false if the task already has it */
  // @tg: implements:: [[openspec:task-links#Adding links in the drawer]]
  async addLink(id: string, target: string): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || hit.task.links.some((l) => l.target === target)) return false;
    this.pushUndo(tr("undo.addLink", { title: hit.task.title }), [hit.list], { kind: "add-link", hits: [hit] });
    hit.task.links.push({ type: "link", target, after: [...hit.task.children] });
    await this.persist(hit.list);
    return true;
  }

  /** Remove a link (as written) from the task `id` */
  // @tg: implements:: [[openspec:task-links#Links in the drawer]]
  async removeLink(id: string, target: string) {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !hit.task.links.some((l) => l.target === target)) return;
    this.pushUndo(tr("undo.removeLink", { title: hit.task.title }), [hit.list], { kind: "remove-link", hits: [hit] });
    hit.task.links = hit.task.links.filter((l) => l.target !== target);
    await this.persist(hit.list);
  }

  /**
   * Move a subtask or link of the task `id` right before or after another one (keys: see `itemKey`). Returns false if
   * the order didn't change
   */
  // @tg: implements:: [[openspec:task-detail#Reordering subtasks]]
  // @tg: implements:: [[openspec:task-links#Links among subtasks]]
  async reorderItem(id: string, key: string, targetKey: string, after: boolean): Promise<boolean> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || key === targetKey) return false;
    const items = taskItems(hit.task);
    const from = items.findIndex((it) => itemKey(it) === key);
    if (from < 0) return false;
    const [item] = items.splice(from, 1);
    const target = items.findIndex((it) => itemKey(it) === targetKey);
    const to = target + (after ? 1 : 0);
    if (target < 0 || to === from) return false;
    items.splice(to, 0, item);
    const title = item.sub ? item.sub.title : item.link.target;
    this.pushUndo(tr("undo.reorder", { title }), [hit.list], { kind: "reorder", title, count: null, fields: { list: hit.list.name }, tasks: [] });
    setTaskItems(hit.task, items);
    await this.persist(hit.list);
    return true;
  }

  /**
   * The link the subtask `id` can be converted to, or null: for a top-level task, a title no link can be made of, and a
   * subtask with a note, links or subtasks of its own, which a link can't hold
   */
  // @tg: implements:: [[openspec:task-links#Converting between subtasks and links]]
  linkForSubtask(id: string): string | null {
    const hit = this.find(id);
    if (!hit || !this.parentOf(id)) return null;
    const t = hit.task;
    return t.children.length || t.note.length || t.links.length ? null : linkFromText(t.title);
  }

  /** Replace the subtask `id` by a link at its place; false if it can't be converted or its task has the link already */
  // @tg: implements:: [[openspec:task-links#Converting between subtasks and links]]
  async convertToLink(id: string): Promise<boolean> {
    this.releaseHolds();
    const target = this.linkForSubtask(id);
    const hit = this.find(id);
    const parent = this.parentOf(id);
    if (!target || !hit || !parent || parent.links.some((l) => l.target === target)) return false;
    await this.reportUnblocked(async () => {
      const blockerLinks = this.blockerLinksTo([hit.task], hit.list, null);
      this.pushUndo(tr("undo.convertToLink", { title: hit.task.title }), [hit.list, ...blockerLinks.lists], { kind: "convert-to-link", hits: [hit] });
      setTaskItems(
        parent,
        taskItems(parent).map((it) => (it.sub === hit.task ? { link: { type: "link", target, after: [] } } : it))
      );
      blockerLinks.apply();
      await this.saveAll([hit.list, ...blockerLinks.lists]);
    });
    return true;
  }

  /** Replace a link of the task `id` by an open subtask at its place, titled with the link as written */
  // @tg: implements:: [[openspec:task-links#Converting between subtasks and links]]
  async convertToSubtask(id: string, target: string): Promise<string | null> {
    this.releaseHolds();
    const hit = this.find(id);
    if (!hit || !hit.task.links.some((l) => l.target === target)) return null;
    this.pushUndo(tr("undo.convertToSubtask", { title: hit.task.title }), [hit.list], { kind: "convert-to-subtask", hits: [hit] });
    const sub: TaskNode = { ...blankNode(), title: target, createdAt: this.createdDate() };
    setTaskItems(
      hit.task,
      taskItems(hit.task).map((it) => (it.link?.target === target ? { sub } : it))
    );
    await this.persist(hit.list);
    return sub.id;
  }

  // ---------- Goals ----------

  /** Read the goal notes into `goals` */
  // @tg: implements:: [[openspec:goals#Goal notes]]
  // @tg: implements:: [[openspec:goals#Goal notes change outside the plugin]]
  private async readGoals() {
    const names = this.goalNames();
    const goals: Goal[] = [];
    for (const f of this.goalFiles()) {
      let text = "";
      try {
        text = await this.app.vault.read(f);
      } catch {
        continue;
      }
      const fm = parseFrontmatter(splitFrontmatter(text).frontmatter);
      goals.push({ name: f.basename, path: f.path, ...readGoalProperties(fm, names), created: f.stat?.ctime ?? 0, source: text });
    }
    this.goals = goals.sort((a, b) => a.name.localeCompare(b.name, "zh") || a.path.localeCompare(b.path));
    this.goalLinkCache.clear();
  }

  /** Re-read the goal notes, e.g. after the goal folder or the goal property names changed */
  async reloadGoals() {
    await this.readGoals();
    this.trigger("update");
  }

  /** The goal with this name (ignoring case) */
  goalByName(name: string): Goal | undefined {
    const n = name.toLowerCase();
    return this.goals.find((g) => g.name.toLowerCase() === n);
  }

  /** The active goals, by name */
  activeGoals(): Goal[] {
    return this.goals.filter((g) => g.state === "active");
  }

  /**
   * The goal whose note a goal link's text points to, resolved the way Obsidian resolves links from `sourcePath`;
   * null for an unknown goal (no note, or a note outside the goal folder)
   */
  // @tg: implements:: [[openspec:goals#Goal links of a task]]
  resolveGoal(link: string, sourcePath = ""): Goal | null {
    const key = `${sourcePath}\u0000${link}`;
    const cached = this.goalLinkCache.get(key);
    if (cached !== undefined) return cached;
    const path = goalLinkPath(link);
    let goal: Goal | null = null;
    const cache = (this.app as unknown as { metadataCache?: { getFirstLinkpathDest?(p: string, s: string): TFile | null } }).metadataCache;
    if (cache?.getFirstLinkpathDest) {
      const file = cache.getFirstLinkpathDest(path, sourcePath);
      goal = file ? (this.goals.find((g) => g.path === file.path) ?? null) : null;
    } else {
      // Without Obsidian's link resolution: a path from the vault root, else a note of that name
      const p = path.replace(/\.md$/i, "").toLowerCase();
      goal =
        this.goals.find((g) => g.path.replace(/\.md$/i, "").toLowerCase() === p) ??
        (p.includes("/") ? this.goals.find((g) => g.path.replace(/\.md$/i, "").toLowerCase().endsWith("/" + p)) : this.goals.find((g) => g.name.toLowerCase() === p)) ??
        null;
    }
    this.goalLinkCache.set(key, goal);
    return goal;
  }

  /** The goal links of a task line, each with the goal it belongs to (null for an unknown goal) and the name it shows */
  goalLinks(t: TaskNode, list: ListInfo): { link: string; name: string; goal: Goal | null }[] {
    return (t.goals || []).map((link) => {
      const goal = this.resolveGoal(link, list.path);
      const path = goalLinkPath(link);
      return { link, goal, name: goal?.name ?? noteName(path) };
    });
  }

  /** The goals a task names in its own line (unknown goals left out) */
  goalsOf(t: TaskNode, list: ListInfo): Goal[] {
    const out: Goal[] = [];
    for (const link of t.goals || []) {
      const g = this.resolveGoal(link, list.path);
      if (g && !out.includes(g)) out.push(g);
    }
    return out;
  }

  /** The link text for a new link to a goal from `sourcePath`: the text Obsidian generates for the note */
  goalLinkText(goal: Goal, sourcePath = ""): string {
    const file = this.app.vault.getAbstractFileByPath(goal.path);
    const cache = (this.app as unknown as { metadataCache?: { fileToLinktext?(f: TFile, s: string, omitMd?: boolean): string } }).metadataCache;
    if (file instanceof TFile && cache?.fileToLinktext) return cache.fileToLinktext(file, sourcePath, true);
    return goal.name;
  }

  /** The goals a list is linked to in its frontmatter (unknown goals left out) */
  // @tg: implements:: [[openspec:task-lists#Goals of a list]]
  listGoals(name: string): Goal[] {
    const list = this.list(name);
    if (!list || !list.frontmatter) return [];
    const out: Goal[] = [];
    for (const link of frontmatterGoalLinks(parseFrontmatter(list.frontmatter)[this.listGoalField()])) {
      const g = this.resolveGoal(link, list.path);
      if (g && !out.includes(g)) out.push(g);
    }
    return out;
  }

  /** Name of the list frontmatter property that holds a list's goals */
  // @tg: implements:: [[openspec:settings#List goal property name]]
  listGoalField(): string {
    return this.getSettings().listGoalField || DEFAULT_STORE_SETTINGS.listGoalField;
  }

  /**
   * Link a list to these goals in its frontmatter (one link, a YAML list, or no property for none), keeping links to
   * unknown goals; one undo step
   */
  // @tg: implements:: [[openspec:task-lists#Goals in the list dialog]]
  async setListGoals(name: string, goals: Goal[]) {
    this.releaseHolds();
    const list = this.list(name);
    if (!list) return;
    const key = this.listGoalField();
    const unknown = frontmatterGoalLinks(parseFrontmatter(list.frontmatter)[key]).filter((l) => !this.resolveGoal(l, list.path));
    const links = [...goals.map((g) => this.goalLinkText(g, list.path)), ...unknown].map((l) => JSON.stringify(`[[${l}]]`));
    const lines = !links.length ? null : links.length === 1 ? [`${key}: ${links[0]}`] : [`${key}:`, ...links.map((l) => `  - ${l}`)];
    const next = replaceFrontmatterProp(list.frontmatter, [key], lines);
    if (next === list.frontmatter) return;
    this.pushUndo(tr("undo.linkListGoals", { list: name }), [list], { kind: "link-list-goals", title: name, count: null, fields: {}, tasks: [] });
    list.frontmatter = next;
    await this.persist(list);
  }

  /** Show a notice for a goal name that cannot be used; returns whether it can */
  private checkGoalName(name: string, except?: Goal): boolean {
    const err = goalNameError(
      name,
      this.goals.filter((g) => g !== except).map((g) => g.name)
    );
    if (err === "chars") new Notice(tr("goals.invalidName"));
    else if (err === "exists") new Notice(tr("goals.nameExists", { name: name.trim() }));
    return !err;
  }

  /** Create a goal note named `name` directly in the goal folder, with these properties; null if the name is rejected */
  // @tg: implements:: [[openspec:goals#Goal names]]
  async createGoal(name: string, props: GoalProps = {}): Promise<Goal | null> {
    if (!this.checkGoalName(name)) return null;
    const clean = name.trim();
    const path = normalizePath(`${this.goalFolder}/${clean}.md`);
    if (this.app.vault.getAbstractFileByPath(path)) {
      new Notice(tr("goals.nameExists", { name: clean }));
      return null;
    }
    const lines = goalPropertyLines(props, this.goalNames());
    this.markSelfWrite(path);
    await this.createFile(path, lines.length ? `---\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}\n---\n` : "");
    await this.readGoals();
    this.trigger("update");
    return this.goals.find((g) => g.path === path) ?? null;
  }

  /**
   * Write changed goal properties into the goal note's frontmatter: only the lines of those properties change (a
   * property under a built-in name gets the configured one; null removes it). One undo step.
   */
  // @tg: implements:: [[openspec:goals#Writing goal properties]]
  // @tg: implements:: [[openspec:task-operations#Undo of goal changes]]
  async setGoalProps(goal: Goal, props: GoalProps) {
    const file = this.app.vault.getAbstractFileByPath(goal.path);
    if (!(file instanceof TFile)) return;
    const names = this.goalNames();
    await this.writes.track(async () => {
      const text = await this.app.vault.read(file);
      const { frontmatter, body } = splitFrontmatter(text);
      let fm = frontmatter;
      for (const key of GOAL_PROPERTY_KEYS) {
        if (!(key in props)) continue;
        const v = props[key];
        const line = v === undefined || v === null || v === "" ? null : [`${names[key]}: ${key === "state" ? yamlText(names[v as keyof GoalNames]) : yamlText(String(v))}`];
        fm = replaceFrontmatterProp(fm, goalPropertyNames(names, key), line);
      }
      const next = fm + body;
      if (next === text) return;
      const undo: UndoEntry = { label: tr("undo.editGoal", { name: goal.name }), snapshots: [{ path: goal.path, name: "", content: text }] };
      this.undoStack.push(undo);
      if (this.undoStack.length > 30) this.undoStack.shift();
      this.markSelfWrite(goal.path);
      try {
        await replaceText(this.app.vault, file, text, next);
      } catch (err) {
        this.undoStack = this.undoStack.filter((e) => e !== undo);
        throw err;
      }
      await this.readGoals();
    });
    this.trigger("update");
  }

  /**
   * Rename a goal note in its folder; afterwards every goal link to it names the new note, also where Obsidian did not
   * update the links. Not an undo step.
   */
  // @tg: implements:: [[openspec:goals#Renaming a goal]]
  async renameGoal(goal: Goal, newName: string): Promise<boolean> {
    if (!this.checkGoalName(newName, goal)) return false;
    const clean = newName.trim();
    if (clean === goal.name) return false;
    const file = this.app.vault.getAbstractFileByPath(goal.path);
    if (!(file instanceof TFile)) return false;
    const folder = parentFolder(goal.path);
    const target = normalizePath(folder ? `${folder}/${clean}.md` : `${clean}.md`);
    const oldKeys = new Set([goal.name.toLowerCase(), goal.path.replace(/\.md$/i, "").toLowerCase()]);
    this.releaseHolds();
    await this.whenSaved();
    await this.writes.track(async () => {
      this.markSelfWrite(goal.path);
      this.markSelfWrite(target);
      await this.app.fileManager.renameFile(file, target);
      await this.readLists();
      const renamed = this.goals.find((g) => g.path === target);
      if (!renamed) return;
      // Links Obsidian left pointing at the old name
      const fix = (link: string, list: ListInfo) => {
        if (this.resolveGoal(link, list.path) || !oldKeys.has(goalLinkPath(link).replace(/\.md$/i, "").toLowerCase())) return link;
        const rest = link.slice(goalLinkPath(link).length);
        return this.goalLinkText(renamed, list.path) + rest;
      };
      for (const list of this.lists) {
        let changed = false;
        walkTasks(list.tasks, (t) => {
          if (!t.goals?.length) return;
          const next = t.goals.map((l) => fix(l, list));
          if (next.some((l, i) => l !== t.goals[i])) {
            t.goals = next;
            changed = true;
          }
        });
        const key = this.listGoalField();
        const fmLinks = frontmatterGoalLinks(parseFrontmatter(list.frontmatter)[key]);
        const fixed = fmLinks.map((l) => fix(l, list));
        if (fixed.some((l, i) => l !== fmLinks[i])) {
          const links = fixed.map((l) => JSON.stringify(`[[${l}]]`));
          list.frontmatter = replaceFrontmatterProp(list.frontmatter, [key], links.length === 1 ? [`${key}: ${links[0]}`] : [`${key}:`, ...links.map((l) => `  - ${l}`)]);
          changed = true;
        }
        if (changed) await this.persist(list, false);
      }
      this.goalLinkCache.clear();
    });
    await this.whenSaved();
    this.trigger("update");
    return true;
  }

  /** Delete a goal note the way Obsidian deletes files; links to it stay and become unknown goals */
  // @tg: implements:: [[openspec:goals#Deleting a goal]]
  async deleteGoal(goal: Goal) {
    const file = this.app.vault.getAbstractFileByPath(goal.path);
    if (!file) return;
    await this.writes.track(async () => {
      this.markSelfWrite(goal.path);
      await this.app.fileManager.trashFile(file);
      await this.readGoals();
    });
    this.trigger("update");
  }

  /** Link the tasks among `ids` to a goal, skipping those that name it already; one undo step. Returns how many changed */
  // @tg: implements:: [[openspec:task-operations#Batch goal action]]
  async batchAddGoal(ids: string[], goal: Goal): Promise<number> {
    this.releaseHolds();
    const hits = this.hits(ids, (x) => !this.goalsOf(x.task, x.list).includes(goal));
    if (!hits.length) return 0;
    const affected = listsOf(hits);
    this.pushUndo(tr("undo.linkGoalTasks", { count: hits.length, name: goal.name }), affected, { kind: "link-goal", hits, fields: { goal: goal.name }, counted: true });
    for (const h of hits) h.task.goals = [...(h.task.goals || []), this.goalLinkText(goal, h.list.path)];
    await this.saveAll(affected);
    return hits.length;
  }

  /** Link a task to a goal; saved at once as one undo step */
  // @tg: implements:: [[openspec:goals#Goals in the drawer]]
  async addTaskGoal(id: string, goal: Goal) {
    const hit = this.find(id);
    if (!hit) return;
    if (this.goalsOf(hit.task, hit.list).includes(goal)) return;
    await this.update(id, { goals: [...(hit.task.goals || []), this.goalLinkText(goal, hit.list.path)] });
  }

  /** Remove one goal link of a task by its text (e.g. a link to an unknown goal) */
  async removeGoalLink(id: string, link: string) {
    const hit = this.find(id);
    if (!hit || !(hit.task.goals || []).includes(link)) return;
    await this.update(id, { goals: hit.task.goals.filter((l) => l !== link) });
  }

  // ---------- Batch operations (all undoable in one step) ----------

  // @tg: implements:: [[openspec:task-operations#Batch actions]]
  async batchComplete(ids: string[]) {
    return this.reportUnblocked(() => this.closeTasks(ids, completedBox()));
  }

  /** Complete or fail the open tasks among `ids` as one undo step; returns how many */
  private async closeTasks(ids: string[], status: TaskStatus): Promise<number> {
    this.releaseHolds();
    const hits = this.hits(ids, (h) => isOpenStatus(h.task.status));
    if (!hits.length) return 0;
    const done = isCompletedStatus(status);
    const affected = listsOf(hits);
    const undo = this.pushUndo(tr(done ? "undo.completeTasks" : "undo.failTasks", { count: hits.length }), affected);
    const nexts = new Map(hits.map((h) => [h.task, this.closeTask(h, status)]));
    this.log(
      this.batchDraft(done ? "complete" : "fail", hits, { to: statusWord(status) }, (h) => {
        const next = nexts.get(h.task);
        return { list: h.list.name, from: "open", ...(next ? { next } : {}) };
      }),
      undo
    );
    await this.saveAll(affected);
    return hits.length;
  }

  /** Mark the open tasks among `ids` as failed (repeating tasks spawn no next occurrence, as with a single task) */
  // @tg: implements:: [[openspec:task-rows#Task menu of a batch selection]]
  async batchFail(ids: string[]) {
    return this.reportUnblocked(() => this.closeTasks(ids, failedBox()));
  }

  /** Reopen the completed and failed tasks among `ids` */
  // @tg: implements:: [[openspec:task-rows#Task menu of a batch selection]]
  async batchReopen(ids: string[]) {
    this.releaseHolds();
    const hits = this.hits(ids, (x) => !isOpenStatus(x.task.status));
    if (!hits.length) return 0;
    const affected = listsOf(hits);
    const undo = this.pushUndo(tr("undo.reopenTasks", { count: hits.length }), affected);
    this.log(
      this.batchDraft("reopen", hits, { to: "open" }, (h) => ({
        list: h.list.name,
        from: statusWord(h.task.status),
        ...(h.task.completedAt ? { completed: h.task.completedAt } : {}),
      })),
      undo
    );
    for (const h of hits) reopenTask(h.task);
    await this.saveAll(affected);
    return hits.length;
  }

  /** Set a completed or failed task's completion date, as one undo step; nothing is written when it has that date */
  // @tg: implements:: [[openspec:task-rows#Completion date from the task menu]]
  async setCompletionDate(id: string, dateStr: string) {
    const t = this.find(id)?.task;
    if (!t || isOpenStatus(t.status) || t.completedAt === dateStr) return;
    await this.update(id, { completedAt: dateStr });
  }

  /**
   * Move tasks to a day as one undo step; returns how many changed. With `completion`, completed and failed tasks keep
   * their date and get `dateStr` as their completion date instead; no task was completed after today, so a later day
   * leaves them alone
   */
  // @tg: implements:: [[openspec:task-operations#Batch actions]]
  // @tg: implements:: [[openspec:task-rows#Completion date from the task menu]]
  async batchPostpone(ids: string[], dateStr: string, { completion = false }: { completion?: boolean } = {}) {
    this.releaseHolds();
    const now = today();
    const all = this.hits(ids);
    const hits = completion ? all.filter((h) => isOpenStatus(h.task.status)) : all;
    const closed = completion && dateStr <= now ? all.filter((h) => !isOpenStatus(h.task.status) && h.task.completedAt !== dateStr) : [];
    const count = hits.length + closed.length;
    if (!count) return 0;
    const affected = listsOf([...hits, ...closed]);
    const undo = this.pushUndo(tr(hits.length ? "undo.rescheduleTasks" : "undo.editTasks", { count }), affected);
    const tasks: LogDraft["tasks"] = [];
    for (const h of hits) {
      const t = h.task;
      const before = { due: t.due ?? "none", postponed: t.postponed || 0 };
      rescheduleTask(t, dateStr);
      tasks.push({ title: t.title, fields: { list: h.list.name, from: before.due, postponed: `${before.postponed} → ${t.postponed || 0}` } });
    }
    if (hits.length) this.log({ kind: "reschedule", title: null, count: hits.length, fields: { to: dateStr }, tasks }, undo);
    if (closed.length) {
      for (const h of closed) h.task.completedAt = dateStr;
      this.log(this.batchDraft("edit", closed, {}, (h) => ({ list: h.list.name })), undo);
    }
    await this.saveAll(affected);
    return count;
  }

  /**
   * Apply a timetable preview: each task in `times` gets that time (`HH:MM`) marked as proposed, each task in `clear`
   * loses its proposed time. Dates, postponed counts and manual order stay. One undo step; returns how many tasks got
   * a time
   */
  // @tg: implements:: [[openspec:task-operations#Applying a proposed timetable]]
  async applyTimetable(times: Map<string, string>, clear: string[]): Promise<number> {
    this.releaseHolds();
    const timed = [...times].map(([id, time]) => ({ hit: this.find(id), time })).filter((x) => !!x.hit && isOpenStatus(x.hit.task.status));
    const cleared = this.hits(
      clear.filter((id) => !times.has(id)),
      (h) => h.task.proposed
    );
    const hits = [...timed.map((x) => x.hit!), ...cleared];
    if (!hits.length) return 0;
    const affected = listsOf(hits);
    this.pushUndo(tr("undo.fitMyDay", { count: timed.length }), affected, { kind: "fit-my-day", hits, counted: true });
    for (const { hit, time } of timed) {
      hit!.task.time = time;
      hit!.task.proposed = true;
    }
    for (const h of cleared) {
      h.task.time = null;
      h.task.proposed = false;
    }
    await this.saveAll(affected);
    return timed.length;
  }

  /** Put top-level tasks on the shelf of My day or take them off it; every other attribute, the date included, stays as it is */
  // @tg: implements:: [[openspec:task-operations#Shelving tasks]]
  async setShelved(ids: string[], shelved: boolean) {
    this.releaseHolds();
    const hits = this.hits(ids, (x) => x.list.tasks.includes(x.task) && x.task.shelved !== shelved);
    if (!hits.length) return 0;
    const affected = listsOf(hits);
    const label =
      hits.length === 1
        ? tr(shelved ? "undo.shelve" : "undo.unshelve", { title: hits[0].task.title })
        : tr(shelved ? "undo.shelveTasks" : "undo.unshelveTasks", { count: hits.length });
    const undo = this.pushUndo(label, affected);
    const kind = shelved ? "shelve" : "unshelve";
    this.log(
      hits.length === 1
        ? { kind, title: hits[0].task.title, count: null, fields: { list: hits[0].list.name }, tasks: [] }
        : this.batchDraft(kind, hits, {}, (h) => ({ list: h.list.name })),
      undo
    );
    for (const h of hits) h.task.shelved = shelved;
    await this.saveAll(affected);
    return hits.length;
  }

  /**
   * The tasks among `ids` that are not inside another task among `ids`: a selected subtask of a selected task travels
   * with it when the selection is moved or deleted
   */
  // @tg: implements:: [[openspec:task-operations#Batch actions on subtasks]]
  private outermostHits(ids: string[]): TaskHit[] {
    const hits = this.hits(ids);
    const inner = new Set<string>();
    const walk = (t: TaskNode) => {
      for (const c of t.children) {
        inner.add(c.id);
        walk(c);
      }
    };
    for (const h of hits) walk(h.task);
    return hits.filter((h, i) => !inner.has(h.task.id) && hits.findIndex((o) => o.task === h.task) === i);
  }

  /** The tasks among `ids` that are not inside another task among `ids`, in the order of `ids` */
  // @tg: implements:: [[openspec:task-operations#Batch actions on subtasks]]
  outermostIds(ids: string[]): string[] {
    return this.outermostHits(ids).map((h) => h.task.id);
  }

  /**
   * Drag and drop of a batch selection into the list `targetName`: the tasks among `ids` that are not inside another
   * of them (in the order of `ids`) move before its top-level task `beforeId`, or to its end when that is empty, keeping
   * their subtasks and notes. Selected subtasks become top-level tasks. With `keepInList`, top-level tasks that already
   * are in that list stay where they are (a drop on the list as a whole). One undo step; returns how many tasks moved
   */
  // @tg: implements:: [[openspec:task-operations#Dragging a batch selection]]
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  async batchMoveTo(ids: string[], targetName: string, beforeId: string | null, keepInList = false): Promise<number> {
    this.releaseHolds();
    const target = this.list(targetName);
    if (!target) return 0;
    let hits = this.outermostHits(ids);
    if (keepInList) hits = hits.filter((h) => !target.tasks.includes(h.task));
    if (!hits.length) return 0;
    const next = placeBefore(target.tasks, hits.map((h) => h.task), idOf, beforeId);
    if (sameOrder(next, target.tasks)) return 0;
    const count = hits.length;
    const reorder = hits.every((h) => target.tasks.includes(h.task));
    return this.moveHits(hits, target, target.tasks, next, reorder ? tr("undo.reorderTasks", { count }) : tr("undo.moveTasks", { count, targetName }), reorder ? "reorder" : "move");
  }

  /**
   * Drag and drop of a batch selection among the subtasks of a task: the tasks among `ids` that are not inside another
   * of them (in the order of `ids`, top-level tasks too) move under the task `parentId`, before its subtask `beforeId`
   * (at the end when empty). Refused (0) when the parent is one of them or inside one. One undo step
   */
  // @tg: implements:: [[openspec:task-operations#Dragging a batch selection]] {reviewed: "fp:dee7edbdb580"}
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]] {reviewed: "fp:dee7edbdb580"}
  async batchMoveSubtasks(ids: string[], parentId: string, beforeId: string | null): Promise<number> {
    this.releaseHolds();
    const target = this.find(parentId);
    const hits = this.outermostHits(ids);
    if (!target || !hits.length) return 0;
    if (hits.some((h) => h.task === target.task || findTask(h.task.children, parentId))) return 0;
    const siblings = target.task.children;
    if (beforeId && !siblings.some((c) => c.id === beforeId)) return 0;
    const next = placeBefore(siblings, hits.map((h) => h.task), idOf, beforeId);
    if (sameOrder(next, siblings)) return 0;
    const parent = target.task.title;
    return this.moveHits(hits, target.list, siblings, next, tr("undo.moveSubtasks", { count: hits.length, parent }), "move-subtask", { fields: { parent } });
  }

  /**
   * Drag and drop onto the right half of a top-level task's line: the tasks among `ids` that are not inside another of
   * them (top-level tasks and subtasks, in the order of `ids`) become the last subtasks of the top-level task
   * `parentId`, also from another list, with their own subtasks, notes and attributes. Refused (0) when `parentId` is
   * not a top-level task or is one of them. One undo step; returns how many tasks moved
   */
  // @tg: implements:: [[openspec:task-operations#Making a task a subtask by drag and drop]]
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  async nestTasks(ids: string[], parentId: string): Promise<number> {
    this.releaseHolds();
    const target = this.find(parentId);
    const hits = this.outermostHits(ids);
    if (!target || !hits.length || this.parentOf(parentId)) return 0;
    if (hits.some((h) => h.task === target.task)) return 0;
    const siblings = target.task.children;
    const next = placeBefore(siblings, hits.map((h) => h.task), idOf, null);
    if (sameOrder(next, siblings)) return 0;
    const parent = target.task.title;
    const label = hits.length === 1 ? tr("undo.moveSubtask", { title: hits[0].task.title, parent }) : tr("undo.moveSubtasks", { count: hits.length, parent });
    return this.moveHits(hits, target.list, siblings, next, label, "move-subtask", { fields: { parent } });
  }

  /** Make the subtasks among `hits` top-level tasks, right after the top-level task they belong to (no undo step) */
  private liftToTopLevel(hits: TaskHit[]) {
    // Backwards, so subtasks lifted after the same top-level task keep their order
    for (const { list, task } of [...hits].reverse()) {
      const top = this.topLevelOf(list, task);
      if (top === task) continue;
      detachTask(list.tasks, task.id);
      list.tasks.splice(list.tasks.indexOf(top) + 1, 0, task);
    }
  }

  /**
   * Drag and drop of a batch selection onto a day card: the tasks among `ids` that are not inside another of them get
   * the date `dateStr` as `postpone` gives it, except those already in `dayIds` (the day's open tasks in display order).
   * Those and the other open top-level tasks among them are then placed in the day's manual order before `beforeId`
   * (null: at the end), in the order of `ids`. With `toTopLevel` the subtasks among them first become top-level tasks
   * right after the top-level tasks they belong to. One undo step; returns how many tasks were rescheduled, or -1 when
   * only the order changed (0: nothing changed)
   */
  // @tg: implements:: [[openspec:task-operations#Dragging a batch selection]] {reviewed: "fp:224b6e78f8be"}
  async batchRescheduleIntoDay(
    ids: string[],
    dateStr: string,
    dayIds: string[],
    beforeId: string | null,
    { toTopLevel = false }: { toTopLevel?: boolean } = {}
  ): Promise<number> {
    this.releaseHolds();
    const hits = this.outermostHits(ids);
    if (!hits.length) return 0;
    // A completed task can't go to a later day, and one that is on the day already stays as it is (see dropOnDate)
    const goes = (h: TaskHit) => isOpenStatus(h.task.status) || (dateStr <= today() && (!isOnDate(h.task, dateStr) || h.task.shelved || !h.list.tasks.includes(h.task)));
    const resched = hits.filter((h) => !dayIds.includes(h.task.id) && goes(h));
    // With `toTopLevel` subtasks are top-level tasks of the day afterwards, so they get a place in its order too
    const topLevel = (h: TaskHit) => toTopLevel || h.list.tasks.includes(h.task);
    const ordered = hits.filter((h) => dayIds.includes(h.task.id) || (isOpenStatus(h.task.status) && topLevel(h))).map((h) => h.task.id);
    const changes = this.orderChanges(placeBefore(dayIds, ordered, String, beforeId));
    if (!resched.length && !changes.length) return 0;
    const affected = listsOf([...resched, ...changes]);
    this.pushUndo(resched.length ? tr("undo.rescheduleTasks", { count: resched.length }) : tr("undo.reorderTasks", { count: ordered.length }), affected, resched.length ? { kind: "reschedule", hits: resched } : { kind: "reorder", hits: hits.filter((h) => ordered.includes(h.task.id)) });
    if (toTopLevel) this.liftToTopLevel(resched);
    for (const h of resched) dropOnDate(h.task, dateStr);
    setOrder(changes);
    await this.saveAll(affected);
    return resched.length || -1;
  }

  /**
   * Change the fields of `edit` on every task among `ids`, each as an edit of that one task in its details would, and
   * move them to `edit.list` as `batchMove` does. One undo step and one log entry; returns how many tasks changed
   */
  // @tg: implements:: [[openspec:task-operations#Editing several tasks at once]]
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  async batchEdit(ids: string[], edit: BatchEdit): Promise<number> {
    this.releaseHolds();
    const target = edit.list !== undefined ? this.list(edit.list) : undefined;
    const hits = this.hits(ids);
    const moving = target ? this.outermostHits(ids).filter((h) => h.list !== target) : [];
    const candidates = edit.blockers?.add.length ? new Set(sharedBlockerCandidates(this, hits.filter((h) => isOpenStatus(h.task.status))).map((c) => c.task.id)) : null;
    const fields = (t: TaskNode) => JSON.stringify({ ...t, children: undefined });
    const changes = hits
      .map((h) => {
        const list = target ?? h.list;
        const own = isOpenStatus(h.task.status) && edit.blockers ? this.deps.blockers(h.task).map((b) => ({ link: b.link, key: blockerKey(b) })) : [];
        const removed = own.filter((b) => edit.blockers!.remove.includes(b.key)).map((b) => b.link);
        const added = !isOpenStatus(h.task.status) ? [] : (edit.blockers?.add ?? []).filter((id) => candidates!.has(id) && !own.some((b) => b.key === id)).map((id) => this.find(id)!);
        return { ...h, target: list, next: editedCopy(this, h, edit, list), removed, added };
      })
      .filter((c) => c.removed.length || c.added.length || fields(c.next) !== fields(c.task) || moving.some((m) => m.task === c.task));
    if (!changes.length) return 0;
    const links = moving.length ? this.moveLinks(moving, target!) : null;
    const affected = [...new Set([...changes.flatMap((c) => [c.list, ...c.added.filter((b) => !b.task.blockId).map((b) => b.list)]), ...(links?.lists ?? [])])];
    const count = changes.length;
    const only = (key: keyof BatchEdit) => Object.keys(edit).every((k) => k === key || (key === "due" && k === "quickDate"));
    const kind = only("list") ? "move" : only("due") && edit.due ? "reschedule" : "edit";
    const title = changes[0].task.title;
    const label =
      kind === "move"
        ? count === 1 ? tr("undo.move", { title, targetName: target!.name }) : tr("undo.moveTasks", { count, targetName: target!.name })
        : kind === "reschedule"
          ? count === 1 ? tr("undo.reschedule", { title }) : tr("undo.rescheduleTasks", { count })
          : count === 1 ? tr("undo.edit", { title }) : tr("undo.editTasks", { count });
    this.pushUndo(label, affected, { kind, hits: changes });
    for (const c of changes) Object.assign(c.task, c.next, { blockedBy: c.task.blockedBy.filter((l) => !c.removed.includes(l)) });
    for (const h of moving) {
      const d = detachTask(h.list.tasks, h.task.id);
      if (d) target!.tasks.push(d);
    }
    links?.apply();
    for (const c of changes) if (c.added.length) c.task.blockedBy = uniq([...c.task.blockedBy, ...c.added.map((b) => this.blockerLink(b, c.target))]);
    await this.saveAll(affected);
    return count;
  }

  // @tg: implements:: [[openspec:task-operations#Batch actions]]
  async batchMove(ids: string[], targetName: string) {
    this.releaseHolds();
    const target = this.list(targetName);
    if (!target) return 0;
    const hits = this.outermostHits(ids).filter((x) => x.list !== target);
    if (!hits.length) return 0;
    const next = [...target.tasks, ...hits.map((h) => h.task)];
    return this.moveHits(hits, target, target.tasks, next, tr("undo.moveTasks", { count: hits.length, targetName }), "move", { counted: true });
  }

  // @tg: implements:: [[openspec:task-operations#Batch actions]]
  // @tg: implements:: [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]]
  // @tg: implements:: [[openspec:recently-deleted#Keeping deleted tasks]]
  async batchDelete(ids: string[]) {
    return this.deleteTasks(ids, (hits) => tr("undo.deleteTasks", { count: hits.length }), true);
  }
}

/** A task that gets the number `order` in the manual order of a day */
type OrderChange = TaskHit & { order: number };

function setOrder(changes: OrderChange[]) {
  for (const c of changes) c.task.order = c.order;
}

const idOf = (t: TaskNode) => t.id;

/** The lists the tasks are in, each once */
const listsOf = (hits: readonly TaskHit[]): ListInfo[] => [...new Set(hits.map((h) => h.list))];

/** Give a task a status that counts as open (To do by default), without a completion date */
function reopenTask(t: TaskNode, status: TaskStatus = openBox()) {
  t.status = status;
  t.completedAt = null;
}

/** The log kind of a status change: completing, failing, reopening a closed task as To do, or setting another status */
function statusChangeKind(from: TaskStatus, to: TaskStatus): string {
  if (isFailedStatus(to)) return "fail";
  if (isCompletedStatus(to)) return "complete";
  return !isOpenStatus(from) && to === openBox() ? "reopen" : "set-status";
}

/** The fields among `keys` that `fields` has */
function pickFields(fields: Record<string, string>, keys: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of keys) if (fields[k] !== undefined) out[k] = fields[k];
  return out;
}

/** The log entry of a rescheduled task: its date and postponed count before and after */
function rescheduleDraft(list: ListInfo, t: TaskNode, before: { due: string | null; postponed: number }): LogDraft {
  return {
    kind: "reschedule",
    title: t.title,
    count: null,
    fields: { list: list.name, from: before.due ?? "none", to: t.due ?? "none", postponed: `${before.postponed} → ${t.postponed || 0}` },
    tasks: [],
  };
}

/** The log fields of one changed task: its list, and what changed of its list, date, start date and postponed count */
function changedFields(kind: string, from: ListInfo, to: ListInfo, before: TaskNode, t: TaskNode, single: boolean): Record<string, string> {
  if (kind === "move") return from === to ? { to: to.name } : { from: from.name, to: to.name };
  const out: Record<string, string> = { list: to.name };
  const [due, newDue] = [before.due ?? "none", t.due ?? "none"];
  const postponed = `${before.postponed || 0} → ${t.postponed || 0}`;
  if (kind === "reschedule") {
    // Only the time changed (a drop on another hour of the day): there is no date to revert
    if (single && due === newDue) return out;
    Object.assign(out, { from: due, to: newDue, postponed });
    if (before.startDate !== t.startDate) out.start = `${before.startDate ?? "none"} → ${t.startDate ?? "none"}`;
    return out;
  }
  if (from !== to) out.from = from.name;
  if (due !== newDue) Object.assign(out, { date: `${due} → ${newDue}`, postponed });
  return out;
}
