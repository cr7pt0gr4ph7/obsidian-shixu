// Unit tests for src/hiddenTags.ts: which tags are hidden, and which rows of the setting apply
import { describe, expect, it } from "vitest";
import { hiddenTagProblem, isTagHidden, toHiddenTags, validHiddenTags, type HiddenTag } from "#task-views/hiddenTags";

const hide = (tag: string, includeSubtags = true): HiddenTag => ({ tag, includeSubtags });

describe("hidden tags", () => {
  it.each([
    ["work", hide("work"), true],
    ["WORK", hide("work", false), true],
    ["work/calls", hide("Work"), true],
    ["work/calls", hide("work", false), false],
    ["worker", hide("work"), false],
    ["work", hide("work/calls"), false],
  ])("%s with %j hidden: %s", (tag, hidden, expected) => {
    expect(isTagHidden(tag, [hidden])).toBe(expected);
  });

  it("applies only rows with a valid tag that no earlier row has", () => {
    const rows = [hide("a"), hide(""), hide("1"), hide("A", false), hide("b")];
    expect(rows.map((_, i) => hiddenTagProblem(rows, i))).toEqual([null, "empty", "invalid", "repeated", null]);
    expect(validHiddenTags(rows).map((r) => r.tag)).toEqual(["a", "b"]);
  });

  it("reads saved rows, without the # and with their sub-tags unless turned off", () => {
    expect(toHiddenTags(undefined)).toEqual([]);
    expect(toHiddenTags([{ tag: "#a" }, { tag: "b", includeSubtags: false }, { tag: 1 }, null])).toEqual([hide("a"), hide("b", false)]);
  });
});
