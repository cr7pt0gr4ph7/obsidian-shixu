// Cleaning and cutting text from web pages and mails. It is untrusted: it stays plain text, and what a reader could not see
// is taken out.

/** A first line up to this length becomes the title of a task as it is, a longer one is cut */
export const MAX_TITLE = 120;

// Control characters except tab and line feed, zero-width characters, soft hyphens and marks that change the text's
// direction. Not the joiners U+200C and U+200D, which emoji and some scripts need
const HIDDEN = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g;

/** The text without hidden characters and with "\n" for every line break */
export const withoutHidden = (text: string): string => text.replace(/\r\n?/g, "\n").replace(HIDDEN, "");

/** The cleaned text in one line, with single spaces */
export const oneLine = (text: string): string => withoutHidden(text).replace(/\s+/g, " ").trim();

/**
 * What fits before an ellipsis; null if the text is not too long. Counts UTF-16 code units, as the plugin's limits do, so that
 * the plugin does not cut once more, and splits no character that takes two of them, such as an emoji
 */
function head(text: string, max: number): string | null {
  return text.length <= max ? null : text.slice(0, max - 1).replace(/[\ud800-\udbff]$/, "");
}

/** Cut to at most `max` UTF-16 code units, with an ellipsis */
export function cut(text: string, max: number): string {
  const start = head(text, max);
  return start === null ? text : start.trimEnd() + "…";
}

/** Like `cut`, but between words, unless that would take away about half of the text */
export function cutAtWord(text: string, max: number): string {
  const start = head(text, max);
  if (start === null) return text;
  const space = start.search(/\s\S*$/);
  return (space > max / 2 ? start.slice(0, space) : start).trimEnd() + "…";
}
