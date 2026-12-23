// Touch and mobile helpers: coarse pointer detection, swipe-to-close for drawers and the decisions of row swipes
// (the gesture itself is in task/swipe.ts)
let coarseQuery: { matchMedia: typeof window.matchMedia; query: MediaQueryList } | null = null;

/** Whether the primary pointer is coarse (touch). Called for every task row, so the media query is created once (per `matchMedia`, which tests replace) */
export function isCoarsePointer(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  if (coarseQuery?.matchMedia !== window.matchMedia) coarseQuery = { matchMedia: window.matchMedia, query: window.matchMedia("(pointer: coarse)") };
  return coarseQuery.query.matches;
}

/** Call `fn` when the primary pointer changes between fine and coarse; returns the function that stops it */
export function onPointerTypeChange(fn: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia("(pointer: coarse)");
  if (typeof query.addEventListener !== "function") return () => {};
  query.addEventListener("change", fn);
  return () => query.removeEventListener("change", fn);
}

/** Bind a swipe-to-close gesture to the mobile drawer (strictly requires horizontal movement to exceed vertical, never interfering with normal vertical scrolling) */
export function bindDrawerSwipeClose(el: HTMLElement, dir: "left" | "right", onClose: () => void): () => void {
  const ac = new AbortController();
  let sx = 0;
  let sy = 0;
  let tracking = false;
  el.addEventListener("touchstart", (ev) => {
    if (ev.touches.length !== 1) return;
    sx = ev.touches[0].clientX;
    sy = ev.touches[0].clientY;
    tracking = true;
  }, { passive: true, signal: ac.signal });
  el.addEventListener("touchend", (ev) => {
    if (!tracking || !ev.changedTouches.length) return;
    tracking = false;
    const dx = ev.changedTouches[0].clientX - sx;
    const dy = ev.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > DRAWER_SWIPE_PX && Math.abs(dx) > Math.abs(dy) * SWIPE_RATIO) {
      if ((dir === "left" && dx < -DRAWER_SWIPE_PX) || (dir === "right" && dx > DRAWER_SWIPE_PX)) {
        onClose();
      }
    }
  }, { passive: true, signal: ac.signal });
  return () => ac.abort();
}

// ---------- Swipes on task rows ----------

/** A drawer closes on a swipe of this many pixels (`bindDrawerSwipeClose`) */
export const DRAWER_SWIPE_PX = 65;
/** Movement after which a touch on a task row is decided: a swipe, or left to scrolling for good */
export const SWIPE_DECIDE_PX = 10;
/** A swipe must move this many times further sideways than vertically (the drawers' rule) */
export const SWIPE_RATIO = 1.5;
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

/** Whether the system asks for reduced motion */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Short vibration, where the device has one */
export function vibrate(ms: number) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator && typeof navigator.vibrate === "function") navigator.vibrate(ms);
  } catch (e) {
    console.debug(e);
  }
}

/**
 * The long press of the row being touched: a row registers how to cancel it when a touch starts, and a recognized
 * swipe cancels it. The row's own touch handlers don't see the swipe's later events (the board keeps them)
 */
let pendingLongPress: (() => void) | null = null;

export function setPendingLongPress(cancel: (() => void) | null) {
  pendingLongPress = cancel;
}

export function cancelPendingLongPress() {
  const cancel = pendingLongPress;
  pendingLongPress = null;
  cancel?.();
}
