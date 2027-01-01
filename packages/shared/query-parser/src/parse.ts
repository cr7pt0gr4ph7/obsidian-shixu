// Reading the text of a query into its syntax tree. It never fails: what is open at the end of the text is closed there,
// and a dangling `OR` or `)` is left out
import type { OperatorDefinition, OperatorProblem, QueryParser, SyntaxNode, ValueSyntax } from "./types";

/** Straight and curly double quotes: each opens and closes a phrase */
export const QUOTE_CHARS = ['"', "“", "”", "„"];
const QUOTES = new Set(QUOTE_CHARS);
const isWs = (c: string) => /\s/.test(c);
const isColon = (c: string) => c === ":" || c === "：";

/** An operator name: no character that ends a word or a name, and none at its start that begins another kind of term */
const OPERATOR_NAME = /^(?![-/[])[^\s()"“”„\\:：]+$/;

type Operators = ReadonlyMap<string, OperatorDefinition>;

class Parser {
  pos = 0;
  /** Closing characters added by the end of the text, innermost first: completes the text of a node */
  tail = "";

  constructor(
    readonly s: string,
    readonly operators: Operators,
  ) {}

  get eof() {
    return this.pos >= this.s.length;
  }

  /** The place and text of a node from `start` to `end`; `tail0` is the length of `tail` when the node began */
  span(start: number, tail0: number, end = this.pos) {
    return { start, end, text: this.s.slice(start, end) + (end >= this.s.length ? this.tail.slice(tail0) : "") };
  }

  skipWs() {
    while (!this.eof && isWs(this.s[this.pos])) this.pos++;
  }

  /** `OR` in capital letters standing alone at the current position */
  isOr(): boolean {
    const s = this.s;
    const p = this.pos;
    if (!s.startsWith("OR", p)) return false;
    const next = s[p + 2];
    return next === undefined || isWs(next) || next === "(" || next === ")" || QUOTES.has(next);
  }

  /** Terms up to the end, or up to the `)` that closes the group when `inGroup`; null when there are none */
  seq(inGroup: boolean): SyntaxNode | null {
    const tail0 = this.tail.length;
    const groups: SyntaxNode[][] = [];
    let cur: SyntaxNode[] = [];
    for (;;) {
      this.skipWs();
      if (this.eof) break;
      if (this.s[this.pos] === ")") {
        if (inGroup) break;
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
    const join = (type: "and" | "or", terms: SyntaxNode[]): SyntaxNode =>
      terms.length === 1 ? terms[0] : { type, terms, ...this.span(terms[0].start, tail0, terms[terms.length - 1].end) };
    return groups.length ? join("or", groups.map((g) => join("and", g))) : null;
  }

  unary(): SyntaxNode {
    const start = this.pos;
    const tail0 = this.tail.length;
    const next = this.s[start + 1];
    if (this.s[start] === "-" && next !== undefined && !isWs(next) && next !== ")") {
      this.pos++;
      const term = this.unary();
      return { type: "not", term, ...this.span(start, tail0) };
    }
    if (this.s[start] === "[") return this.bracket();
    return this.operator() ?? this.operand();
  }

  /** A group, phrase, regular expression or word: a term, or what follows the colon of an operator */
  operand(): SyntaxNode {
    const c = this.s[this.pos];
    if (c === "(") return this.group();
    if (QUOTES.has(c)) return this.phrase();
    if (c === "/") return this.regex();
    return this.word();
  }

  group(): SyntaxNode {
    const start = this.pos;
    const tail0 = this.tail.length;
    this.pos++;
    const term = this.seq(true);
    if (this.s[this.pos] === ")") this.pos++;
    else this.tail += ")";
    return { type: "group", term, ...this.span(start, tail0) };
  }

  phrase(): ValueSyntax & { type: "phrase" } {
    const s = this.s;
    const start = this.pos;
    const tail0 = this.tail.length;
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
    return { type: "phrase", value, ...this.span(start, tail0) };
  }

  regex(): SyntaxNode {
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
    return { type: "regex", source, ...this.span(start, tail0) };
  }

  /** A word: characters up to whitespace, a parenthesis or a quote, a backslash making the next one ordinary */
  word(): SyntaxNode {
    const s = this.s;
    const start = this.pos;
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
    return { type: "word", value, ...this.span(start, this.tail.length) };
  }

  /** A defined name with its colon and what follows; null, with nothing read, when no such name stands here */
  operator(): SyntaxNode | null {
    const s = this.s;
    const start = this.pos;
    const tail0 = this.tail.length;
    let p = start;
    while (p < s.length && !/[\s()"“”„\\:：]/.test(s[p])) p++;
    if (p >= s.length || !isColon(s[p])) return null;
    const def = this.operators.get(s.slice(start, p).toLowerCase());
    if (!def) return null;
    this.pos = p + 1;
    const c = s[this.pos];
    const value = this.eof || isWs(c) || c === ")" ? null : this.operand();
    return { type: "operator", name: def.name, value, problem: problemOf(def, value), ...this.span(start, tail0) };
  }

  bracket(): SyntaxNode {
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
    const colon = content.search(/[:：]/);
    const name = (colon < 0 ? content : content.slice(0, colon)).trim();
    let value: string | null = null;
    if (colon >= 0) {
      value = content.slice(isColon(content[colon + 1]) ? colon + 2 : colon + 1).trim();
      if (value && QUOTES.has(value[0])) value = new Parser(value, this.operators).phrase().value;
    }
    return { type: "bracket", name, value, ...this.span(start, tail0) };
  }
}

/** Whether a node is a single value. Parentheses around one mean the value itself */
function isValue(n: SyntaxNode | null): boolean {
  if (n?.type === "group") return isValue(n.term);
  return n?.type === "word" || n?.type === "phrase" || n?.type === "regex";
}

function problemOf(def: OperatorDefinition, value: SyntaxNode | null): OperatorProblem | null {
  if (!value) return "missing-value";
  if (value.type === "group" && def.acceptsSubexpressions) return null;
  if (isValue(value)) return def.acceptsValues ? null : "value-not-accepted";
  return "subexpression-not-accepted";
}

/**
 * A parser for queries with these operators. A name that is not among them is text: `foo:bar` and `https://example.com`
 * are words. Throws when a name could not be read as an operator or is defined twice
 */
// @tg: implements:: [[decisions#Core query syntax in its own package]]
// @tg: implements:: [[openspec:search-query#Combining terms]] {confidence: partial}
// @tg: implements:: [[openspec:search-query#Punctuation variants]] {confidence: partial}
export function createQueryParser(operators: readonly OperatorDefinition[]): QueryParser {
  const byName = new Map<string, OperatorDefinition>();
  for (const def of operators) {
    const key = def.name.toLowerCase();
    if (!OPERATOR_NAME.test(key)) throw new Error(`Invalid operator name: "${def.name}"`);
    if (byName.has(key)) throw new Error(`Operator defined twice: "${def.name}"`);
    byName.set(key, def);
  }
  return (text) => new Parser(text, byName).seq(false);
}
