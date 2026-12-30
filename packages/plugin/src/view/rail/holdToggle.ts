// Holding a drag over the heading of a sidebar group expands or collapses the group, so that its entries can be reached
// without interrupting the drag
import type { Attachment } from "svelte/attachments";
import type { RailGroupKey } from "@quiet-tasks/task-store/settings";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { COL, listeners, TASK } from "#obsidian-plugin/view/task/dragBase";
import { refusesTopLevelDrop } from "#obsidian-plugin/view/task/dragDrop";
import { isRailGroupCollapsed, railSort, setRailGroupCollapsed } from "./rail";
import { CONTEXT, FAVORITE } from "./railDrag";

/** How long (ms) a drag is held over the heading of a collapsed group until it expands */
export const HOLD_TO_EXPAND = 700;
/** The same for an expanded group until it collapses: longer, as the pointer often only rests there on its way */
export const HOLD_TO_COLLAPSE = 1500;

/** Whether an entry of the group could take what is dragged */
function takesDrag(ctx: QxViewContext, key: RailGroupKey, types: readonly string[]): boolean {
  const task = types.includes(TASK);
  switch (key) {
    case "contexts":
      return types.includes(CONTEXT);
    case "favorites": {
      if (types.includes(FAVORITE.list) || types.includes(FAVORITE.tag)) return true;
      const st = ctx.store.getSettings();
      return task && (!!st.pinnedTags?.length || (!!st.pinnedLists?.length && !refusesTopLevelDrop(ctx)));
    }
    case "lists":
      return (types.includes(COL) && railSort(ctx, "lists") === "manual") || (task && !refusesTopLevelDrop(ctx));
    case "tags":
      return task;
  }
}

/** The heading of the group that `target` is in: the heading itself, or the closest one above an entry of the group */
function headingAt(rail: HTMLElement, target: Element): HTMLElement | null {
  let at: Element | null = target;
  while (at && at.parentElement !== rail) at = at.parentElement;
  // The headings and their entries are siblings; the foot below the last group belongs to none
  while (at && !at.matches(".qx-rail-group, .qx-rail-spacer, .qx-rail-foot")) at = at.previousElementSibling;
  return at instanceof HTMLElement && at.dataset.railGroup ? at : null;
}

/**
 * On the sidebar: a drag held over the heading of a group toggles it as a click does, once until the pointer has left
 * the group (heading and entries), so it never goes back and forth under a resting pointer
 */
// @tg: implements:: [[openspec:sidebar#Expanding groups while dragging]]
// @tg: implements:: [[decisions#Holding a drag toggles a sidebar group once]]
export function holdToggle(ctx: QxViewContext): Attachment<HTMLElement> {
  return listeners((rail, on) => {
    /** The group the pointer is in, and whether this visit has toggled it */
    let visit: { key: RailGroupKey; toggled: boolean } | null = null;
    let timer: number | null = null;
    let pointer = { x: 0, y: 0 };
    /** Where the pointer was at the last toggle. Until it moves, another group below it only slid there */
    let toggledAt: { x: number; y: number } | null = null;

    const stop = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
    };
    const end = () => {
      stop();
      visit = toggledAt = null;
    };
    const toggle = (at: { key: RailGroupKey; toggled: boolean }, collapsed: boolean) => {
      timer = null;
      at.toggled = true;
      toggledAt = pointer;
      void setRailGroupCollapsed(ctx, at.key, collapsed);
      ctx.render();
    };

    const over = (ev: DragEvent) => {
      pointer = { x: ev.clientX, y: ev.clientY };
      if (toggledAt && toggledAt.x === pointer.x && toggledAt.y === pointer.y) return;
      toggledAt = null;
      const target = ev.target as Element;
      const heading = headingAt(rail, target);
      const key = heading?.dataset.railGroup as RailGroupKey | undefined;
      if (visit?.key !== key) {
        stop();
        visit = key ? { key, toggled: false } : null;
      }
      if (!visit || visit.toggled) return;
      if (!heading?.contains(target) || !takesDrag(ctx, visit.key, ev.dataTransfer?.types ?? [])) return stop();
      if (timer !== null) return;
      const at = visit;
      const collapse = !isRailGroupCollapsed(ctx, at.key);
      timer = window.setTimeout(() => toggle(at, collapse), collapse ? HOLD_TO_COLLAPSE : HOLD_TO_EXPAND);
    };
    // Not only `dragover`: it may not be sent before the pointer moves again, so a pointer that stops as it reaches the
    // heading would start nothing
    on("dragenter", over);
    on("dragover", over);
    // Also fired when the drag is cancelled, or ends over a place that takes no drop
    on("dragleave", (ev) => {
      if (!rail.contains(ev.relatedTarget as Node | null)) end();
    });
    on("drop", end);
    return end;
  });
}
