// Unit tests for reading expressions into syntax trees
import { describe, expect, it } from "vitest";
import { ExpressionError, fieldNames, parseExpression, type ExpressionNode } from "#expression-parser/index";

/** A short notation of a tree with all parentheses, to compare its shape */
function show(n: ExpressionNode): string {
  switch (n.type) {
    case "number":
    case "boolean":
      return String(n.value);
    case "string":
      return JSON.stringify(n.value);
    case "duration":
      return n.parts.map((p) => `${p.amount}${p.unit}`).join(" ");
    case "field":
      return n.name;
    case "unary":
      return `(${n.operator}${show(n.operand)})`;
    case "binary":
      return `(${show(n.left)} ${n.operator} ${show(n.right)})`;
    case "call":
      return `${n.name}(${n.args.map(show).join(", ")})`;
    case "format":
      return `${show(n.value)} as ${n.format}`;
  }
}
const shape = (text: string) => show(parseExpression(text));

function errorOf(text: string): { message: string; at: string } {
  try {
    parseExpression(text);
  } catch (e) {
    expect(e).toBeInstanceOf(ExpressionError);
    const { kind, message, start, end } = e as ExpressionError;
    expect(kind).toBe("syntax");
    return { message, at: text.slice(start, end) };
  }
  throw new Error(`"${text}" can be read`);
}

describe("literals", () => {
  // @tg: verifies:: [[openspec:template-expressions#Literals#Numbers]]
  it.each([
    ["1000", 1000],
    ["0x10", 16],
    ["0xFF", 255],
    ["0b101", 5],
    ["0o17", 15],
    ["1_000_000", 1_000_000],
    ["1.05", 1.05],
    [".5", 0.5],
    ["1e-10", 1e-10],
    ["1e10", 1e10],
    ["1.5E+3", 1500],
  ])("reads the number %s", (text, value) => {
    expect(parseExpression(text)).toEqual({ type: "number", value, start: 0, end: text.length });
  });

  // @tg: verifies:: [[openspec:template-expressions#Literals#Units of durations]]
  it.each([
    ["1y 1Y 1year 1years", "year"],
    ["4M 4mo 4month 4months", "month"],
    ["3w 3W 3week 3weeks", "week"],
    ["2d 2D 2day 2days", "day"],
    ["1.5H 1.5h 1.5hour 1.5hours", "hour"],
    ["90m 90min 90minute 90minutes", "minute"],
    ["30s 30sec 30second 30seconds", "second"],
  ])("reads every spelling in %s", (texts, unit) => {
    for (const text of texts.split(" ")) {
      const [, amount, word] = /^([\d.]+)(.+)$/.exec(text)!;
      const node = { type: "duration", parts: [{ amount: Number(amount), unit }], start: 0 };
      expect(parseExpression(text)).toEqual({ ...node, end: text.length });
      expect(parseExpression(`${amount} ${word}`)).toEqual({ ...node, end: text.length + 1 });
    }
  });

  it.each([
    ["1h30m", "1hour 30minute"],
    ["1 hour 30 minutes", "1hour 30minute"],
    ["1y 2M 3w4d", "1year 2month 3week 4day"],
    ["1h30m - 5m", "(1hour 30minute - 5minute)"],
    ["(1h)+5", "(1hour + 5)"],
    ["round(90m, 1 Hour)", "round(90minute, 1hour)"],
  ])("ends the duration in %s at an operator, parenthesis or the end", (text, tree) => {
    expect(shape(text)).toBe(tree);
  });

  it.each([
    ['"some string value"', "some string value"],
    ["'another string value'", "another string value"],
    [`"it's"`, "it's"],
    [String.raw`"say \"hi\""`, 'say "hi"'],
    [String.raw`"C:\dir\\x"`, String.raw`C:\dir\x`],
    ['""', ""],
  ])("reads the text %s", (text, value) => {
    expect(parseExpression(text)).toMatchObject({ type: "string", value });
  });

  it("reads booleans and names", () => {
    expect(["true", "false", "date", "field_name", "due2", "日期", "Größe", "truely", "round"].map(shape)).toEqual(["true", "false", "date", "field_name", "due2", "日期", "Größe", "truely", "round"]);
  });
});

describe("operators", () => {
  // @tg: verifies:: [[openspec:template-expressions#Operator precedence#Precedence]]
  it.each([
    ["1 + 2 * 3", "(1 + (2 * 3))"],
    ["1 - 2 + 3", "((1 - 2) + 3)"],
    ["8 / 2 * 4", "((8 / 2) * 4)"],
    ["(1+1)*3", "((1 + 1) * 3)"],
    ["2 * 3 ** 2", "(2 * (3 ** 2))"],
    ["2 ** 3 ** 2", "(2 ** (3 ** 2))"],
    ["2 ** -1", "(2 ** (-1))"],
    ["-2 ** 2", "(-(2 ** 2))"],
    ["-1y", "(-1year)"],
    ["a - -b", "(a - (-b))"],
    ["date ~ time + 1h", "((date ~ time) + 1hour)"],
    ["a + b < c * d", "((a + b) < (c * d))"],
    ["!a = b", "((!a) = b)"],
    ["!(a = b)", "(!(a = b))"],
    ["a == b", "(a = b)"],
    ["a <> b", "(a != b)"],
    ["a<=b", "(a <= b)"],
    ["(a < b) = true", "((a < b) = true)"],
    ["endOfMonth(date)+1d", "(endofmonth(date) + 1day)"],
  ])("reads %s", (text, tree) => {
    expect(shape(text)).toBe(tree);
  });

  it("gives nodes their positions", () => {
    expect(parseExpression(" (a + 1h) * 2")).toMatchObject({ start: 1, end: 13, left: { start: 2, end: 8, right: { start: 6, end: 8 } } });
  });
});

describe("formats", () => {
  // @tg: verifies:: [[openspec:template-expressions#Formats#Format of the whole expression]]
  it.each([
    ["date:YYYY-MM-DD", "date as YYYY-MM-DD"],
    ["date - 1d:D MMM", "(date - 1day) as D MMM"],
    ["date + 1w : dddd ", "(date + 1week) as dddd"],
    ["time:HH:mm", "time as HH:mm"],
    ["1h30m:H", "1hour 30minute as H"],
    ["date:[Week] w, 'YY \\ + (“", "date as [Week] w, 'YY \\ + (“"],
    ["'a:b' = name", '("a:b" = name)'],
    ["date:", "date"],
    ["date: ", "date"],
  ])("reads %s", (text, tree) => {
    expect(shape(text)).toBe(tree);
  });

  it("gives the format its position", () => {
    expect(parseExpression(" (date) : D ")).toMatchObject({ type: "format", format: "D", start: 1, end: 11, value: { start: 2, end: 6 } });
  });
});

describe("errors", () => {
  // @tg: verifies:: [[openspec:template-expressions#Error messages#Text that cannot be read]]
  it.each([
    ["", "The expression is empty.", ""],
    ["  ", "The expression is empty.", ""],
    ["1 +", 'Expected a value after "+", but the expression ends there.', ""],
    ["1 + * 2", 'Expected a value after "+", but found "*".', "*"],
    ["* 2", `An expression can't start with "*".`, "*"],
    [")", `An expression can't start with ")".`, ")"],
    ["(1 + 2", 'This "(" is never closed.', "("],
    ["1 + 2)", 'This ")" has no matching "(".', ")"],
    ["()", "There is nothing between these parentheses.", "()"],
    ["due date", 'Expected an operator before "date". In the name of a field, write "_" for a space: due_date.', "date"],
    ["(due date)", 'Expected an operator before "date". In the name of a field, write "_" for a space: due_date.', "date"],
    ["date 1d", 'Expected an operator before "1d".', "1d"],
    ["1 2", 'Expected an operator before "2".', "2"],
    ["5 apples", 'Unknown unit "apples". The units are y, M, w, d, h, m and s, or their full names, such as "2 days".', "apples"],
    ["1h30", 'The number 30 needs a unit, as the numbers before it have one, such as "1h30m".', "30"],
    ["1__0", "An underscore in a number must stand between two digits, such as 1_000.", "1__"],
    ["1e999", "The number 1e999 is too large.", "1e999"],
    ['"abc', 'The text that starts here has no closing ".', '"abc'],
    ["“abc”", 'Unexpected character "“". Use straight quotes: "text".', "“"],
    ["2 ^ 3", 'Unexpected character "^". Powers are written with "**", such as 2 ** 3.', "^"],
    [":YYYY", `An expression can't start with ":YYYY".`, ":YYYY"],
    ["date + :YYYY ", 'Expected a value after "+", but found ":YYYY".', ":YYYY"],
    [":", "The expression is empty.", ""],
    ["(date:YYYY)", 'This "(" is not closed before the ":" that begins the format.', "("],
    ["round(1:0)", 'This "(" is not closed before the ":" that begins the format.', "("],
    ["a 😀", 'Unexpected character "😀".', "😀"],
    ["1, 2", "A comma can only separate the arguments of a function.", ","],
    ["(1, 2)", "A comma can only separate the arguments of a function.", ","],
    ["1 < 2 < 3", "Comparisons can't be chained. Put the first one in parentheses to compare its result.", "<"],
    ["foo(1)", 'Unknown function "foo". The functions are round, floor, ceil, startofweek, endofweek, startofmonth, endofmonth, startofyear, endofyear.', "foo"],
    ["constructor(1)", 'Unknown function "constructor". The functions are round, floor, ceil, startofweek, endofweek, startofmonth, endofmonth, startofyear, endofyear.', "constructor"],
    ["round()", "Too few arguments. Write round(value, [precision]).", "round()"],
    ["round(1, 2, 3)", "Too many arguments. Write round(value, [precision]).", "3"],
    ["round(1", 'This "(" is never closed.', "("],
    ["round(1,)", 'Expected a value after ",", but found ")".', ")"],
  ])("explains what is wrong with %s", (text, message, at) => {
    expect(errorOf(text)).toEqual({ message, at });
  });

  it("refuses very deep nesting instead of exhausting the stack", () => {
    expect(errorOf("(".repeat(100_000)).message).toBe("The expression is nested too deeply.");
    expect(errorOf("-".repeat(100_000) + "1").message).toBe("The expression is nested too deeply.");
    expect(shape("(".repeat(100) + "1" + ")".repeat(100))).toBe("1");
  });
});

describe("fieldNames", () => {
  // @tg: verifies:: [[openspec:template-expressions#Fields as the only input]]
  it("lists the fields of an expression without evaluating it", () => {
    expect([...fieldNames(parseExpression("round(a - b, -c) * 'd' > a + 1h:HH"))]).toEqual(["a", "b", "c"]);
  });
});
