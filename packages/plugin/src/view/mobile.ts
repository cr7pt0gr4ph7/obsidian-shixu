// The decisions of swipes on task rows (the gesture itself is in task/swipe.ts). A swipe must move `SWIPE_RATIO` times
// further sideways than vertically, like the one that closes a drawer
import { SWIPE_RATIO } from "@quiet-tasks/ui-controls/touch";

/** Movement after which a touch on a task row is decided: a swipe, or left to scrolling for good */
export const SWIPE_DECIDE_PX = 10;
/** Touches that start this close to the left or right edge of the screen belong to Obsidian and the system */
export const SWIPE_EDGE_PX = 24;
/** A right swipe released past this distance completes or reopens the task */
export const SWIPE_COMPLETE_PX = 72;
/** A left swipe released past this distance leaves the tray open */
export const SWIPE_TRAY_OPEN_PX = 40;
/** Width of the open tray at the row's right end */
export const SWIPE_TRAY_PX = 56;

/** Whether a touch starting at `x` is too close to an edge of a screen `width` pixels wide to start a row swipe */
// @tg: implements:: [[openspec:mobile#Swipe recognition]] {confidence: partial}
export function nearScreenEdge(x: number, width: number): boolean {
  return x < SWIPE_EDGE_PX || x > width - SWIPE_EDGE_PX;
}

/**
 * What a touch that moved by (`dx`, `dy`) is: still undecided below 10 pixels, then a swipe when it moved more than 1.5
 * times further sideways than vertically, else a scroll. The caller decides once and keeps the answer for the touch.
 */
// @tg: implements:: [[openspec:mobile#Swipe recognition]] {confidence: partial}
export function decideSwipe(dx: number, dy: number): "pending" | "swipe" | "scroll" {
  if (Math.hypot(dx, dy) < SWIPE_DECIDE_PX) return "pending";
  return Math.abs(dx) > Math.abs(dy) * SWIPE_RATIO ? "swipe" : "scroll";
}

/** What releasing a row moved to `offset` pixels (positive: to the right) does */
export function swipeRelease(offset: number): "complete" | "tray" | "back" {
  if (offset >= SWIPE_COMPLETE_PX) return "complete";
  if (offset <= -SWIPE_TRAY_OPEN_PX) return "tray";
  return "back";
}
