// The one error that reading and evaluating an expression report

/** What went wrong in an expression, in a sentence for its author, and where */
export class ExpressionError extends Error {
  override readonly name = "ExpressionError";

  constructor(
    message: string,
    /** `syntax`: the text cannot be read; `evaluation`: it can, but has no value with the given fields */
    readonly kind: "syntax" | "evaluation",
    /** Position of the first character concerned */
    readonly start: number,
    /** Position after the last character concerned; equal to `start` at the end of the text */
    readonly end: number,
  ) {
    super(message);
  }
}
