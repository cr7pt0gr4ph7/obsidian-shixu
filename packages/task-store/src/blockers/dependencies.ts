// Blocked and waiting tasks: resolving blocker links (tasks in the lists from the store, tasks in other notes from
// Obsidian's metadata cache), the blocked state derived from them, people a task waits for, and actionable tasks
import { TFile } from "obsidian";
import { diffDays } from "@quiet-tasks/utilities/dates";
import type { TaskStore } from "#task-store/store";
import type { ListInfo, TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
import { parseTaskLine } from "@quiet-tasks/task-parser/format/taskLine";
import { walkTasks } from "@quiet-tasks/task-parser/tree";
import { lastSegment, noteName } from "@quiet-tasks/utilities/paths";
import { isOpenStatus, statusTypeOf } from "@quiet-tasks/task-parser/statuses";

/** The parts of a link's inner text `path#^block|alias` */
export interface ParsedLink {
  /** The file part, `""` for a link into the same file */
  path: string;
  /** The block id without `^`, or null for a link that names no block */
  block: string | null;
  alias: string | null;
  /** The link without its alias, as shown for a blocker that is not found (`Work#^gone`) */
  text: string;
}

export function parseLink(inner: string): ParsedLink {
  const bar = inner.indexOf("|");
  const target = (bar < 0 ? inner : inner.slice(0, bar)).trim();
  const alias = bar < 0 ? null : inner.slice(bar + 1).trim() || null;
  const hash = target.indexOf("#");
  const path = (hash < 0 ? target : target.slice(0, hash)).trim();
  const sub = hash < 0 ? "" : target.slice(hash + 1).trim();
  const block = sub.startsWith("^") && sub.length > 1 ? sub.slice(1) : null;
  return { path, block, alias, text: target };
}

/** Where a blocker link leads: a task in a list, or a task line in another note */
export type BlockerTarget =
  | { kind: "task"; list: ListInfo; task: TaskNode }
  | { kind: "note"; path: string; line: number; title: string | null };

/** One blocker of a task, as its link resolves now */
export interface Blocker {
  /** The link as written, without brackets */
  link: string;
  /** The task it leads to; null for an unknown blocker (no block id, missing file or block, not a task line) */
  target: BlockerTarget | null;
  /** The blocker is a task that is neither completed nor failed */
  open: boolean;
  /** The blocker is blocked by this task, directly or through other tasks */
  circular: boolean;
  /** Title of the blocker, or the link text of an unknown one */
  label: string;
}

/** Status characters of a task that is no longer open, in the lists and in other notes */
const CLOSED_CHARS = new Set(["x", "X", "-"]);

type ListItemCache = { task?: string; position: { start: { line: number } } };
type FileCache = { blocks?: Record<string, { id?: string; position: { start: { line: number } } }>; listItems?: ListItemCache[] };
type MetadataCacheLike = {
  getFirstLinkpathDest?(linkpath: string, sourcePath: string): TFile | null;
  getFileCache?(file: TFile): FileCache | null;
  fileToLinktext?(file: TFile, sourcePath: string, omitMdExtension?: boolean): string;
};

/**
 * Which tasks are blocked, by what, and which tasks they block. Computed once per change of the lists or of a linked
 * note (`invalidate`, called by the store on every update) and read by the rows, filters and counts.
 */
// @tg: implements:: [[openspec:task-dependencies#Blockers and blocked tasks]]
// @tg: implements:: [[decisions#Blocked state is derived]]
// @tg: implements:: [[decisions#Blockers outside the lists from the metadata cache]]
export class DependencyIndex {
  private resolved: Map<TaskNode, Blocker[]> | null = null;
  private dependents = new Map<TaskNode, TaskHit[]>();
  private notePathsUsed = new Set<string>();
  /** Titles of task lines in other notes, by `path:line`, read once per change of the note */
  private noteTitles = new Map<string, string | null>();
  private pendingTitles = new Set<string>();

  constructor(private store: TaskStore) {}

  private get cache(): MetadataCacheLike | undefined {
    return (this.store.app as unknown as { metadataCache?: MetadataCacheLike }).metadataCache;
  }

  invalidate() {
    this.resolved = null;
  }

  /** A note outside the lists changed: forget its titles; returns whether a blocker link leads into it */
  noteChanged(path: string): boolean {
    for (const key of [...this.noteTitles.keys()]) if (key.startsWith(path + ":")) this.noteTitles.delete(key);
    if (!this.notePathsUsed.has(path)) return false;
    this.invalidate();
    return true;
  }

  /** Whether a task counts as done here: completed or failed, also while its completion is still shown as open */
  private closed(t: TaskNode): boolean {
    return !isOpenStatus(t.status) || this.store.isCompletionHeld(t.id);
  }

  /** The path of the file a link from `sourcePath` leads to, as Obsidian resolves it, else a list by name or path */
  resolvePath(path: string, sourcePath: string): string | null {
    if (!path) return sourcePath;
    const file = this.cache?.getFirstLinkpathDest?.(path, sourcePath);
    if (file) return file.path;
    const list = this.store.lists.find((l) => l.name === path || l.path === path || l.path === `${path}.md`);
    return list?.path ?? null;
  }

  /** The path of the note a link from `sourcePath` leads to, as Obsidian resolves it, or null for a note that does not exist */
  resolveNote(path: string, sourcePath: string): string | null {
    return this.cache?.getFirstLinkpathDest?.(path, sourcePath)?.path ?? null;
  }

  /** The shortest link text that leads from `sourcePath` to the file at `targetPath`, without `.md` */
  linkText(targetPath: string, sourcePath: string): string {
    const file = this.store.app.vault.getAbstractFileByPath(targetPath);
    const viaCache = file instanceof TFile ? this.cache?.fileToLinktext?.(file, sourcePath, true) : undefined;
    if (viaCache) return viaCache;
    const list = this.store.lists.find((l) => l.path === targetPath);
    const unique = list && this.store.lists.filter((l) => l.name === list.name).length === 1;
    return unique ? list.name : targetPath.replace(/\.md$/, "");
  }

  private build() {
    const byBlock = new Map<string, TaskHit>();
    for (const l of this.store.lists) {
      walkTasks(l.tasks, (t) => {
        if (t.blockId) byBlock.set(`${l.path}#${t.blockId.toLowerCase()}`, { list: l, task: t });
      });
    }
    const resolved = new Map<TaskNode, Blocker[]>();
    const dependents = new Map<TaskNode, TaskHit[]>();
    this.notePathsUsed = new Set();
    for (const l of this.store.lists) {
      walkTasks(l.tasks, (t) => {
        if (!t.blockedBy?.length) return;
        const out: Blocker[] = [];
        for (const link of t.blockedBy) {
          const parsed = parseLink(link);
          const label = parsed.alias ?? parsed.text;
          const unknown: Blocker = { link, target: null, open: false, circular: false, label: parsed.text };
          if (!parsed.block) {
            out.push(unknown);
            continue;
          }
          const path = this.resolvePath(parsed.path, l.path);
          if (!path) {
            out.push(unknown);
            continue;
          }
          if (this.store.lists.some((x) => x.path === path)) {
            const hit = byBlock.get(`${path}#${parsed.block.toLowerCase()}`);
            if (!hit || hit.task === t) {
              out.push(unknown);
              continue;
            }
            out.push({ link, target: { kind: "task", ...hit }, open: !this.closed(hit.task), circular: false, label: hit.task.title });
            const deps = dependents.get(hit.task) ?? [];
            deps.push({ list: l, task: t });
            dependents.set(hit.task, deps);
            continue;
          }
          this.notePathsUsed.add(path);
          const note = this.noteTask(path, parsed.block);
          if (!note) {
            out.push(unknown);
            continue;
          }
          const title = this.noteTitle(path, note.line);
          out.push({ link, target: { kind: "note", path, line: note.line, title }, open: note.open, circular: false, label: title ?? label });
        }
        resolved.set(t, out);
      });
    }
    // A blocker is circular when the task it blocks is among its own blockers, directly or further down
    const reaches = (from: TaskNode, goal: TaskNode, seen: Set<TaskNode>): boolean => {
      if (from === goal) return true;
      if (seen.has(from)) return false;
      seen.add(from);
      return (resolved.get(from) ?? []).some((b) => b.target?.kind === "task" && reaches(b.target.task, goal, seen));
    };
    for (const [t, blockers] of resolved) {
      for (const b of blockers) if (b.target?.kind === "task") b.circular = reaches(b.target.task, t, new Set());
    }
    this.resolved = resolved;
    this.dependents = dependents;
  }

  private ensure(): Map<TaskNode, Blocker[]> {
    if (!this.resolved) this.build();
    return this.resolved!;
  }

  /** The task line carrying block `block` in a note outside the lists, from the metadata cache */
  private noteTask(path: string, block: string): { line: number; open: boolean } | null {
    const file = this.store.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) return null;
    const cache = this.cache?.getFileCache?.(file);
    const blocks = cache?.blocks ?? {};
    const hit = blocks[block.toLowerCase()] ?? blocks[block] ?? Object.values(blocks).find((b) => b.id?.toLowerCase() === block.toLowerCase());
    if (!hit) return null;
    const line = hit.position.start.line;
    const item = cache?.listItems?.find((li) => li.position.start.line === line);
    if (!item || item.task === undefined) return null;
    return { line, open: !CLOSED_CHARS.has(item.task) };
  }

  /** The title of a task line in another note; read in the background the first time, then the rows update */
  private noteTitle(path: string, line: number): string | null {
    const key = `${path}:${line}`;
    if (this.noteTitles.has(key)) return this.noteTitles.get(key) ?? null;
    if (!this.pendingTitles.has(key)) {
      this.pendingTitles.add(key);
      const file = this.store.app.vault.getAbstractFileByPath(path);
      if (file instanceof TFile) {
        void this.store.app.vault
          .cachedRead(file)
          .then((text) => {
            const node = parseTaskLine(text.split("\n")[line] ?? "");
            this.noteTitles.set(key, node?.title ?? null);
          })
          .catch(() => this.noteTitles.set(key, null))
          .finally(() => {
            this.pendingTitles.delete(key);
            this.invalidate();
            this.store.trigger("update");
          });
      }
    }
    return null;
  }

  /** Every blocker of a task, resolved, in the order written */
  blockers(t: TaskNode): Blocker[] {
    return this.ensure().get(t) ?? [];
  }

  /** The blockers of a task that are open */
  openBlockers(t: TaskNode): Blocker[] {
    return this.blockers(t).filter((b) => b.open);
  }

  /** An open task is blocked while at least one of its blockers is open; only direct blockers count */
  isBlocked(t: TaskNode): boolean {
    return !this.closed(t) && this.blockers(t).some((b) => b.open);
  }

  /** The tasks in the lists that name this task as a blocker */
  blocks(t: TaskNode): TaskHit[] {
    this.ensure();
    return this.dependents.get(t) ?? [];
  }

  /** The paths of the notes outside the lists that blocker links lead into */
  notePaths(): ReadonlySet<string> {
    this.ensure();
    return this.notePathsUsed;
  }

  /** Ids of the open tasks that are blocked now */
  blockedIds(): Set<string> {
    const out = new Set<string>();
    for (const t of this.ensure().keys()) if (this.isBlocked(t)) out.add(t.id);
    return out;
  }

  /** Whether `candidate` is blocked by `t`, directly or through other tasks (choosing it as a blocker of `t` would close a circle) */
  dependsOn(candidate: TaskNode, t: TaskNode): boolean {
    const seen = new Set<TaskNode>();
    const walk = (x: TaskNode): boolean => {
      if (x === t) return true;
      if (seen.has(x)) return false;
      seen.add(x);
      return this.blockers(x).some((b) => b.target?.kind === "task" && walk(b.target.task));
    };
    return candidate !== t && walk(candidate);
  }

  /** An open task is actionable when it is neither blocked nor waiting (for someone, or with a status of the type Waiting/Blocked) */
  // @tg: implements:: [[openspec:task-dependencies#Actionable tasks]]
  // @tg: implements:: [[decisions#One rule for actionable tasks]]
  isActionable(t: TaskNode): boolean {
    return isOpenStatus(t.status) && statusTypeOf(t.status) !== "waiting" && !isWaiting(t) && !this.isBlocked(t);
  }
}

// ---------- Waiting for people ----------

/** An open task with at least one person is waiting; a completed task keeps its fields as a record */
// @tg: implements:: [[openspec:waiting-for#Waiting fields in a task line]]
export function isWaiting(t: TaskNode): boolean {
  return isOpenStatus(t.status) && (t.waiting?.length ?? 0) > 0;
}

/** Whole days a task has waited (0 on the first day), or null without a since date */
export function waitingDays(t: TaskNode, now: string): number | null {
  return t.since ? Math.max(0, diffDays(t.since, now)) : null;
}

/** A person a task waits for */
export interface Person {
  /** Two entries name the same person when their keys are equal */
  key: string;
  /** The name of the person's note, or the plain name */
  name: string;
  /** As shown: the link's alias, else the name */
  display: string;
  /** The path of the person's note, or null for a plain name or a link to a note that does not exist */
  path: string | null;
}

/**
 * The person an entry of a waiting field names. A link names the note it resolves to (by the note's name), a link to a
 * missing note the last part of its path; entries are the same person when these names are equal without case
 */
// @tg: implements:: [[openspec:waiting-for#People]]
// @tg: implements:: [[decisions#A person is a note or a name]]
export function personOf(store: TaskStore, entry: string, sourcePath: string): Person {
  const m = /^\[\[([^[\]]+)\]\]$/.exec(entry.trim());
  if (!m) {
    const name = entry.trim();
    return { key: name.toLowerCase(), name, display: name, path: null };
  }
  const parsed = parseLink(m[1]);
  const path = parsed.path ? store.deps.resolveNote(parsed.path, sourcePath) : null;
  const name = path ? noteName(path) : lastSegment(parsed.path);
  return { key: name.toLowerCase(), name, display: parsed.alias ?? name, path };
}
