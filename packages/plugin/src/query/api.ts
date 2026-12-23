// The query functions the plugin offers to other plugins as `app.plugins.plugins["quiet-tasks"].queries`
import { compileQuery, matchesDeep, type QueryContext, type QueryFacts, type QueryList, type QueryTask } from "./match";
import { parseQuery, problemsOf } from "./parse";
import { serializeQuery } from "./serialize";
import type { ErrorNode, QueryNode } from "./types";

/** A list as `queryTasks` reads it: its name, vault path and top-level tasks in file order */
export interface QueryableList<T extends QueryTask> extends QueryList {
  tasks: T[];
}

/**
 * The top-level tasks of `lists` that match a query (a text or a tree), or have a task below them matching it, each with
 * its list's name, in the order of the lists and of the tasks in their files. No task for a query with a problem: a
 * plugin or a rule must not act on more tasks than its query meant
 */
// @tg: implements:: [[openspec:search-query#Query functions for other plugins]] {reviewed: "fp:b3b0998aa018"}
// @tg: implements:: [[openspec:search-query#Matching a query with problems]] {confidence: partial, reviewed: "fp:b3b0998aa018"}
export function queryTasks<T extends QueryTask>(
  query: string | QueryNode,
  lists: QueryableList<T>[],
  now: string,
  contexts: readonly QueryContext[] = [],
  facts?: QueryFacts
): { task: T; list: string }[] {
  const tree = typeof query === "string" ? parseQuery(query) : query;
  if (problemsOf(tree).length) return [];
  const q = compileQuery(tree, now, { contexts, facts });
  const out: { task: T; list: string }[] = [];
  for (const list of lists) for (const task of list.tasks) if (matchesDeep(q, task, list)) out.push({ task, list: list.name });
  return out;
}

/** What `app.plugins.plugins["quiet-tasks"].queries` offers. Trees are plain data that can be stored as JSON */
export interface QxQueryApi<T extends QueryTask = QueryTask> {
  /** The tree of a query text */
  parseQuery(text: string): QueryNode;
  /** The canonical text of a tree */
  serializeQuery(tree: QueryNode): string;
  /** The `error` nodes of a tree, in their order */
  problemsOf(tree: QueryNode): ErrorNode[];
  /** The top-level tasks of all lists matching a query text or tree; nothing for a query with a problem */
  queryTasks(query: string | QueryNode): { task: T; list: string }[];
}

/**
 * The API over the lists `getLists` returns, with relative dates resolved against `getToday()`, `context:` looking up
 * `getContexts()`, and goals, people and blockers read from `getFacts()`
 */
// @tg: implements:: [[openspec:search-query#Query functions for other plugins]] {reviewed: "fp:dea8b3f72c4a"}
export function createQueryApi<T extends QueryTask>(
  getLists: () => QueryableList<T>[],
  getToday: () => string,
  getContexts: () => readonly QueryContext[] = () => [],
  getFacts: () => QueryFacts | undefined = () => undefined
): QxQueryApi<T> {
  return {
    parseQuery,
    serializeQuery,
    problemsOf,
    queryTasks: (query) => queryTasks(query, getLists(), getToday(), getContexts(), getFacts()),
  };
}
