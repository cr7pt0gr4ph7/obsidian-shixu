// Arrow keys and swipes in a palette: the grids of colors and icons in the list and context dialogs
import type { Attachment } from "svelte/attachments";
import { decideSwipe, nearScreenEdge } from "#obsidian-plugin/view/mobile";

/** A swipe released past this distance turns the page */
export const SWIPE_PAGE_PX = 40;

/**
 * Swipes on a palette with pages: `turn` gets 1 for a swipe to the left (the next page) and -1 for one to the right.
 * What counts as a swipe is decided like on a task row, and Obsidian doesn't see one here either.
 */
// @tg: implements:: [[openspec:task-lists#Swipes on the icons]]
export function pageSwipes(turn: (by: 1 | -1) => void): Attachment<HTMLElement> {
  return (el) => {
    const ac = new AbortController();
    let touch: { x: number; y: number; state: ReturnType<typeof decideSwipe> } | null = null;
    /** Keep a swipe from scrolling, from choosing the icon under the finger and from Obsidian's sidebars */
    const keep = (ev: TouchEvent) => {
      if (ev.cancelable) ev.preventDefault();
      ev.stopPropagation();
    };
    el.addEventListener("touchstart", (ev) => {
      const p = ev.touches[0];
      touch = ev.touches.length === 1 && !nearScreenEdge(p.clientX, window.innerWidth) ? { x: p.clientX, y: p.clientY, state: "pending" } : null;
    }, { passive: true, signal: ac.signal });
    el.addEventListener("touchmove", (ev) => {
      if (!touch) return;
      const p = ev.touches[0];
      if (touch.state === "pending") touch.state = decideSwipe(p.clientX - touch.x, p.clientY - touch.y);
      if (touch.state === "swipe") keep(ev);
    }, { passive: false, signal: ac.signal });
    el.addEventListener("touchend", (ev) => {
      const t = touch;
      touch = null;
      if (t?.state !== "swipe") return;
      keep(ev);
      const dx = ev.changedTouches[0].clientX - t.x;
      if (Math.abs(dx) >= SWIPE_PAGE_PX) turn(dx < 0 ? 1 : -1);
    }, { signal: ac.signal });
    el.addEventListener("touchcancel", () => (touch = null), { signal: ac.signal });
    return () => ac.abort();
  };
}

/** Where an arrow key leads: a choice by its index, or the row in which the left or right edge was passed */
export type PaletteMove = { to: number } | { past: "left" | "right"; row: number };

/** The buttons in the first row. The number of columns is up to the stylesheet (phones have fewer), so it is read from the layout */
export function paletteColumns(buttons: readonly HTMLElement[]): number {
  const bottom = buttons[0]?.getBoundingClientRect().bottom ?? 0;
  return buttons.filter((b) => b.getBoundingClientRect().top < bottom).length || buttons.length;
}

/** What an arrow key does on choice `from` of `count` in rows of `columns`; null for another key and at the top and bottom edge */
// @tg: implements:: [[openspec:task-lists#Keyboard in the color and icon palettes]]
export function paletteMove(key: string, from: number, count: number, columns: number): PaletteMove | null {
  const row = Math.floor(from / columns);
  switch (key) {
    case "ArrowLeft":
      return from % columns ? { to: from - 1 } : { past: "left", row };
    case "ArrowRight":
      return from % columns < columns - 1 && from + 1 < count ? { to: from + 1 } : { past: "right", row };
    case "ArrowUp":
      return row ? { to: from - columns } : null;
    case "ArrowDown":
      // From above the gap of a shorter last row to its last choice
      return row < Math.floor((count - 1) / columns) ? { to: Math.min(from + columns, count - 1) } : null;
    default:
      return null;
  }
}
