// Template placeholders (`{{…}}`): text that is filled in later. Nothing is read from inside one, and one that stands
// where an attribute's value is expected (`⏰ {{time+5m}}`) is kept as that attribute's value
import type { TaskNode } from "#obsidian-plugin/tasks/model";

/** Every placeholder of a text, which ends at the first `}}` of its line */
export const PLACEHOLDER_RE = /\{\{[^\n]*?\}\}/g;

/** What stands for a placeholder in masked text: still in braces, which end a tag and may be in a link */
export const MASKED_SRC = "\\{\\{\\u2063\\d+\\u2063\\}\\}";
const MASK_RE = /\{\{\u2063(\d+)\u2063\}\}/g;
const WHOLE_MASK_RE = new RegExp(`^${MASKED_SRC}$`);

/** A masked placeholder that is the whole value of an emoji: with nothing but whitespace, a field or an emoji after it */
export const MASKED_VALUE_SRC = `${MASKED_SRC}(?=\\s|$|\\[|\\p{Extended_Pictographic})`;
/** After a value: no placeholder that continues it, as in `2026-12-1{{day}}` */
export const NOT_CONTINUED_SRC = "(?!\\d*\\{\\{\\u2063)";

/** Whether masked text is one placeholder and nothing else */
export const isMaskedPlaceholder = (text: string) => WHOLE_MASK_RE.test(text.trim());

/** `text` with the inside of every placeholder hidden, and a function that puts it back into any part of the text */
// @tg: implements:: [[openspec:quick-add-parsing#Template placeholders in the text]]
// @tg: implements:: [[openspec:task-file-format#Template placeholders]]
export function maskPlaceholders(text: string): { masked: string; unmask: (s: string) => string } {
  const found: string[] = [];
  const masked = text.replace(PLACEHOLDER_RE, (whole) => `{{\u2063${found.push(whole) - 1}\u2063}}`);
  return { masked, unmask: found.length ? (s) => s.replace(MASK_RE, (whole, i: string) => found[Number(i)] ?? whole) : (s) => s };
}

/** Attributes with one value: a value that is set replaces the placeholder */
const SINGLE = [
  "createdAt", "startDate", "due", "deadline", "time", "repeat", "important", "urgent", "shelved", "proposed",
  "postponed", "order", "estimate", "spent", "since", "completedAt",
] as const satisfies readonly (keyof TaskNode)[];
/** Attributes with several values, which a placeholder can stand beside */
type ListKey = "goals" | "blockedBy" | "waiting" | "source" | "link";
export type PlaceholderKey = (typeof SINGLE)[number] | ListKey;
/** The placeholder (`{{…}}`, as written) of each attribute that has one */
export type Placeholders = Partial<Record<PlaceholderKey, string>>;

/** Forget the placeholders of these attributes, which get a value or are removed. Those beside several values stay */
export function dropPlaceholders(t: TaskNode, keys: string[]) {
  if (!t.placeholders) return;
  const kept = Object.entries(t.placeholders).filter(([k]) => !keys.includes(k) || !(SINGLE as readonly string[]).includes(k));
  t.placeholders = kept.length ? Object.fromEntries(kept) : undefined;
}

/** Forget the placeholders whose attribute has a value, so they don't come back when the value is removed */
export function settlePlaceholders(t: TaskNode) {
  if (!t.placeholders) return;
  const set: string[] = SINGLE.filter((k) => t[k] || (k === "order" && t.order !== null));
  if (!t.waiting?.length && !t.placeholders.waiting) set.push("since");
  dropPlaceholders(t, set);
}

/** The placeholders of these attributes, for a copy of the task */
export function copyPlaceholders(t: TaskNode, keys: PlaceholderKey[]): Pick<TaskNode, "placeholders"> {
  const own = Object.entries(t.placeholders ?? {}).filter(([k]) => keys.includes(k as PlaceholderKey));
  return own.length ? { placeholders: Object.fromEntries(own) } : {};
}
