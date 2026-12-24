// Capturing tasks from the text of a note ("Add to Quiet Tasks", "Add task about this note"): what the selected text becomes
// in the "New task" dialog, the tasks of a selection of several list items, the source link back to the note and the
// link that replaces the selection. Pure functions over text; the editor and the dialog are wired in `captureUi.ts`.
import { today } from "@quiet-tasks/utilities/dates";
import { parseSmartInput } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
import { mergeTags } from "@quiet-tasks/task-store/lists/defaults";
import { parseTaskSection } from "@quiet-tasks/task-parser/format/listFile";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { applyQuickFields, parseTaskLine } from "@quiet-tasks/task-parser/format/taskLine";
import { walkTasks } from "@quiet-tasks/task-parser/tree";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/** Quote markers at the start of a line: `>`, `> >`, … */
const QUOTE_RE = /^[ \t]*(?:>[ \t]?)+/;
/** A list item: its indentation, marker and the space after it, an optional checkbox, and the rest */
const ITEM_RE = /^([ \t]*)([-*+]|\d{1,9}[.)])([ \t]+|$)(\[[ xX-]\](?:[ \t]+|$))?(.*)$/;

/** The parts of a line: quote markers, and for a list item its indentation, marker, checkbox and text */
interface LineParts {
  quote: string;
  /** Indentation, marker and the space after it (for a list item) */
  prefix: string;
  indent: number;
  item: boolean;
  checkbox: string | null;
  text: string;
}

const width = (ws: string) => ws.replace(/\t/g, "  ").length;

function splitLine(line: string): LineParts {
  const quote = QUOTE_RE.exec(line)?.[0] ?? "";
  const rest = line.slice(quote.length);
  const m = ITEM_RE.exec(rest);
  if (!m) {
    const ws = /^[ \t]*/.exec(rest)![0];
    return { quote, prefix: "", indent: width(ws), item: false, checkbox: null, text: rest.trim() };
  }
  return { quote, prefix: m[1] + m[2] + (m[3] || " "), indent: width(m[1]), item: true, checkbox: m[4] ? m[4].trim() : null, text: m[5].trim() };
}

/** What the "New task" dialog starts with for captured text */
export interface CapturedTask {
  /** The title, parsed with quick add as the user types */
  title: string;
  note: string[];
  /** Created as done ("Create as done" is the dialog's main button), with this completion date or today */
  done: boolean;
  completedAt: string | null;
  /** Attributes of a checkbox line */
  due?: string | null;
  startDate?: string | null;
  deadline?: string | null;
  time?: string | null;
  repeat?: string | null;
  important?: boolean;
  urgent?: boolean;
  tags?: string[];
  /** The links of a checkbox line, with their types */
  links?: { type: "source" | "link"; target: string }[];
  extra?: Pick<TaskNode, "shelved" | "estimate" | "spent" | "waiting" | "since" | "blockedBy" | "goals" | "placeholders">;
}

/** A checkbox line as a list file's task line (`- [x] …`), whatever its marker was */
function asTaskLine(parts: LineParts): string {
  return `- ${parts.checkbox} ${parts.text}`;
}

/**
 * The dialog's values for text of a note: list and quote markers are removed; a checkbox line is read like a task line
 * of a list file (its block id dropped), a checked one presets "Create as done"; other text is the title, parsed with
 * quick add. Of several lines, the first non-empty one is the title and the others are the note
 */
// @tg: implements:: [[openspec:task-capture#Text taken from the note]]
export function captureText(text: string): CapturedTask {
  const lines = text.replace(/\r\n?/g, "\n").split("\n").map(splitLine).filter((p) => p.text);
  const out: CapturedTask = { title: "", note: [], done: false, completedAt: null };
  if (!lines.length) return out;
  const [first, ...rest] = lines;
  out.note = rest.map((p) => p.text);
  const node = first.checkbox ? parseTaskLine(asTaskLine(first)) : null;
  if (!node) {
    out.title = first.text;
    return out;
  }
  out.title = node.title;
  out.done = !isOpenStatus(node.status);
  out.completedAt = node.completedAt;
  out.due = node.due;
  out.startDate = node.startDate;
  out.deadline = node.deadline ?? null;
  out.time = node.time;
  out.repeat = node.repeat;
  out.important = node.important;
  out.urgent = node.urgent;
  out.tags = [...node.tags];
  out.links = node.links.map((l) => ({ type: l.type, target: l.target }));
  out.extra = {
    shelved: node.shelved,
    estimate: node.estimate,
    spent: node.spent,
    waiting: [...(node.waiting ?? [])],
    since: node.since,
    blockedBy: [...(node.blockedBy ?? [])],
    goals: [...(node.goals ?? [])],
    placeholders: node.placeholders,
  };
  out.note = [...node.note, ...out.note];
  return out;
}

/** The top-level items of a selection of list items: the line of each, and the lines nested under it */
interface ItemBlock {
  /** Index of the item's line in the selection */
  line: number;
  /** Index after its last nested line */
  end: number;
}

/** The list items at the lowest indentation of the text's non-empty lines, each with its nested lines */
function topItems(lines: LineParts[]): ItemBlock[] {
  const filled = lines.filter((p) => p.text || p.item);
  if (!filled.length) return [];
  const min = Math.min(...filled.map((p) => p.indent));
  const blocks: ItemBlock[] = [];
  lines.forEach((p, i) => {
    if (p.item && p.indent === min) {
      if (blocks.length) blocks[blocks.length - 1].end = i;
      blocks.push({ line: i, end: lines.length });
    } else if ((p.text || p.item) && p.indent <= min && blocks.length && blocks[blocks.length - 1].end === lines.length) {
      // A line at the lowest indentation that is no list item ends the item before it
      blocks[blocks.length - 1].end = i;
    }
  });
  // Trailing blank lines are not part of the last item
  for (const b of blocks) while (b.end > b.line + 1 && !lines[b.end - 1].text && !lines[b.end - 1].item) b.end--;
  return blocks;
}

/** Whether the text holds two or more list items at its lowest indentation ("Several list items") */
// @tg: implements:: [[openspec:task-capture#Several list items]]
export function isSeveralListItems(text: string): boolean {
  return topItems(text.replace(/\r\n?/g, "\n").split("\n").map(splitLine)).length >= 2;
}

/**
 * The tasks of a selection of several list items: one per item at the lowest indentation, with the items nested under
 * it as its subtasks and the other nested lines as its note, as with task lines pasted from outside. Checkbox items
 * keep their attributes (block ids dropped), checked ones are completed (on their `✅` date or today); other items are
 * read with quick add.
 */
// @tg: implements:: [[openspec:task-capture#Several list items]]
export function captureItems(text: string, now: string = today()): TaskNode[] {
  const raw = text.replace(/\r\n?/g, "\n").split("\n");
  const lines = raw.map(splitLine);
  const out: TaskNode[] = [];
  for (const b of topItems(lines)) {
    const base = lines[b.line].indent;
    const plain = new Set<number>();
    const section = lines.slice(b.line, b.end).map((p, k) => {
      const pad = " ".repeat(Math.max(0, p.indent - base));
      if (!p.item) return p.text ? `${pad}  ${p.text}` : "";
      if (!p.checkbox) plain.add(k);
      return `${pad}- ${p.checkbox ?? "[ ]"} ${p.text}`;
    });
    const plainNodes = new Set<TaskNode>();
    const { tasks } = parseTaskSection(section.join("\n"), undefined, (node, lineIdx) => {
      if (plain.has(lineIdx)) plainNodes.add(node);
    });
    walkTasks(tasks, (t) => {
      t.blockId = undefined;
      if (!isOpenStatus(t.status) && !t.completedAt) t.completedAt = now;
      if (!plainNodes.has(t)) return;
      const p = parseSmartInput(t.title, now);
      t.title = p.title || t.title;
      t.due = p.due ?? t.due;
      t.deadline = p.deadline ?? t.deadline ?? null;
      t.time = p.time ?? t.time;
      t.repeat = p.repeat ?? t.repeat;
      t.important = t.important || p.important;
      t.urgent = t.urgent || p.urgent;
      t.tags = mergeTags(t.tags, p.tags);
      applyQuickFields(t, p);
    });
    out.push(...tasks);
  }
  return out;
}

/** A heading line (`## Agenda`) and its text */
const HEADING_RE = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/;
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/**
 * The text of the nearest heading at or above line `line` of a note (outside code blocks), or null when there is
 * none or it can't be linked: a heading with `#`, `^`, `|`, `[` or `]` (see "Wikilink target syntax")
 */
// @tg: implements:: [[openspec:task-capture#Source link]]
export function nearestHeading(lines: readonly string[], line: number): string | null {
  let heading: string | null = null;
  let fence: string | null = null;
  // Frontmatter at the top is not part of the note's text
  let start = 0;
  if (lines[0]?.trim() === "---") {
    const end = lines.findIndex((l, i) => i > 0 && /^(---|\.\.\.)\s*$/.test(l));
    if (end > 0) start = end + 1;
  }
  for (let i = start; i <= line && i < lines.length; i++) {
    const f = FENCE_RE.exec(lines[i]);
    if (fence) {
      if (f && f[1][0] === fence[0] && f[1].length >= fence.length && !lines[i].trim().slice(f[1].length).trim()) fence = null;
      continue;
    }
    if (f) {
      fence = f[1];
      continue;
    }
    const h = HEADING_RE.exec(lines[i]);
    if (h && h[2].trim()) heading = h[2].trim();
  }
  return heading && !/[#^|[\]]/.test(heading) ? heading : null;
}

/** The source link to a note (`[[Note]]`, given as the link text from the list file) or to one of its headings */
// @tg: implements:: [[openspec:task-capture#Source link]]
export function sourceLink(noteLinktext: string, heading: string | null): string {
  return heading ? `[[${noteLinktext}#${heading}]]` : `[[${noteLinktext}]]`;
}

/** The link that replaces captured text: `[[<list link>#^<block id>|<title>]]`, with brackets and bars in the title made spaces */
// @tg: implements:: [[openspec:task-capture#Replace selection with link]]
export function taskLink(listLinktext: string, blockId: string, title: string): string {
  const alias = title.replace(/[[\]|]/g, " ").replace(/\s+/g, " ").trim();
  return `[[${listLinktext}#^${blockId}${alias ? `|${alias}` : ""}]]`;
}

/**
 * The text that replaces captured text with `link`: a list item keeps its quote markers, indentation and list marker
 * and loses its checkbox; other text is replaced as a whole
 */
// @tg: implements:: [[openspec:task-capture#Replace selection with link]]
export function replaceWithLink(captured: string, link: string): string {
  const first = captured.replace(/\r\n?/g, "\n").split("\n")[0];
  const p = splitLine(first);
  return p.item ? `${p.quote}${p.prefix}${link}` : link;
}

/**
 * The text that replaces a selection of several list items: each top-level item becomes a link to its task (`links`,
 * in the order of the items) and its nested lines are removed; other lines stay as they are
 */
// @tg: implements:: [[openspec:task-capture#Replace selection with link]]
export function replaceItemsWithLinks(text: string, links: readonly string[]): string {
  const raw = text.replace(/\r\n?/g, "\n").split("\n");
  const lines = raw.map(splitLine);
  const blocks = topItems(lines);
  const out: string[] = [];
  let i = 0;
  blocks.forEach((b, n) => {
    while (i < b.line) out.push(raw[i++]);
    const p = lines[b.line];
    out.push(`${p.quote}${p.prefix}${links[n] ?? p.text}`);
    i = b.end;
  });
  while (i < raw.length) out.push(raw[i++]);
  return out.join("\n");
}
