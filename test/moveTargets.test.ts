import { describe, expect, it } from "vitest";
import { moveTargets } from "../src/view/task/row";

const NAMES = ["A1", "B/B1", "B/Sub/B11", "B/Sub/B22", "B/Sub/Sub/B111", "B/Sub/Sub/B112", "C1", "C2", "D/Sub/D1", "E1"];

describe("moveTargets", () => {
  // @tg: verifies:: [[openspec:task-rows#Task menu#Move to list in folders]]
  it("keeps top-level lists, makes one entry per folder with direct lists and inlines single-list folders", () => {
    expect(moveTargets(NAMES)).toEqual([
      { kind: "list", name: "A1" },
      { kind: "folder", path: "B", lists: [{ name: "B/B1", label: "B1" }] },
      { kind: "folder", path: "B/Sub", lists: [{ name: "B/Sub/B11", label: "B11" }, { name: "B/Sub/B22", label: "B22" }] },
      { kind: "folder", path: "B/Sub/Sub", lists: [{ name: "B/Sub/Sub/B111", label: "B111" }, { name: "B/Sub/Sub/B112", label: "B112" }] },
      { kind: "list", name: "C1" },
      { kind: "list", name: "C2" },
      { kind: "list", name: "D/Sub/D1" },
      { kind: "list", name: "E1" },
    ]);
  });

  it("leaves out the current list but keeps the shape of the folders", () => {
    const targets = moveTargets(NAMES, "B/Sub/Sub/B112");
    expect(targets[3]).toEqual({ kind: "folder", path: "B/Sub/Sub", lists: [{ name: "B/Sub/Sub/B111", label: "B111" }] });
    expect(moveTargets(NAMES, "B/B1").map((t) => (t.kind === "list" ? t.name : t.path))).toEqual(["A1", "B/Sub", "B/Sub/Sub", "C1", "C2", "D/Sub/D1", "E1"]);
    expect(moveTargets(NAMES, "D/Sub/D1").some((t) => t.kind === "list" && t.name === "D/Sub/D1")).toBe(false);
  });

  it("places a folder where its first list is, and folders without own lists contribute only their subfolders", () => {
    expect(moveTargets(["X/a", "Top", "X/Y/b", "X/Y/c"])).toEqual([
      { kind: "folder", path: "X", lists: [{ name: "X/a", label: "a" }] },
      { kind: "folder", path: "X/Y", lists: [{ name: "X/Y/b", label: "b" }, { name: "X/Y/c", label: "c" }] },
      { kind: "list", name: "Top" },
    ]);
    expect(moveTargets(["P/Q/a", "P/R/b"])).toEqual([
      { kind: "list", name: "P/Q/a" },
      { kind: "list", name: "P/R/b" },
    ]);
  });
});
