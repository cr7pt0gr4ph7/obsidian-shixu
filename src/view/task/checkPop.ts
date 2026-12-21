// Checking a task from its completion circle: the circle fills with a short pop, the row slides out to the right
// (starting while the circle still pops)
// and the rows below move up into its place; only then is the task completed, so rows that leave the open tasks
// when done don't vanish before the animation is seen
import { Platform } from "obsidian";
import { tick } from "svelte";
import { SvelteSet } from "svelte/reactivity";
import { platformChoiceApplies } from "../../settings";
import type { ShixuViewContext } from "../context.svelte";

/** Length of the pop in `src/styles/_tasks.scss` (`sx-check-pop`) */
export const CHECK_POP_MS = 280;
/** The row starts to slide out while the circle still pops, before the pop peaks (at 45 %, about 126 ms) */
export const SLIDE_DELAY_MS = 70;
/** The row slides out to the right edge of the card it is in */
export const SLIDE_OUT_MS = 240;
/** The rows below move up into the space the row leaves */
export const CLOSE_GAP_MS = 200;

/** Ids of tasks whose circle is playing the pop and that are not completed yet */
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

const isOpen = (ctx: ShixuViewContext, id: string) => ctx.store.find(id)?.task.status === " ";

/**
 * Toggle a task from its circle. Checking an open task plays the pop, slides `row` (when given) out to the right,
 * closes the gap it leaves and completes the task afterwards. Reopening a task, or any toggle with reduced motion or
 * with the "checkingAnimation" setting off on this device, happens at once. Further clicks while the animation plays are ignored.
 */
// @tg: implements:: [[openspec:task-rows#Checking animation]]
export async function toggleFromCircle(ctx: ShixuViewContext, id: string, row?: HTMLElement) {
  if (popping.has(id)) return;
  if (!isOpen(ctx, id) || reducedMotion() || !platformChoiceApplies(ctx.store.getSettings().checkingAnimation, Platform.isMobile)) {
    void ctx.store.toggle(id);
    return;
  }
  popping.add(id);
  const anims: (Animation | null)[] = [];
  try {
    // Without a row to slide (Schedule board events), the pop plays to its end
    await wait(row ? SLIDE_DELAY_MS : CHECK_POP_MS);
    if (row?.isConnected && isOpen(ctx, id)) {
      anims.push(slideOut(row));
      await wait(SLIDE_OUT_MS);
      if (row.isConnected && isOpen(ctx, id)) {
        anims.push(closeGap(row));
        await wait(CLOSE_GAP_MS);
      }
    }
  } finally {
    popping.delete(id);
    // Completed some other way meanwhile (keyboard, menu, file change): don't reopen it
    // The view redraws once the file is written; a row that is still shown then (its board keeps completed tasks
    // in place) comes back
    if (isOpen(ctx, id)) await ctx.store.toggle(id).catch(() => {});
    await tick();
    for (const a of anims) a?.cancel();
    if (row) row.style.pointerEvents = row.style.overflow = "";
  }
}
