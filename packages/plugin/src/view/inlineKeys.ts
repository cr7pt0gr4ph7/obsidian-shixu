// The keys that move what is typed in place: Alt with the arrow keys in a row's title field move the edited task, in an "Add task" or
// "Add subtask" field the place of the new task. The views' Scopes claim them before Obsidian's keymap runs a hotkey; the
// fields handle them themselves while a suggestion list has the keymap.
import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
import type { TaskHost } from "./host.svelte";

/** In: one level down; out: one level up; up and down: among what is on the same level */
export type InlineMove = "in" | "out" | "up" | "down";

const ARROWS: Record<string, InlineMove> = { ArrowRight: "in", ArrowLeft: "out", ArrowUp: "up", ArrowDown: "down" };

/** What the key asks for; null: another key */
function inlineMoveOf(ev: KeyboardEvent): InlineMove | null {
  if (isImeEvent(ev) || ev.ctrlKey || ev.metaKey || ev.shiftKey || !ev.altKey) return null;
  return ARROWS[ev.key] ?? null;
}

/** Act on the key if it moves what is typed in the focused field; false: the key is not for it */
// @tg: implements:: [[openspec:inline-add-row#Moving the field with the keyboard]]
// @tg: implements:: [[openspec:task-operations#Moving a task while its title is edited]]
export function onInlineMoveKey(ctx: TaskHost, ev: KeyboardEvent): boolean {
  const move = inlineMoveOf(ev);
  const active = ctx.contentEl.ownerDocument.activeElement;
  if (!move || !active || !ctx.contentEl.contains(active)) return false;
  // Held down, the key would go on with the next level
  const held = ev.repeat && (move === "in" || move === "out");
  if (ctx.addRowMove && active.classList.contains("qx-addrow-input")) {
    if (!held) ctx.addRowMove(move);
    return true;
  }
  if (!ctx.movesRows() || !ctx.titleEdit?.row.contains(active)) return false;
  if (!held) void ctx.moveTitleEdit(move, ev.repeat);
  return true;
}

/** The same for the `keydown` of a field, unless a Scope handled the key already */
export function onInlineFieldKey(ctx: TaskHost, ev: KeyboardEvent): boolean {
  if (ev.defaultPrevented || !onInlineMoveKey(ctx, ev)) return false;
  ev.preventDefault();
  ev.stopPropagation();
  return true;
}
