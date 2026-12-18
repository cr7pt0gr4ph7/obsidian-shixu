// Touch and mobile helpers: coarse pointer detection and swipe-to-close for drawers
let coarseQuery: { matchMedia: typeof window.matchMedia; query: MediaQueryList } | null = null;

/** Whether the primary pointer is coarse (touch). Called for every task row, so the media query is created once (per `matchMedia`, which tests replace) */
export function isCoarsePointer(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  if (coarseQuery?.matchMedia !== window.matchMedia) coarseQuery = { matchMedia: window.matchMedia, query: window.matchMedia("(pointer: coarse)") };
  return coarseQuery.query.matches;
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
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if ((dir === "left" && dx < -65) || (dir === "right" && dx > 65)) {
        onClose();
      }
    }
  }, { passive: true, signal: ac.signal });
  return () => ac.abort();
}
