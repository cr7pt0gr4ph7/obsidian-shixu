// Links to a passage of a page: https://example.com/#:~:text=first%20words,last%20words

/** Longer passages are named by their first and last words */
const MAX_EXACT = 100;
const WORDS = 5;

/** The first or last words of a line; Chinese and Japanese have words without spaces between them */
function edgeWords(line: string, side: "first" | "last"): string {
  const words = [...new Intl.Segmenter(undefined, { granularity: "word" }).segment(line)].filter((s) => s.isWordLike);
  if (words.length <= WORDS) return line;
  if (side === "last") return line.slice(words[words.length - WORDS].index);
  const last = words[WORDS - 1];
  return line.slice(0, last.index + last.segment.length);
}

/** `encodeURIComponent` leaves "-", which separates context from the text */
const encode = (text: string) => encodeURIComponent(text).replace(/-/g, "%2D");

/**
 * The address of the passage `text` on the page `url`. A browser only finds whole words, so `cut` completes the words
 * the selection cuts off. A part of the fragment must not reach over a paragraph, so each is taken from one line.
 */
export function linkToPassage(url: string, text: string, cut: { before: string; after: string }): string {
  const lines = (cut.before + text.trim() + cut.after)
    .split(/[\n\t]+/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  if (!lines.length) return url;
  const first = lines[0];
  const last = lines[lines.length - 1];
  const start = edgeWords(first, "first");
  const end = edgeWords(last, "last");
  const exact = lines.length === 1 && (first.length <= MAX_EXACT || start.length + end.length >= first.length);
  const fragment = exact ? encode(first) : `${encode(start)},${encode(end)}`;
  const [page, hash = ""] = url.split(/#(.*)/s);
  return `${page}#${hash.split(":~:")[0]}:~:text=${fragment}`;
}
