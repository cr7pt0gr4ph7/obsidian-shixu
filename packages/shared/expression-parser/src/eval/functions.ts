// What the functions do. Their names and parameters are in `nodes/functions.ts`
import { Temporal } from "temporal-polyfill";
import type { FunctionName } from "#expression-parser/nodes/index";
import { divideDurations, isZero, scaleDuration } from "./duration";
import { typeName, ValueError, type DateValue, type ExpressionValue, type TypedValue } from "./values";
import { WEEKDAYS, type Weekday } from "./weekdays";

export interface EvaluationOptions {
  /** The first day of the week for `startofweek` and `endofweek`; Monday by default */
  weekStartsOn?: Weekday;
  /**
   * Writes a date in a format such as `D MMM YYYY`. What formats look like and the language of names are up to the
   * caller; the function must not have side effects. Without it, expressions with a format have no value.
   */
  formatDate?: (date: DateValue, format: string) => string;
}

type Implementation = (args: TypedValue[], options: EvaluationOptions) => ExpressionValue;

/**
 * A quotient without the error of its division, as `0.3 / 0.1` is 2.9999999999999996: a number next to a whole or a
 * half one is taken for it
 */
function snap(n: number): number {
  const halves = Math.round(n * 2);
  return Math.abs(n * 2 - halves) <= Math.abs(n) * 4 * Number.EPSILON ? halves / 2 : n;
}

/** Halves are rounded away from zero, for negative numbers too */
const roundHalfAway = (n: number) => Math.sign(n) * Math.floor(Math.abs(n) + 0.5);

/** `count * step` without the error of the multiplication: 3 * 0.1 is 0.3 */
function multiple(count: number, step: number): number {
  const [digits, exponent = "0"] = String(step).split("e");
  const decimals = (digits.split(".")[1]?.length ?? 0) - Number(exponent);
  return decimals > 0 && decimals <= 100 ? Number((count * step).toFixed(decimals)) : count * step;
}

/** A function that rounds to a multiple of its second argument, which numbers can leave out */
// @tg: implements:: [[openspec:template-expressions#Rounding functions]]
function rounding(name: "round" | "floor" | "ceil", toWhole: (n: number) => number): Implementation {
  // + 0 turns -0 into 0
  const whole = (n: number) => toWhole(snap(n)) + 0;
  return ([value, precision]) => {
    if (value.type !== "number" && value.type !== "duration") throw new ValueError(`${name}() needs a number or a duration, not ${typeName(value.type)}.`);
    if (!precision) {
      if (value.type === "number") return whole(value.value);
      throw new ValueError(`${name}() needs a precision for a duration, such as ${name}(duration, 1h).`);
    }
    const checkPositive = (positive: boolean) => {
      if (!positive) throw new ValueError(`The precision of ${name}() must be greater than zero.`);
    };
    if (value.type === "number" && precision.type === "number") {
      checkPositive(precision.value > 0);
      return multiple(whole(value.value / precision.value), precision.value) + 0;
    }
    if (value.type === "duration" && precision.type === "duration") {
      checkPositive(precision.value.sign > 0);
      if (isZero(value.value)) return value.value;
      return scaleDuration(precision.value, whole(divideDurations(value.value, precision.value)));
    }
    throw new ValueError(`The value and the precision of ${name}() must have the same type, but they are ${typeName(value.type)} and ${typeName(precision.type)}.`);
  };
}

/** The first or last day of a period around a date. With a time, the result is the first or last moment of that day */
// @tg: implements:: [[openspec:template-expressions#Start and end functions]]
function boundary(name: FunctionName, side: "start" | "end", day: <T extends DateValue>(date: T, options: EvaluationOptions) => DateValue): Implementation {
  return ([date], options) => {
    if (date.type !== "date") throw new ValueError(`${name}() needs a date, not ${typeName(date.type)}.`);
    const result = day(date.value, options);
    if (result instanceof Temporal.PlainDate) return result;
    const midnight = (d: Temporal.PlainDateTime | Temporal.ZonedDateTime) => (d instanceof Temporal.ZonedDateTime ? d.startOfDay() : d.withPlainTime());
    return side === "start" ? midnight(result) : midnight(result.add({ days: 1 })).subtract({ nanoseconds: 1 });
  };
}

/** How many days a date is after the first day of its week */
function dayInWeek(date: DateValue, { weekStartsOn = "monday" }: EvaluationOptions): number {
  return (date.dayOfWeek - 1 - WEEKDAYS.indexOf(weekStartsOn) + 7) % 7;
}

export const FUNCTIONS: Record<FunctionName, Implementation> = {
  round: rounding("round", roundHalfAway),
  floor: rounding("floor", Math.floor),
  ceil: rounding("ceil", Math.ceil),
  startofweek: boundary("startofweek", "start", (d, options) => d.subtract({ days: dayInWeek(d, options) })),
  endofweek: boundary("endofweek", "end", (d, options) => d.add({ days: 6 - dayInWeek(d, options) })),
  startofmonth: boundary("startofmonth", "start", (d) => d.with({ day: 1 })),
  endofmonth: boundary("endofmonth", "end", (d) => d.with({ day: d.daysInMonth })),
  startofyear: boundary("startofyear", "start", (d) => d.with({ month: 1, day: 1 })),
  // A day after the last one of the month becomes the last one
  endofyear: boundary("endofyear", "end", (d) => d.with({ month: d.monthsInYear, day: 31 })),
};
