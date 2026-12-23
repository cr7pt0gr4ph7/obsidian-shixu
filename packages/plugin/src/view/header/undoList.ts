// When the list of recent actions at the header's "Undo" button opens and closes: on hover with a mouse or pen, on a
// long press with a finger. The list itself is UndoButton.svelte
import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";

/** How many actions the list shows; the rest is in "Activity" */
export const UNDO_LIST_LENGTH = 5;
/** The list opens after the pointer rested on the button this long (ms), so crossing the header opens nothing */
export const UNDO_LIST_OPEN_MS = 350;
/** It stays open this long after the pointer left the button and the list, long enough to cross the gap between them */
export const UNDO_LIST_CLOSE_MS = 250;

/** Follows a pointer that can hover over the button and its list, and calls `onOpen` and `onClose` with their delays */
export class HoverIntent {
  private timer: number | null = null;

  constructor(
    private onOpen: () => void,
    private onClose: () => void
  ) {}

  private start(fn: () => void, ms: number) {
    this.cancel();
    this.timer = window.setTimeout(() => {
      this.timer = null;
      fn();
    }, ms);
  }

  cancel() {
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = null;
  }

  /** Attachment for the button (`opens`) and the list, which only keeps itself open */
  // @tg: implements:: [[openspec:task-operations#List of recent actions at the Undo button]] {confidence: partial}
  follow(opens: boolean): Attachment<HTMLElement> {
    return (el) => {
      // A finger "enters" with every tap: only its long press opens the list
      const enter = (ev: PointerEvent) => {
        if (ev.pointerType === "touch") return;
        if (opens) this.start(this.onOpen, UNDO_LIST_OPEN_MS);
        else this.cancel();
      };
      const leave = (ev: PointerEvent) => {
        if (ev.pointerType !== "touch") this.start(this.onClose, UNDO_LIST_CLOSE_MS);
      };
      // A quick click means "undo": the list doesn't open after it
      const down = () => this.cancel();
      el.addEventListener("pointerenter", enter);
      el.addEventListener("pointerleave", leave);
      el.addEventListener("pointerdown", down);
      return () => {
        el.removeEventListener("pointerenter", enter);
        el.removeEventListener("pointerleave", leave);
        el.removeEventListener("pointerdown", down);
      };
    };
  }
}

/**
 * Places the list below `anchor` inside its offset parent (the header, whose backdrop filter would make a fixed position
 * relative to it anyway), and calls `onDismiss` on Escape and on a pointer press outside both
 */
export function placeBelow(anchor: HTMLElement, onDismiss: () => void): Attachment<HTMLElement> {
  return (el) =>
    untrack(() => {
      const parent = (el.offsetParent as HTMLElement | null) ?? el.parentElement;
      if (parent) {
        const p = parent.getBoundingClientRect();
        const a = anchor.getBoundingClientRect();
        el.style.left = `${Math.max(8, Math.min(a.left - p.left, p.width - el.offsetWidth - 8))}px`;
        el.style.top = `${a.bottom - p.top + 6}px`;
      }
      const doc = el.ownerDocument;
      const outside = (ev: PointerEvent) => {
        const target = ev.target as Node;
        if (!el.contains(target) && !anchor.contains(target)) onDismiss();
      };
      // Captured, so that this Escape closes the list and does nothing else, wherever the focus is
      const escape = (ev: KeyboardEvent) => {
        if (ev.key !== "Escape" || ev.isComposing) return;
        ev.preventDefault();
        ev.stopPropagation();
        onDismiss();
      };
      doc.addEventListener("pointerdown", outside, true);
      doc.addEventListener("keydown", escape, true);
      return () => {
        doc.removeEventListener("pointerdown", outside, true);
        doc.removeEventListener("keydown", escape, true);
      };
    });
}
