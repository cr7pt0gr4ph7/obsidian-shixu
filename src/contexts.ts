// Contexts ("Work", "Home"): named sets of tags. A task belongs to a context when it or one of its subtasks has
// one of the context's tags; choosing a context in the sidebar narrows every board to its tasks (see
// `matchesFilters`). Contexts are kept in the settings, together with the choice (a context or "Unassigned").
import { tr } from "./i18n";
import { LIST_ICONS, listColorValue, PALETTE, type TaskNode } from "./store";
import { isValidTag } from "./tags";

/** A tag of a context: `includeSubtags` also covers the tags nested below it (`work` covers `work/meetings`) */
export interface ContextTag {
  tag: string;
  includeSubtags: boolean;
}

export interface TaskContext {
  name: string;
  tags: ContextTag[];
  /** A theme color name or a hex color, as for lists */
  color: string;
  /** One of the list icons */
  icon: string;
}

/** Icon of a context that has none (or an unknown one) */
export const DEFAULT_CONTEXT_ICON = "layers";

/** Color for a new context: the first theme color no context has, as lists get theirs */
// @tg: implements:: [[openspec:contexts#Context color and icon]]
export function nextContextColor(contexts: readonly TaskContext[]): string {
  const used = new Set(contexts.map((c) => c.color));
  return PALETTE.find((c) => !used.has(c)) || PALETTE[contexts.length % PALETTE.length];
}

/** A saved icon if it is one of the list icons, otherwise the default */
function contextIcon(value: unknown): string {
  const id = typeof value === "string" ? value.trim().toLowerCase() : "";
  return LIST_ICONS.some((ic) => ic.id === id) ? id : DEFAULT_CONTEXT_ICON;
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

/** Whether the task belongs to none of the contexts ("Unassigned") */
// @tg: implements:: [[openspec:contexts#Unassigned tasks]]
export function inNoContext(t: TaskNode, contexts: readonly TaskContext[]): boolean {
  return !contexts.some((c) => inContext(t, c));
}

/** What is chosen in "My contexts": a context by name, or "Unassigned" (the tasks in no context) */
export type ContextChoice = { kind: "context"; name: string } | { kind: "unassigned" };

/** Whether a top-level task passes the choice; every task does without one */
export function matchesChoice(t: TaskNode, choice: ContextChoice | null, contexts: readonly TaskContext[]): boolean {
  if (!choice) return true;
  if (choice.kind === "unassigned") return inNoContext(t, contexts);
  const c = findContext(contexts, choice.name);
  return !c || inContext(t, c);
}

/**
 * A saved choice that still applies: a context that exists (under its current spelling) or "Unassigned" while there are
 * contexts; null for anything else. A plain string is read as a context name
 */
export function validChoice(raw: unknown, contexts: readonly TaskContext[]): ContextChoice | null {
  if (typeof raw === "string") raw = { kind: "context", name: raw };
  if (!raw || typeof raw !== "object" || !contexts.length) return null;
  const r = raw as { kind?: unknown; name?: unknown };
  if (r.kind === "unassigned") return { kind: "unassigned" };
  const c = r.kind === "context" && typeof r.name === "string" ? findContext(contexts, r.name) : null;
  return c ? { kind: "context", name: c.name } : null;
}

/** The tooltip of a context's sidebar entry: its tags, marking those that include their sub-tags */
export function contextTagsLabel(c: Pick<TaskContext, "tags">): string {
  if (!c.tags.length) return tr("view.contextNoTags");
  const tags = c.tags.map((t) => (t.includeSubtags ? tr("view.contextTagWithSubtags", { tag: `#${t.tag}` }) : `#${t.tag}`));
  return tr("view.contextTagsTip", { tags: tags.join(tr("view.contextTagSep")) });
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
  activeContext: ContextChoice | null;
}

/** Whether the choice names this context */
function choosesContext(choice: ContextChoice | null, c: TaskContext): boolean {
  return choice?.kind === "context" && !!findContext([c], choice.name);
}

/**
 * Save a context: replace the context named `original` in its place (keeping it chosen under its new name if it was
 * chosen), or append a new one when `original` is null or unknown. The name is trimmed and the tags deduplicated
 */
export function saveContext(s: ContextSettings, c: TaskContext, original: string | null) {
  const saved: TaskContext = { name: c.name.trim(), tags: dedupeContextTags(c.tags), color: listColorValue(c.color) ?? nextContextColor(s.contexts), icon: contextIcon(c.icon) };
  const old = findContext(s.contexts, original);
  if (old) {
    s.contexts = s.contexts.map((x) => (x === old ? saved : x));
    if (choosesContext(s.activeContext, old)) s.activeContext = { kind: "context", name: saved.name };
  } else {
    s.contexts = [...s.contexts, saved];
  }
}

/** How "My contexts" is ordered: the manual order, by name, or by open task count (most first) */
export type ContextSort = "manual" | "name" | "count";
export const CONTEXT_SORTS: readonly ContextSort[] = ["manual", "name", "count"];

/** The sort after `sort` for the toggle in the heading of "My contexts": manual → name → count → manual */
export function nextContextSort(sort: ContextSort): ContextSort {
  return CONTEXT_SORTS[(CONTEXT_SORTS.indexOf(sort) + 1) % CONTEXT_SORTS.length];
}

/** A saved sort, or "manual" for anything else */
export function validContextSort(raw: unknown): ContextSort {
  return CONTEXT_SORTS.includes(raw as ContextSort) ? (raw as ContextSort) : "manual";
}

/**
 * The contexts in the order `sort` asks for; ties keep the manual order. `count` gives a context's open task count,
 * needed only for "count"
 */
// @tg: implements:: [[openspec:contexts#Context sort order]]
export function sortContexts(contexts: readonly TaskContext[], sort: ContextSort, count: (c: TaskContext) => number): TaskContext[] {
  const list = [...contexts];
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true }));
  else if (sort === "count") {
    const n = new Map(list.map((c) => [c, count(c)]));
    list.sort((a, b) => n.get(b)! - n.get(a)!);
  }
  return list;
}

/**
 * Move the context `from` to the place of `to`, as a dragged sidebar entry dropped on another: before it when moved
 * up, after it when moved down
 */
// @tg: implements:: [[openspec:contexts#Reorder contexts]]
export function moveContext(s: ContextSettings, from: string, to: string) {
  const a = findContext(s.contexts, from);
  const b = findContext(s.contexts, to);
  if (!a || !b || a === b) return;
  const rest = s.contexts.filter((x) => x !== a);
  const at = s.contexts.indexOf(b);
  rest.splice(at, 0, a);
  s.contexts = rest;
}

/** Remove a context; clear the choice if it was the chosen one, or if it was "Unassigned" and no context is left */
// @tg: implements:: [[openspec:contexts#Context menu]] {reviewed: "fp:aed38dc75c50"}
export function deleteContext(s: ContextSettings, name: string) {
  const old = findContext(s.contexts, name);
  if (!old) return;
  s.contexts = s.contexts.filter((x) => x !== old);
  if (choosesContext(s.activeContext, old) || (s.activeContext?.kind === "unassigned" && !s.contexts.length)) s.activeContext = null;
}

/**
 * Contexts as loaded from data.json: drop malformed entries, empty and repeated names, invalid and repeated tags; a
 * missing or unknown color becomes the next free theme color, a missing or unknown icon the default icon
 */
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
    const color = listColorValue((r as { color?: unknown }).color) ?? nextContextColor(out);
    out.push({ name, tags, color, icon: contextIcon((r as { icon?: unknown }).icon) });
  }
  return out;
}
