// What the operators do for each combination of types
import { Temporal } from "temporal-polyfill";
import type { ArithmeticOperator, BinaryOperator, ComparisonOperator, UnaryOperator } from "#expression-parser/nodes/index";
import { addDurations, compareDurations, divideDurations, durationsEqual, isZero, scaleDuration } from "./duration";
import { typeName, ValueError, type DateValue, type ExpressionValue, type TypedValue } from "./values";

/** A date without its time zone; a date without a time is its midnight */
const unzoned = (d: DateValue): Temporal.PlainDateTime => (d instanceof Temporal.PlainDateTime ? d : d.toPlainDateTime());

/** A date without a time only gets one when the duration has hours or shorter units */
function addToDate(date: DateValue, duration: Temporal.Duration): DateValue {
  const { hours, minutes, seconds, milliseconds, microseconds, nanoseconds } = duration;
  if (date instanceof Temporal.PlainDate && (hours || minutes || seconds || milliseconds || microseconds || nanoseconds)) return date.toPlainDateTime().add(duration);
  return date.add(duration);
}

/** The time from `b` to `a` in days and shorter units */
function subtractDates(a: DateValue, b: DateValue): Temporal.Duration {
  if (a instanceof Temporal.ZonedDateTime && b instanceof Temporal.ZonedDateTime) return b.withTimeZone(a.timeZoneId).until(a, { largestUnit: "day" });
  return unzoned(b).until(unzoned(a), { largestUnit: "day" });
}

function replaceTime(date: DateValue, time: Temporal.PlainTime): DateValue {
  return date instanceof Temporal.PlainDate ? date.toPlainDateTime(time) : date.withPlainTime(time);
}

function divideNumbers(a: number, b: number): number {
  if (b === 0) throw new ValueError("Division by zero.");
  return a / b;
}

type Types = `${TypedValue["type"]} ${ArithmeticOperator} ${TypedValue["type"]}`;

/** The result of an arithmetic operator; null when the two types have none */
function calculate(operator: ArithmeticOperator, left: TypedValue, right: TypedValue): ExpressionValue | null {
  const [a, b] = [left.value, right.value];
  switch (`${left.type} ${operator} ${right.type}` as Types) {
    case "number + number":
      return (a as number) + (b as number);
    case "number - number":
      return (a as number) - (b as number);
    case "number * number":
      return (a as number) * (b as number);
    case "number / number":
      return divideNumbers(a as number, b as number);
    case "number ** number":
      return (a as number) ** (b as number);

    case "date + duration":
      return addToDate(a as DateValue, b as Temporal.Duration);
    case "duration + date":
      return addToDate(b as DateValue, a as Temporal.Duration);
    case "date - duration":
      return addToDate(a as DateValue, (b as Temporal.Duration).negated());
    case "date - date":
      return subtractDates(a as DateValue, b as DateValue);
    case "date ~ time":
      return replaceTime(a as DateValue, b as Temporal.PlainTime);

    case "time + duration":
      return (a as Temporal.PlainTime).add(b as Temporal.Duration);
    case "duration + time":
      return (b as Temporal.PlainTime).add(a as Temporal.Duration);
    case "time - duration":
      return (a as Temporal.PlainTime).subtract(b as Temporal.Duration);
    case "time - time":
      return (b as Temporal.PlainTime).until(a as Temporal.PlainTime);

    case "duration + duration":
      return addDurations(a as Temporal.Duration, b as Temporal.Duration);
    case "duration - duration":
      return addDurations(a as Temporal.Duration, (b as Temporal.Duration).negated());
    case "number * duration":
      return scaleDuration(b as Temporal.Duration, a as number);
    case "duration * number":
      return scaleDuration(a as Temporal.Duration, b as number);
    case "duration / number":
      if (b === 0) throw new ValueError("Division by zero.");
      return scaleDuration(a as Temporal.Duration, b as number, true);
    case "duration / duration":
      if (isZero(b as Temporal.Duration)) throw new ValueError("Division by zero.");
      return divideDurations(a as Temporal.Duration, b as Temporal.Duration);
  }
  return null;
}

/** Negative, 0 or positive like a sort function; null when values of these types have no order */
function order(left: TypedValue, right: TypedValue): number | null {
  if (left.type === "number" && right.type === "number") return left.value - right.value;
  if (left.type === "time" && right.type === "time") return Temporal.PlainTime.compare(left.value, right.value);
  if (left.type === "duration" && right.type === "duration") return compareDurations(left.value, right.value);
  if (left.type === "date" && right.type === "date") {
    const [a, b] = [left.value, right.value];
    if (a instanceof Temporal.ZonedDateTime && b instanceof Temporal.ZonedDateTime) return Temporal.ZonedDateTime.compare(a, b);
    return Temporal.PlainDateTime.compare(unzoned(a), unzoned(b));
  }
  return null;
}

/** The result of a comparison; null when values of these types can't be compared this way */
function compare(operator: ComparisonOperator, left: TypedValue, right: TypedValue): boolean | null {
  if (operator === "=" || operator === "!=") {
    if (left.type !== right.type) return null;
    const equal = left.type === "duration" && right.type === "duration" ? durationsEqual(left.value, right.value) : (order(left, right) ?? (left.value === right.value ? 0 : 1)) === 0;
    return equal === (operator === "=");
  }
  const n = order(left, right);
  if (n === null) return null;
  switch (operator) {
    case "<":
      return n < 0;
    case ">":
      return n > 0;
    case "<=":
      return n <= 0;
    case ">=":
      return n >= 0;
  }
}

const isComparison = (operator: BinaryOperator): operator is ComparisonOperator => ["=", "!=", "<", ">", "<=", ">="].includes(operator);

const VERBS: Record<ArithmeticOperator, (a: string, b: string) => string> = {
  "+": (a, b) => `Can't add ${a} and ${b}.`,
  "-": (a, b) => `Can't subtract ${b} from ${a}.`,
  "*": (a, b) => `Can't multiply ${a} by ${b}.`,
  "/": (a, b) => `Can't divide ${a} by ${b}.`,
  "**": (a, b) => `Can't raise ${a} to the power of ${b}; "**" only works with numbers.`,
  "~": (a, b) => `Can't replace the time of ${a} with ${b}; "~" needs a date before it and a time after it.`,
};

// @tg: implements:: [[openspec:template-expressions#Arithmetic with dates, times and durations]]
// @tg: implements:: [[openspec:template-expressions#Comparisons]]
export function applyBinary(operator: BinaryOperator, left: TypedValue, right: TypedValue): ExpressionValue {
  if (isComparison(operator)) {
    const result = compare(operator, left, right);
    if (result !== null) return result;
    if (left.type === right.type) throw new ValueError(`"${operator}" doesn't work between ${typeName(left.type)} and ${typeName(right.type)}; only "=" and "!=" do.`);
    throw new ValueError(`Can't compare ${typeName(left.type)} with ${typeName(right.type)}.`);
  }
  const result = calculate(operator, left, right);
  if (result !== null) return result;
  let message = VERBS[operator](typeName(left.type), typeName(right.type));
  // The likely mistake in `date + 5`
  const other = left.type === "number" ? right.type : right.type === "number" ? left.type : null;
  if ((operator === "+" || operator === "-") && other && ["date", "time", "duration"].includes(other)) message += ` Give the number a unit, such as ${other === "date" ? "5d" : "5m"}.`;
  throw new ValueError(message);
}

export function applyUnary(operator: UnaryOperator, operand: TypedValue): ExpressionValue {
  if (operator === "!") {
    if (operand.type === "boolean") return !operand.value;
    throw new ValueError(`"!" needs true or false, not ${typeName(operand.type)}.`);
  }
  if (operand.type === "number") return 0 - operand.value;
  if (operand.type === "duration") return operand.value.negated();
  throw new ValueError(`"-" needs a number or a duration after it, not ${typeName(operand.type)}.`);
}
