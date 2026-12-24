import { describe, expect, it } from "vitest";
import { ExpressionError, Temporal } from "quiet-tasks-expression-parser";
import { evaluateTemplateExpression } from "../../src/parser/templateExpressions";

const FIELDS = [["due date", Temporal.PlainDate.from("2026-12-24")]] as const; // Thursday

describe("evaluateTemplateExpression", () => {
  it("evaluates the text between the braces with the given fields", () => {
    expect(String(evaluateTemplateExpression(" due_date-14d ", FIELDS, { weekStartsOn: "monday" }))).toBe("2026-12-10");
    expect(() => evaluateTemplateExpression("today", FIELDS, { weekStartsOn: "monday" })).toThrow(ExpressionError);
  });

  it("takes the first day of the week from the settings", () => {
    const start = (weekStartsOn: "monday" | "sunday") => String(evaluateTemplateExpression("startofweek(due_date)", FIELDS, { weekStartsOn }));
    expect([start("monday"), start("sunday")]).toEqual(["2026-12-21", "2026-12-20"]);
  });
});
