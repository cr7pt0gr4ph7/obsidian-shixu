// The sidebar by keyboard: Up and Down move the focus between its entries, Enter opens the focused one, Space expands
// or collapses it. The entries only carry `tabindex`, `role` and `aria-expanded`; the keys act through their clicks.
import type { Attachment } from "svelte/attachments";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";

/** Every entry the keys go to, in the order shown: the headings of the groups and the rows (not placeholders) */
const ENTRIES = '.qx-rail-group-toggle, .qx-rail-item[tabindex="0"]';

/** The entry `step` up or down from `from`, which is an entry, a button in one, or a control between two entries */
function nextEntry(rail: HTMLElement, from: Node, step: 1 | -1): HTMLElement | undefined {
  const entries = [...rail.querySelectorAll<HTMLElement>(ENTRIES)];
  const at = entries.findIndex((e) => e.contains(from));
  if (at >= 0) return entries[at + step];
  const after = entries.findIndex((e) => from.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING);
  return step === 1 ? entries[after] : entries[(after < 0 ? entries.length : after) - 1];
}

/** Keys for the sidebar element; put on `.qx-rail` */
// @tg: implements:: [[openspec:sidebar#Sidebar by keyboard]]
export function railKeys(ctx: QxViewContext): Attachment<HTMLElement> {
  return (rail) => {
    function onkeydown(ev: KeyboardEvent) {
      const target = ev.target as HTMLElement;
      if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey || target instanceof HTMLInputElement) return;
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        // Also at the first and last entry: the view would select a task
        handled(ev);
        nextEntry(rail, target, ev.key === "ArrowDown" ? 1 : -1)?.focus();
        return;
      }
      // The buttons in the sidebar take Enter and Space themselves
      if ((ev.key !== "Enter" && ev.key !== " ") || !target.matches('.qx-rail-item[tabindex="0"]')) return;
      handled(ev);
      if (ev.repeat) return;
      // A tag with tags below it has an arrow of its own; a folder and a plain group expand with a click on the row
      const arrow = ev.key === " " ? target.querySelector<HTMLElement>(".qx-rail-tag-chevron") : null;
      const wasDrawer = ctx.mobileNavOpen;
      (arrow ?? target).click();
      // The drawer of narrow views closed with the focus in it
      if (wasDrawer && !ctx.mobileNavOpen) ctx.contentEl.focus({ preventScroll: true });
    }

    /**
     * A click on an entry leaves the focus on the view, as if the entry took none, so its keys keep acting on the tasks.
     * Not as soon as the entry gets the focus: Chromium starts no drag once the focus moves while the button is pressed.
     */
    function returnFocus() {
      const row = rail.ownerDocument.activeElement;
      if (row?.matches(".qx-rail-item, .qx-rail-activity") && rail.contains(row) && !row.matches(":focus-visible")) ctx.contentEl.focus({ preventScroll: true });
    }
    // `contextmenu` in the capture phase: before the menu opens
    const RETURN_ON = ["pointerup", "contextmenu", "dragend"] as const;

    rail.addEventListener("keydown", onkeydown);
    for (const type of RETURN_ON) rail.addEventListener(type, returnFocus, true);
    return () => {
      rail.removeEventListener("keydown", onkeydown);
      for (const type of RETURN_ON) rail.removeEventListener(type, returnFocus, true);
    };
  };
}

function handled(ev: KeyboardEvent) {
  ev.preventDefault();
  ev.stopPropagation();
}
