// The syntax tree of an expression. Plain data without class instances, which says nothing about how values are
// represented when it is evaluated
import type { FunctionName } from "./functions";
import type { DurationUnit } from "./units";

/** Where a node stands in the text; parentheses around it are not part of it */
interface Span {
  /** Position of the first character */
  start: number;
  /** Position after the last character */
  end: number;
}

/** One number with its unit, such as the `1h` of `1h30m` */
export interface DurationPart {
  amount: number;
  unit: DurationUnit;
}

export type UnaryOperator = "-" | "!";
export type ArithmeticOperator = "+" | "-" | "*" | "/" | "**" | "~";
/** `==` is read as `=` and `<>` as `!=` */
export type ComparisonOperator = "=" | "!=" | "<" | ">" | "<=" | ">=";
export type BinaryOperator = ArithmeticOperator | ComparisonOperator;

export type ExpressionNode = Span &
  (
    | { type: "number"; value: number }
    /** `1h30m`; the parts as written, in their order */
    | { type: "duration"; parts: DurationPart[] }
    | { type: "string"; value: string }
    | { type: "boolean"; value: boolean }
    | { type: "field"; name: string }
    | { type: "unary"; operator: UnaryOperator; operand: ExpressionNode }
    | { type: "binary"; operator: BinaryOperator; left: ExpressionNode; right: ExpressionNode }
    | { type: "call"; name: FunctionName; args: ExpressionNode[] }
    /** `date:D MMM`; only the outermost node can be one */
    | { type: "format"; value: ExpressionNode; format: string }
  );
