// The fields that an expression asks for
import type { ExpressionNode } from "./nodes";

/** The names of all fields in an expression, as written, known without evaluating it */
// @tg: implements:: [[openspec:template-expressions#Fields as the only input]] {confidence: partial, note: "names without evaluating"}
export function fieldNames(node: ExpressionNode): Set<string> {
  switch (node.type) {
    case "field":
      return new Set([node.name]);
    case "unary":
      return fieldNames(node.operand);
    case "binary":
      return new Set([...fieldNames(node.left), ...fieldNames(node.right)]);
    case "call":
      return new Set(node.args.flatMap((arg) => [...fieldNames(arg)]));
    case "format":
      return fieldNames(node.value);
    default:
      return new Set();
  }
}
