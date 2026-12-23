// Placement of the popovers opened from the menus of the detail drawer's "Complete" and "Failed" buttons

import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";

/**
 * Places a popover above `anchor` inside its offset parent, focuses its first text or date field and calls `onOutside`
 * on a pointer press outside it. It is positioned absolutely in the drawer's parent, because the drawer's backdrop
 * filter would make a fixed position relative to the drawer anyway.
 */
export function placeAbove(anchor: HTMLElement, onOutside: () => void): Attachment<HTMLElement> {
  return (el) =>
    untrack(() => {
      const parent = (el.offsetParent as HTMLElement | null) ?? el.parentElement;
      if (parent) {
        const p = parent.getBoundingClientRect();
        const a = anchor.getBoundingClientRect();
        el.style.left = `${Math.max(8, Math.min(a.left - p.left, p.width - el.offsetWidth - 8))}px`;
        el.style.bottom = `${Math.max(8, p.bottom - a.top + 6)}px`;
      }
      el.querySelector<HTMLElement>("input, textarea")?.focus();
      const outside = (ev: PointerEvent) => {
        if (!el.contains(ev.target as Node)) onOutside();
      };
      document.addEventListener("pointerdown", outside, true);
      return () => document.removeEventListener("pointerdown", outside, true);
    });
}
