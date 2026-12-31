// The whole filter of the view as one search text, and back: the chosen contexts, the tag, list and goal pills, the
// quick or matrix filters of the shown board, and the text of the search box. For features that store, share or show a
// filter; nothing in the view uses it yet. Rules and edge cases: docs/internals/search.md ("The filter as a query")
import { parseQuery, serializeQuery, withoutErrors, escapeWord, type QueryNode } from "@quiet-tasks/task-query";
import { sameContextChoice, type ContextFilter } from "@quiet-tasks/task-views/contexts";
import { findContext } from "@quiet-tasks/task-store/contexts";
import type { QxViewContext } from "./context.svelte";
import { clearAllFilters, sameTarget, type QuadDateFilter, type QuickFilter, type ViewFilter } from "./filters";

/** What a search text says about the controls; `query` is the rest, for the search box */
export interface FilterParts {
  contexts: ContextFilter[];
  filters: ViewFilter[];
  query: string;
}

/**
 * The quick filters as queries. The filters look at the top-level task only, and so does `is:(…)`, while a plain term
 * would also be met by a subtask
 */
const QUICK_QUERIES: Record<Exclude<QuickFilter, "all">, string> = {
  favorites: "is:favorite",
  important: "is:(is:important)",
  urgent: "is:(is:urgent)",
  today: "is:(date:today)",
  overdue: "is:(is:overdue)",
  postponed: "is:(status:open (is:postponed OR is:overdue))",
  repeat: "is:(is:repeating)",
  "in-progress": "is:(status:in-progress)",
  waiting: "is:(status:waiting OR is:waiting)",
  actionable: "is:(is:actionable)",
};

/** The date filters of the matrix as queries; "This week" also has the open tasks of the weeks before */
const QUAD_QUERIES: Record<Exclude<QuadDateFilter, "all" | "custom">, string> = {
  today: QUICK_QUERIES.today,
  overdue: QUICK_QUERIES.overdue,
  week: "is:(date:this-week OR status:open date:<today)",
  month: "is:(date:this-month)",
  postponed: QUICK_QUERIES.postponed,
  dated: "is:(date:any)",
  undated: "is:(date:none)",
};

const HAS_CONTEXT: QueryNode = { type: "has", what: "context" };
const top = (term: QueryNode): QueryNode => ({ type: "scope", scope: "top", term });
const tree = (term: QueryNode): QueryNode => ({ type: "scope", scope: "tree", term });
const not = (term: QueryNode): QueryNode => ({ type: "not", term });
const join = (type: "and" | "or", terms: QueryNode[]): QueryNode => (terms.length === 1 ? terms[0] : { type, terms });

/** A name as the value of an operator: bare if it can stand like that, otherwise in quotes */
const name = (value: string) => ({ type: escapeWord(value) === value ? "word" : "phrase", value }) as const;

/**
 * Whether a term gives the same answer for a task and each of its subtasks, because it asks about the list or the
 * top-level task. A query must be met by one task as a whole, the controls each on their own: they mean the same as
 * long as at most one side of the query depends on the subtask
 */
function sameForSubtasks(n: QueryNode): boolean {
  switch (n.type) {
    case "all":
    case "list":
    case "list-task":
    case "list-tag":
      return true;
    case "is":
      return n.flag === "favorite";
    case "scope":
      return n.scope === "top";
    case "and":
    case "or":
      return n.terms.every(sameForSubtasks);
    case "not":
    case "case":
      return sameForSubtasks(n.term);
    default:
      return false;
  }
}

/** The terms that must all match: those of an `and`, also of one inside another, and those of `is:(…)` each on its own */
function allTerms(n: QueryNode): QueryNode[] {
  if (n.type === "all") return [];
  if (n.type === "and") return n.terms.flatMap(allTerms);
  if (n.type === "scope" && n.scope === "top" && n.term.type === "and") return allTerms(n.term).map(top);
  return [n];
}

// ---------- Writing ----------

function listTerm(ctx: QxViewContext, list: string): QueryNode {
  const term: QueryNode = { type: "list", by: "name", term: name(list) };
  // `list:` ignores case; a second list that differs only in case needs the exact name
  return listsNamed(ctx, list).length > 1 ? { type: "case", sensitive: true, term } : term;
}

/** `plain`: nothing else in the query depends on the subtask, so the short form means the same as the control */
function shownContexts(chosen: ContextFilter[], plain: boolean): QueryNode {
  const named = chosen.flatMap((f): QueryNode[] => (f.kind === "context" ? [{ type: "context", term: name(f.name), reach: "auto" }] : []));
  if (named.length === chosen.length) return plain ? join("or", named) : top(tree(join("or", named)));
  const unassigned = not(tree(HAS_CONTEXT));
  return top(named.length ? join("or", [tree(join("or", named)), unassigned]) : unassigned);
}

function hiddenContext(f: ContextFilter): QueryNode {
  return top(f.kind === "context" ? not({ type: "context", term: name(f.name), reach: "auto" }) : tree(HAS_CONTEXT));
}

function tagOrGoalTerm(f: ViewFilter, plain: boolean): QueryNode {
  if (f.negated) return top(not(f.kind === "tag" ? { type: "tag", tag: f.value, nested: false, reach: "auto" } : { type: "goal", term: name(f.value), reach: "self" }));
  const term: QueryNode = f.kind === "tag" ? { type: "tag", tag: f.value, nested: false, reach: "auto" } : { type: "goal", term: name(f.value) };
  return plain ? term : top(tree(term));
}

/** The active filters of the shown board's own filter bar */
function boardTerms(ctx: QxViewContext): QueryNode[] {
  if (ctx.matrixShown()) {
    const out: QueryNode[] = [];
    // On the page of a list, `matrixList` is that list, which is no filter
    if (ctx.section !== "single-list" && ctx.matrixList()) out.push(listTerm(ctx, ctx.matrixList()));
    const date = ctx.quadDateFilter;
    if (date === "custom") out.push(parseQuery(`is:(date:${ctx.quadCustomDate})`));
    else if (date !== "all") out.push(parseQuery(QUAD_QUERIES[date]));
    if (ctx.quadActionable) out.push(parseQuery(QUICK_QUERIES.actionable));
    return out;
  }
  if ((ctx.section !== "all" && ctx.section !== "single-list") || ctx.quickFilter === "all") return [];
  // "Favorites" exists in "All" only; a list's page ignores it
  if (ctx.quickFilter === "favorites" && ctx.section !== "all") return [];
  return [parseQuery(QUICK_QUERIES[ctx.quickFilter])];
}

/**
 * The whole filter as a search text that shows the same tasks: contexts first, then the pills in their order, the
 * board's own filters, and the text of the search box last. What is no filter is left out: the page of a list, "Hide
 * completed", and the filters of lists that are gone. Without any other filter the search text is returned as typed
 */
// @tg: implements:: [[openspec:main-view#Filter as a search text]]
export function filterToQuery(ctx: QxViewContext): string {
  const text = parseQuery(ctx.query);
  const plain = sameForSubtasks(withoutErrors(text));
  const terms: QueryNode[] = [];

  const chosen = ctx.chosenContexts();
  const shown = chosen.filter((f) => !f.negated);
  if (shown.length) terms.push(shownContexts(shown, plain));
  for (const f of chosen) if (f.negated) terms.push(hiddenContext(f));

  const filters = ctx.filters.filter((f) => f.kind !== "list" || ctx.store.list(f.value));
  // The lists to show are one term, where the first of them stands
  const lists = filters.filter((f) => f.kind === "list" && !f.negated);
  for (const f of filters) {
    if (f.kind !== "list") terms.push(tagOrGoalTerm(f, plain));
    else if (f.negated) terms.push(not(listTerm(ctx, f.value)));
    else if (f === lists[0]) terms.push(join("or", lists.map((l) => listTerm(ctx, l.value))));
  }

  terms.push(...boardTerms(ctx));
  if (!terms.length) return ctx.query;
  return serializeQuery(join("and", [...terms, ...(text.type === "and" ? text.terms : text.type === "all" ? [] : [text])]));
}

// ---------- Reading ----------

/** The lists `list:` finds for a name, ignoring case */
function listsNamed(ctx: QxViewContext, list: string): string[] {
  const key = list.toLowerCase();
  return ctx.store.lists.filter((l) => l.name.toLowerCase() === key).map((l) => l.name);
}

/** What a term says as a control. `plain`: only if no other term depends on the subtask (see `sameForSubtasks`) */
type Reading = ({ filters: ViewFilter[] } | { contexts: ContextFilter[] }) & { plain?: boolean };

/** The filters or contexts of every term, or null if one has none */
function each<T>(terms: QueryNode[], read: (n: QueryNode) => T[] | null): T[] | null {
  const out: T[] = [];
  for (const n of terms) {
    const r = read(n);
    if (!r) return null;
    out.push(...r);
  }
  return out;
}

/** `list:A` or `list:A OR list:B` with the names of existing lists */
function readLists(ctx: QxViewContext, n: QueryNode, exact = false): ViewFilter[] | null {
  if (n.type === "or") return each(n.terms, (x) => readLists(ctx, x, exact));
  if (n.type === "case") return readLists(ctx, n.term, n.sensitive);
  if (n.type !== "list" || n.by !== "name" || n.term.type === "regex") return null;
  const { value } = n.term;
  const found = listsNamed(ctx, value).filter((l) => !exact || l === value);
  return found.length === 1 ? [{ kind: "list", value: found[0], negated: false }] : null;
}

/** `context:A` or `context:A OR context:B` with the names of existing contexts */
function readContexts(ctx: QxViewContext, n: QueryNode): ContextFilter[] | null {
  if (n.type === "or") return each(n.terms, (x) => readContexts(ctx, x));
  if (n.type !== "context" || n.reach === "self") return null;
  const c = findContext(ctx.queryContexts(), n.term.value);
  return c && [{ kind: "context", name: c.name, negated: false }];
}

/** The contexts to show inside `is:(…)`: `has:(context:A)`, `-has:(has:context)` for "Unassigned", or several with `OR` */
function readShownContexts(ctx: QxViewContext, n: QueryNode): ContextFilter[] | null {
  if (n.type === "or") return each(n.terms, (x) => readShownContexts(ctx, x));
  if (n.type === "scope" && n.scope === "tree") return readContexts(ctx, n.term);
  return n.type === "not" && isAnyContext(ctx, n.term) ? [{ kind: "unassigned", negated: false }] : null;
}

/** `has:(has:context)`; without contexts there is no "Unassigned" to choose */
const isAnyContext = (ctx: QxViewContext, n: QueryNode) =>
  n.type === "scope" && n.scope === "tree" && n.term.type === "has" && n.term.what === "context" && ctx.queryContexts().length > 0;

/** A tag to show or hide; the tags nested below it are no filter */
const readTag = (ctx: QxViewContext, n: QueryNode, negated: boolean): ViewFilter[] | null =>
  n.type === "tag" && !n.nested ? [{ kind: "tag", value: ctx.store.tagSpelling(n.tag), negated }] : null;

/** What a term means as a control, or null if there is none that means exactly the same */
function readTerm(ctx: QxViewContext, n: QueryNode): Reading | null {
  // `-is:(a)` is `is:(-a)`
  if (n.type === "not" && n.term.type === "scope" && n.term.scope === "top") return readTerm(ctx, top(not(n.term.term)));
  const inTop = n.type === "scope" && n.scope === "top";
  const t = inTop ? n.term : n;

  const lists = readLists(ctx, t.type === "not" ? t.term : t);
  if (lists && (t.type !== "not" || lists.length === 1)) return { filters: t.type === "not" ? lists.map((f) => ({ ...f, negated: true })) : lists };

  if (!inTop) {
    const contexts = readContexts(ctx, t);
    if (contexts) return { contexts, plain: true };
    if (t.type === "goal" && !t.reach) return { filters: [{ kind: "goal", value: t.term.value, negated: false }], plain: true };
    const tag = t.type === "tag" && t.reach !== "self" ? readTag(ctx, t, false) : null;
    return tag && { filters: tag, plain: true };
  }

  const shown = readShownContexts(ctx, t);
  if (shown) return { contexts: shown };
  if (isAnyContext(ctx, t)) return { contexts: [{ kind: "unassigned", negated: true }] };
  if (t.type === "scope" && t.scope === "tree") {
    if (t.term.type === "goal" && !t.term.reach) return { filters: [{ kind: "goal", value: t.term.term.value, negated: false }] };
    const tag = readTag(ctx, t.term, false);
    return tag && { filters: tag };
  }
  if (t.type !== "not") return null;
  if (t.term.type === "goal" && t.term.reach === "self") return { filters: [{ kind: "goal", value: t.term.term.value, negated: true }] };
  if (t.term.type === "context") {
    const c = findContext(ctx.queryContexts(), t.term.term.value);
    return c && { contexts: [{ kind: "context", name: c.name, negated: true }] };
  }
  const tag = readTag(ctx, t.term, true);
  return tag && { filters: tag };
}

/**
 * Add what a term says to the filters collected so far; false if the controls cannot hold both: a second group to
 * choose from (the entries of two groups would become one), or the opposite of a filter that is there
 */
function collect<T extends { negated: boolean }>(to: T[], add: T[], same: (a: T, b: T) => boolean, isGroup: (f: T) => boolean): boolean {
  if (add.every((f) => to.some((g) => same(f, g) && f.negated === g.negated)) && !add.some(isGroup)) return true;
  if (add.some((f) => to.some((g) => same(f, g) || (isGroup(f) && isGroup(g))))) return false;
  for (const f of add) if (!to.some((g) => same(f, g))) to.push(f);
  return true;
}

/**
 * What a search text says about the chosen contexts and the tag, list and goal filters. A term becomes a control only
 * if that shows exactly the same tasks; every other term stays in `query`, which is the text as given if no term did
 */
// @tg: implements:: [[openspec:main-view#Filter from a search text]]
export function readFilterQuery(ctx: QxViewContext, text: string): FilterParts {
  const parts: FilterParts = { contexts: [], filters: [], query: text };
  const terms = allTerms(parseQuery(text)).map((node) => ({ node, reading: readTerm(ctx, node) }));
  const plain = terms.every((t) => t.reading || sameForSubtasks(withoutErrors(t.node)));
  const rest: QueryNode[] = [];
  for (const { node, reading } of terms) {
    const fits =
      !!reading &&
      (plain || !reading.plain) &&
      ("contexts" in reading
        ? collect<ContextFilter>(parts.contexts, reading.contexts, sameContextChoice, (f) => !f.negated)
        : collect<ViewFilter>(parts.filters, reading.filters, sameTarget, (f) => f.kind === "list" && !f.negated));
    if (!fits) rest.push(node);
  }
  if (rest.length < terms.length) parts.query = rest.length ? serializeQuery(join("and", rest)) : "";
  return parts;
}

/**
 * Make a search text the whole filter of the view: it replaces the search, the pills, the filters of the shown board
 * and the chosen contexts, which are saved. The section stays
 */
// @tg: implements:: [[openspec:main-view#Filter from a search text]]
export async function applyFilterQuery(ctx: QxViewContext, text: string): Promise<void> {
  const parts = readFilterQuery(ctx, text);
  clearAllFilters(ctx);
  ctx.filters = parts.filters;
  ctx.query = parts.query;
  if (parts.contexts.length || ctx.chosenContexts().length) await ctx.setChosenContexts(parts.contexts);
}
