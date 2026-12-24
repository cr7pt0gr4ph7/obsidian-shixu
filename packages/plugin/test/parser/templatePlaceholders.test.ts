// Unit tests for src/parser/templatePlaceholders.ts (see openspec/specs/templates/spec.md)
import { describe, expect, it } from "vitest";
import { datePlaceholder, datePlaceholderOffset, fillPlaceholders, hasDatePlaceholder } from "../../src/parser/templatePlaceholders";
import { parseSmartInput } from "../../src/parser/quickAdd";

describe("date placeholders", () => {
  // @tg: verifies:: [[openspec:templates#Date placeholders]]
  it.each([
    ["{{date}}", 0],
    ["{{date+3d}}", 3],
    ["{{date-14d}}", -14],
    ["{{date-2w}}", -14],
    ["{{date+1w}}", 7],
    ["{{ Date + 3D }}", 3],
    ["{{DATE-1W}}", -7],
  ])("reads %s as %i days", (text, days) => {
    expect(datePlaceholderOffset(text)).toBe(days);
  });

  it.each(["{{date:YYYY}}", "{{date+1m}}", "{{time}}", "{{title}}", "2026-12-24", "", "{{date+3}}"])("reads %s as no date placeholder", (text) => {
    expect(datePlaceholderOffset(text)).toBeNull();
  });

  it("writes offsets in days", () => {
    expect([0, 3, -14].map(datePlaceholder)).toEqual(["{{date}}", "{{date+3d}}", "{{date-14d}}"]);
  });
});

describe("text placeholders", () => {
  const values = { day: "2026-12-24", title: "Website", now: new Date(2026, 11, 24, 9, 5) };

  // @tg: verifies:: [[openspec:templates#Text placeholders]]
  it.each([
    ["{{date}}", "2026-12-24"],
    ["{{date+1w}}", "2026-12-31"],
    ["{{date-1d:D MMM}}", "23 Dec"],
    ["{{date:dddd}}", "Thursday"],
    ["{{Date + 1W : dddd}}", "Thursday"],
    ["{{time}}", "09:05"],
    ["{{time:H.mm}}", "9.05"],
    ["{{title}}", "Website"],
    ["{{ TITLE }}", "Website"],
    ["{{name}} and {{time+1h}}", "{{name}} and {{time+1h}}"],
    ["no braces", "no braces"],
  ])("fills in %s as %s", (text, out) => {
    expect(fillPlaceholders(text, values)).toBe(out);
  });

  it("finds date placeholders as values and in text, but not other placeholders", () => {
    expect(hasDatePlaceholder("- [ ] a 📅 {{date+3d}}")).toBe(true);
    expect(hasDatePlaceholder("Due {{date:D MMM}}")).toBe(true);
    expect(hasDatePlaceholder("{{time}} {{title}}")).toBe(false);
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
