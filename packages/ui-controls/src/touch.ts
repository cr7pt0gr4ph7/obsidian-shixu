// Touch helpers: coarse pointer detection, swipe-to-close for drawers, reduced motion and vibration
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

/** A drawer closes on a swipe of this many pixels (`bindDrawerSwipeClose`) */
export const DRAWER_SWIPE_PX = 65;
/** A swipe must move this many times further sideways than vertically */
export const SWIPE_RATIO = 1.5;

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
 * The long press being waited for: `longPress` registers how to cancel it when a touch starts, and a recognized
 * swipe cancels it. Its own touch handlers don't see the swipe's later events (the board keeps them)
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
