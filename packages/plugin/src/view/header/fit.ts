// Keeps the header on one line: collapses its controls step by step at breakpoints measured from its content, down
// to the phone header, and turns the sidebar into a drawer when the view is narrow as well.

/** Widest window that always gets the phone layout, and widest view whose sidebar may become a drawer */
export const PHONE_MAX_WIDTH = 760;

/**
 * Classes set on `.qx-header`, one per collapse step, in the order they are applied:
 * 1. "Report", sort, "Groups", "Undo" and "Batch" buttons show only their icon; "Exit batch" keeps its label,
 * 2. the day span buttons read "1", "3", "7",
 * 3. "Exit batch" shows only its icon too; saves nothing outside batch mode, so it is never picked then,
 * 4. the `⋯` button appears and takes over everything but the search box, the date navigation, the day spans
 *    and the layout switch,
 * 5. the phone header: a single row with menu, search and `⋯` buttons.
 * Step n keeps the classes of all steps before it.
 */
export const HEADER_COMPACT_CLASSES = ["qx-cmp-btns", "qx-cmp-span", "qx-cmp-exit", "qx-cmp-more", "qx-cmp-phone"] as const;

/** Class on `.qx-root` while the sidebar is a drawer */
export const RAIL_DRAWER_CLASS = "qx-rail-drawer";

/** The narrowest board the sidebar stays beside; in a view that would give it less, the sidebar becomes a drawer */
export const BOARD_MIN_WIDTH = 360;

/**
 * Class on the view's container (the parent of `.qx-root`) while the view is at most `PHONE_MAX_WIDTH` wide: the
 * phone styles of boards, task groups and the detail drawer apply then, in a window of any width
 */
export const NARROW_VIEW_CLASS = "qx-narrow-view";

/** Class on `.qx-header` while `measureHeader()` lays it out on one line at its natural width */
export const HEADER_MEASURE_CLASS = "qx-header-measure";

/** How much wider the search box gets while it is focused: the difference of its two widths in _controls.scss */
export const SEARCH_GROWTH = 48;

/**
 * Class on `.qx-header` while it fits on one line, but would not with `SEARCH_GROWTH` more: the focused search box
 * then takes the place of the row toggles next to it instead of getting wider
 */
export const SEARCH_TIGHT_CLASS = "qx-search-tight";

/**
 * The header's breakpoints: the width it needs on one line with no collapse step, with the first step, and so
 * on up to the last step before the phone header (which always fits). Measured with wrapping turned off, so
 * the header's own layout plays no part, and with the search box as wide as without the focus; measure again
 * whenever its content changes, not when its width does.
 */
export function measureHeader(el: HTMLElement): number[] {
  const kept = HEADER_COMPACT_CLASSES.filter((c) => el.classList.contains(c));
  el.classList.remove(...HEADER_COMPACT_CLASSES);
  el.classList.add(HEADER_MEASURE_CLASS);
  const widths: number[] = [];
  for (let level = 0; level < HEADER_COMPACT_CLASSES.length; level++) {
    if (level > 0) el.classList.add(HEADER_COMPACT_CLASSES[level - 1]);
    widths.push(Math.ceil(el.getBoundingClientRect().width));
  }
  el.classList.remove(HEADER_MEASURE_CLASS, ...HEADER_COMPACT_CLASSES);
  el.classList.add(...kept);
  return widths;
}

/** The fewest collapse steps whose breakpoint fits in `width`: all of them (the phone header) if none does */
// @tg: implements:: [[openspec:main-view#Header stays on one line]]
export function headerLevel(breakpoints: readonly number[], width: number): number {
  const level = breakpoints.findIndex((w) => w <= width);
  return level < 0 ? HEADER_COMPACT_CLASSES.length : level;
}

/** Sets the classes of the first `level` collapse steps on the header and removes the others */
export function applyHeaderLevel(el: HTMLElement, level: number) {
  HEADER_COMPACT_CLASSES.forEach((c, i) => el.classList.toggle(c, i < level));
}

/**
 * The width the sidebar has now: `--qx-rail-width` on the sidebar element `rail`, which follows the pointer while
 * the sidebar is dragged (the setting is only saved on release), or `fallback` (the saved width) when it isn't set.
 */
export function currentRailWidth(rail: HTMLElement | null, fallback: number): number {
  const w = parseFloat(rail?.style.getPropertyValue("--qx-rail-width") ?? "");
  return isFinite(w) ? w : fallback;
}

/** The width the header has beside the sidebar: the view's width less its padding and `railWidth` */
export function widthBesideRail(root: HTMLElement, railWidth: number): number {
  const style = (root.ownerDocument.defaultView ?? window).getComputedStyle(root);
  const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
  return root.clientWidth - padding - railWidth;
}

/**
 * Picks the header's collapse level from its breakpoints and decides whether the sidebar is a drawer, setting
 * the step classes on `header` and `RAIL_DRAWER_CLASS` on `root`.
 *
 * Windows at most `PHONE_MAX_WIDTH` wide always get the phone header and the drawer. Otherwise the level is the
 * one whose breakpoint fits beside the sidebar, whether the sidebar is shown or a drawer, so the result depends
 * on the widths alone and hiding the sidebar can't switch it back; the sidebar becomes a drawer once the header
 * is the phone header and the view is at most `PHONE_MAX_WIDTH` wide. In such a view the header is also the phone header
 * when the board would get less than `BOARD_MIN_WIDTH`: short headers ("Statistics") fit beside the sidebar when the board
 * no longer does, and only the phone header has the button that opens the drawer.
 *
 * Also sets `SEARCH_TIGHT_CLASS` on `header` when the chosen level leaves too little room for the focused search box.
 */
// @tg: implements:: [[openspec:main-view#Focused search box]]
// @tg: implements:: [[openspec:mobile#Phone layout]] {reviewed: "fp:e3b276ff24d1"}
export function fitLayout(root: HTMLElement, header: HTMLElement, breakpoints: readonly number[], railWidth: number, phoneWindow: boolean): { level: number; drawer: boolean } {
  const width = widthBesideRail(root, railWidth);
  const narrow = root.clientWidth <= PHONE_MAX_WIDTH;
  const level = phoneWindow || (narrow && width < BOARD_MIN_WIDTH) ? HEADER_COMPACT_CLASSES.length : headerLevel(breakpoints, width);
  const drawer = phoneWindow || (level === HEADER_COMPACT_CLASSES.length && narrow);
  applyHeaderLevel(header, level);
  header.classList.toggle(SEARCH_TIGHT_CLASS, level < HEADER_COMPACT_CLASSES.length && width < breakpoints[level] + SEARCH_GROWTH);
  root.classList.toggle(RAIL_DRAWER_CLASS, drawer);
  markNarrowView(root);
  return { level, drawer };
}

/** Set `NARROW_VIEW_CLASS` on the parent of `root` by the width of the view alone */
// @tg: implements:: [[openspec:mobile#Phone layout]]
// @tg: implements:: [[decisions#Phone rules follow a class on the view]]
export function markNarrowView(root: HTMLElement) {
  root.parentElement?.classList.toggle(NARROW_VIEW_CLASS, root.clientWidth > 0 && root.clientWidth <= PHONE_MAX_WIDTH);
}

/** Whether the window `el` is shown in is at most `PHONE_MAX_WIDTH` wide */
export function isPhoneWindow(el: HTMLElement): boolean {
  const win = el.ownerDocument.defaultView ?? window;
  return !!win.matchMedia?.(`(max-width: ${PHONE_MAX_WIDTH}px)`).matches;
}
