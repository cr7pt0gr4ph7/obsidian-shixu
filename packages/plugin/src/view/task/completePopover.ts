// Placement of the popovers opened from the menus of the detail drawer's "Complete" and "Failed" buttons

import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";
import { onPressOutside, placeAt } from "#obsidian-plugin/view/popover";

/** Places a popover above `anchor`, focuses its first text or date field and calls `onOutside` on a pointer press outside it */
export function placeAbove(anchor: HTMLElement, onOutside: () => void): Attachment<HTMLElement> {
  return (el) =>
    untrack(() => {
      placeAt(el, anchor, "above");
      el.querySelector<HTMLElement>("input, textarea")?.focus();
      return onPressOutside([el], onOutside);
    });
}
