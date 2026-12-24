import { describe, expect, it } from "vitest";
import { canonicalRepeat, nextOccurrence } from "#obsidian-plugin/parser/repeat";

const NOW = "2026-12-05"; // Saturday

describe("nextOccurrence", () => {
  it.each([
    ["every day", "2026-12-05", "2026-12-06"],
    ["every week", "2026-12-05", "2026-12-12"],
    ["every month", "2026-12-05", "2027-01-05"],
    ["every month", "2026-11-01", "2027-01-01"], // overdue: rolls forward into the future
  ])("%s from %s → %s", (rule, from, next) => {
    expect(nextOccurrence(rule, from, NOW)).toBe(next);
  });

  it.each([
    ["every month on the 15th", "2026-12-15", "2027-01-15"],
    ["every 2 weeks on Tuesday, Friday", "2026-12-04", "2026-12-18"],
    ["every day when done", "2026-12-15", "2026-12-16"],
    ["every week until June 30, 2027", "2026-12-15", "2026-12-22"],
    ["every week for 10 times", "2026-12-15", "2026-12-22"],
  ])("advances %s by the standard rule it starts with", (rule, from, next) => {
    expect(nextOccurrence(rule, from, NOW)).toBe(next);
  });

  it.each(["每天", "every other week", "every week-ish", "every week Foo"])("gives the next day for the custom rule %s", (rule) => {
    expect(nextOccurrence(rule, "2026-12-15", NOW)).toBe("2026-12-16");
  });
});

describe("canonicalRepeat", () => {
  it("normalizes interval 1", () => expect(canonicalRepeat("every 1 week")).toBe("every week"));
  it("returns null for non-trivial intervals", () => expect(canonicalRepeat("every 2 weeks")).toBeNull());
  it("returns the standard rule in front of a continuation", () => expect(canonicalRepeat("every month on the 15th")).toBe("every month"));
  it("returns null for an interval with a continuation", () => expect(canonicalRepeat("every 2 weeks on Friday")).toBeNull());
});
