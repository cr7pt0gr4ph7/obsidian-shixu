// Keeps the header on one line: collapses its controls step by step while it wraps, down to the phone header, and
// turns the sidebar into a drawer when the view is narrow as well.

/** Widest window that always gets the phone layout, and widest view whose sidebar may become a drawer */
export const PHONE_MAX_WIDTH = 760;

/**
 * Classes set on `.sx-header`, one per collapse step, in the order they are applied:
 * 1. "Report", sort, "Batch" and "Groups" buttons show only their icon,
 * 2. "Hide completed" becomes an icon button,
 * 3. the day span buttons read "1", "3", "7",
 * 4. the `⋯` button appears and takes over everything but the search box, the date navigation, the day spans
 *    and the layout switch,
 * 5. the phone header: a single row with menu, search and `⋯` buttons.
 * Step n keeps the classes of all steps before it.
 */
export const HEADER_COMPACT_CLASSES = ["sx-cmp-btns", "sx-cmp-toggle", "sx-cmp-span", "sx-cmp-more", "sx-cmp-phone"] as const;

/** Class on `.sx-root` while the sidebar is a drawer */
export const RAIL_DRAWER_CLASS = "sx-rail-drawer";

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
 * Applies the fewest collapse steps that keep the header on one line (all of them if it wraps even then) and
 * returns how many it applied. `phone` applies all of them without measuring; `width` measures the header as if
 * it were at most that wide.
 */
// @tg: implements:: [[openspec:main-view#Header stays on one line]]
export function fitHeader(el: HTMLElement, opts: { phone?: boolean; width?: number } = {}): number {
  el.classList.remove(...HEADER_COMPACT_CLASSES);
  if (opts.phone) {
    el.classList.add(...HEADER_COMPACT_CLASSES);
    return HEADER_COMPACT_CLASSES.length;
  }
  if (opts.width !== undefined) el.style.maxWidth = `${Math.max(0, opts.width)}px`;
  let level = 0;
  while (level < HEADER_COMPACT_CLASSES.length && isWrapped(el)) {
    el.classList.add(HEADER_COMPACT_CLASSES[level]);
    level++;
  }
  if (opts.width !== undefined) el.style.maxWidth = "";
  return level;
}

/**
 * Fits the header and decides whether the sidebar is a drawer, setting `RAIL_DRAWER_CLASS` on `root`.
 *
 * Windows at most `PHONE_MAX_WIDTH` wide always get the phone header and the drawer. Otherwise the header is
 * measured at the width it has next to the sidebar, so hiding the sidebar can't make it fit and switch back; the
 * sidebar becomes a drawer once the header is the phone header and the view is at most `PHONE_MAX_WIDTH` wide.
 * While the sidebar is a drawer, the header spans the whole view and that width less `railWidth` is the width it
 * has beside the sidebar. `root`'s own width is no measure of it: that includes the view's padding.
 */
// @tg: implements:: [[openspec:mobile#Phone layout]]
export function fitLayout(root: HTMLElement, header: HTMLElement, railWidth: number, phoneWindow: boolean): { level: number; drawer: boolean } {
  const width = root.classList.contains(RAIL_DRAWER_CLASS) ? header.getBoundingClientRect().width - railWidth : undefined;
  const level = fitHeader(header, { phone: phoneWindow, width });
  const drawer = phoneWindow || (level === HEADER_COMPACT_CLASSES.length && root.clientWidth <= PHONE_MAX_WIDTH);
  root.classList.toggle(RAIL_DRAWER_CLASS, drawer);
  return { level, drawer };
}

/** Whether the window `el` is shown in is at most `PHONE_MAX_WIDTH` wide */
export function isPhoneWindow(el: HTMLElement): boolean {
  const win = el.ownerDocument.defaultView ?? window;
  return !!win.matchMedia?.(`(max-width: ${PHONE_MAX_WIDTH}px)`).matches;
}
