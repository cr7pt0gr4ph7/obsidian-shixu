// Matching a search query tree against tasks: leaving out the terms with problems, compiling a tree once (dates
// resolved, regular expressions built) and testing it against each task and subtask on its own
import { hasContextTag, type ContextTags } from "./contextTags";
import { undatedCompletionDay } from "@quiet-tasks/task-parser/taskDates";
import { taskTime } from "@quiet-tasks/utilities/duration";
import { resolveDateValue, ResolvedDates } from "./dateValue";
import type { DateField, QueryNode, Reach, TextField, TextTerm } from "./types";
import { isCompletedStatus, isDueStatus, isFailedStatus, isOpenStatus, statusTypeOf } from "@quiet-tasks/task-parser/statuses";

/** What a query reads of a task (a `TaskNode` of the store has all of it) */
export interface QueryTask {
  title: string;
  status: string;
  createdAt: string | null;
  startDate: string | null;
  due: string | null;
  deadline: string | null;
  time: string | null;
  repeat: string | null;
  important: boolean;
  urgent: boolean;
  shelved: boolean;
  completedAt: string | null;
  postponed: number;
  estimate: number;
  spent: number;
  tags: string[];
  note: string[];
  /** The goal links of the task's line */
  goals: string[];
  links: { target: string }[];
  children: QueryTask[];
}

/** What a query reads of the list a task is in */
export interface QueryList {
  name: string;
  path: string;
  /** Its top-level tasks, for `list:(task:…)`; without them no task is found in the list */
  tasks?: readonly QueryTask[];
}

/** A context ("Work") as a query reads it: its name and its tags (see `contextTags.ts`) */
export interface QueryContext extends ContextTags {
  name: string;
}

/**
 * What a query asks about a task that its own fields do not tell, because it depends on links into other notes and lists
 * (see `queryFacts.ts` for the answers from the task store)
 */
export interface QueryFacts {
  /** The names of the goals the task's own line links to */
  goals(t: QueryTask, list: QueryList): string[];
  /** The names of the goals the list is linked to */
  listGoals(list: QueryList): string[];
  /** The tags in the frontmatter of the list's file, without `#` */
  listTags(list: QueryList): string[];
  /** Whether the list is in "My favorites" */
  isFavorite(list: QueryList): boolean;
  /** Counts the changes made since the query was compiled: what it found out about a list holds until the next one */
  changes(): number;
  /** The names of the people an open task waits for, with the alias a link gives them; none for a task that does not wait */
  people(t: QueryTask, list: QueryList): string[];
  isBlocked(t: QueryTask): boolean;
  isActionable(t: QueryTask): boolean;
}

/** Without facts no task has a goal or person, and none is blocked */
const NO_FACTS: QueryFacts = {
  goals: () => [],
  listGoals: () => [],
  listTags: () => [],
  isFavorite: () => false,
  changes: () => 0,
  people: () => [],
  isBlocked: () => false,
  isActionable: (t) => isOpenStatus(t.status),
};

/** What a compiled query needs besides the day: the contexts that `context:` looks up by name, and the facts of tasks */
export interface CompileOptions {
  contexts?: readonly QueryContext[];
  facts?: QueryFacts;
}

/** Options of a match: whether the task is a subtask */
export interface MatchOptions {
  subtask?: boolean;
  /** The top-level task a subtask belongs to, for `is:(…)`; the task itself by default */
  root?: QueryTask;
}

interface Env {
  list: QueryList;
  subtask: boolean;
  /** The top-level task the tested task belongs to (itself for a top-level task), for `is:(…)` */
  root: QueryTask;
  now: string;
  /** The places text terms look at: every place, or the ones an `in` node names */
  scope: "all" | Exclude<TextField, "line">;
  /** Inside `list:(task:…)`: text terms leave out the list's name, or every task of a list named so would match */
  inList?: boolean;
  /** Inside `line:`: the one line text terms look at */
  line?: string;
}

type Test = (t: QueryTask, env: Env) => boolean;

/** A tree prepared for matching against the day it was compiled for */
export interface CompiledQuery {
  readonly now: string;
  readonly test: Test;
}

/**
 * The tree without its `error` nodes, and without every `not`, operator or group they leave without a term. A group
 * left with one term becomes that term; the empty result is `all`
 */
// @tg: implements:: [[openspec:search-query#Matching a query with problems]] {reviewed: "fp:862a92e18018"}
export function withoutErrors(tree: QueryNode): QueryNode {
  const strip = (n: QueryNode): QueryNode | null => {
    switch (n.type) {
      case "error":
        return null;
      case "and":
      case "or": {
        const terms = n.terms.map(strip).filter((x): x is QueryNode => !!x);
        if (!terms.length) return null;
        return terms.length === 1 ? terms[0] : { type: n.type, terms };
      }
      case "not":
      case "in":
      case "case":
      case "scope":
      case "list-task": {
        const term = strip(n.term);
        return term ? { ...n, term } : null;
      }
      default:
        return n;
    }
  };
  return strip(tree) ?? { type: "all" };
}

function places(t: QueryTask, env: Env): string[] {
  if (env.line !== undefined) return [env.line];
  switch (env.scope) {
    case "title":
      return [t.title];
    case "note":
      return t.note;
    case "content":
      return [t.title, ...t.note];
    default:
      return [t.title, ...t.note, ...(t.tags || []).map((tag) => "#" + tag), ...(env.inList ? [] : [env.list.name])];
  }
}

/** A test of one text: contains a word or phrase, or matches a regular expression */
function textTest(term: TextTerm, sensitive: boolean): (s: string) => boolean {
  if (term.type === "regex") {
    const re = new RegExp(term.source, sensitive ? "" : "i");
    return (s) => re.test(s);
  }
  if (sensitive) return (s) => s.includes(term.value);
  const v = term.value.toLowerCase();
  return (s) => s.toLowerCase().includes(v);
}

function dateOf(t: QueryTask, field: Exclude<DateField, "date">): string | null {
  return field === "start" ? t.startDate : field === "deadline" ? t.deadline : field === "completed" ? t.completedAt : t.createdAt;
}

/** The first and last day a task is planned for, as the "Today" filter sees them (`taskCoversDate` in the store) */
// @tg: implements:: [[openspec:task-operations#Deadline-only tasks]]
function plannedDays(t: QueryTask): [string, string] | null {
  const end = t.due || t.startDate || t.deadline;
  if (!end) return null;
  return [t.startDate && t.startDate <= end ? t.startDate : end, end];
}

function dateTest(field: DateField, r: ResolvedDates): Test {
  if (r.kind === "nothing") return () => false;
  const days = (t: QueryTask): [string, string] | null => {
    if (field !== "date") {
      const d = dateOf(t, field);
      return d ? [d, d] : null;
    }
    // A completed task without a date is on its completion date, but still has no date for "none" and "any"
    const doneOn = r.kind === "span" ? undatedCompletionDay(t) : null;
    if (doneOn) return [doneOn, doneOn];
    const planned = plannedDays(t);
    // A comparison looks at the last day, not at the span from the start date
    return planned && r.kind === "span" && r.cmp ? [planned[1], planned[1]] : planned;
  };
  if (r.kind === "none") return (t) => !days(t);
  if (r.kind === "any") return (t) => !!days(t);
  return (t) => {
    const d = days(t);
    return !!d && (r.from === null || d[1] >= r.from) && (r.to === null || d[0] <= r.to);
  };
}

interface Compile {
  now: string;
  contexts: readonly QueryContext[];
  facts: QueryFacts;
  /** Under an odd number of `not`: `auto` reach then looks at the task itself only */
  negated: boolean;
  /** Inside `is:(…)` or `has:(…)`: `tag` and `context` look at the one task tested, whatever their reach */
  single: boolean;
}

/** Whether a reach looks at the tasks below a task too, where it stands */
const reachesDown = (reach: Reach, cx: Compile) => !cx.single && (reach === "any" || (reach === "auto" && !cx.negated));

/** A test of the task itself, or of the task and every task below it */
function withSubtasks(self: (t: QueryTask) => boolean, deep: boolean): Test {
  if (!deep) return (t) => self(t);
  const any = (t: QueryTask): boolean => self(t) || t.children.some(any);
  return (t) => any(t);
}

/** A test of one tag against an exact tag, or the tags nested below it, ignoring case */
function tagTest(name: string, nested: boolean): (tag: string) => boolean {
  const tag = name.toLowerCase();
  return nested ? (x) => x.toLowerCase().startsWith(tag + "/") : (x) => x.toLowerCase() === tag;
}

/** A test of the list alone. It runs once per list and change, not for each of the list's tasks */
function listTest(facts: QueryFacts, test: (env: Env) => boolean): Test {
  const known = new Map<string, boolean>();
  let changes = facts.changes();
  return (_t, env) => {
    if (facts.changes() !== changes) {
      known.clear();
      changes = facts.changes();
    }
    let result = known.get(env.list.path);
    if (result === undefined) known.set(env.list.path, (result = test(env)));
    return result;
  };
}

function compile(n: QueryNode, sensitive: boolean, cx: Compile): Test {
  const now = cx.now;
  switch (n.type) {
    case "all":
    case "error":
      // Errors are left out before compiling (`withoutErrors`); one that is not matches nothing
      return n.type === "all" ? () => true : () => false;
    case "and": {
      const terms = n.terms.map((x) => compile(x, sensitive, cx));
      return (t, env) => terms.every((f) => f(t, env));
    }
    case "or": {
      const terms = n.terms.map((x) => compile(x, sensitive, cx));
      return (t, env) => terms.some((f) => f(t, env));
    }
    case "not": {
      const f = compile(n.term, sensitive, { ...cx, negated: !cx.negated });
      return (t, env) => !f(t, env);
    }
    case "word":
    case "phrase":
    case "regex": {
      const test = textTest(n, sensitive);
      return (t, env) => places(t, env).some(test);
    }
    case "in": {
      const f = compile(n.term, sensitive, cx);
      if (n.field === "line") return (t, env) => [t.title, ...t.note].some((line) => f(t, { ...env, line }));
      const scope = n.field;
      return (t, env) => f(t, { ...env, scope, line: undefined });
    }
    case "case":
      return compile(n.term, n.sensitive, cx);
    case "scope": {
      const f = compile(n.term, sensitive, { ...cx, single: true });
      // `is:(…)`: the top-level task alone, also when a subtask is tested, so no subtask brings its parent in
      if (n.scope === "top") return (_t, env) => f(env.root, { ...env, subtask: false });
      // `has:(…)`: the task, or any task below it, each on its own
      const below = (t: QueryTask, env: Env): boolean => t.children.some((c) => f(c, { ...env, subtask: true }) || below(c, env));
      return (t, env) => f(t, env) || below(t, env);
    }
    case "list": {
      const term = n.term;
      if (n.by === "name") {
        if (term.type === "regex") {
          const test = textTest(term, sensitive);
          return (_t, env) => test(env.list.name);
        }
        const v = sensitive ? term.value : term.value.toLowerCase();
        return (_t, env) => (sensitive ? env.list.name : env.list.name.toLowerCase()) === v;
      }
      const test = textTest(term, sensitive);
      if (n.by === "path") return (_t, env) => test(env.list.path);
      return (_t, env) => test((env.list.path.split("/").pop() ?? "").replace(/\.md$/i, ""));
    }
    case "list-task": {
      // Like a query of its own on the tasks of the list, each on its own; closed ones and subtasks count too
      const f = compile(n.term, sensitive, { ...cx, negated: false, single: false });
      const found = (t: QueryTask, env: Env): boolean => f(t, env) || t.children.some((c) => found(c, { ...env, subtask: true }));
      return listTest(cx.facts, ({ list, now }) =>
        (list.tasks ?? []).some((t) => found(t, { list, now, subtask: false, root: t, scope: "all", inList: true }))
      );
    }
    case "list-tag": {
      const test = tagTest(n.tag, n.nested);
      return listTest(cx.facts, ({ list }) => cx.facts.listTags(list).some(test));
    }
    case "context": {
      // One of the context's tags on the task (or a task below it, see `Reach`); an unknown name matches nothing
      const name = n.term.value.toLowerCase();
      const c = cx.contexts.find((x) => x.name.toLowerCase() === name);
      if (!c) return () => false;
      return withSubtasks((t) => hasContextTag(t, c), reachesDown(n.reach, cx));
    }
    case "tag": {
      // The tag on the task (or a task below it, see `Reach`)
      const test = tagTest(n.tag, n.nested);
      return withSubtasks((t) => (t.tags || []).some(test), reachesDown(n.reach, cx));
    }
    case "status":
      switch (n.value) {
        case "open":
          return (t) => isOpenStatus(t.status);
        case "done":
          return (t) => isCompletedStatus(t.status);
        case "failed":
          return (t) => isFailedStatus(t.status);
        case "closed":
          return (t) => !isOpenStatus(t.status);
        case "in-progress":
        case "waiting":
          return (t) => statusTypeOf(t.status) === n.value;
      }
      break;
    case "is":
      switch (n.flag) {
        case "important":
          return (t) => t.important;
        case "urgent":
          return (t) => t.urgent;
        case "repeating":
          return (t) => !!t.repeat;
        case "shelved":
          return (t) => t.shelved;
        case "postponed":
          return (t) => t.postponed > 0;
        case "overdue":
          // The rule of `isOverdue` in the store: the date or the deadline has passed
          return (t, env) => isDueStatus(t.status) && ((!!t.due && t.due < env.now) || (!!t.deadline && t.deadline < env.now));
        case "waiting":
          return (t, env) => cx.facts.people(t, env.list).length > 0;
        case "blocked":
          return (t) => cx.facts.isBlocked(t);
        case "actionable":
          return (t) => cx.facts.isActionable(t);
        case "favorite":
          return (_t, env) => cx.facts.isFavorite(env.list);
        case "subtask":
          return (_t, env) => env.subtask;
      }
      break;
    case "has":
      switch (n.what) {
        case "note":
          return (t) => t.note.some((l) => l.trim() !== "");
        case "subtasks":
          return (t) => t.children.length > 0;
        case "tag":
          return (t) => (t.tags || []).length > 0;
        case "date":
          return (t) => !!t.due;
        case "start":
          return (t) => !!t.startDate;
        case "time":
          return (t) => !!t.time;
        case "deadline":
          return (t) => !!t.deadline;
        case "goal":
          return (t) => t.goals.length > 0;
        case "link":
          return (t) => t.links.length > 0;
        case "estimate":
          return (t) => taskTime(t).estimate > 0;
        case "context":
          return (t) => cx.contexts.some((c) => hasContextTag(t, c));
      }
      break;
    case "number": {
      const v = n.value;
      // A task without an estimate has none to compare: NaN fails every test below
      const get =
        n.field === "postponed"
          ? (t: QueryTask) => t.postponed || 0
          : n.field === "estimate"
            ? (t: QueryTask) => taskTime(t).estimate || NaN
            : (t: QueryTask) => t.children.length;
      if (v.kind === "eq") return (t) => get(t) === v.n;
      if (v.kind === "range") return (t) => get(t) >= v.from && get(t) <= v.to;
      switch (v.op) {
        case "<":
          return (t) => get(t) < v.n;
        case "<=":
          return (t) => get(t) <= v.n;
        case ">":
          return (t) => get(t) > v.n;
        case ">=":
          return (t) => get(t) >= v.n;
      }
      break;
    }
    case "repeat": {
      const test = textTest(n.term, sensitive);
      return (t) => !!t.repeat && test(t.repeat);
    }
    case "goal": {
      // As the goal filter: the task or a task below it names the goal, or its list is linked to it; under an odd number
      // of `-` only the task's own line counts. Inside `is:(…)` and `has:(…)`: the one task tested
      const name = n.term.value.toLowerCase();
      const own = (t: QueryTask, env: Env) => cx.facts.goals(t, env.list).some((g) => g.toLowerCase() === name);
      if (n.reach === "self" || (cx.negated && !cx.single)) return own;
      const linked = (env: Env) => !env.subtask && cx.facts.listGoals(env.list).some((g) => g.toLowerCase() === name);
      const deep = (t: QueryTask, env: Env): boolean => own(t, env) || (!cx.single && t.children.some((c) => deep(c, env)));
      return (t, env) => linked(env) || deep(t, env);
    }
    case "waiting": {
      const test = textTest(n.term, sensitive);
      return (t, env) => cx.facts.people(t, env.list).some(test);
    }
    case "link": {
      const test = textTest(n.term, sensitive);
      return (t) => t.links.some((l) => test(l.target));
    }
    case "date":
      return dateTest(n.field, resolveDateValue(n.value, now));
  }
  return () => false;
}

/** Prepare a tree without `error` nodes for matching: dates resolved against `now` (`YYYY-MM-DD`), regular expressions built */
// @tg: implements:: [[openspec:search-query#Text operators]] {reviewed: "fp:9c3cac9c6fef"}
// @tg: implements:: [[openspec:search-query#List and tag operators]] {reviewed: "fp:9c3cac9c6fef"}
// @tg: implements:: [[openspec:search-query#Status and flag operators]] {reviewed: "fp:9c3cac9c6fef"}
// @tg: implements:: [[openspec:search-query#Number operators]] {reviewed: "fp:9c3cac9c6fef"}
// @tg: implements:: [[openspec:search-query#Date operators]] {reviewed: "fp:9c3cac9c6fef"}
// @tg: implements:: [[openspec:search-query#Obsidian task operators]] {reviewed: "fp:9c3cac9c6fef"}
// @tg: implements:: [[openspec:search-query#Context operator]] {reviewed: "fp:9c3cac9c6fef"}
// @tg: implements:: [[openspec:search-query#Reach of tag and context operators]] {reviewed: "fp:9c3cac9c6fef"}
// @tg: implements:: [[openspec:search-query#Top-level and whole-tree groups]]
// @tg: implements:: [[openspec:search-query#Goal, waiting and link operators]]
// @tg: implements:: [[openspec:search-query#Estimate operator]]
// @tg: implements:: [[openspec:search-query#List expressions]] {confidence: partial}
export function compileQuery(tree: QueryNode, now: string, opts: CompileOptions = {}): CompiledQuery {
  return { now, test: compile(tree, false, { now, contexts: opts.contexts ?? [], facts: opts.facts ?? NO_FACTS, negated: false, single: false }) };
}

/** Whether one task or subtask matches, on its own: its own title, note, tags, flags and dates, and the list it is in */
// @tg: implements:: [[openspec:search-query#Subtasks in queries]]
export function matches(q: CompiledQuery, task: QueryTask, list: QueryList, opts: MatchOptions = {}): boolean {
  return q.test(task, { list, subtask: !!opts.subtask, root: opts.root ?? task, now: q.now, scope: "all" });
}

/** Whether a top-level task or any task below it matches */
// @tg: implements:: [[openspec:search-query#Subtasks in queries]]
export function matchesDeep(q: CompiledQuery, task: QueryTask, list: QueryList, opts: MatchOptions = {}): boolean {
  if (matches(q, task, list, opts)) return true;
  const root = opts.root ?? task;
  return task.children.some((c) => matchesDeep(q, c, list, { ...opts, subtask: true, root }));
}

/**
 * Whether a query shows closed tasks under "Hide completed": it looks for text (a word, phrase or regular expression
 * other than the value of an operator such as `list:`, `repeat:` or `waiting:`) or asks for closed tasks (`status:` done, failed or
 * closed, or `completed:`). Call it with the tree without its errors
 */
// @tg: implements:: [[openspec:main-view#Hide completed tasks]] {reviewed: "fp:5a15935a93ab"}
export function queryShowsClosed(tree: QueryNode): boolean {
  switch (tree.type) {
    case "word":
    case "phrase":
    case "regex":
      return true;
    case "status":
      return tree.value === "done" || tree.value === "failed" || tree.value === "closed";
    case "date":
      return tree.field === "completed";
    case "and":
    case "or":
      return tree.terms.some(queryShowsClosed);
    case "not":
    case "in":
    case "case":
    case "scope":
      return queryShowsClosed(tree.term);
    default:
      return false;
  }
}

/** The parts of a tree that say something about a list by itself: text, and `list:`, `file:` and `path:`; null for none */
function listPart(n: QueryNode): QueryNode | null {
  switch (n.type) {
    case "word":
    case "phrase":
    case "regex":
    case "list":
    case "list-task":
    case "list-tag":
      return n;
    case "and":
    case "or": {
      const terms = n.terms.map(listPart).filter((x): x is QueryNode => !!x);
      return terms.length ? { type: n.type, terms } : null;
    }
    case "not":
    case "case": {
      const term = listPart(n.term);
      return term ? { ...n, term } : null;
    }
    default:
      return null;
  }
}

/** Whether a tree of `listPart` asks for something, and doesn't only leave lists out */
function asksFor(n: QueryNode, negated = false): boolean {
  if (n.type === "and" || n.type === "or") return n.terms.some((x) => asksFor(x, negated));
  if (n.type === "not") return asksFor(n.term, !negated);
  if (n.type === "case") return asksFor(n.term, negated);
  return !negated;
}

/** A task that has nothing to match, for the tests of a list alone */
const NO_TASK = { title: "", note: [], tags: [], children: [] } as unknown as QueryTask;

/**
 * A test of the lists a query finds by themselves: text is looked for in the list's name, `list:`, `file:` and `path:`
 * work as for tasks, and every other operator is left out. Null if nothing is left, or only terms that leave lists out
 * (`-work` would find nearly every list). Call it with the tree without its errors
 */
// @tg: implements:: [[openspec:main-view#Matching lists]] {confidence: partial}
export function compileListQuery(tree: QueryNode, now: string, { contexts = [], facts = NO_FACTS }: CompileOptions = {}): ((list: QueryList) => boolean) | null {
  const part = listPart(tree);
  if (!part || !asksFor(part)) return null;
  const test = compile(part, false, { now, contexts, facts, negated: false, single: false });
  return (list) => test(NO_TASK, { list, now, subtask: false, root: NO_TASK, scope: "all" });
}

/** Nodes that work on a name (memos): everything else counts as matching there */
const NAME_NODES = new Set(["all", "and", "or", "not", "word", "phrase", "regex", "case"]);

/** Whether a tree has an operator that does not work on a name. Call it with the tree without its errors */
// @tg: implements:: [[openspec:memos#Memo list]]
export function hasTaskOperators(tree: QueryNode): boolean {
  if (!NAME_NODES.has(tree.type)) return true;
  if (tree.type === "and" || tree.type === "or") return tree.terms.some(hasTaskOperators);
  if (tree.type === "not" || tree.type === "case") return hasTaskOperators(tree.term);
  return false;
}

/** Whether a name (of a memo) matches a tree without errors: operators that do not work on a name count as matching */
// @tg: implements:: [[openspec:memos#Memo list]]
export function matchesName(tree: QueryNode, name: string, sensitive = false): boolean {
  switch (tree.type) {
    case "all":
      return true;
    case "and":
      return tree.terms.every((t) => matchesName(t, name, sensitive));
    case "or":
      return tree.terms.some((t) => matchesName(t, name, sensitive));
    case "not":
      return NAME_NODES.has(tree.term.type) ? !matchesName(tree.term, name, sensitive) : true;
    case "word":
    case "phrase":
    case "regex":
      return textTest(tree, sensitive)(name);
    case "case":
      return matchesName(tree.term, name, tree.sensitive);
    default:
      return true;
  }
}
