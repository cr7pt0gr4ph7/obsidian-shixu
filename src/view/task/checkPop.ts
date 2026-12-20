// Checking a task from its completion circle: the circle fills with a short pop first, and the task is completed
// once the pop has played, so rows that hide when done (Tasks, Plan) don't vanish before it is seen
import { SvelteSet } from "svelte/reactivity";
import type { ShixuViewContext } from "../context.svelte";

/** Length of the pop in `src/styles/_tasks.scss` (`sx-check-pop`) */
export const CHECK_POP_MS = 280;

/** Ids of tasks whose circle is playing the pop and that are not completed yet */
const popping = new SvelteSet<string>();

export function isPopping(id: string): boolean {
  return popping.has(id);
}

function reducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Toggle a task from its circle. Checking an open task plays the pop and completes it afterwards; reopening a task,
 * or any toggle with reduced motion, happens at once. Further clicks while the pop plays are ignored.
 */
// @tg: implements:: [[openspec:task-rows#Checking animation]]
export function toggleFromCircle(ctx: ShixuViewContext, id: string) {
  if (popping.has(id)) return;
  const open = ctx.store.find(id)?.task.status === " ";
  if (!open || reducedMotion()) {
    void ctx.store.toggle(id);
    return;
  }
  popping.add(id);
  setTimeout(() => {
    popping.delete(id);
    // Completed some other way meanwhile (keyboard, menu, file change): don't reopen it
    if (ctx.store.find(id)?.task.status === " ") void ctx.store.toggle(id);
  }, CHECK_POP_MS);
}
