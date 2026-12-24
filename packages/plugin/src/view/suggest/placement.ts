import { AbstractInputSuggest, Platform } from "obsidian";
import { platformChoiceApplies, type PlatformChoice } from "#obsidian-plugin/settings/index";

/** Gap between the input and the popup, and margin to the window edges, as Obsidian uses them */
const GAP = 5;
const EDGE_MARGIN = 10;

/** Where an open suggestion popup sits: above or below its input, and its left edge relative to the input's */
export type SuggestPlacement = { side: "above" | "below"; dx: number };

type Rect = { top: number; bottom: number; left: number };

/**
 * Space the popup may use, in the coordinates of its offset parent: `top`/`bottom` and `left`/`right` are the
 * usable edges (window edges minus margins and safe areas), `height` the full visible height (for `bottom` styles)
 */
export type SuggestBounds = { top: number; bottom: number; left: number; right: number; height: number };

export type SuggestLayout = {
  placement: SuggestPlacement;
  left: number;
  /** Set for a popup below the input */
  top: number | null;
  /** Set for a popup above the input (its distance from the bottom of the offset parent) */
  bottom: number | null;
  /** Set when the popup fits on neither side and has to scroll */
  maxHeight: number | null;
};

/**
 * Places a suggestion popup of the given size next to its input. Without a previous placement it follows Obsidian's
 * own rule (below if it fits, else above if it fits, else on the side with more room, scrolling). With one, the popup
 * stays on the same side and at the same horizontal offset as long as it fits there, so it doesn't jump around while
 * the suggestions change during typing; it only moves when it has grown too large for its place.
 */
// @tg: implements:: [[openspec:main-view#Stable suggestion popups]]
export function layoutSuggest(
  input: Rect,
  size: { width: number; height: number },
  bounds: SuggestBounds,
  prev: SuggestPlacement | null
): SuggestLayout {
  const spaceAbove = input.top - bounds.top;
  const spaceBelow = bounds.bottom - input.bottom;
  const fits = { above: spaceAbove >= size.height + GAP, below: spaceBelow >= size.height + GAP };
  let side: SuggestPlacement["side"];
  if (prev && fits[prev.side]) side = prev.side;
  else if (fits.below) side = "below";
  else if (fits.above) side = "above";
  else side = spaceAbove > spaceBelow ? "above" : "below";
  const fitsSide = fits[side];

  // Keep the previous offset (it was only ever moved left to make room); move further only when it doesn't fit
  let left = input.left + (prev?.dx ?? 0);
  if (left + size.width > bounds.right) left = bounds.right - size.width;
  if (left < bounds.left) left = bounds.left;

  return {
    placement: { side, dx: left - input.left },
    left,
    top: side === "below" ? Math.max(input.bottom, bounds.top) + GAP : null,
    bottom: side === "above" ? bounds.height - (Math.min(input.top, bounds.bottom) - GAP) : null,
    maxHeight: fitsSide ? null : (side === "above" ? spaceAbove : spaceBelow) - GAP,
  };
}

/** Reads a pixel value from a CSS custom property, 0 if unset */
function cssPx(el: HTMLElement, name: string): number {
  const n = parseInt(getComputedStyle(el).getPropertyValue(name));
  return Number.isNaN(n) ? 0 : n;
}

/** The space a popup inside this offset parent may use, like Obsidian computes it */
function boundsOf(parent: HTMLElement): SuggestBounds {
  const win = parent.ownerDocument.defaultView ?? window;
  const r = parent.getBoundingClientRect();
  let top = parent.scrollTop + EDGE_MARGIN;
  let bottom = parent.scrollTop + parent.clientHeight - EDGE_MARGIN;
  let left = parent.scrollLeft + EDGE_MARGIN;
  let right = parent.scrollLeft + parent.clientWidth - EDGE_MARGIN;
  const insetTop = cssPx(parent, "--safe-area-inset-top");
  const insetBottom = cssPx(parent, "--safe-area-inset-bottom");
  const insetLeft = cssPx(parent, "--safe-area-inset-left");
  const insetRight = cssPx(parent, "--safe-area-inset-right");
  if (insetTop > r.top) top += insetTop - r.top;
  if (insetBottom > win.innerHeight - r.bottom) bottom -= insetBottom - (win.innerHeight - r.bottom);
  if (insetLeft > r.left) left += insetLeft - r.left;
  if (insetRight > win.innerWidth - r.right) right -= insetRight - (win.innerWidth - r.right);
  return { top, bottom, left, right, height: parent.scrollTop + parent.clientHeight };
}

let stablePopups: PlatformChoice = "on";

/** On which devices `StableInputSuggest` keeps its popups in place (setting "Keep suggestion popups in place") */
export function setStableSuggestPopups(choice: PlatformChoice) {
  stablePopups = choice;
}

/** Whether `StableInputSuggest` keeps its popups in place on this device */
export function stableSuggestPopups(): boolean {
  return platformChoiceApplies(stablePopups, Platform.isMobile);
}

/** Obsidian's internal members used here; not part of obsidian.d.ts, so each may be missing */
type SuggestInternals = {
  suggestEl?: HTMLElement;
  reposition?: (rect: Rect) => void;
};

/**
 * Input suggestions whose popup keeps its place while it is open. Obsidian places the popup anew for every change
 * of the suggestions, so a long list opened above the input jumped below it once typing made it short enough, and
 * a popup pushed left by the window edge jumped back when it got narrower. This keeps the side and horizontal
 * position chosen when the popup opened, and only moves it when it no longer fits there.
 *
 * Relies on Obsidian's internal `reposition(rect)` and `suggestEl`; without them, for right-to-left text, or on devices
 * where the setting "Keep suggestion popups in place" is off, Obsidian's own placement is used.
 */
export abstract class StableInputSuggest<T> extends AbstractInputSuggest<T> {
  private placement: SuggestPlacement | null = null;

  /** Overrides Obsidian's internal placement, which `open()` and scrolling call with the input's rect */
  reposition(rect: Rect) {
    const base = (AbstractInputSuggest.prototype as unknown as SuggestInternals).reposition;
    const el = (this as unknown as SuggestInternals).suggestEl;
    if (!stableSuggestPopups() || !el || getComputedStyle(el).direction === "rtl") {
      this.placement = null;
      base?.call(this, rect);
      return;
    }
    el.show();
    el.style.maxHeight = "";
    const parent = (el.offsetParent as HTMLElement | null) ?? el.ownerDocument.documentElement;
    const layout = layoutSuggest(
      rect,
      { width: el.offsetWidth, height: el.offsetHeight },
      boundsOf(parent),
      this.placement
    );
    this.placement = layout.placement;
    el.style.left = `${layout.left}px`;
    el.style.right = "";
    el.style.top = layout.top === null ? "" : `${layout.top}px`;
    el.style.bottom = layout.bottom === null ? "" : `${layout.bottom}px`;
    el.style.maxHeight = layout.maxHeight === null ? "" : `${layout.maxHeight}px`;
    // Obsidian's subclass remembers the rect to notice when the input moves while scrolling
    (this as unknown as { lastRect?: Rect }).lastRect = rect;
  }

  close() {
    super.close();
    this.placement = null;
  }
}
