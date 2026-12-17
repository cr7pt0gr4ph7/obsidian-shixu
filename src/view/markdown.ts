// Lightweight rendering of task titles and memos: [[wikilinks]] and a small Markdown subset

/** Split text into plain parts and [[wikilinks]] (with an optional |display text) */
export function splitWikiLinks(text: string): { text: string; link?: string }[] {
  const parts: { text: string; link?: string }[] = [];
  const re = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  let lastIdx = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > lastIdx) parts.push({ text: text.slice(lastIdx, m.index) });
    parts.push({ text: (m[2] || m[1]).trim(), link: m[1].trim() });
    lastIdx = m.index + m[0].length;
  }
  if (lastIdx < text.length) parts.push({ text: text.slice(lastIdx) });
  return parts;
}

export type InlineToken = { kind: "text" | "code" | "strong" | "em"; text: string };

export type MarkdownBlock =
  | { kind: "code"; text: string }
  | { kind: "space" }
  | { kind: "heading"; level: 1 | 2 | 3 | 4; inline: InlineToken[] }
  | { kind: "quote"; inline: InlineToken[] }
  | { kind: "check"; done: boolean; inline: InlineToken[] }
  | { kind: "item"; inline: InlineToken[] }
  | { kind: "paragraph"; inline: InlineToken[] };

/** Inline `code`, **bold** and *italic* */
export function parseInline(text: string): InlineToken[] {
  const out: InlineToken[] = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ kind: "text", text: text.slice(last, m.index) });
    const tok = m[0];
    if (tok.startsWith("`")) out.push({ kind: "code", text: tok.slice(1, -1) });
    else if (tok.startsWith("**")) out.push({ kind: "strong", text: tok.slice(2, -2) });
    else out.push({ kind: "em", text: tok.slice(1, -1) });
    last = m.index + tok.length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

/** Blocks of the memo preview: code fences, headings, quotes, checklists, bullet lists and paragraphs */
export function parseMarkdown(md: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  let inCode = false;
  let codeLines: string[] = [];
  for (const line of md.split(/\r?\n/)) {
    if (/^```/.test(line.trim())) {
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        inCode = false;
        blocks.push({ kind: "code", text: codeLines.join("\n") });
      }
      continue;
    }
    if (inCode) {
      codeLines.push(line);
      continue;
    }
    if (!line.trim()) {
      blocks.push({ kind: "space" });
      continue;
    }
    const hm = /^(#{1,4})\s+(.+)$/.exec(line);
    if (hm) {
      blocks.push({ kind: "heading", level: hm[1].length as 1 | 2 | 3 | 4, inline: parseInline(hm[2]) });
      continue;
    }
    if (/^>\s?/.test(line)) {
      blocks.push({ kind: "quote", inline: parseInline(line.replace(/^>\s?/, "")) });
      continue;
    }
    const tm = /^\s*-\s+\[([ xX])\]\s+(.+)$/.exec(line);
    if (tm) {
      blocks.push({ kind: "check", done: tm[1] !== " ", inline: parseInline(tm[2]) });
      continue;
    }
    const lm = /^\s*[-*]\s+(.+)$/.exec(line);
    if (lm) {
      blocks.push({ kind: "item", inline: parseInline(lm[1]) });
      continue;
    }
    blocks.push({ kind: "paragraph", inline: parseInline(line) });
  }
  return blocks;
}
