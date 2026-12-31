// Links in a note that lead to a renamed one: wiki links and Markdown links in the text and in the properties. Code is left alone
import { parentPath } from "./path";

/** In a table the `|` before the shown text has a backslash, which is not part of the target */
const WIKI = /\[\[([^\][|#\n]+?)(?=\\?[\]|#])/g;
/** Quotes, callouts and lists can stand before the start of a code block */
const FENCE = /^((?:\s*(?:>|[-*+]\s|\d+[.)]\s))*\s*)(`{3,}(?=[^`]*$)|~{3,})/;
const MARKDOWN = /(\]\()(<[^<>\n]+>|[^()\s<>]+(?:\([^()\s]*\)[^()\s<>]*)*)(?=[)\s])/g;
const CODE_SPAN = /(`+)(?!`)[^\n]*?[^`\n]\1(?!`)/g;

/** `Work/../Home.md` → `Home.md`; null if it leads out of the vault */
export function resolvePath(folder: string, path: string): string | null {
  const names = folder === "/" ? [] : folder.split("/");
  for (const name of path.split("/")) {
    if (name === "..") {
      if (!names.length) return null;
      names.pop();
    } else if (name && name !== ".") names.push(name);
  }
  return names.join("/") || "/";
}

export function relativePath(folder: string, path: string): string {
  const from = folder === "/" ? [] : folder.split("/");
  const to = path.split("/");
  while (from.length && to.length > 1 && from[0] === to[0]) {
    from.shift();
    to.shift();
  }
  return [...from.map(() => ".."), ...to].join("/");
}

/** The path a Markdown link names, without its heading; null for the address of a page, or a link inside the note */
export function pathOfLink(target: string): { path: string; rest: string } | null {
  const plain = target.startsWith("<") ? target.slice(1, -1) : target;
  if (/^[a-z][a-z0-9+.-]*:/i.test(plain) || plain.startsWith("#")) return null;
  const at = plain.indexOf("#");
  const path = at < 0 ? plain : plain.slice(0, at);
  try {
    return { path: decodeURIComponent(path), rest: plain.slice(path.length) };
  } catch {
    return { path, rest: plain.slice(path.length) };
  }
}

export interface LinkChanges {
  /** The new target of a wiki link, null to leave it */
  wiki(target: string): string | null;
  /** The new path of a Markdown link, null to leave it */
  markdown(path: string): string | null;
}

/** The quotes around a place in a line of the properties, as YAML reads them */
function quoteAt(line: string, at: number): "'" | '"' | null {
  let quote: "'" | '"' | null = null;
  for (let i = 0; i < at; i++) {
    const c = line[i];
    if (!quote) {
      // Only at the start of a value; elsewhere it is part of the text
      if ((c === "'" || c === '"') && /(?:^|[:\-,[]\s*|\s)$/.test(line.slice(0, i))) quote = c;
    } else if (quote === '"' && c === "\\") i++;
    else if (c === quote) {
      if (quote === "'" && line[i + 1] === "'") i++;
      else quote = null;
    }
  }
  return quote;
}
const QUOTING = {
  "'": { read: (s: string) => s.replace(/''/g, "'"), write: (s: string) => s.replace(/'/g, "''") },
  '"': { read: (s: string) => s.replace(/\\(["\\])/g, "$1"), write: (s: string) => s.replace(/["\\]/g, "\\$&") },
};

export function changeLinks(text: string, changes: LinkChanges): string {
  const lines = text.split("\n");
  const end = lines[0].trimEnd() === "---" ? lines.findIndex((line, i) => i > 0 && line.trimEnd() === "---") : -1;
  let fence: { mark: string; isQuoted: boolean; indent: number } | null = null;
  return lines
    .map((line, i) => {
      if (i <= end) return changeLine(line, changes, true);
      if (fence) {
        const isOutside = (fence.isQuoted && !/^\s*>/.test(line)) || (!fence.isQuoted && !!line.trim() && /^\s*/.exec(line)![0].length < fence.indent);
        if (!isOutside) {
          const close = /^[\s>]*(`{3,}|~{3,})\s*$/.exec(line)?.[1];
          if (close?.startsWith(fence.mark)) fence = null;
          return line;
        }
        // The quote or list item is over, and the code in it as well
        fence = null;
      }
      const [, before, mark] = FENCE.exec(line) ?? [];
      if (mark) {
        // What belongs to a list item is indented at least one place deeper than its mark
        const item = /^(\s*)(?:[-*+]|\d+[.)])\s/.exec(before);
        fence = { mark, isQuoted: before.includes(">"), indent: item ? item[1].length + 1 : 0 };
        return line;
      }
      return changeLine(line, changes, false);
    })
    .join("\n");
}

function changeLine(line: string, { wiki, markdown }: LinkChanges, isProperty: boolean): string {
  /** Replaces the targets for which there is a new one, outside of code and with the quotes as YAML wants them */
  const replaceTargets = (text: string, links: RegExp, targetAt: number, change: (target: string) => string | null) => {
    const code = isProperty ? [] : [...text.matchAll(CODE_SPAN)].map((m) => [m.index!, m.index! + m[0].length]);
    return text.replace(links, (...match: any[]) => {
      const [whole, target, at] = [match[0] as string, match[targetAt] as string, match[targetAt + 1] as number];
      if (code.some(([from, to]) => at > from && at < to)) return whole;
      const quote = isProperty ? quoteAt(text, at) : null;
      const next = change(quote ? QUOTING[quote].read(target) : target);
      return next === null ? whole : whole.slice(0, whole.length - target.length) + (quote ? QUOTING[quote].write(next) : next);
    });
  };
  const changed = replaceTargets(line, MARKDOWN, 2, (target) => {
    const link = pathOfLink(target);
    const next = link && markdown(link.path);
    if (!link || next === null) return null;
    return target.startsWith("<") ? `<${next}${link.rest}>` : encodeURI(next).replace(/[#?]/g, encodeURIComponent).replace(/\(/g, "%28").replace(/\)/g, "%29") + link.rest;
  });
  return replaceTargets(changed, WIKI, 1, wiki);
}

/** Where a Markdown link may lead: from the note's folder, from the root, or by the name alone */
export function placesOf(path: string, note: string): string[] {
  const near = path.startsWith("/") ? null : resolvePath(parentPath(note), path);
  const root = resolvePath("/", path);
  return [near, root].filter((p): p is string => p !== null && p !== "/");
}
