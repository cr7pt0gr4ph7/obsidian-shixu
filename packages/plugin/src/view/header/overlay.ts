// The filter bar lies over the top of the board instead of above it, so that showing, hiding or wrapping it
// doesn't move the tasks the user is looking at
import type { Attachment } from "svelte/attachments";

/**
 * Pad the board's content by the filter bar's height `h` (`--qx-filterbar-h` on the view's body), so that
 * scrolled to the top it is shown below the bar. When the board is scrolled down, scroll it by the change
 * in height as well, so that its content stays where it was on screen
 */
// @tg: implements:: [[openspec:main-view#Filter bar overlay]]
export function applyFilterBarHeight(body: HTMLElement, board: HTMLElement | null, prev: number, h: number) {
  if (h === prev) return;
  const top = board?.scrollTop ?? 0;
  // Chromium's scroll anchoring could also adjust the position: turn it off while adjusting it here
  if (board && top > 0) board.style.overflowAnchor = "none";
  body.style.setProperty("--qx-filterbar-h", `${h}px`);
  if (board && top > 0) {
    board.scrollTop = top + h - prev;
    const restore = () => (board.style.overflowAnchor = "");
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(restore);
    else setTimeout(restore);
  }
}

/** Attachment for the element holding the filter bar: follows its height (see `applyFilterBarHeight`) */
export function filterBarOverlay(board: () => HTMLElement | null): Attachment<HTMLElement> {
  return (el) => {
    const body = el.parentElement;
    if (!body) return;
    let h = 0;
    const sync = () => {
      const next = el.offsetHeight;
      applyFilterBarHeight(body, board(), h, next);
      h = next;
    };
    sync();
    // Resize observers run after layout and before paint: the board is moved in the same frame as the bar
    if (typeof ResizeObserver !== "function") return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  };
}
