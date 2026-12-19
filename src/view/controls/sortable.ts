// Reordering the rows of a short list (subtasks) by dragging a grip, or with Alt+↑/↓ from the keyboard.
// Pointer events instead of HTML drag and drop: they also work with touch, and a row's text input stays selectable.
import { tick } from "svelte";
import type { Attachment } from "svelte/attachments";
import { isImeEvent } from "../ime";

/** A row of a sortable list: a direct child of the list element with this attribute */
export const SORT_KEY = "data-sort-key";
/** The part of a row that starts a drag */
export const SORT_GRIP = ".sx-sort-grip";
/** Pointer travel (px) before a press on the grip becomes a drag */
const DRAG_THRESHOLD = 4;

/**
 * Called with the moved row's key, the key of the row it now stands next to and whether it stands after it.
 * The list's rows must follow once it returns (or once its promise settles).
 */
export type SortMove = (key: string, targetKey: string, after: boolean) => void | Promise<unknown>;

function rows(list: HTMLElement): HTMLElement[] {
  return [...list.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.hasAttribute(SORT_KEY));
}

/**
 * Where a row dragged to the vertical position `y` lands: next to the first row whose middle is below `y`, otherwise after
 * the last row. Returns null when that is the row's current place.
 */
export function dropSlot(items: { key: string; top: number; height: number }[], key: string, y: number): { targetKey: string; after: boolean } | null {
  const from = items.findIndex((r) => r.key === key);
  if (from < 0 || items.length < 2) return null;
  let at = items.findIndex((r) => y < r.top + r.height / 2);
  if (at < 0) at = items.length;
  // `at` is the index the row would be inserted before; before itself or before the row after it is no move
  if (at === from || at === from + 1) return null;
  return at < items.length ? { targetKey: items[at].key, after: false } : { targetKey: items[items.length - 1].key, after: true };
}

/** Runs the move, then puts focus back on the element that had it if moving its row took it away */
async function moveKeepingFocus(onMove: SortMove, key: string, targetKey: string, after: boolean) {
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  await onMove(key, targetKey, after);
  await tick();
  if (active && active.isConnected && document.activeElement !== active) active.focus({ preventScroll: true });
}

/** Makes the rows (`[data-sort-key]` children) of the element reorderable by their `.sx-sort-grip` and with Alt+↑/↓ */
// @tg: implements:: [[decisions#Pointer-driven subtask sorting]]
// @tg: implements:: [[openspec:task-detail#Reordering subtasks]]
export function sortable(onMove: SortMove): Attachment<HTMLElement> {
  return (list) => {
    let drag: {
      row: HTMLElement;
      grip: HTMLElement;
      pointerId: number;
      startY: number;
      started: boolean;
      slot: { targetKey: string; after: boolean } | null;
    } | null = null;

    const clearMarks = () => {
      for (const r of rows(list)) r.classList.remove("is-drop-before", "is-drop-after");
    };

    const end = (commit: boolean) => {
      if (!drag) return;
      const { row, grip, pointerId, started, slot } = drag;
      drag = null;
      document.removeEventListener("keydown", onEscape, true);
      if (grip.hasPointerCapture?.(pointerId)) grip.releasePointerCapture(pointerId);
      row.classList.remove("is-sorting");
      row.style.removeProperty("transform");
      list.classList.remove("is-sorting-list");
      clearMarks();
      const key = row.getAttribute(SORT_KEY);
      if (commit && started && slot && key !== null) void moveKeepingFocus(onMove, key, slot.targetKey, slot.after);
    };

    const onEscape = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || !drag) return;
      // Cancelling the drag must not also close the drawer or the dialog
      ev.preventDefault();
      ev.stopPropagation();
      end(false);
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (drag || ev.button !== 0 || !(ev.target instanceof Element)) return;
      const grip = ev.target.closest<HTMLElement>(SORT_GRIP);
      const row = grip?.closest<HTMLElement>(`[${SORT_KEY}]`);
      if (!grip || !row || row.parentElement !== list) return;
      // No text selection or scrolling while dragging
      ev.preventDefault();
      grip.setPointerCapture?.(ev.pointerId);
      drag = { row, grip, pointerId: ev.pointerId, startY: ev.clientY, started: false, slot: null };
      document.addEventListener("keydown", onEscape, true);
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!drag || ev.pointerId !== drag.pointerId) return;
      const dy = ev.clientY - drag.startY;
      if (!drag.started) {
        if (Math.abs(dy) < DRAG_THRESHOLD) return;
        drag.started = true;
        drag.row.classList.add("is-sorting");
        list.classList.add("is-sorting-list");
      }
      drag.row.style.transform = `translateY(${dy}px)`;
      const key = drag.row.getAttribute(SORT_KEY)!;
      // Measure the dragged row at its place in the list, not where it is drawn
      const items = rows(list).map((r) => {
        const rect = r.getBoundingClientRect();
        return { key: r.getAttribute(SORT_KEY)!, top: r === drag!.row ? rect.top - dy : rect.top, height: rect.height };
      });
      drag.slot = dropSlot(items, key, ev.clientY);
      clearMarks();
      if (drag.slot) {
        const target = rows(list).find((r) => r.getAttribute(SORT_KEY) === drag!.slot!.targetKey);
        target?.classList.add(drag.slot.after ? "is-drop-after" : "is-drop-before");
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (drag && ev.pointerId === drag.pointerId) end(true);
    };
    const onPointerCancel = (ev: PointerEvent) => {
      if (drag && ev.pointerId === drag.pointerId) end(false);
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (!ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey || isImeEvent(ev)) return;
      if (ev.key !== "ArrowUp" && ev.key !== "ArrowDown") return;
      if (!(ev.target instanceof Element)) return;
      const row = ev.target.closest<HTMLElement>(`[${SORT_KEY}]`);
      if (!row || row.parentElement !== list) return;
      // Keep the view from moving the task selection, also at the ends of the list
      ev.preventDefault();
      ev.stopPropagation();
      const all = rows(list);
      const i = all.indexOf(row);
      const target = ev.key === "ArrowUp" ? all[i - 1] : all[i + 1];
      if (!target) return;
      void moveKeepingFocus(onMove, row.getAttribute(SORT_KEY)!, target.getAttribute(SORT_KEY)!, ev.key === "ArrowDown");
    };

    list.addEventListener("pointerdown", onPointerDown);
    list.addEventListener("pointermove", onPointerMove);
    list.addEventListener("pointerup", onPointerUp);
    list.addEventListener("pointercancel", onPointerCancel);
    list.addEventListener("keydown", onKeyDown);
    return () => {
      end(false);
      list.removeEventListener("pointerdown", onPointerDown);
      list.removeEventListener("pointermove", onPointerMove);
      list.removeEventListener("pointerup", onPointerUp);
      list.removeEventListener("pointercancel", onPointerCancel);
      list.removeEventListener("keydown", onKeyDown);
    };
  };
}

/** Moves the item with `key` next to the one with `targetKey` in place; returns false when nothing changed */
export function moveInArray<T>(items: T[], keyOf: (item: T) => string, key: string, targetKey: string, after: boolean): boolean {
  if (key === targetKey) return false;
  const from = items.findIndex((x) => keyOf(x) === key);
  if (from < 0 || !items.some((x) => keyOf(x) === targetKey)) return false;
  const [item] = items.splice(from, 1);
  const to = items.findIndex((x) => keyOf(x) === targetKey) + (after ? 1 : 0);
  items.splice(to, 0, item);
  return to !== from;
}
