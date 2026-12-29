// Quick add in a title that is edited: which part of the new text is read, given the title before
import { maskFields } from "#task-parser/text/fields";
import { hideInLinks } from "#task-parser/text/links";
import { maskPlaceholders } from "#task-parser/text/placeholders";
import { extractTags } from "#task-parser/text/tags";
import { today } from "@quiet-tasks/utilities/dates";
import { tagPart, withoutParts, type PartsOff } from "./parts";
import { parseSmartInput, type ParsedInput } from "./quickAdd";

/** Stands for the kept part of the title while the text after it is parsed: a character no keyword or tag has */
const KEPT = "\uE000";
/** A word; Chinese is written without spaces, so each of its characters counts as one */
const WORD_RE = /\p{Script=Han}|[^\s\p{Script=Han}]+/gu;

/** What two words are compared by: without regard to case and to punctuation at the end */
const plainWord = (word: string) => word.toLowerCase().replace(/(?<=.)[.,;:!?…。，；：！？、]+$/u, "");

/** `text` with links, fields and placeholders as one word each, and a function that puts them back into any part of it */
function maskWhole(text: string): { masked: string; unmask: (s: string) => string } {
  const templates = maskPlaceholders(text);
  const links = hideInLinks(templates.masked);
  const fields = maskFields(links.masked);
  return { masked: fields.masked, unmask: (s) => templates.unmask(links.unmask(fields.unmask(s))) };
}

/** The index in `b` after its last word that is kept from `a` (longest common subsequence); 0 for none */
function keptWords(a: string[], b: string[]): number {
  const common = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
  }
  let end = 0;
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) {
      i++;
      end = ++j;
    } else if (common[i + 1][j] >= common[i][j + 1]) i++;
    else j++;
  }
  return end;
}

/**
 * Quick add for the title `text` that replaces the title `from`: tags are read anywhere, everything else only in the
 * text after the last word kept from `from`. So a word like "today" in an old title stays when a typo next to it is
 * fixed. A text that keeps no word is read as a whole. The words of the parts in `off` stay in the title.
 */
// @tg: implements:: [[openspec:quick-add-parsing#Editing a title]]
// @tg: implements:: [[decisions#Quick add in an edited title reads its end]]
export function parseTitleEdit(from: string, text: string, now: string = today(), off?: PartsOff): ParsedInput {
  const old = maskWhole(from);
  const { masked, unmask } = maskWhole(text.trim());
  const words = [...masked.matchAll(WORD_RE)];
  const kept = keptWords(
    [...old.masked.matchAll(WORD_RE)].map((m) => plainWord(old.unmask(m[0]))),
    words.map((m) => plainWord(unmask(m[0])))
  );
  if (!kept) return parseSmartInput(text, now, off);

  const last = words[kept - 1];
  let end = last.index + last[0].length;
  // Text written directly after a kept word belongs to it
  end += /^\S*/.exec(masked.slice(end))![0].length;
  const tags: string[] = [];
  const untagged = extractTags(masked.slice(0, end), tags, (tag) => !!off?.has(tagPart(tag)));
  const head = unmask(tags.length ? untagged.replace(/\s+/g, " ").trim() : untagged);
  const tail = unmask(masked.slice(end)).trim();
  const p = parseSmartInput(head ? `${KEPT} ${tail}` : tail || text, now, off);
  const all = { ...p, title: head ? p.title.replace(KEPT, () => head) : p.title, tags: [...new Set([...tags, ...p.tags])] };
  return off ? withoutParts(all, off) : all;
}
