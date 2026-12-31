// What Obsidian knows of a note's text: its properties, headings, list items, block ids, tags and links
import { parseYaml } from "../util";

export interface Loc {
  line: number;
  col: number;
  offset: number;
}
export interface Pos {
  start: Loc;
  end: Loc;
}
export interface CachedMetadata {
  frontmatter?: Record<string, any>;
  frontmatterPosition?: Pos;
  headings?: { heading: string; level: number; position: Pos }[];
  /** `parent` is the line of the item above, or for the outermost items minus the line their list starts at */
  listItems?: { id?: string; task?: string; parent: number; position: Pos }[];
  /** By id in lower case */
  blocks?: Record<string, { id: string; position: Pos }>;
  tags?: { tag: string; position: Pos }[];
  links?: { link: string; original: string; displayText?: string; position: Pos }[];
}

const LIST_ITEM = /^([\t ]*)(?:[-*+]|\d+[.)])[\t ]+(?:\[(.)\][\t ])?/;
const BLOCK_ID = /(?:^|\s)\^([A-Za-z0-9-]+)\s*$/;
const TAG = /(?<=^|\s)#([\p{L}\p{N}\p{M}\p{Extended_Pictographic}_/-]*[^\P{L}][\p{L}\p{N}\p{M}\p{Extended_Pictographic}_/-]*)/gu;
const LINK = /\[\[([^\][|]+)(?:\|([^\]]*))?\]\]/g;

export function parseMetadata(text: string): CachedMetadata {
  const cache: CachedMetadata = {};
  const lines = text.split("\n");
  let offset = 0;
  const starts = lines.map((line) => {
    const start = offset;
    offset += line.length + 1;
    return start;
  });
  const span = (line: number, from: number, to: number, endLine = line): Pos => ({
    start: { line, col: from, offset: starts[line] + from },
    end: { line: endLine, col: to, offset: starts[endLine] + to },
  });

  let first = 0;
  if (/^---\s*$/.test(lines[0])) {
    const end = lines.findIndex((line, i) => i > 0 && /^---\s*$/.test(line));
    if (end > 0) {
      first = end + 1;
      cache.frontmatterPosition = span(0, 0, lines[end].length, end);
      try {
        const properties = parseYaml(lines.slice(1, end).join("\n"));
        if (properties && typeof properties === "object" && !Array.isArray(properties)) cache.frontmatter = properties;
      } catch {
        // Properties that are no YAML
      }
    }
  }

  let fence: string | null = null;
  let listStart = -1;
  /** The items that the next one may be under, from the outermost */
  let above: { indent: number; line: number }[] = [];
  for (let i = first; i < lines.length; i++) {
    const line = lines[i];
    const mark = /^\s*(?:>\s*)*(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (mark?.startsWith(fence)) fence = null;
      continue;
    }
    if (mark) {
      fence = mark;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*?)\s*$/.exec(line);
    if (heading) (cache.headings ??= []).push({ heading: heading[2], level: heading[1].length, position: span(i, 0, line.length) });

    const id = BLOCK_ID.exec(line)?.[1];
    if (id) (cache.blocks ??= {})[id.toLowerCase()] = { id, position: span(i, 0, line.length) };

    const item = LIST_ITEM.exec(line);
    if (item) {
      const indent = item[1].replace(/\t/g, "    ").length;
      if (listStart < 0) listStart = i;
      above = above.filter((a) => a.indent < indent);
      // Obsidian has no line 0 with a minus sign: a list at the top of the note counts from -1
      const parent = above[above.length - 1]?.line ?? -Math.max(listStart, 1);
      above.push({ indent, line: i });
      (cache.listItems ??= []).push({ ...(id ? { id } : {}), ...(item[2] !== undefined ? { task: item[2] } : {}), parent, position: span(i, item[1].length, line.length) });
    } else if (line.trim() && !/^\s/.test(line)) {
      listStart = -1;
      above = [];
    }

    // Neither tags nor links are in code
    const plain = line.replace(/`[^`]*`/g, (code) => " ".repeat(code.length));
    for (const m of plain.matchAll(TAG)) (cache.tags ??= []).push({ tag: m[0], position: span(i, m.index!, m.index! + m[0].length) });
    for (const m of plain.matchAll(LINK)) {
      (cache.links ??= []).push({ link: m[1], original: m[0], displayText: m[2] ?? m[1], position: span(i, m.index!, m.index! + m[0].length) });
    }
  }
  return cache;
}
