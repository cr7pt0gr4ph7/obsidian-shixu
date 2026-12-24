// Unit tests for the sort orders of the sidebar groups (src/sidebar/sort.ts)
import { describe, expect, it } from "vitest";
import { MANUAL_SORTS, TAG_SORTS, compareNames, nextSort, sortItems, validSort } from "#obsidian-plugin/sidebar/sort";

describe("sidebar sort orders", () => {
  // @tg: verifies:: [[openspec:sidebar#List and tag sort order]]
  it("cycles through the orders of a group", () => {
    expect([nextSort(MANUAL_SORTS, "manual"), nextSort(MANUAL_SORTS, "name"), nextSort(MANUAL_SORTS, "count")]).toEqual(["name", "count", "manual"]);
    expect([nextSort(TAG_SORTS, "name"), nextSort(TAG_SORTS, "count"), nextSort(TAG_SORTS, "manual")]).toEqual(["count", "name", "name"]);
  });

  it("keeps only a saved order the group has", () => {
    expect([validSort(TAG_SORTS, "name", "count"), validSort(TAG_SORTS, "manual", "count"), validSort(MANUAL_SORTS, undefined, "manual")]).toEqual(["name", "count", "manual"]);
  });

  it("compares names with case ignored and numbers in numeric order", () => {
    expect(["b", "a10", "A2", "B1"].sort(compareNames)).toEqual(["A2", "a10", "b", "B1"]);
  });

  it("sorts by count with ties in the given order or by name", () => {
    const items = [{ n: "c", k: 1 }, { n: "b", k: 2 }, { n: "a", k: 1 }];
    const names = (sort: "manual" | "name" | "count", nameTies = false) => sortItems(items, sort, (x) => x.n, (x) => x.k, nameTies).map((x) => x.n);
    expect(names("manual")).toEqual(["c", "b", "a"]);
    expect(names("name")).toEqual(["a", "b", "c"]);
    expect(names("count")).toEqual(["b", "c", "a"]);
    expect(names("count", true)).toEqual(["b", "a", "c"]);
  });
});
