// Contexts ("Work", "Home"): named sets of tags. A task belongs to a context when it or one of its subtasks has
// one of the context's tags; choosing a context in the sidebar narrows every board to its tasks (see
// `matchesFilters`). Contexts are kept in the settings, together with the choice (a context or "Unassigned").
import { tr } from "@quiet-tasks/i18n";
import { LIST_ICONS, listColorValue, PALETTE } from "@quiet-tasks/task-store/lists/appearance";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { MANUAL_SORTS, nextSort, sortItems, validSort, type RailSort } from "./sidebarSort";
import { isValidTag } from "@quiet-tasks/task-parser/text/tags";
import { hasContextTag, inContext, type ContextTag } from "@quiet-tasks/task-query/contextTags";
import { findContext } from "@quiet-tasks/task-store/contexts";

export { hasContextTag, inContext, type ContextTag };

export interface TaskContext {
  name: string;
  tags: ContextTag[];
  /** A theme color name or a hex color, as for lists */
  color: string;
  /** One of the list icons */
  icon: string;
  /** The list chosen at first by "New task" in the context's menu; left out without one */
  defaultList?: string;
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

/** Whether the task belongs to none of the contexts ("Unassigned") */
// @tg: implements:: [[openspec:contexts#Unassigned tasks]]
export function inNoContext(t: TaskNode, contexts: readonly TaskContext[]): boolean {
  return !contexts.some((c) => inContext(t, c));
}

/** An entry of "My contexts": a context by name, or "Unassigned" (the tasks in no context) */
export type ContextChoice = { kind: "context"; name: string } | { kind: "unassigned" };

/** An entry chosen in "My contexts": its tasks are shown, or hidden if `negated` */
export type ContextFilter = ContextChoice & { negated: boolean };

/**
 * What the settings hold about the choice: a single shown entry as it is, which earlier versions read too, several or
 * hidden entries as a list, and null for nothing
 */
export type SavedContextChoice = ContextChoice | ContextFilter[] | null;

/** Whether two entries are the same context, or both "Unassigned" */
export function sameContextChoice(a: ContextChoice, b: ContextChoice): boolean {
  return a.kind === "context" ? b.kind === "context" && a.name.toLowerCase() === b.name.toLowerCase() : b.kind === "unassigned";
}

/**
 * Whether a top-level task passes the choice: it must belong to one of the shown entries, if there are any, and to none
 * of the hidden ones. As with tags, a hidden context hides the tasks with one of its tags themselves, not those with
 * only a subtask in it. Every task passes without a choice
 */
// @tg: implements:: [[openspec:contexts#Several and excluded contexts]]
export function matchesChoice(t: TaskNode, choice: SavedContextChoice, contexts: readonly TaskContext[]): boolean {
  if (!choice) return true;
  if (!Array.isArray(choice)) return belongsTo(t, choice, contexts);
  let shown = 0;
  let inShown = false;
  for (const f of choice) {
    if (!f.negated) {
      shown++;
      inShown ||= belongsTo(t, f, contexts);
    } else if (f.kind === "unassigned") {
      if (inNoContext(t, contexts)) return false;
    } else {
      const c = findContext(contexts, f.name);
      if (c && hasContextTag(t, c)) return false;
    }
  }
  return !shown || inShown;
}

/** Whether a task is in a context (or in none, for "Unassigned"); every task is for a context that is gone */
function belongsTo(t: TaskNode, choice: ContextChoice, contexts: readonly TaskContext[]): boolean {
  if (choice.kind === "unassigned") return inNoContext(t, contexts);
  const c = findContext(contexts, choice.name);
  return !c || inContext(t, c);
}

/**
 * The entries of a saved choice that still apply: contexts that exist (under their current spelling) and "Unassigned"
 * while there are contexts, each once. A plain string is read as a context name
 */
export function chosenContexts(raw: unknown, contexts: readonly TaskContext[]): ContextFilter[] {
  if (!raw || !contexts.length) return [];
  const out: ContextFilter[] = [];
  for (const item of Array.isArray(raw) ? raw : [raw]) {
    const r = (typeof item === "string" ? { kind: "context", name: item } : item) as { kind?: unknown; name?: unknown; negated?: unknown } | null;
    if (!r || typeof r !== "object") continue;
    const negated = r.negated === true;
    const c = r.kind === "context" && typeof r.name === "string" ? findContext(contexts, r.name) : null;
    const f: ContextFilter | null = r.kind === "unassigned" ? { kind: "unassigned", negated } : c ? { kind: "context", name: c.name, negated } : null;
    if (f && !out.some((o) => sameContextChoice(o, f))) out.push(f);
  }
  return out;
}

/** The chosen entries as the settings hold them */
export function savedChoice(chosen: readonly ContextFilter[]): SavedContextChoice {
  if (!chosen.length) return null;
  const [f] = chosen;
  if (chosen.length > 1 || f.negated) return [...chosen];
  return f.kind === "context" ? { kind: "context", name: f.name } : { kind: "unassigned" };
}

/** A saved choice without what no longer applies (see `chosenContexts`) */
export function validChoice(raw: unknown, contexts: readonly TaskContext[]): SavedContextChoice {
  return savedChoice(chosenContexts(raw, contexts));
}

/**
 * The choice after a click on an entry. Without `add`: only this entry, or nothing if it was the only one. With `add`:
 * the entry joins the others in place of its opposite, or leaves them if it is chosen like this already
 */
// @tg: implements:: [[openspec:contexts#Choosing a context]]
// @tg: implements:: [[openspec:contexts#Several and excluded contexts]]
export function clickContextChoice(chosen: readonly ContextFilter[], f: ContextFilter, add: boolean): ContextFilter[] {
  const same = (o: ContextFilter) => sameContextChoice(o, f) && o.negated === f.negated;
  if (!add) return chosen.length === 1 && same(chosen[0]) ? [] : [f];
  if (chosen.some(same)) return chosen.filter((o) => !same(o));
  return [...chosen.filter((o) => !sameContextChoice(o, f)), f];
}

/** A chosen entry as text: `Work`, or `-Work` if its tasks are hidden */
export function contextFilterLabel(f: ContextFilter): string {
  return (f.negated ? "-" : "") + (f.kind === "context" ? f.name : tr("view.unassigned"));
}

/** The tooltip of a context's sidebar entry: its tags, marking those that include their sub-tags */
export function contextTagsLabel(c: Pick<TaskContext, "tags">): string {
  if (!c.tags.length) return tr("view.contextNoTags");
  const tags = c.tags.map((t) => (t.includeSubtags ? tr("view.contextTagWithSubtags", { tag: `#${t.tag}` }) : `#${t.tag}`));
  return tr("view.contextTagsTip", { tags: tags.join(tr("view.contextTagSep")) });
}

/**
 * The tag "New task" fills in so that the task is in the context: its first tag, or null when it has no tags or one of
 * `present` (the tags filled in anyway) already puts the task in it
 */
// @tg: implements:: [[openspec:contexts#New task in a context]]
export function contextTagToAdd(c: Pick<TaskContext, "tags">, present: string[]): string | null {
  return hasContextTag({ tags: present }, c) ? null : (c.tags[0]?.tag ?? null);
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
  /** Contexts of the sidebar group "My contexts", in their manual order (as created or dragged) */
  contexts: TaskContext[];
  /** What is chosen in "My contexts", which narrows every board to its tasks (see `chosenContexts`); null for nothing */
  activeContext: SavedContextChoice;
}

/**
 * Save a context: replace the context named `original` in its place (keeping it chosen under its new name if it was
 * chosen), or append a new one when `original` is null or unknown. The name is trimmed and the tags deduplicated
 */
export function saveContext(s: ContextSettings, c: TaskContext, original: string | null) {
  const saved: TaskContext = { name: c.name.trim(), tags: dedupeContextTags(c.tags), color: listColorValue(c.color) ?? nextContextColor(s.contexts), icon: contextIcon(c.icon) };
  if (c.defaultList) saved.defaultList = c.defaultList;
  const old = findContext(s.contexts, original);
  if (old) {
    const chosen = chosenContexts(s.activeContext, s.contexts).map((f) => (f.kind === "context" && f.name === old.name ? { ...f, name: saved.name } : f));
    s.contexts = s.contexts.map((x) => (x === old ? saved : x));
    s.activeContext = savedChoice(chosen);
  } else {
    s.contexts = [...s.contexts, saved];
  }
}

/** How "My contexts" is ordered: the manual order, by name, or by open task count (most first) */
export type ContextSort = RailSort;
export const CONTEXT_SORTS: readonly ContextSort[] = MANUAL_SORTS;

/** The sort after `sort` for the toggle in the heading of "My contexts": manual → name → count → manual */
export function nextContextSort(sort: ContextSort): ContextSort {
  return nextSort(CONTEXT_SORTS, sort);
}

/** A saved sort, or "manual" for anything else */
export function validContextSort(raw: unknown): ContextSort {
  return validSort(CONTEXT_SORTS, raw, "manual");
}

/**
 * The contexts in the order `sort` asks for; ties keep the manual order. `count` gives a context's open task count,
 * needed only for "count"
 */
// @tg: implements:: [[openspec:contexts#Context sort order]]
export function sortContexts(contexts: readonly TaskContext[], sort: ContextSort, count: (c: TaskContext) => number): TaskContext[] {
  return sortItems(contexts, sort, (c) => c.name, count);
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

/** Remove a context, also from the choice; "Unassigned" is no longer chosen once no context is left */
// @tg: implements:: [[openspec:contexts#Context menu]] {reviewed: "fp:aed38dc75c50"}
export function deleteContext(s: ContextSettings, name: string) {
  const old = findContext(s.contexts, name);
  if (!old) return;
  s.contexts = s.contexts.filter((x) => x !== old);
  s.activeContext = validChoice(s.activeContext, s.contexts);
}

/**
 * Contexts as loaded from data.json: drop malformed entries, empty and repeated names, invalid and repeated tags; a
 * missing or unknown color becomes the next free theme color, a missing or unknown icon the default icon, and a
 * default list that is not a name is dropped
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
    const context: TaskContext = { name, tags, color, icon: contextIcon((r as { icon?: unknown }).icon) };
    // Kept when no such list exists: its file may only be missing for now (e.g. not synced yet)
    const list = (r as { defaultList?: unknown }).defaultList;
    if (typeof list === "string" && list) context.defaultList = list;
    out.push(context);
  }
  return out;
}
