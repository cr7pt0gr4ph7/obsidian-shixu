import { describe, expect, it } from "vitest";
import { moveTargets } from "../src/view/task/row";

describe("moveTargets", () => {
  it("keeps lists flat when there are no folders", () => {
    expect(moveTargets(["Inbox", "Work"])).toEqual([
      { kind: "list", name: "Inbox" },
      { kind: "list", name: "Work" },
    ]);
  });

  it("groups lists of folders with several entries and keeps lone nested lists by their full name", () => {
    expect(moveTargets(["A1", "B/B1", "B/Sub/B11", "B/Sub/B22", "B/Sub/Sub/B111", "B/Sub/Sub/B112", "C1", "C2", "D/Sub/D1", "E1"])).toEqual([
      { kind: "list", name: "A1" },
      { kind: "folder", path: "B", lists: ["B/B1"] },
      { kind: "folder", path: "B/Sub", lists: ["B/Sub/B11", "B/Sub/B22"] },
      { kind: "folder", path: "B/Sub/Sub", lists: ["B/Sub/Sub/B111", "B/Sub/Sub/B112"] },
      { kind: "list", name: "C1" },
      { kind: "list", name: "C2" },
      { kind: "list", name: "D/Sub/D1" },
      { kind: "list", name: "E1" },
    ]);
  });

  it("puts a folder where its first list is", () => {
    expect(moveTargets(["W/x", "Inbox", "W/y"])).toEqual([
      { kind: "folder", path: "W", lists: ["W/x", "W/y"] },
      { kind: "list", name: "Inbox" },
    ]);
  });
});
