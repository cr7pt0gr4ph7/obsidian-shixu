// Hidden tags: the tags that the sidebar group "Tags" and the task rows leave out. Hiding changes neither the tasks nor
// what a filter or the search finds.
import { isValidTag } from "@quiet-tasks/task-parser/text/tags";
import { tagMatches, type ContextTag } from "@quiet-tasks/task-query/contextTags";
import { cleanContextTag } from "./contexts";

/** A hidden tag (without `#`): `includeSubtags` also hides the tags nested below it (`work` hides `work/meetings`) */
export type HiddenTag = ContextTag;

/**
 * Why row `i` of the hidden tags hides nothing, if it doesn't: no tag yet, an invalid tag, or a tag repeated from an
 * earlier row (compared without case)
 */
// @tg: implements:: [[openspec:settings#Hidden tag settings]]
export function hiddenTagProblem(rows: readonly HiddenTag[], i: number): "empty" | "invalid" | "repeated" | null {
  const tag = cleanContextTag(rows[i].tag);
  if (!tag) return "empty";
  if (!isValidTag(tag)) return "invalid";
  return rows.slice(0, i).some((r) => cleanContextTag(r.tag).toLowerCase() === tag.toLowerCase()) ? "repeated" : null;
}

/** The hidden tags that apply: rows without a problem */
export function validHiddenTags(rows: readonly HiddenTag[]): HiddenTag[] {
  return rows.filter((_, i) => hiddenTagProblem(rows, i) === null);
}

/** Whether a tag of a task is hidden; case is ignored, as in Obsidian */
// @tg: implements:: [[openspec:sidebar#Hidden tags]]
// @tg: implements:: [[openspec:task-rows#Hidden tags on rows]]
export function isTagHidden(tag: string, hidden: readonly HiddenTag[]): boolean {
  return hidden.some((h) => h.tag !== "" && tagMatches(tag, h));
}

/** Saved hidden tags: rows with a string tag, kept even when invalid so the settings tab can mark them */
export function toHiddenTags(raw: unknown): HiddenTag[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r): r is { tag: string; includeSubtags?: unknown } => !!r && typeof r === "object" && typeof (r as HiddenTag).tag === "string")
    .map((r) => ({ tag: cleanContextTag(r.tag), includeSubtags: r.includeSubtags !== false }));
}
