// The values of expressions, their types and the names of these types in messages
import { Temporal } from "temporal-polyfill";

export type DateValue = Temporal.PlainDate | Temporal.PlainDateTime | Temporal.ZonedDateTime;
export type ExpressionValue = number | string | boolean | DateValue | Temporal.PlainTime | Temporal.Duration;

/** A value with its type, so that the types of two operands can be looked at together */
export type TypedValue =
  | { type: "number"; value: number }
  | { type: "string"; value: string }
  | { type: "boolean"; value: boolean }
  | { type: "date"; value: DateValue }
  | { type: "time"; value: Temporal.PlainTime }
  | { type: "duration"; value: Temporal.Duration };
export type ValueType = TypedValue["type"];

/** What is wrong with a value or a calculation; the evaluator adds the position */
export class ValueError extends Error {}

const TYPE_NAMES: Record<ValueType, string> = {
  number: "a number",
  string: "a text",
  boolean: "true or false",
  date: "a date",
  time: "a time",
  duration: "a duration",
};
export const typeName = (type: ValueType): string => TYPE_NAMES[type];

/**
 * The type of a value from outside; null when expressions have no such type. Temporal values are told by their tag and
 * not only by their class: values of another implementation (the engine's own or a second copy of the polyfill) are
 * taken over into this one, as an implementation's methods refuse the values of another.
 */
export function typed(value: unknown): TypedValue | null {
  switch (typeof value) {
    case "number":
      return Number.isFinite(value) ? { type: "number", value } : null;
    case "string":
      return { type: "string", value };
    case "boolean":
      return { type: "boolean", value };
    case "object":
      break;
    default:
      return null;
  }
  const own = <T>(type: { new (...args: never[]): T; from(text: string): T }): T => (value instanceof type ? value : type.from(String(value)));
  switch (Object.prototype.toString.call(value)) {
    case "[object Temporal.PlainDate]":
      return { type: "date", value: own(Temporal.PlainDate) };
    case "[object Temporal.PlainDateTime]":
      return { type: "date", value: own(Temporal.PlainDateTime) };
    case "[object Temporal.ZonedDateTime]":
      return { type: "date", value: own(Temporal.ZonedDateTime) };
    case "[object Temporal.PlainTime]":
      return { type: "time", value: own(Temporal.PlainTime) };
    case "[object Temporal.Duration]":
      return { type: "duration", value: own(Temporal.Duration) };
  }
  return null;
}
