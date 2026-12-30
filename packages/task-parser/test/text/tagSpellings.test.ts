import { describe, expect, it } from "vitest";
import { tagSpellings } from "#task-parser/tagSpellings";
import { hasTag, mergeTags, sameTag } from "#task-parser/text/tags";

const shown = (...tags: string[]) => Object.fromEntries(tagSpellings(tags));

describe("tagSpellings", () => {
  // @tg: verifies:: [[openspec:sidebar#Tags in different cases#One entry for two spellings]]
  it("takes the most used spelling, even if another one comes first", () => expect(shown("Work", "work", "work")).toEqual({ work: "work" }));

  // @tg: verifies:: [[openspec:sidebar#Tags in different cases#Same number of uses]]
  it("takes the first spelling on a tie", () => expect(shown("Work", "work")).toEqual({ work: "Work" }));

  // The expected values are what Obsidian 1.15.1 gives for the same tags
  it("decides each path of nested tags on its own, counting the tags below it", () => {
    expect(shown("work/b", "Work/a", "Work", "work/b", "Work", "work/B", "Work")).toEqual({ work: "Work", "work/a": "Work/a", "work/b": "work/b" });
  });
});

describe("comparing tags", () => {
  it("ignores case, also beyond ASCII", () => {
    expect(sameTag("Büro/Ä", "bÜRO/ä")).toBe(true);
    expect(sameTag("work", "work/a")).toBe(false);
    expect(hasTag(["Work"], "work")).toBe(true);
    expect(hasTag(undefined, "work")).toBe(false);
  });

  it("keeps the first spelling when merging", () => expect(mergeTags(["Work"], ["work", "home", "Home"])).toEqual(["Work", "home"]));
});
