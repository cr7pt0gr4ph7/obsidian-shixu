// The deleted tasks file: one Markdown file with an entry per task deleted in the plugin, kept for "Recently deleted".
// An entry is a level-2 heading with the local time of the deletion, a `list::` line, for a subtask deleted on its
// own a `parent::` line, and the task's lines as a list file holds them, in a fenced `markdown` code block:
//
//   ## 2026-12-20 14:02
//   list:: Work
//
//   ```markdown
//   - [ ] Send invoice 📅 2026-12-21
//     > ask Kim
//   ```
//
// Text that is no entry in this form is kept where it is and not shown.

/** One deleted task as the file holds it */
export interface DeletedEntry {
  /** Local date and time of the deletion, `YYYY-MM-DD HH:MM` */
  time: string;
  /** The list it was deleted from */
  list: string;
  /** For a subtask deleted on its own: the title of its parent task */
  parent: string | null;
  /** The task's lines (its subtasks and note included), starting at the left margin */
  lines: string[];
}

type Block = { kind: "text"; lines: string[] } | { kind: "entry"; entry: DeletedEntry };

export interface DeletedFile {
  blocks: Block[];
}

const HEADING_RE = /^## (\d{4}-\d{2}-\d{2} \d{2}:\d{2})[ \t]*$/;
const LIST_RE = /^list::[ \t]*(.*?)[ \t]*$/;
const PARENT_RE = /^parent::[ \t]*(.*?)[ \t]*$/;
const OPEN_RE = /^(`{3,})markdown[ \t]*$/;

/** The day of an entry, `YYYY-MM-DD` */
export function entryDay(e: DeletedEntry): string {
  return e.time.slice(0, 10);
}

/** A key that tells entries apart (two equal entries share it) */
export function entryKey(e: DeletedEntry): string {
  return JSON.stringify([e.time, e.list, e.parent, e.lines]);
}

// @tg: implements:: [[openspec:recently-deleted#Deleted tasks file]]
// @tg: implements:: [[openspec:recently-deleted#Deleted tasks file changed outside the plugin]]
export function parseDeletedFile(text: string | null): DeletedFile {
  const blocks: Block[] = [];
  if (!text) return { blocks };
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  let textLines: string[] = [];
  const flushText = () => {
    if (textLines.length) blocks.push({ kind: "text", lines: textLines });
    textLines = [];
  };
  let i = 0;
  while (i < lines.length) {
    const entry = HEADING_RE.test(lines[i]) ? readEntry(lines, i) : null;
    if (!entry) {
      textLines.push(lines[i]);
      i++;
      continue;
    }
    flushText();
    blocks.push({ kind: "entry", entry: entry.entry });
    i = entry.next;
  }
  flushText();
  return { blocks };
}

/** The entry whose heading is at `start`, and the index of the line after it; null if the lines are no entry */
function readEntry(lines: string[], start: number): { entry: DeletedEntry; next: number } | null {
  const time = HEADING_RE.exec(lines[start])![1];
  let i = start + 1;
  const skipBlank = () => {
    while (i < lines.length && !lines[i].trim()) i++;
  };
  skipBlank();
  const lm = LIST_RE.exec(lines[i] ?? "");
  if (!lm || !lm[1]) return null;
  i++;
  let parent: string | null = null;
  const pm = PARENT_RE.exec(lines[i] ?? "");
  if (pm) {
    parent = pm[1] || null;
    i++;
  }
  skipBlank();
  const om = OPEN_RE.exec(lines[i] ?? "");
  if (!om) return null;
  const fence = om[1].length;
  i++;
  const body: string[] = [];
  while (i < lines.length) {
    const close = /^(`{3,})[ \t]*$/.exec(lines[i]);
    if (close && close[1].length >= fence) break;
    body.push(lines[i]);
    i++;
  }
  if (i >= lines.length || !body.some((l) => l.trim())) return null;
  return { entry: { time, list: lm[1], parent, lines: body }, next: i + 1 };
}

/** The fence of an entry's code block: longer than any run of backticks in its lines */
function fenceFor(lines: string[]): string {
  let longest = 0;
  for (const l of lines) for (const m of l.matchAll(/`+/g)) longest = Math.max(longest, m[0].length);
  return "`".repeat(Math.max(3, longest + 1));
}

export function formatEntry(e: DeletedEntry): string {
  const fence = fenceFor(e.lines);
  const head = [`## ${e.time}`, `list:: ${e.list}`];
  if (e.parent) head.push(`parent:: ${e.parent}`);
  return [...head, "", `${fence}markdown`, ...e.lines, fence].join("\n");
}

/** The file's text: its blocks separated by one empty line; `heading` starts a file that has no text before its entries */
export function serializeDeletedFile(file: DeletedFile, heading: string): string {
  const parts: string[] = [];
  const blocks = [...file.blocks];
  if (blocks[0]?.kind !== "text") blocks.unshift({ kind: "text", lines: [`# ${heading}`] });
  for (const b of blocks) {
    if (b.kind === "entry") {
      parts.push(formatEntry(b.entry));
      continue;
    }
    const lines = [...b.lines];
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    if (lines.length) parts.push(lines.join("\n"));
  }
  return parts.join("\n\n") + "\n";
}

export function entriesOf(file: DeletedFile): DeletedEntry[] {
  return file.blocks.flatMap((b) => (b.kind === "entry" ? [b.entry] : []));
}

/** Remove the entries `drop` accepts */
export function dropEntries(file: DeletedFile, drop: (e: DeletedEntry) => boolean): number {
  const before = file.blocks.length;
  file.blocks = file.blocks.filter((b) => b.kind !== "entry" || !drop(b.entry));
  return before - file.blocks.length;
}

/** Insert an entry in the order of the times (after entries of the same time) */
export function insertEntry(file: DeletedFile, e: DeletedEntry) {
  const at = file.blocks.findIndex((b) => b.kind === "entry" && b.entry.time > e.time);
  if (at < 0) file.blocks.push({ kind: "entry", entry: e });
  else file.blocks.splice(at, 0, { kind: "entry", entry: e });
}
