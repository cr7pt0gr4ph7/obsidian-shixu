import { maskLinks } from "./links";

/**
 * #tag recognition rules, consistent with Obsidian itself.
 *
 * Obsidian's (app.js) rules:
 *   - `#` must be at the start of the line or after a whitespace character;
 *   - the tag body is the longest run of "non-forbidden characters"; the forbidden characters are: whitespace,
 *     U+2000–U+206F (General Punctuation), U+2E00–U+2E7F (Supplemental Punctuation) and
 *     ' ! " # $ % & ( ) * + , . : ; < = > ? @ ^ ` { | } ~ [ ] \
 *     so Chinese, Japanese, letters with diacritics (ä ö ü ß é …), emoji, `_`, `-`, `/` are all allowed;
 *   - the tag ends at the first forbidden character (e.g. `#tag,` is recognized as `tag`), with no length limit;
 *   - purely numeric ones (e.g. `#123`) are not tags.
 */
const TAG_CHAR = "[^\\u2000-\\u206F\\u2E00-\\u2E7F'!\"#$%&()*+,.:;<=>?@^`{|}~\\[\\]\\\\\\s]";

/** Matches #tags in text: capture group 1 is the leading whitespace (or empty), capture group 2 is the tag name (without #). */
export const TAG_IN_TEXT_RE = new RegExp(`(^|\\s)#(${TAG_CHAR}+)`, "g");

const TAG_NAME_RE = new RegExp(`^${TAG_CHAR}+$`);
const NUMERIC_RE = /^\d+$/;

/** Whether a tag name (without #) is a valid tag as recognized by Obsidian. */
export function isValidTag(tag: string): boolean {
  return TAG_NAME_RE.test(tag) && !NUMERIC_RE.test(tag);
}

/** What a tag is compared by: case doesn't matter, as in Obsidian */
export const tagKey = (tag: string): string => tag.toLowerCase();

/** Whether two tags are the same one, ignoring case; a nested tag is another tag */
export const sameTag = (a: string, b: string): boolean => tagKey(a) === tagKey(b);

/** Whether `tag` is among `tags`, ignoring case */
export const hasTag = (tags: readonly string[] | undefined, tag: string): boolean => !!tags?.some((t) => sameTag(t, tag));

/** `a` followed by the tags of `b` that `a` doesn't have yet, ignoring case; the first spelling is kept */
export function mergeTags(a: readonly string[], b: readonly string[]): string[] {
  const seen = new Set(a.map(tagKey));
  const out = [...a];
  for (const t of b) {
    if (seen.has(tagKey(t))) continue;
    seen.add(tagKey(t));
    out.push(t);
  }
  return out;
}

/** The index of the `#` that starts the first valid tag in the text (see `extractTags`), or -1 if there is none. */
export function firstTagIndex(text: string): number {
  for (const m of text.matchAll(TAG_IN_TEXT_RE)) {
    if (!NUMERIC_RE.test(m[2])) return m.index! + m[1].length;
  }
  return -1;
}

/**
 * Extract and remove #tags from the text, returning the remaining text (whitespace not collapsed).
 * Invalid ones (e.g. purely numeric `#123`) and links (e.g. `[[Note #Heading]]`) are left as is. A tag that `asWord`
 * accepts leaves its name in the text.
 */
// @tg: implements:: [[openspec:task-file-format#Tag recognition]]
export function extractTags(text: string, tags: string[], asWord?: (tag: string) => boolean): string {
  if (!text.includes("#")) return text;
  const { masked, unmask } = maskLinks(text);
  return unmask(
    masked.replace(TAG_IN_TEXT_RE, (whole: string, lead: string, tag: string) => {
      if (NUMERIC_RE.test(tag)) return whole;
      if (!tags.includes(tag)) tags.push(tag);
      return lead + (asWord?.(tag) ? tag : " ");
    })
  );
}
