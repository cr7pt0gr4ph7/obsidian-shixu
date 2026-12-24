// Unit tests for src/parser/templatePlaceholders.ts (see openspec/specs/templates/spec.md)
import { beforeEach, describe, expect, it } from "vitest";
import { setLang } from "@quiet-tasks/i18n";
import { datePlaceholder, dayThatGives, fillPlaceholders, hasDatePlaceholder, placeholderDate, placeholderTime, type FillValues } from "#obsidian-plugin/parser/templatePlaceholders";
import { parseSmartInput } from "@quiet-tasks/task-parser/quickAdd/quickAdd";

beforeEach(() => setLang("en"));

const values = { day: "2026-12-24", title: "Website", now: new Date(2026, 11, 24, 9, 5, 30), weekStartsOn: "monday" as const };
/** What `run` returns, and the problems it tells about */
function withProblems<T>(run: (v: FillValues) => T): [T, string[]] {
  const problems: string[] = [];
  return [run({ ...values, onProblem: (placeholder, message) => problems.push(`${placeholder}: ${message}`) }), problems];
}

describe("date placeholders", () => {
  // @tg: verifies:: [[openspec:templates#Date placeholders]]
  it.each([
    ["{{date}}", "2026-12-24"],
    ["{{date+3d}}", "2026-12-27"],
    ["{{date-2w}}", "2026-12-10"],
    ["{{ Date + 3D }}", "2026-12-27"],
    ["{{DATE-1W}}", "2026-12-17"],
    ["{{date + 2M}}", "2027-02-24"],
    ["{{endofmonth(date + 2M)}}", "2027-02-28"],
    ["{{startofweek(date) + 1w}}", "2026-12-28"],
  ])("reads %s as %s", (text, date) => {
    expect(withProblems((v) => placeholderDate(text, v))).toEqual([date, []]);
  });

  it("takes the first day of the week from the values", () => {
    expect(placeholderDate("{{startofweek(date)}}", { ...values, weekStartsOn: "sunday" })).toBe("2026-12-20");
  });

  it.each([
    ["{{date:YYYY}}", "This doesn't give a date."],
    ["{{time}}", "This doesn't give a date."],
    ["{{title}}", "This doesn't give a date."],
    ["{{date+9000y}}", "This doesn't give a date."],
    ["{{date+1m}}", "This gives a date with a time, but a date alone is needed. Months are written with M, minutes with m."],
    ["{{date+3}}", "Can't add a date and a number. Give the number a unit, such as 5d."],
  ])("gives no date for %s and says why", (text, message) => {
    expect(withProblems((v) => placeholderDate(text, v))).toEqual([null, [`${text}: ${message}`]]);
  });

  it("writes offsets in days", () => {
    expect([0, 3, -14].map(datePlaceholder)).toEqual(["{{date}}", "{{date+3d}}", "{{date-14d}}"]);
  });
});

describe("time placeholders", () => {
  // @tg: verifies:: [[openspec:templates#Time placeholders]]
  it.each([
    ["{{time}}", "09:05"],
    ["{{time + 1h}}", "10:05"],
    ["{{TIME - 10h}}", "23:05"],
    ["{{date ~ time + 5m}}", "09:10"],
    ["{{date}}", null],
    ["{{90m}}", null],
  ])("reads %s as %s", (text, time) => {
    const [value, problems] = withProblems((v) => placeholderTime(text, v));
    expect(value).toBe(time);
    expect(problems).toEqual(time ? [] : [`${text}: This doesn't give a time.`]);
  });
});

describe("the template's day for a given day", () => {
  // @tg: verifies:: [[openspec:templates#The template's day]]
  it.each([
    [undefined, "2026-12-24", "2026-12-24"],
    ["{{date}}", "2026-12-24", "2026-12-24"],
    ["{{date+3d}}", "2026-12-24", "2026-12-21"],
    ["{{date-2w}}", "2026-12-24", "2027-01-07"],
    ["{{date+1M}}", "2026-12-24", "2026-11-24"],
    ["{{date-5y}}", "2026-12-24", "2031-12-24"],
    // Several days give the given one: today
    ["{{endofmonth(date)}}", "2026-12-31", "2026-12-24"],
    ["{{startofweek(date) + 1w}}", "2026-12-28", "2026-12-24"],
    // or the nearest
    ["{{endofmonth(date)}}", "2027-01-31", "2027-01-31"],
    ["{{endofmonth(date) + 3d}}", "2027-02-03", "2027-01-31"],
    ["{{startofweek(date) + 1w}}", "2027-01-04", "2027-01-03"],
    ["{{endofyear(date)}}", "2025-12-31", "2025-12-31"],
    // No day gives it
    ["{{date+1M}}", "2027-03-31", "2027-03-01"],
    ["{{endofmonth(date)}}", "2026-12-05", "2026-12-05"],
    ["{{startofmonth(date)}}", "2026-12-05", "2026-12-05"],
    ["{{startofyear(date) + 1y}}", "2027-05-01", "2027-05-01"],
    // No dates of their own
    ["{{name}}", "2026-12-24", "2026-12-24"],
    ["{{date:YYYY}}", "2026-12-24", "2026-12-24"],
    ["{{date +}}", "2026-12-24", "2026-12-24"],
  ])("with %s and %s is %s", (placeholder, given, day) => {
    expect(dayThatGives(placeholder, given, values)).toBe(day);
  });
});

describe("text placeholders", () => {
  // @tg: verifies:: [[openspec:templates#Text placeholders]]
  it.each([
    ["{{date}}", "2026-12-24"],
    ["{{date+1w}}", "2026-12-31"],
    ["{{date-1d:D MMM}}", "23 Dec"],
    ["{{date:dddd}}", "Thursday"],
    ["{{Date + 1W : dddd}}", "Thursday"],
    ["{{time}}", "09:05"],
    ["{{time:H.mm}}", "9.05"],
    ["{{time:HH:mm:ss}}", "09:05:30"],
    ["{{time+1h}}", "10:05"],
    ["{{title}}", "Website"],
    ["{{ TITLE }}", "Website"],
    ["{{date ~ time}}", "2026-12-24 09:05"],
    ["{{date ~ time:D.M. HH:mm}}", "24.12. 09:05"],
    ["{{endofyear(date) - date}}", "7d"],
    ["{{2 * 45m}} {{-1h30m}} {{0h}}", "90m -1h 30m 0m"],
    ["{{1y2M}} {{1w1d}}", "1y 2M 1w 1d"],
    ["{{0.1 + 0.2}} {{2 ** 10}}", "0.3 1024"],
    ["{{date > date - 1d}} {{'a b'}}", "true a b"],
    ["no braces", "no braces"],
  ])("fills in %s as %s", (text, out) => {
    expect(withProblems((v) => fillPlaceholders(text, v))).toEqual([out, []]);
  });

  // @tg: verifies:: [[openspec:templates#Placeholders without a value]]
  it("leaves placeholders without a value as written and says why", () => {
    expect(withProblems((v) => fillPlaceholders("{{name}} on {{date}}, {{date + 5}} {{(1}} {{time:YYYY}}", v))).toEqual([
      "{{name}} on 2026-12-24, {{date + 5}} {{(1}} {{time:YYYY}}",
      [
        '{{name}}: There is no field "name".',
        "{{date + 5}}: Can't add a date and a number. Give the number a unit, such as 5d.",
        '{{(1}}: This "(" is never closed.',
        '{{time:YYYY}}: The format "YYYY" contains parts of a date, but the value is a time. Use only parts of a time, such as HH:mm.',
      ],
    ]);
  });

  it("finds date placeholders as values and in text, but not other placeholders", () => {
    expect(hasDatePlaceholder("- [ ] a 📅 {{date+3d}}")).toBe(true);
    expect(hasDatePlaceholder("Due {{date:D MMM}}")).toBe(true);
    expect(hasDatePlaceholder("{{title}} until {{endofweek(DATE - 1w):D MMM}}")).toBe(true);
    expect(hasDatePlaceholder("{{time}} {{title}} {{'date'}} {{date +}} date")).toBe(false);
  });
});

describe("quick-add parsing of placeholders", () => {
  // @tg: verifies:: [[openspec:new-task-dialog#Templates in the dialog]]
  it("leaves the placeholders of a template's title untouched", () => {
    const p = parseSmartInput("Review {{title}} {{date+1d:D MMM #x !!}} #y");
    expect(p.title).toBe("Review {{title}} {{date+1d:D MMM #x !!}}");
    expect(p.tags).toEqual(["y"]);
    expect(p.due).toBeNull();
  });
});
