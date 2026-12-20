// Contexts ("Work", "Home"): named sets of tags. A task belongs to a context when it or one of its subtasks has
// one of the context's tags; choosing a context in the sidebar narrows every board to its tasks (see
// `matchesFilters`). Contexts are kept in the settings, together with the name of the chosen one.
import type { TaskNode } from "./store";
import { isValidTag } from "./tags";

/** A tag of a context: `includeSubtags` also covers the tags nested below it (`work` covers `work/meetings`) */
export interface ContextTag {
  tag: string;
  includeSubtags: boolean;
}

export interface TaskContext {
  name: string;
  tags: ContextTag[];
}

/** Whether a tag of a task matches a tag of a context; case is ignored, as in Obsidian */
function tagMatches(have: string, want: ContextTag): boolean {
  const h = have.toLowerCase();
  const w = want.tag.toLowerCase();
  return h === w || (want.includeSubtags && h.startsWith(w + "/"));
}

/** Whether the task itself (not its subtasks) has one of the context's tags */
export function hasContextTag(t: TaskNode, c: TaskContext): boolean {
  return (t.tags || []).some((tag) => c.tags.some((w) => tagMatches(tag, w)));
}

/** Whether the task belongs to the context: it or one of its subtasks has one of the context's tags */
// @tg: implements:: [[openspec:contexts#Tasks in a context]]
export function inContext(t: TaskNode, c: TaskContext): boolean {
  return hasContextTag(t, c) || t.children.some((child) => inContext(child, c));
}

/** The context named `name` (case ignored), or null */
export function findContext(contexts: readonly TaskContext[] | undefined, name: string | null | undefined): TaskContext | null {
  if (!name) return null;
  const key = name.toLowerCase();
  return (contexts || []).find((c) => c.name.toLowerCase() === key) || null;
}

/** A tag as typed in the context dialog, without a leading `#` and surrounding whitespace */
export function cleanContextTag(tag: string): string {
  return tag.trim().replace(/^#+/, "").trim();
}

/** Tags of a context with empty ones and repeats (case ignored) dropped; the first occurrence is kept */
export function dedupeContextTags(tags: readonly ContextTag[]): ContextTag[] {
  const seen = new Set<string>();
  const out: ContextTag[] = [];
  for (const t of tags) {
    const tag = cleanContextTag(t.tag);
    if (!tag || seen.has(tag.toLowerCase())) continue;
    seen.add(tag.toLowerCase());
    out.push({ tag, includeSubtags: t.includeSubtags });
  }
  return out;
}

/** Why a context can't be saved, or null if it can: an empty name, a name taken by another context, an invalid tag */
export type ContextProblem = { kind: "noName" } | { kind: "nameTaken"; name: string } | { kind: "invalidTag"; tag: string };

/**
 * Check a context before saving it. `original`: the name of the context being edited (null for a new one), which may
 * keep its name or change only its case
 */
// @tg: implements:: [[openspec:contexts#Context dialog]]
export function contextProblem(contexts: readonly TaskContext[], c: TaskContext, original: string | null): ContextProblem | null {
  const name = c.name.trim();
  if (!name) return { kind: "noName" };
  const other = findContext(contexts, name);
  if (other && (original === null || other.name.toLowerCase() !== original.toLowerCase())) return { kind: "nameTaken", name };
  const bad = c.tags.find((t) => !isValidTag(cleanContextTag(t.tag)));
  return bad ? { kind: "invalidTag", tag: cleanContextTag(bad.tag) } : null;
}

/** What the settings hold about contexts */
export interface ContextSettings {
  contexts: TaskContext[];
  activeContext: string | null;
}

/**
 * Save a context: replace the context named `original` in its place (keeping it chosen under its new name if it was
 * chosen), or append a new one when `original` is null or unknown. The name is trimmed and the tags deduplicated
 */
export function saveContext(s: ContextSettings, c: TaskContext, original: string | null) {
  const saved: TaskContext = { name: c.name.trim(), tags: dedupeContextTags(c.tags) };
  const old = findContext(s.contexts, original);
  if (old) {
    s.contexts = s.contexts.map((x) => (x === old ? saved : x));
    if (findContext([old], s.activeContext)) s.activeContext = saved.name;
  } else {
    s.contexts = [...s.contexts, saved];
  }
}

/** Remove a context; clear the choice if it was the chosen one */
// @tg: implements:: [[openspec:contexts#Context menu]]
export function deleteContext(s: ContextSettings, name: string) {
  const old = findContext(s.contexts, name);
  if (!old) return;
  s.contexts = s.contexts.filter((x) => x !== old);
  if (findContext([old], s.activeContext)) s.activeContext = null;
}

/** Contexts as loaded from data.json: drop malformed entries, empty and repeated names, invalid and repeated tags */
export function normalizeContexts(raw: unknown): TaskContext[] {
  if (!Array.isArray(raw)) return [];
  const out: TaskContext[] = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const name = String((r as { name?: unknown }).name ?? "").trim();
    if (!name || findContext(out, name)) continue;
    const rawTags = (r as { tags?: unknown }).tags;
    const tags = dedupeContextTags(
      (Array.isArray(rawTags) ? rawTags : [])
        .filter((t): t is { tag?: unknown; includeSubtags?: unknown } => !!t && typeof t === "object")
        .map((t) => ({ tag: String(t.tag ?? ""), includeSubtags: t.includeSubtags !== false }))
    ).filter((t) => isValidTag(t.tag));
    out.push({ name, tags });
  }
  return out;
}
