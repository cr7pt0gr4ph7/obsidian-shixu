// The syntax tree of a query: how its text is written, not what it means. Plain data without class instances

/** An operator that a query may use as `name:…` */
export interface OperatorDefinition {
  /**
   * The name before the colon; queries may write it in any case. It must not contain colons, whitespace, quotes,
   * parentheses or backslashes, nor start with `-`, `/` or `[`
   */
  name: string;
  /** Whether a query in parentheses can follow: `name:(…)` */
  acceptsSubexpressions: boolean;
  /** Whether a single value can follow: `name:word`, `name:"a phrase"` or `name:/regex/` */
  acceptsValues: boolean;
}

/** What is wrong with the use of an operator: nothing follows the colon, or a form that it does not accept */
export type OperatorProblem = "missing-value" | "subexpression-not-accepted" | "value-not-accepted";

/** Where a node stands in the query */
interface Span {
  /** Position of the first character */
  start: number;
  /** Position after the last character */
  end: number;
  /** The node's text as typed, completed with the closing characters that the end of the query left out */
  text: string;
}

export type ValueSyntax = Span &
  (
    | { type: "word"; value: string }
    /** `value` is empty for `""` */
    | { type: "phrase"; value: string }
    /** `source` is empty for `//`. Whether it compiles is not checked */
    | { type: "regex"; source: string }
  );

export type OperatorSyntax = Span & {
  type: "operator";
  /** The name as defined, not as typed */
  name: string;
  /** What follows the colon, also when the operator does not accept it; null when nothing does */
  value: SyntaxNode | null;
  problem: OperatorProblem | null;
};

export type SyntaxNode =
  | ValueSyntax
  | OperatorSyntax
  | (Span & { type: "and"; terms: SyntaxNode[] })
  | (Span & { type: "or"; terms: SyntaxNode[] })
  | (Span & { type: "not"; term: SyntaxNode })
  /** `(…)`; `term` is null for a group with nothing in it */
  | (Span & { type: "group"; term: SyntaxNode | null })
  /**
   * `[name]`, `[name:value]` or `[name::value]`, both trimmed and `value` without its quotes. `value` is null without a
   * colon; `[]` has an empty name and no value
   */
  | (Span & { type: "bracket"; name: string; value: string | null });

/** Reads the text of a query; null when it has no terms */
export type QueryParser = (text: string) => SyntaxNode | null;
