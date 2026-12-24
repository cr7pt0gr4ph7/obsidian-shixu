// Checking a task from its completion circle: the circle fills with a short pop, the row slides out to the right
// (starting while the circle still pops) and the rows below move up into its place. The task is completed and saved
// at the click, but the store shows it as open until the animation has played, so rows that leave the open tasks
// when done don't vanish before the animation is seen
import { reportToggle } from "#obsidian-plugin/view/hints/report";
import { Platform } from "obsidian";
import { tick } from "svelte";
import { SvelteSet } from "svelte/reactivity";
import { platformChoiceApplies } from "@quiet-tasks/ui-obsidian/platform";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import { withUndoNotice } from "#obsidian-plugin/view/undoNotice";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/** Length of the pop in `src/styles/_tasks.scss` (`qx-check-pop`) */
export const CHECK_POP_MS = 280;
/** The row starts to slide out while the circle still pops, before the pop peaks (at 45 %, about 126 ms) */
export const SLIDE_DELAY_MS = 70;
/** The row slides out to the right edge of the card it is in */
export const SLIDE_OUT_MS = 240;
/** The rows below move up into the space the row leaves */
export const CLOSE_GAP_MS = 200;

/** The store shows a task completed from its circle as open at most this long, should the animation never end */
export const HOLD_LIMIT_MS = 2000;

/** Ids of tasks whose circle is playing the animation (completed, but still shown as open) */
const popping = new SvelteSet<string>();

export function isPopping(id: string): boolean {
  return popping.has(id);
}

function reducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The nearest ancestor that clips its content (a list section, column or card), else the window */
function clipRight(el: HTMLElement): number {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (s.overflowX !== "visible" || s.overflow === "hidden") return p.getBoundingClientRect().right;
  }
  return window.innerWidth;
}

/** Slide the row out to the right, past the edge of the card it is in */
function slideOut(row: HTMLElement): Animation | null {
  if (typeof row.animate !== "function") return null;
  const dx = Math.max(clipRight(row) - row.getBoundingClientRect().left, row.offsetWidth);
  row.style.pointerEvents = "none";
  return row.animate(
    [
      { transform: "translateX(0)", opacity: 1 },
      { transform: `translateX(${dx}px)`, opacity: 0 },
    ],
    { duration: SLIDE_OUT_MS, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
  );
}

/** Shrink the (now invisible) row to nothing, together with the gap after it, so the rows below move up */
function closeGap(row: HTMLElement): Animation | null {
  if (typeof row.animate !== "function") return null;
  const s = getComputedStyle(row);
  const parent = row.parentElement ? getComputedStyle(row.parentElement) : null;
  const gap = parent && /flex|grid/.test(parent.display) ? parseFloat(parent.rowGap) || 0 : 0;
  const marginBottom = parseFloat(s.marginBottom) || 0;
  row.style.overflow = "hidden";
  return row.animate(
    [
      { height: `${row.offsetHeight}px`, minHeight: "0px", marginTop: s.marginTop, marginBottom: `${marginBottom}px` },
      { height: "0px", minHeight: "0px", marginTop: "0px", marginBottom: `${-gap}px` },
    ],
    { duration: CLOSE_GAP_MS, easing: "ease-in-out", fill: "forwards" },
  );
}

const isOpen = (ctx: TaskHost, id: string) => isOpenStatus(ctx.store.find(id)?.task.status);

/**
 * Toggle a task from its circle. Checking an open task completes and saves it at once, then plays the pop, slides
 * `row` (when given) out to the right and closes the gap it leaves while the store still shows the task as open;
 * the view shows it completed afterwards. Reopening a task, or any toggle with reduced motion or with the
 * "checkingAnimation" setting off on this device, happens at once. Further clicks while the animation plays are ignored.
 * A swipe (`via`) acts the same way. On touch devices the change shows the undo notice.
 */
// @tg: implements:: [[openspec:task-rows#Checking animation]] {reviewed: "fp:902d7e25021d"}
// @tg: implements:: [[openspec:task-operations#Undo notice on touch devices]] {confidence: partial}
export async function toggleFromCircle(ctx: TaskHost, id: string, row?: HTMLElement, via: "circle" | "swipe" = "circle") {
  if (popping.has(id)) return;
  reportToggle(ctx.store, id, via);
  if (!isOpen(ctx, id) || reducedMotion() || !platformChoiceApplies(ctx.store.getSettings().checkingAnimation, Platform.isMobile)) {
    await withUndoNotice(ctx.store, () => ctx.store.toggle(id));
    return;
  }
  popping.add(id);
  // Completed and saved right away; shown as open until `releaseHold` below
  void withUndoNotice(ctx.store, () => ctx.store.toggle(id, false, undefined, HOLD_LIMIT_MS));
  // Ends early when something else shows the completion (another change, a failed save that reopens the task)
  const held = () => ctx.store.isCompletionHeld(id);
  const anims: (Animation | null)[] = [];
  try {
    // Without a row to slide (Schedule board events), the pop plays to its end
    await wait(row ? SLIDE_DELAY_MS : CHECK_POP_MS);
    if (row?.isConnected && held()) {
      anims.push(slideOut(row));
      await wait(SLIDE_OUT_MS);
      if (row.isConnected && held()) {
        anims.push(closeGap(row));
        await wait(CLOSE_GAP_MS);
      }
    }
  } finally {
    popping.delete(id);
    ctx.store.releaseHold(id);
    // The view has redrawn: a row that is still shown (its board keeps completed tasks in place) comes back
    await tick();
    for (const a of anims) a?.cancel();
    if (row) row.style.pointerEvents = row.style.overflow = "";
  }
}
