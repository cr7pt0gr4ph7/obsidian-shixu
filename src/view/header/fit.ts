// Keeps the header on one line: collapses its controls step by step while it wraps.

/**
 * Classes set on `.sx-header`, one per collapse step, in the order they are applied:
 * 1. "Report", sort, "Batch" and "Groups" buttons show only their icon,
 * 2. "Hide completed" becomes an icon button,
 * 3. the day span buttons read "1", "3", "7".
 * Step n keeps the classes of all steps before it.
 */
export const HEADER_COMPACT_CLASSES = ["sx-cmp-btns", "sx-cmp-toggle", "sx-cmp-span"] as const;

/** Whether the visible children of a wrapping flex container sit on more than one line */
export function isWrapped(el: HTMLElement): boolean {
  const rects = Array.from(el.children)
    .filter((c) => c.getClientRects().length > 0)
    .map((c) => c.getBoundingClientRect());
  if (rects.length < 2) return false;
  // Items on one line are centered on it, so each overlaps the tallest; items on another line don't
  const tallest = rects.reduce((a, b) => (b.height > a.height ? b : a));
  return rects.some((r) => r.bottom <= tallest.top + 0.5 || r.top >= tallest.bottom - 0.5);
}

/**
 * Applies the fewest collapse steps that keep the header on one line (all of them if it wraps even
 * then) and returns how many it applied.
 */
// @tg: implements:: [[openspec:main-view#Header stays on one line]]
export function fitHeader(el: HTMLElement): number {
  el.classList.remove(...HEADER_COMPACT_CLASSES);
  let level = 0;
  while (level < HEADER_COMPACT_CLASSES.length && isWrapped(el)) {
    el.classList.add(HEADER_COMPACT_CLASSES[level]);
    level++;
  }
  return level;
}
