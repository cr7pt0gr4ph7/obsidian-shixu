// The undo notice on touch devices: after an action on tasks made from a row (its circle, a swipe, the task menu) or
// from the batch bar, an Obsidian notice names the action and has an "Undo" button for a few seconds. A notice has no
// buttons of its own, but its message can be a fragment with one (see docs/agents/obsidian-notices.md on the agent
// guide branch). Desktops have Ctrl/Cmd+Z and the header's "Undo" at hand and get no such notice.
import { Notice } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { UndoStep } from "@quiet-tasks/task-store/store";
import type { TaskStore } from "#obsidian-plugin/store";
import { isCoarsePointer } from "@quiet-tasks/ui-controls/touch";

/** How long the notice is shown (ms) */
export const UNDO_NOTICE_MS = 6000;

/** The notice shown last: a newer one replaces it, since its button undoes only the latest step */
let current: Notice | null = null;

/** "complete \"a\"" → "Complete \"a\"" (undo labels are written to follow "Undo: ") */
export function sentence(label: string): string {
  return label.charAt(0).toLocaleUpperCase() + label.slice(1);
}

/** Show the notice for the latest undo step: `text`, or the step's own label, and "Undo" */
// @tg: implements:: [[openspec:task-operations#Undo notice on touch devices]] {confidence: partial}
// @tg: implements:: [[decisions#Undo notice is an Obsidian notice with a button]]
export function showUndoNotice(store: TaskStore, text?: string): Notice {
  current?.hide();
  const frag = document.createDocumentFragment();
  const msg = document.createElement("span");
  msg.className = "qx-undo-notice-text";
  msg.textContent = text ?? sentence(store.lastUndoLabel);
  const button = document.createElement("button");
  button.className = "qx-undo-notice-btn";
  button.textContent = tr("view.undo");
  frag.append(msg, " ", button);
  const notice = new Notice(frag, UNDO_NOTICE_MS);
  current = notice;
  button.addEventListener("click", (ev) => {
    ev.preventDefault();
    // Obsidian closes the notice on the click itself; hide it in case a version doesn't
    notice.hide();
    if (current === notice) current = null;
    void undoLatest(store);
  });
  return notice;
}

/** Undo the latest step as Ctrl/Cmd+Z does, naming it */
export async function undoLatest(store: TaskStore) {
  const label = await store.undo();
  if (label) new Notice(tr("view.undone", { label }));
}

/** Undo `step` and every newer one, with one notice: naming the step if it was the only one, else the number of steps */
export async function undoThrough(store: TaskStore, step: UndoStep) {
  const labels = await store.undoThrough(step);
  if (labels.length === 1) new Notice(tr("view.undone", { label: labels[0] }));
  else if (labels.length) new Notice(tr("view.undoneActions", { count: labels.length }));
}

/**
 * Run `action` and, on a touch device, show the undo notice when it made an undo step (with `text`, if given, instead
 * of the step's label). Returns whether the notice was shown, so callers can leave out a notice of their own.
 */
export async function withUndoNotice(store: TaskStore, action: () => Promise<unknown>, text?: (() => string | null) | string): Promise<boolean> {
  const before = store.lastUndoStep;
  const touch = isCoarsePointer();
  let shown = false;
  const show = () => {
    if (shown || !touch || !store.lastUndoStep || store.lastUndoStep === before) return;
    shown = true;
    const custom = typeof text === "function" ? text() : text;
    showUndoNotice(store, custom ?? undefined);
  };
  // Changes record their undo step before they first wait (for the file to be written): show the notice at once
  // when they did, without waiting for the save or an animation
  const done = action();
  if (typeof text !== "function") show();
  await done;
  show();
  return shown;
}
