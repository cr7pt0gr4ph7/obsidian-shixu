// Reading the text of a search query into a tree: the query-parser package reads the core syntax, this module gives its
// operators and fields their meaning. It never fails: a term that cannot be read becomes an `error` node in its place,
// holding its text as typed, and the terms around it are read as usual
import { createQueryParser, type OperatorDefinition, type OperatorSyntax, type SyntaxNode } from "@quiet-tasks/query-parser";
import { BUILTIN_FIELD_NAMES, type FieldNames } from "@quiet-tasks/task-parser/fieldNames";
import { fieldNames, recognizedFieldNames } from "@quiet-tasks/task-parser/format/options";
import { parseDuration } from "@quiet-tasks/utilities/duration";
import { isValidTag } from "@quiet-tasks/task-parser/text/tags";
import { readDateValue } from "./dateValue";
import {
  DateField,
  ErrorNode,
  HAS_WHAT,
  HasWhat,
  IS_FLAGS,
  IsFlag,
  NumberValue,
  ProblemCode,
  QueryNode,
  Reach,
  STATUS_VALUES,
  StatusValue,
} from "./types";
import { noteName } from "@quiet-tasks/utilities/paths";

/** Operators whose value is a query (a word, phrase, regular expression or group) */
export const QUERY_OPERATORS = ["title", "note", "content", "line", "match-case", "ignore-case", "task", "task-todo", "task-done"];

const define = (names: string[], acceptsSubexpressions: boolean): OperatorDefinition[] =>
  names.map((name) => ({ name, acceptsSubexpressions, acceptsValues: true }));

/** Every operator, Obsidian's unsupported `section:` and `block:` included */
const OPERATORS: OperatorDefinition[] = [
  ...define([...QUERY_OPERATORS, "is", "has", "list", "section", "block"], true),
  ...define(["file", "path", "context", "context-any", "context-self", "tag", "tag-any", "tag-self", "status"], false),
  ...define(["postponed", "subtasks", "estimate", "repeat", "goal", "goal-self", "waiting", "link"], false),
  ...define(["date", "scheduled", "start", "deadline", "due", "completed", "created"], false),
];
export const OPERATOR_NAMES = new Set(OPERATORS.map((o) => o.name));
const parseSyntax = createQueryParser(OPERATORS);

/** Other names of an operator; the tree and the canonical text hold the name on the right */
const ALIASES: Record<string, string> = { scheduled: "date", due: "deadline" };

/** Fields in square brackets: the flags of `is:`, the number fields, the date fields, goals and people */
type BracketField = "important" | "urgent" | "shelved" | "postponed" | "subtasks" | "estimate" | "goal" | "waiting" | DateField;

/** The field names `bracketFields` and `yesWords` were made for */
let builtFor: FieldNames | null = null;
let bracketFields = new Map<string, BracketField>();
let yesWords = new Set<string>();

/**
 * Look up the field names in force in square brackets: the configured names of the task file format. Built-in English
 * and Chinese names are always recognized too, a configured name shadowing a built-in one
 */
// @tg: implements:: [[decisions#Configured field names shadow built-in names]]
function useFieldNames() {
  if (builtFor === fieldNames) return;
  builtFor = fieldNames;
  const m = new Map<string, BracketField>();
  for (const f of ["subtasks", "date", "start", "deadline", "completed", "created"] as const) m.set(f, f);
  for (const [alias, f] of Object.entries(ALIASES)) m.set(alias, f as DateField);
  // The names a task line recognizes for each of these fields, configured names shadowing built-in ones
  for (const key of ["important", "urgent", "shelved", "postponed", "estimate", "goal", "waiting"] as const) {
    for (const n of recognizedFieldNames(key)) m.set(n.toLowerCase(), key);
  }
  // The same for the date fields, whose names in a query differ from those in a task line
  for (const [key, f] of [["created", "created"], ["start", "start"], ["scheduled", "date"], ["due", "deadline"], ["completion", "completed"]] as const) {
    for (const n of recognizedFieldNames(key)) m.set(n.toLowerCase(), f);
  }
  // A name configured for the order field is no query field
  m.delete(fieldNames.order.toLowerCase());
  bracketFields = m;
  yesWords = new Set([fieldNames.yes, ...BUILTIN_FIELD_NAMES.map((f) => f.yes), "true", "1"].map((w) => w.toLowerCase()));
}

/** Where each `error` node of the last parsed trees stands in its text: [start, end) */
const errorSpans = new WeakMap<ErrorNode, [number, number]>();

function errorOf(n: SyntaxNode, code: ProblemCode): ErrorNode {
  const node: ErrorNode = { type: "error", text: n.text, code };
  errorSpans.set(node, [n.start, n.end]);
  return node;
}

/** The meaning of a term */
function interpret(n: SyntaxNode): QueryNode {
  switch (n.type) {
    case "and":
    case "or":
      return { type: n.type, terms: n.terms.map(interpret) };
    case "not":
      return { type: "not", term: interpret(n.term) };
    case "group":
      return n.term ? interpret(n.term) : errorOf(n, "empty-group");
    case "word":
      return { type: "word", value: n.value };
    case "phrase":
      return n.value ? { type: "phrase", value: n.value } : errorOf(n, "empty-group");
    case "regex":
      if (!n.source) return errorOf(n, "empty-group");
      try {
        new RegExp(n.source, "i");
      } catch {
        return errorOf(n, "bad-regex");
      }
      return { type: "regex", source: n.source };
    case "operator":
      return interpretOperator(n);
    case "bracket":
      return interpretBracket(n);
  }
}

function interpretOperator(n: OperatorSyntax): QueryNode {
  const name = n.name;
  if (name === "section" || name === "block") return errorOf(n, "unsupported");
  if (!n.value) return errorOf(n, "missing-value");
  if (name === "list") return interpretList(n, n.value);
  const value = interpret(n.value);
  switch (name) {
    case "title":
    case "note":
    case "content":
    case "line":
      return { type: "in", field: name, term: value };
    case "match-case":
    case "ignore-case":
      return { type: "case", sensitive: name === "match-case", term: value };
    case "task":
      return value;
    case "task-todo":
    case "task-done":
      return { type: "and", terms: [value, { type: "status", value: name === "task-todo" ? "open" : "closed" }] };
    case "is":
    case "has":
      // `is:(…)` and `has:(…)` take a query: the top-level task, or the task and the tasks below it
      if (n.value.type === "group") return { type: "scope", scope: name === "is" ? "top" : "tree", term: value };
  }
  // Every other operator is one term: a value it does not take makes name and value one `error`
  if (value.type === "error") return errorOf(n, value.code);
  if (n.problem || (value.type !== "word" && value.type !== "phrase" && value.type !== "regex")) return errorOf(n, "bad-value");
  switch (name) {
    case "file":
    case "path":
      return { type: "list", by: name, term: value };
    case "repeat":
    case "waiting":
    case "link":
      return { type: name, term: value };
  }
  if (value.type === "regex") return errorOf(n, "bad-value");
  if (name.startsWith("context")) return { type: "context", term: value, reach: reachOf(name) };
  if (name === "goal") return { type: "goal", term: value };
  if (name === "goal-self") return { type: "goal", term: value, reach: "self" };
  return interpretValue(ALIASES[name] ?? name, value.value) ?? errorOf(n, "bad-value");
}

/**
 * `list:` with an expression about lists: a name, `task:` with a query that one of the list's tasks matches, `tag:` with
 * a tag of the list's file, and combinations of them. Each part says something about the list alone, so a combination
 * is the same combination of `list:` terms. A part that says nothing about a list makes the whole operator one `error`
 */
// @tg: implements:: [[openspec:search-query#List expressions]] {confidence: partial}
// @tg: implements:: [[decisions#List expressions]]
function interpretList(n: OperatorSyntax, value: SyntaxNode): QueryNode {
  let problem: ProblemCode | null = null;
  const refuse = (code: ProblemCode): QueryNode => {
    problem ??= code;
    return { type: "all" };
  };
  const read = (x: SyntaxNode): QueryNode => {
    switch (x.type) {
      case "and":
      case "or":
        return { type: x.type, terms: x.terms.map(read) };
      case "not":
        return { type: "not", term: read(x.term) };
      case "group":
        return x.term ? read(x.term) : refuse("empty-group");
      case "operator":
        if (x.name === "task" && x.value) return { type: "list-task", term: interpret(x.value) };
    }
    const term = interpret(x);
    switch (term.type) {
      case "error":
        return refuse(term.code);
      case "word":
      case "phrase":
      case "regex":
        return { type: "list", by: "name", term };
      case "tag":
        if (x.type === "operator" && x.name === "tag") return { type: "list-tag", tag: term.tag, nested: term.nested };
    }
    return refuse("bad-value");
  };
  const tree = read(value);
  return problem ? errorOf(n, problem) : tree;
}

function interpretBracket(n: SyntaxNode & { type: "bracket" }): QueryNode {
  const raw = n.value;
  if (!n.name && raw === null) return errorOf(n, "empty-group");
  useFieldNames();
  const field = bracketFields.get(n.name.toLowerCase());
  if (!field) return errorOf(n, "unknown-field");
  if (field === "important" || field === "urgent" || field === "shelved") {
    const v = raw?.toLowerCase();
    if (!v || yesWords.has(v)) return { type: "is", flag: field };
    if (v === "null" || v === "no" || v === "false" || v === "0") return { type: "not", term: { type: "is", flag: field } };
    return errorOf(n, "bad-value");
  }
  if (!raw) return errorOf(n, "missing-value");
  if (field === "goal" || field === "waiting") {
    const name = nameInField(raw);
    return name ? { type: field, term: { type: /\s/.test(name) ? "phrase" : "word", value: name } } : errorOf(n, "bad-value");
  }
  return interpretValue(field, raw) ?? errorOf(n, "bad-value");
}

/** The reach of `tag:` / `context:` (`auto`), and of their `-any` and `-self` variants */
function reachOf(name: string): Reach {
  return name.endsWith("-any") ? "any" : name.endsWith("-self") ? "self" : "auto";
}

/** The goal or person a field of a task line names: the note of a wikilink, or plain text; null for several links */
function nameInField(raw: string): string | null {
  if (!raw.includes("[[")) return raw;
  const m = /^\[\[([^[\]]+)\]\]$/.exec(raw);
  if (!m) return null;
  const path = m[1].split(/[|#]/)[0].trim();
  return noteName(path) || null;
}

const wholeNumber = (s: string) => (/^\d{1,9}$/.test(s) ? Number(s) : null);
/** The minutes of a duration as a task line may write it (`30m`, `1h30m`, `90`) */
const minutes = (s: string) => (s.length > 12 ? null : parseDuration(s));

/** Read a number value with `read` for each number: `3`, `<3`, `<=3`, `>3`, `>=3` or `2..5` */
export function readNumberValue(text: string, read: (s: string) => number | null = wholeNumber): NumberValue | null {
  const s = text.trim();
  const cmp = /^(<=|>=|<|>)(.+)$/.exec(s);
  const dots = s.indexOf("..");
  const n = read(cmp ? cmp[2] : dots < 0 ? s : s.slice(0, dots));
  if (n === null) return null;
  if (cmp) return { kind: "cmp", op: cmp[1] as "<" | "<=" | ">" | ">=", n };
  if (dots < 0) return { kind: "eq", n };
  const to = read(s.slice(dots + 2));
  return to === null ? null : { kind: "range", from: n, to };
}

/** The node of an operator that takes a fixed kind of value, or null when the value is not one */
function interpretValue(name: string, v: string): QueryNode | null {
  switch (name) {
    case "tag":
    case "tag-any":
    case "tag-self": {
      let tag = v.startsWith("#") ? v.slice(1) : v;
      const nested = tag.endsWith("/");
      if (nested) tag = tag.slice(0, -1);
      return isValidTag(tag) ? { type: "tag", tag, nested, reach: reachOf(name) } : null;
    }
    case "status":
    case "is": {
      const lv = v.toLowerCase();
      // A flag first: `is:waiting` asks for a person waited for, `status:waiting` for the status
      if (name === "is" && (IS_FLAGS as string[]).includes(lv)) return { type: "is", flag: lv as IsFlag };
      if ((STATUS_VALUES as string[]).includes(lv)) return { type: "status", value: lv as StatusValue };
      return null;
    }
    case "has": {
      let lv = v.toLowerCase();
      if (lv === "subtask") lv = "subtasks";
      if (["tags", "goals", "links", "contexts"].includes(lv)) lv = lv.slice(0, -1);
      return (HAS_WHAT as string[]).includes(lv) ? { type: "has", what: lv as HasWhat } : null;
    }
    case "postponed":
    case "subtasks": {
      const value = readNumberValue(v);
      return value ? { type: "number", field: name, value } : null;
    }
    case "estimate": {
      const value = readNumberValue(v, minutes);
      return value ? { type: "number", field: name, value } : null;
    }
    case "date":
    case "start":
    case "deadline":
    case "completed":
    case "created": {
      const value = readDateValue(v);
      return value ? { type: "date", field: name, value } : null;
    }
  }
  return null;
}

/** Read the text of a query into its tree. An empty text is the `all` node */
// @tg: implements:: [[openspec:search-query#Words and phrases]]
// @tg: implements:: [[openspec:search-query#Combining terms]]
// @tg: implements:: [[openspec:search-query#Regular expressions]]
// @tg: implements:: [[openspec:search-query#Operators]]
// @tg: implements:: [[openspec:search-query#Fields in square brackets]]
// @tg: implements:: [[openspec:search-query#Punctuation variants]]
// @tg: implements:: [[openspec:search-query#Query problems]]
// @tg: implements:: [[openspec:search-query#Query tree]]
export function parseQuery(text: string): QueryNode {
  const syntax = parseSyntax(text);
  return syntax ? interpret(syntax) : { type: "all" };
}

/** The `error` nodes of a tree, in their order */
// @tg: implements:: [[openspec:search-query#Query problems]] {reviewed: "fp:96d85d3938a0"}
export function problemsOf(tree: QueryNode): ErrorNode[] {
  const out: ErrorNode[] = [];
  const walk = (n: QueryNode) => {
    switch (n.type) {
      case "error":
        out.push(n);
        break;
      case "and":
      case "or":
        n.terms.forEach(walk);
        break;
      case "not":
      case "in":
      case "case":
      case "scope":
      case "list-task":
        walk(n.term);
        break;
    }
  };
  walk(tree);
  return out;
}

/** A problem of a text: its `error` node and where it stands, from `start` (included) to `end` (excluded) */
export interface LocatedProblem {
  error: ErrorNode;
  start: number;
  end: number;
}

/** The problems of a text with their positions, in their order */
// @tg: implements:: [[openspec:search-query#Query problems]]
export function locateProblems(text: string): LocatedProblem[] {
  return problemsOf(parseQuery(text)).map((error) => {
    const [start, end] = errorSpans.get(error) ?? [0, text.length];
    return { error, start, end };
  });
}
