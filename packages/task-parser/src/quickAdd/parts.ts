// Quick add: the parts recognized in a text, which can be switched off one by one. The words of a part that is off stay
// in the title
import { LINK_MASK } from "#task-parser/text/links";
import type { ParsedInput } from "./quickAdd";

/** A part of what quick add recognized: one per kind, but each tag, blocker and link is a part of its own */
export type QuickAddPart = "due" | "deadline" | "time" | "repeat" | "priority" | "estimate" | "waiting" | `tag:${string}` | `blockedBy:${string}` | `link:${string}`;
/** The parts that are switched off */
export type PartsOff = ReadonlySet<QuickAddPart>;

export const tagPart = (tag: string): QuickAddPart => `tag:${tag.toLowerCase()}`;
export const blockerPart = (link: string): QuickAddPart => `blockedBy:${link}`;
export const linkPart = (target: string): QuickAddPart => `link:${target}`;

/** Told about each piece of `text` that is about to be taken out, and the parts read from it */
export type OnCut = (text: string, start: number, length: number, parts: QuickAddPart[]) => void;

/** `p` without the values of the parts that are off; the title stays */
export function withoutParts(p: ParsedInput, off: PartsOff): ParsedInput {
  const waits = !off.has("waiting");
  return {
    ...p,
    due: off.has("due") ? null : p.due,
    deadline: off.has("deadline") ? null : p.deadline,
    time: off.has("time") ? null : p.time,
    repeat: off.has("repeat") ? null : p.repeat,
    important: p.important && !off.has("priority"),
    urgent: p.urgent && !off.has("priority"),
    tags: p.tags.filter((t) => !off.has(tagPart(t))),
    estimate: off.has("estimate") ? 0 : p.estimate,
    waiting: waits ? p.waiting : [],
    since: waits ? p.since : null,
    blockedBy: p.blockedBy.filter((b) => !off.has(blockerPart(b))),
    links: p.links.filter((l) => !off.has(linkPart(l.target))),
  };
}

const count = (text: string) => text.replace(/\s+/g, "").length;

/**
 * Follows which characters of a masked text are taken out of it, whatever happens to the whitespace meanwhile, so that
 * the words of some parts can be put back in their places.
 */
export class Cuts {
  /** The index in the text of each character that is still there, without whitespace */
  private left: number[];
  private taken = new Map<number, QuickAddPart[]>();

  constructor(private readonly text: string) {
    this.left = [...text.matchAll(/\S/g)].map((m) => m.index);
  }

  readonly cut: OnCut = (text, start, length, parts) => {
    const out = this.left.splice(count(text.slice(0, start)), count(text.slice(start, start + length)));
    for (const i of out) this.taken.set(i, parts);
  };

  /** Whether a part that is off was read from words of the text */
  touches(off: PartsOff): boolean {
    return [...this.taken.values()].some((parts) => parts.some((p) => off.has(p)));
  }

  /** What is left of the text with the words of the parts that are off; `links` are all links masked in it */
  restore(off: PartsOff, links: readonly string[], unmaskFields: (s: string) => string): string {
    let out = "";
    let gap = false;
    let link = 0;
    // A field is masked as a whole, any other link as one character
    for (const m of this.text.matchAll(/\[\u2063\d+\u2063\]|[^]/g)) {
      const written = unmaskFields(m[0]).replaceAll(LINK_MASK, () => links[link++] ?? "");
      const parts = this.taken.get(m.index);
      if (/^\s$/.test(m[0]) || (parts && !parts.some((p) => off.has(p)))) {
        gap = true;
        continue;
      }
      out += (gap && out ? " " : "") + written;
      gap = false;
    }
    // An emoji in front of its value would be read again from the written line
    return out.replace(/(?:[\u{1F4C5}\u23F3\u{1F5D3}\u23F0]\uFE0F?\s*(?=\d))|(?:\u{1F501}\uFE0F?\s*(?=every\b))/gu, "");
  }
}
