// Reading the text of a search query into a tree. It never fails: a term that cannot be read becomes an `error`
// node in its place, holding its text as typed, and the terms around it are read as usual
import { BUILTIN_FIELD_NAMES, FieldNames, LEGACY_FIELD_NAMES, recognizedNames } from "../settings";
import { parseDuration } from "../parser/duration";
import { isValidTag } from "../parser/tags";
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

/** Straight and curly double quotes: each opens and closes a phrase */
export const QUOTE_CHARS = ['"', "“", "”", "„"];
const QUOTES = new Set(QUOTE_CHARS);
const isWs = (c: string) => /\s/.test(c);

/** Operators whose value is a query (a word, phrase, regular expression or group) */
export const QUERY_OPERATORS = ["title", "note", "content", "line", "match-case", "ignore-case", "task", "task-todo", "task-done"];
/** Every operator name, Obsidian's unsupported `section:` and `block:` included */
export const OPERATOR_NAMES = new Set([
  ...QUERY_OPERATORS,
  "list",
  "file",
  "path",
  "context",
  "context-any",
  "context-self",
  "tag",
  "tag-any",
  "tag-self",
  "status",
  "is",
  "has",
  "postponed",
  "subtasks",
  "estimate",
  "repeat",
  "goal",
  "waiting",
  "link",
  "date",
  "scheduled",
  "start",
  "deadline",
  "due",
  "completed",
  "created",
  "section",
  "block",
]);
const QUERY_OPS = new Set(QUERY_OPERATORS);
/** Other names of an operator; the tree and the canonical text hold the name on the right */
const ALIASES: Record<string, string> = { scheduled: "date", due: "deadline" };

/** Fields in square brackets: the flags of `is:`, the number fields, the date fields, goals and people */
type BracketField = "important" | "urgent" | "shelved" | "postponed" | "subtasks" | "estimate" | "goal" | "waiting" | DateField;

let fieldNames: FieldNames = { ...LEGACY_FIELD_NAMES };
let bracketFields = new Map<string, BracketField>();
let yesWords = new Set<string>();

function buildBracketFields() {
  const m = new Map<string, BracketField>();
  for (const f of ["subtasks", "date", "start", "deadline", "completed", "created"] as const) m.set(f, f);
  for (const [alias, f] of Object.entries(ALIASES)) m.set(alias, f as DateField);
  // The names a task line recognizes for each of these fields, configured names shadowing built-in ones
  for (const key of ["important", "urgent", "shelved", "postponed", "estimate", "goal", "waiting"] as const) {
    for (const n of recognizedNames(fieldNames, key)) m.set(n.toLowerCase(), key);
  }
  // A name configured for the order field is no query field
  m.delete(fieldNames.order.toLowerCase());
  bracketFields = m;
  yesWords = new Set([fieldNames.yes, ...BUILTIN_FIELD_NAMES.map((f) => f.yes), "true", "1"].map((w) => w.toLowerCase()));
}
buildBracketFields();

/**
 * Set the field names that square brackets look up (the configured names of the task file format). Built-in English
 * and Chinese names are always recognized too, a configured name shadowing a built-in one
 */
// @tg: implements:: [[decisions#Configured field names shadow built-in names]]
export function setQueryFieldNames(names: FieldNames) {
  fieldNames = { ...names };
  buildBracketFields();
}

/** Where each `error` node of the last parsed trees stands in its text: [start, end) */
const errorSpans = new WeakMap<ErrorNode, [number, number]>();

class Parser {
  pos = 0;
  /** Closing characters added by the end of the text, innermost first: completes the text of an `error` node */
  tail = "";

  constructor(readonly s: string) {}

  get eof() {
    return this.pos >= this.s.length;
  }

  skipWs() {
    while (!this.eof && isWs(this.s[this.pos])) this.pos++;
  }

  error(start: number, tail0: number, code: ProblemCode): ErrorNode {
    const text = this.s.slice(start, this.pos) + (this.pos >= this.s.length ? this.tail.slice(tail0) : "");
    const node: ErrorNode = { type: "error", text, code };
    errorSpans.set(node, [start, this.pos]);
    return node;
  }

  /** `OR` in capital letters standing alone at the current position */
  isOr(): boolean {
    const s = this.s;
    const p = this.pos;
    if (!s.startsWith("OR", p)) return false;
    const next = s[p + 2];
    return next === undefined || isWs(next) || next === "(" || next === ")" || QUOTES.has(next);
  }

  /** Terms up to the end, or up to the `)` that closes the group at `depth` > 0; null when there are none */
  seq(depth: number): QueryNode | null {
    const groups: QueryNode[][] = [];
    let cur: QueryNode[] = [];
    for (;;) {
      this.skipWs();
      if (this.eof) break;
      if (this.s[this.pos] === ")") {
        if (depth > 0) break;
        // A `)` without an opening one is left out
        this.pos++;
        continue;
      }
      if (this.isOr()) {
        this.pos += 2;
        // An `OR` without a term on one of its sides is left out: empty sides are dropped
        if (cur.length) groups.push(cur);
        cur = [];
        continue;
      }
      cur.push(this.unary());
    }
    if (cur.length) groups.push(cur);
    const ands = groups.map((g): QueryNode => (g.length === 1 ? g[0] : { type: "and", terms: g }));
    if (!ands.length) return null;
    return ands.length === 1 ? ands[0] : { type: "or", terms: ands };
  }

  unary(): QueryNode {
    const s = this.s;
    const next = s[this.pos + 1];
    if (s[this.pos] === "-" && next !== undefined && !isWs(next) && next !== ")") {
      this.pos++;
      return { type: "not", term: this.unary() };
    }
    return this.primary();
  }

  primary(): QueryNode {
    const c = this.s[this.pos];
    if (c === "(") return this.group();
    if (QUOTES.has(c)) return this.phrase();
    if (c === "/") return this.regex();
    if (c === "[") return this.bracket();
    return this.wordOrOperator();
  }

  group(): QueryNode {
    const start = this.pos;
    const tail0 = this.tail.length;
    this.pos++;
    const inner = this.seq(1);
    if (this.s[this.pos] === ")") this.pos++;
    else this.tail += ")";
    return inner ?? this.error(start, tail0, "empty-group");
  }

  /** The text of a phrase at the current position (its quotes and escapes removed) */
  phraseText(): string {
    const s = this.s;
    this.pos++;
    let value = "";
    for (;;) {
      if (this.eof) {
        this.tail += '"';
        break;
      }
      const c = s[this.pos];
      if (c === "\\" && this.pos + 1 < s.length && (QUOTES.has(s[this.pos + 1]) || s[this.pos + 1] === "\\")) {
        value += s[this.pos + 1];
        this.pos += 2;
        continue;
      }
      this.pos++;
      if (QUOTES.has(c)) break;
      value += c;
    }
    return value;
  }

  phrase(): QueryNode {
    const start = this.pos;
    const tail0 = this.tail.length;
    const value = this.phraseText();
    return value ? { type: "phrase", value } : this.error(start, tail0, "empty-group");
  }

  regex(): QueryNode {
    const s = this.s;
    const start = this.pos;
    const tail0 = this.tail.length;
    this.pos++;
    let source = "";
    for (;;) {
      if (this.eof) {
        this.tail += "/";
        break;
      }
      const c = s[this.pos];
      if (c === "\\" && this.pos + 1 < s.length) {
        source += s[this.pos + 1] === "/" ? "/" : c + s[this.pos + 1];
        this.pos += 2;
        continue;
      }
      this.pos++;
      if (c === "/") break;
      source += c;
    }
    if (!source) return this.error(start, tail0, "empty-group");
    try {
      new RegExp(source, "i");
    } catch {
      return this.error(start, tail0, "bad-regex");
    }
    return { type: "regex", source };
  }

  /** A word: characters up to whitespace, a parenthesis or a quote, a backslash making the next one ordinary */
  word(): string {
    const s = this.s;
    let value = "";
    while (!this.eof) {
      const c = s[this.pos];
      if (c === "\\") {
        value += this.pos + 1 < s.length ? s[this.pos + 1] : "\\";
        this.pos += 2;
        continue;
      }
      if (isWs(c) || c === "(" || c === ")" || QUOTES.has(c)) break;
      value += c;
      this.pos++;
    }
    if (this.pos > s.length) this.pos = s.length;
    return value;
  }

  wordOrOperator(): QueryNode {
    const s = this.s;
    const start = this.pos;
    let p = start;
    while (p < s.length && !/[\s()"“”„\\:：]/.test(s[p])) p++;
    const name = s.slice(start, p).toLowerCase();
    if (p > start && (s[p] === ":" || s[p] === "：") && OPERATOR_NAMES.has(name)) {
      this.pos = p + 1;
      return this.operator(name, start);
    }
    return { type: "word", value: this.word() };
  }

  /** The value of an operator: a group, phrase, regular expression or word, read as a term */
  valueTerm(): QueryNode {
    const c = this.s[this.pos];
    if (c === "(") return this.group();
    if (QUOTES.has(c)) return this.phrase();
    if (c === "/") return this.regex();
    return { type: "word", value: this.word() };
  }

  operator(name: string, start: number): QueryNode {
    const tail0 = this.tail.length;
    const c = this.s[this.pos];
    if (this.eof || isWs(c) || c === ")") return this.error(start, tail0, name === "section" || name === "block" ? "unsupported" : "missing-value");
    // `is:(…)` and `has:(…)` take a query: the top-level task, or the task and the tasks below it
    if ((name === "is" || name === "has") && c === "(") return { type: "scope", scope: name === "is" ? "top" : "tree", term: this.group() };
    const value = this.valueTerm();
    if (name === "section" || name === "block") return this.error(start, tail0, "unsupported");
    if (QUERY_OPS.has(name)) {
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
        default:
          return { type: "and", terms: [value, { type: "status", value: name === "task-todo" ? "open" : "closed" }] };
      }
    }
    // Every other operator is one term: a value it does not take makes name and value one `error`
    const bad = (code: ProblemCode = "bad-value") => this.error(start, tail0, code);
    if (value.type === "error") return bad(value.code);
    if (value.type !== "word" && value.type !== "phrase" && value.type !== "regex") return bad();
    switch (name) {
      case "list":
      case "file":
      case "path":
        return { type: "list", by: name === "list" ? "name" : name, term: value };
      case "repeat":
      case "waiting":
      case "link":
        return { type: name, term: value };
    }
    if (value.type === "regex") return bad();
    if (name.startsWith("context")) return { type: "context", term: value, reach: reachOf(name) };
    if (name === "goal") return { type: "goal", term: value };
    return interpretValue(ALIASES[name] ?? name, value.value) ?? bad();
  }

  bracket(): QueryNode {
    const s = this.s;
    const start = this.pos;
    const tail0 = this.tail.length;
    this.pos++;
    let content = "";
    let inQuote = false;
    /** Inside a wikilink (`[goal::[[Ship v2]]]`), whose brackets do not end the field */
    let inLink = false;
    for (;;) {
      if (this.eof) {
        this.tail += (inQuote ? '"' : "") + (inLink ? "]]" : "") + "]";
        break;
      }
      const c = s[this.pos];
      if (inQuote && c === "\\" && this.pos + 1 < s.length) {
        content += c + s[this.pos + 1];
        this.pos += 2;
        continue;
      }
      if (!inQuote && s.startsWith(inLink ? "]]" : "[[", this.pos)) {
        content += c + c;
        this.pos += 2;
        inLink = !inLink;
        continue;
      }
      this.pos++;
      if (!inQuote && !inLink && c === "]") break;
      if (QUOTES.has(c)) inQuote = !inQuote;
      content += c;
    }
    if (!content.trim()) return this.error(start, tail0, "empty-group");
    const colon = content.search(/[:：]/);
    const fieldName = (colon < 0 ? content : content.slice(0, colon)).trim().toLowerCase();
    let raw: string | null = null;
    if (colon >= 0) {
      raw = content.slice(colon + 1);
      if (raw[0] === ":" || raw[0] === "：") raw = raw.slice(1);
      raw = raw.trim();
      if (raw && QUOTES.has(raw[0])) {
        const sub = new Parser(raw);
        raw = sub.phraseText();
      }
    }
    const field = bracketFields.get(fieldName);
    if (!field) return this.error(start, tail0, "unknown-field");
    if (field === "important" || field === "urgent" || field === "shelved") {
      const v = raw?.toLowerCase();
      if (!v || yesWords.has(v)) return { type: "is", flag: field };
      if (v === "null" || v === "no" || v === "false" || v === "0") return { type: "not", term: { type: "is", flag: field } };
      return this.error(start, tail0, "bad-value");
    }
    if (!raw) return this.error(start, tail0, "missing-value");
    if (field === "goal" || field === "waiting") {
      const name = nameInField(raw);
      return name ? { type: field, term: { type: /\s/.test(name) ? "phrase" : "word", value: name } } : this.error(start, tail0, "bad-value");
    }
    return interpretValue(field, raw) ?? this.error(start, tail0, "bad-value");
  }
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
  return path.slice(path.lastIndexOf("/") + 1).replace(/\.md$/i, "") || null;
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
      if ((STATUS_VALUES as string[]).includes(lv)) return { type: "status", value: lv as StatusValue };
      if (name === "is" && (IS_FLAGS as string[]).includes(lv)) return { type: "is", flag: lv as IsFlag };
      return null;
    }
    case "has": {
      let lv = v.toLowerCase();
      if (lv === "subtask") lv = "subtasks";
      if (["tags", "goals", "links"].includes(lv)) lv = lv.slice(0, -1);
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
  return new Parser(text).seq(0) ?? { type: "all" };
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
