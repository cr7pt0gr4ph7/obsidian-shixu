// Unit tests for evaluating expressions
import { describe, expect, it, vi } from "vitest";
import { createFields, evaluateExpression, ExpressionError, parseExpression, Temporal, toFieldName, type EvaluationOptions, type ExpressionContext } from "#expression-parser/index";

const { PlainDate, PlainDateTime, PlainTime, ZonedDateTime, Duration } = Temporal;
const FIELDS: Record<string, unknown> = {
  date: PlainDate.from("2026-12-24"), // a Thursday
  due: PlainDate.from("2026-12-31"),
  time: PlainTime.from("09:30"),
  start: PlainDateTime.from("2026-12-24T22:00"),
  berlin: ZonedDateTime.from("2026-12-24T12:00[Europe/Berlin]"),
  tokyo: ZonedDateTime.from("2026-12-24T12:00[Asia/Tokyo]"),
  estimate: Duration.from("PT1H40M"),
  count: 3,
  name: "Trip",
  done: false,
  empty: null,
  nan: NaN,
  jsdate: new Date(0),
};
const context = (fields = FIELDS): ExpressionContext => ({ fields: createFields(Object.entries(fields)) });
const evaluate = (text: string, options?: EvaluationOptions) => evaluateExpression(parseExpression(text), context(), options);
/** Temporal values as text, everything else as it is */
const result = (text: string, options?: EvaluationOptions) => {
  const value = evaluate(text, options);
  return typeof value === "object" ? value.toString() : value;
};
type Case = [text: string, value: unknown];

function errorOf(text: string): { message: string; at: string } {
  try {
    evaluate(text);
  } catch (e) {
    expect(e).toBeInstanceOf(ExpressionError);
    const { kind, message, start, end } = e as ExpressionError;
    expect(kind).toBe("evaluation");
    return { message, at: text.slice(start, end) };
  }
  throw new Error(`"${text}" has a value`);
}

describe("values", () => {
  // @tg: verifies:: [[openspec:template-expressions#Literals#Fractions and combined units]]
  it.each<Case>([
    ["1h30m", "PT1H30M"],
    ["1.5h", "PT1H30M"],
    ["90m", "PT90M"],
    ["1h90m", "PT2H30M"],
    ["0.1h", "PT6M"],
    ["1.1h", "PT1H6M"],
    ["1.5d", "P1DT12H"],
    ["1.5w", "P1W3DT12H"],
    ["1.5y", "P1Y6M"],
    ["18M", "P18M"],
    ["1y 2M 3w 4d 5h 6m 7s", "P1Y2M3W4DT5H6M7S"],
    ["0.001s", "PT0.001S"],
    ["0d", "PT0S"],
  ])("evaluates the duration %s", (text, value) => {
    expect(result(text)).toBe(value);
  });

  it("returns Temporal and JavaScript values", () => {
    expect(evaluate("1h")).toBeInstanceOf(Duration);
    expect(evaluate("date")).toBeInstanceOf(PlainDate);
    expect(evaluate("date ~ time")).toBeInstanceOf(PlainDateTime);
    expect(evaluate("berlin + 1d")).toBeInstanceOf(ZonedDateTime);
    expect(evaluate("time + 1h")).toBeInstanceOf(PlainTime);
    expect(evaluate("'a'")).toBe("a");
    expect(evaluate("!done")).toBe(true);
  });
});

describe("arithmetic", () => {
  // @tg: verifies:: [[openspec:template-expressions#Arithmetic with dates, times and durations#Allowed combinations]]
  it.each<Case>([
    // Numbers
    ["1 + 2 * 3", 7],
    ["(1+1)*3", 6],
    ["7 - 10", -3],
    ["7 / 2", 3.5],
    ["2 ** 10", 1024],
    ["2 ** 3 ** 2", 512],
    ["-2 ** 2", -4],
    ["-count", -3],
    // Dates and durations
    ["date + 1w", "2026-12-31"],
    ["2d + date", "2026-12-26"],
    ["date - 14d", "2026-12-10"],
    ["date + -1y", "2025-12-24"],
    ["due + 2M", "2027-02-28"],
    ["due + 2M - 1d", "2027-02-27"],
    ["date + 1h", "2026-12-24T01:00:00"],
    ["date + 1.5d", "2026-12-25T12:00:00"],
    ["start + 3h", "2026-12-25T01:00:00"],
    // Differences of dates
    ["due - date", "P7D"],
    ["date - due", "-P7D"],
    ["start - date", "PT22H"],
    ["due - start", "P6DT2H"],
    ["berlin - tokyo", "PT8H"],
    ["berlin - date", "PT12H"],
    ["due - berlin", "P6DT12H"],
    // Times
    ["time + 45m", "10:15:00"],
    ["15h + time", "00:30:00"],
    ["time - 1h", "08:30:00"],
    ["time - (time - 90m)", "PT1H30M"],
    ["(time - 90m) - time", "-PT1H30M"],
    // The time of a date
    ["date ~ time", "2026-12-24T09:30:00"],
    ["start ~ time", "2026-12-24T09:30:00"],
    ["berlin ~ time", "2026-12-24T09:30:00+01:00[Europe/Berlin]"],
    ["date ~ time - 1h", "2026-12-24T08:30:00"],
    // Durations and numbers
    ["2 * 45m", "PT90M"],
    ["estimate * 1.5", "PT2H30M"],
    ["1h * -1", "-PT1H"],
    ["1y * 0.5", "P6M"],
    ["1h / 3", "PT20M"],
    ["1y / 4", "P3M"],
    ["1w / 7", "P1D"],
    ["1h + 30m", "PT1H30M"],
    ["1h - 90m", "-PT30M"],
    ["45m + 45m", "PT90M"],
    ["1y - 1M", "P11M"],
    ["1w - 1d", "P6D"],
    ["1y + 1d", "P1Y1D"],
    ["-1y", "-P1Y"],
    ["-(1h30m)", "-PT1H30M"],
    ["estimate / 20m", 5],
    ["1y / 1M", 12],
    ["1w / 1d", 7],
  ])("evaluates %s", (text, value) => {
    expect(result(text)).toBe(value);
  });

  it("keeps the wall clock time over a change to daylight saving time", () => {
    const fields = { t: ZonedDateTime.from("2026-03-28T12:00[Europe/Berlin]") };
    const at = (text: string) => String(evaluateExpression(parseExpression(text), context(fields)));
    expect(at("t + 1d")).toBe("2026-03-29T12:00:00+02:00[Europe/Berlin]");
    expect(at("t + 24h")).toBe("2026-03-29T13:00:00+02:00[Europe/Berlin]");
    expect(at("(t + 1d) - t")).toBe("P1D");
  });

  // @tg: verifies:: [[openspec:template-expressions#Arithmetic with dates, times and durations#Combination without a result]]
  it.each([
    ["date + 5", "Can't add a date and a number. Give the number a unit, such as 5d."],
    ["5 + 1h", "Can't add a number and a duration. Give the number a unit, such as 5m."],
    ["date + due", "Can't add a date and a date."],
    ["1h - date", "Can't subtract a date from a duration."],
    ["date * 2", "Can't multiply a date by a number."],
    ["1h * 1h", "Can't multiply a duration by a duration."],
    ["2 / 1h", "Can't divide a number by a duration."],
    ["1h ** 2", `Can't raise a duration to the power of a number; "**" only works with numbers.`],
    ["time ~ date", `Can't replace the time of a time with a date; "~" needs a date before it and a time after it.`],
    ["name + name", "Can't add a text and a text."],
    ["-date", '"-" needs a number or a duration after it, not a date.'],
    ["!1", '"!" needs true or false, not a number.'],
    ["1 / 0", "Division by zero."],
    ["1h / 0", "Division by zero."],
    ["1h / 0m", "Division by zero."],
    ["(-8) ** 0.5", "This calculation has no result."],
    ["1e308 * 10", "The result is too large."],
    ["1y / 1d", "Years and months can't be divided by weeks, days or shorter units, or the other way round, because months vary in length."],
    ["1.3M", "This gives a fraction of a month, which has no fixed length. Use weeks or days instead."],
    ["1M / 2", "This gives a fraction of a month, which has no fixed length. Use weeks or days instead."],
    ["1M - 1d", "Months vary in length, so days or shorter units can't be taken from months or years. Add them to a date one after the other, such as date + 1M - 1d."],
    ["date + 999999y", "The result is outside the range of dates and durations."],
    ["1e300d", "The result is outside the range of dates and durations."],
  ])("explains why %s has no value", (text, message) => {
    expect(errorOf(text)).toEqual({ message, at: text });
  });
});

describe("comparisons", () => {
  // @tg: verifies:: [[openspec:template-expressions#Comparisons#Values of the same type]]
  it.each<Case>([
    ["1 < 2", true],
    ["2 <= 2", true],
    ["1 > 2", false],
    ["1 >= 2", false],
    ["0x10 = 16", true],
    ["1 == 2", false],
    ["1 <> 2", true],
    ["1 != 1", false],
    ["date < due", true],
    ["date + 1w = due", true],
    ["date < start", true],
    ["date + 0h = date", true],
    ["tokyo < berlin", true],
    ["tokyo = berlin", false],
    ["berlin = date + 12h", true],
    ["time > time - 1h", true],
    ["1h = 60m", true],
    ["7d = 1w", true],
    ["12M = 1y", true],
    ["1M = 30d", false],
    ["90m > 1h", true],
    ["1M > 27d", true],
    ["1M < 32d", true],
    ["1y > 11M", true],
    ["1y < 367d", true],
    ["-1M < 1d", true],
    ["name = 'Trip'", true],
    ["name != 'trip'", true],
    ["done = false", true],
    ["!(1 = 2)", true],
  ])("evaluates %s", (text, value) => {
    expect(result(text)).toBe(value);
  });

  // @tg: verifies:: [[openspec:template-expressions#Comparisons#Values without an order]]
  it.each([
    ["1 = '1'", "Can't compare a number with a text."],
    ["date = time", "Can't compare a date with a time."],
    ["1h > 1", "Can't compare a duration with a number."],
    ["'a' < 'b'", `"<" doesn't work between a text and a text; only "=" and "!=" do.`],
    ["true > false", `">" doesn't work between true or false and true or false; only "=" and "!=" do.`],
    ["1M < 30d", "Which of these durations is longer depends on the date, because months and years vary in length."],
  ])("explains why %s has no value", (text, message) => {
    expect(errorOf(text)).toEqual({ message, at: text });
  });
});

describe("functions", () => {
  // @tg: verifies:: [[openspec:template-expressions#Rounding functions#Numbers and durations]]
  it.each<Case>([
    ["round(2.5)", 3],
    ["round(-2.5)", -3],
    ["round(-0.2)", 0],
    ["floor(-2.5)", -3],
    ["ceil(2.1)", 3],
    ["ceil(-0.5)", 0],
    ["round(3.14159, 0.01)", 3.14],
    ["round(1.005, 0.01)", 1.01],
    ["floor(0.3, 0.1)", 0.3],
    ["ceil(0.3, 0.1)", 0.3],
    ["round(17, 5)", 15],
    ["round(1234, 1e2)", 1200],
    ["round(90m, 1h)", "PT2H"],
    ["floor(estimate, 1h)", "PT1H"],
    ["ceil(estimate, 15m)", "PT105M"],
    ["round(-90m, 1h)", "-PT2H"],
    ["round(36h, 1 day)", "P2D"],
    ["round(17M, 1y)", "P1Y"],
    ["round(0h, 1M)", "PT0S"],
    ["floor(20m, 1h)", "PT0S"],
  ])("evaluates %s", (text, value) => {
    expect(result(text)).toBe(value);
  });

  // @tg: verifies:: [[openspec:template-expressions#Start and end functions#Month and year]]
  it.each<Case>([
    ["startofmonth(date)", "2026-12-01"],
    ["endofmonth(date)", "2026-12-31"],
    ["endofmonth(date + 2M)", "2027-02-28"],
    ["startofyear(date)", "2026-01-01"],
    ["endofyear(date - 1M)", "2026-12-31"],
    ["startofmonth(start)", "2026-12-01T00:00:00"],
    ["endofmonth(start)", "2026-12-31T23:59:59.999999999"],
    ["startofyear(berlin)", "2026-01-01T00:00:00+01:00[Europe/Berlin]"],
    ["endofyear(berlin)", "2026-12-31T23:59:59.999999999+01:00[Europe/Berlin]"],
    ["endOfMonth(date)", "2026-12-31"],
  ])("evaluates %s", (text, value) => {
    expect(result(text)).toBe(value);
  });

  // @tg: verifies:: [[openspec:template-expressions#Start and end functions#First day of the week]]
  it.each([
    [undefined, "2026-12-21", "2026-12-27"],
    ["monday", "2026-12-21", "2026-12-27"],
    ["sunday", "2026-12-20", "2026-12-26"],
    ["saturday", "2026-12-19", "2026-12-25"],
    ["thursday", "2026-12-24", "2026-12-30"],
    ["friday", "2026-12-18", "2026-12-24"],
  ] as const)("takes %s as the first day of the week", (weekStartsOn, first, last) => {
    expect(result("startofweek(date)", { weekStartsOn })).toBe(first);
    expect(result("endofweek(date)", { weekStartsOn })).toBe(last);
    expect(result("endofweek(start)", { weekStartsOn })).toBe(`${last}T23:59:59.999999999`);
  });

  it.each([
    ["round('a')", "round() needs a number or a duration, not a text."],
    ["round(date, 1d)", "round() needs a number or a duration, not a date."],
    ["round(90m)", "round() needs a precision for a duration, such as round(duration, 1h)."],
    ["floor(90m, 5)", "The value and the precision of floor() must have the same type, but they are a duration and a number."],
    ["ceil(5, 0)", "The precision of ceil() must be greater than zero."],
    ["ceil(5h, -1h)", "The precision of ceil() must be greater than zero."],
    ["endofmonth(time)", "endofmonth() needs a date, not a time."],
  ])("explains why %s has no value", (text, message) => {
    expect(errorOf(text)).toEqual({ message, at: text });
  });
});

describe("formats", () => {
  /** A stand-in for Moment.js that knows a few tokens */
  const formatDate: EvaluationOptions["formatDate"] = (date, format) => {
    const [, y, m, d, h = "00", min = "00"] = /^(\d+)-(\d+)-(\d+)(?:T(\d+):(\d+))?/.exec(date.toString())!;
    return format.replace(/YYYY|MM|DD|HH|mm/g, (t) => ({ YYYY: y, MM: m, DD: d, HH: h, mm: min })[t]!);
  };

  // @tg: verifies:: [[openspec:template-expressions#Formats#Dates and times]]
  it.each<Case>([
    ["date:DD.MM.YYYY", "24.12.2026"],
    ["date - 14d : DD/MM", "10/12"],
    ["start:YYYY-MM-DD HH:mm", "2026-12-24 22:00"],
    ["tokyo:HH:mm", "12:00"],
    ["time + 45m:HH.mm", "10.15"],
    ["date:", "2026-12-24"],
  ])("evaluates %s", (text, value) => {
    expect(result(text, { formatDate })).toBe(value);
  });

  // @tg: verifies:: [[openspec:template-expressions#Formats#Value without a format]]
  it.each([
    ["count:DD", 'A format after ":" needs a date or a time before it, not a number.'],
    ["due - date:DD", 'A format after ":" needs a date or a time before it, not a duration.'],
    ["time:DD HH:mm", 'The format "DD HH:mm" contains parts of a date, but the value is a time. Use only parts of a time, such as HH:mm.'],
  ])("explains why %s has no value", (text, message) => {
    expect(() => evaluate(text, { formatDate })).toThrow(expect.objectContaining({ name: "ExpressionError", kind: "evaluation", message, start: 0, end: text.length }));
  });

  it("refuses formats without a function for them", () => {
    expect(errorOf("date:DD").message).toBe("Formats can't be used here.");
  });
});

describe("fields", () => {
  // @tg: verifies:: [[openspec:template-expressions#Field names#Characters that expressions use]]
  it("replaces the characters of names that expressions use otherwise", () => {
    expect(toFieldName("a-b/c\\d e.f:g;h#i+j~k_l")).toBe("a_b_c_d_e_f_g_h_i_j_k_l");
    const fields = createFields([
      ["due date", 1],
      ["due-date", 2],
      ["日期", 3],
    ]);
    expect(evaluateExpression(parseExpression("due_date * 10 + 日期"), { fields })).toBe(13);
  });

  // @tg: verifies:: [[openspec:template-expressions#Error messages#Fields that cannot be used]]
  it.each([
    ["missing", 'There is no field "missing".'],
    ["toString", 'There is no field "toString".'],
    ["empty", 'The field "empty" is empty.'],
    ["nan", `The field "nan" has a value that expressions can't use.`],
    ["jsdate", `The field "jsdate" has a value that expressions can't use.`],
  ])("explains why the field %s cannot be used", (name, message) => {
    expect(errorOf(`1 + ${name}`)).toEqual({ message, at: name });
  });

  // @tg: verifies:: [[openspec:template-expressions#Fields as the only input#Only the named fields are read]]
  it("reads only the fields that the expression names", () => {
    const get = vi.fn((name: string) => ({ a: 1, b: 2 })[name]);
    expect(evaluateExpression(parseExpression("a + b * 2"), { fields: { get } })).toBe(5);
    expect(get.mock.calls).toEqual([["a"], ["b"]]);
  });

  it("passes on errors of the accessor", () => {
    const error = new Error("unavailable");
    const get = () => {
      throw error;
    };
    expect(() => evaluateExpression(parseExpression("a"), { fields: { get } })).toThrow(error);
  });

  it("takes values of another Temporal implementation", async () => {
    // The polyfill's own classes, also where the engine has Temporal and the package uses that
    vi.resetModules();
    const { Temporal: other } = await import("temporal-polyfill/implementation");
    const fields = { a: other.PlainDate.from("2026-12-24"), b: other.Duration.from("P1D"), c: other.PlainTime.from("10:00"), d: other.ZonedDateTime.from("2026-12-24T12:00[Asia/Tokyo]") };
    expect(String(evaluateExpression(parseExpression("a ~ c + b"), context(fields)))).toBe("2026-12-25T10:00:00");
    expect(String(evaluateExpression(parseExpression("d + b"), context(fields)))).toBe("2026-12-25T12:00:00+09:00[Asia/Tokyo]");
  });
});

describe("purity", () => {
  // @tg: verifies:: [[openspec:template-expressions#Evaluation without side effects#Same input, same value]]
  it("changes neither the tree nor the options, and gives the same value again", () => {
    const freeze = <T>(value: T): T => {
      if (value && typeof value === "object") Object.values(Object.freeze(value)).forEach(freeze);
      return value;
    };
    const text = "endofweek(date) - round(estimate * 2 + 1h30m, 1h) + -1d";
    const node = freeze(parseExpression(text));
    const options = freeze({ weekStartsOn: "sunday" } as const);
    const run = () => String(evaluateExpression(node, context(), options));
    const first = run();
    vi.useFakeTimers({ now: new Date("2001-01-01") });
    try {
      expect(run()).toBe(first);
    } finally {
      vi.useRealTimers();
    }
    expect(node).toEqual(parseExpression(text));
  });
});
