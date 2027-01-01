// Calculating with durations without a date to start from. A duration has two parts that cannot be converted into each
// other, as months vary in length: its years and months, and everything from weeks down, where a day has 24 hours
import { Temporal } from "temporal-polyfill";
import type { DurationPart } from "#expression-parser/nodes/index";
import { ValueError } from "./values";

const ZERO = BigInt(0);
const TEN = BigInt(10);

/** The units of the second part with their nanoseconds, largest first */
const UNITS = [
  ["weeks", BigInt(604_800_000_000_000)],
  ["days", BigInt(86_400_000_000_000)],
  ["hours", BigInt(3_600_000_000_000)],
  ["minutes", BigInt(60_000_000_000)],
  ["seconds", BigInt(1_000_000_000)],
  ["milliseconds", BigInt(1_000_000)],
  ["microseconds", BigInt(1_000)],
  ["nanoseconds", BigInt(1)],
] as const;
const unitIndex = (name: string) => UNITS.findIndex(([unit]) => unit === name);

interface Split {
  months: number;
  nanoseconds: bigint;
  /** Whether the result is written with years, `1y6M` instead of `18M` */
  years: boolean;
  /** Index of the largest of `UNITS` the result is written with: `90m` stays 90 minutes, `1h + 30m` is `1h30m` */
  largest: number;
}

function split(d: Temporal.Duration): Split {
  const used = UNITS.findIndex(([unit]) => d[unit] !== 0);
  return {
    months: d.years * 12 + d.months,
    nanoseconds: UNITS.reduce((sum, [unit, size]) => sum + BigInt(d[unit]) * size, ZERO),
    years: d.years !== 0,
    largest: used < 0 ? UNITS.length - 1 : used,
  };
}

function join({ months, nanoseconds, years, largest }: Split): Temporal.Duration {
  if ((months < 0 && nanoseconds > ZERO) || (months > 0 && nanoseconds < ZERO))
    throw new ValueError("Months vary in length, so days or shorter units can't be taken from months or years. Add them to a date one after the other, such as date + 1M - 1d.");
  const fields: Temporal.DurationLikeObject = years ? { years: Math.trunc(months / 12), months: months % 12 } : { months };
  let rest = nanoseconds;
  for (const [unit, size] of UNITS.slice(largest)) {
    fields[unit] = Number(rest / size);
    rest %= size;
  }
  return Temporal.Duration.from(fields);
}

/** A number as an exact fraction of its decimal notation, so that `1.1h` is 66 minutes and not a nanosecond off */
function fraction(n: number): [numerator: bigint, denominator: bigint] {
  const [digits, exponent = "0"] = String(n).split("e");
  const [whole, decimals = ""] = digits.split(".");
  const power = Number(exponent) - decimals.length;
  const numerator = BigInt(whole + decimals);
  const scale = (p: number) => BigInt("1" + "0".repeat(p));
  return power >= 0 ? [numerator * scale(power), BigInt(1)] : [numerator, scale(-power)];
}

/** `a / b` rounded to the nearest whole number */
function divideRounded(a: bigint, b: bigint): bigint {
  const tenths = (a * TEN) / b;
  const half = BigInt(tenths < ZERO ? -5 : 5);
  return (tenths + half) / TEN;
}

function wholeMonths(months: number): number {
  const whole = Math.round(months);
  if (Math.abs(months - whole) > 1e-9 * Math.max(1, Math.abs(months)))
    throw new ValueError("This gives a fraction of a month, which has no fixed length. Use weeks or days instead.");
  // Not -0
  return whole || 0;
}

/** The value of a literal such as `1h30m` or `1.5 days` */
// @tg: implements:: [[decisions#Durations in expressions have two parts]]
export function durationFromParts(parts: readonly DurationPart[]): Temporal.Duration {
  let months = 0;
  let nanoseconds = ZERO;
  let largest = UNITS.length - 1;
  for (const { amount, unit } of parts) {
    if (unit === "year") months += amount * 12;
    else if (unit === "month") months += amount;
    else {
      const index = unitIndex(`${unit}s`);
      const [numerator, denominator] = fraction(amount);
      nanoseconds += divideRounded(UNITS[index][1] * numerator, denominator);
      largest = Math.min(largest, index);
    }
  }
  return join({ months: wholeMonths(months), nanoseconds, years: parts.some((p) => p.unit === "year"), largest });
}

export function addDurations(a: Temporal.Duration, b: Temporal.Duration): Temporal.Duration {
  const [x, y] = [split(a), split(b)];
  return join({
    months: x.months + y.months,
    nanoseconds: x.nanoseconds + y.nanoseconds,
    years: x.years || y.years,
    largest: Math.min(x.largest, y.largest),
  });
}

/** `d * n`, or `d / n` with `divide` */
export function scaleDuration(d: Temporal.Duration, n: number, divide = false): Temporal.Duration {
  const x = split(d);
  let [numerator, denominator] = fraction(n);
  if (divide) [numerator, denominator] = [denominator, numerator];
  return join({
    ...x,
    months: wholeMonths(divide ? x.months / n : x.months * n),
    nanoseconds: divideRounded(x.nanoseconds * numerator, denominator),
  });
}

export const isZero = (d: Temporal.Duration): boolean => d.sign === 0;

/** `a / b` as a number: how often `b` fits into `a` */
export function divideDurations(a: Temporal.Duration, b: Temporal.Duration): number {
  const [x, y] = [split(a), split(b)];
  if (y.nanoseconds === ZERO && x.nanoseconds === ZERO) return x.months / y.months;
  if (y.months === 0 && x.months === 0) return Number(x.nanoseconds) / Number(y.nanoseconds);
  throw new ValueError("Years and months can't be divided by weeks, days or shorter units, or the other way round, because months vary in length.");
}

/** Whether two durations are the same length wherever they start: `1h` and `60m`, but not `1M` and `30d` */
export function durationsEqual(a: Temporal.Duration, b: Temporal.Duration): boolean {
  const [x, y] = [split(a), split(b)];
  return x.months === y.months && x.nanoseconds === y.nanoseconds;
}

/** Negative, 0 or positive like a sort function; refuses durations whose order depends on the months they fall into */
export function compareDurations(a: Temporal.Duration, b: Temporal.Duration): number {
  const [x, y] = [split(a), split(b)];
  const months = x.months - y.months;
  const days = Number(x.nanoseconds - y.nanoseconds) / Number(UNITS[unitIndex("days")][1]);
  if (months === 0) return days;
  // The fewest and most days that this many months can have
  const years = Math.trunc(Math.abs(months) / 12);
  const rest = Math.abs(months) % 12;
  const bounds = [years * 365 + rest * 28, years * 366 + rest * 31].map((n) => n * Math.sign(months) + days);
  if (bounds.every((n) => n > 0)) return 1;
  if (bounds.every((n) => n < 0)) return -1;
  throw new ValueError("Which of these durations is longer depends on the date, because months and years vary in length.");
}
