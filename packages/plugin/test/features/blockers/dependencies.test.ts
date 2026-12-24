// Unit tests for the link helpers of src/features/blockers/dependencies.ts and src/store.ts
import { describe, expect, it } from "vitest";
import { parseLink } from "#obsidian-plugin/features/blockers/dependencies";
import { splitFieldList, wikilinkInner } from "@quiet-tasks/task-parser/format/options";

describe("parseLink", () => {
  it.each([
    ["Work#^inv1", { path: "Work", block: "inv1", alias: null, text: "Work#^inv1" }],
    ["Lists/Work#^inv1|Send invoice", { path: "Lists/Work", block: "inv1", alias: "Send invoice", text: "Lists/Work#^inv1" }],
    ["#^b1", { path: "", block: "b1", alias: null, text: "#^b1" }],
    ["Move", { path: "Move", block: null, alias: null, text: "Move" }],
    ["Move#Heading", { path: "Move", block: null, alias: null, text: "Move#Heading" }],
  ])("splits %s", (inner, expected) => {
    expect(parseLink(inner)).toEqual(expected);
  });
});

describe("splitFieldList", () => {
  it("splits at commas outside wikilinks and trims the parts", () => {
    expect(splitFieldList(" [[Alice|A, B]],Bob Smith , ,[[C]]")).toEqual(["[[Alice|A, B]]", "Bob Smith", "[[C]]"]);
  });

  it("recognizes a single wikilink", () => {
    expect(wikilinkInner(" [[Work#^a1]] ")).toBe("Work#^a1");
    expect(wikilinkInner("[[a]] [[b]]")).toBeNull();
    expect(wikilinkInner("Bob")).toBeNull();
  });
});
