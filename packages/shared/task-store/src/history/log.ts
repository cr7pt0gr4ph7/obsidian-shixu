// The activity log file: a level-2 heading per day (`## 2026-12-20`), oldest day first, with a list item per change
// in the order of the changes. An item holds the local time, an English word for the kind of change, the task's title
// in double quotes (or the number of tasks) and inline fields; the tasks of a batch action are nested items:
//
//   - 14:02 reschedule "Send invoice" [list:: Work] [from:: 2026-12-18] [to:: 2026-12-21] [postponed:: 0 → 3]
//   - 09:15 move 2 tasks [to:: Work]
//     - "a" [from:: Home]
//     - "b" [from:: Home]
//
// The words are the same in every interface language; the "Activity" section translates them. Text that is no entry
// is kept where it is and not shown.

/** A task of a batch entry */
export interface LogTask {
  title: string;
  fields: Record<string, string>;
}

export interface LogEntry {
  /** Local time, `HH:MM` */
  time: string;
  /** The kind of change, e.g. `complete`, `move`, `autopostpone` */
  kind: string;
  /** The task's (or list's) title; null for an entry about a number of tasks */
  title: string | null;
  /** The number of tasks of a batch entry; null for an entry about one task */
  count: number | null;
  fields: Record<string, string>;
  /** The tasks of a batch entry */
  tasks: LogTask[];
}

type Line = { kind: "entry"; entry: LogEntry } | { kind: "text"; line: string };

export interface LogDay {
  day: string;
  lines: Line[];
}

export interface LogFile {
  /** Text before the first day, the file's heading included */
  preamble: string[];
  days: LogDay[];
}

const DAY_RE = /^## (\d{4}-\d{2}-\d{2})[ \t]*$/;
const QUOTED = String.raw`"((?:[^"\\]|\\.)*)"`;
const FIELDS = String.raw`((?: \[[^:\]\[]+:: (?:[^\]\\]|\\.)*\])*)`;
const ENTRY_RE = new RegExp(String.raw`^- (\d{2}:\d{2}) ([a-z][a-z-]*) (?:${QUOTED}|(\d+) tasks?)${FIELDS}[ \t]*$`);
const TASK_RE = new RegExp(String.raw`^ {2,4}- ${QUOTED}${FIELDS}[ \t]*$`);
const FIELD_RE = /\[([^:\][]+):: ((?:[^\]\\]|\\.)*)\]/g;

const unescape = (s: string) => s.replace(/\\(.)/g, "$1");
const quote = (s: string) => `"${s.replace(/[\\"]/g, (c) => `\\${c}`)}"`;
const fieldValue = (s: string) => s.replace(/[\\\]]/g, (c) => `\\${c}`).replace(/\n/g, " ");

function parseFields(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of s.matchAll(FIELD_RE)) out[m[1]] = unescape(m[2]);
  return out;
}

function formatFields(fields: Record<string, string>): string {
  return Object.entries(fields)
    .map(([k, v]) => ` [${k}:: ${fieldValue(v)}]`)
    .join("");
}

export function formatLogEntry(e: LogEntry): string[] {
  const subject = e.title !== null ? quote(e.title) : `${e.count ?? e.tasks.length} ${(e.count ?? e.tasks.length) === 1 ? "task" : "tasks"}`;
  const lines = [`- ${e.time} ${e.kind} ${subject}${formatFields(e.fields)}`];
  for (const t of e.tasks) lines.push(`  - ${quote(t.title)}${formatFields(t.fields)}`);
  return lines;
}

// @tg: implements:: [[openspec:activity-log#Activity log file]]
export function parseLogFile(text: string | null): LogFile {
  const file: LogFile = { preamble: [], days: [] };
  if (!text) return file;
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  let day: LogDay | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const dm = DAY_RE.exec(line);
    if (dm) {
      day = { day: dm[1], lines: [] };
      file.days.push(day);
      continue;
    }
    if (!day) {
      file.preamble.push(line);
      continue;
    }
    const em = ENTRY_RE.exec(line);
    if (!em) {
      day.lines.push({ kind: "text", line });
      continue;
    }
    const entry: LogEntry = {
      time: em[1],
      kind: em[2],
      title: em[3] !== undefined ? unescape(em[3]) : null,
      count: em[4] !== undefined ? Number(em[4]) : null,
      fields: parseFields(em[5] ?? ""),
      tasks: [],
    };
    let tm: RegExpExecArray | null;
    while (i + 1 < lines.length && (tm = TASK_RE.exec(lines[i + 1]))) {
      entry.tasks.push({ title: unescape(tm[1]), fields: parseFields(tm[2] ?? "") });
      i++;
    }
    day.lines.push({ kind: "entry", entry });
  }
  return file;
}

const trimBlank = (lines: string[]) => {
  const out = [...lines];
  while (out.length && !out[0].trim()) out.shift();
  while (out.length && !out[out.length - 1].trim()) out.pop();
  return out;
};

export function serializeLogFile(file: LogFile, heading: string): string {
  const parts: string[] = [];
  const pre = trimBlank(file.preamble);
  parts.push((pre.length ? pre : [`# ${heading}`]).join("\n"));
  for (const d of file.days) {
    const body = trimBlank(d.lines.flatMap((l) => (l.kind === "entry" ? formatLogEntry(l.entry) : [l.line])));
    parts.push(body.length ? `## ${d.day}\n\n${body.join("\n")}` : `## ${d.day}`);
  }
  return parts.join("\n\n") + "\n";
}

/** Append an entry to the day `day` (at the end of the file if there is no such day yet) */
export function appendLogEntry(file: LogFile, day: string, entry: LogEntry) {
  let d = file.days.find((x) => x.day === day);
  if (!d) {
    d = { day, lines: [] };
    file.days.push(d);
  }
  // After the day's last entry, so that text below the entries stays below them
  let at = d.lines.length;
  while (at > 0 && d.lines[at - 1].kind === "text" && !(d.lines[at - 1] as { line: string }).line.trim()) at--;
  d.lines.splice(at, 0, { kind: "entry", entry });
}

/** Remove the entries of the days `drop` accepts, and the heading of such a day unless text is left under it */
export function dropLogDays(file: LogFile, drop: (day: string) => boolean): boolean {
  let changed = false;
  const kept: LogDay[] = [];
  for (const d of file.days) {
    if (!drop(d.day)) {
      kept.push(d);
      continue;
    }
    changed = true;
    const text = d.lines.filter((l) => l.kind === "text");
    if (text.some((l) => (l as { line: string }).line.trim())) kept.push({ day: d.day, lines: text });
  }
  file.days = kept;
  return changed;
}

/** Whether the file holds an entry */
export function hasLogEntries(file: LogFile): boolean {
  return file.days.some((d) => d.lines.some((l) => l.kind === "entry"));
}

/** The records "Revert" and "Open" work on: one per task, with the entry's fields under the task's own */
export function logRecords(e: LogEntry): LogTask[] {
  if (e.title !== null && !e.tasks.length) return [{ title: e.title, fields: { ...e.fields } }];
  return e.tasks.map((t) => ({ title: t.title, fields: { ...e.fields, ...t.fields } }));
}
