// The text of a list file: its parts, and the task section as a tree of tasks with the text between them
import { splitFrontmatter } from "./frontmatter";
import type { TaskNode } from "#task-parser/model";
import { isFailedStatus, isNonTaskStatus } from "#task-parser/statuses";
import { isTaskLine, parseLinkLine, parseTaskLine, serializeTask, THEMATIC_BREAK_RE } from "./taskLine";

/**
 * Split a list file into frontmatter, the descriptive text before the first task, and the task section;
 * taskLineOffset is the line number (0-based) of the task section's first line within the whole file.
 */
// @tg: implements:: [[openspec:task-file-format#List file layout]]
export function splitListFile(text: string): { frontmatter: string; preamble: string; taskText: string; taskLineOffset: number } {
  const { frontmatter, body: afterFm } = splitFrontmatter(text);
  const body = afterFm.replace(/^\s*#.*\r?\n?/, "");
  // Preserve plain descriptions/level-2 headings before the first task line, so plugin writes don't accidentally delete user notes
  const bodyLines = body.split(/\r?\n/);
  const firstTaskIdx = firstTaskLine(bodyLines);
  const preamble = firstTaskIdx > 0 ? bodyLines.slice(0, firstTaskIdx).join("\n").trim() : firstTaskIdx < 0 ? body.trim() : "";
  const taskText = firstTaskIdx >= 0 ? bodyLines.slice(firstTaskIdx).join("\n") : "";
  const bodyStartLine = (text.slice(0, text.length - body.length).match(/\n/g) || []).length;
  return { frontmatter, preamble, taskText, taskLineOffset: bodyStartLine + Math.max(firstTaskIdx, 0) };
}

// ---------- Markdown block structure (CommonMark list items, code blocks, blank lines) ----------

/** Width of a line's leading whitespace; tabs count as two spaces */
export function indentWidth(line: string): number {
  const m = /^[\t ]*/.exec(line);
  return m ? m[0].replace(/\t/g, "  ").length : 0;
}

/** Remove up to `cols` columns of leading whitespace (tabs count as two spaces), keeping deeper indentation */
function dedent(line: string, cols: number): string {
  const ws = /^[\t ]*/.exec(line)![0];
  const width = ws.replace(/\t/g, "  ").length;
  return " ".repeat(Math.max(0, width - cols)) + line.slice(ws.length);
}

const isBlank = (line: string) => !line.trim();

export interface Fence {
  char: string;
  len: number;
}

/** The opening line of a fenced code block (up to three spaces of indentation) */
export function fenceOpen(line: string): Fence | null {
  const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
  if (!m || (m[1][0] === "`" && m[2].includes("`"))) return null;
  return { char: m[1][0], len: m[1].length };
}

export function fenceCloses(line: string, f: Fence): boolean {
  const m = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
  return !!m && m[1][0] === f.char && m[1].length >= f.len;
}

const ATX_HEADING_RE = /^ {0,3}#{1,6}(?:[ \t]|$)/;
/** The start of a CommonMark HTML block that can interrupt a paragraph (kinds 1 to 6) */
const HTML_BLOCK_START_RE =
  /^ {0,3}(?:<(?:script|pre|style|textarea)(?:[\s>]|$)|<!--|<\?|<![A-Za-z]|<!\[CDATA\[|<\/?(?:address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul)(?:[\s/>]|$))/i;
/** The first line of an Obsidian callout, e.g. `[!TIP]` or `[!warning]- Title` (inside a quote) */
export const CALLOUT_RE = /^\[![^\]\s]+\][+-]?(?:\s|$)/;
const LIST_MARKER_RE = /^\s*(?:[-+*]|\d{1,9}[.)])(?:[ \t]|$)/;

/** Whether a line can continue the paragraph above it lazily (a CommonMark lazy continuation line) */
function canContinueLazily(line: string): boolean {
  return (
    !THEMATIC_BREAK_RE.test(line) &&
    !ATX_HEADING_RE.test(line) &&
    !fenceOpen(line.trimStart()) &&
    !/^\s*>/.test(line) &&
    !LIST_MARKER_RE.test(line) &&
    !HTML_BLOCK_START_RE.test(line.trimStart())
  );
}

/** Whether a line is paragraph text that a lazy continuation line can continue */
function isParagraphText(line: string): boolean {
  return !isBlank(line) && !THEMATIC_BREAK_RE.test(line) && !ATX_HEADING_RE.test(line) && !fenceOpen(line);
}

/**
 * Collapse each run of empty lines into one, except inside fenced code blocks and between two lines of an
 * indented code block (indented by four or more spaces).
 */
// @tg: implements:: [[openspec:task-file-format#Repeated empty lines are collapsed]]
export function collapseBlankLines(lines: string[]): string[] {
  const out: string[] = [];
  let fence: Fence | null = null;
  const nextNonBlank = (i: number) => {
    for (let j = i + 1; j < lines.length; j++) if (!isBlank(lines[j])) return lines[j];
    return null;
  };
  let prevNonBlank: string | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (fence) {
      out.push(line);
      if (fenceCloses(line, fence)) fence = null;
      continue;
    }
    if (isBlank(line)) {
      if (out.length && isBlank(out[out.length - 1])) {
        const next = nextNonBlank(i);
        const inIndentedCode = prevNonBlank !== null && next !== null && indentWidth(prevNonBlank) >= 4 && indentWidth(next) >= 4;
        if (!inIndentedCode) continue;
      }
      out.push(line);
      continue;
    }
    fence = fenceOpen(line);
    prevNonBlank = line;
    out.push(line);
  }
  return out;
}

/**
 * A note's lines as they are stored: each run of empty lines kept as one empty line (outside code), none at
 * either end, and lines of only whitespace outside code made empty
 */
// @tg: implements:: [[openspec:task-file-format#Subtasks and note lines]]
export function normalizeNoteLines(lines: string[]): string[] {
  let fence: Fence | null = null;
  const plain = lines.map((line) => {
    if (fence) {
      if (fenceCloses(line, fence)) fence = null;
      return line;
    }
    fence = fenceOpen(line);
    return isBlank(line) ? "" : line;
  });
  return trimBlankLines(collapseBlankLines(plain));
}

/**
 * Add what the user wrote on completing or failing a task: a single line goes to the end of the title
 * (`Call Anna -> no answer`), several lines become a paragraph of their own at the end of the task's note, starting with
 * `✅`, or with `❌` if the task failed
 */
// @tg: implements:: [[openspec:task-operations#Completing with a note]]
export function addCompletionNote(t: Pick<TaskNode, "title" | "note" | "status">, text: string) {
  const lines = normalizeNoteLines(text.split(/\r\n|\r|\n/));
  if (!lines.length) return;
  if (lines.length === 1) t.title = `${t.title} -> ${lines[0].trim()}`;
  else t.note = normalizeNoteLines([...t.note, "", `${isFailedStatus(t.status) ? "❌" : "✅"} ${lines[0].trimStart()}`, ...lines.slice(1)]);
}

/** Remove empty lines at both ends */
function trimBlankLines(lines: string[]): string[] {
  let a = 0;
  let b = lines.length;
  while (a < b && isBlank(lines[a])) a++;
  while (b > a && isBlank(lines[b - 1])) b--;
  return lines.slice(a, b);
}

/** Index of the first task line, skipping fenced code blocks; -1 if there is none */
export function firstTaskLine(lines: string[]): number {
  let fence: Fence | null = null;
  for (let i = 0; i < lines.length; i++) {
    if (fence) {
      if (fenceCloses(lines[i], fence)) fence = null;
      continue;
    }
    if (isTaskLine(lines[i])) return i;
    fence = fenceOpen(lines[i]);
  }
  return -1;
}

/**
 * Text of a list's task section that belongs to no task, kept verbatim (e.g. a paragraph, a heading or a
 * horizontal rule between two tasks, or empty lines between tasks).
 */
export interface TextBlock {
  /** Its place among the list's top-level tasks: before the top-level task with this index; Infinity: after the last task */
  at: number;
  lines: string[];
}

/** An open list item while reading the task section */
interface OpenItem {
  node: TaskNode;
  /** Indentation of the task line */
  indent: number;
  /** Column where the item's content starts (CommonMark): lines indented at least this far belong to it */
  col: number;
}

/** Content column of a task line: its indentation, the dash, and 1 to 4 following spaces (1 if there are none or more) */
function contentColumn(line: string, indent: number): number {
  const m = /^[\t ]*-([ \t]*)/.exec(line)!;
  const spaces = m[1].replace(/\t/g, "  ").length;
  return indent + 1 + (spaces >= 1 && spaces <= 4 ? spaces : 1);
}

/**
 * Read a list's task section. The lines that a CommonMark parser would put into a task's list item (lines indented
 * to its content column, lazy continuation lines of its paragraph, and empty lines inside it) become note lines of
 * that task, unless they are task lines themselves. All other lines are kept verbatim as text blocks.
 */
// @tg: implements:: [[openspec:task-file-format#Reading the task section]] {reviewed: "fp:8c0be1f2d7a8"}
// @tg: implements:: [[openspec:task-file-format#Subtasks and note lines]]
// @tg: implements:: [[openspec:task-file-format#Text outside tasks is kept]]
// @tg: implements:: [[openspec:task-lists#Stable task identity across reloads]] {reviewed: "fp:8c0be1f2d7a8"}
export function parseTaskSection(
  text: string,
  idPrefix?: string,
  onTask?: (node: TaskNode, lineIdx: number) => void
): { tasks: TaskNode[]; texts: TextBlock[] } {
  const roots: TaskNode[] = [];
  const texts: TextBlock[] = [];
  let stack: OpenItem[] = [];
  /** The item whose paragraph a lazy continuation line would continue */
  let para: OpenItem | null = null;
  /** An open fenced code block: in a task's content (`owner`), possibly inside its `>` note lines, or at the top level */
  let fence: (Fence & { owner: OpenItem | null; quoted: boolean }) | null = null;
  let blanks: string[] = [];
  let block: TextBlock | null = null;
  const notes = new Set<TaskNode>();

  const addText = (line: string) => {
    if (!block) texts.push((block = { at: roots.length, lines: [] }));
    block.lines.push(line);
  };
  const addNote = (item: OpenItem, line: string) => {
    item.node.note.push(line);
    notes.add(item.node);
  };
  /**
   * A line of an item's content, relative to its content column; a `>` note line loses its `>`. Deeper indentation
   * is kept only where it means something: in code, in an indented code block and under a list item of the note.
   */
  const noteText = (item: OpenItem, line: string, quoted: boolean, code = false) => {
    const rel = indentWidth(line) - item.col;
    if (quoted && /^\s*>/.test(line) && rel <= 3) return line.replace(/^\s*>\s?/, "");
    if (code || rel >= 4) return dedent(line, item.col);
    const underListItem = item.node.note.some((n) => LIST_MARKER_RE.test(n) && indentWidth(n) < rel);
    return underListItem ? dedent(line, item.col) : line.trimStart();
  };

  /**
   * A line of the type Non-task (see task-statuses) and what is indented below it: kept verbatim, as text that belongs
   * to no task at the top level, or among the subtasks of the task it stands under (`hidden`)
   */
  let nonTask: { indent: number; hidden: string[] | null } | null = null;

  const lines = text.split(/\r?\n/);
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    const indent = indentWidth(line);

    if (nonTask) {
      if (isBlank(line)) {
        blanks.push(line);
        continue;
      }
      if (indent > nonTask.indent) {
        const hidden = nonTask.hidden;
        if (hidden) {
          blanks.forEach(() => hidden.push(""));
          hidden.push(dedent(line, nonTask.indent));
        } else {
          blanks.forEach(addText);
          addText(line);
        }
        blanks = [];
        continue;
      }
      nonTask = null;
    }

    if (fence) {
      if (!fence.owner) {
        addText(line);
        if (fenceCloses(line, fence)) fence = null;
        continue;
      }
      // A non-empty line indented less than the item's content ends the item, and the code block with it
      if (isBlank(line) || indent >= fence.owner.col) {
        const content = noteText(fence.owner, line, fence.quoted, true);
        addNote(fence.owner, content);
        if (fenceCloses(content, fence)) fence = null;
        continue;
      }
      fence = null;
    }

    if (isBlank(line)) {
      blanks.push(line);
      para = null;
      continue;
    }

    // A list item under a task that holds only links: links of that task, at this place among its subtasks
    const links = isTaskLine(line) ? parseLinkLine(line) : null;
    const linkOwner = links && [...stack].reverse().find((it) => it.indent < indent);
    if (links && linkOwner) {
      while (stack[stack.length - 1] !== linkOwner) stack.pop();
      const owner = linkOwner.node;
      for (const { type, target } of links) {
        if (!owner.links.some((l) => l.target === target)) owner.links.push({ type, target, after: [...owner.children] });
      }
      blanks = [];
      block = null;
      para = null;
      continue;
    }

    const node = isTaskLine(line) ? parseTaskLine(line) : null;
    // @tg: implements:: [[openspec:task-statuses#Non-task lines]]
    if (node && isNonTaskStatus(node.status)) {
      while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
      const owner = stack[stack.length - 1] ?? null;
      let hidden: string[] | null = null;
      if (owner) {
        hidden = [dedent(line, indent)];
        (owner.node.hiddenLines ??= []).push({ after: [...owner.node.children], lines: hidden });
      } else {
        stack = [];
        blanks.forEach(addText);
        addText(line);
      }
      blanks = [];
      para = null;
      nonTask = { indent, hidden };
      continue;
    }
    if (node) {
      while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
      const parent = stack[stack.length - 1];
      if (parent) parent.node.children.push(node);
      else {
        // Empty lines between top-level tasks belong to no task and are kept
        blanks.forEach(addText);
        roots.push(node);
      }
      blanks = [];
      block = null;
      const item: OpenItem = { node, indent, col: contentColumn(line, indent) };
      stack.push(item);
      para = isBlank(line.slice(contentColumn(line, indent))) && !node.title ? null : item;
      onTask?.(node, lineIdx);
      continue;
    }

    // Lines of other kinds: content of an open item, or text that belongs to no task
    let owner: OpenItem | null = null;
    if (!blanks.length && para && canContinueLazily(line)) owner = para;
    else {
      while (stack.length && stack[stack.length - 1].col > indent) stack.pop();
      owner = stack[stack.length - 1] ?? null;
    }

    if (owner) {
      blanks.forEach(() => addNote(owner!, ""));
      blanks = [];
      const quoted = /^\s*>/.test(line) && indent - owner.col <= 3;
      const content: string = owner === para && indent < owner.col ? line.trimStart() : noteText(owner, line, true);
      addNote(owner, content);
      const f = fenceOpen(content);
      if (f) fence = { ...f, owner, quoted };
      const indentedCode: boolean = !para && indent - owner.col >= 4;
      para = !f && !indentedCode && isParagraphText(content) ? owner : null;
    } else {
      // The list ends here: this line and everything up to the next task line belong to no task
      stack = [];
      blanks.forEach(addText);
      blanks = [];
      addText(line);
      const f = fenceOpen(line);
      if (f) fence = { ...f, owner: null, quoted: false };
      para = null;
    }
  }

  for (const n of notes) n.note = normalizeNoteLines(n.note);
  for (const b of texts) {
    b.lines = collapseBlankLines(b.lines);
    // Text after the last task stays at the end of the list
    if (b.at === roots.length) b.at = Infinity;
  }

  if (idPrefix !== undefined) {
    let i = 0;
    const walk = (n: TaskNode) => {
      n.id = idPrefix + i++;
      n.children.forEach(walk);
    };
    roots.forEach(walk);
  }
  return { tasks: roots, texts };
}

/** Read the tasks of a list's task section (see parseTaskSection) */
export function parseMarkdown(text: string, idPrefix?: string, onTask?: (node: TaskNode, lineIdx: number) => void): TaskNode[] {
  return parseTaskSection(text, idPrefix, onTask).tasks;
}

export function serializeTasks(tasks: TaskNode[]): string {
  if (!tasks.length) return "";
  return tasks.map((t) => serializeTask(t)).join("\n") + "\n";
}

/**
 * Write a list's task section: its top-level tasks, with each text block before the task it was read before (or at
 * the end), and each run of empty lines collapsed into one.
 */
// @tg: implements:: [[openspec:task-file-format#Text outside tasks is kept]]
export function serializeTaskSection(tasks: TaskNode[], texts: TextBlock[] = []): string {
  const out: string[] = [];
  let ti = 0;
  tasks.forEach((t, i) => {
    while (ti < texts.length && texts[ti].at <= i) out.push(...texts[ti++].lines);
    out.push(...serializeTask(t).split("\n"));
  });
  while (ti < texts.length) out.push(...texts[ti++].lines);
  const lines = trimBlankLines(collapseBlankLines(out));
  return lines.length ? lines.join("\n") + "\n" : "";
}
