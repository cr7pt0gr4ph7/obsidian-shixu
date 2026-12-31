// Writing a search query tree as its canonical text: one spelling per tree, which reads back as the same tree
import { writeDateValue } from "./dateValue";
import { formatDuration } from "@quiet-tasks/utilities/duration";
import type { NumberField, NumberValue, QueryNode, Reach } from "./types";

/** A word, bare, with a backslash before every character that would end or change it */
export function escapeWord(value: string): string {
  if (value === "OR") return "\\OR";
  let out = "";
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    const special = /[\s()"“”„\\:：]/.test(c) || (i === 0 && (c === "-" || c === "/" || c === "["));
    out += special ? "\\" + c : c;
  }
  return out;
}

function writePhrase(value: string): string {
  return '"' + value.replace(/[\\"“”„]/g, (c) => "\\" + c) + '"';
}

function writeRegex(source: string): string {
  let out = "";
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === "\\" && i + 1 < source.length) {
      out += c + source[i + 1];
      i++;
    } else out += c === "/" ? "\\/" : c;
  }
  return "/" + out + "/";
}

/** A number value; the minutes of an estimate as a duration (`1h30m`) */
function writeNumber(field: NumberField, v: NumberValue): string {
  const num = field === "estimate" ? formatDuration : String;
  if (v.kind === "eq") return num(v.n);
  if (v.kind === "cmp") return v.op + num(v.n);
  return `${num(v.from)}..${num(v.to)}`;
}

/** The name suffix of a reach: `tag:`, `tag-any:`, `tag-self:` */
const reachSuffix = (r: Reach) => (r === "auto" ? "" : "-" + r);

/** Where a node stands: at the top, directly in an `and` or `or`, or anywhere else (a `not`, an operator value) */
type Place = "top" | "and" | "or" | "other";

function write(n: QueryNode, place: Place): string {
  switch (n.type) {
    case "all":
      return "";
    case "error":
      return n.text;
    case "and": {
      const s = n.terms.map((t) => write(t, "and")).join(" ");
      return place === "top" || place === "or" ? s : `(${s})`;
    }
    case "or": {
      const s = n.terms.map((t) => write(t, "or")).join(" OR ");
      return place === "top" ? s : `(${s})`;
    }
    case "not":
      return "-" + write(n.term, "other");
    case "word":
      return escapeWord(n.value);
    case "phrase":
      return writePhrase(n.value);
    case "regex":
      return writeRegex(n.source);
    case "in":
      return `${n.field}:${writeValue(n.term)}`;
    case "case":
      return `${n.sensitive ? "match-case" : "ignore-case"}:${writeValue(n.term)}`;
    case "scope":
      // Always in parentheses: `is:x` and `has:x` would be a flag or presence value
      return `${n.scope === "top" ? "is" : "has"}:(${write(n.term, "top")})`;
    case "list":
      return `${n.by === "name" ? "list" : n.by}:${write(n.term, "other")}`;
    case "list-task":
      return `list:(task:${writeValue(n.term)})`;
    case "list-tag":
      return `list:(tag:#${n.tag}${n.nested ? "/" : ""})`;
    case "context":
      return `context${reachSuffix(n.reach)}:${write(n.term, "other")}`;
    case "tag":
      return `tag${reachSuffix(n.reach)}:#${n.tag}${n.nested ? "/" : ""}`;
    case "status":
      return `status:${n.value}`;
    case "is":
      return `is:${n.flag}`;
    case "has":
      return `has:${n.what}`;
    case "number":
      return `${n.field}:${writeNumber(n.field, n.value)}`;
    case "goal":
      return `goal${reachSuffix(n.reach ?? "auto")}:${write(n.term, "other")}`;
    case "repeat":
    case "waiting":
    case "link":
      return `${n.type}:${write(n.term, "other")}`;
    case "date":
      return `${n.field}:${writeDateValue(n.value)}`;
  }
}

/** The value of an operator that takes a query: a word, phrase or regular expression directly, anything else in parentheses */
function writeValue(term: QueryNode): string {
  if (term.type === "word" || term.type === "phrase" || term.type === "regex") return write(term, "other");
  return `(${write(term, "top")})`;
}

/** The canonical text of a tree */
// @tg: implements:: [[openspec:search-query#Canonical query text]]
// @tg: implements:: [[openspec:search-query#Query round trip]]
export function serializeQuery(tree: QueryNode): string {
  return write(tree, "top");
}
