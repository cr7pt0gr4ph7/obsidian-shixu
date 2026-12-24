import { describe, expect, it } from "vitest";
import { ExpressionError, Temporal } from "@quiet-tasks/expression-parser";
import { evaluateTemplateExpression } from "#obsidian-plugin/parser/templateExpressions";

const FIELDS = [["due date", Temporal.PlainDate.from("2026-12-24")]] as const; // Thursday

describe("evaluateTemplateExpression", () => {
  it("evaluates the text between the braces with the given fields", () => {
    expect(String(evaluateTemplateExpression(" due_date-14d ", FIELDS, { weekStartsOn: "monday" }))).toBe("2026-12-10");
    expect(() => evaluateTemplateExpression("today", FIELDS, { weekStartsOn: "monday" })).toThrow(ExpressionError);
  });

  // @tg: verifies:: [[openspec:template-expressions#Formats#Moment.js formats]]
  it.each([
    ["date:D MMM", "24 Dec"],
    ["date + 1w : dddd, MMMM Do", "Thursday, December 31st"],
    ["date:[Week] W", "Week 52"],
    ["start:YYYY-MM-DD HH:mm", "2026-12-24 22:05"],
    ["time:H.mm", "9.05"],
    ["time:h:mm A", "9:05 AM"],
    ["tokyo:HH:mm Z", "12:00 +09:00"],
  ])("writes %s in Moment.js formats", (text, out) => {
    const fields = [
      ["date", Temporal.PlainDate.from("2026-12-24")],
      ["start", Temporal.PlainDateTime.from("2026-12-24T22:05")],
      ["time", Temporal.PlainTime.from("09:05")],
      ["tokyo", Temporal.ZonedDateTime.from("2026-12-24T12:00[Asia/Tokyo]")],
    ] as const;
    expect(evaluateTemplateExpression(text, fields, { weekStartsOn: "monday" })).toBe(out);
  });

  it.each(["YYYY", "Q", "MMM", "D", "Do", "DDD", "dddd", "d", "E", "w", "WW", "gg", "GGGG", "L", "lll", "X"])("refuses the part %s of a date in the format of a time", (part) => {
    expect(() => evaluateTemplateExpression(`time:${part} HH:mm`, [["time", Temporal.PlainTime.from("09:05")]], { weekStartsOn: "monday" })).toThrow("contains parts of a date");
  });

  it("takes the first day of the week from the settings", () => {
    const start = (weekStartsOn: "monday" | "sunday") => String(evaluateTemplateExpression("startofweek(due_date)", FIELDS, { weekStartsOn }));
    expect([start("monday"), start("sunday")]).toEqual(["2026-12-21", "2026-12-20"]);
  });
});
