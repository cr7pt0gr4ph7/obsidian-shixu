// Evaluating the expression of a template placeholder `{{…}}` with the plugin's settings
import { moment as obsidianMoment } from "obsidian";
import { createFields, evaluateExpression, parseExpression, type DateValue, type ExpressionValue } from "quiet-tasks-expression-parser";
import type { QxSettings } from "../settings";

/** Obsidian's Moment.js, which its type declarations give as a namespace */
const moment = obsidianMoment as unknown as { parseZone(input: string): { format(format: string): string } };

/** A date in a Moment.js format, with names in Obsidian's language; a date with a time zone keeps its own time */
// @tg: implements:: [[openspec:template-expressions#Formats]] {confidence: partial, note: "Moment.js formats"}
const formatDate = (date: DateValue, format: string): string => moment.parseZone(date.toString().replace(/\[.*$/, "")).format(format);

/**
 * The value of `expression`, the text between the braces: a text when it ends with a format (`date:D MMM`). `fields` are
 * the only values it can use, by their names; characters that expressions use otherwise can be written as `_`. Throws an
 * `ExpressionError` with a message for the user.
 */
// @tg: implements:: [[openspec:settings#Week start setting]]
export function evaluateTemplateExpression(expression: string, fields: Iterable<readonly [name: string, value: unknown]>, settings: Pick<QxSettings, "weekStartsOn">): ExpressionValue {
  return evaluateExpression(parseExpression(expression), { fields: createFields(fields) }, { weekStartsOn: settings.weekStartsOn, formatDate });
}
