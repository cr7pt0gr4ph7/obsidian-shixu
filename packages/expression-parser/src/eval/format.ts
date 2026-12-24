// The format after an expression: `date:D MMM`
import { Temporal } from "temporal-polyfill";
import type { EvaluationOptions } from "./functions";
import { typeName, ValueError, type TypedValue } from "./values";

/** Two days without a common year, quarter, month, week, weekday or day of the month */
const DAYS = [Temporal.PlainDate.from("2001-01-01"), Temporal.PlainDate.from("2022-11-13")];

/**
 * The text of a date or time in a format. A time has no date, so it is written with two different days: when the texts
 * differ, the format asks for parts of a date.
 */
// @tg: implements:: [[openspec:template-expressions#Formats]] {confidence: partial, note: "writing the value"}
export function applyFormat(value: TypedValue, format: string, { formatDate }: EvaluationOptions): string {
  if (value.type !== "date" && value.type !== "time") throw new ValueError(`A format after ":" needs a date or a time before it, not ${typeName(value.type)}.`);
  if (!formatDate) throw new ValueError("Formats can't be used here.");
  if (value.type === "date") return formatDate(value.value, format);
  const [text, other] = DAYS.map((day) => formatDate(day.toPlainDateTime(value.value), format));
  if (text !== other) throw new ValueError(`The format "${format}" contains parts of a date, but the value is a time. Use only parts of a time, such as HH:mm.`);
  return text;
}
