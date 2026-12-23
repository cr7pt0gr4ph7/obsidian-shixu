// The focus log: a Markdown file with one list line per recorded focus session,
// `- 2026-12-19 09:30 25m [[Work]] Write report [tags::client]`. The plugin only appends to it; statistics and
// reports read it leniently, so lines the user adds by hand count too and lines it cannot read are ignored.
import { fmtDate } from "../parser/dates";
import { formatDuration, parseDuration } from "../parser/duration";

/** One session read from the focus log */
export interface FocusEntry {
  /** The day the session started on (`YYYY-MM-DD`) */
  date: string;
  /** Its start time (`HH:MM`) */
  start: string;
  minutes: number;
  /** The list of its task */
  list: string;
  /** The task's title (`Write report › Outline` for a subtask), empty for a line without one */
  title: string;
  tags: string[];
}

/** What a log line is written from */
export interface FocusLogRecord {
  /** When the session started (ms since the epoch); the session belongs to that day */
  startedAt: number;
  minutes: number;
  list: string;
  title: string;
  /** The title of the top-level task when the session was on a subtask */
  parentTitle?: string | null;
  tags: string[];
}

/** The line written for a session: `- <date> <start> <length> [[<list>]] <title>` and `[tags::a, b]` (tags without `#`) */
// @tg: implements:: [[openspec:focus-timer#Focus log]] {confidence: partial}
// @tg: implements:: [[decisions#Total on the task line, sessions in a focus log]]
export function formatFocusLogLine(r: FocusLogRecord): string {
  const d = new Date(r.startedAt);
  const two = (n: number) => String(n).padStart(2, "0");
  const title = r.parentTitle ? `${r.parentTitle} › ${r.title}` : r.title;
  const tags = [...new Set(r.tags)].filter(Boolean);
  const tail = tags.length ? ` [tags::${tags.join(", ")}]` : "";
  return `- ${fmtDate(d)} ${two(d.getHours())}:${two(d.getMinutes())} ${formatDuration(r.minutes)} [[${r.list}]] ${title}`.trimEnd() + tail;
}

const LINE_RE = /^\s*[-*+]\s+(\d{4}-\d{1,2}-\d{1,2})\s+(\d{1,2}:\d{2})\s+(\S+)\s+\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\](.*)$/;
const TAGS_RE = /\s*\[tags::([^\]]*)\]\s*$/i;

/** Parse one line of the focus log; null for a line that is not a session (headings, paragraphs, lines in other shapes) */
export function parseFocusLogLine(line: string): FocusEntry | null {
  const m = LINE_RE.exec(line);
  if (!m) return null;
  const minutes = parseDuration(m[3]);
  if (minutes === null || minutes <= 0) return null;
  const [y, mo, d] = m[1].split("-");
  let rest = m[5];
  let tags: string[] = [];
  const tm = TAGS_RE.exec(rest);
  if (tm) {
    tags = tm[1]
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean);
    rest = rest.slice(0, tm.index);
  }
  return {
    date: `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`,
    start: m[2].padStart(5, "0"),
    minutes,
    list: m[4].trim(),
    title: rest.trim(),
    tags,
  };
}

/** Every session of a focus log, in file order */
// @tg: implements:: [[openspec:focus-timer#Focus log]] {confidence: partial}
export function parseFocusLog(text: string): FocusEntry[] {
  const out: FocusEntry[] = [];
  for (const line of text.split(/\r?\n/)) {
    const e = parseFocusLogLine(line);
    if (e) out.push(e);
  }
  return out;
}

/** The text of the focus log with `line` appended; a new file starts with the heading */
export function appendFocusLogLine(text: string | null, line: string, heading: string): string {
  if (text === null) return `# ${heading}\n\n${line}\n`;
  if (!text) return `${line}\n`;
  return text.endsWith("\n") ? `${text}${line}\n` : `${text}\n${line}\n`;
}

/** Total minutes of the entries whose day passes `inRange` */
export function focusedMinutes(entries: readonly FocusEntry[], inRange: (date: string) => boolean): number {
  let sum = 0;
  for (const e of entries) if (inRange(e.date)) sum += e.minutes;
  return sum;
}
