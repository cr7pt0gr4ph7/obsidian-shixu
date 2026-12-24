// Placeholders of templates: expressions in double braces (`📅 {{date+3d}}`, `{{date:D MMM}}`, `{{title}}`), replaced
// by their values when a template is used
import { ExpressionError, fieldNames, parseExpression, Temporal, type ExpressionValue } from "@quiet-tasks/expression-parser";
import { tr } from "@quiet-tasks/i18n";
import type { QxSettings } from "#obsidian-plugin/settings/index";
import { addDays, diffDays, fmtDate, parseDate } from "@quiet-tasks/utilities/dates";
import { PLACEHOLDER_RE } from "@quiet-tasks/task-parser/text/placeholders";
import { evaluateTemplateExpression } from "./templateExpressions";

/** The date placeholder the plugin writes for an offset in days: `{{date}}`, `{{date+3d}}`, `{{date-14d}}` */
// @tg: implements:: [[openspec:templates#Date placeholders]]
export function datePlaceholder(offset: number): string {
  if (!offset) return "{{date}}";
  return `{{date${offset > 0 ? "+" : "-"}${Math.abs(offset)}d}}`;
}

/** `day` plus `offset` days, as `YYYY-MM-DD` */
function shiftDay(day: string, offset: number): string {
  const d = parseDate(day);
  return d ? fmtDate(addDays(d, offset)) : day;
}

/** The offset of `date` from `anchor`, as a date placeholder */
export function relativeDate(anchor: string, date: string): string {
  return datePlaceholder(diffDays(anchor, date));
}

/** What the placeholders of a template are filled in with */
export interface FillValues {
  /** The template's day, `YYYY-MM-DD`: the field `date` */
  day: string;
  /** The name of the list the template is used for, without its folders: the field `title` */
  title: string;
  /** The current time, the field `time` (default: now) */
  now?: Date;
  /** The first day of the week for `startofweek` and `endofweek` */
  weekStartsOn: QxSettings["weekStartsOn"];
  /** Told of each placeholder that has no value and so stays as written, with a sentence that says why */
  onProblem?: (placeholder: string, message: string) => void;
}

/** A value of a type that its place does not take */
class WrongValue extends Error {}

/** The text between the braces */
const inside = (placeholder: string) => placeholder.trim().slice(2, -2);

/** The value of a placeholder as `read` takes it; null when it has none, after telling `onProblem` why */
function valueOf<T>(placeholder: string, { day, title, now = new Date(), weekStartsOn, onProblem }: FillValues, read: (value: ExpressionValue) => T): T | null {
  const fields = [
    ["date", parseDate(day) ? Temporal.PlainDate.from(day) : undefined],
    ["time", Temporal.PlainTime.from({ hour: now.getHours(), minute: now.getMinutes(), second: now.getSeconds() })],
    ["title", title],
  ] as const;
  try {
    return read(evaluateTemplateExpression(inside(placeholder), fields, { weekStartsOn }));
  } catch (e) {
    if (!(e instanceof ExpressionError || e instanceof WrongValue)) throw e;
    onProblem?.(placeholder, e.message);
    return null;
  }
}

const DURATION_UNITS = [["years", "y"], ["months", "M"], ["weeks", "w"], ["days", "d"], ["hours", "h"], ["minutes", "m"], ["seconds", "s"]] as const;

/** A value as it is written in text without a format */
// @tg: implements:: [[openspec:templates#Text placeholders]]
function textOf(value: ExpressionValue): string {
  // Not the digits by which a calculation with decimals is off, as in 0.1 + 0.2
  if (typeof value === "number") return String(Number(value.toPrecision(15)));
  if (typeof value !== "object" || value instanceof Temporal.PlainDate) return String(value);
  if (value instanceof Temporal.PlainTime) return value.toString().slice(0, 5);
  if (value instanceof Temporal.Duration) {
    const parts = DURATION_UNITS.filter(([unit]) => value[unit]).map(([unit, letter]) => `${Math.abs(value[unit])}${letter}`);
    return (value.sign < 0 ? "-" : "") + (parts.join(" ") || "0m");
  }
  return `${value.toPlainDate().toString()} ${value.toPlainTime().toString().slice(0, 5)}`;
}

/** `text` with every placeholder replaced by the value of its expression. One without a value stays as written */
// @tg: implements:: [[openspec:templates#Text placeholders]]
// @tg: implements:: [[openspec:templates#Placeholders without a value]]
export function fillPlaceholders(text: string, values: FillValues): string {
  return text.replace(PLACEHOLDER_RE, (whole) => valueOf(whole, values, textOf) ?? whole);
}

/** The date `YYYY-MM-DD` that a placeholder in place of a date stands for, or null when it gives no date */
// @tg: implements:: [[openspec:templates#Date placeholders]]
export function placeholderDate(placeholder: string, values: FillValues): string | null {
  return valueOf(placeholder, values, (value) => {
    if (value instanceof Temporal.PlainDateTime) throw new WrongValue(tr("templates.dateWithTime"));
    if (!(value instanceof Temporal.PlainDate) || value.year < 0 || value.year > 9999) throw new WrongValue(tr("templates.noDate"));
    return value.toString();
  });
}

/** The time `HH:mm` that a placeholder in place of a time stands for, or null when it gives no time */
// @tg: implements:: [[openspec:templates#Time placeholders]]
export function placeholderTime(placeholder: string, values: FillValues): string | null {
  return valueOf(placeholder, values, (value) => {
    if (value instanceof Temporal.PlainTime || value instanceof Temporal.PlainDateTime) return value.toString({ smallestUnit: "minute" }).slice(-5);
    throw new WrongValue(tr("templates.noTime"));
  });
}

/** Whether an expression uses the template's day */
function usesDate(placeholder: string): boolean {
  try {
    return [...fieldNames(parseExpression(inside(placeholder)))].some((name) => name.toLowerCase() === "date");
  } catch (e) {
    if (e instanceof ExpressionError) return false;
    throw e;
  }
}

/** Whether `text` holds a placeholder that depends on the template's day (as a value or in text) */
export function hasDatePlaceholder(text: string): boolean {
  return (text.match(PLACEHOLDER_RE) ?? []).some(usesDate);
}

/**
 * The template's day from which `placeholder` gives the date `given`: `given` minus 3 days for `{{date+3d}}`. Of several
 * such days (`{{endofmonth(date)}}`) today, or else the one nearest to `given`; when there is none, the day nearest to it that gives the
 * next date before or after it. `given` itself when the placeholder does not depend on the day.
 */
// @tg: implements:: [[openspec:templates#The template's day]]
// @tg: implements:: [[decisions#The template's day is the task's date]]
export function dayThatGives(placeholder: string | undefined, given: string, values: Omit<FillValues, "day" | "onProblem">): string {
  if (!placeholder || !usesDate(placeholder)) return given;
  const now = fmtDate(values.now ?? new Date());
  if (placeholderDate(placeholder, { ...values, day: now, onProblem: undefined }) === given) return now;
  /** The date for the day `n` days after `given`, as days after `given` */
  const dateAt = (n: number): number | null => {
    const date = placeholderDate(placeholder, { ...values, day: shiftDay(given, n), onProblem: undefined });
    return date && diffDays(given, date);
  };
  const offset = dateAt(0);
  if (offset === null) return given;
  // A later day never gives an earlier date, so the days are found by halving a range. No period is longer than a year
  const range = Math.abs(offset) + 800;
  /** The first day that gives `date` or a later one */
  const firstWith = (date: number): number => {
    let [low, high] = [-range, range];
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if ((dateAt(middle) ?? -Infinity) >= date) high = middle;
      else low = middle + 1;
    }
    return low;
  };
  const first = firstWith(0);
  const date = dateAt(first) === 0 || first <= 0 ? dateAt(first) : dateAt(first - 1);
  if (date === null) return given;
  return shiftDay(given, Math.min(Math.max(0, firstWith(date)), firstWith(date + 1) - 1));
}
