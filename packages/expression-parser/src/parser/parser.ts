// Reading the text of an expression into its syntax tree by recursive descent. From weakest to strongest: comparisons,
// `+` and `-`, `*` and `/`, unary `-` and `!`, `**`, `~`. A format after `:` belongs to the expression as a whole
import { ExpressionError } from "#expression-parser/errors";
import { FUNCTION_NAMES, FUNCTION_PARAMETERS, functionUsage, type BinaryOperator, type ComparisonOperator, type ExpressionNode, type FunctionName } from "#expression-parser/nodes/index";
import { tokenize, type OperatorToken, type Token } from "./lexer";

const COMPARISONS: readonly OperatorToken[] = ["=", "!=", "<", ">", "<=", ">="];
/** Operators that are evaluated from left to right, weakest first */
const LEFT_TO_RIGHT: readonly (readonly OperatorToken[])[] = [
  ["+", "-"],
  ["*", "/"],
];
/** Deeper nesting is refused before it can exhaust the call stack */
const MAX_DEPTH = 200;

class Parser {
  private readonly tokens: Token[];
  private index = 0;
  private depth = 0;

  constructor(private readonly text: string) {
    this.tokens = tokenize(text);
  }

  private get token(): Token {
    return this.tokens[this.index];
  }

  private fail(message: string, at: { start: number; end: number } = this.token): never {
    throw new ExpressionError(message, "syntax", at.start, at.end);
  }

  /** The text of a token in quotes */
  private quote(token: Token): string {
    return `"${this.text.slice(token.start, token.end)}"`;
  }

  /** The operator at the current position if it is one of `operators`; moves behind it */
  private takeOperator<T extends OperatorToken>(operators: readonly T[]): T | null {
    const token = this.token;
    if (token.type !== "operator" || !operators.includes(token.operator as T)) return null;
    this.index++;
    return token.operator as T;
  }

  /** An operation that began at `start` and ends before the current position: parentheses around its operands are part of it */
  private binary(operator: BinaryOperator, left: ExpressionNode, right: ExpressionNode, start: number): ExpressionNode {
    return { type: "binary", operator, left, right, start, end: this.tokens[this.index - 1].end };
  }

  parse(): ExpressionNode {
    if (this.token.type === "end") this.fail("The expression is empty.");
    const node = this.comparison();
    const suffix = this.token;
    if (suffix.type !== "format") {
      this.expectEnd(node);
      return node;
    }
    return { type: "format", value: node, format: suffix.format, start: this.tokens[0].start, end: suffix.end };
  }

  private expectEnd(node: ExpressionNode) {
    const token = this.token;
    if (token.type === "end") return;
    if (token.type === ")") this.fail('This ")" has no matching "(".');
    if (token.type === ",") this.fail("A comma can only separate the arguments of a function.");
    this.failMissingOperator(node);
  }

  /** What follows a complete value is neither an operator nor the end */
  private failMissingOperator(node: ExpressionNode): never {
    const previous = this.tokens[this.index - 1];
    if (node.type === "field" && previous.type === "name" && this.token.type === "name")
      this.fail(`Expected an operator before ${this.quote(this.token)}. In the name of a field, write "_" for a space: ${previous.name}_${this.token.name}.`);
    this.fail(`Expected an operator before ${this.quote(this.token)}.`);
  }

  private comparison(): ExpressionNode {
    const { start } = this.token;
    const left = this.leftToRight(0);
    const operator = this.takeOperator(COMPARISONS as readonly ComparisonOperator[]);
    if (!operator) return left;
    const right = this.leftToRight(0);
    if (this.token.type === "operator" && COMPARISONS.includes(this.token.operator))
      this.fail("Comparisons can't be chained. Put the first one in parentheses to compare its result.");
    return this.binary(operator, left, right, start);
  }

  private leftToRight(level: number): ExpressionNode {
    if (level === LEFT_TO_RIGHT.length) return this.unary();
    const { start } = this.token;
    let left = this.leftToRight(level + 1);
    for (;;) {
      const operator = this.takeOperator(LEFT_TO_RIGHT[level] as readonly ("+" | "-" | "*" | "/")[]);
      if (!operator) return left;
      left = this.binary(operator, left, this.leftToRight(level + 1), start);
    }
  }

  private unary(): ExpressionNode {
    const start = this.token.start;
    if (++this.depth > MAX_DEPTH) this.fail("The expression is nested too deeply.");
    const operator = this.takeOperator(["-", "!"] as const);
    let node: ExpressionNode;
    if (operator) {
      const operand = this.unary();
      node = { type: "unary", operator, operand, start, end: this.tokens[this.index - 1].end };
    } else {
      node = this.power();
    }
    this.depth--;
    return node;
  }

  /** `2 ** 3 ** 2` is `2 ** (3 ** 2)`, `-2 ** 2` is `-(2 ** 2)`, and `2 ** -1` needs no parentheses */
  private power(): ExpressionNode {
    const { start } = this.token;
    const base = this.replaceTime();
    return this.takeOperator(["**"] as const) ? this.binary("**", base, this.unary(), start) : base;
  }

  private replaceTime(): ExpressionNode {
    const { start } = this.token;
    let left = this.primary();
    while (this.takeOperator(["~"] as const)) left = this.binary("~", left, this.primary(), start);
    return left;
  }

  private primary(): ExpressionNode {
    const token = this.token;
    const { start, end } = token;
    switch (token.type) {
      case "number":
        this.index++;
        return { type: "number", value: token.value, start, end };
      case "duration":
        this.index++;
        return { type: "duration", parts: token.parts, start, end };
      case "string":
        this.index++;
        return { type: "string", value: token.value, start, end };
      case "name":
        this.index++;
        if (this.token.type === "(") return this.call(token.name, token);
        if (token.name === "true" || token.name === "false") return { type: "boolean", value: token.name === "true", start, end };
        return { type: "field", name: token.name, start, end };
      case "(": {
        this.index++;
        if (this.token.type === ")") this.fail("There is nothing between these parentheses.", { start, end: this.token.end });
        const node = this.comparison();
        this.expectClosing(token, node);
        return node;
      }
    }
    const previous = this.tokens[this.index - 1];
    if (!previous) this.fail(`An expression can't start with ${this.quote(token)}.`);
    this.fail(`Expected a value after ${this.quote(previous)}, but ${token.type === "end" ? "the expression ends there" : `found ${this.quote(token)}`}.`);
  }

  /** Moves behind the `)` that closes `open`, after the value `last` */
  private expectClosing(open: Token, last: ExpressionNode) {
    if (this.token.type === "end") this.fail('This "(" is never closed.', open);
    if (this.token.type === "format") this.fail('This "(" is not closed before the ":" that begins the format.', open);
    if (this.token.type === ",") this.fail("A comma can only separate the arguments of a function.");
    if (this.token.type !== ")") this.failMissingOperator(last);
    this.index++;
  }

  /** The arguments of a function, from its `(` on. Names ignore case, so `endOfMonth(…)` works too */
  private call(written: string, nameToken: Token): ExpressionNode {
    const name = FUNCTION_NAMES.find((f) => f === written.toLowerCase());
    if (!name) this.fail(`Unknown function "${written}". The functions are ${FUNCTION_NAMES.join(", ")}.`, nameToken);
    const open = this.token;
    this.index++;
    const args: ExpressionNode[] = [];
    if (this.token.type === ")") {
      this.index++;
    } else {
      for (;;) {
        args.push(this.comparison());
        if (this.token.type === ",") {
          this.index++;
          continue;
        }
        this.expectClosing(open, args[args.length - 1]);
        break;
      }
    }
    const span = { start: nameToken.start, end: this.tokens[this.index - 1].end };
    this.checkArguments(name, args, span);
    return { type: "call", name, args, ...span };
  }

  private checkArguments(name: FunctionName, args: ExpressionNode[], span: { start: number; end: number }) {
    const parameters: readonly string[] = FUNCTION_PARAMETERS[name];
    const required = parameters.filter((p) => !p.startsWith("[")).length;
    if (args.length < required) this.fail(`Too few arguments. Write ${functionUsage(name)}.`, span);
    if (args.length > parameters.length) this.fail(`Too many arguments. Write ${functionUsage(name)}.`, { start: args[parameters.length].start, end: args[args.length - 1].end });
  }
}

/**
 * Reads an expression, the text between `{{` and `}}`, into its syntax tree. Throws an `ExpressionError` that says what
 * is wrong and where.
 */
// @tg: implements:: [[openspec:template-expressions#Literals]]
// @tg: implements:: [[openspec:template-expressions#Operator precedence]]
// @tg: implements:: [[openspec:template-expressions#Formats]] {confidence: partial, note: "reading the suffix"}
// @tg: implements:: [[openspec:template-expressions#Error messages]] {confidence: partial, note: "syntax errors"}
export function parseExpression(text: string): ExpressionNode {
  return new Parser(text).parse();
}
