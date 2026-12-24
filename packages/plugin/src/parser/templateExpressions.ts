// Evaluating the expression of a template placeholder `{{…}}` with the plugin's settings
import { createFields, evaluateExpression, parseExpression, type ExpressionValue } from "quiet-tasks-expression-parser";
import type { QxSettings } from "../settings";

/**
 * The value of `expression`, the text between the braces. `fields` are the only values it can use, by their names;
 * characters that expressions use otherwise can be written as `_`. Throws an `ExpressionError` with a message for the
 * user.
 */
// @tg: implements:: [[openspec:settings#Week start setting]]
export function evaluateTemplateExpression(expression: string, fields: Iterable<readonly [name: string, value: unknown]>, settings: Pick<QxSettings, "weekStartsOn">): ExpressionValue {
  return evaluateExpression(parseExpression(expression), { fields: createFields(fields) }, { weekStartsOn: settings.weekStartsOn });
}
