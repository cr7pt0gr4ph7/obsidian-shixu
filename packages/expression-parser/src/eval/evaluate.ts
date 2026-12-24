// Evaluating a syntax tree
import { ExpressionError } from "#expression-parser/errors";
import type { ExpressionNode } from "#expression-parser/nodes/index";
import { durationFromParts } from "./duration";
import type { ExpressionContext } from "./fields";
import { applyFormat } from "./format";
import { FUNCTIONS, type EvaluationOptions } from "./functions";
import { applyBinary, applyUnary } from "./operators";
import { typed, ValueError, type ExpressionValue, type TypedValue } from "./values";

const fail = (message: string, { start, end }: ExpressionNode): never => {
  throw new ExpressionError(message, "evaluation", start, end);
};

/** Runs a calculation for `node`, whose errors get the node's position */
function calculate(node: ExpressionNode, run: () => ExpressionValue): TypedValue {
  let value: ExpressionValue;
  try {
    value = run();
  } catch (e) {
    if (e instanceof ValueError) return fail(e.message, node);
    // Temporal's and BigInt's error for results that they cannot hold
    if (e instanceof RangeError) return fail("The result is outside the range of dates and durations.", node);
    throw e;
  }
  return typed(value) ?? fail(Number.isNaN(value) ? "This calculation has no result." : "The result is too large.", node);
}

function readField(node: ExpressionNode & { type: "field" }, context: ExpressionContext): TypedValue {
  const value = context.fields.get(node.name);
  if (value === undefined) return fail(`There is no field "${node.name}".`, node);
  if (value === null) return fail(`The field "${node.name}" is empty.`, node);
  return typed(value) ?? fail(`The field "${node.name}" has a value that expressions can't use.`, node);
}

function evaluateNode(node: ExpressionNode, context: ExpressionContext, options: EvaluationOptions): TypedValue {
  switch (node.type) {
    case "number":
    case "string":
    case "boolean":
      return typed(node.value)!;
    case "duration":
      return calculate(node, () => durationFromParts(node.parts));
    case "field":
      return readField(node, context);
    case "unary": {
      const operand = evaluateNode(node.operand, context, options);
      return calculate(node, () => applyUnary(node.operator, operand));
    }
    case "binary": {
      const left = evaluateNode(node.left, context, options);
      const right = evaluateNode(node.right, context, options);
      return calculate(node, () => applyBinary(node.operator, left, right));
    }
    case "call": {
      const args = node.args.map((arg) => evaluateNode(arg, context, options));
      return calculate(node, () => FUNCTIONS[node.name](args, options));
    }
    case "format": {
      const value = evaluateNode(node.value, context, options);
      return calculate(node, () => applyFormat(value, node.format, options));
    }
  }
}

/**
 * The value of an expression with the given fields. It depends on nothing but the arguments and changes nothing: the
 * current date is a field like any other. Throws an `ExpressionError` when there is no value.
 */
// @tg: implements:: [[openspec:template-expressions#Evaluation without side effects]]
// @tg: implements:: [[openspec:template-expressions#Fields as the only input]]
// @tg: implements:: [[openspec:template-expressions#Error messages]] {confidence: partial, note: "evaluation errors"}
export function evaluateExpression(node: ExpressionNode, context: ExpressionContext, options: EvaluationOptions = {}): ExpressionValue {
  return evaluateNode(node, context, options).value;
}
