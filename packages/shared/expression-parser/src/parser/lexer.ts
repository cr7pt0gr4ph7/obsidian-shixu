// Splitting the text of an expression into tokens
import { ExpressionError } from "#expression-parser/errors";
import { parseUnit, type DurationPart } from "#expression-parser/nodes/index";

export type OperatorToken = "+" | "-" | "*" | "/" | "**" | "~" | "=" | "!=" | "<" | ">" | "<=" | ">=" | "!";

export type Token = { start: number; end: number } & (
  | { type: "number"; value: number }
  | { type: "duration"; parts: DurationPart[] }
  | { type: "string"; value: string }
  | { type: "name"; name: string }
  | { type: "operator"; operator: OperatorToken }
  /** Everything after the first `:` outside of a text, without spaces around it */
  | { type: "format"; format: string }
  | { type: "(" | ")" | "," | "end" }
);

const SPACE = /\s*/y;
/** As in JavaScript: `1000`, `1_000_000`, `1.05`, `.5`, `1e-10`, `0x10`, `0o17`, `0b101` */
const NUMBER =
  /0[xX][\da-fA-F]+(?:_[\da-fA-F]+)*|0[oO][0-7]+(?:_[0-7]+)*|0[bB][01]+(?:_[01]+)*|(?:\d+(?:_\d+)*(?:\.\d+(?:_\d+)*)?|\.\d+(?:_\d+)*)(?:[eE][+-]?\d+(?:_\d+)*)?/y;
const WORD = /[\p{L}_][\p{L}\p{M}\p{N}_]*/uy;
/** A unit ends at the next digit: `1h30m` */
const UNIT = /[\p{L}\p{M}_]+/uy;
/** Longer operators first */
const OPERATOR = /\*\*|==|<>|!=|<=|>=|[-+*/~=<>!]/y;
const SAME_OPERATOR: Record<string, OperatorToken> = { "==": "=", "<>": "!=" };

/** Characters that a user may expect to work, with what to write instead */
const HINTS: Record<string, string> = {
  "“": ' Use straight quotes: "text".',
  "”": ' Use straight quotes: "text".',
  "„": ' Use straight quotes: "text".',
  "‘": " Use straight quotes: 'text'.",
  "’": " Use straight quotes: 'text'.",
  "^": ' Powers are written with "**", such as 2 ** 3.',
  "×": ' Multiplication is written with "*".',
  "÷": ' Division is written with "/".',
  "−": ' Write a plain minus sign "-".',
  "–": ' Write a plain minus sign "-".',
  "≤": ' Write "<=".',
  "≥": ' Write ">=".',
  "≠": ' Write "!=".',
};

/** Reads the text into tokens, ending with an `end` token; throws an `ExpressionError` for text that is none */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let pos = 0;

  const fail = (message: string, start: number, end: number): never => {
    throw new ExpressionError(message, "syntax", start, end);
  };
  /** The text that `pattern` matches at the current position, which moves behind it */
  const take = (pattern: RegExp): string => {
    pattern.lastIndex = pos;
    const match = pattern.exec(text)?.[0] ?? "";
    pos += match.length;
    return match;
  };
  const takeNumber = (): number | null => {
    const start = pos;
    const digits = take(NUMBER);
    if (!digits) return null;
    const value = Number(digits.replace(/_/g, ""));
    if (!Number.isFinite(value)) fail(`The number ${digits} is too large.`, start, pos);
    return value;
  };

  /** A number, or a duration when units follow: everything up to the next operator, parenthesis or comma */
  const readNumber = (first: number, start: number): Token => {
    const parts: DurationPart[] = [];
    let amount = first;
    let amountStart = start;
    for (;;) {
      const amountEnd = pos;
      take(SPACE);
      const unitStart = pos;
      const word = take(UNIT);
      if (!word) {
        // The space does not belong to the token
        pos = amountEnd;
        if (parts.length) fail(`The number ${text.slice(amountStart, amountEnd)} needs a unit, as the numbers before it have one, such as "1h30m".`, amountStart, amountEnd);
        return { type: "number", value: first, start, end: pos };
      }
      if (word.startsWith("_") && unitStart === amountEnd) fail("An underscore in a number must stand between two digits, such as 1_000.", start, pos);
      const unit = parseUnit(word);
      if (!unit) return fail(`Unknown unit "${word}". The units are y, M, w, d, h, m and s, or their full names, such as "2 days".`, unitStart, pos);
      parts.push({ amount, unit });
      const end = pos;
      take(SPACE);
      amountStart = pos;
      const next = takeNumber();
      if (next === null) {
        pos = end;
        return { type: "duration", parts, start, end };
      }
      amount = next;
    }
  };

  /** The rest of a string after its opening quote; a backslash before a quote or a backslash makes it part of the text */
  const readString = (quote: string, start: number): Token => {
    let value = "";
    for (; pos < text.length; pos++) {
      const c = text[pos];
      if (c === quote) {
        pos++;
        return { type: "string", value, start, end: pos };
      }
      if (c === "\\" && /["'\\]/.test(text[pos + 1] ?? "")) pos++;
      value += text[pos];
    }
    return fail(`The text that starts here has no closing ${quote}.`, start, text.length);
  };

  for (;;) {
    take(SPACE);
    const start = pos;
    if (pos >= text.length) {
      tokens.push({ type: "end", start, end: start });
      return tokens;
    }
    const number = takeNumber();
    if (number !== null) {
      tokens.push(readNumber(number, start));
      continue;
    }
    const name = take(WORD);
    if (name) {
      tokens.push({ type: "name", name, start, end: pos });
      continue;
    }
    const operator = take(OPERATOR);
    if (operator) {
      tokens.push({ type: "operator", operator: SAME_OPERATOR[operator] ?? (operator as OperatorToken), start, end: pos });
      continue;
    }
    const c = String.fromCodePoint(text.codePointAt(pos)!);
    pos += c.length;
    if (c === "(" || c === ")" || c === ",") tokens.push({ type: c, start, end: pos });
    else if (c === ":") {
      const format = text.slice(pos).trim();
      pos = text.length;
      // As in Obsidian's Templates plugin, `date:` is `date`
      if (format) tokens.push({ type: "format", format, start, end: text.trimEnd().length });
    } else if (c === '"' || c === "'") tokens.push(readString(c, start));
    else fail(`Unexpected character "${c}".${HINTS[c] ?? ""}`, start, pos);
  }
}
