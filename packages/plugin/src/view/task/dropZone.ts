// Drop targets that take a dragged task as a whole (a day card, quadrant, column, person's card or hour), and what a drop
// does there, as the hint over a split task row in the card names it
import type { Attachment } from "svelte/attachments";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { draggedIds, listeners, markDrop, MARKS, TASK, unmarkOnLeave } from "./dragBase";

/** What a card does with tasks dropped on it, for its rows' hints and for refusing drags */
export interface CardEffect {
  /** The text of the hint over the left half of a split row in the card; null: no hint */
  hint(ids: string[]): string | null;
  /** The card doesn't take these tasks */
  refuses?(ids: string[]): boolean;
}

const effects = new WeakMap<Element, CardEffect>();

/** The effect of the innermost card around `el` that takes the tasks being dragged, or null */
export function cardEffectAt(ctx: QxViewContext, el: Element): CardEffect | null {
  for (let at = el.parentElement; at && at !== ctx.contentEl; at = at.parentElement) {
    const effect = effects.get(at);
    if (effect) return effect;
  }
  return null;
}

/** Name what a drop on `el` does, without taking the drop (see `cardEffectAt`). Returns the cleanup */
export function setCardEffect(el: Element, effect: CardEffect): () => void {
  effects.set(el, effect);
  return () => void effects.delete(el);
}

/**
 * A target that takes a dropped task as a whole (a day card, calendar day, matrix quadrant or hour slot): marked
 * while a task is dragged over it, then `drop` gets the task's id, and for a dragged batch selection its tasks
 * (outermost, in display order). `effect` says what the drop does; on the left half of a split row in the card the
 * same drop is meant, for subtasks too
 */
// @tg: implements:: [[openspec:task-rows#Drop indicators]]
export function taskDropZone(ctx: QxViewContext, drop: (taskId: string, group: string[] | null) => void, effect?: CardEffect): Attachment<HTMLElement> {
  return listeners((el, on) => {
    if (effect) effects.set(el, effect);
    on("dragover", (ev) => {
      if (!ev.dataTransfer?.types.includes(TASK) || effect?.refuses?.(draggedIds(ctx))) return;
      ev.preventDefault();
      markDrop(ctx, el, "is-drag-over");
    });
    on("dragleave", (ev) => unmarkOnLeave(el, ev));
    on("drop", (ev) => {
      el.classList.remove(...MARKS);
      const taskId = ev.dataTransfer?.getData(TASK);
      if (!taskId || effect?.refuses?.(ctx.draggingGroup ?? [taskId])) return;
      ev.preventDefault();
      drop(taskId, ctx.draggingGroup);
    });
    return () => void effects.delete(el);
  });
}
