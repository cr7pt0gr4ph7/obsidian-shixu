// Tab in the task details: the board behind the open drawer is covered, so Tab and Shift+Tab go round inside it
import type { Attachment } from "svelte/attachments";
import { isImeEvent } from "@quiet-tasks/ui-controls/ime";

const TABBABLE = "a[href], button, input, select, textarea, [tabindex]";

function tabStops(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) => el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled && (el.checkVisibility?.({ visibilityProperty: true }) ?? true)
  );
}

/**
 * Keep Tab inside the element: from its last control Tab goes to the first, and Shift+Tab the other way round. With the
 * focus behind it, on the row that was clicked or nowhere, Tab enters it. A popover opened from it goes round inside
 * itself. Everywhere else, such as in a dialog above it or another pane, and between two controls, the browser moves
 * the focus as always.
 */
// @tg: implements:: [[openspec:task-detail#Tab stays in the details]]
export const keepTab: Attachment<HTMLElement> = (el) => {
  const doc = el.ownerDocument;
  const onkeydown = (ev: KeyboardEvent) => {
    if (ev.key !== "Tab" || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey || isImeEvent(ev)) return;
    const target = ev.target as HTMLElement;
    const popover = target.closest<HTMLElement>(".qx-popover");
    const inside = !!popover || el.contains(target);
    if (!inside) {
      const nowhere = target === doc.body && !doc.querySelector(".modal-container, .menu");
      const behind = !!el.closest(".qx-root, .modal")?.contains(target);
      // In a tab that is not shown
      if (!(nowhere || behind) || !(el.checkVisibility?.() ?? true)) return;
    }
    const stops = tabStops(popover ?? el);
    if (!stops.length) return;
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (inside && target !== (ev.shiftKey ? first : last)) return;
    ev.preventDefault();
    (ev.shiftKey ? last : first).focus();
  };
  doc.addEventListener("keydown", onkeydown);
  return () => doc.removeEventListener("keydown", onkeydown);
};
