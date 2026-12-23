// The search query language: reading, writing and matching queries. It has no view or Obsidian dependencies, so that
// the search box, other plugins and later features (saved filters, embedded lists, rules) share the same code
export * from "./types";
export { parseQuery, problemsOf, locateProblems, setQueryFieldNames, OPERATOR_NAMES, QUERY_OPERATORS } from "./parse";
export type { LocatedProblem } from "./parse";
export { serializeQuery, escapeWord } from "./serialize";
export { withoutErrors, compileQuery, matches, matchesDeep, queryShowsClosed, hasTaskOperators, matchesName } from "./match";
export type { CompiledQuery, QueryTask, QueryList, MatchOptions, QueryContext, QueryFacts, CompileOptions } from "./match";
export { readDateValue, writeDateValue, resolveDateValue } from "./dateValue";
export { queryTasks, createQueryApi } from "./api";
export type { QxQueryApi, QueryableList } from "./api";
