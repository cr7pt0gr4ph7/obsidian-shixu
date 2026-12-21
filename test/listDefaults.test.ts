import { describe, expect, it } from "vitest";
import { formatDefaultTags, mergeTags, parseDefaultDate, parseDefaultTags, resolveDefaultDate } from "../src/listDefaults";
import { setFrontmatterProps, splitFrontmatter } from "../src/store";

describe("list defaults", () => {
  // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter]]
  it.each([
    ["today", "today"],
    ["Tomorrow", "tomorrow"],
    ["In 3 days", "in 3 days"],
    ["in  1 day", "in 1 days"],
    ["in 365 days", "in 365 days"],
    ["MONDAY", "monday"],
    ["friday", "friday"],
    ["in 0 days", null],
    ["in 366 days", null],
    ["2027-01-01", null],
    ["next week", null],
    ["morgen", null],
    [2, null],
    [null, null],
  ])("reads the default date %j as %j", (value, expected) => {
    expect(parseDefaultDate(value)).toBe(expected);
  });

  // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter]]
  it.each([
    // 2026-12-07 is a Monday
    ["today", "2026-12-07", "2026-12-07"],
    ["tomorrow", "2026-12-31", "2027-01-01"],
    ["in 3 days", "2026-12-18", "2026-12-21"],
    ["monday", "2026-12-07", "2026-12-14"],
    ["tuesday", "2026-12-07", "2026-12-08"],
    ["sunday", "2026-12-07", "2026-12-13"],
  ])("resolves %s on %s to %s", (date, now, expected) => {
    expect(resolveDefaultDate(date, now)).toBe(expected);
  });

  // @tg: verifies:: [[openspec:task-lists#List defaults in the frontmatter]]
  it.each([
    [["out", "#errand"], ["out", "errand"]],
    ["out, errand", ["out", "errand"]],
    ["#out #errand,home", ["out", "errand", "home"]],
    [["out", 2026, "a b", "Out"], ["out"]],
    [["out", true], ["out", "true"]],
    [[{ a: 1 }, "x"], ["x"]],
    [7, []],
    [null, []],
  ])("reads the default tags %j as %j", (value, expected) => {
    expect(parseDefaultTags(value)).toEqual(expected);
  });

  // @tg: verifies:: [[openspec:task-lists#Writing the list defaults]]
  it("writes the default tags as one flow list and quotes tags YAML would not read as text", () => {
    expect(formatDefaultTags(["out", "errand"])).toBe("[out, errand]");
    expect(formatDefaultTags(["true", "1e3", "null", "a/b", "ok-1"])).toBe('["true", "1e3", "null", a/b, ok-1]');
  });

  it("combines tags ignoring case and keeps the first spelling", () => {
    expect(mergeTags(["Out"], ["out", "errand", "ERRAND"])).toEqual(["Out", "errand"]);
  });
});

describe("frontmatter line editing for list defaults", () => {
  // @tg: verifies:: [[openspec:task-lists#Writing the list defaults#Block list is replaced]]
  it("replaces a block list together with its item lines", () => {
    expect(setFrontmatterProps("---\ndefault-tags:\n  - out\nicon: star\n---\n", [["default-tags", "[out, errand]"]])).toBe(
      "---\ndefault-tags: [out, errand]\nicon: star\n---\n"
    );
    expect(setFrontmatterProps("---\ndefault-tags: # mine\n- out\n- home\nicon: star\n---\n", [["default-tags", "[x]"]])).toBe(
      "---\ndefault-tags: [x]\nicon: star\n---\n"
    );
  });

  // @tg: verifies:: [[openspec:task-lists#Writing the list defaults#Removing a default]]
  it("removes a property with its continuation lines and keeps all other lines byte for byte, also with CRLF", () => {
    expect(setFrontmatterProps("---\r\nicon: star\r\ndefault-date: today\r\nnote: |\r\n  keep\r\n---\r\n", [["default-date", null]])).toBe(
      "---\r\nicon: star\r\nnote: |\r\n  keep\r\n---\r\n"
    );
    expect(setFrontmatterProps("---\na: 1\ndefault-tags:\n  - out\n  - home\nb:   2  # c\n---\n", [["default-tags", null]])).toBe("---\na: 1\nb:   2  # c\n---\n");
  });

  it("keeps an indented line after a one-line value", () => {
    expect(setFrontmatterProps("---\ncolor: green\n  icon: nested\n---\n", [["color", "teal"]])).toBe("---\ncolor: teal\n  icon: nested\n---\n");
  });

  it("keeps an emptied frontmatter as an empty block, reads it back and adds to it", () => {
    const empty = setFrontmatterProps("---\ndefault-date: today\n---\n", [["default-date", null]]);
    expect(empty).toBe("---\n---\n");
    expect(splitFrontmatter(`${empty}# Errands\n`)).toEqual({ frontmatter: "---\n---\n", body: "# Errands\n" });
    expect(setFrontmatterProps(empty, [["default-date", "tomorrow"]])).toBe("---\ndefault-date: tomorrow\n---\n");
  });

  it("creates no frontmatter for a removal only", () => {
    expect(setFrontmatterProps("", [["default-date", null]])).toBe("");
  });
});
