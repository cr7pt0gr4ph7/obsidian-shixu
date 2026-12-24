// The decisions of row swipes (src/view/mobile.ts): when a touch becomes a swipe, the screen edges, what a release does
import { describe, expect, it } from "vitest";
import { SWIPE_RATIO } from "@quiet-tasks/ui-controls/touch";
import { decideSwipe, nearScreenEdge, SWIPE_COMPLETE_PX, SWIPE_DECIDE_PX, SWIPE_EDGE_PX, SWIPE_TRAY_OPEN_PX, swipeRelease } from "#obsidian-plugin/view/mobile";

describe("row swipe decisions", () => {
  it("keeps the thresholds of the spec", () => {
    expect([SWIPE_DECIDE_PX, SWIPE_RATIO, SWIPE_EDGE_PX, SWIPE_COMPLETE_PX, SWIPE_TRAY_OPEN_PX]).toEqual([10, 1.5, 24, 72, 40]);
  });

  it.each([
    [5, 0, "pending"],
    [7, 7, "pending"],
    [10, 0, "swipe"],
    [-10, 0, "swipe"],
    [10, 6, "swipe"],
    [9, 6, "scroll"], // moved 10.8 px, but only 1.5 times sideways
    [3, 10, "scroll"],
    [100, 80, "scroll"],
    [20, 100, "scroll"],
  ] as const)("decides a movement of (%d, %d) as %s", (dx, dy, expected) => {
    expect(decideSwipe(dx, dy)).toBe(expected);
  });

  it.each([
    [10, 400, true],
    [23, 400, true],
    [24, 400, false],
    [200, 400, false],
    [376, 400, false],
    [377, 400, true],
  ])("treats a touch at x = %d on a %d px screen as at the edge: %s", (x, width, expected) => {
    expect(nearScreenEdge(x, width)).toBe(expected);
  });

  it.each([
    [100, "complete"],
    [72, "complete"],
    [71, "back"],
    [0, "back"],
    [-39, "back"],
    [-40, "tray"],
    [-80, "tray"],
  ] as const)("releases a row at %d px as %s", (offset, expected) => {
    expect(swipeRelease(offset)).toBe(expected);
  });
});
